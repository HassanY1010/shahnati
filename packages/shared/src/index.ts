export type SupportedLocale = 'ar' | 'en';

export const DEFAULT_LOCALE: SupportedLocale = 'ar';
export const DEFAULT_CURRENCY = 'SAR' as const;
export const DEFAULT_TIMEZONE = 'Asia/Riyadh' as const;

export type DependencyStatus = 'up' | 'down' | 'not_configured';

export interface HealthCheckResponse {
  status: 'ok' | 'degraded';
  service: string;
  environment: string;
  timestamp: string;
  timezone: string;
  uptimeSeconds: number;
  dependencies: {
    database: {
      status: DependencyStatus;
      latencyMs?: number;
    };
    redis: {
      status: DependencyStatus;
    };
    storage: {
      status: DependencyStatus;
    };
  };
}

export interface AuthMembershipSummary {
  merchantId: string;
  merchantName: string;
  merchantSlug: string;
  roleCode: string;
  isOwner: boolean;
  permissions: string[];
}

export interface AuthenticatedUserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  platformRoles: string[];
  memberships: AuthMembershipSummary[];
}

export interface AuthSessionResponse {
  accessToken: string;
  user: AuthenticatedUserProfile;
  csrfToken?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type MerchantStatusType = 'PENDING' | 'ACTIVE' | 'SUSPENDED';

export interface MerchantProfileDto {
  id: string;
  name: string;
  slug: string;
  status: MerchantStatusType;
  businessType: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  address: string | null;
  vatNumber: string | null;
  crNumber: string | null;
  settings: Record<string, unknown> | null;
  suspendedAt: string | null;
  suspensionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MerchantMemberDto {
  id: string;
  merchantId: string;
  userId: string;
  isOwner: boolean;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  role: {
    id: string;
    code: string;
    nameAr: string;
    nameEn: string;
  };
  user: {
    id: string;
    email: string;
    fullName: string;
    isActive: boolean;
  };
}

export interface AdminMerchantListItem {
  id: string;
  name: string;
  slug: string;
  status: MerchantStatusType;
  city: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { members: number };
}

export interface AdminUserListItem {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  platformRoles: string[];
  memberships: Array<{
    merchantId: string;
    merchantName: string;
    roleCode: string;
    status: string;
  }>;
}

export interface AuditLogItemDto {
  id: string;
  actorUserId: string | null;
  merchantId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export type StorePlatformType = 'SALLA' | 'ZID' | 'SHOPIFY' | 'CUSTOM_API' | 'MANUAL';
export type StoreStatusType = 'ACTIVE' | 'DISABLED';
export type StoreIntegrationStatusType = 'NOT_CONNECTED' | 'CONNECTED' | 'ERROR' | 'DISABLED';

export interface StoreDto {
  id: string;
  merchantId: string;
  name: string;
  platform: StorePlatformType;
  externalStoreId: string | null;
  storeUrl: string | null;
  businessType: string | null;
  city: string | null;
  status: StoreStatusType;
  integrationStatus: StoreIntegrationStatusType;
  hasCredentials: boolean;
  lastSyncAt: string | null;
  lastSyncStatus: string | null;
  lastSyncError: string | null;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatusType =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'READY_FOR_SHIPPING'
  | 'CANCELLED';
export type PaymentMethodType = 'PREPAID' | 'COD';
export type PaymentStatusType = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface OrderItemDto {
  id: string;
  name: string;
  sku: string | null;
  externalProductId: string | null;
  quantity: number;
  unitPrice: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
}

export interface OrderDto {
  id: string;
  merchantId: string;
  storeId: string | null;
  customerId: string | null;
  orderNumber: string;
  externalOrderId: string | null;
  status: OrderStatusType;
  paymentMethod: PaymentMethodType;
  paymentStatus: PaymentStatusType;
  subtotal: string;
  shippingAmount: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
  currency: string;
  customerNotes: string | null;
  cancellationReason: string | null;
  cancelledAt: string | null;
  source: string;
  createdAt: string;
  updatedAt: string;
  store?: { id: string; name: string; platform: StorePlatformType } | null;
  customer?: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    city: string | null;
    address: string | null;
  } | null;
  items?: OrderItemDto[];
}

export interface OrderImportJobDto {
  id: string;
  merchantId: string;
  storeId: string | null;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  totalRows: number;
  successCount: number;
  failedCount: number;
  skippedCount: number;
  rowErrors: Array<{ row: number; orderNumber?: string; error: string }> | null;
  errorMessage: string | null;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export type CarrierEnvironmentType = 'DEMO' | 'SANDBOX' | 'PRODUCTION';
export type CarrierConnectionStatusType =
  | 'NOT_CONFIGURED'
  | 'SIMULATED_READY'
  | 'CONNECTED'
  | 'ERROR'
  | 'DISABLED';

export interface CarrierCapabilityDto {
  supportsCreateShipment: boolean;
  supportsCancelShipment: boolean;
  supportsTracking: boolean;
  supportsLabels: boolean;
  supportsReturns: boolean;
  supportsCod: boolean;
  supportsWebhooks: boolean;
  maxWeightKg: string;
  supportedRegions: string[];
}

export interface CarrierDto {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  environment: CarrierEnvironmentType;
  isDemo: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  adapterKey: string;
  capability: CarrierCapabilityDto | null;
}

export interface CarrierAccountDto {
  id: string;
  merchantId: string;
  carrierId: string;
  accountLabel: string;
  externalAccountId: string | null;
  status: 'ACTIVE' | 'DISABLED';
  connectionStatus: CarrierConnectionStatusType;
  hasCredentials: boolean;
  settings: Record<string, unknown> | null;
  lastTestedAt: string | null;
  lastTestMessage: string | null;
  createdAt: string;
  updatedAt: string;
  carrier?: CarrierDto;
}

export type RateSourceType = 'CARRIER_API' | 'RATE_CARD' | 'DEMO_SIMULATED';
export type QuoteStatusType = 'VALID' | 'EXPIRED' | 'REJECTED' | 'FAILED';

export interface QuoteBreakdownItemDto {
  code: string;
  labelAr: string;
  labelEn: string;
  amount: string;
  taxable: boolean;
}

export interface ShippingQuoteDto {
  id: string;
  merchantId: string;
  orderId: string | null;
  carrierId: string;
  carrierCode: string;
  carrierNameAr: string;
  carrierNameEn: string;
  serviceId: string | null;
  serviceCode: string | null;
  serviceNameAr: string | null;
  serviceNameEn: string | null;
  originCity: string;
  destinationCity: string;
  actualWeightKg: string;
  volumetricWeightKg: string;
  chargeableWeightKg: string;
  paymentMethod: PaymentMethodType;
  codAmount: string;
  basePrice: string;
  additionalCharges: string;
  markupAmount: string;
  subtotalBeforeVat: string;
  vatAmount: string;
  totalPrice: string;
  currency: string;
  estimatedDaysMin: number | null;
  estimatedDaysMax: number | null;
  source: RateSourceType;
  isDemo: boolean;
  status: QuoteStatusType;
  failureReason: string | null;
  expiresAt: string;
  items: QuoteBreakdownItemDto[];
}

export interface RateComparisonResponse {
  quotes: ShippingQuoteDto[];
  cheapestQuoteId: string | null;
  fastestQuoteId: string | null;
  bestBalancedQuoteId: string | null;
  failedCarriers: Array<{
    carrierId: string;
    carrierCode: string;
    reason: string;
  }>;
}

export interface ShippingZoneDto {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  cities: string[];
  isRemote: boolean;
  isActive: boolean;
}

export type ShipmentStatusType =
  | 'DRAFT'
  | 'PENDING_BOOKING'
  | 'BOOKING'
  | 'BOOKED'
  | 'BOOKING_UNKNOWN'
  | 'LABEL_PENDING'
  | 'LABEL_READY'
  | 'FAILED'
  | 'CANCEL_PENDING'
  | 'CANCELLED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERY_FAILED'
  | 'DELIVERED'
  | 'RETURNED';

export interface ShipmentAddressSnapshot {
  contactName: string;
  phone: string;
  city: string;
  district?: string;
  street?: string;
}

export interface ShipmentLabelDto {
  id: string;
  shipmentId: string;
  storagePath: string;
  fileType: string;
  fileSize: number;
  labelFormat: 'PDF' | 'ZPL';
  status: 'PENDING' | 'READY' | 'FAILED';
  generatedAt: string | null;
}

export interface ShipmentStatusHistoryDto {
  id: string;
  fromStatus: ShipmentStatusType | null;
  toStatus: ShipmentStatusType;
  source: string;
  reason: string | null;
  createdAt: string;
}

export interface ShipmentDto {
  id: string;
  merchantId: string;
  orderId: string;
  carrierId: string;
  shippingQuoteId: string;
  internalShipmentNumber: string;
  carrierReference: string | null;
  trackingNumber: string | null;
  shipmentStatus: ShipmentStatusType;
  paymentType: PaymentMethodType;
  declaredValue: string;
  shippingCost: string;
  currency: string;
  isDemo: boolean;
  pickupAddress: ShipmentAddressSnapshot;
  deliveryAddress: ShipmentAddressSnapshot;
  bookedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  carrier?: { code: string; nameAr: string; nameEn: string; isDemo: boolean };
  label?: ShipmentLabelDto | null;
  statusHistory?: ShipmentStatusHistoryDto[];
}

export type TrackingEventTypeValue =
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

export type TrackingEventSourceValue = 'WEBHOOK' | 'POLLING' | 'MANUAL' | 'DEMO';

export interface TrackingEventDto {
  id: string;
  shipmentId: string;
  carrierId: string;
  trackingNumber: string;
  eventType: TrackingEventTypeValue;
  originalStatus: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  location: string | null;
  eventTimestamp: string;
  source: TrackingEventSourceValue;
  createdAt: string;
}

export interface ShipmentTrackingTimelineDto {
  shipmentId: string;
  internalShipmentNumber: string;
  trackingNumber: string | null;
  shipmentStatus: ShipmentStatusType;
  isDemo: boolean;
  carrier: { code: string; nameAr: string; nameEn: string; isDemo: boolean };
  lastTrackingEventAt: string | null;
  lastTrackingSyncAt: string | null;
  lastTrackingSyncStatus: string | null;
  lastTrackingSyncError: string | null;
  events: TrackingEventDto[];
}

export type ReturnStatusType =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'LABEL_PENDING'
  | 'LABEL_READY'
  | 'PICKUP_SCHEDULED'
  | 'IN_TRANSIT'
  | 'RECEIVED'
  | 'INSPECTED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ReturnItemDto {
  id: string;
  shipmentItemId: string;
  orderItemId: string | null;
  name: string;
  sku: string | null;
  quantity: number;
  condition: string | null;
}

export interface ReturnLabelDto {
  id: string;
  returnRequestId: string;
  storagePath: string;
  fileType: string;
  fileSize: number;
  labelFormat: 'PDF' | 'ZPL';
  status: 'PENDING' | 'READY' | 'FAILED';
  generatedAt: string | null;
}

export interface ReturnStatusHistoryDto {
  id: string;
  fromStatus: ReturnStatusType | null;
  toStatus: ReturnStatusType;
  source: string;
  reason: string | null;
  createdAt: string;
}

export interface ReturnRequestDto {
  id: string;
  merchantId: string;
  originalShipmentId: string;
  originalOrderId: string;
  returnNumber: string;
  reason: string;
  customerNotes: string | null;
  status: ReturnStatusType;
  rejectionReason: string | null;
  cancellationReason: string | null;
  inspectionNotes: string | null;
  returnTrackingNumber: string | null;
  returnCarrierReference: string | null;
  isDemo: boolean;
  requestedAt: string;
  approvedAt: string | null;
  rejectedAt: string | null;
  receivedAt: string | null;
  inspectedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  items?: ReturnItemDto[];
  label?: ReturnLabelDto | null;
  statusHistory?: ReturnStatusHistoryDto[];
}

export type CodStatusType =
  | 'PENDING'
  | 'COLLECTED'
  | 'PARTIALLY_REMITTED'
  | 'REMITTED'
  | 'SETTLED'
  | 'FAILED'
  | 'DISPUTED'
  | 'REVERSED';

export type SettlementStatusType =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'PAID'
  | 'REJECTED'
  | 'CANCELLED';

export interface WalletSummaryDto {
  id: string;
  merchantId: string;
  availableBalance: string;
  pendingCodBalance: string;
  reservedBalance: string;
  currency: string;
  version: number;
}

export interface WalletTransactionDto {
  id: string;
  type: string;
  direction: 'DEBIT' | 'CREDIT';
  amount: string;
  balanceAfter: string;
  currency: string;
  description: string;
  journalEntryId: string;
  createdAt: string;
}

export interface CodCollectionDto {
  id: string;
  merchantId: string;
  shipmentId: string;
  orderId: string;
  carrierId: string;
  expectedAmount: string;
  collectedAmount: string | null;
  remittedAmount: string;
  currency: string;
  status: CodStatusType;
  source: string | null;
  proofReference: string | null;
  collectedAt: string | null;
  createdAt: string;
}

export interface SettlementDto {
  id: string;
  merchantId: string;
  settlementNumber: string;
  periodStart: string;
  periodEnd: string;
  openingBalance: string;
  grossCredits: string;
  totalDeductions: string;
  netPayoutAmount: string;
  closingBalance: string;
  currency: string;
  status: SettlementStatusType;
  paymentReference: string | null;
  paidAt: string | null;
  approvedAt: string | null;
  createdAt: string;
}

export type BillingCycleType = 'MONTHLY' | 'YEARLY' | 'QUARTERLY' | 'CUSTOM';

export type SubscriptionStatusType =
  | 'TRIALING'
  | 'ACTIVE'
  | 'PAST_DUE'
  | 'SUSPENDED'
  | 'CANCELED'
  | 'EXPIRED';

export type InvoiceStatusType = 'DRAFT' | 'OPEN' | 'PAID' | 'VOID' | 'OVERDUE';

export interface SubscriptionPlanDto {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  price: string;
  currency: string;
  billingCycle: BillingCycleType;
  trialDays: number;
  gracePeriodDays: number;
  maxStores: number | null;
  maxMonthlyShipments: number | null;
  maxMonthlyOrders: number | null;
  maxTeamMembers: number | null;
  features: Record<string, boolean> | null;
  version: number;
  isActive: boolean;
}

export interface MerchantSubscriptionDto {
  id: string;
  merchantId: string;
  planId: string;
  status: SubscriptionStatusType;
  billingCycle: BillingCycleType;
  planSnapshot: Record<string, unknown>;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  trialEndsAt: string | null;
  graceEndsAt: string | null;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  plan?: SubscriptionPlanDto;
}

export interface SubscriptionInvoiceDto {
  id: string;
  merchantId: string;
  subscriptionId: string;
  invoiceNumber: string;
  status: InvoiceStatusType;
  planCode: string;
  planNameAr: string;
  planNameEn: string;
  periodStart: string;
  periodEnd: string;
  subtotal: string;
  discountAmount: string;
  taxRatePercent: string;
  taxAmount: string;
  totalAmount: string;
  currency: string;
  dueAt: string;
  paidAt: string | null;
  createdAt: string;
}

export interface NotificationDto {
  id: string;
  merchantId: string;
  userId: string | null;
  type: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  referenceType: string | null;
  referenceId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPreferenceDto {
  id: string;
  notificationType: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
}

export type AnalyticsDatePreset =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'custom';

export type ReportTypeValue =
  | 'ORDERS'
  | 'SHIPMENTS'
  | 'CARRIER_PERFORMANCE'
  | 'RETURNS'
  | 'COD'
  | 'FINANCIAL_TRANSACTIONS'
  | 'INVOICES_PAYMENTS'
  | 'SUBSCRIPTIONS'
  | 'MERCHANT_PERFORMANCE'
  | 'PLATFORM_OVERVIEW';

export type ReportExportFormatValue = 'CSV' | 'XLSX' | 'PDF';
export type ReportJobStatusValue = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface ReportExportJobDto {
  id: string;
  merchantId: string | null;
  scope: string;
  reportType: ReportTypeValue;
  format: ReportExportFormatValue;
  status: ReportJobStatusValue;
  rowCount: number | null;
  fileSizeBytes: number | null;
  errorMessage: string | null;
  expiresAt: string | null;
  completedAt: string | null;
  createdAt: string;
}
