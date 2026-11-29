import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class PublicEstimateRatesDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  originCity!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  destinationCity!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(500)
  weightKg!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(300)
  lengthCm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(300)
  widthCm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(300)
  heightCm?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50000)
  codAmount?: number;
}
