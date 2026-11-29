import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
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
import { CreateAutomationRuleDto } from './automation.dto';
import { AutomationService } from './automation.service';

@Controller('automation')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class AutomationController {
  constructor(private readonly automationService: AutomationService) {}

  @Get()
  @Permissions('tenant:update')
  list(@Req() req: Request) {
    return this.automationService.list((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId);
  }

  @Post()
  @Permissions('tenant:update')
  create(@Req() req: Request, @Body() dto: CreateAutomationRuleDto) {
    return this.automationService.create((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, dto);
  }

  @Patch(':id/toggle')
  @Permissions('tenant:update')
  toggle(@Req() req: Request, @Param('id') id: string) {
    return this.automationService.toggle((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, id);
  }

  @Delete(':id')
  @Permissions('tenant:update')
  remove(@Req() req: Request, @Param('id') id: string) {
    return this.automationService.remove((req as unknown as { tenantContext: { merchantId: string } }).tenantContext.merchantId, id);
  }
}
