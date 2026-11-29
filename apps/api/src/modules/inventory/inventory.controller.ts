import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Request } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import { UpsertInventoryDto } from './inventory.dto';
import { InventoryService } from './inventory.service';

@Controller('inventory')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @Permissions('orders:read')
  list(@Req() req: Request, @Query('warehouseId') warehouseId?: string) {
    return this.inventoryService.list((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, warehouseId);
  }

  @Post('adjust')
  @Permissions('tenant:update')
  upsert(@Req() req: Request, @Body() dto: UpsertInventoryDto) {
    return this.inventoryService.upsert((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, dto);
  }
}
