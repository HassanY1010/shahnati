import { Module, forwardRef } from '@nestjs/common';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { TrackingModule } from '../tracking/tracking.module';
import { CarrierAdapterRegistry } from './adapters/carrier-adapter.registry';
import { CarrierAccountsController } from './carrier-accounts.controller';
import { CarrierWebhooksController } from './carrier-webhooks.controller';
import { CarrierWebhooksService } from './carrier-webhooks.service';
import { CarriersController } from './carriers.controller';
import { CarriersService } from './carriers.service';

@Module({
  imports: [forwardRef(() => TrackingModule)],
  controllers: [CarriersController, CarrierAccountsController, CarrierWebhooksController],
  providers: [
    CarriersService,
    CarrierWebhooksService,
    CarrierAdapterRegistry,
    EncryptionService,
  ],
  exports: [CarriersService, CarrierAdapterRegistry],
})
export class CarriersModule {}
