'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calculator, Clock, Package, Sparkles, Truck } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { useLocale } from '@/components/layout/LocaleProvider';
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, FormField, Input } from '@/components/ui';

interface RateQuote {
  carrierCode: string;
  carrierNameAr: string;
  carrierNameEn: string;
  serviceCode: string;
  serviceNameAr: string;
  serviceNameEn: string;
  deliveryType: string;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  chargeableWeightKg: number;
  baseAmount: number;
  weightSurcharge: number;
  remoteAreaFee: number;
  codFee: number;
  fuelSurcharge: number;
  vatAmount: number;
  totalAmount: number;
  currency: string;
}

const SAUDI_CITIES_AR = ['الرياض', 'جدة', 'الدمام', 'مكة المكرمة', 'المدينة المنورة', 'الخبر', 'أبها', 'تبوك', 'بريدة'];
const SAUDI_CITIES_EN = ['Riyadh', 'Jeddah', 'Dammam', 'Makkah', 'Madinah', 'Khobar', 'Abha', 'Tabuk', 'Buraidah'];

export default function CalculatorPage() {
  const { locale } = useLocale();
  const isAr = locale === 'ar';

  const [originCity, setOriginCity] = useState(isAr ? 'الرياض' : 'Riyadh');
  const [destinationCity, setDestinationCity] = useState(isAr ? 'جدة' : 'Jeddah');
  const [weightKg, setWeightKg] = useState('2');
  const [lengthCm, setLengthCm] = useState('');
  const [widthCm, setWidthCm] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [codAmount, setCodAmount] = useState('0');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotes, setQuotes] = useState<RateQuote[] | null>(null);
  const [isRemoteDestination, setIsRemoteDestination] = useState(false);

  const citySuggestions = isAr ? SAUDI_CITIES_AR : SAUDI_CITIES_EN;

  const calculateRates = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        originCity: originCity.trim(),
        destinationCity: destinationCity.trim(),
        weightKg: Number(weightKg) || 1,
        codAmount: Number(codAmount) || 0,
      };
      if (lengthCm && widthCm && heightCm) {
        payload.lengthCm = Number(lengthCm);
        payload.widthCm = Number(widthCm);
        payload.heightCm = Number(heightCm);
      }

      const res = await fetch('/api/public/rates/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        quotes?: RateQuote[];
        isRemoteDestination?: boolean;
        message?: string | string[];
      };

      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
        setError(msg ?? (isAr ? 'تعذر احتساب الأسعار' : 'Failed to calculate rates'));
        return;
      }

      setQuotes(data.quotes ?? []);
      setIsRemoteDestination(Boolean(data.isRemoteDestination));
    } catch {
      setError(isAr ? 'تعذر الاتصال بخدمة حاسبة الأسعار' : 'Unable to reach rate calculator service');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void calculateRates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--shn-bg-canvas)] text-[var(--shn-ink-primary)]">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--shn-primary)]">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'حاسبة أسعار الشحن الفورية' : 'Instant Shipping Rate Calculator'}</span>
          </span>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            {isAr ? 'احسب وقارن تكلفة الشحن بالريال السعودي' : 'Calculate & Compare Shipping Rates in SAR'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--shn-ink-secondary)] sm:text-base">
            {isAr
              ? 'أدخل مدينة الاستلام والتسليم والوزن الفعلي أو الحجمي لعرض التقديرات المباشرة من شركات الشحن المتصلة بالمنصة شاملة ضريبة القيمة المضافة.'
              : 'Enter origin, destination, weight, and optional dimensions or COD amount to compare live carrier estimates including 15% VAT.'}
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>{isAr ? 'تفاصيل الشحنة' : 'Shipment Details'}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={calculateRates} className="space-y-4">
                {error ? <Alert variant="danger">{error}</Alert> : null}

                <FormField label={isAr ? 'مدينة الاستلام (المنشأ)' : 'Origin City'} htmlFor="calc-origin" required>
                  <Input
                    id="calc-origin"
                    list="saudi-cities"
                    value={originCity}
                    onChange={(e) => setOriginCity(e.target.value)}
                    required
                  />
                </FormField>

                <FormField label={isAr ? 'مدينة التسليم (الوجهة)' : 'Destination City'} htmlFor="calc-dest" required>
                  <Input
                    id="calc-dest"
                    list="saudi-cities"
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    required
                  />
                </FormField>

                <datalist id="saudi-cities">
                  {citySuggestions.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label={isAr ? 'الوزن (كجم)' : 'Weight (kg)'} htmlFor="calc-weight" required>
                    <Input
                      id="calc-weight"
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="500"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      required
                    />
                  </FormField>
                  <FormField label={isAr ? 'مبلغ COD (ر.س)' : 'COD Amount (SAR)'} htmlFor="calc-cod">
                    <Input
                      id="calc-cod"
                      type="number"
                      step="1"
                      min="0"
                      max="50000"
                      value={codAmount}
                      onChange={(e) => setCodAmount(e.target.value)}
                    />
                  </FormField>
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-[var(--shn-ink-secondary)]">
                    {isAr ? 'الأبعاد الاختيارية (سم) لحساب الوزن الحجمي' : 'Optional Dimensions (cm) for Volumetric Weight'}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      placeholder={isAr ? 'الطول' : 'L'}
                      type="number"
                      min="1"
                      value={lengthCm}
                      onChange={(e) => setLengthCm(e.target.value)}
                    />
                    <Input
                      placeholder={isAr ? 'العرض' : 'W'}
                      type="number"
                      min="1"
                      value={widthCm}
                      onChange={(e) => setWidthCm(e.target.value)}
                    />
                    <Input
                      placeholder={isAr ? 'الارتفاع' : 'H'}
                      type="number"
                      min="1"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading
                    ? isAr
                      ? 'جاري احتساب الأسعار...'
                      : 'Calculating...'
                    : isAr
                      ? 'احسب وقارن الأسعار'
                      : 'Calculate & Compare'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {isAr ? 'العروض التقديرية المتاحة' : 'Available Rate Estimates'}
              </h2>
              {isRemoteDestination ? (
                <span className="rounded-full bg-[var(--shn-primary-soft)] px-3 py-1 text-xs font-medium text-[var(--shn-primary)]">
                  {isAr ? 'وجهة نائية (تشمل رسوم المناطق البعيدة)' : 'Remote destination'}
                </span>
              ) : null}
            </div>

            {quotes === null && loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-28 animate-pulse rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)]"
                  />
                ))}
              </div>
            ) : quotes && quotes.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-[var(--shn-ink-muted)]">
                  {isAr
                    ? 'لم يتم العثور على خدمات شحن مطابقة للمعطيات الحالية.'
                    : 'No matching shipping services found for these parameters.'}
                </CardContent>
              </Card>
            ) : (
              quotes?.map((quote, idx) => (
                <Card key={`${quote.carrierCode}-${quote.serviceCode}`} className="overflow-hidden">
                  <CardContent className="p-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Truck className="h-4 w-4 text-[var(--shn-primary)]" />
                          <span className="font-bold">
                            {isAr ? quote.carrierNameAr : quote.carrierNameEn}
                          </span>
                          <span className="text-xs text-[var(--shn-ink-muted)]">
                            • {isAr ? quote.serviceNameAr : quote.serviceNameEn}
                          </span>
                          {idx === 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--shn-primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--shn-primary)]">
                              <Sparkles className="h-3 w-3" />
                              {isAr ? 'الأفضل سعراً' : 'Best Price'}
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[var(--shn-ink-secondary)]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {isAr
                              ? `${quote.estimatedDaysMin}-${quote.estimatedDaysMax} أيام عمل`
                              : `${quote.estimatedDaysMin}-${quote.estimatedDaysMax} business days`}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Package className="h-3.5 w-3.5" />
                            {isAr
                              ? `الوزن المحتسب: ${quote.chargeableWeightKg} كجم`
                              : `Chargeable: ${quote.chargeableWeightKg} kg`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <div className="text-end">
                          <div className="text-2xl font-bold text-[var(--shn-primary)]">
                            {quote.totalAmount.toFixed(2)}{' '}
                            <span className="text-xs font-semibold">{quote.currency}</span>
                          </div>
                          <div className="text-[11px] text-[var(--shn-ink-muted)]">
                            {isAr
                              ? `أساسي ${quote.baseAmount} + ضريبة ${quote.vatAmount}`
                              : `Base ${quote.baseAmount} + VAT ${quote.vatAmount}`}
                            {quote.codFee > 0 ? ` • COD ${quote.codFee}` : ''}
                          </div>
                        </div>

                        <Link
                          href="/register"
                          className="rounded-[var(--shn-radius-md)] bg-[var(--shn-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--shn-primary-hover)]"
                        >
                          {isAr ? 'اشحن الآن' : 'Ship Now'}
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
