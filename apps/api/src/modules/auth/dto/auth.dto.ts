import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export enum BusinessType {
  ONLINE_STORE = 'ONLINE_STORE',
  SHIPPING_COMPANY = 'SHIPPING_COMPANY',
  LOGISTICS_PROVIDER = 'LOGISTICS_PROVIDER',
  TRADER_DISTRIBUTOR = 'TRADER_DISTRIBUTOR',
  OTHER = 'OTHER',
}

export enum MonthlyShipmentVolume {
  UNDER_50 = 'UNDER_50',
  FROM_50_TO_200 = 'FROM_50_TO_200',
  FROM_201_TO_500 = 'FROM_201_TO_500',
  FROM_501_TO_1000 = 'FROM_501_TO_1000',
  OVER_1000 = 'OVER_1000',
}

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  merchantName!: string;

  @IsEnum(BusinessType)
  businessType!: BusinessType;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  businessTypeOther?: string;

  @IsEnum(MonthlyShipmentVolume)
  monthlyShipmentVolume!: MonthlyShipmentVolume;

  @IsBoolean()
  hasOnlineStore!: boolean;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(255)
  storeWebsiteUrl?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2048)
  turnstileToken!: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password!: string;
}

export class RefreshDto {
  @IsString()
  @MinLength(20)
  refreshToken!: string;
}

export class LogoutDto {
  @IsString()
  @MinLength(20)
  refreshToken!: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;
}

export class ForgotPasswordDto {
  @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(20)
  @MaxLength(256)
  token!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;
}
