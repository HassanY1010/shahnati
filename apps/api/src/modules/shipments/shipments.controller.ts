import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import {
  CancelShipmentDto,
  CreateShipmentDto,
  GenerateLabelDto,
  ListShipmentsQueryDto,
  UpdateDeliveryLocationDto,
} from './dto/shipment.dto';
import { ShipmentsService } from './shipments.service';

@ApiTags('Shipments')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Merchant-Id', required: false })
@Controller('shipments')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

  @Post()
  @Permissions('shipments:create')
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiOperation({ summary: 'Create a draft shipment from a valid order and quote' })
  async createShipment(
    @Body() dto: CreateShipmentDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() req: Request,
  ) {
    return this.shipmentsService.createShipment(dto, idempotencyKey, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get()
  @Permissions('shipments:read')
  @ApiOperation({ summary: 'List shipments for the current merchant' })
  async listShipments(@Query() query: ListShipmentsQueryDto) {
    return this.shipmentsService.listShipments(query);
  }

  @Get(':id')
  @Permissions('shipments:read')
  @ApiOperation({ summary: 'Get shipment details, items, label, and history' })
  async getShipment(@Param('id', ParseUUIDPipe) id: string) {
    return this.shipmentsService.getShipment(id);
  }

  @Post(':id/book')
  @Permissions('shipments:book')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Book shipment with the selected carrier adapter' })
  async bookShipment(@Param('id', ParseUUIDPipe) id: string, @Req() req: Request) {
    return this.shipmentsService.bookShipment(id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post(':id/label')
  @Permissions('shipments:label')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Generate and store shipment PDF label in private storage' })
  async generateLabel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: GenerateLabelDto,
  ) {
    return this.shipmentsService.generateLabel(id, dto.format);
  }

  @Get(':id/label')
  @Permissions('shipments:label')
  @ApiOperation({ summary: 'Get short-lived signed download URL for shipment label' })
  async getLabelDownload(@Param('id', ParseUUIDPipe) id: string) {
    return this.shipmentsService.getLabelDownload(id);
  }

  @Get(':id/label/file')
  @Permissions('shipments:label')
  @ApiOperation({ summary: 'Non-production PDF label binary download endpoint' })
  async getLabelBinaryForDev(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ): Promise<void> {
    const buffer = await this.shipmentsService.getLabelBinaryForDev(id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="label-${id}.pdf"`);
    res.send(buffer);
  }

  @Post(':id/cancel')
  @Permissions('shipments:cancel')
  @ApiOperation({ summary: 'Cancel a shipment according to carrier capability and state' })
  async cancelShipment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelShipmentDto,
    @Req() req: Request,
  ) {
    return this.shipmentsService.cancelShipment(id, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get(':id/history')
  @Permissions('shipments:read')
  @ApiOperation({ summary: 'Get shipment status transition history' })
  async getShipmentHistory(@Param('id', ParseUUIDPipe) id: string) {
    return this.shipmentsService.getShipmentHistory(id);
  }

  @Patch(':id/delivery-location')
  @Permissions('shipments:create')
  @ApiOperation({ summary: 'Update shipment delivery coordinates when status allows' })
  async updateDeliveryLocation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDeliveryLocationDto,
  ) {
    return this.shipmentsService.updateDeliveryLocation(id, dto);
  }

  @Get(':id/attachments')
  @Permissions('shipments:read')
  @ApiOperation({ summary: 'List shipment attachments' })
  async listAttachments(@Param('id', ParseUUIDPipe) id: string) {
    return this.shipmentsService.listAttachments(id);
  }

  @Post(':id/attachments')
  @Permissions('shipments:create')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Upload an attachment to a shipment' })
  async uploadAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile()
    file: { originalname: string; mimetype: string; size: number; buffer: Buffer },
  ) {
    return this.shipmentsService.uploadAttachment(id, file);
  }

  @Get(':id/attachments/:attachmentId/file')
  @Permissions('shipments:read')
  @ApiOperation({ summary: 'Download a shipment attachment file' })
  async getAttachmentFile(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
    @Res() res: Response,
  ) {
    const { attachment, buffer } = await this.shipmentsService.getAttachmentFile(id, attachmentId);
    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(attachment.fileName)}"`,
    );
    res.send(buffer);
  }

  @Delete(':id/attachments/:attachmentId')
  @Permissions('shipments:create')
  @ApiOperation({ summary: 'Delete a shipment attachment' })
  async deleteAttachment(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ) {
    return this.shipmentsService.deleteAttachment(id, attachmentId);
  }
}
