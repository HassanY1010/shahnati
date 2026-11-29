import type { CarrierConnectionStatus } from '@prisma/client';

export type CarrierErrorCategory =
  | 'TRANSIENT'
  | 'PERMANENT'
  | 'AUTH'
  | 'CONFIGURATION'
  | 'TIMEOUT';

export interface NormalizedCarrierError {
  category: CarrierErrorCategory;
  code: string;
  message: string;
  retryable: boolean;
}

export class CarrierAdapterException extends Error {
  constructor(public readonly normalized: NormalizedCarrierError) {
    super(normalized.message);
    this.name = 'CarrierAdapterException';
  }
}

export interface CarrierCapabilitiesSpec {
  supportsCreateShipment: boolean;
  supportsCancelShipment: boolean;
  supportsTracking: boolean;
  supportsLabels: boolean;
  supportsReturns: boolean;
  supportsCod: boolean;
  supportsWebhooks: boolean;
  maxWeightKg: number;
  supportedRegions: string[];
}

export interface CarrierConfigValidationResult {
  valid: boolean;
  missingFields: string[];
}

export interface CarrierConnectionTestResult {
  connectionStatus: CarrierConnectionStatus;
  isDemo: boolean;
  message: string;
}

export interface NormalizedWebhookEvent {
  externalEventId: string;
  eventType: string;
  signatureValid: boolean;
  carrierReference?: string;
  trackingNumber?: string;
  payload: Record<string, unknown>;
}

export interface RateQuoteRequest {
  originCountry: string;
  originCity: string;
  originZoneCode: string;
  destinationCountry: string;
  destinationCity: string;
  destinationZoneCode: string;
  isRemoteDestination: boolean;
  actualWeightKg: string;
  lengthCm?: string;
  widthCm?: string;
  heightCm?: string;
  volumetricDivisor: number;
  minChargeableWeightKg: string;
  paymentMethod: 'PREPAID' | 'COD';
  codAmount: string;
  declaredValue?: string;
  serviceCode: string;
  estimatedDaysMin: number | null;
  estimatedDaysMax: number | null;
}

export interface RateBreakdownLine {
  code: string;
  labelAr: string;
  labelEn: string;
  amount: string;
  taxable: boolean;
}

export interface NormalizedRateQuoteResult {
  carrierCode: string;
  serviceCode: string;
  actualWeightKg: string;
  volumetricWeightKg: string;
  chargeableWeightKg: string;
  basePrice: string;
  additionalCharges: string;
  currency: string;
  estimatedDaysMin: number | null;
  estimatedDaysMax: number | null;
  source: 'CARRIER_API' | 'RATE_CARD' | 'DEMO_SIMULATED';
  isDemo: boolean;
  breakdown: RateBreakdownLine[];
}

export interface CarrierBookingRequest {
  internalShipmentNumber: string;
  bookingIdempotencyKey: string;
  serviceCode: string;
  paymentMethod: 'PREPAID' | 'COD';
  declaredValue: string;
  weightKg: string;
  pickupAddress: Record<string, unknown>;
  deliveryAddress: Record<string, unknown>;
}

export interface CarrierBookingResult {
  carrierReference: string;
  trackingNumber: string;
  isDemo: boolean;
  rawMeta?: Record<string, unknown>;
}

export interface CarrierCancelRequest {
  carrierReference: string;
  trackingNumber: string;
  reason?: string;
}

export interface CarrierCancelResult {
  cancelled: boolean;
  isDemo: boolean;
  message: string;
}

export interface CarrierLabelRequest {
  carrierReference: string;
  trackingNumber: string;
  format: 'PDF' | 'ZPL';
}

export interface CarrierLabelResult {
  format: 'PDF' | 'ZPL';
  isDemo: boolean;
  externalLabelBuffer?: Buffer;
  barcodeValue: string;
}

export type NormalizedTrackingEventCode =
  | 'SHIPMENT_CREATED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'ARRIVED_AT_FACILITY'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERY_ATTEMPT_FAILED'
  | 'DELIVERED'
  | 'RETURN_INITIATED'
  | 'RETURNED_TO_SENDER'
  | 'EXCEPTION'
  | 'UNKNOWN';

export interface NormalizedTrackingEventData {
  eventType: NormalizedTrackingEventCode;
  originalStatus: string;
  descriptionAr?: string;
  descriptionEn?: string;
  location?: string;
  eventTimestamp: Date;
  idempotencyKey: string;
  isDemo: boolean;
  rawPayload?: Record<string, unknown>;
}

export interface CarrierTrackShipmentRequest {
  trackingNumber: string;
  carrierReference?: string;
}

export interface CarrierTrackShipmentResult {
  trackingNumber: string;
  isDemo: boolean;
  events: NormalizedTrackingEventData[];
}

export interface CarrierAdapter {
  readonly adapterKey: string;
  readonly isDemo: boolean;

  validateConfiguration(
    credentials: Record<string, unknown>,
    settings?: Record<string, unknown>,
  ): CarrierConfigValidationResult;

  testConnection(
    credentials: Record<string, unknown>,
    settings?: Record<string, unknown>,
  ): Promise<CarrierConnectionTestResult>;

  getCapabilities(): CarrierCapabilitiesSpec;

  normalizeError(error: unknown): NormalizedCarrierError;

  normalizeWebhookEvent(params: {
    headers: Record<string, string | string[] | undefined>;
    rawBody: string;
    payload: Record<string, unknown>;
    webhookSecret?: string;
  }): NormalizedWebhookEvent;

  getRates?(
    request: RateQuoteRequest,
    credentials?: Record<string, unknown>,
  ): Promise<NormalizedRateQuoteResult>;

  createShipment?(
    request: CarrierBookingRequest,
    credentials?: Record<string, unknown>,
  ): Promise<CarrierBookingResult>;

  cancelShipment?(
    request: CarrierCancelRequest,
    credentials?: Record<string, unknown>,
  ): Promise<CarrierCancelResult>;

  getLabel?(
    request: CarrierLabelRequest,
    credentials?: Record<string, unknown>,
  ): Promise<CarrierLabelResult>;

  trackShipment?(
    request: CarrierTrackShipmentRequest,
    credentials?: Record<string, unknown>,
  ): Promise<CarrierTrackShipmentResult>;

  normalizeTrackingEvent?(payload: Record<string, unknown>): NormalizedTrackingEventData;

  getTracking?(trackingNumber: string): Promise<unknown>;
}
