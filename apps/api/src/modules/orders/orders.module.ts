import { Module } from '@nestjs/common';
import { OrderImportService } from './order-import.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  controllers: [OrdersController],
  providers: [OrdersService, OrderImportService],
  exports: [OrdersService, OrderImportService],
})
export class OrdersModule {}
