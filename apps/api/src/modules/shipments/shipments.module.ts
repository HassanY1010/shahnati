import { Module } from '@nestjs/common';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { CarriersModule } from '../carriers/carriers.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { ShipmentLabelService } from './shipment-label.service';
import { ShipmentLifecycleService } from './shipment-lifecycle.service';
import { ShipmentsController } from './shipments.controller';
import { ShipmentsService } from './shipments.service';

@Module({
  imports: [CarriersModule, SubscriptionsModule],
  controllers: [ShipmentsController],
  providers: [
    ShipmentsService,
    ShipmentLifecycleService,
    ShipmentLabelService,
    EncryptionService,
  ],
  exports: [ShipmentsService, ShipmentLifecycleService, ShipmentLabelService],
})
export class ShipmentsModule {}
