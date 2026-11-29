import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { requireTenantContext } from '../../common/context/tenant-context';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import {
  ListNotificationsQueryDto,
  UpdateNotificationPreferenceDto,
} from './dto/notification.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @Permissions('notifications:read')
  @ApiOperation({ summary: 'List in-app notifications with unread count' })
  list(@Query() query: ListNotificationsQueryDto) {
    const tenant = requireTenantContext();
    return this.notificationsService.listNotifications(
      tenant.merchantId,
      tenant.userId,
      query,
    );
  }

  @Post(':id/read')
  @Permissions('notifications:manage')
  @ApiOperation({ summary: 'Mark a notification as read' })
  markRead(@Param('id', ParseUUIDPipe) id: string) {
    const tenant = requireTenantContext();
    return this.notificationsService.markAsRead(id, tenant.merchantId, tenant.userId);
  }

  @Post('read-all')
  @Permissions('notifications:manage')
  @ApiOperation({ summary: 'Mark all notifications as read for current user' })
  markAllRead() {
    const tenant = requireTenantContext();
    return this.notificationsService.markAllAsRead(tenant.merchantId, tenant.userId);
  }

  @Get('preferences')
  @Permissions('notifications:read')
  @ApiOperation({ summary: 'Get notification channel preferences' })
  getPreferences() {
    const tenant = requireTenantContext();
    return this.notificationsService.listPreferences(tenant.merchantId, tenant.userId);
  }

  @Put('preferences')
  @Permissions('notifications:manage')
  @ApiOperation({ summary: 'Update notification channel preference' })
  updatePreference(@Body() dto: UpdateNotificationPreferenceDto) {
    const tenant = requireTenantContext();
    return this.notificationsService.upsertPreference(
      tenant.merchantId,
      tenant.userId,
      dto,
    );
  }

  @Get('admin/status')
  @Permissions('admin:subscriptions:read')
  @ApiOperation({ summary: 'Get notification queue and email provider operational status' })
  getAdminStatus() {
    return this.notificationsService.getOperationalStatus();
  }
}
