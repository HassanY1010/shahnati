import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { CarriersService } from './carriers.service';
import { ListCarriersQueryDto } from './dto/carrier.dto';

@ApiTags('Carriers')
@ApiBearerAuth()
@Controller('carriers')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
export class CarriersController {
  constructor(private readonly carriersService: CarriersService) {}

  @Get()
  @Permissions('carriers:read')
  @ApiOperation({ summary: 'List available shipping carriers and their capabilities' })
  async listCarriers(@Query() query: ListCarriersQueryDto) {
    return this.carriersService.listCarriers(query);
  }

  @Get(':id')
  @Permissions('carriers:read')
  @ApiOperation({ summary: 'Get carrier details and capabilities' })
  async getCarrier(@Param('id', ParseUUIDPipe) id: string) {
    return this.carriersService.getCarrier(id);
  }
}
