import {
  Body,
  Controller,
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
import { CreateTicketDto } from './tickets.dto';
import { TicketsService } from './tickets.service';

@Controller('tickets')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  @Permissions('tenant:read')
  list(@Req() req: Request, @Query('status') status?: string) {
    return this.ticketsService.list((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, status);
  }

  @Post()
  @Permissions('orders:create')
  create(@Req() req: Request, @Body() dto: CreateTicketDto) {
    return this.ticketsService.create((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, (req as unknown as { currentUser: { userId: string } }).currentUser.userId, dto);
  }

  @Patch(':id/close')
  @Permissions('orders:create')
  close(@Req() req: Request, @Param('id') id: string) {
    return this.ticketsService.close((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, id);
  }
}
