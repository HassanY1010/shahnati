import { BillingCycle, SubscriptionStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumberString,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreatePlanDto {
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  code!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nameAr!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nameEn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionAr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionEn?: string;

  @IsNumberString()
  price!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  currency = 'SAR';

  @IsEnum(BillingCycle)
  billingCycle: BillingCycle = BillingCycle.MONTHLY;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  trialDays = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  gracePeriodDays = 3;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxStores?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxMonthlyShipments?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxMonthlyOrders?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxTeamMembers?: number;

  @IsOptional()
  @IsObject()
  features?: Record<string, boolean>;
}

export class UpdatePlanDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nameAr?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nameEn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionAr?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionEn?: string;

  @IsOptional()
  @IsNumberString()
  price?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  trialDays?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  gracePeriodDays?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxStores?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxMonthlyShipments?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxMonthlyOrders?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxTeamMembers?: number | null;

  @IsOptional()
  @IsObject()
  features?: Record<string, boolean>;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class StartSubscriptionDto {
  @IsUUID()
  planId!: string;

  @IsOptional()
  @IsBoolean()
  useTrial?: boolean;

  @IsOptional()
  @IsNumberString()
  discountAmount?: string;

  @IsOptional()
  @IsNumberString()
  taxRatePercent?: string;
}

export class ChangePlanDto {
  @IsUUID()
  newPlanId!: string;

  @IsOptional()
  @IsBoolean()
  effectiveImmediately = true;
}

export class CancelSubscriptionDto {
  @IsOptional()
  @IsBoolean()
  immediate = false;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class RecordManualPaymentDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  paymentReference!: string;

  @IsOptional()
  @IsNumberString()
  amount?: string;
}

export class RecordPaymentFailureDto {
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class AdminSubscriptionStatusDto {
  @IsEnum(SubscriptionStatus)
  status!: SubscriptionStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class SubscriptionListQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  status?: string;

  @IsOptional()
  @IsUUID()
  merchantId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit = 20;
}
