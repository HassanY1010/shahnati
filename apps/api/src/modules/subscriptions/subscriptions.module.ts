import { Global, Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AdminSubscriptionsController } from './admin-subscriptions.controller';
import { EntitlementService } from './entitlement.service';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';

@Global()
@Module({
  imports: [AuditModule],
  controllers: [SubscriptionsController, AdminSubscriptionsController],
  providers: [SubscriptionsService, EntitlementService],
  exports: [SubscriptionsService, EntitlementService],
})
export class SubscriptionsModule {}
