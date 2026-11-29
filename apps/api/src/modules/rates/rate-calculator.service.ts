import { Injectable } from '@nestjs/common';
import { MarkupType } from '@prisma/client';
import Decimal from 'decimal.js';
import type {
  NormalizedRateQuoteResult,
  RateBreakdownLine,
} from '../carriers/adapters/carrier-adapter.interface';

export interface PricingConfigInput {
  markupType: MarkupType;
  markupValue: string;
  vatPercent: string;
  applyVat: boolean;
}

export interface ComputedQuoteTotals {
  basePrice: string;
  additionalCharges: string;
  markupAmount: string;
  subtotalBeforeVat: string;
  vatAmount: string;
  totalPrice: string;
  items: RateBreakdownLine[];
  formulaSummary: {
    volumetricDivisorUsed: number;
    markupType: MarkupType;
    markupValue: string;
    vatPercent: string;
    applyVat: boolean;
    roundingMode: 'ROUND_HALF_UP';
  };
}

@Injectable()
export class RateCalculatorService {
  computeVolumetricWeight(
    lengthCm: string | undefined,
    widthCm: string | undefined,
    heightCm: string | undefined,
    divisor: number,
  ): string {
    if (!lengthCm || !widthCm || !heightCm) return '0.000';
    return new Decimal(lengthCm)
      .mul(widthCm)
      .mul(heightCm)
      .div(divisor)
      .toDecimalPlaces(3, Decimal.ROUND_HALF_UP)
      .toFixed(3);
  }

  computeChargeableWeight(
    actualWeightKg: string,
    volumetricWeightKg: string,
    minChargeableWeightKg: string,
  ): string {
    return Decimal.max(actualWeightKg, volumetricWeightKg, minChargeableWeightKg)
      .toDecimalPlaces(3, Decimal.ROUND_HALF_UP)
      .toFixed(3);
  }

  applyPricingAndVat(
    quote: NormalizedRateQuoteResult,
    config: PricingConfigInput,
    volumetricDivisorUsed: number,
  ): ComputedQuoteTotals {
    const basePrice = new Decimal(quote.basePrice).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const additionalCharges = new Decimal(quote.additionalCharges).toDecimalPlaces(
      2,
      Decimal.ROUND_HALF_UP,
    );
    const carrierSubtotal = basePrice.plus(additionalCharges);

    let markupAmount = new Decimal(0);
    const markupVal = new Decimal(config.markupValue);
    if (markupVal.gt(0)) {
      markupAmount =
        config.markupType === MarkupType.PERCENT
          ? carrierSubtotal.mul(markupVal).div(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
          : markupVal.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    }

    const items: RateBreakdownLine[] = [...quote.breakdown];
    if (markupAmount.gt(0)) {
      items.push({
        code: 'PLATFORM_MARKUP',
        labelAr: 'رسوم المنصة',
        labelEn: 'Platform Markup',
        amount: markupAmount.toFixed(2),
        taxable: true,
      });
    }

    const subtotalBeforeVat = carrierSubtotal.plus(markupAmount).toDecimalPlaces(
      2,
      Decimal.ROUND_HALF_UP,
    );

    const taxableTotal = items
      .filter((i) => i.taxable)
      .reduce((acc, item) => acc.plus(item.amount), new Decimal(0));

    let vatAmount = new Decimal(0);
    if (config.applyVat && new Decimal(config.vatPercent).gt(0)) {
      vatAmount = taxableTotal
        .mul(config.vatPercent)
        .div(100)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      items.push({
        code: 'VAT',
        labelAr: `ضريبة القيمة المضافة (${config.vatPercent}%)`,
        labelEn: `VAT (${config.vatPercent}%)`,
        amount: vatAmount.toFixed(2),
        taxable: false,
      });
    }

    const totalPrice = subtotalBeforeVat.plus(vatAmount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    return {
      basePrice: basePrice.toFixed(2),
      additionalCharges: additionalCharges.toFixed(2),
      markupAmount: markupAmount.toFixed(2),
      subtotalBeforeVat: subtotalBeforeVat.toFixed(2),
      vatAmount: vatAmount.toFixed(2),
      totalPrice: totalPrice.toFixed(2),
      items,
      formulaSummary: {
        volumetricDivisorUsed,
        markupType: config.markupType,
        markupValue: markupVal.toFixed(2),
        vatPercent: new Decimal(config.vatPercent).toFixed(2),
        applyVat: config.applyVat,
        roundingMode: 'ROUND_HALF_UP',
      },
    };
  }
}
