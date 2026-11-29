import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTicketDto } from './tickets.dto';

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(merchantId: string, status?: string) {
    return this.prisma.supportTicket.findMany({
      where: {
        merchantId,
        ...(status ? { status } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(merchantId: string, userId: string, dto: CreateTicketDto) {
    const ticketNumber = `TKT-${Date.now().toString().slice(-6)}`;
    return this.prisma.supportTicket.create({
      data: {
        merchantId,
        createdByUserId: userId,
        ticketNumber,
        subject: dto.subject,
        category: dto.category ?? 'GENERAL',
        priority: dto.priority ?? 'MEDIUM',
        status: 'OPEN',
        description: dto.description,
      },
    });
  }

  async close(merchantId: string, id: string) {
    const existing = await this.prisma.supportTicket.findFirst({ where: { id, merchantId } });
    if (!existing) throw new NotFoundException('Ticket not found');
    return this.prisma.supportTicket.update({
      where: { id },
      data: { status: 'CLOSED' },
    });
  }
}
