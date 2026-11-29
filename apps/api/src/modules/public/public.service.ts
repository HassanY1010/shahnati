import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { PublicEstimateRatesDto } from './public.dto';

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

function extractCity(addressJson: unknown): string | null {
  if (!addressJson || typeof addressJson !== 'object') return null;
  const record = addressJson as Record<string, unknown>;
  const city = record['city'];
  return typeof city === 'string' && city.trim() ? city.trim() : null;
}

function matchesCity(citiesJson: unknown, city: string): boolean {
  const needle = city.trim().toLowerCase();
  if (!needle || !Array.isArray(citiesJson)) return false;
  return citiesJson.some((entry) => {
    if (typeof entry === 'string') {
      return entry.trim().toLowerCase() === needle;
    }
    if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>;
      return (
        (typeof rec['ar'] === 'string' && rec['ar'].trim().toLowerCase() === needle) ||
        (typeof rec['en'] === 'string' && rec['en'].trim().toLowerCase() === needle) ||
        (typeof rec['name'] === 'string' && rec['name'].trim().toLowerCase() === needle)
      );
    }
    return false;
  });
}

@Injectable()
export class PublicService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicCatalog() {
    const [carriers, zones, plans] = await Promise.all([
      this.prisma.carrier.findMany({
        where: { status: 'ACTIVE' },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          code: true,
          nameAr: true,
          nameEn: true,
          descriptionAr: true,
          descriptionEn: true,
          isDemo: true,
          capability: {
            select: {
              supportsCreateShipment: true,
              supportsLabels: true,
              supportsTracking: true,
              supportsCod: true,
              supportsReturns: true,
            },
          },
          shippingServices: {
            where: { isActive: true },
            select: {
              id: true,
              code: true,
              nameAr: true,
              nameEn: true,
              deliveryType: true,
              estimatedDaysMin: true,
              estimatedDaysMax: true,
            },
          },
        },
      }),
      this.prisma.shippingZone.findMany({
        where: { isActive: true },
        orderBy: { code: 'asc' },
        select: {
          id: true,
          code: true,
          nameAr: true,
          nameEn: true,
          cities: true,
          isRemote: true,
        },
      }),
      this.prisma.subscriptionPlan.findMany({
        where: { isActive: true },
        orderBy: { price: 'asc' },
        select: {
          id: true,
          code: true,
          nameAr: true,
          nameEn: true,
          descriptionAr: true,
          descriptionEn: true,
          price: true,
          billingCycle: true,
          currency: true,
          maxMonthlyShipments: true,
          features: true,
        },
      }),
    ]);

    return {
      carriers,
      zones,
      plans: plans.map((plan) => ({
        id: plan.id,
        code: plan.code,
        nameAr: plan.nameAr,
        nameEn: plan.nameEn,
        descriptionAr: plan.descriptionAr,
        descriptionEn: plan.descriptionEn,
        monthlyPrice: Number(plan.price),
        billingCycle: plan.billingCycle,
        currency: plan.currency,
        includedShipmentsLimit: plan.maxMonthlyShipments,
        features: plan.features,
      })),
    };
  }

  async estimatePublicRates(dto: PublicEstimateRatesDto) {
    const [services, zones] = await Promise.all([
      this.prisma.shippingService.findMany({
        where: {
          isActive: true,
          carrier: { status: 'ACTIVE' },
        },
        include: {
          carrier: {
            select: {
              id: true,
              code: true,
              nameAr: true,
              nameEn: true,
              capability: {
                select: { supportsCod: true },
              },
            },
          },
          shippingRates: {
            where: {
              merchantId: null,
              isActive: true,
            },
            include: {
              rules: {
                where: { isActive: true },
              },
            },
          },
        },
      }),
      this.prisma.shippingZone.findMany({
        where: { isActive: true },
      }),
    ]);

    const originZone = zones.find((z) => matchesCity(z.cities, dto.originCity));
    const destinationZone = zones.find((z) => matchesCity(z.cities, dto.destinationCity));
    const isRemoteDestination = Boolean(destinationZone?.isRemote);
    const sameCity =
      dto.originCity.trim().toLowerCase() === dto.destinationCity.trim().toLowerCase();

    const codAmount = dto.codAmount ?? 0;
    const hasDimensions =
      typeof dto.lengthCm === 'number' &&
      typeof dto.widthCm === 'number' &&
      typeof dto.heightCm === 'number';

    const estimates = services
      .filter((svc) => !(codAmount > 0 && svc.carrier.capability && !svc.carrier.capability.supportsCod))
      .map((svc) => {
        const volumetricWeight = hasDimensions
          ? ((dto.lengthCm ?? 0) * (dto.widthCm ?? 0) * (dto.heightCm ?? 0)) /
            Math.max(1, svc.volumetricDivisor)
          : 0;
        const minWeight = Number(svc.minChargeableWeightKg);
        const chargeableWeightKg = round3(Math.max(dto.weightKg, volumetricWeight, minWeight));

        const defaultRate = svc.shippingRates[0];
        const matchingRule = defaultRate?.rules.find((rule) => {
          const minW = Number(rule.minWeightKg);
          const maxW = Number(rule.maxWeightKg);
          const weightOk = chargeableWeightKg >= minW && chargeableWeightKg <= maxW;
          const originOk = !rule.originZoneId || rule.originZoneId === originZone?.id;
          const destOk = !rule.destinationZoneId || rule.destinationZoneId === destinationZone?.id;
          return weightOk && originOk && destOk;
        });

        let baseAmount: number;
        let weightSurcharge: number;
        let remoteAreaFee: number;
        let codFee: number;
        let fuelSurcharge: number;

        if (matchingRule) {
          const baseW = Number(matchingRule.baseWeightKg);
          baseAmount = Number(matchingRule.basePrice);
          const extraKg = Math.max(0, Math.ceil(chargeableWeightKg - baseW));
          weightSurcharge = round2(extraKg * Number(matchingRule.extraKgPrice));
          remoteAreaFee = isRemoteDestination ? Number(matchingRule.remoteAreaFee) : 0;
          codFee =
            codAmount > 0
              ? round2(
                  Number(matchingRule.codFeeFlat) +
                    (codAmount * Number(matchingRule.codFeePercent)) / 100,
                )
              : 0;
          const sub = baseAmount + weightSurcharge + remoteAreaFee;
          fuelSurcharge = round2((sub * Number(matchingRule.fuelSurchargePercent)) / 100);
        } else {
          const deliveryBaseMap: Record<string, { base: number; perKg: number }> = {
            EXPRESS: { base: sameCity ? 22 : 28, perKg: 4 },
            STANDARD: { base: sameCity ? 16 : 22, perKg: 3 },
            ECONOMY: { base: sameCity ? 13 : 18, perKg: 2.5 },
            SAME_DAY: { base: sameCity ? 28 : 38, perKg: 5 },
          };
          const tier = deliveryBaseMap[svc.deliveryType] ?? {
            base: sameCity ? 16 : 22,
            perKg: 3,
          };
          baseAmount = tier.base;
          const extraKg = Math.max(0, Math.ceil(chargeableWeightKg - 5));
          weightSurcharge = round2(extraKg * tier.perKg);
          remoteAreaFee = isRemoteDestination ? 15 : 0;
          codFee = codAmount > 0 ? round2(10 + codAmount * 0.015) : 0;
          fuelSurcharge = 0;
        }

        const subtotal = round2(baseAmount + weightSurcharge + remoteAreaFee + codFee + fuelSurcharge);
        const vatAmount = round2(subtotal * 0.15);
        const totalAmount = round2(subtotal + vatAmount);

        return {
          carrierCode: svc.carrier.code,
          carrierNameAr: svc.carrier.nameAr,
          carrierNameEn: svc.carrier.nameEn,
          serviceCode: svc.code,
          serviceNameAr: svc.nameAr,
          serviceNameEn: svc.nameEn,
          deliveryType: svc.deliveryType,
          estimatedDaysMin: svc.estimatedDaysMin ?? 1,
          estimatedDaysMax: svc.estimatedDaysMax ?? 3,
          chargeableWeightKg,
          baseAmount: round2(baseAmount),
          weightSurcharge,
          remoteAreaFee: round2(remoteAreaFee),
          codFee,
          fuelSurcharge,
          vatAmount,
          totalAmount,
          currency: 'SAR',
        };
      })
      .sort((a, b) => a.totalAmount - b.totalAmount);

    return {
      originCity: dto.originCity.trim(),
      destinationCity: dto.destinationCity.trim(),
      isRemoteDestination,
      quotes: estimates,
    };
  }

  async trackPublicShipment(trackingNumber: string) {
    const query = trackingNumber.trim();
    if (!query) {
      throw new NotFoundException('Tracking number is required');
    }

    const shipment = await this.prisma.shipment.findFirst({
      where: {
        OR: [
          { trackingNumber: query },
          { internalShipmentNumber: query },
          { carrierReference: query },
        ],
      },
      select: {
        internalShipmentNumber: true,
        trackingNumber: true,
        shipmentStatus: true,
        pickupAddress: true,
        deliveryAddress: true,
        bookedAt: true,
        deliveredAt: true,
        updatedAt: true,
        carrier: {
          select: {
            code: true,
            nameAr: true,
            nameEn: true,
          },
        },
        trackingEvents: {
          orderBy: { eventTimestamp: 'asc' },
          select: {
            id: true,
            eventType: true,
            originalStatus: true,
            descriptionAr: true,
            descriptionEn: true,
            location: true,
            eventTimestamp: true,
          },
        },
      },
    });

    if (!shipment) {
      throw new NotFoundException('Shipment not found for the provided tracking number');
    }

    return {
      trackingNumber: shipment.trackingNumber ?? shipment.internalShipmentNumber,
      internalShipmentNumber: shipment.internalShipmentNumber,
      status: shipment.shipmentStatus,
      carrier: shipment.carrier,
      originCity: extractCity(shipment.pickupAddress),
      destinationCity: extractCity(shipment.deliveryAddress),
      bookedAt: shipment.bookedAt,
      deliveredAt: shipment.deliveredAt,
      updatedAt: shipment.updatedAt,
      events: shipment.trackingEvents,
    };
  }
}
