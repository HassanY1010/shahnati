'use client';

import React, { useState } from 'react';
import { AlertCircle, Calculator, Clock, Loader2, Package, Truck } from 'lucide-react';
import { AccreditationsAndFooter } from '@/components/landing/AccreditationsAndFooter';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { useLocale } from '@/components/layout/LocaleProvider';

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

const SAUDI_CITIES_AR = ['الرياض', 'جدة', 'الدمام', 'مكة المكرمة', 'المدينة المنورة', 'الطائف', 'أبها', 'تبوك', 'القصيم'];
const SAUDI_CITIES_EN = ['Riyadh', 'Jeddah', 'Dammam', 'Makkah', 'Madinah', 'Taif', 'Abha', 'Tabuk', 'Qassim'];

export default function CalculatorPage() {
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';
  const citySuggestions = isAr ? SAUDI_CITIES_AR : SAUDI_CITIES_EN;

  const [originCity, setOriginCity] = useState(isAr ? 'الرياض' : 'Riyadh');
  const [destinationCity, setDestinationCity] = useState(isAr ? 'جدة' : 'Jeddah');
  const [weightKg, setWeightKg] = useState('1');
  const [lengthCm, setLengthCm] = useState('');
  const [widthCm, setWidthCm] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [codAmount, setCodAmount] = useState('');

  const [quotes, setQuotes] = useState<RateQuote[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    const weight = Number(weightKg);
    if (!originCity.trim() || !destinationCity.trim()) {
      setError(isAr ? 'يرجى إدخال مدينة الاستلام ومدينة التسليم.' : 'Please enter origin and destination cities.');
      return;
    }
    if (!Number.isFinite(weight) || weight <= 0) {
      setError(isAr ? 'يرجى إدخال وزن فعلي صحيح أكبر من 0 كجم.' : 'Please enter a valid weight greater than 0 kg.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        originCity: originCity.trim(),
        destinationCity: destinationCity.trim(),
        weightKg: weight,
      };
      if (lengthCm.trim()) payload.lengthCm = Number(lengthCm);
      if (widthCm.trim()) payload.widthCm = Number(widthCm);
      if (heightCm.trim()) payload.heightCm = Number(heightCm);
      if (codAmount.trim()) payload.codAmount = Number(codAmount);

      const res = await fetch('/api/public/rates/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as { quotes?: RateQuote[]; message?: string };
      if (!res.ok) {
        setError(data.message ?? (isAr ? 'تعذر حساب الأسعار حالياً.' : 'Unable to estimate rates right now.'));
        setQuotes(null);
        return;
      }

      setQuotes(data.quotes ?? []);
    } catch {
      setError(isAr ? 'تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى.' : 'Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir={dir} className="min-h-screen bg-[#EFF5FA] text-[#172536]">
      <LandingNavbar />

      <main className="py-12 lg:py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-[#047857]">
              <Calculator className="h-3.5 w-3.5 text-[#20C879]" aria-hidden="true" />
              <span>{isAr ? 'حاسبة أسعار الشحن' : 'Shipping Rate Calculator'}</span>
            </span>
            <h1 className="mt-4 text-3xl font-extrabold text-[#172536] sm:text-4xl">
              {isAr ? 'قارن أسعار شركات الشحن بالريال السعودي' : 'Compare carrier shipping rates in SAR'}
            </h1>
            <p className="mt-3 text-sm font-medium text-[#475569] sm:text-base">
              {isAr
                ? 'أدخل تفاصيل الشحنة للحصول على عروض الأسعار الفعلية شاملة الرسوم والضريبة.'
                : 'Enter shipment details to get real-time rate quotes including fees and VAT.'}
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            {/* Form */}
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs lg:col-span-5"
              noValidate
            >
              <div className="space-y-4">
                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div>
                  <label htmlFor="calc-origin" className="mb-1.5 block text-sm font-bold text-[#172536]">
                    {isAr ? 'مدينة الاستلام' : 'Origin City'} *
                  </label>
                  <input
                    id="calc-origin"
                    list="saudi-cities-list"
                    value={originCity}
                    onChange={(e) => setOriginCity(e.target.value)}
                    disabled={loading}
                    className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#172536] focus:border-[#064A9B] focus:outline-none focus:ring-4 focus:ring-[#064A9B]/10"
                  />
                </div>

                <div>
                  <label htmlFor="calc-dest" className="mb-1.5 block text-sm font-bold text-[#172536]">
                    {isAr ? 'مدينة التسليم' : 'Destination City'} *
                  </label>
                  <input
                    id="calc-dest"
                    list="saudi-cities-list"
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    disabled={loading}
                    className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-[#172536] focus:border-[#064A9B] focus:outline-none focus:ring-4 focus:ring-[#064A9B]/10"
                  />
                </div>

                <datalist id="saudi-cities-list">
                  {citySuggestions.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="calc-weight" className="mb-1.5 block text-sm font-bold text-[#172536]">
                      {isAr ? 'الوزن (كجم)' : 'Weight (kg)'} *
                    </label>
                    <input
                      id="calc-weight"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      disabled={loading}
                      className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm tabular-nums text-[#172536] focus:border-[#064A9B] focus:outline-none focus:ring-4 focus:ring-[#064A9B]/10"
                    />
                  </div>
                  <div>
                    <label htmlFor="calc-cod" className="mb-1.5 block text-sm font-bold text-[#172536]">
                      {isAr ? 'مبلغ COD (اختياري)' : 'COD Amount (Opt.)'}
                    </label>
                    <input
                      id="calc-cod"
                      type="number"
                      step="1"
                      min="0"
                      placeholder="0"
                      value={codAmount}
                      onChange={(e) => setCodAmount(e.target.value)}
                      disabled={loading}
                      className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm tabular-nums text-[#172536] focus:border-[#064A9B] focus:outline-none focus:ring-4 focus:ring-[#064A9B]/10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="calc-l" className="mb-1 block text-xs font-semibold text-[#475569]">
                      {isAr ? 'الطول (سم)' : 'Length (cm)'}
                    </label>
                    <input
                      id="calc-l"
                      type="number"
                      min="0"
                      placeholder="—"
                      value={lengthCm}
                      onChange={(e) => setLengthCm(e.target.value)}
                      disabled={loading}
                      className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm tabular-nums focus:border-[#064A9B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="calc-w" className="mb-1 block text-xs font-semibold text-[#475569]">
                      {isAr ? 'العرض (سم)' : 'Width (cm)'}
                    </label>
                    <input
                      id="calc-w"
                      type="number"
                      min="0"
                      placeholder="—"
                      value={widthCm}
                      onChange={(e) => setWidthCm(e.target.value)}
                      disabled={loading}
                      className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm tabular-nums focus:border-[#064A9B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="calc-h" className="mb-1 block text-xs font-semibold text-[#475569]">
                      {isAr ? 'الارتفاع (سم)' : 'Height (cm)'}
                    </label>
                    <input
                      id="calc-h"
                      type="number"
                      min="0"
                      placeholder="—"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      disabled={loading}
                      className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-sm tabular-nums focus:border-[#064A9B] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#064A9B] px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#053B7D] disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>{isAr ? 'جاري حساب الأسعار...' : 'Calculating...'}</span>
                    </>
                  ) : (
                    <span>{isAr ? 'مقارنة الأسعار' : 'Compare Rates'}</span>
                  )}
                </button>
              </div>
            </form>

            {/* Results */}
            <div className="lg:col-span-7">
              {quotes === null ? (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-white/70 p-8 text-center">
                  <Package className="h-10 w-10 text-[#94A3B8]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold text-[#475569]">
                    {isAr
                      ? 'أدخل بيانات الشحنة واضغط "مقارنة الأسعار" لعرض العروض المتاحة.'
                      : 'Enter shipment details and click "Compare Rates" to view available quotes.'}
                  </p>
                </div>
              ) : quotes.length === 0 ? (
                <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
                  <p className="text-sm font-semibold text-[#475569]">
                    {isAr
                      ? 'لا توجد عروض أسعار متاحة لهذا المسار والوزن حالياً.'
                      : 'No rate quotes available for this route and weight.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {quotes.map((q) => (
                    <div
                      key={`${q.carrierCode}-${q.serviceCode}`}
                      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1F5F9] pb-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#064A9B]/10 text-[#064A9B]">
                            <Truck className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div>
                            <h3 className="text-base font-extrabold text-[#172536]">
                              {isAr ? q.carrierNameAr : q.carrierNameEn}
                            </h3>
                            <p className="text-xs font-medium text-[#64748B]">
                              {isAr ? q.serviceNameAr : q.serviceNameEn}
                            </p>
                          </div>
                        </div>

                        <div className="text-end">
                          <p className="tabular-nums text-2xl font-extrabold text-[#064A9B]">
                            {q.totalAmount.toFixed(2)} <span className="text-xs font-bold">{q.currency}</span>
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#64748B]">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {q.estimatedDaysMin}–{q.estimatedDaysMax} {isAr ? 'أيام' : 'days'}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#475569] sm:grid-cols-3">
                        <span>{isAr ? 'الأساسي:' : 'Base:'} {q.baseAmount.toFixed(2)}</span>
                        <span>{isAr ? 'وزن إضافي:' : 'Weight:'} {q.weightSurcharge.toFixed(2)}</span>
                        <span>{isAr ? 'مناطق نائية:' : 'Remote:'} {q.remoteAreaFee.toFixed(2)}</span>
                        <span>{isAr ? 'رسوم COD:' : 'COD:'} {q.codFee.toFixed(2)}</span>
                        <span>{isAr ? 'وقود:' : 'Fuel:'} {q.fuelSurcharge.toFixed(2)}</span>
                        <span>{isAr ? 'ضريبة 15%:' : 'VAT 15%:'} {q.vatAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <AccreditationsAndFooter />
    </div>
  );
}
