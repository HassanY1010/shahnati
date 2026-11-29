import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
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
import { CreateWarehouseDto, UpdateWarehouseDto } from './warehouses.dto';
import { WarehousesService } from './warehouses.service';

@Controller('warehouses')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class WarehousesController {
  constructor(private readonly warehousesService: WarehousesService) {}

  @Get()
  @Permissions('stores:read')
  list(@Req() req: Request, @Query('search') search?: string) {
    return this.warehousesService.list((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, search);
  }

  @Post()
  @Permissions('tenant:update')
  create(@Req() req: Request, @Body() dto: CreateWarehouseDto) {
    return this.warehousesService.create((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, dto);
  }

  @Patch(':id')
  @Permissions('tenant:update')
  update(@Req() req: Request, @Param('id') id: string, @Body() dto: UpdateWarehouseDto) {
    return this.warehousesService.update((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, id, dto);
  }

  @Delete(':id')
  @Permissions('tenant:update')
  remove(@Req() req: Request, @Param('id') id: string) {
    return this.warehousesService.remove((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, id);
  }
}
