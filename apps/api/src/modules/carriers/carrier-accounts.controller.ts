import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import { CarriersService } from './carriers.service';
import {
  CreateCarrierAccountDto,
  ListCarrierAccountsQueryDto,
  UpdateCarrierAccountDto,
} from './dto/carrier.dto';

@ApiTags('Carrier Accounts')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Merchant-Id', required: false })
@Controller('carrier-accounts')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class CarrierAccountsController {
  constructor(private readonly carriersService: CarriersService) {}

  @Post()
  @Permissions('carriers:accounts:create')
  @ApiOperation({ summary: 'Create a merchant carrier account with encrypted credentials' })
  async createAccount(@Body() dto: CreateCarrierAccountDto, @Req() req: Request) {
    return this.carriersService.createAccount(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get()
  @Permissions('carriers:accounts:read')
  @ApiOperation({ summary: 'List carrier accounts for current merchant' })
  async listAccounts(@Query() query: ListCarrierAccountsQueryDto) {
    return this.carriersService.listAccounts(query);
  }

  @Get(':id')
  @Permissions('carriers:accounts:read')
  @ApiOperation({ summary: 'Get carrier account details (without credentials)' })
  async getAccount(@Param('id', ParseUUIDPipe) id: string) {
    return this.carriersService.getAccount(id);
  }

  @Patch(':id')
  @Permissions('carriers:accounts:update')
  @ApiOperation({ summary: 'Update carrier account settings, status, or credentials' })
  async updateAccount(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCarrierAccountDto,
    @Req() req: Request,
  ) {
    return this.carriersService.updateAccount(id, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post(':id/test-connection')
  @Permissions('carriers:accounts:test')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Test carrier account configuration/connection (simulated for Demo)' })
  async testConnection(@Param('id', ParseUUIDPipe) id: string, @Req() req: Request) {
    return this.carriersService.testAccountConnection(id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Delete(':id')
  @Permissions('carriers:accounts:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete and disable a carrier account' })
  async deleteAccount(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ): Promise<void> {
    await this.carriersService.deleteAccount(id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
