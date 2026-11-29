import { Module, forwardRef } from '@nestjs/common';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { AuditModule } from '../audit/audit.module';
import { CarriersModule } from '../carriers/carriers.module';
import { TrackingController } from './tracking.controller';
import { TrackingService } from './tracking.service';

@Module({
  imports: [AuditModule, forwardRef(() => CarriersModule)],
  controllers: [TrackingController],
  providers: [TrackingService, EncryptionService],
  exports: [TrackingService],
})
export class TrackingModule {}
