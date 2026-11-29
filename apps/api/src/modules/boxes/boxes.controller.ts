import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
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
import { CreateBoxDto } from './boxes.dto';
import { BoxesService } from './boxes.service';

@Controller('boxes')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class BoxesController {
  constructor(private readonly boxesService: BoxesService) {}

  @Get()
  @Permissions('shipments:read')
  list(@Req() req: Request) {
    return this.boxesService.list((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId);
  }

  @Post()
  @Permissions('tenant:update')
  create(@Req() req: Request, @Body() dto: CreateBoxDto) {
    return this.boxesService.create((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, dto);
  }

  @Delete(':id')
  @Permissions('tenant:update')
  remove(@Req() req: Request, @Param('id') id: string) {
    return this.boxesService.remove((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, id);
  }
}
