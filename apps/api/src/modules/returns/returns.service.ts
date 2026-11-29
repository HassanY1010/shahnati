import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  LabelFormat,
  LabelStatus,
  ReturnStatus,
  ShipmentStatus,
  type Prisma,
} from '@prisma/client';
import { Queue, Worker, type Job } from 'bullmq';
import Redis from 'ioredis';
import { requireTenantContext } from '../../common/context/tenant-context';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { SupabaseStorageService } from '../../storage/supabase-storage.service';
import { AuditService } from '../audit/audit.module';
import { ShipmentLabelService } from '../shipments/shipment-label.service';
import type {
  CancelReturnDto,
  CreateReturnDto,
  InspectReturnDto,
  ListReturnsQueryDto,
  RejectReturnDto,
} from './dto/return.dto';
import { assertValidReturnTransition } from './return-state-machine';

export const RETURN_LABEL_QUEUE_NAME = 'shahnati-return-labels';

interface ReturnLabelJobPayload {
  returnRequestId: string;
  merchantId: string;
  actorUserId: string;
  format: LabelFormat;
}

const ELIGIBLE_RETURN_SHIPMENT_STATUSES = new Set<ShipmentStatus>([
  ShipmentStatus.BOOKED,
  ShipmentStatus.LABEL_PENDING,
  ShipmentStatus.LABEL_READY,
  ShipmentStatus.PICKED_UP,
  ShipmentStatus.IN_TRANSIT,
  ShipmentStatus.OUT_FOR_DELIVERY,
  ShipmentStatus.DELIVERY_FAILED,
  ShipmentStatus.DELIVERED,
  ShipmentStatus.RETURNED,
]);

@Injectable()
export class ReturnsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReturnsService.name);
  private readonly redisUrl: string | undefined;
  private readonly isProd: boolean;
  private redisConn: Redis | null = null;
  private labelQueue: Queue<ReturnLabelJobPayload> | null = null;
  private labelWorker: Worker<ReturnLabelJobPayload> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly labelService: ShipmentLabelService,
    private readonly storage: SupabaseStorageService,
    configService: ConfigService<EnvConfig, true>,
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
        this.logger.warn(`Returns Redis error: ${err.message}`);
      });
      await this.redisConn.connect();

      this.labelQueue = new Queue<ReturnLabelJobPayload>(RETURN_LABEL_QUEUE_NAME, {
        connection: this.redisConn,
      });

      this.labelWorker = new Worker<ReturnLabelJobPayload>(
        RETURN_LABEL_QUEUE_NAME,
        async (job: Job<ReturnLabelJobPayload>) => {
          await this.processReturnLabelJob(
            job.data.returnRequestId,
            job.data.merchantId,
            job.data.actorUserId,
            job.data.format,
          );
        },
        { connection: this.redisConn },
      );
    } catch (err) {
      this.logger.warn(
        `Returns BullMQ worker disabled: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.labelWorker?.close();
    await this.labelQueue?.close();
    this.redisConn?.disconnect();
  }

  async createReturnRequest(
    dto: CreateReturnDto,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();

    if (idempotencyKey) {
      const existing = await this.prisma.returnRequest.findUnique({
        where: {
          merchantId_idempotencyKey: {
            merchantId: tenant.merchantId,
            idempotencyKey,
          },
        },
        include: { items: true, label: true, statusHistory: true },
      });
      if (existing) {
        return existing;
      }
    }

    return this.prisma.$transaction(async (tx) => {
      // Lock shipment row to serialize concurrent return creations and prevent over-returning
      const lockedShipments = await tx.$queryRaw<
        Array<{
          id: string;
          merchant_id: string;
          order_id: string;
          shipment_status: ShipmentStatus;
          is_demo: boolean;
        }>
      >`SELECT id, merchant_id, order_id, shipment_status, is_demo FROM shipments WHERE id = ${dto.shipmentId}::uuid AND merchant_id = ${tenant.merchantId}::uuid FOR UPDATE`;

      const shipment = lockedShipments[0];
      if (!shipment) {
        throw new NotFoundException('Shipment not found');
      }

      if (!ELIGIBLE_RETURN_SHIPMENT_STATUSES.has(shipment.shipment_status)) {
        throw new BadRequestException(
          `Cannot create return for shipment in status ${shipment.shipment_status}`,
        );
      }

      const shipmentItems = await tx.shipmentItem.findMany({
        where: { shipmentId: shipment.id },
      });
      const itemById = new Map(shipmentItems.map((it) => [it.id, it]));

      const activeReturns = await tx.returnRequest.findMany({
        where: {
          originalShipmentId: shipment.id,
          merchantId: tenant.merchantId,
          status: { notIn: [ReturnStatus.REJECTED, ReturnStatus.CANCELLED] },
        },
        include: { items: true },
      });

      const returnedQtyByShipmentItem = new Map<string, number>();
      for (const ret of activeReturns) {
        for (const ri of ret.items) {
          returnedQtyByShipmentItem.set(
            ri.shipmentItemId,
            (returnedQtyByShipmentItem.get(ri.shipmentItemId) ?? 0) + ri.quantity,
          );
        }
      }

      const requestedQtyByItem = new Map<string, number>();
      const itemsToCreate: Array<{
        shipmentItemId: string;
        orderItemId: string | null;
        name: string;
        sku: string | null;
        quantity: number;
        condition: string | null;
      }> = [];

      for (const reqItem of dto.items) {
        const shipItem = itemById.get(reqItem.shipmentItemId);
        if (!shipItem) {
          throw new BadRequestException(
            `Shipment item ${reqItem.shipmentItemId} does not belong to shipment ${shipment.id}`,
          );
        }
        const newTotalForItem =
          (requestedQtyByItem.get(shipItem.id) ?? 0) + reqItem.quantity;
        const alreadyReturned = returnedQtyByShipmentItem.get(shipItem.id) ?? 0;

        if (alreadyReturned + newTotalForItem > shipItem.quantity) {
          throw new BadRequestException(
            `Return quantity (${alreadyReturned + newTotalForItem}) exceeds shipped quantity (${shipItem.quantity}) for item ${shipItem.name}`,
          );
        }

        requestedQtyByItem.set(shipItem.id, newTotalForItem);
        itemsToCreate.push({
          shipmentItemId: shipItem.id,
          orderItemId: shipItem.orderItemId,
          name: shipItem.name,
          sku: shipItem.sku,
          quantity: reqItem.quantity,
          condition: reqItem.condition ?? null,
        });
      }

      const returnNumber = `RMA-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;

      const created = await tx.returnRequest.create({
        data: {
          merchantId: tenant.merchantId,
          originalShipmentId: shipment.id,
          originalOrderId: shipment.order_id,
          returnNumber,
          reason: dto.reason,
          customerNotes: dto.customerNotes ?? null,
          status: ReturnStatus.REQUESTED,
          isDemo: shipment.is_demo,
          idempotencyKey: idempotencyKey ?? null,
          createdByUserId: tenant.userId,
          updatedByUserId: tenant.userId,
          items: { create: itemsToCreate },
          statusHistory: {
            create: {
              merchantId: tenant.merchantId,
              fromStatus: null,
              toStatus: ReturnStatus.REQUESTED,
              actorUserId: tenant.userId,
              source: 'API_CREATE',
              reason: dto.reason,
            },
          },
        },
        include: { items: true, label: true, statusHistory: true },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'RETURN_REQUESTED',
          entityType: 'ReturnRequest',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { returnNumber, shipmentId: shipment.id },
        },
        tx,
      );

      return created;
    });
  }

  async listReturns(query: ListReturnsQueryDto) {
    const tenant = requireTenantContext();
    const skip = (query.page - 1) * query.limit;

    const where: Prisma.ReturnRequestWhereInput = {
      merchantId: tenant.merchantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.shipmentId ? { originalShipmentId: query.shipmentId } : {}),
      ...(query.search
        ? {
            OR: [
              { returnNumber: { contains: query.search.trim(), mode: 'insensitive' } },
              { reason: { contains: query.search.trim(), mode: 'insensitive' } },
              { returnTrackingNumber: { contains: query.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.returnRequest.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: { items: true, label: true },
      }),
      this.prisma.returnRequest.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async getReturn(returnId: string) {
    const tenant = requireTenantContext();
    const ret = await this.prisma.returnRequest.findFirst({
      where: { id: returnId, merchantId: tenant.merchantId },
      include: {
        items: true,
        label: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        originalShipment: {
          include: {
            carrier: { select: { code: true, nameAr: true, nameEn: true, isDemo: true } },
          },
        },
      },
    });
    if (!ret) {
      throw new NotFoundException('Return request not found');
    }
    return ret;
  }

  async approveReturn(returnId: string, meta: { ipAddress?: string; userAgent?: string }) {
    const tenant = requireTenantContext();
    return this.transitionWithLock({
      returnId,
      merchantId: tenant.merchantId,
      toStatus: ReturnStatus.APPROVED,
      actorUserId: tenant.userId,
      source: 'API_APPROVE',
      extraData: { approvedAt: new Date() },
      auditAction: 'RETURN_APPROVED',
      meta,
    });
  }

  async rejectReturn(
    returnId: string,
    dto: RejectReturnDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    return this.transitionWithLock({
      returnId,
      merchantId: tenant.merchantId,
      toStatus: ReturnStatus.REJECTED,
      actorUserId: tenant.userId,
      source: 'API_REJECT',
      reason: dto.reason,
      extraData: { rejectedAt: new Date(), rejectionReason: dto.reason },
      auditAction: 'RETURN_REJECTED',
      meta,
    });
  }

  async cancelReturn(
    returnId: string,
    dto: CancelReturnDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    return this.transitionWithLock({
      returnId,
      merchantId: tenant.merchantId,
      toStatus: ReturnStatus.CANCELLED,
      actorUserId: tenant.userId,
      source: 'API_CANCEL',
      reason: dto.reason,
      extraData: { cancelledAt: new Date(), cancellationReason: dto.reason },
      auditAction: 'RETURN_CANCELLED',
      meta,
    });
  }

  async markReceived(returnId: string, meta: { ipAddress?: string; userAgent?: string }) {
    const tenant = requireTenantContext();
    return this.transitionWithLock({
      returnId,
      merchantId: tenant.merchantId,
      toStatus: ReturnStatus.RECEIVED,
      actorUserId: tenant.userId,
      source: 'API_RECEIVE',
      extraData: { receivedAt: new Date() },
      auditAction: 'RETURN_RECEIVED',
      meta,
    });
  }

  async markInspected(
    returnId: string,
    dto: InspectReturnDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    return this.transitionWithLock({
      returnId,
      merchantId: tenant.merchantId,
      toStatus: ReturnStatus.INSPECTED,
      actorUserId: tenant.userId,
      source: 'API_INSPECT',
      reason: dto.inspectionNotes,
      extraData: {
        inspectedAt: new Date(),
        inspectionNotes: dto.inspectionNotes ?? null,
      },
      auditAction: 'RETURN_INSPECTED',
      meta,
    });
  }

  async completeReturn(returnId: string, meta: { ipAddress?: string; userAgent?: string }) {
    const tenant = requireTenantContext();
    return this.transitionWithLock({
      returnId,
      merchantId: tenant.merchantId,
      toStatus: ReturnStatus.COMPLETED,
      actorUserId: tenant.userId,
      source: 'API_COMPLETE',
      extraData: { completedAt: new Date() },
      auditAction: 'RETURN_COMPLETED',
      meta,
    });
  }

  async generateReturnLabel(returnId: string, format: LabelFormat = LabelFormat.PDF) {
    const tenant = requireTenantContext();

    if (this.isProd) {
      if (!this.labelQueue) {
        throw new ServiceUnavailableException(
          'Return label background queue (Redis/BullMQ) is required in production.',
        );
      }
      if (this.storage.getStatus() !== 'up') {
        throw new ServiceUnavailableException(
          'Private object storage (Supabase Storage) is required in production.',
        );
      }
    }

    const ret = await this.prisma.returnRequest.findFirst({
      where: { id: returnId, merchantId: tenant.merchantId },
      include: {
        label: true,
        originalShipment: {
          include: { carrier: { include: { capability: true } } },
        },
      },
    });
    if (!ret) {
      throw new NotFoundException('Return request not found');
    }

    if (ret.label && ret.status === ReturnStatus.LABEL_READY) {
      return ret.label;
    }

    const cap = ret.originalShipment.carrier.capability;
    if (!cap?.supportsReturns || !cap?.supportsLabels) {
      throw new BadRequestException(
        `Carrier ${ret.originalShipment.carrier.code} does not support return label generation`,
      );
    }

    await this.transitionWithLock({
      returnId: ret.id,
      merchantId: tenant.merchantId,
      toStatus: ReturnStatus.LABEL_PENDING,
      actorUserId: tenant.userId,
      source: 'API_RETURN_LABEL',
    });

    if (this.labelQueue) {
      await this.labelQueue.add(
        'generate-return-label',
        {
          returnRequestId: ret.id,
          merchantId: tenant.merchantId,
          actorUserId: tenant.userId,
          format,
        },
        { jobId: `ret-label-${ret.id}`, attempts: 3 },
      );
      return { returnRequestId: ret.id, status: 'LABEL_PENDING' };
    }

    if (this.isProd) {
      throw new ServiceUnavailableException(
        'Return label background queue (Redis/BullMQ) is required in production.',
      );
    }

    return this.processReturnLabelJob(ret.id, tenant.merchantId, tenant.userId, format);
  }

  async processReturnLabelJob(
    returnRequestId: string,
    merchantId: string,
    actorUserId: string,
    format: LabelFormat,
  ) {
    const ret = await this.prisma.returnRequest.findFirst({
      where: { id: returnRequestId, merchantId },
      include: {
        label: true,
        originalShipment: { include: { carrier: true } },
      },
    });
    if (!ret) {
      throw new NotFoundException('Return request not found');
    }
    if (ret.status === ReturnStatus.LABEL_READY && ret.label?.status === LabelStatus.READY) {
      return ret.label;
    }

    const returnTrackingNumber =
      ret.returnTrackingNumber ??
      `RET-${ret.originalShipment.carrier.code.slice(0, 6)}-${randomBytes(4).toString('hex').toUpperCase()}`;

    const pickup = ret.originalShipment.deliveryAddress as {
      contactName: string;
      city: string;
      district?: string;
      street?: string;
    };
    const delivery = ret.originalShipment.pickupAddress as {
      contactName: string;
      city: string;
      district?: string;
      street?: string;
    };

    const label = await this.labelService.generateAndStoreReturnLabel({
      returnRequestId: ret.id,
      merchantId: ret.merchantId,
      returnNumber: ret.returnNumber,
      trackingNumber: returnTrackingNumber,
      carrierName: ret.originalShipment.carrier.nameEn,
      isDemo: ret.isDemo,
      pickupAddress: pickup,
      deliveryAddress: delivery,
      format,
    });

    await this.transitionWithLock({
      returnId: ret.id,
      merchantId: ret.merchantId,
      toStatus: ReturnStatus.LABEL_READY,
      actorUserId,
      source: 'RETURN_LABEL_GENERATOR',
      extraData: { returnTrackingNumber },
      auditAction: 'RETURN_LABEL_GENERATED',
    });

    return label;
  }

  async getReturnLabelDownload(returnId: string) {
    const tenant = requireTenantContext();
    return this.labelService.getReturnLabelDownload(returnId, tenant.merchantId);
  }

  async getReturnLabelBinaryForDev(returnId: string) {
    const tenant = requireTenantContext();
    return this.labelService.getReturnLabelBinaryForDev(returnId, tenant.merchantId);
  }

  private async transitionWithLock(params: {
    returnId: string;
    merchantId: string;
    toStatus: ReturnStatus;
    actorUserId: string;
    source: string;
    reason?: string;
    extraData?: Prisma.ReturnRequestUpdateInput;
    auditAction?: string;
    meta?: { ipAddress?: string; userAgent?: string };
  }) {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string; status: ReturnStatus }>>`
        SELECT id, status FROM return_requests WHERE id = ${params.returnId}::uuid AND merchant_id = ${params.merchantId}::uuid FOR UPDATE
      `;
      const current = rows[0];
      if (!current) {
        throw new NotFoundException('Return request not found');
      }

      assertValidReturnTransition(current.status, params.toStatus);

      const updated = await tx.returnRequest.update({
        where: { id: current.id },
        data: {
          status: params.toStatus,
          updatedByUserId: params.actorUserId,
          ...params.extraData,
        },
        include: {
          items: true,
          label: true,
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      });

      await tx.returnStatusHistory.create({
        data: {
          returnRequestId: current.id,
          merchantId: params.merchantId,
          fromStatus: current.status,
          toStatus: params.toStatus,
          actorUserId: params.actorUserId,
          source: params.source,
          reason: params.reason ?? null,
        },
      });

      if (params.auditAction) {
        await this.auditService.record(
          {
            actorUserId: params.actorUserId,
            merchantId: params.merchantId,
            action: params.auditAction,
            entityType: 'ReturnRequest',
            entityId: current.id,
            ipAddress: params.meta?.ipAddress,
            userAgent: params.meta?.userAgent,
            metadata: { from: current.status, to: params.toStatus, reason: params.reason ?? null },
          },
          tx,
        );
      }

      return updated;
    });
  }
}
