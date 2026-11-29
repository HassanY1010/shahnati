import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser, Permissions, Roles } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import {
  AdminSubscriptionStatusDto,
  CreatePlanDto,
  RecordManualPaymentDto,
  RecordPaymentFailureDto,
  SubscriptionListQueryDto,
  UpdatePlanDto,
} from './dto/subscription.dto';
import { SubscriptionsService } from './subscriptions.service';

@ApiTags('Subscriptions (Platform Admin)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RbacGuard)
@Roles('SUPER_ADMIN')
@Controller('admin/subscriptions')
export class AdminSubscriptionsController {
  constructor(private readonly subscriptionsService: SubscriptionsService) {}

  @Get('plans')
  @Permissions('admin:subscriptions:read')
  @ApiOperation({ summary: 'List all subscription plans (active and inactive)' })
  listPlans() {
    return this.subscriptionsService.listPlans(false);
  }

  @Post('plans')
  @Permissions('admin:subscriptions:manage')
  @ApiOperation({ summary: 'Create a new subscription plan' })
  createPlan(
    @Body() dto: CreatePlanDto,
    @CurrentUser() admin: { userId: string },
    @Req() req: Request,
  ) {
    return this.subscriptionsService.createPlan(dto, admin.userId, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Patch('plans/:id')
  @Permissions('admin:subscriptions:manage')
  @ApiOperation({ summary: 'Update a subscription plan (increments version without mutating existing snapshots)' })
  updatePlan(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePlanDto,
    @CurrentUser() admin: { userId: string },
    @Req() req: Request,
  ) {
    return this.subscriptionsService.updatePlan(id, dto, admin.userId, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Get()
  @Permissions('admin:subscriptions:read')
  @ApiOperation({ summary: 'List all merchant subscriptions' })
  listSubscriptions(@Query() query: SubscriptionListQueryDto) {
    return this.subscriptionsService.listSubscriptions(query);
  }

  @Post(':id/status')
  @Permissions('admin:subscriptions:manage')
  @ApiOperation({ summary: 'Activate or suspend a merchant subscription' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminSubscriptionStatusDto,
    @CurrentUser() admin: { userId: string },
    @Req() req: Request,
  ) {
    return this.subscriptionsService.adminUpdateStatus(id, admin.userId, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post(':id/renew')
  @Permissions('admin:subscriptions:manage')
  @ApiOperation({ summary: 'Trigger renewal invoice for a merchant subscription' })
  renew(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { merchantId: string },
    @Headers('idempotency-key') key: string | undefined,
    @CurrentUser() admin: { userId: string },
  ) {
    return this.subscriptionsService.renewSubscription(id, body.merchantId, admin.userId, key);
  }

  @Get('invoices')
  @Permissions('admin:subscriptions:read')
  @ApiOperation({ summary: 'List all subscription invoices' })
  listInvoices(@Query() query: SubscriptionListQueryDto) {
    return this.subscriptionsService.listInvoices(query.merchantId, query);
  }

  @Post('invoices/:id/pay')
  @Permissions('admin:subscriptions:manage')
  @ApiOperation({ summary: 'Record authorized manual payment for an invoice' })
  recordManualPayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordManualPaymentDto,
    @Headers('idempotency-key') key: string | undefined,
    @CurrentUser() admin: { userId: string },
    @Req() req: Request,
  ) {
    return this.subscriptionsService.recordManualPayment(id, admin.userId, dto, key, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post('invoices/:id/fail')
  @Permissions('admin:subscriptions:manage')
  @ApiOperation({ summary: 'Record a payment failure attempt for an invoice' })
  recordFailure(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecordPaymentFailureDto,
    @Headers('idempotency-key') key: string | undefined,
    @CurrentUser() admin: { userId: string },
  ) {
    return this.subscriptionsService.recordPaymentFailure(id, admin.userId, dto, key);
  }

  @Post('process-expirations')
  @Permissions('admin:subscriptions:manage')
  @ApiOperation({ summary: 'Process expired grace periods and end-of-period cancellations' })
  processExpirations() {
    return this.subscriptionsService.processExpiredGracePeriods();
  }
}
