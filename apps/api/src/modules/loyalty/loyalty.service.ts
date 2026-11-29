import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(merchantId: string) {
    let account = await this.prisma.loyaltyAccount.findUnique({
      where: { merchantId },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 25,
        },
      },
    });

    if (!account) {
      account = await this.prisma.loyaltyAccount.create({
        data: { merchantId },
        include: { transactions: true },
      });
    }

    return account;
  }

  async redeem(merchantId: string, points: number, description: string) {
    if (points <= 0) throw new BadRequestException('Points must be positive');
    const account = await this.getSummary(merchantId);
    if (account.pointsBalance < points) {
      throw new BadRequestException('Insufficient loyalty points');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.loyaltyAccount.update({
        where: { id: account.id },
        data: {
          pointsBalance: { decrement: points },
          lifetimeRedeemed: { increment: points },
        },
      });
      await tx.loyaltyTransaction.create({
        data: {
          loyaltyAccountId: account.id,
          merchantId,
          type: 'REDEEM',
          points: -points,
          description: description || 'Points redemption',
        },
      });
      return updated;
    });
  }
}
