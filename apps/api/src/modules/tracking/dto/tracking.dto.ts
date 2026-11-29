import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SyncTrackingDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  idempotencyKey?: string;
}
