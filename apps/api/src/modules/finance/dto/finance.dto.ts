import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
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

export class WalletTopupDto {
  @IsNumberString()
  amount!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  idempotencyKey?: string;
}

export class ChargeShipmentDto {
  @IsUUID()
  shipmentId!: string;
}

export enum CodCollectionSourceDto {
  CARRIER_WEBHOOK = 'CARRIER_WEBHOOK',
  CARRIER_API = 'CARRIER_API',
  MANUAL_VERIFIED = 'MANUAL_VERIFIED',
  DEMO = 'DEMO',
}

export class RecordCodCollectionDto {
  @IsUUID()
  shipmentId!: string;

  @IsNumberString()
  collectedAmount!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(120)
  proofReference!: string;

  @IsEnum(CodCollectionSourceDto)
  source!: CodCollectionSourceDto;
}

export class CodRemittanceItemDto {
  @IsUUID()
  codCollectionId!: string;

  @IsNumberString()
  amount!: string;
}

export class RecordCodRemittanceDto {
  @IsUUID()
  carrierId!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(120)
  remittanceReference!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CodRemittanceItemDto)
  items!: CodRemittanceItemDto[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class ProcessReturnRefundDto {
  @IsUUID()
  returnRequestId!: string;

  @IsOptional()
  @IsNumberString()
  refundAmount?: string;
}

export class CreateReversalDto {
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class CreateSettlementDto {
  @IsOptional()
  @IsUUID()
  merchantId?: string;

  @IsDateString()
  periodStart!: string;

  @IsDateString()
  periodEnd!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class PaySettlementDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  paymentReference!: string;
}

export class RejectSettlementDto {
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class FinanceListQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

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
