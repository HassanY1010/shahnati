'use client';

import React, { useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  MapPin,
  Package,
  Plus,
  Trash2,
} from 'lucide-react';
import type { RateComparisonResponse } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

interface ParcelItem {
  id: string;
  lengthCm: string;
  widthCm: string;
  heightCm: string;
  weightKg: string;
  packagingType: string;
}

const GCC_COUNTRIES = [
  { value: 'SA', labelAr: 'المملكة العربية السعودية', labelEn: 'Saudi Arabia' },
  { value: 'AE', labelAr: 'الإمارات العربية المتحدة', labelEn: 'United Arab Emirates' },
  { value: 'KW', labelAr: 'الكويت', labelEn: 'Kuwait' },
  { value: 'QA', labelAr: 'قطر', labelEn: 'Qatar' },
  { value: 'BH', labelAr: 'البحرين', labelEn: 'Bahrain' },
  { value: 'OM', labelAr: 'سلطنة عُمان', labelEn: 'Oman' },
];

const SAUDI_CITIES = [
  'الرياض',
  'جدة',
  'مكة المكرمة',
  'المدينة المنورة',
  'الدمام',
  'الخبر',
  'الظهران',
  'الأحساء',
  'الهفوف',
  'المبرز',
  'القطيف',
  'الجبيل',
  'حفر الباطن',
  'الخفجي',
  'رأس تنورة',
  'بقيق',
  'النعيرية',
  'قرية العليا',
  'الطائف',
  'ينبع',
  'رابغ',
  'القنفذة',
  'الليث',
  'الخرمة',
  'تربة',
  'رنية',
  'خليص',
  'العلا',
  'خيبر',
  'بدر',
  'المهد',
  'الحناكية',
  'أملج',
  'الوجه',
  'ضباء',
  'حقل',
  'تيماء',
  'تبوك',
  'بريدة',
  'عنيزة',
  'الرس',
  'المذنب',
  'البكيرية',
  'البدائع',
  'الأسياح',
  'عيون الجواء',
  'رياض الخبراء',
  'الشماسية',
  'الخرج',
  'الدوادمي',
  'المجمعة',
  'القويعية',
  'وادي الدواسر',
  'الأفلاج',
  'الزلفي',
  'شقراء',
  'حوطة بني تميم',
  'عفيف',
  'السليل',
  'ضرما',
  'المزاحمية',
  'رماح',
  'ثادق',
  'حريملاء',
  'الحريق',
  'الغاط',
  'مرات',
  'الدلم',
  'أبها',
  'خميس مشيط',
  'بيشة',
  'النماص',
  'محايل عسير',
  'سراة عبيدة',
  'تثليث',
  'رجال ألمع',
  'أحد رفيدة',
  'ظهران الجنوب',
  'بلقرن',
  'المجاردة',
  'البرك',
  'بارق',
  'تنومة',
  'طريب',
  'حائل',
  'بقعاء',
  'الغزالة',
  'الشنان',
  'موقق',
  'السليمي',
  'الشملي',
  'سميراء',
  'الحائط',
  'عرعر',
  'رفحاء',
  'طريف',
  'العويقيلة',
  'سكاكا',
  'القريات',
  'دومة الجندل',
  'طبرجل',
  'جازان',
  'صبيا',
  'أبو عريش',
  'صامطة',
  'بيش',
  'الدرب',
  'أحد المسارحة',
  'العارضة',
  'ضمد',
  'الريث',
  'فرسان',
  'العيدابي',
  'فيفا',
  'الدائر',
  'الطوال',
  'الحرث',
  'نجران',
  'شرورة',
  'حبونا',
  'بدر الجنوب',
  'يدمة',
  'ثار',
  'خباش',
  'الباحة',
  'بلجرشي',
  'المندق',
  'المخواة',
  'العقيق',
  'قلوة',
  'القرى',
  'غامد الزناد',
  'الحجرة',
  'بني حسن',
];

export default function RatesPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';

  const [step, setStep] = useState<1 | 2>(1);
  const [originCountry, setOriginCountry] = useState('SA');
  const [originCity, setOriginCity] = useState('الرياض');
  const [destinationCountry, setDestinationCountry] = useState('SA');
  const [destinationCity, setDestinationCity] = useState('جدة');

  const [parcels, setParcels] = useState<ParcelItem[]>([
    {
      id: '1',
      lengthCm: '10',
      widthCm: '10',
      heightCm: '10',
      weightKg: '1',
      packagingType: 'box',
    },
  ]);

  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RateComparisonResponse | null>(null);

  const handleCalculate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCalculating(true);
    setError(null);
    try {
      const totalWeightKg = parcels.reduce(
        (sum, p) => sum + (Number(p.weightKg) || 1),
        0,
      );
      const firstParcel = parcels[0] ?? {
        lengthCm: '10',
        widthCm: '10',
        heightCm: '10',
      };

      const res = await apiFetch<RateComparisonResponse>('/rates/quote', {
        method: 'POST',
        body: JSON.stringify({
          originCity,
          destinationCity,
          actualWeightKg: String(totalWeightKg || 1),
          lengthCm: firstParcel.lengthCm || '10',
          widthCm: firstParcel.widthCm || '10',
          heightCm: firstParcel.heightCm || '10',
          paymentMethod: 'PREPAID',
          codAmount: '0',
        }),
      });
      setResult(res);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setCalculating(false);
    }
  };

  const sortedQuotes = [...(result?.quotes ?? [])].sort(
    (a, b) => Number(a.totalPrice) - Number(b.totalPrice),
  );
  const lowestPrice =
    sortedQuotes.length > 0 && sortedQuotes[0]
      ? Number(sortedQuotes[0].totalPrice)
      : null;

  return (
    <div className="space-y-6">
      {/* Header Card with Stepper */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-[var(--shn-radius-md)] bg-[var(--shn-primary-soft)] text-[var(--shn-primary)]">
                  <Calculator className="h-5 w-5" />
                </div>
                <h1 className="text-xl font-bold text-[var(--shn-ink-primary)]">
                  {isAr ? 'حاسبة الأسعار' : 'Price Calculator'}
                </h1>
              </div>
              <p className="text-sm text-[var(--shn-ink-secondary)]">
                {isAr
                  ? 'قدّر تكلفة الشحن لمسار وطرود — نفس محرك الحاسبة في لوحة التاجر.'
                  : 'Estimate shipping cost for a route and parcels using the merchant engine.'}
              </p>
            </div>

            {/* 2-Step Stepper */}
            <div className="flex items-center gap-3 self-start rounded-full border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] px-4 py-2 md:self-auto">
              <button
                type="button"
                onClick={() => setStep(1)}
                className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors ${
                  step === 1
                    ? 'text-[var(--shn-primary)]'
                    : 'text-[var(--shn-ink-primary)]'
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                    step === 1
                      ? 'bg-[var(--shn-primary)] text-white'
                      : 'bg-[var(--shn-secondary)] text-white'
                  }`}
                >
                  {step > 1 ? <CheckCircle2 className="h-3.5 w-3.5" /> : '1'}
                </span>
                <span>{isAr ? 'تفاصيل الشحنة' : 'Shipment Details'}</span>
              </button>

              <span className="text-[var(--shn-ink-muted)]">&larr;</span>

              <button
                type="button"
                onClick={() => {
                  if (result) setStep(2);
                }}
                className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors ${
                  step === 2
                    ? 'text-[var(--shn-primary)]'
                    : 'text-[var(--shn-ink-muted)]'
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                    step === 2
                      ? 'bg-[var(--shn-primary)] text-white'
                      : 'border border-[var(--shn-border-strong)] bg-white text-[var(--shn-ink-muted)]'
                  }`}
                >
                  2
                </span>
                <span>{isAr ? 'الأسعار' : 'Rates'}</span>
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {step === 1 ? (
        <form onSubmit={handleCalculate} className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Route Column */}
                <div className="space-y-5 lg:col-span-6">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--shn-primary-soft)] text-[var(--shn-primary)]">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[var(--shn-ink-primary)]">
                        {isAr ? 'المسار' : 'Route'}
                      </h2>
                      <p className="text-xs text-[var(--shn-ink-muted)]">
                        {isAr
                          ? 'نقطة الإرسال • نقطة الاستلام • الطرود'
                          : 'Origin • Destination • Parcels'}
                      </p>
                    </div>
                  </div>

                  {/* Origin */}
                  <div className="space-y-3 rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-4">
                    <div className="text-xs font-bold text-[var(--shn-ink-secondary)]">
                      {isAr ? 'نقطة الإرسال' : 'Origin Point'}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                          {isAr ? 'الشحن من (الدولة)' : 'Ship From (Country)'}
                        </label>
                        <Select
                          value={originCountry}
                          onChange={(e) => setOriginCountry(e.target.value)}
                          options={GCC_COUNTRIES.map((c) => ({
                            value: c.value,
                            label: isAr ? c.labelAr : c.labelEn,
                          }))}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                          {isAr ? 'الشحن من (المدينة)' : 'Ship From (City)'}
                        </label>
                        <Select
                          value={originCity}
                          onChange={(e) => setOriginCity(e.target.value)}
                          options={SAUDI_CITIES.map((c) => ({ value: c, label: c }))}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Destination */}
                  <div className="space-y-3 rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-4">
                    <div className="text-xs font-bold text-[var(--shn-ink-secondary)]">
                      {isAr ? 'نقطة الاستلام' : 'Destination Point'}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                          {isAr ? 'الشحن إلى (الدولة)' : 'Ship To (Country)'}
                        </label>
                        <Select
                          value={destinationCountry}
                          onChange={(e) => setDestinationCountry(e.target.value)}
                          options={GCC_COUNTRIES.map((c) => ({
                            value: c.value,
                            label: isAr ? c.labelAr : c.labelEn,
                          }))}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
                          {isAr ? 'الشحن إلى (المدينة)' : 'Ship To (City)'}
                        </label>
                        <Select
                          value={destinationCity}
                          onChange={(e) => setDestinationCity(e.target.value)}
                          options={SAUDI_CITIES.map((c) => ({ value: c, label: c }))}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Parcels Column */}
                <div className="space-y-4 lg:col-span-6">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--shn-primary-soft)] text-[var(--shn-primary)]">
                        <Package className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-[var(--shn-ink-primary)]">
                          {isAr ? 'الطرود' : 'Parcels'}
                        </h2>
                        <p className="text-xs text-[var(--shn-ink-muted)]">
                          {isAr
                            ? 'أضف طرداً أو أكثر — الأبعاد والوزن يحددان السعر.'
                            : 'Add one or more parcels — dimensions and weight determine the rate.'}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setParcels((prev) => [
                          ...prev,
                          {
                            id: String(Date.now()),
                            lengthCm: '10',
                            widthCm: '10',
                            heightCm: '10',
                            weightKg: '1',
                            packagingType: 'box',
                          },
                        ])
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{isAr ? 'إضافة طرد' : 'Add Parcel'}</span>
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {parcels.map((parcel, idx) => (
                      <div
                        key={parcel.id}
                        className="space-y-3 rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--shn-primary-soft)] text-xs font-bold text-[var(--shn-primary)]">
                              {idx + 1}
                            </span>
                            <span className="text-xs font-bold text-[var(--shn-ink-primary)]">
                              {isAr ? `طرد ${idx + 1}` : `Parcel ${idx + 1}`}
                            </span>
                          </div>
                          {parcels.length > 1 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setParcels((prev) =>
                                  prev.filter((p) => p.id !== parcel.id),
                                )
                              }
                              className="text-[var(--shn-danger)] hover:opacity-80"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ) : null}
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-secondary)]">
                              {isAr ? 'الطول' : 'Length'}
                            </label>
                            <Input
                              type="number"
                              min="1"
                              value={parcel.lengthCm}
                              onChange={(e) =>
                                setParcels((prev) =>
                                  prev.map((p) =>
                                    p.id === parcel.id
                                      ? { ...p, lengthCm: e.target.value }
                                      : p,
                                  ),
                                )
                              }
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-secondary)]">
                              {isAr ? 'العرض' : 'Width'}
                            </label>
                            <Input
                              type="number"
                              min="1"
                              value={parcel.widthCm}
                              onChange={(e) =>
                                setParcels((prev) =>
                                  prev.map((p) =>
                                    p.id === parcel.id
                                      ? { ...p, widthCm: e.target.value }
                                      : p,
                                  ),
                                )
                              }
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-secondary)]">
                              {isAr ? 'الارتفاع' : 'Height'}
                            </label>
                            <Input
                              type="number"
                              min="1"
                              value={parcel.heightCm}
                              onChange={(e) =>
                                setParcels((prev) =>
                                  prev.map((p) =>
                                    p.id === parcel.id
                                      ? { ...p, heightCm: e.target.value }
                                      : p,
                                  ),
                                )
                              }
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-secondary)]">
                              {isAr ? 'الوزن (كغ)' : 'Weight (kg)'}
                            </label>
                            <Input
                              type="number"
                              min="0.1"
                              step="0.1"
                              value={parcel.weightKg}
                              onChange={(e) =>
                                setParcels((prev) =>
                                  prev.map((p) =>
                                    p.id === parcel.id
                                      ? { ...p, weightKg: e.target.value }
                                      : p,
                                  ),
                                )
                              }
                            />
                          </div>
                        </div>

                        <div className="sm:w-1/2">
                          <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-secondary)]">
                            {isAr ? 'نوع التغليف' : 'Packaging Type'}
                          </label>
                          <Select
                            value={parcel.packagingType}
                            onChange={(e) =>
                              setParcels((prev) =>
                                prev.map((p) =>
                                  p.id === parcel.id
                                    ? { ...p, packagingType: e.target.value }
                                    : p,
                                ),
                              )
                            }
                            options={[
                              { value: 'box', label: isAr ? 'صندوق' : 'Box' },
                              { value: 'bag', label: isAr ? 'كيس شحن' : 'Bag' },
                            ]}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bottom Action Bar */}
          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <span className="text-xs font-medium text-[var(--shn-ink-secondary)]">
                {isAr ? 'احسب الأسعار' : 'Calculate Shipping Rates'}
              </span>
              <Button type="submit" loading={calculating}>
                <Calculator className="h-4 w-4" />
                <span>{isAr ? 'احسب الأسعار' : 'Calculate Rates'}</span>
              </Button>
            </CardContent>
          </Card>
        </form>
      ) : (
        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--shn-border)] pb-4">
              <h2 className="text-base font-bold text-[var(--shn-ink-primary)]">
                {originCity} &mdash; {destinationCity}
              </h2>
              <Button variant="outline" size="sm" onClick={() => setStep(1)}>
                {isAr ? 'العودة للتفاصيل' : 'Back to Details'}
              </Button>
            </div>

            {sortedQuotes.length === 0 ? (
              <div className="py-10 text-center text-sm text-[var(--shn-ink-muted)]">
                {isAr
                  ? 'لا توجد عروض أسعار متاحة لهذا المسار حالياً.'
                  : 'No rate quotes available for this route.'}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{isAr ? 'شركة الشحن' : 'Carrier'}</TableHead>
                    <TableHead>{isAr ? 'نوع الخدمة' : 'Service Type'}</TableHead>
                    <TableHead>{isAr ? 'مدة التوصيل' : 'Delivery Time'}</TableHead>
                    <TableHead>{isAr ? 'السعر' : 'Price'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedQuotes.map((q) => {
                    const isLowest =
                      lowestPrice !== null && Number(q.totalPrice) === lowestPrice;
                    return (
                      <TableRow key={q.id}>
                        <TableCell className="font-semibold text-[var(--shn-ink-primary)]">
                          {isAr ? q.carrierNameAr : q.carrierNameEn}
                        </TableCell>
                        <TableCell className="text-sm text-[var(--shn-ink-secondary)]">
                          {isAr ? q.serviceNameAr : q.serviceNameEn}
                        </TableCell>
                        <TableCell>
                          <Badge variant="neutral">
                            {isAr
                              ? `من ${q.estimatedDaysMin} إلى ${q.estimatedDaysMax} أيام عمل`
                              : `${q.estimatedDaysMin} to ${q.estimatedDaysMax} business days`}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {isLowest ? (
                              <Badge variant="success">
                                {isAr ? 'أقل سعر' : 'Lowest Price'}
                              </Badge>
                            ) : null}
                            <span className="font-mono text-sm font-bold text-[var(--shn-primary)]">
                              {q.totalPrice} {q.currency}
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
