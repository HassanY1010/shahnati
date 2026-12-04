import { Global, Module } from '@nestjs/common';
import { OutboundMetricsService } from './outbound-metrics.service';

@Global()
@Module({
  providers: [OutboundMetricsService],
  exports: [OutboundMetricsService],
})
export class OutboundMetricsModule {}
