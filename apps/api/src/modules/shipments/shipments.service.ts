import { randomBytes, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  LabelFormat,
  LabelStatus,
  OrderStatus,
  QuoteStatus,
  ShipmentOperationType,
  ShipmentStatus,
  type Prisma,
} from '@prisma/client';
import { Queue, Worker, type Job } from 'bullmq';
import Redis from 'ioredis';
import { requireTenantContext } from '../../common/context/tenant-context';
import { EncryptionService } from '../../common/crypto/encryption.service';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { SupabaseStorageService } from '../../storage/supabase-storage.service';
import { AuditService } from '../audit/audit.module';
import { CarrierAdapterException } from '../carriers/adapters/carrier-adapter.interface';
import { CarrierAdapterRegistry } from '../carriers/adapters/carrier-adapter.registry';
import { executeWithCarrierPolicy } from '../carriers/adapters/carrier-execution.policy';
import { EntitlementService } from '../subscriptions/entitlement.service';
import type {
  CancelShipmentDto,
  CreateShipmentDto,
  ListShipmentsQueryDto,
  UpdateDeliveryLocationDto,
} from './dto/shipment.dto';
import { ShipmentLabelService } from './shipment-label.service';
import { ShipmentLifecycleService } from './shipment-lifecycle.service';

export const SHIPMENT_LABEL_QUEUE_NAME = 'resala-shipment-labels';
export const SHIPMENT_BOOKING_QUEUE_NAME = 'resala-shipment-bookings';
export const SHIPMENT_CANCEL_QUEUE_NAME = 'resala-shipment-cancellations';

interface LabelJobPayload {
  shipmentId: string;
  merchantId: string;
  actorUserId: string;
  format: LabelFormat;
}

interface BookingJobPayload {
  shipmentId: string;
  merchantId: string;
  actorUserId: string;
  meta: { ipAddress?: string; userAgent?: string };
}

interface CancelJobPayload {
  shipmentId: string;
  merchantId: string;
  actorUserId: string;
  reason?: string;
  previousStatus: ShipmentStatus;
  meta: { ipAddress?: string; userAgent?: string };
}

@Injectable()
export class ShipmentsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ShipmentsService.name);
  private readonly redisUrl: string | undefined;
  private readonly isProd: boolean;
  private redisConn: Redis | null = null;
  private labelQueue: Queue<LabelJobPayload> | null = null;
  private labelWorker: Worker<LabelJobPayload> | null = null;
  private bookingQueue: Queue<BookingJobPayload> | null = null;
  private bookingWorker: Worker<BookingJobPayload> | null = null;
  private cancelQueue: Queue<CancelJobPayload> | null = null;
  private cancelWorker: Worker<CancelJobPayload> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly registry: CarrierAdapterRegistry,
    private readonly encryption: EncryptionService,
    private readonly lifecycle: ShipmentLifecycleService,
    private readonly labelService: ShipmentLabelService,
    private readonly storage: SupabaseStorageService,
    configService: ConfigService<EnvConfig, true>,
    @Optional() private readonly entitlementService?: EntitlementService,
  ) {
    const raw = configService.get('REDIS_URL', { infer: true });
    this.redisUrl = raw && raw.trim().length > 0 ? raw.trim() : undefined;
    this.isProd = configService.get('NODE_ENV', { infer: true }) === 'production';
  }

  async onModuleInit(): Promise<void> {
    if (!this.redisUrl) return;
    try {
      this.redisConn = new Redis(this.redisUrl, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
        enableOfflineQueue: false,
      });
      this.redisConn.on('error', (err) => {
        this.logger.warn(`Shipments Redis error: ${err.message}`);
      });
      await this.redisConn.connect();

      this.labelQueue = new Queue<LabelJobPayload>(SHIPMENT_LABEL_QUEUE_NAME, {
        connection: this.redisConn,
      });

      this.labelWorker = new Worker<LabelJobPayload>(
        SHIPMENT_LABEL_QUEUE_NAME,
        async (job: Job<LabelJobPayload>) => {
          await this.processLabelGeneration(
            job.data.shipmentId,
            job.data.merchantId,
            job.data.actorUserId,
            job.data.format,
          );
        },
        { connection: this.redisConn },
      );

      this.bookingQueue = new Queue<BookingJobPayload>(SHIPMENT_BOOKING_QUEUE_NAME, {
        connection: this.redisConn,
      });

      this.bookingWorker = new Worker<BookingJobPayload>(
        SHIPMENT_BOOKING_QUEUE_NAME,
        async (job: Job<BookingJobPayload>) => {
          await this.processBookingJob(
            job.data.shipmentId,
            job.data.merchantId,
            job.data.actorUserId,
            job.data.meta,
          );
        },
        { connection: this.redisConn },
      );

      this.cancelQueue = new Queue<CancelJobPayload>(SHIPMENT_CANCEL_QUEUE_NAME, {
        connection: this.redisConn,
      });

      this.cancelWorker = new Worker<CancelJobPayload>(
        SHIPMENT_CANCEL_QUEUE_NAME,
        async (job: Job<CancelJobPayload>) => {
          await this.processCancellationJob(
            job.data.shipmentId,
            job.data.merchantId,
            job.data.actorUserId,
            job.data.reason,
            job.data.previousStatus,
            job.data.meta,
          );
        },
        { connection: this.redisConn },
      );
    } catch (err) {
      this.logger.warn(
        `Shipment BullMQ worker disabled: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.labelWorker?.close();
    await this.labelQueue?.close();
    await this.bookingWorker?.close();
    await this.bookingQueue?.close();
    await this.cancelWorker?.close();
    await this.cancelQueue?.close();
    this.redisConn?.disconnect();
  }

  async createShipment(
    dto: CreateShipmentDto,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    if (!this.entitlementService) {
      throw new ServiceUnavailableException('Entitlement verification service is unavailable');
    }
    const entitlementService = this.entitlementService;

    if (idempotencyKey) {
      const existingByKey = await this.prisma.shipment.findFirst({
        where: { merchantId: tenant.merchantId, idempotencyKey },
        include: { carrier: true, items: true, label: true },
      });
      if (existingByKey) {
        return existingByKey;
      }
    }

    const [order, quote, existingActiveForOrder] = await Promise.all([
      this.prisma.order.findFirst({
        where: { id: dto.orderId, merchantId: tenant.merchantId },
        include: { items: true },
      }),
      this.prisma.shippingQuote.findFirst({
        where: { id: dto.shippingQuoteId, merchantId: tenant.merchantId },
        include: { carrier: { include: { capability: true } } },
      }),
      this.prisma.shipment.findFirst({
        where: {
          merchantId: tenant.merchantId,
          orderId: dto.orderId,
          NOT: { shipmentStatus: ShipmentStatus.CANCELLED },
        },
        select: { id: true },
      }),
    ]);

    if (!order) {
      throw new NotFoundException('Order not found for current merchant');
    }
    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Cannot create shipment for a cancelled order');
    }
    if (existingActiveForOrder) {
      throw new ConflictException('An active shipment already exists for this order');
    }

    if (!quote) {
      throw new NotFoundException('Shipping quote not found for current merchant');
    }
    if (quote.status !== QuoteStatus.VALID || quote.expiresAt <= new Date()) {
      if (quote.status === QuoteStatus.VALID && quote.expiresAt <= new Date()) {
        await this.prisma.shippingQuote.update({
          where: { id: quote.id },
          data: { status: QuoteStatus.EXPIRED },
        });
      }
      throw new BadRequestException('Shipping quote has expired or is no longer valid');
    }

    if (!quote.carrier.capability?.supportsCreateShipment) {
      throw new BadRequestException('Selected carrier does not support shipment creation');
    }

    if (dto.carrierAccountId) {
      const account = await this.prisma.carrierAccount.findFirst({
        where: {
          id: dto.carrierAccountId,
          merchantId: tenant.merchantId,
          carrierId: quote.carrierId,
          status: 'ACTIVE',
          deletedAt: null,
        },
        select: { id: true },
      });
      if (!account) {
        throw new NotFoundException('Active carrier account not found for selected carrier');
      }
    }

    const internalShipmentNumber = `SHN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(3).toString('hex').toUpperCase()}`;

    return this.prisma.$transaction(async (tx) => {
      await entitlementService.assertCanCreateShipment(tenant.merchantId, tx);
      const created = await tx.shipment.create({
        data: {
          merchantId: tenant.merchantId,
          orderId: order.id,
          carrierId: quote.carrierId,
          carrierAccountId: dto.carrierAccountId ?? null,
          shippingQuoteId: quote.id,
          serviceId: quote.serviceId,
          internalShipmentNumber,
          shipmentStatus: ShipmentStatus.DRAFT,
          paymentType: order.paymentMethod,
          declaredValue: order.totalAmount,
          shippingCost: quote.totalPrice,
          currency: quote.currency,
          isDemo: quote.isDemo,
          pickupAddress: dto.pickupAddress as unknown as Prisma.InputJsonValue,
          deliveryAddress: dto.deliveryAddress as unknown as Prisma.InputJsonValue,
          deliveryLatitude: dto.deliveryAddress.latitude ?? null,
          deliveryLongitude: dto.deliveryAddress.longitude ?? null,
          packageSnapshot: {
            actualWeightKg: quote.actualWeightKg.toString(),
            volumetricWeightKg: quote.volumetricWeightKg.toString(),
            chargeableWeightKg: quote.chargeableWeightKg.toString(),
          },
          idempotencyKey: idempotencyKey ?? null,
          bookingIdempotencyKey: `book:${randomUUID()}`,
          items: {
            create: order.items.map((item) => ({
              orderItemId: item.id,
              name: item.name,
              sku: item.sku,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalAmount: item.totalAmount,
            })),
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: ShipmentStatus.DRAFT,
              actorUserId: tenant.userId,
              source: 'API',
            },
          },
          operations: {
            create: {
              merchantId: tenant.merchantId,
              operationType: ShipmentOperationType.CREATE_REQUESTED,
              idempotencyKey: idempotencyKey ?? null,
              isSuccess: true,
            },
          },
        },
        include: { carrier: true, items: true, label: true },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'SHIPMENT_CREATED',
          entityType: 'Shipment',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            internalShipmentNumber,
            orderId: order.id,
            isDemo: created.isDemo,
          },
        },
        tx,
      );

      return created;
    });
  }

  async bookShipment(
    shipmentId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();

    if (this.isProd && !this.bookingQueue) {
      throw new ServiceUnavailableException(
        'Booking background queue (Redis/BullMQ) is required in production.',
      );
    }

    // Acquire row-level lock & transition DRAFT|PENDING_BOOKING|FAILED -> PENDING_BOOKING
    // Concurrent calls will fail state machine validation, preventing double-booking.
    const lockedShipment = await this.lifecycle.transitionWithLock({
      shipmentId,
      merchantId: tenant.merchantId,
      toStatus: ShipmentStatus.PENDING_BOOKING,
      actorUserId: tenant.userId,
      source: 'API_BOOK',
    });

    const bookingKey = lockedShipment.bookingIdempotencyKey ?? `book:${lockedShipment.id}`;
    await this.prisma.shipmentOperation.create({
      data: {
        shipmentId: lockedShipment.id,
        merchantId: tenant.merchantId,
        operationType: ShipmentOperationType.CARRIER_BOOKING_REQUESTED,
        idempotencyKey: bookingKey,
        isSuccess: true,
      },
    });

    if (this.bookingQueue) {
      await this.bookingQueue.add(
        'book-shipment',
        {
          shipmentId: lockedShipment.id,
          merchantId: tenant.merchantId,
          actorUserId: tenant.userId,
          meta,
        },
        { jobId: `book-${lockedShipment.id}`, attempts: 1 },
      );
      return lockedShipment;
    }

    if (this.isProd) {
      throw new ServiceUnavailableException(
        'Booking background queue (Redis/BullMQ) is required in production.',
      );
    }

    return this.processBookingJob(lockedShipment.id, tenant.merchantId, tenant.userId, meta);
  }

  async processBookingJob(
    shipmentId: string,
    merchantId: string,
    actorUserId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const existing = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId },
      include: { carrier: true },
    });
    if (!existing) {
      throw new NotFoundException('Shipment not found');
    }

    // Idempotency guard for BullMQ job re-delivery
    if (
      existing.shipmentStatus === ShipmentStatus.BOOKED ||
      existing.shipmentStatus === ShipmentStatus.LABEL_PENDING ||
      existing.shipmentStatus === ShipmentStatus.LABEL_READY ||
      existing.shipmentStatus === ShipmentStatus.BOOKING_UNKNOWN
    ) {
      return existing;
    }

    const lockedShipment = await this.lifecycle.transitionWithLock({
      shipmentId,
      merchantId,
      toStatus: ShipmentStatus.BOOKING,
      actorUserId,
      source: 'BOOKING_WORKER',
    });

    const fullShipment = await this.prisma.shipment.findUnique({
      where: { id: lockedShipment.id },
      include: {
        carrier: true,
      },
    });
    if (!fullShipment) {
      throw new NotFoundException('Shipment not found');
    }

    const serviceRecord = fullShipment.serviceId
      ? await this.prisma.shippingService.findUnique({ where: { id: fullShipment.serviceId } })
      : null;

    let credentials: Record<string, unknown> = {};
    if (fullShipment.carrierAccountId) {
      const account = await this.prisma.carrierAccount.findFirst({
        where: { id: fullShipment.carrierAccountId, merchantId },
      });
      if (account?.encryptedCredentials) {
        credentials = this.encryption.decryptJson(account.encryptedCredentials);
      }
    }

    const adapter = this.registry.resolve(fullShipment.carrier.adapterKey);
    if (!adapter.createShipment) {
      await this.lifecycle.transitionWithLock({
        shipmentId: fullShipment.id,
        merchantId,
        toStatus: ShipmentStatus.FAILED,
        actorUserId,
        source: 'CARRIER_ADAPTER',
        reason: 'Adapter does not support createShipment',
      });
      throw new BadRequestException('Carrier adapter does not support booking');
    }

    const bookingKey = fullShipment.bookingIdempotencyKey ?? `book:${fullShipment.id}`;
    const pkg = fullShipment.packageSnapshot as { chargeableWeightKg?: string };

    try {
      // NEVER automatically retry non-idempotent external booking on timeout
      const { result } = await executeWithCarrierPolicy(
        adapter,
        () =>
          adapter.createShipment!(
            {
              internalShipmentNumber: fullShipment.internalShipmentNumber,
              bookingIdempotencyKey: bookingKey,
              serviceCode: serviceRecord?.code ?? 'DEFAULT',
              paymentMethod: fullShipment.paymentType,
              declaredValue: fullShipment.declaredValue.toString(),
              weightKg: pkg.chargeableWeightKg ?? '1.000',
              pickupAddress: fullShipment.pickupAddress as Record<string, unknown>,
              deliveryAddress: fullShipment.deliveryAddress as Record<string, unknown>,
            },
            credentials,
          ),
        { timeoutMs: 5000, maxRetries: 0, idempotent: false },
      );

      if (!result.carrierReference || !result.trackingNumber) {
        throw new CarrierAdapterException({
          category: 'PERMANENT',
          code: 'MISSING_BOOKING_REF',
          message: 'Carrier did not return required booking reference or tracking number',
          retryable: false,
        });
      }

      const booked = await this.lifecycle.transitionWithLock({
        shipmentId: fullShipment.id,
        merchantId,
        toStatus: ShipmentStatus.BOOKED,
        actorUserId,
        source: fullShipment.isDemo ? 'DEMO_CARRIER' : 'CARRIER_API',
        extraData: {
          carrierReference: result.carrierReference,
          trackingNumber: result.trackingNumber,
          bookedAt: new Date(),
        },
      });

      await this.prisma.shipmentOperation.create({
        data: {
          shipmentId: fullShipment.id,
          merchantId,
          operationType: ShipmentOperationType.CARRIER_BOOKING_CONFIRMED,
          idempotencyKey: bookingKey,
          isSuccess: true,
          responseMeta: {
            carrierReference: result.carrierReference,
            trackingNumber: result.trackingNumber,
            isDemo: result.isDemo,
          },
        },
      });

      await this.auditService.record({
        actorUserId,
        merchantId,
        action: 'SHIPMENT_BOOKED',
        entityType: 'Shipment',
        entityId: fullShipment.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        metadata: {
          trackingNumber: result.trackingNumber,
          isDemo: result.isDemo,
        },
      });

      return booked;
    } catch (err) {
      const normalized =
        err instanceof CarrierAdapterException ? err.normalized : adapter.normalizeError(err);

      // Timeout -> unknown booking outcome! Do NOT allow blind re-booking
      if (normalized.category === 'TIMEOUT') {
        await this.lifecycle.transitionWithLock({
          shipmentId: fullShipment.id,
          merchantId,
          toStatus: ShipmentStatus.BOOKING_UNKNOWN,
          actorUserId,
          source: 'CARRIER_TIMEOUT',
          reason: normalized.message,
        });

        await this.prisma.shipmentOperation.create({
          data: {
            shipmentId: fullShipment.id,
            merchantId,
            operationType: ShipmentOperationType.CARRIER_BOOKING_UNKNOWN,
            idempotencyKey: bookingKey,
            isSuccess: false,
            errorMessage: normalized.message,
          },
        });

        throw new ServiceUnavailableException(
          'Carrier booking timed out; shipment is in BOOKING_UNKNOWN state to prevent duplicate booking.',
        );
      }

      await this.lifecycle.transitionWithLock({
        shipmentId: fullShipment.id,
        merchantId,
        toStatus: ShipmentStatus.FAILED,
        actorUserId,
        source: 'CARRIER_ERROR',
        reason: normalized.message,
      });

      await this.prisma.shipmentOperation.create({
        data: {
          shipmentId: fullShipment.id,
          merchantId,
          operationType: ShipmentOperationType.FAILED,
          idempotencyKey: bookingKey,
          isSuccess: false,
          errorMessage: normalized.message,
        },
      });

      throw new BadRequestException(normalized.message);
    }
  }

  async generateLabel(shipmentId: string, format: LabelFormat = LabelFormat.PDF) {
    const tenant = requireTenantContext();

    if (this.isProd) {
      if (!this.labelQueue) {
        throw new ServiceUnavailableException(
          'Label background queue (Redis/BullMQ) is required in production.',
        );
      }
      if (this.storage.getStatus() !== 'up') {
        throw new ServiceUnavailableException(
          'Private object storage (Supabase Storage) is required in production.',
        );
      }
    }

    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      include: { label: true },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }
    if (shipment.label && shipment.shipmentStatus === ShipmentStatus.LABEL_READY) {
      return shipment.label;
    }

    await this.lifecycle.transitionWithLock({
      shipmentId: shipment.id,
      merchantId: tenant.merchantId,
      toStatus: ShipmentStatus.LABEL_PENDING,
      actorUserId: tenant.userId,
      source: 'API_LABEL',
    });

    await this.prisma.shipmentOperation.create({
      data: {
        shipmentId: shipment.id,
        merchantId: tenant.merchantId,
        operationType: ShipmentOperationType.LABEL_REQUESTED,
        isSuccess: true,
      },
    });

    if (this.labelQueue) {
      await this.labelQueue.add(
        'generate-label',
        {
          shipmentId: shipment.id,
          merchantId: tenant.merchantId,
          actorUserId: tenant.userId,
          format,
        },
        { jobId: `label-${shipment.id}`, attempts: 3 },
      );
      return { shipmentId: shipment.id, status: 'LABEL_PENDING' };
    }

    // Non-production synchronous/local execution
    return this.processLabelGeneration(shipment.id, tenant.merchantId, tenant.userId, format);
  }

  async processLabelGeneration(
    shipmentId: string,
    merchantId: string,
    actorUserId: string,
    format: LabelFormat,
  ) {
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId },
      include: { carrier: true, label: true },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }
    // Idempotency guard for BullMQ job re-delivery
    if (
      shipment.shipmentStatus === ShipmentStatus.LABEL_READY &&
      shipment.label?.status === LabelStatus.READY
    ) {
      return shipment.label;
    }
    if (!shipment.trackingNumber) {
      throw new BadRequestException('Shipment must be booked with a tracking number before label generation');
    }

    const adapter = this.registry.resolve(shipment.carrier.adapterKey);
    const labelMeta = adapter.getLabel
      ? await adapter.getLabel({
          carrierReference: shipment.carrierReference ?? shipment.internalShipmentNumber,
          trackingNumber: shipment.trackingNumber,
          format,
        })
      : undefined;

    const pkg = shipment.packageSnapshot as { chargeableWeightKg?: string };
    const pickup = shipment.pickupAddress as { contactName: string; city: string };
    const delivery = shipment.deliveryAddress as {
      contactName: string;
      city: string;
      district?: string;
      street?: string;
    };

    const label = await this.labelService.generateAndStoreDemoLabel({
      shipmentId: shipment.id,
      merchantId: shipment.merchantId,
      internalShipmentNumber: shipment.internalShipmentNumber,
      trackingNumber: shipment.trackingNumber,
      carrierName: shipment.carrier.nameEn,
      isDemo: shipment.isDemo,
      paymentType: shipment.paymentType,
      weightKg: pkg.chargeableWeightKg ?? '1.000',
      pickupAddress: pickup,
      deliveryAddress: delivery,
      format,
      externalBuffer: labelMeta?.externalLabelBuffer,
    });

    await this.lifecycle.transitionWithLock({
      shipmentId: shipment.id,
      merchantId: shipment.merchantId,
      toStatus: ShipmentStatus.LABEL_READY,
      actorUserId,
      source: 'LABEL_GENERATOR',
    });

    await this.prisma.shipmentOperation.create({
      data: {
        shipmentId: shipment.id,
        merchantId: shipment.merchantId,
        operationType: ShipmentOperationType.LABEL_STORED,
        isSuccess: true,
        responseMeta: { storagePath: label.storagePath, fileSize: label.fileSize },
      },
    });

    await this.auditService.record({
      actorUserId,
      merchantId: shipment.merchantId,
      action: 'SHIPMENT_LABEL_GENERATED',
      entityType: 'ShipmentLabel',
      entityId: label.id,
      metadata: { shipmentId: shipment.id, storagePath: label.storagePath },
    });

    return label;
  }

  async getLabelDownload(shipmentId: string) {
    const tenant = requireTenantContext();
    return this.labelService.getLabelDownload(shipmentId, tenant.merchantId);
  }

  async getLabelBinaryForDev(shipmentId: string) {
    const tenant = requireTenantContext();
    return this.labelService.getLabelBinaryForDev(shipmentId, tenant.merchantId);
  }

  async cancelShipment(
    shipmentId: string,
    dto: CancelShipmentDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      include: { carrier: { include: { capability: true } } },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    const previousStatus = shipment.shipmentStatus;
    if (
      previousStatus === ShipmentStatus.DRAFT ||
      previousStatus === ShipmentStatus.PENDING_BOOKING ||
      previousStatus === ShipmentStatus.FAILED
    ) {
      return this.lifecycle.transitionWithLock({
        shipmentId: shipment.id,
        merchantId: tenant.merchantId,
        toStatus: ShipmentStatus.CANCELLED,
        actorUserId: tenant.userId,
        source: 'API_CANCEL',
        reason: dto.reason,
        extraData: { cancelledAt: new Date() },
      });
    }

    if (!shipment.carrier.capability?.supportsCancelShipment) {
      throw new BadRequestException(
        `Carrier ${shipment.carrier.code} does not support cancelling booked shipments`,
      );
    }

    if (this.isProd && !this.cancelQueue) {
      throw new ServiceUnavailableException(
        'Cancellation background queue (Redis/BullMQ) is required in production.',
      );
    }

    const pendingCancel = await this.lifecycle.transitionWithLock({
      shipmentId: shipment.id,
      merchantId: tenant.merchantId,
      toStatus: ShipmentStatus.CANCEL_PENDING,
      actorUserId: tenant.userId,
      source: 'API_CANCEL',
      reason: dto.reason,
    });

    await this.prisma.shipmentOperation.create({
      data: {
        shipmentId: shipment.id,
        merchantId: tenant.merchantId,
        operationType: ShipmentOperationType.CANCEL_REQUESTED,
        isSuccess: true,
      },
    });

    if (this.cancelQueue) {
      await this.cancelQueue.add(
        'cancel-shipment',
        {
          shipmentId: shipment.id,
          merchantId: tenant.merchantId,
          actorUserId: tenant.userId,
          reason: dto.reason,
          previousStatus,
          meta,
        },
        { jobId: `cancel-${shipment.id}`, attempts: 1 },
      );
      return pendingCancel;
    }

    if (this.isProd) {
      throw new ServiceUnavailableException(
        'Cancellation background queue (Redis/BullMQ) is required in production.',
      );
    }

    return this.processCancellationJob(
      shipment.id,
      tenant.merchantId,
      tenant.userId,
      dto.reason,
      previousStatus,
      meta,
    );
  }

  async processCancellationJob(
    shipmentId: string,
    merchantId: string,
    actorUserId: string,
    reason: string | undefined,
    previousStatus: ShipmentStatus,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId },
      include: { carrier: true },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    // Idempotency guard for BullMQ job re-delivery
    if (shipment.shipmentStatus === ShipmentStatus.CANCELLED) {
      return shipment;
    }

    const adapter = this.registry.resolve(shipment.carrier.adapterKey);
    try {
      const cancelRes = adapter.cancelShipment
        ? await adapter.cancelShipment({
            carrierReference: shipment.carrierReference ?? shipment.internalShipmentNumber,
            trackingNumber: shipment.trackingNumber ?? '',
            reason,
          })
        : { cancelled: false, isDemo: shipment.isDemo, message: 'Unsupported' };

      if (!cancelRes.cancelled) {
        throw new Error(cancelRes.message);
      }

      const cancelled = await this.lifecycle.transitionWithLock({
        shipmentId: shipment.id,
        merchantId,
        toStatus: ShipmentStatus.CANCELLED,
        actorUserId,
        source: shipment.isDemo ? 'DEMO_CARRIER' : 'CARRIER_API',
        reason,
        extraData: { cancelledAt: new Date() },
      });

      await this.prisma.shipmentOperation.create({
        data: {
          shipmentId: shipment.id,
          merchantId,
          operationType: ShipmentOperationType.CANCEL_CONFIRMED,
          isSuccess: true,
        },
      });

      await this.auditService.record({
        actorUserId,
        merchantId,
        action: 'SHIPMENT_CANCELLED',
        entityType: 'Shipment',
        entityId: shipment.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        metadata: { reason: reason ?? null },
      });

      return cancelled;
    } catch (err) {
      // Revert CANCEL_PENDING back to previousStatus if carrier cancellation fails
      await this.lifecycle.transitionWithLock({
        shipmentId: shipment.id,
        merchantId,
        toStatus:
          previousStatus === ShipmentStatus.LABEL_READY
            ? ShipmentStatus.LABEL_READY
            : ShipmentStatus.BOOKED,
        actorUserId,
        source: 'CANCEL_REVERTED',
        reason: err instanceof Error ? err.message : 'Cancellation failed',
      });
      throw new BadRequestException(
        err instanceof Error ? err.message : 'Carrier cancellation failed',
      );
    }
  }

  async listShipments(query: ListShipmentsQueryDto) {
    const tenant = requireTenantContext();
    const skip = (query.page - 1) * query.limit;

    const where: Prisma.ShipmentWhereInput = {
      merchantId: tenant.merchantId,
      ...(query.status ? { shipmentStatus: query.status } : {}),
      ...(query.orderId ? { orderId: query.orderId } : {}),
      ...(query.search
        ? {
            OR: [
              { internalShipmentNumber: { contains: query.search.trim(), mode: 'insensitive' } },
              { trackingNumber: { contains: query.search.trim(), mode: 'insensitive' } },
              { carrierReference: { contains: query.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.shipment.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          carrier: { select: { code: true, nameAr: true, nameEn: true, isDemo: true } },
          label: true,
        },
      }),
      this.prisma.shipment.count({ where }),
    ]);

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async getShipment(shipmentId: string) {
    const tenant = requireTenantContext();
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      include: {
        carrier: { select: { code: true, nameAr: true, nameEn: true, isDemo: true } },
        items: true,
        label: true,
        operations: { orderBy: { createdAt: 'desc' } },
        statusHistory: { orderBy: { createdAt: 'desc' } },
        attachments: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }
    return shipment;
  }

  async getShipmentHistory(shipmentId: string) {
    const tenant = requireTenantContext();
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      select: { id: true },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }
    return this.prisma.shipmentStatusHistory.findMany({
      where: { shipmentId: shipment.id },
      orderBy: { createdAt: 'asc' },
    });
  }

  async updateDeliveryLocation(shipmentId: string, dto: UpdateDeliveryLocationDto) {
    const tenant = requireTenantContext();
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      select: { id: true, shipmentStatus: true, deliveryAddress: true },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }
    const editableStatuses: ShipmentStatus[] = [ShipmentStatus.DRAFT, ShipmentStatus.BOOKED];
    if (!editableStatuses.includes(shipment.shipmentStatus)) {
      throw new BadRequestException(
        'Cannot update delivery location after shipment is in transit, delivered, or cancelled',
      );
    }

    const currentDelivery =
      shipment.deliveryAddress && typeof shipment.deliveryAddress === 'object'
        ? (shipment.deliveryAddress as Record<string, unknown>)
        : {};

    return this.prisma.shipment.update({
      where: { id: shipment.id },
      data: {
        deliveryLatitude: dto.latitude,
        deliveryLongitude: dto.longitude,
        deliveryAddress: {
          ...currentDelivery,
          latitude: dto.latitude,
          longitude: dto.longitude,
        } as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        deliveryLatitude: true,
        deliveryLongitude: true,
        deliveryAddress: true,
      },
    });
  }

  private static readonly ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'text/plain',
    'text/csv',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ]);
  private static readonly MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

  async listAttachments(shipmentId: string) {
    const tenant = requireTenantContext();
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      select: { id: true },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }
    return this.prisma.shipmentAttachment.findMany({
      where: { shipmentId: shipment.id, merchantId: tenant.merchantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async uploadAttachment(
    shipmentId: string,
    file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
  ) {
    const tenant = requireTenantContext();
    if (!file || !file.buffer || file.size <= 0) {
      throw new BadRequestException('File is required');
    }
    if (file.size > ShipmentsService.MAX_ATTACHMENT_SIZE_BYTES) {
      throw new BadRequestException('File size exceeds maximum limit of 10 MB');
    }
    if (!ShipmentsService.ALLOWED_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Unsupported file type. Allowed: JPEG, PNG, WEBP, PDF, TXT, CSV, XLSX',
      );
    }

    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      select: { id: true },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    const safeOriginalName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'attachment';
    const storagePath = `shipments/${tenant.merchantId}/${shipment.id}/${randomUUID()}-${safeOriginalName}`;

    await this.storage.uploadPrivateFile(storagePath, file.buffer, file.mimetype);

    try {
      return await this.prisma.shipmentAttachment.create({
        data: {
          shipmentId: shipment.id,
          merchantId: tenant.merchantId,
          fileName: file.originalname.slice(0, 200),
          mimeType: file.mimetype,
          fileSize: file.size,
          storagePath,
          uploadedByUserId: tenant.userId ?? null,
        },
      });
    } catch (err) {
      await this.storage.deletePrivateFile(storagePath).catch(() => undefined);
      throw err;
    }
  }

  async getAttachmentFile(shipmentId: string, attachmentId: string) {
    const tenant = requireTenantContext();
    const attachment = await this.prisma.shipmentAttachment.findFirst({
      where: {
        id: attachmentId,
        shipmentId,
        merchantId: tenant.merchantId,
      },
    });
    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }
    const buffer = await this.storage.downloadPrivateFile(attachment.storagePath);
    return { attachment, buffer };
  }

  async deleteAttachment(shipmentId: string, attachmentId: string) {
    const tenant = requireTenantContext();
    const attachment = await this.prisma.shipmentAttachment.findFirst({
      where: {
        id: attachmentId,
        shipmentId,
        merchantId: tenant.merchantId,
      },
    });
    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }
    await this.prisma.shipmentAttachment.delete({
      where: { id: attachment.id },
    });
    await this.storage.deletePrivateFile(attachment.storagePath).catch(() => undefined);
    return { deleted: true, id: attachment.id };
  }
}
