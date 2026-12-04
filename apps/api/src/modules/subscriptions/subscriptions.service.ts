import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  BillingCycle,
  InvoiceStatus,
  PaymentAttemptStatus,
  SubscriptionStatus,
  type Prisma,
  type SubscriptionPlan,
} from '@prisma/client';
import { Queue, Worker } from 'bullmq';
import Decimal from 'decimal.js';
import Redis from 'ioredis';
import { OutboundMetricsService } from '../../common/metrics/outbound-metrics.service';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import type {
  AdminSubscriptionStatusDto,
  CancelSubscriptionDto,
  ChangePlanDto,
  CreatePlanDto,
  RecordManualPaymentDto,
  RecordPaymentFailureDto,
  StartSubscriptionDto,
  SubscriptionListQueryDto,
  UpdatePlanDto,
} from './dto/subscription.dto';

export const SUBSCRIPTION_LIFECYCLE_QUEUE_NAME = 'resala-subscription-lifecycle';

@Injectable()
export class SubscriptionsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SubscriptionsService.name);
  private readonly redisUrl: string | undefined;
  private redisConn: Redis | null = null;
  private lifecycleQueue: Queue | null = null;
  private lifecycleWorker: Worker | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    configService: ConfigService<EnvConfig, true>,
    @Optional() private readonly outboundMetrics?: OutboundMetricsService,
  ) {
    const raw = configService.get('REDIS_URL', { infer: true });
    this.redisUrl = raw && raw.trim().length > 0 ? raw.trim() : undefined;
  }

  async onModuleInit(): Promise<void> {
    if (!this.redisUrl) return;
    try {
      this.redisConn = new Redis(this.redisUrl, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
        enableOfflineQueue: false,
      });
      this.outboundMetrics?.attachRedisMetrics(this.redisConn, 'subscriptions');
      this.redisConn.on('error', (err) => {
        this.logger.warn(`Subscriptions lifecycle Redis error: ${err.message}`);
      });
      await this.redisConn.connect();

      this.lifecycleQueue = new Queue(SUBSCRIPTION_LIFECYCLE_QUEUE_NAME, {
        connection: this.redisConn,
      });

      this.lifecycleWorker = new Worker(
        SUBSCRIPTION_LIFECYCLE_QUEUE_NAME,
        async () => {
          await this.runLifecycleCycle();
        },
        { connection: this.redisConn, drainDelay: 30 },
      );

      await this.lifecycleQueue.upsertJobScheduler(
        'subscription-lifecycle-tick',
        { every: 15 * 60 * 1000 },
        { name: 'run-lifecycle', data: {} },
      );
    } catch (err) {
      this.logger.warn(
        `Subscriptions BullMQ lifecycle worker disabled: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.lifecycleWorker?.close();
    await this.lifecycleQueue?.close();
    this.redisConn?.disconnect();
  }

  private addBillingPeriod(start: Date, cycle: BillingCycle): Date {
    const end = new Date(start);
    switch (cycle) {
      case BillingCycle.YEARLY:
        end.setUTCFullYear(end.getUTCFullYear() + 1);
        return end;
      case BillingCycle.QUARTERLY:
        end.setUTCMonth(end.getUTCMonth() + 3);
        return end;
      default:
        end.setUTCMonth(end.getUTCMonth() + 1);
        return end;
    }
  }

  private buildPlanSnapshot(plan: SubscriptionPlan): Prisma.InputJsonValue {
    return {
      id: plan.id,
      code: plan.code,
      nameAr: plan.nameAr,
      nameEn: plan.nameEn,
      price: plan.price.toString(),
      currency: plan.currency,
      billingCycle: plan.billingCycle,
      trialDays: plan.trialDays,
      gracePeriodDays: plan.gracePeriodDays,
      maxStores: plan.maxStores,
      maxMonthlyShipments: plan.maxMonthlyShipments,
      maxMonthlyOrders: plan.maxMonthlyOrders,
      maxTeamMembers: plan.maxTeamMembers,
      features: plan.features,
      version: plan.version,
    } as Prisma.InputJsonValue;
  }

  async createPlan(
    dto: CreatePlanDto,
    adminUserId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const priceDec = new Decimal(dto.price);
    if (!priceDec.isFinite() || priceDec.lt(0)) {
      throw new BadRequestException('Plan price must be >= 0');
    }

    const plan = await this.prisma.subscriptionPlan.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        nameAr: dto.nameAr.trim(),
        nameEn: dto.nameEn.trim(),
        descriptionAr: dto.descriptionAr ?? null,
        descriptionEn: dto.descriptionEn ?? null,
        price: priceDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
        currency: dto.currency,
        billingCycle: dto.billingCycle,
        trialDays: dto.trialDays,
        gracePeriodDays: dto.gracePeriodDays,
        maxStores: dto.maxStores ?? null,
        maxMonthlyShipments: dto.maxMonthlyShipments ?? null,
        maxMonthlyOrders: dto.maxMonthlyOrders ?? null,
        maxTeamMembers: dto.maxTeamMembers ?? null,
        features: (dto.features ?? {}) as Prisma.InputJsonValue,
      },
    });

    await this.auditService.record({
      actorUserId: adminUserId,
      action: 'SUBSCRIPTION_PLAN_CREATED',
      entityType: 'SubscriptionPlan',
      entityId: plan.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { code: plan.code, price: plan.price.toString() },
    });

    return plan;
  }

  async updatePlan(
    planId: string,
    dto: UpdatePlanDto,
    adminUserId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const existing = await this.prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!existing) {
      throw new NotFoundException('Subscription plan not found');
    }

    const priceStr =
      dto.price !== undefined
        ? new Decimal(dto.price).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2)
        : undefined;

    // Updating a plan increments version; existing subscriptions keep their immutable planSnapshot
    const updated = await this.prisma.subscriptionPlan.update({
      where: { id: planId },
      data: {
        ...(dto.nameAr !== undefined ? { nameAr: dto.nameAr } : {}),
        ...(dto.nameEn !== undefined ? { nameEn: dto.nameEn } : {}),
        ...(dto.descriptionAr !== undefined ? { descriptionAr: dto.descriptionAr } : {}),
        ...(dto.descriptionEn !== undefined ? { descriptionEn: dto.descriptionEn } : {}),
        ...(priceStr !== undefined ? { price: priceStr } : {}),
        ...(dto.trialDays !== undefined ? { trialDays: dto.trialDays } : {}),
        ...(dto.gracePeriodDays !== undefined ? { gracePeriodDays: dto.gracePeriodDays } : {}),
        ...(dto.maxStores !== undefined ? { maxStores: dto.maxStores } : {}),
        ...(dto.maxMonthlyShipments !== undefined
          ? { maxMonthlyShipments: dto.maxMonthlyShipments }
          : {}),
        ...(dto.maxMonthlyOrders !== undefined
          ? { maxMonthlyOrders: dto.maxMonthlyOrders }
          : {}),
        ...(dto.maxTeamMembers !== undefined ? { maxTeamMembers: dto.maxTeamMembers } : {}),
        ...(dto.features !== undefined
          ? { features: dto.features as Prisma.InputJsonValue }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        version: { increment: 1 },
      },
    });

    await this.auditService.record({
      actorUserId: adminUserId,
      action: 'SUBSCRIPTION_PLAN_UPDATED',
      entityType: 'SubscriptionPlan',
      entityId: updated.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      metadata: { version: updated.version, isActive: updated.isActive },
    });

    return updated;
  }

  async listPlans(activeOnly: boolean) {
    return this.prisma.subscriptionPlan.findMany({
      where: activeOnly ? { isActive: true } : undefined,
      orderBy: [{ price: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async getCurrentMerchantSubscription(merchantId: string) {
    return this.prisma.merchantSubscription.findFirst({
      where: { merchantId },
      orderBy: { createdAt: 'desc' },
      include: {
        plan: true,
        history: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
  }

  async startSubscription(
    merchantId: string,
    actorUserId: string,
    dto: StartSubscriptionDto,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      if (idempotencyKey) {
        const existing = await tx.merchantSubscription.findUnique({
          where: { merchantId_idempotencyKey: { merchantId, idempotencyKey } },
          include: { plan: true, invoices: true },
        });
        if (existing) {
          return existing;
        }
      }

      // Lock merchant row to serialize concurrent subscription starts
      await tx.$queryRaw`SELECT id FROM merchants WHERE id = ${merchantId}::uuid FOR UPDATE`;

      const conflicting = await tx.merchantSubscription.findFirst({
        where: {
          merchantId,
          status: {
            in: [
              SubscriptionStatus.TRIALING,
              SubscriptionStatus.ACTIVE,
              SubscriptionStatus.PAST_DUE,
            ],
          },
        },
      });
      if (conflicting) {
        throw new ConflictException('Merchant already has an active or open subscription');
      }

      const plan = await tx.subscriptionPlan.findFirst({
        where: { id: dto.planId, isActive: true },
      });
      if (!plan) {
        throw new NotFoundException('Active subscription plan not found');
      }

      const now = new Date();
      const useTrial = plan.trialDays > 0 && dto.useTrial !== false;
      const periodStart = now;
      const periodEnd = useTrial
        ? new Date(now.getTime() + plan.trialDays * 86400_000)
        : this.addBillingPeriod(now, plan.billingCycle);

      const initialStatus = useTrial
        ? SubscriptionStatus.TRIALING
        : SubscriptionStatus.PAST_DUE;
      const graceEndsAt = useTrial
        ? null
        : new Date(now.getTime() + plan.gracePeriodDays * 86400_000);

      const sub = await tx.merchantSubscription.create({
        data: {
          merchantId,
          planId: plan.id,
          status: initialStatus,
          billingCycle: plan.billingCycle,
          planSnapshot: this.buildPlanSnapshot(plan),
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          trialEndsAt: useTrial ? periodEnd : null,
          graceEndsAt,
          idempotencyKey: idempotencyKey ?? null,
          history: {
            create: {
              merchantId,
              fromStatus: null,
              toStatus: initialStatus,
              toPlanId: plan.id,
              actorUserId,
              source: 'API_START',
              reason: useTrial ? 'Trial started' : 'Awaiting invoice payment',
            },
          },
        },
        include: { plan: true },
      });

      let invoice = null;
      if (!useTrial) {
        invoice = await this.createInvoiceForPeriod(
          tx,
          sub.id,
          merchantId,
          plan,
          periodStart,
          periodEnd,
          dto.discountAmount ?? '0',
          dto.taxRatePercent ?? '0',
          idempotencyKey ? `inv:${idempotencyKey}` : `inv:${sub.id}:initial`,
        );
      }

      await this.auditService.record(
        {
          actorUserId,
          merchantId,
          action: 'SUBSCRIPTION_STARTED',
          entityType: 'MerchantSubscription',
          entityId: sub.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { planCode: plan.code, status: initialStatus },
        },
        tx,
      );

      return { ...sub, invoices: invoice ? [invoice] : [] };
    });
  }

  private async createInvoiceForPeriod(
    tx: Prisma.TransactionClient,
    subscriptionId: string,
    merchantId: string,
    plan: {
      code: string;
      nameAr: string;
      nameEn: string;
      price: Prisma.Decimal;
      currency: string;
      gracePeriodDays: number;
    },
    periodStart: Date,
    periodEnd: Date,
    discountStr: string,
    taxRateStr: string,
    idempotencyKey: string,
  ) {
    const existing = await tx.subscriptionInvoice.findUnique({
      where: { merchantId_idempotencyKey: { merchantId, idempotencyKey } },
    });
    if (existing) {
      return existing;
    }

    const subtotal = new Decimal(plan.price.toString());
    const discount = new Decimal(discountStr);
    const taxRate = new Decimal(taxRateStr);
    if (discount.lt(0) || discount.gt(subtotal)) {
      throw new BadRequestException('Invalid invoice discount amount');
    }
    const taxable = subtotal.minus(discount);
    const taxAmount = taxable
      .mul(taxRate)
      .div(100)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const total = taxable.plus(taxAmount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;

    return tx.subscriptionInvoice.create({
      data: {
        merchantId,
        subscriptionId,
        invoiceNumber,
        status: InvoiceStatus.OPEN,
        planCode: plan.code,
        planNameAr: plan.nameAr,
        planNameEn: plan.nameEn,
        periodStart,
        periodEnd,
        subtotal: subtotal.toFixed(2),
        discountAmount: discount.toFixed(2),
        taxRatePercent: taxRate.toFixed(2),
        taxAmount: taxAmount.toFixed(2),
        totalAmount: total.toFixed(2),
        currency: plan.currency,
        dueAt: new Date(periodStart.getTime() + plan.gracePeriodDays * 86400_000),
        idempotencyKey,
      },
    });
  }

  async renewSubscription(
    subscriptionId: string,
    merchantId: string,
    actorUserId: string | null,
    idempotencyKey: string | undefined,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        Array<{ id: string; merchant_id: string; status: SubscriptionStatus }>
      >`SELECT id, merchant_id, status FROM merchant_subscriptions WHERE id = ${subscriptionId}::uuid AND merchant_id = ${merchantId}::uuid FOR UPDATE`;
      const locked = rows[0];
      if (!locked) {
        throw new NotFoundException('Subscription not found');
      }
      const sub = await tx.merchantSubscription.findUniqueOrThrow({
        where: { id: locked.id },
        include: { plan: true },
      });

      const effectiveKey =
        idempotencyKey ?? `renew:${sub.id}:${sub.currentPeriodEnd.toISOString()}`;

      const existingInv = await tx.subscriptionInvoice.findUnique({
        where: { merchantId_idempotencyKey: { merchantId, idempotencyKey: effectiveKey } },
      });
      if (existingInv) {
        return { subscription: sub, invoice: existingInv };
      }

      if (
        locked.status === SubscriptionStatus.CANCELED ||
        locked.status === SubscriptionStatus.EXPIRED ||
        locked.status === SubscriptionStatus.SUSPENDED ||
        locked.status === SubscriptionStatus.PAST_DUE
      ) {
        throw new ConflictException(`Cannot renew subscription in status ${locked.status}`);
      }

      const openInvoice = await tx.subscriptionInvoice.findFirst({
        where: {
          subscriptionId: sub.id,
          status: { in: [InvoiceStatus.OPEN, InvoiceStatus.OVERDUE] },
        },
        select: { id: true },
      });
      if (openInvoice) {
        throw new ConflictException('Subscription already has an unpaid renewal invoice');
      }

      const targetPlan = sub.pendingPlanId
        ? await tx.subscriptionPlan.findUniqueOrThrow({ where: { id: sub.pendingPlanId } })
        : sub.plan;

      const nextStart = sub.currentPeriodEnd;
      const nextEnd = this.addBillingPeriod(nextStart, targetPlan.billingCycle);
      const graceBaseMs = Math.max(Date.now(), nextStart.getTime());

      // Do NOT extend currentPeriodStart/currentPeriodEnd or mark ACTIVE before payment is verified
      const updatedSub = await tx.merchantSubscription.update({
        where: { id: sub.id },
        data: {
          status: SubscriptionStatus.PAST_DUE,
          graceEndsAt: new Date(graceBaseMs + targetPlan.gracePeriodDays * 86400_000),
        },
      });

      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          merchantId,
          fromStatus: sub.status,
          toStatus: SubscriptionStatus.PAST_DUE,
          fromPlanId: sub.planId,
          toPlanId: targetPlan.id,
          actorUserId,
          source: 'RENEWAL_INVOICE_ISSUED',
          reason: 'Renewal invoice opened; awaiting payment',
        },
      });

      const invoice = await this.createInvoiceForPeriod(
        tx,
        sub.id,
        merchantId,
        targetPlan,
        nextStart,
        nextEnd,
        '0',
        '0',
        effectiveKey,
      );

      return { subscription: updatedSub, invoice };
    });
  }

  async changePlan(
    merchantId: string,
    actorUserId: string,
    dto: ChangePlanDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.merchantSubscription.findFirst({
        where: {
          merchantId,
          status: {
            in: [
              SubscriptionStatus.TRIALING,
              SubscriptionStatus.ACTIVE,
              SubscriptionStatus.PAST_DUE,
            ],
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      if (!current) {
        throw new NotFoundException('No active subscription found');
      }

      await tx.$queryRaw`SELECT id FROM merchant_subscriptions WHERE id = ${current.id}::uuid FOR UPDATE`;

      const newPlan = await tx.subscriptionPlan.findFirst({
        where: { id: dto.newPlanId, isActive: true },
      });
      if (!newPlan) {
        throw new NotFoundException('Target subscription plan not found');
      }

      const updated = await tx.merchantSubscription.update({
        where: { id: current.id },
        data: dto.effectiveImmediately
          ? {
              planId: newPlan.id,
              pendingPlanId: null,
              billingCycle: newPlan.billingCycle,
              planSnapshot: this.buildPlanSnapshot(newPlan),
            }
          : {
              pendingPlanId: newPlan.id,
            },
        include: { plan: true },
      });

      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: current.id,
          merchantId,
          fromStatus: current.status,
          toStatus: current.status,
          fromPlanId: current.planId,
          toPlanId: newPlan.id,
          actorUserId,
          source: dto.effectiveImmediately ? 'PLAN_CHANGED_IMMEDIATE' : 'PLAN_CHANGE_SCHEDULED',
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          merchantId,
          action: 'SUBSCRIPTION_PLAN_CHANGED',
          entityType: 'MerchantSubscription',
          entityId: current.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            fromPlanId: current.planId,
            toPlanId: newPlan.id,
            effectiveImmediately: dto.effectiveImmediately,
          },
        },
        tx,
      );

      return updated;
    });
  }

  async cancelSubscription(
    merchantId: string,
    actorUserId: string,
    dto: CancelSubscriptionDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.merchantSubscription.findFirst({
        where: {
          merchantId,
          status: {
            in: [
              SubscriptionStatus.TRIALING,
              SubscriptionStatus.ACTIVE,
              SubscriptionStatus.PAST_DUE,
            ],
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      if (!current) {
        throw new NotFoundException('No active subscription found');
      }

      await tx.$queryRaw`SELECT id FROM merchant_subscriptions WHERE id = ${current.id}::uuid FOR UPDATE`;

      const nextStatus = dto.immediate ? SubscriptionStatus.CANCELED : current.status;
      const updated = await tx.merchantSubscription.update({
        where: { id: current.id },
        data: dto.immediate
          ? {
              status: SubscriptionStatus.CANCELED,
              canceledAt: new Date(),
              cancellationReason: dto.reason ?? null,
            }
          : {
              cancelAtPeriodEnd: true,
              cancellationReason: dto.reason ?? null,
            },
      });

      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: current.id,
          merchantId,
          fromStatus: current.status,
          toStatus: nextStatus,
          actorUserId,
          source: dto.immediate ? 'CANCEL_IMMEDIATE' : 'CANCEL_AT_PERIOD_END',
          reason: dto.reason ?? null,
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          merchantId,
          action: 'SUBSCRIPTION_CANCELED',
          entityType: 'MerchantSubscription',
          entityId: current.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { immediate: dto.immediate, reason: dto.reason ?? null },
        },
        tx,
      );

      return updated;
    });
  }

  async recordManualPayment(
    invoiceId: string,
    adminUserId: string,
    dto: RecordManualPaymentDto,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const invRows = await tx.$queryRaw<
        Array<{
          id: string;
          merchant_id: string;
          subscription_id: string;
          status: InvoiceStatus;
          total_amount: Prisma.Decimal;
          currency: string;
          period_start: Date;
          period_end: Date;
        }>
      >`SELECT id, merchant_id, subscription_id, status, total_amount, currency, period_start, period_end FROM subscription_invoices WHERE id = ${invoiceId}::uuid FOR UPDATE`;
      const inv = invRows[0];
      if (!inv) {
        throw new NotFoundException('Subscription invoice not found');
      }

      const effectiveKey = idempotencyKey ?? `pay:${inv.id}:${dto.paymentReference}`;
      const existingPay = await tx.subscriptionPayment.findUnique({
        where: {
          merchantId_idempotencyKey: {
            merchantId: inv.merchant_id,
            idempotencyKey: effectiveKey,
          },
        },
      });
      if (existingPay) {
        return existingPay;
      }

      if (inv.status === InvoiceStatus.PAID || inv.status === InvoiceStatus.VOID) {
        throw new ConflictException(`Invoice is already ${inv.status}`);
      }

      const expected = new Decimal(inv.total_amount.toString());
      const paidAmt = dto.amount ? new Decimal(dto.amount) : expected;
      if (!paidAmt.eq(expected)) {
        throw new BadRequestException(
          `Payment amount (${paidAmt.toFixed(2)}) must match invoice total (${expected.toFixed(2)})`,
        );
      }

      const payment = await tx.subscriptionPayment.create({
        data: {
          invoiceId: inv.id,
          merchantId: inv.merchant_id,
          amount: paidAmt.toFixed(2),
          currency: inv.currency,
          status: PaymentAttemptStatus.SUCCEEDED,
          method: 'MANUAL_ADMIN',
          paymentReference: dto.paymentReference,
          recordedByUserId: adminUserId,
          idempotencyKey: effectiveKey,
        },
      });

      await tx.subscriptionInvoice.update({
        where: { id: inv.id },
        data: { status: InvoiceStatus.PAID, paidAt: new Date() },
      });

      const sub = await tx.merchantSubscription.findUniqueOrThrow({
        where: { id: inv.subscription_id },
      });
      const isRenewalExtension = inv.period_end > sub.currentPeriodEnd;
      const pendingPlan =
        isRenewalExtension && sub.pendingPlanId
          ? await tx.subscriptionPlan.findUnique({ where: { id: sub.pendingPlanId } })
          : null;

      if (sub.status !== SubscriptionStatus.ACTIVE || isRenewalExtension) {
        await tx.merchantSubscription.update({
          where: { id: sub.id },
          data: {
            status: SubscriptionStatus.ACTIVE,
            graceEndsAt: null,
            ...(isRenewalExtension
              ? {
                  currentPeriodStart: inv.period_start,
                  currentPeriodEnd: inv.period_end,
                }
              : {}),
            ...(pendingPlan
              ? {
                  planId: pendingPlan.id,
                  pendingPlanId: null,
                  billingCycle: pendingPlan.billingCycle,
                  planSnapshot: this.buildPlanSnapshot(pendingPlan),
                }
              : {}),
          },
        });
        await tx.subscriptionHistory.create({
          data: {
            subscriptionId: sub.id,
            merchantId: inv.merchant_id,
            fromStatus: sub.status,
            toStatus: SubscriptionStatus.ACTIVE,
            ...(pendingPlan
              ? { fromPlanId: sub.planId, toPlanId: pendingPlan.id }
              : {}),
            actorUserId: adminUserId,
            source: 'MANUAL_PAYMENT_CONFIRMED',
            reason: dto.paymentReference,
          },
        });
      }

      await this.auditService.record(
        {
          actorUserId: adminUserId,
          merchantId: inv.merchant_id,
          action: 'SUBSCRIPTION_PAYMENT_RECORDED',
          entityType: 'SubscriptionPayment',
          entityId: payment.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            invoiceId: inv.id,
            amount: paidAmt.toFixed(2),
            paymentReference: dto.paymentReference,
          },
        },
        tx,
      );

      return payment;
    });
  }

  async recordPaymentFailure(
    invoiceId: string,
    adminUserId: string,
    dto: RecordPaymentFailureDto,
    idempotencyKey: string | undefined,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const inv = await tx.subscriptionInvoice.findUnique({
        where: { id: invoiceId },
        include: { subscription: { include: { plan: true } } },
      });
      if (!inv) {
        throw new NotFoundException('Subscription invoice not found');
      }
      if (inv.status === InvoiceStatus.PAID || inv.status === InvoiceStatus.VOID) {
        throw new ConflictException(`Invoice is already ${inv.status}`);
      }

      const effectiveKey = idempotencyKey ?? `pay-fail:${inv.id}:${Date.now()}`;
      const attempt = await tx.subscriptionPayment.create({
        data: {
          invoiceId: inv.id,
          merchantId: inv.merchantId,
          amount: inv.totalAmount.toString(),
          currency: inv.currency,
          status: PaymentAttemptStatus.FAILED,
          method: 'MANUAL_ADMIN',
          failureReason: dto.reason,
          recordedByUserId: adminUserId,
          idempotencyKey: effectiveKey,
        },
      });

      const graceDays = inv.subscription.plan.gracePeriodDays;
      const graceEndsAt = new Date(Date.now() + graceDays * 86400_000);

      await tx.subscriptionInvoice.update({
        where: { id: inv.id },
        data: { status: InvoiceStatus.OVERDUE },
      });

      if (inv.subscription.status !== SubscriptionStatus.PAST_DUE) {
        await tx.merchantSubscription.update({
          where: { id: inv.subscriptionId },
          data: { status: SubscriptionStatus.PAST_DUE, graceEndsAt },
        });
        await tx.subscriptionHistory.create({
          data: {
            subscriptionId: inv.subscriptionId,
            merchantId: inv.merchantId,
            fromStatus: inv.subscription.status,
            toStatus: SubscriptionStatus.PAST_DUE,
            actorUserId: adminUserId,
            source: 'PAYMENT_FAILED',
            reason: dto.reason,
          },
        });
      }

      return attempt;
    });
  }

  async processDueRenewals() {
    const now = new Date();
    const due = await this.prisma.merchantSubscription.findMany({
      where: {
        status: { in: [SubscriptionStatus.TRIALING, SubscriptionStatus.ACTIVE] },
        cancelAtPeriodEnd: false,
        currentPeriodEnd: { lte: now },
      },
      select: { id: true, merchantId: true, currentPeriodEnd: true },
    });

    let renewedCount = 0;
    let failedCount = 0;
    for (const sub of due) {
      try {
        await this.renewSubscription(
          sub.id,
          sub.merchantId,
          null,
          `renew:${sub.id}:${sub.currentPeriodEnd.toISOString()}`,
        );
        renewedCount += 1;
      } catch (err) {
        failedCount += 1;
        this.logger.warn(
          `Failed auto-renewal for subscription ${sub.id}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    return { renewedCount, failedCount };
  }

  async processExpiredGracePeriods() {
    const now = new Date();
    const expiredGrace = await this.prisma.merchantSubscription.findMany({
      where: {
        status: SubscriptionStatus.PAST_DUE,
        graceEndsAt: { lt: now },
      },
      select: { id: true, merchantId: true },
    });

    let suspendedCount = 0;
    for (const sub of expiredGrace) {
      const transitioned = await this.prisma.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<
          Array<{ id: string; status: SubscriptionStatus; grace_ends_at: Date | null }>
        >`SELECT id, status, grace_ends_at FROM merchant_subscriptions WHERE id = ${sub.id}::uuid FOR UPDATE`;
        const locked = rows[0];
        if (
          !locked ||
          locked.status !== SubscriptionStatus.PAST_DUE ||
          !locked.grace_ends_at ||
          locked.grace_ends_at >= now
        ) {
          return false;
        }
        await tx.merchantSubscription.update({
          where: { id: sub.id },
          data: { status: SubscriptionStatus.SUSPENDED },
        });
        await tx.subscriptionHistory.create({
          data: {
            subscriptionId: sub.id,
            merchantId: sub.merchantId,
            fromStatus: SubscriptionStatus.PAST_DUE,
            toStatus: SubscriptionStatus.SUSPENDED,
            source: 'GRACE_EXPIRED',
            reason: 'Grace period elapsed without payment',
          },
        });
        return true;
      });
      if (transitioned) suspendedCount += 1;
    }

    const expiredCancel = await this.prisma.merchantSubscription.findMany({
      where: {
        cancelAtPeriodEnd: true,
        status: { in: [SubscriptionStatus.ACTIVE, SubscriptionStatus.TRIALING] },
        currentPeriodEnd: { lt: now },
      },
      select: { id: true, merchantId: true },
    });

    let expiredCount = 0;
    for (const sub of expiredCancel) {
      const transitioned = await this.prisma.$transaction(async (tx) => {
        const rows = await tx.$queryRaw<
          Array<{
            id: string;
            status: SubscriptionStatus;
            cancel_at_period_end: boolean;
            current_period_end: Date;
          }>
        >`SELECT id, status, cancel_at_period_end, current_period_end FROM merchant_subscriptions WHERE id = ${sub.id}::uuid FOR UPDATE`;
        const locked = rows[0];
        if (
          !locked ||
          !locked.cancel_at_period_end ||
          (locked.status !== SubscriptionStatus.ACTIVE &&
            locked.status !== SubscriptionStatus.TRIALING) ||
          locked.current_period_end >= now
        ) {
          return false;
        }
        await tx.merchantSubscription.update({
          where: { id: sub.id },
          data: { status: SubscriptionStatus.EXPIRED },
        });
        await tx.subscriptionHistory.create({
          data: {
            subscriptionId: sub.id,
            merchantId: sub.merchantId,
            fromStatus: locked.status,
            toStatus: SubscriptionStatus.EXPIRED,
            source: 'PERIOD_ENDED',
            reason: 'Subscription ended at period end',
          },
        });
        return true;
      });
      if (transitioned) expiredCount += 1;
    }

    return {
      suspendedCount,
      expiredCount,
    };
  }

  async runLifecycleCycle() {
    const renewals = await this.processDueRenewals();
    const expirations = await this.processExpiredGracePeriods();
    return { renewals, expirations };
  }

  async adminUpdateStatus(
    subscriptionId: string,
    adminUserId: string,
    dto: AdminSubscriptionStatusDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const sub = await tx.merchantSubscription.findUnique({ where: { id: subscriptionId } });
      if (!sub) {
        throw new NotFoundException('Subscription not found');
      }
      const updated = await tx.merchantSubscription.update({
        where: { id: sub.id },
        data: { status: dto.status },
      });
      await tx.subscriptionHistory.create({
        data: {
          subscriptionId: sub.id,
          merchantId: sub.merchantId,
          fromStatus: sub.status,
          toStatus: dto.status,
          actorUserId: adminUserId,
          source: 'ADMIN_OVERRIDE',
          reason: dto.reason ?? null,
        },
      });
      await this.auditService.record(
        {
          actorUserId: adminUserId,
          merchantId: sub.merchantId,
          action: 'ADMIN_SUBSCRIPTION_STATUS_UPDATED',
          entityType: 'MerchantSubscription',
          entityId: sub.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { from: sub.status, to: dto.status, reason: dto.reason ?? null },
        },
        tx,
      );
      return updated;
    });
  }

  async listInvoices(merchantId: string | undefined, query: SubscriptionListQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const where: Prisma.SubscriptionInvoiceWhereInput = {
      ...(merchantId ? { merchantId } : {}),
      ...(query.status ? { status: query.status as InvoiceStatus } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.subscriptionInvoice.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: { payments: true },
      }),
      this.prisma.subscriptionInvoice.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async listSubscriptions(query: SubscriptionListQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const where: Prisma.MerchantSubscriptionWhereInput = {
      ...(query.merchantId ? { merchantId: query.merchantId } : {}),
      ...(query.status ? { status: query.status as SubscriptionStatus } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.merchantSubscription.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          plan: true,
          merchant: { select: { id: true, name: true } },
        },
      }),
      this.prisma.merchantSubscription.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }
}
