import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import { SyncTrackingDto } from './dto/tracking.dto';
import { TrackingService } from './tracking.service';

@ApiTags('Tracking')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
@Controller('tracking')
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Get('shipments/:shipmentId')
  @Permissions('tracking:read')
  @ApiOperation({ summary: 'Get shipment tracking timeline' })
  getTimeline(@Param('shipmentId', ParseUUIDPipe) shipmentId: string) {
    return this.trackingService.getShipmentTimeline(shipmentId);
  }

  @Get('shipments/:shipmentId/latest')
  @Permissions('tracking:read')
  @ApiOperation({ summary: 'Get latest shipment tracking status' })
  getLatest(@Param('shipmentId', ParseUUIDPipe) shipmentId: string) {
    return this.trackingService.getLatestTrackingStatus(shipmentId);
  }

  @Post('shipments/:shipmentId/sync')
  @Permissions('tracking:sync')
  @ApiOperation({ summary: 'Request tracking synchronization for shipment' })
  syncTracking(
    @Param('shipmentId', ParseUUIDPipe) shipmentId: string,
    @Body() dto: SyncTrackingDto,
    @Headers('idempotency-key') headerKey: string | undefined,
    @Req() req: Request,
  ) {
    return this.trackingService.syncShipmentTracking(
      shipmentId,
      dto.idempotencyKey ?? headerKey,
      { ipAddress: req.ip, userAgent: req.get('user-agent') },
    );
  }

  @Get('events/:eventId')
  @Permissions('tracking:read')
  @ApiOperation({ summary: 'Get tracking event details' })
  getEvent(@Param('eventId', ParseUUIDPipe) eventId: string) {
    return this.trackingService.getTrackingEvent(eventId);
  }
}
