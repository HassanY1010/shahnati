import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import {
  CancelReturnDto,
  CreateReturnDto,
  GenerateReturnLabelDto,
  InspectReturnDto,
  ListReturnsQueryDto,
  RejectReturnDto,
} from './dto/return.dto';
import { ReturnsService } from './returns.service';

@ApiTags('Returns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
@Controller('returns')
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Post()
  @Permissions('returns:create')
  @ApiOperation({ summary: 'Create a return request (RMA) for a merchant shipment' })
  createReturn(
    @Body() dto: CreateReturnDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() req: Request,
  ) {
    return this.returnsService.createReturnRequest(dto, idempotencyKey, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Get()
  @Permissions('returns:read')
  @ApiOperation({ summary: 'List merchant return requests with pagination and filtering' })
  listReturns(@Query() query: ListReturnsQueryDto) {
    return this.returnsService.listReturns(query);
  }

  @Get(':id')
  @Permissions('returns:read')
  @ApiOperation({ summary: 'Get return request details' })
  getReturn(@Param('id', ParseUUIDPipe) id: string) {
    return this.returnsService.getReturn(id);
  }

  @Post(':id/approve')
  @Permissions('returns:manage')
  @ApiOperation({ summary: 'Approve a return request' })
  approve(@Param('id', ParseUUIDPipe) id: string, @Req() req: Request) {
    return this.returnsService.approveReturn(id, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post(':id/reject')
  @Permissions('returns:manage')
  @ApiOperation({ summary: 'Reject a return request with reason' })
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectReturnDto,
    @Req() req: Request,
  ) {
    return this.returnsService.rejectReturn(id, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post(':id/cancel')
  @Permissions('returns:manage')
  @ApiOperation({ summary: 'Cancel a return request' })
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelReturnDto,
    @Req() req: Request,
  ) {
    return this.returnsService.cancelReturn(id, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post(':id/receive')
  @Permissions('returns:manage')
  @ApiOperation({ summary: 'Mark return shipment as received' })
  receive(@Param('id', ParseUUIDPipe) id: string, @Req() req: Request) {
    return this.returnsService.markReceived(id, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post(':id/inspect')
  @Permissions('returns:manage')
  @ApiOperation({ summary: 'Record inspection for received return' })
  inspect(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: InspectReturnDto,
    @Req() req: Request,
  ) {
    return this.returnsService.markInspected(id, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post(':id/complete')
  @Permissions('returns:manage')
  @ApiOperation({ summary: 'Complete an inspected return request' })
  complete(@Param('id', ParseUUIDPipe) id: string, @Req() req: Request) {
    return this.returnsService.completeReturn(id, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post(':id/label')
  @Permissions('returns:label')
  @ApiOperation({ summary: 'Generate return shipping label' })
  generateLabel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: GenerateReturnLabelDto,
  ) {
    return this.returnsService.generateReturnLabel(id, dto.format);
  }

  @Get(':id/label')
  @Permissions('returns:label')
  @ApiOperation({ summary: 'Get return label metadata and signed download URL' })
  getLabel(@Param('id', ParseUUIDPipe) id: string) {
    return this.returnsService.getReturnLabelDownload(id);
  }

  @Get(':id/label/file')
  @Permissions('returns:label')
  @ApiOperation({ summary: 'Download return label binary in non-production environments' })
  async getLabelFile(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const buffer = await this.returnsService.getReturnLabelBinaryForDev(id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="return-label-${id}.pdf"`);
    res.send(buffer);
  }
}
