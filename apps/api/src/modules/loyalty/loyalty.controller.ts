import { Body, Controller, Get, Post, Req, UseGuards, UseInterceptors } from '@nestjs/common';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import type { Request } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import { LoyaltyService } from './loyalty.service';

class RedeemPointsDto {
  @IsInt()
  @Min(1)
  points!: number;

  @IsOptional()
  @IsString()
  description?: string;
}

@Controller('loyalty')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @Get()
  @Permissions('analytics:read')
  getSummary(@Req() req: Request) {
    return this.loyaltyService.getSummary((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId);
  }

  @Post('redeem')
  @Permissions('tenant:update')
  redeem(@Req() req: Request, @Body() dto: RedeemPointsDto) {
    return this.loyaltyService.redeem((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, dto.points, dto.description ?? '');
  }
}
