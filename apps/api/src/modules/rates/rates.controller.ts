import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, Permissions, Roles, type RequestUser } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import {
  CalculateRatesDto,
  CreateRateCardDto,
  CreateShippingZoneDto,
  PaginationQueryDto,
  ToggleRateCardStatusDto,
  UpdatePricingConfigDto,
} from './dto/rates.dto';
import { RatesService } from './rates.service';

@ApiTags('Rates & Shipping Engine')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Merchant-Id', required: false })
@Controller('rates')
export class RatesController {
  constructor(private readonly ratesService: RatesService) {}

  @Post('quote')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('rates:quote')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiOperation({ summary: 'Calculate and compare shipping quotes across eligible carriers' })
  async calculateQuotes(
    @Body() dto: CalculateRatesDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.ratesService.calculateAndCompareQuotes(dto, idempotencyKey);
  }

  @Get('quotes/:id')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('rates:read')
  @ApiOperation({ summary: 'Get shipping quote details and cost breakdown' })
  async getQuote(@Param('id', ParseUUIDPipe) id: string) {
    return this.ratesService.getQuoteById(id);
  }

  @Get('orders/:orderId/quotes')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('rates:read')
  @ApiOperation({ summary: 'Get all shipping quotes generated for a specific order' })
  async getOrderQuotes(@Param('orderId', ParseUUIDPipe) orderId: string) {
    return this.ratesService.getQuotesForOrder(orderId);
  }

  @Get('zones')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('zones:read')
  @ApiOperation({ summary: 'List active shipping zones and supported cities' })
  async listZones() {
    return this.ratesService.listZones();
  }

  @Post('zones')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @Permissions('zones:manage')
  @ApiOperation({ summary: 'Create a platform shipping zone (Admin only)' })
  async createZone(@Body() dto: CreateShippingZoneDto, @CurrentUser() user: RequestUser) {
    return this.ratesService.createZone(dto, user.userId);
  }

  @Get('cards')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('rates:read')
  @ApiOperation({ summary: 'List merchant rate cards' })
  async listRateCards(@Query() query: PaginationQueryDto) {
    return this.ratesService.listRateCards(query);
  }

  @Post('cards')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('rates:manage')
  @ApiOperation({ summary: 'Create a merchant rate card with weight/zone rules' })
  async createRateCard(@Body() dto: CreateRateCardDto) {
    return this.ratesService.createRateCard(dto);
  }

  @Patch('cards/:id/status')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('rates:manage')
  @ApiOperation({ summary: 'Activate or deactivate a merchant rate card' })
  async toggleRateCardStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ToggleRateCardStatusDto,
  ) {
    return this.ratesService.toggleRateCardStatus(id, dto.isActive);
  }

  @Get('pricing-config')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('rates:read')
  @ApiOperation({ summary: 'Get effective merchant markup and VAT configuration' })
  async getPricingConfig() {
    return this.ratesService.getPricingConfig();
  }

  @Put('pricing-config')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('rates:manage')
  @ApiOperation({ summary: 'Update merchant markup and VAT configuration' })
  async updatePricingConfig(@Body() dto: UpdatePricingConfigDto) {
    return this.ratesService.updatePricingConfig(dto);
  }
}
