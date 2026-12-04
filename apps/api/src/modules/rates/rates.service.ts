import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CarrierStatus,
  MarkupType,
  QuoteStatus,
  RateSource,
  type Prisma,
} from '@prisma/client';
import Decimal from 'decimal.js';
import { requireTenantContext } from '../../common/context/tenant-context';
import { EncryptionService } from '../../common/crypto/encryption.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { CarrierAdapterException } from '../carriers/adapters/carrier-adapter.interface';
import { CarrierAdapterRegistry } from '../carriers/adapters/carrier-adapter.registry';
import { executeWithCarrierPolicy } from '../carriers/adapters/carrier-execution.policy';
import type {
  CalculateRatesDto,
  CreateRateCardDto,
  CreateShippingZoneDto,
  PaginationQueryDto,
  UpdatePricingConfigDto,
} from './dto/rates.dto';
import { RateCalculatorService, type PricingConfigInput } from './rate-calculator.service';

const QUOTE_TTL_MINUTES = 15;

@Injectable()
export class RatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly registry: CarrierAdapterRegistry,
    private readonly encryption: EncryptionService,
    private readonly calculator: RateCalculatorService,
  ) {}

  private hashRequest(dto: CalculateRatesDto): string {
    return createHash('sha256').update(JSON.stringify(dto)).digest('hex');
  }

  private async resolveZone(city: string) {
    const zones = await this.prisma.shippingZone.findMany({ where: { isActive: true } });
    const normalized = city.trim().toLowerCase();
    for (const z of zones) {
      const cities = Array.isArray(z.cities) ? (z.cities as string[]) : [];
      if (cities.some((c) => c.toLowerCase() === normalized)) {
        return z;
      }
    }
    return null;
  }

  private async getEffectivePricingConfig(merchantId: string): Promise<PricingConfigInput> {
    const cfg = await this.prisma.shippingPricingConfig.findUnique({ where: { merchantId } });
    if (!cfg) {
      return {
        markupType: MarkupType.FLAT,
        markupValue: '0.00',
        vatPercent: '15.00',
        applyVat: true,
      };
    }
    return {
      markupType: cfg.markupType,
      markupValue: cfg.markupValue.toString(),
      vatPercent: cfg.vatPercent.toString(),
      applyVat: cfg.applyVat,
    };
  }

  async calculateAndCompareQuotes(
    dto: CalculateRatesDto,
    idempotencyKey: string | undefined,
  ) {
    const tenant = requireTenantContext();
    const actualWeight = new Decimal(dto.actualWeightKg);
    if (!actualWeight.isFinite() || actualWeight.lte(0)) {
      throw new BadRequestException('actualWeightKg must be greater than 0');
    }

    if (dto.orderId) {
      const order = await this.prisma.order.findFirst({
        where: { id: dto.orderId, merchantId: tenant.merchantId },
        select: { id: true },
      });
      if (!order) {
        throw new NotFoundException('Order not found for current merchant');
      }
    }

    const requestHash = this.hashRequest(dto);

    // Idempotent quote return if valid non-expired quotes already exist for this key
    if (idempotencyKey) {
      const existingQuotes = await this.prisma.shippingQuote.findMany({
        where: {
          merchantId: tenant.merchantId,
          idempotencyKey,
          status: QuoteStatus.VALID,
          expiresAt: { gt: new Date() },
        },
        include: {
          carrier: true,
          service: true,
          items: true,
        },
      });
      if (existingQuotes.length > 0) {
        return this.formatComparisonResponse(existingQuotes, []);
      }
    }

    const [originZone, destZone, pricingConfig, carriers] = await Promise.all([
      this.resolveZone(dto.originCity),
      this.resolveZone(dto.destinationCity),
      this.getEffectivePricingConfig(tenant.merchantId),
      this.prisma.carrier.findMany({
        where: { status: CarrierStatus.ACTIVE },
        include: {
          capability: true,
          shippingServices: { where: { isActive: true } },
          accounts: {
            where: { merchantId: tenant.merchantId, status: 'ACTIVE', deletedAt: null },
            take: 1,
          },
        },
      }),
    ]);

    if (!originZone || !destZone) {
      throw new BadRequestException(
        `Unsupported origin or destination city (${dto.originCity} -> ${dto.destinationCity})`,
      );
    }

    const expiresAt = new Date(Date.now() + QUOTE_TTL_MINUTES * 60_000);
    const createdQuotes: Prisma.ShippingQuoteGetPayload<{
      include: { carrier: true; service: true; items: true };
    }>[] = [];
    const failedCarriers: Array<{ carrierId: string; carrierCode: string; reason: string }> = [];

    const carrierResults = await Promise.allSettled(
      carriers.map(async (carrier) => {
        const localQuotes: Prisma.ShippingQuoteGetPayload<{
          include: { carrier: true; service: true; items: true };
        }>[] = [];
        const localFailures: typeof failedCarriers = [];

        const services = dto.serviceCode
          ? carrier.shippingServices.filter((s) => s.code === dto.serviceCode)
          : carrier.shippingServices;

        if (services.length === 0) {
          return { localQuotes, localFailures };
        }

        const adapter = this.registry.resolve(carrier.adapterKey);
        if (!adapter.getRates) {
          localFailures.push({
            carrierId: carrier.id,
            carrierCode: carrier.code,
            reason: 'Carrier adapter does not implement getRates()',
          });
          return { localQuotes, localFailures };
        }

        const account = carrier.accounts[0];
        const credentials = account?.encryptedCredentials
          ? this.encryption.decryptJson(account.encryptedCredentials)
          : {};

        for (const svc of services) {
          try {
            const { result: rawQuote } = await executeWithCarrierPolicy(
              adapter,
              () =>
                adapter.getRates!(
                  {
                    originCountry: dto.originCountry ?? 'SA',
                    originCity: dto.originCity,
                    originZoneCode: originZone.code,
                    destinationCountry: dto.destinationCountry ?? 'SA',
                    destinationCity: dto.destinationCity,
                    destinationZoneCode: destZone.code,
                    isRemoteDestination: destZone.isRemote,
                    actualWeightKg: actualWeight.toFixed(3),
                    lengthCm: dto.lengthCm,
                    widthCm: dto.widthCm,
                    heightCm: dto.heightCm,
                    volumetricDivisor: svc.volumetricDivisor,
                    minChargeableWeightKg: svc.minChargeableWeightKg.toString(),
                    paymentMethod: dto.paymentMethod,
                    codAmount: dto.codAmount ?? '0',
                    declaredValue: dto.declaredValue,
                    serviceCode: svc.code,
                    estimatedDaysMin: svc.estimatedDaysMin,
                    estimatedDaysMax: svc.estimatedDaysMax,
                  },
                  credentials,
                ),
              { timeoutMs: 4000, maxRetries: 1, idempotent: true },
            );

            const computed = this.calculator.applyPricingAndVat(
              rawQuote,
              pricingConfig,
              svc.volumetricDivisor,
            );

            const savedQuote = await this.prisma.shippingQuote.create({
              data: {
                merchantId: tenant.merchantId,
                orderId: dto.orderId ?? null,
                carrierId: carrier.id,
                serviceId: svc.id,
                requestHash,
                idempotencyKey: idempotencyKey ?? null,
                originCity: dto.originCity,
                destinationCity: dto.destinationCity,
                actualWeightKg: rawQuote.actualWeightKg,
                volumetricWeightKg: rawQuote.volumetricWeightKg,
                chargeableWeightKg: rawQuote.chargeableWeightKg,
                paymentMethod: dto.paymentMethod,
                codAmount: new Decimal(dto.codAmount ?? '0').toFixed(2),
                basePrice: computed.basePrice,
                additionalCharges: computed.additionalCharges,
                markupAmount: computed.markupAmount,
                subtotalBeforeVat: computed.subtotalBeforeVat,
                vatAmount: computed.vatAmount,
                totalPrice: computed.totalPrice,
                currency: rawQuote.currency,
                estimatedDaysMin: rawQuote.estimatedDaysMin,
                estimatedDaysMax: rawQuote.estimatedDaysMax,
                source: rawQuote.source as RateSource,
                isDemo: carrier.isDemo,
                status: QuoteStatus.VALID,
                calculationBreakdown: computed.formulaSummary as unknown as Prisma.InputJsonValue,
                expiresAt,
                items: {
                  create: computed.items,
                },
              },
              include: {
                carrier: true,
                service: true,
                items: true,
              },
            });

            localQuotes.push(savedQuote);
          } catch (err) {
            const reason =
              err instanceof CarrierAdapterException
                ? err.normalized.message
                : err instanceof Error
                  ? err.message
                  : 'Rate calculation failed';
            localFailures.push({
              carrierId: carrier.id,
              carrierCode: carrier.code,
              reason,
            });
          }
        }

        return { localQuotes, localFailures };
      }),
    );

    for (const res of carrierResults) {
      if (res.status === 'fulfilled') {
        createdQuotes.push(...res.value.localQuotes);
        failedCarriers.push(...res.value.localFailures);
      }
    }

    return this.formatComparisonResponse(createdQuotes, failedCarriers);
  }

  private formatComparisonResponse(
    quotes: Array<{
      id: string;
      merchantId: string;
      orderId: string | null;
      carrierId: string;
      serviceId: string | null;
      originCity: string;
      destinationCity: string;
      actualWeightKg: Prisma.Decimal;
      volumetricWeightKg: Prisma.Decimal;
      chargeableWeightKg: Prisma.Decimal;
      paymentMethod: string;
      codAmount: Prisma.Decimal;
      basePrice: Prisma.Decimal;
      additionalCharges: Prisma.Decimal;
      markupAmount: Prisma.Decimal;
      subtotalBeforeVat: Prisma.Decimal;
      vatAmount: Prisma.Decimal;
      totalPrice: Prisma.Decimal;
      currency: string;
      estimatedDaysMin: number | null;
      estimatedDaysMax: number | null;
      source: RateSource;
      isDemo: boolean;
      status: QuoteStatus;
      failureReason: string | null;
      expiresAt: Date;
      carrier: { code: string; nameAr: string; nameEn: string };
      service: { code: string; nameAr: string; nameEn: string } | null;
      items: Array<{
        code: string;
        labelAr: string;
        labelEn: string;
        amount: Prisma.Decimal;
        taxable: boolean;
      }>;
    }>,
    failedCarriers: Array<{ carrierId: string; carrierCode: string; reason: string }>,
  ) {
    const sortedByPrice = [...quotes].sort((a, b) =>
      new Decimal(a.totalPrice.toString()).comparedTo(b.totalPrice.toString()),
    );
    const cheapestQuoteId = sortedByPrice[0]?.id ?? null;

    const withDelivery = quotes.filter((q) => q.estimatedDaysMin !== null);
    const sortedBySpeed = [...withDelivery].sort((a, b) => {
      const diff = (a.estimatedDaysMin ?? 999) - (b.estimatedDaysMin ?? 999);
      return diff !== 0
        ? diff
        : new Decimal(a.totalPrice.toString()).comparedTo(b.totalPrice.toString());
    });
    const fastestQuoteId = sortedBySpeed[0]?.id ?? null;

    // Best balanced: normalize price + speed score
    let bestBalancedQuoteId = cheapestQuoteId;
    if (quotes.length > 0 && withDelivery.length > 0) {
      const minPrice = new Decimal(sortedByPrice[0]!.totalPrice.toString());
      const minDays = sortedBySpeed[0]!.estimatedDaysMin ?? 1;
      let bestScore = new Decimal(999999);
      for (const q of withDelivery) {
        const priceRatio = new Decimal(q.totalPrice.toString()).div(minPrice);
        const speedRatio = new Decimal(q.estimatedDaysMin ?? minDays).div(minDays);
        const score = priceRatio.mul('0.6').plus(speedRatio.mul('0.4'));
        if (score.lt(bestScore)) {
          bestScore = score;
          bestBalancedQuoteId = q.id;
        }
      }
    }

    return {
      quotes: sortedByPrice.map((q) => ({
        id: q.id,
        merchantId: q.merchantId,
        orderId: q.orderId,
        carrierId: q.carrierId,
        carrierCode: q.carrier.code,
        carrierNameAr: q.carrier.nameAr,
        carrierNameEn: q.carrier.nameEn,
        serviceId: q.serviceId,
        serviceCode: q.service?.code ?? null,
        serviceNameAr: q.service?.nameAr ?? null,
        serviceNameEn: q.service?.nameEn ?? null,
        originCity: q.originCity,
        destinationCity: q.destinationCity,
        actualWeightKg: q.actualWeightKg.toString(),
        volumetricWeightKg: q.volumetricWeightKg.toString(),
        chargeableWeightKg: q.chargeableWeightKg.toString(),
        paymentMethod: q.paymentMethod,
        codAmount: q.codAmount.toString(),
        basePrice: q.basePrice.toString(),
        additionalCharges: q.additionalCharges.toString(),
        markupAmount: q.markupAmount.toString(),
        subtotalBeforeVat: q.subtotalBeforeVat.toString(),
        vatAmount: q.vatAmount.toString(),
        totalPrice: q.totalPrice.toString(),
        currency: q.currency,
        estimatedDaysMin: q.estimatedDaysMin,
        estimatedDaysMax: q.estimatedDaysMax,
        source: q.source,
        isDemo: q.isDemo,
        status: q.status,
        failureReason: q.failureReason,
        expiresAt: q.expiresAt,
        items: q.items.map((i) => ({
          code: i.code,
          labelAr: i.labelAr,
          labelEn: i.labelEn,
          amount: i.amount.toString(),
          taxable: i.taxable,
        })),
      })),
      cheapestQuoteId,
      fastestQuoteId,
      bestBalancedQuoteId,
      failedCarriers,
    };
  }

  async getQuoteById(quoteId: string) {
    const tenant = requireTenantContext();
    const quote = await this.prisma.shippingQuote.findFirst({
      where: { id: quoteId, merchantId: tenant.merchantId },
      include: { carrier: true, service: true, items: true },
    });
    if (!quote) {
      throw new NotFoundException('Shipping quote not found');
    }

    if (quote.status === QuoteStatus.VALID && quote.expiresAt <= new Date()) {
      const expired = await this.prisma.shippingQuote.update({
        where: { id: quote.id },
        data: { status: QuoteStatus.EXPIRED },
        include: { carrier: true, service: true, items: true },
      });
      return this.formatComparisonResponse([expired], []).quotes[0];
    }

    return this.formatComparisonResponse([quote], []).quotes[0];
  }

  async getQuotesForOrder(orderId: string) {
    const tenant = requireTenantContext();
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, merchantId: tenant.merchantId },
      select: { id: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const now = new Date();
    await this.prisma.shippingQuote.updateMany({
      where: {
        merchantId: tenant.merchantId,
        orderId: order.id,
        status: QuoteStatus.VALID,
        expiresAt: { lte: now },
      },
      data: { status: QuoteStatus.EXPIRED },
    });

    const quotes = await this.prisma.shippingQuote.findMany({
      where: { merchantId: tenant.merchantId, orderId: order.id },
      include: { carrier: true, service: true, items: true },
      orderBy: { createdAt: 'desc' },
    });
    return this.formatComparisonResponse(quotes, []);
  }

  async listZones() {
    return this.prisma.shippingZone.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
    });
  }

  async createZone(dto: CreateShippingZoneDto, actorUserId: string) {
    const existing = await this.prisma.shippingZone.findUnique({
      where: { code: dto.code.trim().toUpperCase() },
    });
    if (existing) {
      throw new ConflictException(`Shipping zone ${dto.code} already exists`);
    }

    return this.prisma.$transaction(async (tx) => {
      const zone = await tx.shippingZone.create({
        data: {
          code: dto.code.trim().toUpperCase(),
          nameAr: dto.nameAr.trim(),
          nameEn: dto.nameEn.trim(),
          cities: dto.cities,
          isRemote: dto.isRemote ?? false,
        },
      });
      await this.auditService.record(
        {
          actorUserId,
          merchantId: null,
          action: 'SHIPPING_ZONE_CREATED',
          entityType: 'ShippingZone',
          entityId: zone.id,
          metadata: { code: zone.code },
        },
        tx,
      );
      return zone;
    });
  }

  async listRateCards(query: PaginationQueryDto) {
    const tenant = requireTenantContext();
    const skip = (query.page - 1) * query.limit;
    const where: Prisma.ShippingRateWhereInput = {
      merchantId: tenant.merchantId,
    };

    const [items, total] = await Promise.all([
      this.prisma.shippingRate.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: { carrier: true, service: true, rules: true },
      }),
      this.prisma.shippingRate.count({ where }),
    ]);

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async createRateCard(dto: CreateRateCardDto) {
    const tenant = requireTenantContext();
    const service = await this.prisma.shippingService.findFirst({
      where: { id: dto.serviceId, carrierId: dto.carrierId },
    });
    if (!service) {
      throw new NotFoundException('Shipping service not found for specified carrier');
    }

    return this.prisma.$transaction(async (tx) => {
      const card = await tx.shippingRate.create({
        data: {
          merchantId: tenant.merchantId,
          carrierId: dto.carrierId,
          serviceId: dto.serviceId,
          name: dto.name.trim(),
          source: dto.source ?? RateSource.RATE_CARD,
          validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
          validTo: dto.validTo ? new Date(dto.validTo) : null,
          rules: {
            create: dto.rules.map((r) => ({
              originZoneId: r.originZoneId ?? null,
              destinationZoneId: r.destinationZoneId ?? null,
              minWeightKg: r.minWeightKg,
              maxWeightKg: r.maxWeightKg,
              baseWeightKg: r.baseWeightKg,
              basePrice: r.basePrice,
              extraKgPrice: r.extraKgPrice ?? '0',
              remoteAreaFee: r.remoteAreaFee ?? '0',
              codFeeFlat: r.codFeeFlat ?? '0',
              codFeePercent: r.codFeePercent ?? '0',
              fuelSurchargePercent: r.fuelSurchargePercent ?? '0',
            })),
          },
        },
        include: { rules: true },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'SHIPPING_RATE_CARD_CREATED',
          entityType: 'ShippingRate',
          entityId: card.id,
          metadata: { name: card.name },
        },
        tx,
      );

      return card;
    });
  }

  async toggleRateCardStatus(rateId: string, isActive: boolean) {
    const tenant = requireTenantContext();
    const card = await this.prisma.shippingRate.findFirst({
      where: { id: rateId, merchantId: tenant.merchantId },
    });
    if (!card) {
      throw new NotFoundException('Rate card not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.shippingRate.update({
        where: { id: card.id },
        data: { isActive },
      });
      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'SHIPPING_RATE_CARD_STATUS_UPDATED',
          entityType: 'ShippingRate',
          entityId: card.id,
          metadata: { isActive },
        },
        tx,
      );
      return updated;
    });
  }

  async getPricingConfig() {
    const tenant = requireTenantContext();
    return this.getEffectivePricingConfig(tenant.merchantId);
  }

  async updatePricingConfig(dto: UpdatePricingConfigDto) {
    const tenant = requireTenantContext();
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.shippingPricingConfig.upsert({
        where: { merchantId: tenant.merchantId },
        update: {
          markupType: dto.markupType,
          markupValue: dto.markupValue,
          vatPercent: dto.vatPercent,
          applyVat: dto.applyVat,
        },
        create: {
          merchantId: tenant.merchantId,
          markupType: dto.markupType,
          markupValue: dto.markupValue,
          vatPercent: dto.vatPercent,
          applyVat: dto.applyVat,
        },
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'PRICING_CONFIG_UPDATED',
          entityType: 'ShippingPricingConfig',
          entityId: updated.id,
          metadata: { markupType: dto.markupType, vatPercent: dto.vatPercent },
        },
        tx,
      );

      return updated;
    });
  }
}
