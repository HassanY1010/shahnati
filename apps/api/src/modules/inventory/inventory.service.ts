import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpsertInventoryDto } from './inventory.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(merchantId: string, warehouseId?: string) {
    return this.prisma.inventoryItem.findMany({
      where: {
        merchantId,
        ...(warehouseId ? { warehouseId } : {}),
      },
      include: {
        warehouse: { select: { id: true, name: true, code: true, city: true } },
        product: { select: { id: true, name: true, sku: true, price: true, currency: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async upsert(merchantId: string, dto: UpsertInventoryDto) {
    const [warehouse, product] = await Promise.all([
      this.prisma.warehouse.findFirst({ where: { id: dto.warehouseId, merchantId } }),
      this.prisma.product.findFirst({ where: { id: dto.productId, merchantId } }),
    ]);
    if (!warehouse) throw new NotFoundException('Warehouse not found');
    if (!product) throw new NotFoundException('Product not found');

    return this.prisma.inventoryItem.upsert({
      where: {
        warehouseId_productId: {
          warehouseId: dto.warehouseId,
          productId: dto.productId,
        },
      },
      update: {
        quantity: dto.quantity,
        ...(dto.lowStockThreshold !== undefined
          ? { lowStockThreshold: dto.lowStockThreshold }
          : {}),
      },
      create: {
        merchantId,
        warehouseId: dto.warehouseId,
        productId: dto.productId,
        quantity: dto.quantity,
        lowStockThreshold: dto.lowStockThreshold ?? 5,
      },
      include: {
        warehouse: { select: { id: true, name: true, code: true, city: true } },
        product: { select: { id: true, name: true, sku: true } },
      },
    });
  }
}
