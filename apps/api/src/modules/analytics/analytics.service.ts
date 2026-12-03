import { createHash } from 'node:crypto';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CodStatus,
  InvoiceStatus,
  NotificationDeliveryStatus,
  OrderStatus,
  PaymentAttemptStatus,
  ReportJobStatus,
  ReturnStatus,
  ShipmentStatus,
  SubscriptionStatus,
} from '@prisma/client';
import Decimal from 'decimal.js';
import Redis from 'ioredis';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { QueueService } from '../../queue/queue.service';
import { SupabaseStorageService } from '../../storage/supabase-storage.service';
import { EmailService } from '../notifications/email.service';
import { resolveRiyadhDateRange } from './date-range.util';
import type { AnalyticsDateRangeQueryDto } from './dto/analytics.dto';

const CACHE_TTL_SECONDS = 60;

@Injectable()
export class AnalyticsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AnalyticsService.name);
  private readonly redisUrl: string | undefined;
  private redisConn: Redis | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
    private readonly storageService: SupabaseStorageService,
    private readonly emailService: EmailService,
    configService: ConfigService<EnvConfig, true>,
  ) {
    const raw = configService.get('REDIS_URL', { infer: true });
    this.redisUrl = raw && raw.trim().length > 0 ? raw.trim() : undefined;
  }

  async onModuleInit(): Promise<void> {
    if (!this.redisUrl) return;
    try {
      this.redisConn = new Redis(this.redisUrl, {
        lazyConnect: true,
        enableOfflineQueue: false,
      });
      this.redisConn.on('error', (err) => {
        this.logger.warn(`Analytics Redis cache error: ${err.message}`);
      });
      await this.redisConn.connect();
    } catch (err) {
      this.logger.warn(
        `Analytics Redis cache disabled: ${err instanceof Error ? err.message : String(err)}`,
      );
      this.redisConn = null;
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.redisConn?.disconnect();
  }

  private async getCached<T>(key: string): Promise<T | null> {
    if (!this.redisConn) return null;
    try {
      const raw = await this.redisConn.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  private async setCached(key: string, value: unknown): Promise<void> {
    if (!this.redisConn) return;
    try {
      await this.redisConn.set(key, JSON.stringify(value), 'EX', CACHE_TTL_SECONDS);
    } catch {
      // Cache write failure is non-fatal
    }
  }

  private buildCacheKey(prefix: string, params: unknown): string {
    const digest = createHash('sha256').update(JSON.stringify(params)).digest('hex').slice(0, 16);
    return `${prefix}:${digest}`;
  }

  async getMerchantOverview(merchantId: string, query: AnalyticsDateRangeQueryDto) {
    const range = resolveRiyadhDateRange(query.preset, query.startDate, query.endDate);
    const cacheKey = this.buildCacheKey(`analytics:merchant:${merchantId}`, {
      start: range.startUtc.toISOString(),
      end: range.endUtc.toISOString(),
      granularity: query.granularity,
    });
    const cached = await this.getCached<Record<string, unknown>>(cacheKey);
    if (cached) return cached;

    const dateFilter = { gte: range.startUtc, lte: range.endUtc };

    const [
      ordersByStatus,
      shipmentsByStatus,
      shipmentsCostRows,
      deliveredDurations,
      returnsByStatus,
      returnRefundSum,
      codRows,
      wallet,
      walletTxGroups,
      ordersTrendRows,
    ] = await Promise.all([
      this.prisma.order.groupBy({
        by: ['status'],
        where: { merchantId, createdAt: dateFilter },
        _count: { id: true },
      }),
      this.prisma.shipment.groupBy({
        by: ['shipmentStatus'],
        where: { merchantId, createdAt: dateFilter },
        _count: { id: true },
      }),
      this.prisma.shipment.findMany({
        where: {
          merchantId,
          createdAt: dateFilter,
          shipmentStatus: { not: ShipmentStatus.CANCELLED },
        },
        select: {
          shippingCost: true,
          shippingQuoteId: true,
          carrierId: true,
          serviceId: true,
          carrier: { select: { code: true, nameEn: true, nameAr: true } },
        },
      }),
      this.prisma.shipment.findMany({
        where: {
          merchantId,
          createdAt: dateFilter,
          shipmentStatus: ShipmentStatus.DELIVERED,
          deliveredAt: { not: null },
          bookedAt: { not: null },
        },
        select: { bookedAt: true, deliveredAt: true },
      }),
      this.prisma.returnRequest.groupBy({
        by: ['status'],
        where: { merchantId, createdAt: dateFilter },
        _count: { id: true },
      }),
      this.prisma.returnRefund.aggregate({
        where: { merchantId, createdAt: dateFilter },
        _sum: { refundAmount: true },
      }),
      this.prisma.codCollection.findMany({
        where: { merchantId, createdAt: dateFilter },
        select: {
          status: true,
          expectedAmount: true,
          collectedAmount: true,
          remittedAmount: true,
        },
      }),
      this.prisma.wallet.findUnique({
        where: { merchantId },
        select: {
          availableBalance: true,
          pendingCodBalance: true,
          reservedBalance: true,
          currency: true,
        },
      }),
      this.prisma.walletTransaction.groupBy({
        by: ['direction'],
        where: { merchantId, createdAt: dateFilter },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.$queryRaw<Array<{ bucket: string; count: bigint }>>`
        SELECT TO_CHAR(DATE_TRUNC(${query.granularity}, created_at AT TIME ZONE 'Asia/Riyadh'), 'YYYY-MM-DD') AS bucket,
               COUNT(*)::bigint AS count
        FROM orders
        WHERE merchant_id = ${merchantId}::uuid
          AND created_at >= ${range.startUtc}
          AND created_at <= ${range.endUtc}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
    ]);

    // Orders metrics
    const orderStatusMap: Record<string, number> = {};
    let totalOrders = 0;
    for (const row of ordersByStatus) {
      orderStatusMap[row.status] = row._count.id;
      totalOrders += row._count.id;
    }
    const newOrders = orderStatusMap[OrderStatus.PENDING] ?? 0;
    const completedOrders = orderStatusMap[OrderStatus.READY_FOR_SHIPPING] ?? 0;
    const canceledOrders = orderStatusMap[OrderStatus.CANCELLED] ?? 0;

    // Shipments metrics
    const shipStatusMap: Record<string, number> = {};
    let totalShipments = 0;
    for (const row of shipmentsByStatus) {
      shipStatusMap[row.shipmentStatus] = row._count.id;
      totalShipments += row._count.id;
    }
    const deliveredShipments = shipStatusMap[ShipmentStatus.DELIVERED] ?? 0;
    const failedShipments = shipStatusMap[ShipmentStatus.DELIVERY_FAILED] ?? 0;
    const canceledShipments = shipStatusMap[ShipmentStatus.CANCELLED] ?? 0;
    const inTransitShipments = shipStatusMap[ShipmentStatus.IN_TRANSIT] ?? 0;
    const processingShipments =
      (shipStatusMap[ShipmentStatus.BOOKED] ?? 0) +
      (shipStatusMap[ShipmentStatus.PICKED_UP] ?? 0) +
      (shipStatusMap[ShipmentStatus.OUT_FOR_DELIVERY] ?? 0);
    const inProgressShipments = processingShipments + inTransitShipments;

    const activeDenominator = totalShipments - canceledShipments;
    const deliveryRatePercent =
      activeDenominator > 0
        ? new Decimal(deliveredShipments).div(activeDenominator).mul(100).toDecimalPlaces(2).toNumber()
        : 0;
    const failureRatePercent =
      activeDenominator > 0
        ? new Decimal(failedShipments).div(activeDenominator).mul(100).toDecimalPlaces(2).toNumber()
        : 0;

    let avgDeliveryHours: number | null = null;
    if (deliveredDurations.length > 0) {
      const totalHours = deliveredDurations.reduce((acc, s) => {
        const diff = (s.deliveredAt!.getTime() - s.bookedAt!.getTime()) / 3_600_000;
        return acc + Math.max(0, diff);
      }, 0);
      avgDeliveryHours = new Decimal(totalHours)
        .div(deliveredDurations.length)
        .toDecimalPlaces(2)
        .toNumber();
    }

    // Shipping costs using Decimal
    const quoteIds = shipmentsCostRows.map((s) => s.shippingQuoteId);
    const quotes = quoteIds.length
      ? await this.prisma.shippingQuote.findMany({
          where: { id: { in: quoteIds } },
          select: { id: true, totalPrice: true },
        })
      : [];
    const quotePriceMap = new Map(quotes.map((q) => [q.id, q.totalPrice]));

    let totalShippingCost = new Decimal(0);
    let totalEstimatedCost = new Decimal(0);
    const costByCarrierMap = new Map<
      string,
      { carrierId: string; code: string; nameEn: string; nameAr: string; cost: Decimal; count: number }
    >();
    for (const s of shipmentsCostRows) {
      const cost = new Decimal(s.shippingCost.toString());
      totalShippingCost = totalShippingCost.plus(cost);
      const qPrice = quotePriceMap.get(s.shippingQuoteId);
      if (qPrice) {
        totalEstimatedCost = totalEstimatedCost.plus(new Decimal(qPrice.toString()));
      }
      const existing = costByCarrierMap.get(s.carrierId) ?? {
        carrierId: s.carrierId,
        code: s.carrier.code,
        nameEn: s.carrier.nameEn,
        nameAr: s.carrier.nameAr,
        cost: new Decimal(0),
        count: 0,
      };
      existing.cost = existing.cost.plus(cost);
      existing.count += 1;
      costByCarrierMap.set(s.carrierId, existing);
    }
    const avgShippingCost =
      shipmentsCostRows.length > 0
        ? totalShippingCost.div(shipmentsCostRows.length).toDecimalPlaces(2).toFixed(2)
        : '0.00';

    // Returns
    const returnStatusMap: Record<string, number> = {};
    let totalReturns = 0;
    for (const row of returnsByStatus) {
      returnStatusMap[row.status] = row._count.id;
      totalReturns += row._count.id;
    }
    const completedReturns =
      (returnStatusMap[ReturnStatus.RECEIVED] ?? 0) +
      (returnStatusMap[ReturnStatus.INSPECTED] ?? 0) +
      (returnStatusMap[ReturnStatus.COMPLETED] ?? 0);
    const returnRatePercent =
      totalShipments > 0
        ? new Decimal(totalReturns).div(totalShipments).mul(100).toDecimalPlaces(2).toNumber()
        : 0;
    const refundedAmount = new Decimal(returnRefundSum._sum.refundAmount?.toString() ?? '0').toFixed(2);

    // COD using Decimal
    let codExpected = new Decimal(0);
    let codCollected = new Decimal(0);
    let codRemitted = new Decimal(0);
    let codPending = new Decimal(0);
    let codDisputed = new Decimal(0);
    for (const c of codRows) {
      const exp = new Decimal(c.expectedAmount.toString());
      const col = new Decimal(c.collectedAmount?.toString() ?? '0');
      const rem = new Decimal(c.remittedAmount.toString());
      codExpected = codExpected.plus(exp);
      codCollected = codCollected.plus(col);
      codRemitted = codRemitted.plus(rem);
      if (c.status === CodStatus.PENDING) codPending = codPending.plus(exp);
      if (c.status === CodStatus.DISPUTED) codDisputed = codDisputed.plus(exp);
    }

    // Wallet & period transactions
    let periodCredits = new Decimal(0);
    let periodDebits = new Decimal(0);
    let periodTxCount = 0;
    for (const tx of walletTxGroups) {
      periodTxCount += tx._count._all;
      const amt = new Decimal(tx._sum.amount?.toString() ?? '0');
      if (tx.direction === 'CREDIT') periodCredits = periodCredits.plus(amt);
      if (tx.direction === 'DEBIT') periodDebits = periodDebits.plus(amt);
    }

    const result = {
      range: {
        preset: range.preset,
        startUtc: range.startUtc.toISOString(),
        endUtc: range.endUtc.toISOString(),
        timezone: range.timezone,
      },
      orders: {
        total: totalOrders,
        new: newOrders,
        completed: completedOrders,
        canceled: canceledOrders,
        byStatus: orderStatusMap,
        trend: ordersTrendRows.map((r) => ({ date: r.bucket, count: Number(r.count) })),
      },
      shipments: {
        total: totalShipments,
        processing: processingShipments,
        inTransit: inTransitShipments,
        inProgress: inProgressShipments,
        delivered: deliveredShipments,
        failed: failedShipments,
        canceled: canceledShipments,
        deliveryRatePercent,
        failureRatePercent,
        avgDeliveryHours,
        byStatus: shipStatusMap,
      },
      shippingCosts: {
        totalCost: totalShippingCost.toFixed(2),
        estimatedTotalCost: totalEstimatedCost.toFixed(2),
        averageCost: avgShippingCost,
        currency: 'SAR',
        byCarrier: Array.from(costByCarrierMap.values()).map((c) => ({
          ...c,
          cost: c.cost.toFixed(2),
        })),
      },
      returns: {
        total: totalReturns,
        completed: completedReturns,
        returnRatePercent,
        refundedAmount,
        byStatus: returnStatusMap,
        completedCount: returnStatusMap[ReturnStatus.COMPLETED] ?? 0,
      },
      cod: {
        expectedAmount: codExpected.toFixed(2),
        collectedAmount: codCollected.toFixed(2),
        remittedAmount: codRemitted.toFixed(2),
        pendingAmount: codPending.toFixed(2),
        disputedAmount: codDisputed.toFixed(2),
        currency: 'SAR',
      },
      wallet: {
        availableBalance: new Decimal(wallet?.availableBalance.toString() ?? '0').toFixed(2),
        pendingCodBalance: new Decimal(wallet?.pendingCodBalance.toString() ?? '0').toFixed(2),
        reservedBalance: new Decimal(wallet?.reservedBalance.toString() ?? '0').toFixed(2),
        currency: wallet?.currency ?? 'SAR',
        periodCredits: periodCredits.toFixed(2),
        periodDebits: periodDebits.toFixed(2),
        periodTransactionsCount: periodTxCount,
      },
    };

    await this.setCached(cacheKey, result);
    return result;
  }

  async getAdminOverview(query: AnalyticsDateRangeQueryDto) {
    const range = resolveRiyadhDateRange(query.preset, query.startDate, query.endDate);
    const cacheKey = this.buildCacheKey('analytics:admin', {
      start: range.startUtc.toISOString(),
      end: range.endUtc.toISOString(),
    });
    const cached = await this.getCached<Record<string, unknown>>(cacheKey);
    if (cached) return cached;

    const dateFilter = { gte: range.startUtc, lte: range.endUtc };

    const [
      merchantsByStatus,
      newMerchantsCount,
      subsByStatus,
      shipmentsByStatus,
      invoicesByStatus,
      collectedPaymentsAgg,
      failedEmailsCount,
      failedReportsCount,
      redisHealth,
    ] = await Promise.all([
      this.prisma.merchant.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.merchant.count({ where: { createdAt: dateFilter } }),
      this.prisma.merchantSubscription.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.shipment.groupBy({
        by: ['shipmentStatus'],
        where: { createdAt: dateFilter },
        _count: { _all: true },
      }),
      this.prisma.subscriptionInvoice.groupBy({
        by: ['status'],
        where: { createdAt: dateFilter },
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
      // Collected subscription revenue ONLY from SUCCEEDED SubscriptionPayment (never OPEN invoices!)
      this.prisma.subscriptionPayment.aggregate({
        where: { status: PaymentAttemptStatus.SUCCEEDED, attemptedAt: dateFilter },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.notificationDeliveryLog.count({
        where: { status: NotificationDeliveryStatus.FAILED, createdAt: dateFilter },
      }),
      this.prisma.reportExportJob.count({
        where: { status: ReportJobStatus.FAILED, createdAt: dateFilter },
      }),
      this.queueService.checkHealth(),
    ]);

    const merchantMap: Record<string, number> = {};
    let totalMerchants = 0;
    for (const m of merchantsByStatus) {
      merchantMap[m.status] = m._count._all;
      totalMerchants += m._count._all;
    }

    const subMap: Record<string, number> = {};
    for (const s of subsByStatus) {
      subMap[s.status] = s._count._all;
    }

    const shipMap: Record<string, number> = {};
    let totalShipments = 0;
    for (const s of shipmentsByStatus) {
      shipMap[s.shipmentStatus] = s._count._all;
      totalShipments += s._count._all;
    }

    let openInvoicesAmount = new Decimal(0);
    let overdueInvoicesAmount = new Decimal(0);
    let totalInvoicesCount = 0;
    for (const inv of invoicesByStatus) {
      totalInvoicesCount += inv._count._all;
      const amt = new Decimal(inv._sum.totalAmount?.toString() ?? '0');
      if (inv.status === InvoiceStatus.OPEN) openInvoicesAmount = openInvoicesAmount.plus(amt);
      if (inv.status === InvoiceStatus.OVERDUE) overdueInvoicesAmount = overdueInvoicesAmount.plus(amt);
    }

    const result = {
      range: {
        preset: range.preset,
        startUtc: range.startUtc.toISOString(),
        endUtc: range.endUtc.toISOString(),
        timezone: range.timezone,
      },
      platformOverview: {
        totalMerchants,
        activeMerchants: merchantMap['ACTIVE'] ?? 0,
        suspendedMerchants: merchantMap['SUSPENDED'] ?? 0,
        newMerchantsInPeriod: newMerchantsCount,
        activeSubscriptions: subMap[SubscriptionStatus.ACTIVE] ?? 0,
        trialingSubscriptions: subMap[SubscriptionStatus.TRIALING] ?? 0,
        pastDueSubscriptions: subMap[SubscriptionStatus.PAST_DUE] ?? 0,
        expiredSubscriptions: subMap[SubscriptionStatus.EXPIRED] ?? 0,
      },
      shippingOperations: {
        totalShipments,
        delivered: shipMap[ShipmentStatus.DELIVERED] ?? 0,
        failed: shipMap[ShipmentStatus.DELIVERY_FAILED] ?? 0,
        canceled: shipMap[ShipmentStatus.CANCELLED] ?? 0,
        byStatus: shipMap,
      },
      subscriptionRevenue: {
        collectedRevenue: new Decimal(
          collectedPaymentsAgg._sum.amount?.toString() ?? '0',
        ).toFixed(2),
        succeededPaymentsCount: collectedPaymentsAgg._count._all,
        pendingInvoicesAmount: openInvoicesAmount.toFixed(2),
        overdueInvoicesAmount: overdueInvoicesAmount.toFixed(2),
        totalInvoicesCount,
        currency: 'SAR',
      },
      operationalHealth: {
        redisStatus: redisHealth.status,
        storageStatus: this.storageService.getStatus(),
        emailStatus: this.emailService.getStatus(),
        failedEmailDeliveries: failedEmailsCount,
        failedReportJobs: failedReportsCount,
      },
    };

    await this.setCached(cacheKey, result);
    return result;
  }
}
