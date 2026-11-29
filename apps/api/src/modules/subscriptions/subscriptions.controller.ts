import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { requireTenantContext } from '../../common/context/tenant-context';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import {
  CancelSubscriptionDto,
  ChangePlanDto,
  StartSubscriptionDto,
  SubscriptionListQueryDto,
} from './dto/subscription.dto';
import { EntitlementService } from './entitlement.service';
import { SubscriptionsService } from './subscriptions.service';

@ApiTags('Subscriptions (Merchant)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(
    private readonly subscriptionsService: SubscriptionsService,
    private readonly entitlementService: EntitlementService,
  ) {}

  @Get('plans')
  @Permissions('subscriptions:read')
  @ApiOperation({ summary: 'List active subscription plans' })
  listPlans() {
    return this.subscriptionsService.listPlans(true);
  }

  @Get('current')
  @Permissions('subscriptions:read')
  @ApiOperation({ summary: 'Get current merchant subscription and usage summary' })
  async getCurrent() {
    const tenant = requireTenantContext();
    const [subscription, entitlements] = await Promise.all([
      this.subscriptionsService.getCurrentMerchantSubscription(tenant.merchantId),
      this.entitlementService.getUsageSummary(tenant.merchantId),
    ]);
    return { subscription, entitlements };
  }

  @Post('start')
  @Permissions('subscriptions:manage')
  @ApiOperation({ summary: 'Start a merchant subscription' })
  start(
    @Body() dto: StartSubscriptionDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() req: Request,
  ) {
    const tenant = requireTenantContext();
    return this.subscriptionsService.startSubscription(
      tenant.merchantId,
      tenant.userId,
      dto,
      key,
      { ipAddress: req.ip, userAgent: req.get('user-agent') },
    );
  }

  @Post('change-plan')
  @Permissions('subscriptions:manage')
  @ApiOperation({ summary: 'Change current subscription plan' })
  changePlan(@Body() dto: ChangePlanDto, @Req() req: Request) {
    const tenant = requireTenantContext();
    return this.subscriptionsService.changePlan(tenant.merchantId, tenant.userId, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post('cancel')
  @Permissions('subscriptions:manage')
  @ApiOperation({ summary: 'Cancel current subscription immediately or at period end' })
  cancel(@Body() dto: CancelSubscriptionDto, @Req() req: Request) {
    const tenant = requireTenantContext();
    return this.subscriptionsService.cancelSubscription(
      tenant.merchantId,
      tenant.userId,
      dto,
      { ipAddress: req.ip, userAgent: req.get('user-agent') },
    );
  }

  @Get('invoices')
  @Permissions('subscriptions:read')
  @ApiOperation({ summary: 'List merchant subscription invoices and payment attempts' })
  listInvoices(@Query() query: SubscriptionListQueryDto) {
    const tenant = requireTenantContext();
    return this.subscriptionsService.listInvoices(tenant.merchantId, query);
  }
}
