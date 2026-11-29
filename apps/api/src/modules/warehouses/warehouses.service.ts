import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateWarehouseDto, UpdateWarehouseDto } from './warehouses.dto';

@Injectable()
export class WarehousesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(merchantId: string, search?: string) {
    return this.prisma.warehouse.findMany({
      where: {
        merchantId,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { code: { contains: search, mode: 'insensitive' } },
                { city: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async create(merchantId: string, dto: CreateWarehouseDto) {
    const existing = await this.prisma.warehouse.findFirst({
      where: { merchantId, code: dto.code },
    });
    if (existing) {
      throw new BadRequestException('Warehouse code already exists');
    }
    return this.prisma.warehouse.create({
      data: {
        merchantId,
        name: dto.name,
        code: dto.code,
        city: dto.city,
        district: dto.district,
        addressLine1: dto.addressLine1,
        contactName: dto.contactName,
        contactPhone: dto.contactPhone,
        isDefault: dto.isDefault ?? false,
      },
    });
  }

  async update(merchantId: string, id: string, dto: UpdateWarehouseDto) {
    const existing = await this.prisma.warehouse.findFirst({ where: { id, merchantId } });
    if (!existing) throw new NotFoundException('Warehouse not found');
    return this.prisma.warehouse.update({
      where: { id },
      data: dto,
    });
  }

  async remove(merchantId: string, id: string) {
    const existing = await this.prisma.warehouse.findFirst({ where: { id, merchantId } });
    if (!existing) throw new NotFoundException('Warehouse not found');
    await this.prisma.warehouse.delete({ where: { id } });
    return { deleted: true };
  }
}
