import { CarrierAccountStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class ListCarriersQueryDto {
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isDemo?: boolean;
}

export class CreateCarrierAccountDto {
  @IsUUID()
  carrierId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  accountLabel!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalAccountId?: string;

  @IsOptional()
  @IsObject()
  credentials?: Record<string, string>;

  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;
}

export class UpdateCarrierAccountDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  accountLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalAccountId?: string;

  @IsOptional()
  @IsEnum(CarrierAccountStatus)
  status?: CarrierAccountStatus;

  @IsOptional()
  @IsObject()
  credentials?: Record<string, string>;

  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;
}

export class ListCarrierAccountsQueryDto {
  @IsOptional()
  @IsUUID()
  carrierId?: string;

  @IsOptional()
  @IsEnum(CarrierAccountStatus)
  status?: CarrierAccountStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}
