import { Module } from '@nestjs/common';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { StoreAdapterRegistry } from './adapters/store-adapters';
import { StoresController } from './stores.controller';
import { StoresService } from './stores.service';

@Module({
  imports: [SubscriptionsModule],
  controllers: [StoresController],
  providers: [StoresService, StoreAdapterRegistry, EncryptionService],
  exports: [StoresService, StoreAdapterRegistry, EncryptionService],
})
export class StoresModule {}
