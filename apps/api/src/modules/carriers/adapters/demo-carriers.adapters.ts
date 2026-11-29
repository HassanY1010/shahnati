import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { CarrierConnectionStatus } from '@prisma/client';
import Decimal from 'decimal.js';
import {
  CarrierAdapterException,
  type CarrierAdapter,
  type CarrierBookingRequest,
  type CarrierBookingResult,
  type CarrierCancelRequest,
  type CarrierCancelResult,
  type CarrierCapabilitiesSpec,
  type CarrierConfigValidationResult,
  type CarrierConnectionTestResult,
  type CarrierLabelRequest,
  type CarrierLabelResult,
  type CarrierTrackShipmentRequest,
  type CarrierTrackShipmentResult,
  type NormalizedTrackingEventCode,
  type NormalizedTrackingEventData,
  type NormalizedCarrierError,
  type NormalizedRateQuoteResult,
  type NormalizedWebhookEvent,
  type RateBreakdownLine,
  type RateQuoteRequest,
} from './carrier-adapter.interface';

abstract class BaseDemoCarrierAdapter implements CarrierAdapter {
  abstract readonly adapterKey: string;
  readonly isDemo = true;
  protected abstract readonly requiredCreds: string[];
  protected abstract readonly capabilities: CarrierCapabilitiesSpec;

  validateConfiguration(credentials: Record<string, unknown>): CarrierConfigValidationResult {
    const missingFields = this.requiredCreds.filter((key) => {
      const val = credentials[key];
      return typeof val !== 'string' || val.trim().length === 0;
    });
    return { valid: missingFields.length === 0, missingFields };
  }

  async testConnection(credentials: Record<string, unknown>): Promise<CarrierConnectionTestResult> {
    const check = this.validateConfiguration(credentials);
    if (!check.valid) {
      return {
        connectionStatus: CarrierConnectionStatus.NOT_CONFIGURED,
        isDemo: true,
        message: `Demo configuration incomplete. Missing: ${check.missingFields.join(', ')}`,
      };
    }

    if (credentials['simulateError'] === 'AUTH') {
      throw new CarrierAdapterException({
        category: 'AUTH',
        code: 'DEMO_AUTH_FAILED',
        message: 'Simulated authentication failure (demo)',
        retryable: false,
      });
    }

    if (credentials['simulateError'] === 'TIMEOUT') {
      throw new CarrierAdapterException({
        category: 'TIMEOUT',
        code: 'DEMO_TIMEOUT',
        message: 'Simulated upstream timeout (demo)',
        retryable: true,
      });
    }

    // Demo carriers NEVER return CONNECTED — only SIMULATED_READY
    return {
      connectionStatus: CarrierConnectionStatus.SIMULATED_READY,
      isDemo: true,
      message: `${this.adapterKey} simulated connection verified (Demo environment only — not a live external carrier).`,
    };
  }

  getCapabilities(): CarrierCapabilitiesSpec {
    return this.capabilities;
  }

  normalizeError(error: unknown): NormalizedCarrierError {
    if (error instanceof CarrierAdapterException) {
      return error.normalized;
    }
    const rawMsg = error instanceof Error ? error.message : 'Unknown carrier error';
    const lower = rawMsg.toLowerCase();
    if (lower.includes('timeout')) {
      return { category: 'TIMEOUT', code: 'CARRIER_TIMEOUT', message: 'Carrier request timed out', retryable: true };
    }
    if (lower.includes('unauthorized') || lower.includes('invalid key')) {
      return { category: 'AUTH', code: 'CARRIER_AUTH_ERROR', message: 'Carrier authentication failed', retryable: false };
    }
    if (lower.includes('econnreset') || lower.includes('503')) {
      return { category: 'TRANSIENT', code: 'CARRIER_UNAVAILABLE', message: 'Temporary carrier unavailability', retryable: true };
    }
    return {
      category: 'PERMANENT',
      code: 'CARRIER_ERROR',
      message: 'Carrier operation failed',
      retryable: false,
    };
  }

  normalizeWebhookEvent(params: {
    headers: Record<string, string | string[] | undefined>;
    rawBody: string;
    payload: Record<string, unknown>;
    webhookSecret?: string;
  }): NormalizedWebhookEvent {
    const externalEventId = String(params.payload['eventId'] ?? '').trim();
    const eventType = String(params.payload['eventType'] ?? '').trim();
    if (!externalEventId || !eventType) {
      throw new CarrierAdapterException({
        category: 'PERMANENT',
        code: 'INVALID_WEBHOOK_PAYLOAD',
        message: 'Webhook payload must include eventId and eventType',
        retryable: false,
      });
    }

    let signatureValid = false;
    const sigHeader = params.headers['x-demo-signature'];
    const signature = Array.isArray(sigHeader) ? sigHeader[0] : sigHeader;

    if (this.capabilities.supportsWebhooks && params.webhookSecret && signature) {
      const expected = createHmac('sha256', params.webhookSecret)
        .update(params.rawBody)
        .digest('hex');
      const a = Buffer.from(expected);
      const b = Buffer.from(signature);
      signatureValid = a.length === b.length && timingSafeEqual(a, b);
    }

    return {
      externalEventId,
      eventType,
      signatureValid,
      carrierReference:
        typeof params.payload['carrierReference'] === 'string'
          ? params.payload['carrierReference']
          : undefined,
      trackingNumber:
        typeof params.payload['trackingNumber'] === 'string'
          ? params.payload['trackingNumber']
          : undefined,
      payload: params.payload,
    };
  }

  protected abstract readonly demoPricingProfile: {
    baseWeightKg: number;
    basePrice: string;
    extraKgPrice: string;
    remoteAreaFee: string;
    codFeeFlat: string;
    codFeePercent: string;
    fuelSurchargePercent: string;
  };

  async getRates(
    request: RateQuoteRequest,
    credentials: Record<string, unknown> = {},
  ): Promise<NormalizedRateQuoteResult> {
    if (credentials['simulateRateFailure'] === true) {
      throw new CarrierAdapterException({
        category: 'TRANSIENT',
        code: 'DEMO_RATE_UNAVAILABLE',
        message: `${this.adapterKey} simulated rate failure`,
        retryable: true,
      });
    }

    if (!this.capabilities.supportedRegions.includes(request.destinationZoneCode)) {
      throw new CarrierAdapterException({
        category: 'CONFIGURATION',
        code: 'UNSUPPORTED_REGION',
        message: `${this.adapterKey} does not cover destination zone ${request.destinationZoneCode}`,
        retryable: false,
      });
    }

    if (request.paymentMethod === 'COD' && !this.capabilities.supportsCod) {
      throw new CarrierAdapterException({
        category: 'CONFIGURATION',
        code: 'COD_NOT_SUPPORTED',
        message: `${this.adapterKey} does not support Cash on Delivery (COD)`,
        retryable: false,
      });
    }

    const actualWeight = new Decimal(request.actualWeightKg);
    let volumetricWeight = new Decimal(0);
    if (request.lengthCm && request.widthCm && request.heightCm) {
      volumetricWeight = new Decimal(request.lengthCm)
        .mul(request.widthCm)
        .mul(request.heightCm)
        .div(request.volumetricDivisor)
        .toDecimalPlaces(3, Decimal.ROUND_HALF_UP);
    }

    const minWeight = new Decimal(request.minChargeableWeightKg);
    const chargeableWeight = Decimal.max(actualWeight, volumetricWeight, minWeight).toDecimalPlaces(
      3,
      Decimal.ROUND_HALF_UP,
    );

    if (chargeableWeight.gt(this.capabilities.maxWeightKg)) {
      throw new CarrierAdapterException({
        category: 'CONFIGURATION',
        code: 'WEIGHT_EXCEEDS_MAX',
        message: `Chargeable weight ${chargeableWeight.toFixed(3)}kg exceeds ${this.adapterKey} max ${this.capabilities.maxWeightKg}kg`,
        retryable: false,
      });
    }

    const profile = this.demoPricingProfile;
    const basePrice = new Decimal(profile.basePrice).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const breakdown: RateBreakdownLine[] = [
      {
        code: 'BASE_SHIPPING',
        labelAr: 'رسوم الشحن الأساسية (تجريبي)',
        labelEn: 'Base Shipping (Demo)',
        amount: basePrice.toFixed(2),
        taxable: true,
      },
    ];

    let additional = new Decimal(0);

    // Extra weight charge
    const baseKg = new Decimal(profile.baseWeightKg);
    if (chargeableWeight.gt(baseKg)) {
      const extraKg = chargeableWeight.minus(baseKg).ceil();
      const extraFee = extraKg
        .mul(profile.extraKgPrice)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      additional = additional.plus(extraFee);
      breakdown.push({
        code: 'EXTRA_WEIGHT',
        labelAr: 'رسوم الوزن الإضافي',
        labelEn: 'Extra Weight Fee',
        amount: extraFee.toFixed(2),
        taxable: true,
      });
    }

    // Remote area fee
    if (request.isRemoteDestination && new Decimal(profile.remoteAreaFee).gt(0)) {
      const remoteFee = new Decimal(profile.remoteAreaFee).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      additional = additional.plus(remoteFee);
      breakdown.push({
        code: 'REMOTE_AREA',
        labelAr: 'رسوم المنطقة النائية',
        labelEn: 'Remote Area Surcharge',
        amount: remoteFee.toFixed(2),
        taxable: true,
      });
    }

    // COD fee
    if (request.paymentMethod === 'COD') {
      const codAmount = new Decimal(request.codAmount || '0');
      const codFee = new Decimal(profile.codFeeFlat)
        .plus(codAmount.mul(profile.codFeePercent))
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      if (codFee.gt(0)) {
        additional = additional.plus(codFee);
        breakdown.push({
          code: 'COD_FEE',
          labelAr: 'رسوم الدفع عند الاستلام (COD)',
          labelEn: 'COD Handling Fee',
          amount: codFee.toFixed(2),
          taxable: true,
        });
      }
    }

    // Fuel surcharge on base + extra weight
    const fuelPercent = new Decimal(profile.fuelSurchargePercent);
    if (fuelPercent.gt(0)) {
      const fuelFee = basePrice.mul(fuelPercent).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      additional = additional.plus(fuelFee);
      breakdown.push({
        code: 'FUEL_SURCHARGE',
        labelAr: 'رسوم الوقود',
        labelEn: 'Fuel Surcharge',
        amount: fuelFee.toFixed(2),
        taxable: true,
      });
    }

    return {
      carrierCode: this.adapterKey,
      serviceCode: request.serviceCode,
      actualWeightKg: actualWeight.toFixed(3),
      volumetricWeightKg: volumetricWeight.toFixed(3),
      chargeableWeightKg: chargeableWeight.toFixed(3),
      basePrice: basePrice.toFixed(2),
      additionalCharges: additional.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
      currency: 'SAR',
      estimatedDaysMin: request.estimatedDaysMin,
      estimatedDaysMax: request.estimatedDaysMax,
      source: 'DEMO_SIMULATED',
      isDemo: true,
      breakdown,
    };
  }

  async createShipment(
    request: CarrierBookingRequest,
    credentials: Record<string, unknown> = {},
  ): Promise<CarrierBookingResult> {
    if (credentials['simulateBookingTimeout'] === true) {
      throw new CarrierAdapterException({
        category: 'TIMEOUT',
        code: 'DEMO_BOOKING_TIMEOUT',
        message: `${this.adapterKey} booking timed out (outcome unknown)`,
        retryable: true,
      });
    }
    if (credentials['simulateBookingError'] === true) {
      throw new CarrierAdapterException({
        category: 'PERMANENT',
        code: 'DEMO_BOOKING_REJECTED',
        message: `${this.adapterKey} simulated booking rejection`,
        retryable: false,
      });
    }

    const suffix = randomBytes(4).toString('hex').toUpperCase();
    const prefix = this.adapterKey.replace('DEMO_CARRIER_', '');
    return {
      carrierReference: `DEMO-REF-${prefix}-${suffix}`,
      trackingNumber: `SHN-DEMO-${prefix}-${suffix}`,
      isDemo: true,
      rawMeta: {
        simulated: true,
        bookingIdempotencyKey: request.bookingIdempotencyKey,
      },
    };
  }

  async cancelShipment(
    request: CarrierCancelRequest,
    credentials: Record<string, unknown> = {},
  ): Promise<CarrierCancelResult> {
    if (!this.capabilities.supportsCancelShipment) {
      throw new CarrierAdapterException({
        category: 'CONFIGURATION',
        code: 'CANCEL_NOT_SUPPORTED',
        message: `${this.adapterKey} does not support shipment cancellation`,
        retryable: false,
      });
    }
    if (credentials['simulateCancelFailure'] === true) {
      throw new CarrierAdapterException({
        category: 'TRANSIENT',
        code: 'DEMO_CANCEL_FAILED',
        message: `${this.adapterKey} simulated cancellation failure`,
        retryable: true,
      });
    }
    return {
      cancelled: true,
      isDemo: true,
      message: `Simulated cancellation confirmed for ${request.trackingNumber}`,
    };
  }

  async getLabel(request: CarrierLabelRequest): Promise<CarrierLabelResult> {
    if (request.format === 'ZPL') {
      throw new CarrierAdapterException({
        category: 'CONFIGURATION',
        code: 'ZPL_NOT_SUPPORTED',
        message: `${this.adapterKey} demo label generator supports PDF format only`,
        retryable: false,
      });
    }
    return {
      format: 'PDF',
      isDemo: true,
      barcodeValue: request.trackingNumber,
    };
  }

  normalizeTrackingEvent(payload: Record<string, unknown>): NormalizedTrackingEventData {
    const rawStatus = String(payload['status'] ?? payload['eventType'] ?? 'UNKNOWN')
      .trim()
      .toUpperCase();

    const statusMap: Record<string, NormalizedTrackingEventCode> = {
      SHIPMENT_CREATED: 'SHIPMENT_CREATED',
      CREATED: 'SHIPMENT_CREATED',
      PICKED_UP: 'PICKED_UP',
      IN_TRANSIT: 'IN_TRANSIT',
      ARRIVED_AT_FACILITY: 'ARRIVED_AT_FACILITY',
      OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
      DELIVERY_ATTEMPT_FAILED: 'DELIVERY_ATTEMPT_FAILED',
      DELIVERY_FAILED: 'DELIVERY_ATTEMPT_FAILED',
      DELIVERED: 'DELIVERED',
      RETURN_INITIATED: 'RETURN_INITIATED',
      RETURNED_TO_SENDER: 'RETURNED_TO_SENDER',
      RETURNED: 'RETURNED_TO_SENDER',
      EXCEPTION: 'EXCEPTION',
    };

    const eventType: NormalizedTrackingEventCode = statusMap[rawStatus] ?? 'UNKNOWN';
    const rawTs = payload['timestamp'] ?? payload['eventTimestamp'];
    const eventTimestamp =
      typeof rawTs === 'string' && !Number.isNaN(Date.parse(rawTs))
        ? new Date(rawTs)
        : new Date();

    const trackingNumber = String(payload['trackingNumber'] ?? '');
    const externalEventId = payload['eventId'] ? String(payload['eventId']) : undefined;
    const idempotencyKey =
      externalEventId ?? `${trackingNumber}:${rawStatus}:${eventTimestamp.toISOString()}`;

    return {
      eventType,
      originalStatus: rawStatus,
      descriptionAr:
        typeof payload['descriptionAr'] === 'string'
          ? payload['descriptionAr']
          : `تحديث تتبع تجريبي: ${rawStatus}`,
      descriptionEn:
        typeof payload['descriptionEn'] === 'string'
          ? payload['descriptionEn']
          : `Demo tracking update: ${rawStatus}`,
      location: typeof payload['location'] === 'string' ? payload['location'] : undefined,
      eventTimestamp,
      idempotencyKey,
      isDemo: true,
    };
  }

  async trackShipment(
    request: CarrierTrackShipmentRequest,
  ): Promise<CarrierTrackShipmentResult> {
    const now = Date.now();
    return {
      trackingNumber: request.trackingNumber,
      isDemo: true,
      events: [
        this.normalizeTrackingEvent({
          trackingNumber: request.trackingNumber,
          eventId: `demo-created-${request.trackingNumber}`,
          status: 'SHIPMENT_CREATED',
          descriptionAr: 'تم إنشاء الشحنة لدى الناقل التجريبي',
          descriptionEn: 'Shipment created at Demo Carrier',
          location: 'الرياض - مركز الفرز',
          timestamp: new Date(now - 3600_000).toISOString(),
        }),
        this.normalizeTrackingEvent({
          trackingNumber: request.trackingNumber,
          eventId: `demo-transit-${request.trackingNumber}`,
          status: 'IN_TRANSIT',
          descriptionAr: 'الشحنة في طريقها إلى مدينة الوجهة (محاكاة)',
          descriptionEn: 'Shipment in transit to destination city (Demo)',
          location: 'طريق الرياض - جدة السريع',
          timestamp: new Date(now - 1800_000).toISOString(),
        }),
      ],
    };
  }
}

export class DemoCarrierAAdapter extends BaseDemoCarrierAdapter {
  readonly adapterKey = 'DEMO_CARRIER_A';
  protected readonly requiredCreds = ['apiKey', 'accountNumber'];
  protected readonly capabilities: CarrierCapabilitiesSpec = {
    supportsCreateShipment: true,
    supportsCancelShipment: true,
    supportsTracking: true,
    supportsLabels: true,
    supportsReturns: true,
    supportsCod: true,
    supportsWebhooks: true,
    maxWeightKg: 30,
    supportedRegions: ['CENTRAL', 'WESTERN', 'EASTERN', 'NORTHERN', 'SOUTHERN'],
  };
  protected readonly demoPricingProfile = {
    baseWeightKg: 5,
    basePrice: '24.00',
    extraKgPrice: '3.50',
    remoteAreaFee: '10.00',
    codFeeFlat: '5.00',
    codFeePercent: '0.015',
    fuelSurchargePercent: '0.05',
  };
}

export class DemoCarrierBAdapter extends BaseDemoCarrierAdapter {
  readonly adapterKey = 'DEMO_CARRIER_B';
  protected readonly requiredCreds = ['clientId', 'clientSecret'];
  protected readonly capabilities: CarrierCapabilitiesSpec = {
    supportsCreateShipment: true,
    supportsCancelShipment: true,
    supportsTracking: true,
    supportsLabels: true,
    supportsReturns: false,
    supportsCod: true,
    supportsWebhooks: false,
    maxWeightKg: 50,
    supportedRegions: ['CENTRAL', 'WESTERN', 'EASTERN'],
  };
  protected readonly demoPricingProfile = {
    baseWeightKg: 5,
    basePrice: '18.00',
    extraKgPrice: '2.50',
    remoteAreaFee: '0.00',
    codFeeFlat: '7.00',
    codFeePercent: '0.02',
    fuelSurchargePercent: '0.03',
  };
}

export class DemoCarrierCAdapter extends BaseDemoCarrierAdapter {
  readonly adapterKey = 'DEMO_CARRIER_C';
  protected readonly requiredCreds = ['token'];
  protected readonly capabilities: CarrierCapabilitiesSpec = {
    supportsCreateShipment: true,
    supportsCancelShipment: false,
    supportsTracking: true,
    supportsLabels: true,
    supportsReturns: false,
    supportsCod: false,
    supportsWebhooks: false,
    maxWeightKg: 25,
    supportedRegions: ['CENTRAL', 'WESTERN'],
  };
  protected readonly demoPricingProfile = {
    baseWeightKg: 3,
    basePrice: '14.00',
    extraKgPrice: '2.00',
    remoteAreaFee: '0.00',
    codFeeFlat: '0.00',
    codFeePercent: '0.00',
    fuelSurchargePercent: '0.00',
  };
}
