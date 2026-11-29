import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PublicEstimateRatesDto } from './public.dto';
import { PublicService } from './public.service';

@ApiTags('Public')
@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('catalog')
  @ApiOperation({ summary: 'Get public carriers, shipping zones, and subscription plans' })
  getCatalog() {
    return this.publicService.getPublicCatalog();
  }

  @Post('rates/estimate')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Estimate public shipping rates across active carriers' })
  estimateRates(@Body() dto: PublicEstimateRatesDto) {
    return this.publicService.estimatePublicRates(dto);
  }

  @Get('tracking/:trackingNumber')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Track a shipment publicly by tracking or internal shipment number' })
  trackShipment(@Param('trackingNumber') trackingNumber: string) {
    return this.publicService.trackPublicShipment(trackingNumber);
  }
}
