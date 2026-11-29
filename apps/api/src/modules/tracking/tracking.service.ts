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
  ShipmentStatus,
  TrackingEventSource,
  TrackingEventType,
  TrackingSyncStatus,
  type Prisma,
} from '@prisma/client';
import { Queue, Worker, type Job } from 'bullmq';
import Redis from 'ioredis';
import { requireTenantContext } from '../../common/context/tenant-context';
import { EncryptionService } from '../../common/crypto/encryption.service';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { CarrierAdapterException } from '../carriers/adapters/carrier-adapter.interface';
import { CarrierAdapterRegistry } from '../carriers/adapters/carrier-adapter.registry';
import { executeWithCarrierPolicy } from '../carriers/adapters/carrier-execution.policy';
import { isValidShipmentTransition } from '../shipments/shipment-state-machine';
import {
  mapEventTypeToShipmentStatus,
  mapTrackingEventToPrisma,
} from './tracking-normalizer';

export const TRACKING_SYNC_QUEUE_NAME = 'shahnati-tracking-sync';

interface TrackingSyncJobPayload {
  syncJobId: string;
  shipmentId: string;
  merchantId: string;
  actorUserId: string;
}

@Injectable()
export class TrackingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TrackingService.name);
  private readonly redisUrl: string | undefined;
  private readonly isProd: boolean;
  private redisConn: Redis | null = null;
  private syncQueue: Queue<TrackingSyncJobPayload> | null = null;
  private syncWorker: Worker<TrackingSyncJobPayload> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly registry: CarrierAdapterRegistry,
    private readonly encryption: EncryptionService,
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
        this.logger.warn(`Tracking Redis error: ${err.message}`);
      });
      await this.redisConn.connect();

      this.syncQueue = new Queue<TrackingSyncJobPayload>(TRACKING_SYNC_QUEUE_NAME, {
        connection: this.redisConn,
      });

      this.syncWorker = new Worker<TrackingSyncJobPayload>(
        TRACKING_SYNC_QUEUE_NAME,
        async (job: Job<TrackingSyncJobPayload>) => {
          await this.processTrackingSyncJob(
            job.data.syncJobId,
            job.data.shipmentId,
            job.data.merchantId,
            job.data.actorUserId,
          );
        },
        { connection: this.redisConn },
      );
    } catch (err) {
      this.logger.warn(
        `Tracking BullMQ worker disabled: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.syncWorker?.close();
    await this.syncQueue?.close();
    this.redisConn?.disconnect();
  }

  async getShipmentTimeline(shipmentId: string) {
    const tenant = requireTenantContext();
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      include: {
        carrier: { select: { code: true, nameAr: true, nameEn: true, isDemo: true } },
        trackingEvents: {
          orderBy: [{ eventTimestamp: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    return {
      shipmentId: shipment.id,
      internalShipmentNumber: shipment.internalShipmentNumber,
      trackingNumber: shipment.trackingNumber,
      shipmentStatus: shipment.shipmentStatus,
      isDemo: shipment.isDemo,
      carrier: shipment.carrier,
      lastTrackingEventAt: shipment.lastTrackingEventAt,
      lastTrackingSyncAt: shipment.lastTrackingSyncAt,
      lastTrackingSyncStatus: shipment.lastTrackingSyncStatus,
      lastTrackingSyncError: shipment.lastTrackingSyncError,
      events: shipment.trackingEvents,
    };
  }

  async getLatestTrackingStatus(shipmentId: string) {
    const tenant = requireTenantContext();
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      select: {
        id: true,
        shipmentStatus: true,
        trackingNumber: true,
        lastTrackingEventAt: true,
        lastTrackingSyncAt: true,
        lastTrackingSyncStatus: true,
        trackingEvents: {
          orderBy: [{ eventTimestamp: 'desc' }, { createdAt: 'desc' }],
          take: 1,
        },
      },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }
    return {
      shipmentId: shipment.id,
      shipmentStatus: shipment.shipmentStatus,
      trackingNumber: shipment.trackingNumber,
      lastTrackingEventAt: shipment.lastTrackingEventAt,
      lastTrackingSyncAt: shipment.lastTrackingSyncAt,
      lastTrackingSyncStatus: shipment.lastTrackingSyncStatus,
      latestEvent: shipment.trackingEvents[0] ?? null,
    };
  }

  async getTrackingEvent(eventId: string) {
    const tenant = requireTenantContext();
    const event = await this.prisma.trackingEvent.findFirst({
      where: { id: eventId, merchantId: tenant.merchantId },
    });
    if (!event) {
      throw new NotFoundException('Tracking event not found');
    }
    return event;
  }

  async ingestTrackingEvent(params: {
    carrierId: string;
    trackingNumber: string;
    eventType: TrackingEventType;
    originalStatus: string;
    descriptionAr?: string;
    descriptionEn?: string;
    location?: string;
    eventTimestamp: Date;
    source: TrackingEventSource;
    idempotencyKey: string;
    rawPayload?: Record<string, unknown>;
    actorUserId?: string;
  }) {
    // Resolve shipment strictly from DB using carrierId + trackingNumber (NEVER trust payload tenantId)
    const shipment = await this.prisma.shipment.findFirst({
      where: {
        carrierId: params.carrierId,
        trackingNumber: params.trackingNumber,
      },
    });

    if (!shipment) {
      return { matched: false as const, duplicate: false, statusTransitioned: false };
    }

    const sanitizedPayload = params.rawPayload
      ? this.sanitizeRawPayload(params.rawPayload)
      : undefined;

    return this.prisma.$transaction(async (tx) => {
      const lockedRows = await tx.$queryRaw<
        Array<{
          id: string;
          shipment_status: ShipmentStatus;
          last_tracking_event_at: Date | null;
        }>
      >`SELECT id, shipment_status, last_tracking_event_at FROM shipments WHERE id = ${shipment.id}::uuid AND merchant_id = ${shipment.merchantId}::uuid FOR UPDATE`;

      const locked = lockedRows[0];
      if (!locked) {
        return { matched: false as const, duplicate: false, statusTransitioned: false };
      }

      const existingEvent = await tx.trackingEvent.findUnique({
        where: {
          shipmentId_idempotencyKey: {
            shipmentId: shipment.id,
            idempotencyKey: params.idempotencyKey,
          },
        },
      });
      if (existingEvent) {
        return {
          matched: true as const,
          duplicate: true,
          statusTransitioned: false,
          event: existingEvent,
          shipmentStatus: locked.shipment_status,
        };
      }

      const event = await tx.trackingEvent.create({
        data: {
          shipmentId: shipment.id,
          merchantId: shipment.merchantId,
          carrierId: shipment.carrierId,
          trackingNumber: params.trackingNumber,
          eventType: params.eventType,
          originalStatus: params.originalStatus,
          descriptionAr: params.descriptionAr ?? null,
          descriptionEn: params.descriptionEn ?? null,
          location: params.location ?? null,
          eventTimestamp: params.eventTimestamp,
          source: params.source,
          rawPayload: sanitizedPayload,
          idempotencyKey: params.idempotencyKey,
        },
      });

      const targetStatus = mapEventTypeToShipmentStatus(params.eventType);
      const isOutOfOrder =
        locked.last_tracking_event_at !== null &&
        params.eventTimestamp < locked.last_tracking_event_at;

      let statusTransitioned = false;
      let nextStatus = locked.shipment_status;

      if (
        targetStatus &&
        targetStatus !== locked.shipment_status &&
        !isOutOfOrder &&
        isValidShipmentTransition(locked.shipment_status, targetStatus)
      ) {
        await tx.shipment.update({
          where: { id: shipment.id },
          data: {
            shipmentStatus: targetStatus,
            lastTrackingEventAt: params.eventTimestamp,
            ...(targetStatus === ShipmentStatus.DELIVERED
              ? { deliveredAt: params.eventTimestamp }
              : {}),
          },
        });

        await tx.shipmentStatusHistory.create({
          data: {
            shipmentId: shipment.id,
            fromStatus: locked.shipment_status,
            toStatus: targetStatus,
            actorUserId: params.actorUserId ?? null,
            source: `TRACKING_${params.source}`,
            reason: params.descriptionEn ?? params.originalStatus,
          },
        });

        statusTransitioned = true;
        nextStatus = targetStatus;
      } else if (!isOutOfOrder) {
        await tx.shipment.update({
          where: { id: shipment.id },
          data: { lastTrackingEventAt: params.eventTimestamp },
        });
      }

      return {
        matched: true as const,
        duplicate: false,
        statusTransitioned,
        event,
        shipmentStatus: nextStatus,
      };
    });
  }

  async syncShipmentTracking(
    shipmentId: string,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();

    if (this.isProd && !this.syncQueue) {
      throw new ServiceUnavailableException(
        'Tracking sync queue (Redis/BullMQ) is required in production.',
      );
    }

    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId: tenant.merchantId },
      include: { carrier: { include: { capability: true } } },
    });
    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    if (
      shipment.shipmentStatus === ShipmentStatus.DELIVERED ||
      shipment.shipmentStatus === ShipmentStatus.CANCELLED ||
      shipment.shipmentStatus === ShipmentStatus.RETURNED
    ) {
      throw new BadRequestException(
        `Shipment is already in terminal state (${shipment.shipmentStatus}); polling skipped`,
      );
    }

    if (!shipment.trackingNumber) {
      throw new BadRequestException('Shipment does not have a tracking number yet');
    }

    if (!shipment.carrier.capability?.supportsTracking) {
      throw new BadRequestException(
        `Carrier ${shipment.carrier.code} does not support tracking synchronization`,
      );
    }

    if (idempotencyKey) {
      const existing = await this.prisma.trackingSyncJob.findUnique({
        where: {
          merchantId_idempotencyKey: {
            merchantId: tenant.merchantId,
            idempotencyKey,
          },
        },
      });
      if (existing) {
        return existing;
      }
    }

    const syncJob = await this.prisma.trackingSyncJob.create({
      data: {
        shipmentId: shipment.id,
        merchantId: tenant.merchantId,
        carrierId: shipment.carrierId,
        status: TrackingSyncStatus.PENDING,
        idempotencyKey: idempotencyKey ?? null,
      },
    });

    await this.auditService.record({
      actorUserId: tenant.userId,
      merchantId: tenant.merchantId,
      action: 'TRACKING_SYNC_REQUESTED',
      entityType: 'TrackingSyncJob',
      entityId: syncJob.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { shipmentId: shipment.id, trackingNumber: shipment.trackingNumber },
    });

    if (this.syncQueue) {
      await this.syncQueue.add(
        'sync-tracking',
        {
          syncJobId: syncJob.id,
          shipmentId: shipment.id,
          merchantId: tenant.merchantId,
          actorUserId: tenant.userId,
        },
        {
          jobId: `track-sync-${syncJob.id}`,
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
        },
      );
      return syncJob;
    }

    if (this.isProd) {
      throw new ServiceUnavailableException(
        'Tracking sync queue (Redis/BullMQ) is required in production.',
      );
    }

    return this.processTrackingSyncJob(
      syncJob.id,
      shipment.id,
      tenant.merchantId,
      tenant.userId,
    );
  }

  async processTrackingSyncJob(
    syncJobId: string,
    shipmentId: string,
    merchantId: string,
    actorUserId: string,
  ) {
    const job = await this.prisma.trackingSyncJob.findFirst({
      where: { id: syncJobId, shipmentId, merchantId },
    });
    if (!job) {
      throw new NotFoundException('Tracking sync job not found');
    }

    // Idempotency guard on job re-delivery
    if (job.status === TrackingSyncStatus.COMPLETED) {
      return job;
    }

    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, merchantId },
      include: { carrier: true },
    });
    if (!shipment || !shipment.trackingNumber) {
      throw new NotFoundException('Shipment or tracking number not found');
    }

    await this.prisma.trackingSyncJob.update({
      where: { id: job.id },
      data: { status: TrackingSyncStatus.RUNNING, startedAt: new Date() },
    });

    let credentials: Record<string, unknown> = {};
    if (shipment.carrierAccountId) {
      const account = await this.prisma.carrierAccount.findFirst({
        where: { id: shipment.carrierAccountId, merchantId },
      });
      if (account?.encryptedCredentials) {
        credentials = this.encryption.decryptJson(account.encryptedCredentials);
      }
    }

    const adapter = this.registry.resolve(shipment.carrier.adapterKey);
    if (!adapter.trackShipment) {
      await this.prisma.trackingSyncJob.update({
        where: { id: job.id },
        data: {
          status: TrackingSyncStatus.FAILED,
          errorMessage: 'Adapter does not implement trackShipment',
          completedAt: new Date(),
        },
      });
      throw new BadRequestException('Carrier adapter does not support tracking');
    }

    try {
      const { result } = await executeWithCarrierPolicy(
        adapter,
        () =>
          adapter.trackShipment!(
            {
              trackingNumber: shipment.trackingNumber!,
              carrierReference: shipment.carrierReference ?? undefined,
            },
            credentials,
          ),
        { timeoutMs: 5000, maxRetries: 1, idempotent: true },
      );

      let ingested = 0;
      for (const ev of result.events) {
        const res = await this.ingestTrackingEvent({
          carrierId: shipment.carrierId,
          trackingNumber: shipment.trackingNumber,
          eventType: mapTrackingEventToPrisma(ev.eventType),
          originalStatus: ev.originalStatus,
          descriptionAr: ev.descriptionAr,
          descriptionEn: ev.descriptionEn,
          location: ev.location,
          eventTimestamp: ev.eventTimestamp,
          source: result.isDemo ? TrackingEventSource.DEMO : TrackingEventSource.POLLING,
          idempotencyKey: ev.idempotencyKey,
          rawPayload: ev.rawPayload,
          actorUserId,
        });
        if (res.matched && !res.duplicate) {
          ingested += 1;
        }
      }

      const now = new Date();
      await this.prisma.shipment.update({
        where: { id: shipment.id },
        data: {
          lastTrackingSyncAt: now,
          lastTrackingSyncStatus: 'COMPLETED',
          lastTrackingSyncError: null,
        },
      });

      return this.prisma.trackingSyncJob.update({
        where: { id: job.id },
        data: {
          status: TrackingSyncStatus.COMPLETED,
          eventsIngested: ingested,
          completedAt: now,
        },
      });
    } catch (err) {
      const msg =
        err instanceof CarrierAdapterException
          ? err.normalized.message
          : err instanceof Error
            ? err.message
            : 'Tracking sync failed';

      await this.prisma.shipment.update({
        where: { id: shipment.id },
        data: {
          lastTrackingSyncAt: new Date(),
          lastTrackingSyncStatus: 'FAILED',
          lastTrackingSyncError: msg,
        },
      });

      await this.prisma.trackingSyncJob.update({
        where: { id: job.id },
        data: {
          status: TrackingSyncStatus.FAILED,
          errorMessage: msg,
          completedAt: new Date(),
        },
      });

      throw err;
    }
  }

  private sanitizeRawPayload(payload: Record<string, unknown>): Prisma.InputJsonValue {
    const blockedKeys = new Set([
      'merchantid',
      'tenantid',
      'accountid',
      'carrieraccountid',
      'secret',
      'token',
      'apikey',
      'password',
    ]);
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (blockedKeys.has(k.toLowerCase())) continue;
      clean[k] = v;
    }
    return clean as Prisma.InputJsonValue;
  }
}
