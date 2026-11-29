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
import { CreateProductDto, UpdateProductDto } from './products.dto';
import { ProductsService } from './products.service';

@Controller('products')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @Permissions('orders:read')
  list(@Req() req: Request, @Query('search') search?: string) {
    return this.productsService.list((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, search);
  }

  @Post()
  @Permissions('orders:create')
  create(@Req() req: Request, @Body() dto: CreateProductDto) {
    return this.productsService.create((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, dto);
  }

  @Patch(':id')
  @Permissions('orders:create')
  update(@Req() req: Request, @Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, id, dto);
  }

  @Delete(':id')
  @Permissions('tenant:update')
  remove(@Req() req: Request, @Param('id') id: string) {
    return this.productsService.remove((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, id);
  }
}
