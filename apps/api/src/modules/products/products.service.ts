import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto, UpdateProductDto } from './products.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(merchantId: string, search?: string) {
    return this.prisma.product.findMany({
      where: {
        merchantId,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { sku: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(merchantId: string, dto: CreateProductDto) {
    const existing = await this.prisma.product.findFirst({
      where: { merchantId, sku: dto.sku },
    });
    if (existing) {
      throw new BadRequestException('Product SKU already exists');
    }
    return this.prisma.product.create({
      data: {
        merchantId,
        sku: dto.sku,
        name: dto.name,
        description: dto.description,
        weightKg: dto.weightKg ?? 0.5,
        price: dto.price ?? 0,
      },
    });
  }

  async update(merchantId: string, id: string, dto: UpdateProductDto) {
    const existing = await this.prisma.product.findFirst({ where: { id, merchantId } });
    if (!existing) throw new NotFoundException('Product not found');
    return this.prisma.product.update({
      where: { id },
      data: dto,
    });
  }

  async remove(merchantId: string, id: string) {
    const existing = await this.prisma.product.findFirst({ where: { id, merchantId } });
    if (!existing) throw new NotFoundException('Product not found');
    await this.prisma.product.delete({ where: { id } });
    return { deleted: true };
  }
}
