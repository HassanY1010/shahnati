import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { requireTenantContext } from '../../common/context/tenant-context';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import type { UpdateMerchantDto } from './dto/merchant.dto';

@Injectable()
export class MerchantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getCurrentMerchant() {
    const tenant = requireTenantContext();
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: tenant.merchantId },
    });
    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }
    return merchant;
  }

  async updateCurrentMerchant(
    dto: UpdateMerchantDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();

    if (dto.slug) {
      const existingSlug = await this.prisma.merchant.findFirst({
        where: {
          slug: dto.slug,
          NOT: { id: tenant.merchantId },
        },
        select: { id: true },
      });
      if (existingSlug) {
        throw new ConflictException('Merchant slug is already in use');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.merchant.update({
        where: { id: tenant.merchantId },
        data: {
          name: dto.name?.trim(),
          slug: dto.slug?.trim().toLowerCase(),
          businessType: dto.businessType?.trim(),
          email: dto.email?.trim().toLowerCase(),
          phone: dto.phone?.trim(),
          city: dto.city?.trim(),
          address: dto.address?.trim(),
          vatNumber: dto.vatNumber?.trim(),
          crNumber: dto.crNumber?.trim(),
          settings: dto.settings as Prisma.InputJsonValue | undefined,
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'MERCHANT_UPDATED',
          entityType: 'Merchant',
          entityId: tenant.merchantId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { updatedFields: Object.keys(dto) },
        },
        tx,
      );

      return updated;
    });
  }
}
