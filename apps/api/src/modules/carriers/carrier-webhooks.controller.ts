import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  type RawBodyRequest,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { CarrierWebhooksService } from './carrier-webhooks.service';

@ApiTags('Carrier Webhooks')
@Controller('webhooks/carriers')
export class CarrierWebhooksController {
  constructor(private readonly webhooksService: CarrierWebhooksService) {}

  @Post(':carrierCode')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({ summary: 'Receive and verify carrier webhook events idempotently' })
  async handleWebhook(
    @Param('carrierCode') carrierCode: string,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Body() payload: Record<string, unknown>,
    @Req() req: RawBodyRequest<Request>,
  ) {
    if (!req.rawBody || req.rawBody.length === 0) {
      throw new BadRequestException('Raw request body is required for webhook verification');
    }

    return this.webhooksService.ingestWebhook({
      carrierCode,
      headers,
      rawBody: req.rawBody.toString('utf8'),
      payload: payload ?? {},
    });
  }
}
