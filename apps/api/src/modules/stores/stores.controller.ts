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
  Put,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import {
  CreateStoreDto,
  ListStoresQueryDto,
  UpdateStoreCredentialsDto,
  UpdateStoreDto,
} from './dto/store.dto';
import { StoresService } from './stores.service';

@ApiTags('Stores')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Merchant-Id', required: false })
@Controller('stores')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class StoresController {
  constructor(private readonly storesService: StoresService) {}

  @Post()
  @Permissions('stores:create')
  @ApiOperation({ summary: 'Create a new store for the current merchant' })
  async createStore(@Body() dto: CreateStoreDto, @Req() req: Request) {
    return this.storesService.createStore(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get()
  @Permissions('stores:read')
  @ApiOperation({ summary: 'List stores for the current merchant' })
  async listStores(@Query() query: ListStoresQueryDto) {
    return this.storesService.listStores(query);
  }

  @Get(':id')
  @Permissions('stores:read')
  @ApiOperation({ summary: 'Get store details' })
  async getStore(@Param('id', ParseUUIDPipe) id: string) {
    return this.storesService.getStore(id);
  }

  @Patch(':id')
  @Permissions('stores:update')
  @ApiOperation({ summary: 'Update store details or status' })
  async updateStore(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStoreDto,
    @Req() req: Request,
  ) {
    return this.storesService.updateStore(id, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Put(':id/credentials')
  @Permissions('stores:update')
  @ApiOperation({ summary: 'Encrypt and store integration credentials (never returned)' })
  async updateCredentials(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStoreCredentialsDto,
    @Req() req: Request,
  ) {
    return this.storesService.updateCredentials(id, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Post(':id/test-connection')
  @Permissions('stores:update')
  @ApiOperation({ summary: 'Verify store integration readiness via StoreAdapter' })
  async testConnection(@Param('id', ParseUUIDPipe) id: string) {
    return this.storesService.testConnection(id);
  }

  @Delete(':id')
  @Permissions('stores:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete and disable a store without losing order history' })
  async deleteStore(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ): Promise<void> {
    await this.storesService.deleteStore(id, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
