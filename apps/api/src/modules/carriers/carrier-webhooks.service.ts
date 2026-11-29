import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
  forwardRef,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TrackingEventSource, WebhookEventStatus, type Prisma } from '@prisma/client';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { mapTrackingEventToPrisma } from '../tracking/tracking-normalizer';
import { TrackingService } from '../tracking/tracking.service';
import { CarrierAdapterException } from './adapters/carrier-adapter.interface';
import { CarrierAdapterRegistry } from './adapters/carrier-adapter.registry';

@Injectable()
export class CarrierWebhooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: CarrierAdapterRegistry,
    private readonly configService: ConfigService<EnvConfig, true>,
    @Optional()
    @Inject(forwardRef(() => TrackingService))
    private readonly trackingService?: TrackingService,
  ) {}

  async ingestWebhook(params: {
    carrierCode: string;
    headers: Record<string, string | string[] | undefined>;
    rawBody: string;
    payload: Record<string, unknown>;
  }) {
    const carrier = await this.prisma.carrier.findUnique({
      where: { code: params.carrierCode.toUpperCase() },
      include: { capability: true },
    });

    if (!carrier) {
      throw new NotFoundException('Unknown carrier code');
    }

    if (!carrier.capability?.supportsWebhooks) {
      throw new BadRequestException(`Carrier "${carrier.code}" does not support webhooks`);
    }

    const adapter = this.registry.resolve(carrier.adapterKey);
    const webhookSecret = carrier.isDemo
      ? this.configService.get('CREDENTIALS_ENCRYPTION_KEY', { infer: true }).slice(0, 32)
      : undefined;

    let normalized;
    try {
      normalized = adapter.normalizeWebhookEvent({
        headers: params.headers,
        rawBody: params.rawBody,
        payload: params.payload,
        webhookSecret,
      });
    } catch (err) {
      const msg =
        err instanceof CarrierAdapterException ? err.normalized.message : 'Invalid webhook payload';
      throw new BadRequestException(msg);
    }

    if (!normalized.signatureValid) {
      await this.prisma.carrierWebhookEvent.upsert({
        where: {
          carrierId_externalEventId: {
            carrierId: carrier.id,
            externalEventId: normalized.externalEventId,
          },
        },
        update: {},
        create: {
          carrierId: carrier.id,
          carrierCode: carrier.code,
          externalEventId: normalized.externalEventId,
          eventType: normalized.eventType,
          signatureValid: false,
          status: WebhookEventStatus.REJECTED,
          payload: this.sanitizePayload(normalized.payload),
          errorMessage: 'Invalid webhook signature',
        },
      });
      throw new UnauthorizedException('Invalid webhook signature');
    }

    // Idempotent insert: if (carrierId, externalEventId) already exists, return existing without reprocessing
    const existing = await this.prisma.carrierWebhookEvent.findUnique({
      where: {
        carrierId_externalEventId: {
          carrierId: carrier.id,
          externalEventId: normalized.externalEventId,
        },
      },
    });
    if (existing) {
      return { id: existing.id, duplicate: true, status: existing.status };
    }

    const created = await this.prisma.carrierWebhookEvent.create({
      data: {
        carrierId: carrier.id,
        carrierCode: carrier.code,
        externalEventId: normalized.externalEventId,
        eventType: normalized.eventType,
        signatureValid: true,
        status: WebhookEventStatus.RECEIVED,
        payload: this.sanitizePayload(normalized.payload),
      },
    });

    let trackingResult: { matched: boolean; statusTransitioned?: boolean } | undefined;
    if (this.trackingService && typeof normalized.payload['trackingNumber'] === 'string') {
      const trackingNumber = normalized.payload['trackingNumber'].trim();
      const trackingData = adapter.normalizeTrackingEvent
        ? adapter.normalizeTrackingEvent(normalized.payload)
        : null;

      if (trackingNumber && trackingData) {
        const res = await this.trackingService.ingestTrackingEvent({
          carrierId: carrier.id,
          trackingNumber,
          eventType: mapTrackingEventToPrisma(trackingData.eventType),
          originalStatus: trackingData.originalStatus,
          descriptionAr: trackingData.descriptionAr,
          descriptionEn: trackingData.descriptionEn,
          location: trackingData.location,
          eventTimestamp: trackingData.eventTimestamp,
          source: TrackingEventSource.WEBHOOK,
          idempotencyKey: normalized.externalEventId,
          rawPayload: normalized.payload,
        });

        trackingResult = { matched: res.matched, statusTransitioned: res.statusTransitioned };
        await this.prisma.carrierWebhookEvent.update({
          where: { id: created.id },
          data: {
            status: res.matched ? WebhookEventStatus.PROCESSED : WebhookEventStatus.RECEIVED,
            ...(res.matched
              ? { processedAt: new Date() }
              : { errorMessage: 'No matching shipment found for carrier + trackingNumber' }),
          },
        });
      }
    }

    return {
      id: created.id,
      duplicate: false,
      status: trackingResult?.matched ? WebhookEventStatus.PROCESSED : created.status,
      trackingMatched: trackingResult?.matched ?? false,
      statusTransitioned: trackingResult?.statusTransitioned ?? false,
    };
  }

  private sanitizePayload(payload: Record<string, unknown>): Prisma.InputJsonValue {
    // Strip untrusted tenant/account identifiers and secret keys from stored webhook payload
    const blockedKeys = new Set([
      'merchantid',
      'tenantid',
      'accountid',
      'carrieraccountid',
      'secret',
      'token',
    ]);
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (blockedKeys.has(k.toLowerCase())) continue;
      clean[k] = v;
    }
    return clean as Prisma.InputJsonValue;
  }
}
