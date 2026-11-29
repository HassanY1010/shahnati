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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import {
  CancelOrderDto,
  CreateOrderDto,
  ListOrdersQueryDto,
  UpdateOrderDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';
import { OrderImportService } from './order-import.service';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Merchant-Id', required: false })
@Controller('orders')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly orderImportService: OrderImportService,
  ) {}

  @Post('imports')
  @Permissions('orders:import')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiOperation({ summary: 'Upload CSV or XLSX file to import orders via background job' })
  async uploadImport(
    @UploadedFile() file: Express.Multer.File,
    @Query('storeId') storeId?: string,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.orderImportService.enqueueImport({
      file,
      storeId,
      idempotencyKey,
    });
  }

  @Get('imports')
  @Permissions('orders:read')
  @ApiOperation({ summary: 'List recent order import jobs for current merchant' })
  async listImportJobs() {
    return this.orderImportService.listImportJobs();
  }

  @Get('imports/:jobId')
  @Permissions('orders:read')
  @ApiOperation({ summary: 'Get order import job status and row errors' })
  async getImportJob(@Param('jobId', ParseUUIDPipe) jobId: string) {
    return this.orderImportService.getImportJob(jobId);
  }

  @Post()
  @Permissions('orders:create')
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiOperation({ summary: 'Create a new order for the current merchant' })
  async createOrder(
    @Body() dto: CreateOrderDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Req() req: Request,
  ) {
    return this.ordersService.createOrder(dto, idempotencyKey, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get()
  @Permissions('orders:read')
  @ApiOperation({ summary: 'List orders with search, filters, and pagination' })
  async listOrders(@Query() query: ListOrdersQueryDto) {
    return this.ordersService.listOrders(query);
  }

  @Get(':id')
  @Permissions('orders:read')
  @ApiOperation({ summary: 'Get order details, customer, and items' })
  async getOrder(@Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.getOrder(id);
  }

  @Patch(':id')
  @Permissions('orders:update')
  @ApiOperation({ summary: 'Update editable order fields' })
  async updateOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderDto,
    @Req() req: Request,
  ) {
    return this.ordersService.updateOrder(id, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Patch(':id/status')
  @Permissions('orders:update')
  @ApiOperation({ summary: 'Transition order status within allowed state machine' })
  async updateOrderStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
    @Req() req: Request,
  ) {
    return this.ordersService.updateOrderStatus(id, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post(':id/cancel')
  @Permissions('orders:cancel')
  @ApiOperation({ summary: 'Cancel an order with a reason' })
  async cancelOrder(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelOrderDto,
    @Req() req: Request,
  ) {
    return this.ordersService.cancelOrder(id, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
