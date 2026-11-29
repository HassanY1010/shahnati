import { Module } from '@nestjs/common';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { CarriersModule } from '../carriers/carriers.module';
import { RateCalculatorService } from './rate-calculator.service';
import { RatesController } from './rates.controller';
import { RatesService } from './rates.service';

@Module({
  imports: [CarriersModule],
  controllers: [RatesController],
  providers: [RatesService, RateCalculatorService, EncryptionService],
  exports: [RatesService, RateCalculatorService],
})
export class RatesModule {}
