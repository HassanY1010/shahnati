import { MarkupType, PaymentMethod, RateSource } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CalculateRatesDto {
  @IsOptional()
  @IsUUID()
  orderId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3)
  originCountry?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  originCity!: string;

  @IsOptional()
  @IsString()
  @MaxLength(3)
  destinationCountry?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  destinationCity!: string;

  @IsNumberString()
  actualWeightKg!: string;

  @IsOptional()
  @IsNumberString()
  lengthCm?: string;

  @IsOptional()
  @IsNumberString()
  widthCm?: string;

  @IsOptional()
  @IsNumberString()
  heightCm?: string;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsNumberString()
  codAmount?: string;

  @IsOptional()
  @IsNumberString()
  declaredValue?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  serviceCode?: string;
}

export class CreateShippingZoneDto {
  @IsString()
  @MinLength(2)
  @MaxLength(32)
  code!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nameAr!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  nameEn!: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  cities!: string[];

  @IsOptional()
  @IsBoolean()
  isRemote?: boolean;
}

export class CreateRateRuleDto {
  @IsOptional()
  @IsUUID()
  originZoneId?: string;

  @IsOptional()
  @IsUUID()
  destinationZoneId?: string;

  @IsNumberString()
  minWeightKg!: string;

  @IsNumberString()
  maxWeightKg!: string;

  @IsNumberString()
  baseWeightKg!: string;

  @IsNumberString()
  basePrice!: string;

  @IsOptional()
  @IsNumberString()
  extraKgPrice?: string;

  @IsOptional()
  @IsNumberString()
  remoteAreaFee?: string;

  @IsOptional()
  @IsNumberString()
  codFeeFlat?: string;

  @IsOptional()
  @IsNumberString()
  codFeePercent?: string;

  @IsOptional()
  @IsNumberString()
  fuelSurchargePercent?: string;
}

export class CreateRateCardDto {
  @IsUUID()
  carrierId!: string;

  @IsUUID()
  serviceId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsEnum(RateSource)
  source?: RateSource;

  @IsOptional()
  @IsDateString()
  validFrom?: string;

  @IsOptional()
  @IsDateString()
  validTo?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateRateRuleDto)
  rules!: CreateRateRuleDto[];
}

export class ToggleRateCardStatusDto {
  @IsBoolean()
  isActive!: boolean;
}

export class UpdatePricingConfigDto {
  @IsEnum(MarkupType)
  markupType!: MarkupType;

  @IsNumberString()
  markupValue!: string;

  @IsNumberString()
  vatPercent!: string;

  @IsBoolean()
  applyVat!: boolean;
}

export class PaginationQueryDto {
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
