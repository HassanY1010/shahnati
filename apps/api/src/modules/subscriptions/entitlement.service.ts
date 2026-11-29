import { ForbiddenException, Injectable } from '@nestjs/common';
import { SubscriptionStatus, type Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface PlanSnapshotLimits {
  maxStores?: number | null;
  maxMonthlyShipments?: number | null;
  maxMonthlyOrders?: number | null;
  maxTeamMembers?: number | null;
  features?: Record<string, boolean> | null;
}

@Injectable()
export class EntitlementService {
  constructor(private readonly prisma: PrismaService) {}

  private async getLatestSubscription(merchantId: string, tx?: Prisma.TransactionClient) {
    const client = tx ?? this.prisma;
    if (tx) {
      // Serialize concurrent resource creation against subscription limits per merchant
      await tx.$queryRaw`SELECT id FROM merchants WHERE id = ${merchantId}::uuid FOR UPDATE`;
    }
    return client.merchantSubscription.findFirst({
      where: { merchantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  private assertSubscriptionStanding(
    sub: { status: SubscriptionStatus; graceEndsAt: Date | null },
  ): void {
    if (
      sub.status === SubscriptionStatus.SUSPENDED ||
      sub.status === SubscriptionStatus.CANCELED ||
      sub.status === SubscriptionStatus.EXPIRED
    ) {
      throw new ForbiddenException({
        code: 'SUBSCRIPTION_INACTIVE',
        message: `Subscription is ${sub.status}; upgrade or renew to create new resources`,
      });
    }
    if (
      sub.status === SubscriptionStatus.PAST_DUE &&
      sub.graceEndsAt &&
      sub.graceEndsAt < new Date()
    ) {
      throw new ForbiddenException({
        code: 'SUBSCRIPTION_GRACE_EXPIRED',
        message: 'Subscription grace period has expired',
      });
    }
  }

  async assertCanCreateStore(merchantId: string, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    const sub = await this.getLatestSubscription(merchantId, tx);
    if (!sub) return;
    this.assertSubscriptionStanding(sub);

    const snap = sub.planSnapshot as PlanSnapshotLimits;
    if (snap.maxStores === null || snap.maxStores === undefined) return;

    const count = await client.store.count({
      where: { merchantId, deletedAt: null },
    });
    if (count >= snap.maxStores) {
      throw new ForbiddenException({
        code: 'PLAN_LIMIT_EXCEEDED',
        message: `Store limit (${snap.maxStores}) reached for your current plan`,
      });
    }
  }

  async assertCanCreateShipment(merchantId: string, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    const sub = await this.getLatestSubscription(merchantId, tx);
    if (!sub) return;
    this.assertSubscriptionStanding(sub);

    const snap = sub.planSnapshot as PlanSnapshotLimits;
    if (snap.maxMonthlyShipments === null || snap.maxMonthlyShipments === undefined) return;

    const count = await client.shipment.count({
      where: {
        merchantId,
        createdAt: { gte: sub.currentPeriodStart, lte: sub.currentPeriodEnd },
      },
    });
    if (count >= snap.maxMonthlyShipments) {
      throw new ForbiddenException({
        code: 'PLAN_LIMIT_EXCEEDED',
        message: `Monthly shipment limit (${snap.maxMonthlyShipments}) reached for your current plan`,
      });
    }
  }

  async assertCanCreateOrder(merchantId: string, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    const sub = await this.getLatestSubscription(merchantId, tx);
    if (!sub) return;
    this.assertSubscriptionStanding(sub);

    const snap = sub.planSnapshot as PlanSnapshotLimits;
    if (snap.maxMonthlyOrders === null || snap.maxMonthlyOrders === undefined) return;

    const count = await client.order.count({
      where: {
        merchantId,
        createdAt: { gte: sub.currentPeriodStart, lte: sub.currentPeriodEnd },
      },
    });
    if (count >= snap.maxMonthlyOrders) {
      throw new ForbiddenException({
        code: 'PLAN_LIMIT_EXCEEDED',
        message: `Monthly order limit (${snap.maxMonthlyOrders}) reached for your current plan`,
      });
    }
  }

  async assertCanAddTeamMember(merchantId: string, tx?: Prisma.TransactionClient): Promise<void> {
    const client = tx ?? this.prisma;
    const sub = await this.getLatestSubscription(merchantId, tx);
    if (!sub) return;
    this.assertSubscriptionStanding(sub);

    const snap = sub.planSnapshot as PlanSnapshotLimits;
    if (snap.maxTeamMembers === null || snap.maxTeamMembers === undefined) return;

    const count = await client.merchantMember.count({
      where: { merchantId, status: 'ACTIVE' },
    });
    if (count >= snap.maxTeamMembers) {
      throw new ForbiddenException({
        code: 'PLAN_LIMIT_EXCEEDED',
        message: `Team member limit (${snap.maxTeamMembers}) reached for your current plan`,
      });
    }
  }

  async getUsageSummary(merchantId: string) {
    const sub = await this.getLatestSubscription(merchantId);
    const [stores, members, shipments, orders] = await Promise.all([
      this.prisma.store.count({ where: { merchantId, deletedAt: null } }),
      this.prisma.merchantMember.count({ where: { merchantId, status: 'ACTIVE' } }),
      this.prisma.shipment.count({
        where: {
          merchantId,
          ...(sub
            ? { createdAt: { gte: sub.currentPeriodStart, lte: sub.currentPeriodEnd } }
            : {}),
        },
      }),
      this.prisma.order.count({
        where: {
          merchantId,
          ...(sub
            ? { createdAt: { gte: sub.currentPeriodStart, lte: sub.currentPeriodEnd } }
            : {}),
        },
      }),
    ]);

    return {
      subscriptionId: sub?.id ?? null,
      status: sub?.status ?? null,
      limits: (sub?.planSnapshot as PlanSnapshotLimits) ?? null,
      usage: { stores, members, shipments, orders },
    };
  }
}
