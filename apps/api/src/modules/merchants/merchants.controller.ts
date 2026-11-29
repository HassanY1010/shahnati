import { Body, Controller, Get, Patch, Req, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import { UpdateMerchantDto } from './dto/merchant.dto';
import { MerchantsService } from './merchants.service';

@ApiTags('Merchant')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Merchant-Id', required: false })
@Controller('merchant')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class MerchantsController {
  constructor(private readonly merchantsService: MerchantsService) {}

  @Get()
  @Permissions('tenant:read')
  @ApiOperation({ summary: 'Get current merchant profile' })
  async getCurrentMerchant() {
    return this.merchantsService.getCurrentMerchant();
  }

  @Patch()
  @Permissions('tenant:update')
  @ApiOperation({ summary: 'Update current merchant profile and settings' })
  async updateCurrentMerchant(@Body() dto: UpdateMerchantDto, @Req() req: Request) {
    return this.merchantsService.updateCurrentMerchant(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
