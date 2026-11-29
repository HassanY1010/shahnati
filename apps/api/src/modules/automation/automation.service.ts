import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAutomationRuleDto } from './automation.dto';

@Injectable()
export class AutomationService {
  constructor(private readonly prisma: PrismaService) {}

  async list(merchantId: string) {
    return this.prisma.automationRule.findMany({
      where: { merchantId },
      orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async create(merchantId: string, dto: CreateAutomationRuleDto) {
    return this.prisma.automationRule.create({
      data: {
        merchantId,
        name: dto.name,
        triggerType: dto.triggerType,
        conditions: (dto.conditions ?? {}) as Prisma.InputJsonValue,
        actions: (dto.actions ?? {}) as Prisma.InputJsonValue,
        priority: dto.priority ?? 1,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async toggle(merchantId: string, id: string) {
    const existing = await this.prisma.automationRule.findFirst({ where: { id, merchantId } });
    if (!existing) throw new NotFoundException('Automation rule not found');
    return this.prisma.automationRule.update({
      where: { id },
      data: { isActive: !existing.isActive },
    });
  }

  async remove(merchantId: string, id: string) {
    const existing = await this.prisma.automationRule.findFirst({ where: { id, merchantId } });
    if (!existing) throw new NotFoundException('Automation rule not found');
    await this.prisma.automationRule.delete({ where: { id } });
    return { deleted: true };
  }
}
