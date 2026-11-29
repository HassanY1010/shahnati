import { Module } from '@nestjs/common';
import { MembersController } from './members.controller';
import { MembersService } from './members.service';
import { MerchantsController } from './merchants.controller';
import { MerchantsService } from './merchants.service';

@Module({
  controllers: [MerchantsController, MembersController],
  providers: [MerchantsService, MembersService],
  exports: [MerchantsService, MembersService],
})
export class MerchantsModule {}
