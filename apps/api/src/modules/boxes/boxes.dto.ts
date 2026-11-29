import { IsBoolean, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateBoxDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  @MaxLength(40)
  code!: string;

  @IsNumber()
  @Min(1)
  lengthCm!: number;

  @IsNumber()
  @Min(1)
  widthCm!: number;

  @IsNumber()
  @Min(1)
  heightCm!: number;

  @IsNumber()
  @Min(0.1)
  maxWeightKg!: number;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
