import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBoxDto } from './boxes.dto';

@Injectable()
export class BoxesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(merchantId: string) {
    return this.prisma.box.findMany({
      where: { merchantId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async create(merchantId: string, dto: CreateBoxDto) {
    const existing = await this.prisma.box.findFirst({
      where: { merchantId, code: dto.code },
    });
    if (existing) throw new BadRequestException('Box code already exists');

    return this.prisma.box.create({
      data: {
        merchantId,
        name: dto.name,
        code: dto.code,
        lengthCm: dto.lengthCm,
        widthCm: dto.widthCm,
        heightCm: dto.heightCm,
        maxWeightKg: dto.maxWeightKg,
        isDefault: dto.isDefault ?? false,
      },
    });
  }

  async remove(merchantId: string, id: string) {
    const existing = await this.prisma.box.findFirst({ where: { id, merchantId } });
    if (!existing) throw new NotFoundException('Box not found');
    await this.prisma.box.delete({ where: { id } });
    return { deleted: true };
  }
}
