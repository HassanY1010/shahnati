import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { ShipmentsModule } from '../shipments/shipments.module';
import { ReturnsController } from './returns.controller';
import { ReturnsService } from './returns.service';

@Module({
  imports: [AuditModule, ShipmentsModule],
  controllers: [ReturnsController],
  providers: [ReturnsService],
  exports: [ReturnsService],
})
export class ReturnsModule {}
