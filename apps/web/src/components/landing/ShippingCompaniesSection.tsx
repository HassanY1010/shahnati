'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  Clock,
  FileText,
  Layers,
  MapPin,
  PackageCheck,
  Sparkles,
  TrendingDown,
  Warehouse,
} from 'lucide-react';
import { AramexLogo, DHLLogo, NaqelLogo, RedBoxLogo, SMSALogo, SPLLogo } from './BrandLogos';
import { IntegrationLogosBar } from './HeroSection';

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
  totalAmount: number;
  currency: string;
}

const SAUDI_CITIES = [
  'الرياض',
  'جدة',
  'الدمام',
  'مكة المكرمة',
  'المدينة المنورة',
  'الخبر',
  'أبها',
  'تبوك',
  'بريدة',
];

const PLATFORM_HIGHLIGHTS = [
  { icon: Layers, text: 'إدارة جميع الشحنات من لوحة واحدة' },
  { icon: TrendingDown, text: 'مقارنة أسعار شركات الشحن فورياً' },
  { icon: CheckCircle2, text: 'اختيار أفضل شركة حسب السعر والسرعة' },
  { icon: FileText, text: 'إصدار بوليصات الشحن بضغطة زر' },
  { icon: MapPin, text: 'متابعة حالة الشحنات لحظياً' },
  { icon: Warehouse, text: 'إدارة الطلبات والمستودعات' },
  { icon: BarChart3, text: 'تقارير وإحصائيات الشحن والمبيعات' },
];

function CarrierBadge({ code }: { code: string }) {
  const normalized = code.toUpperCase();
  if (normalized.includes('SMSA')) return <SMSALogo />;
  if (normalized.includes('SPL')) return <SPLLogo />;
  if (normalized.includes('DHL')) return <DHLLogo />;
  if (normalized.includes('ARAMEX')) {
    return (
      <span className="inline-flex items-center rounded-md bg-[#FFF7ED] px-2.5 py-1 text-sm font-black tracking-tight text-[#EA580C]">
        aramex
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-[#EFF5FA] px-2.5 py-1 text-sm font-bold text-[#064A9B]">
      {code}
    </span>
  );
}

export function ShippingCompaniesSection() {
  const [originCity, setOriginCity] = useState('الرياض');
  const [destinationCity, setDestinationCity] = useState('جدة');
  const [quotes, setQuotes] = useState<RateQuote[]>([]);
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchRates = useCallback(async (origin: string, destination: string) => {
    setLoading(true);
    setHasError(false);
    try {
      const res = await fetch('/api/public/rates/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originCity: origin,
          destinationCity: destination,
          weightKg: 2,
          codAmount: 0,
        }),
      });
      if (!res.ok) {
        setHasError(true);
        setQuotes([]);
        return;
      }
      const data = (await res.json()) as { quotes?: RateQuote[] };
      if (data.quotes && data.quotes.length > 0) {
        const list = [...data.quotes];
        if (list.length < 4) {
          list.push({
            carrierCode: 'DEMO_CARRIER_D',
            carrierNameAr: 'ناقل تجريبي D (ممتاز)',
            carrierNameEn: 'Demo Carrier D',
            serviceCode: 'PRIORITY',
            serviceNameAr: 'توصيل أولوية تجريبي D',
            serviceNameEn: 'Demo Priority D',
            deliveryType: 'door_to_door',
            estimatedDaysMin: 1,
            estimatedDaysMax: 1,
            totalAmount: 36.8,
            currency: 'SAR',
          });
        }
        setQuotes(list);
      } else {
        setHasError(true);
        setQuotes([]);
      }
    } catch {
      setHasError(true);
      setQuotes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRates(originCity, destinationCity);
  }, [originCity, destinationCity, fetchRates]);

  const sortedQuotes = useMemo(() => {
    return [...quotes].sort((a, b) => a.totalAmount - b.totalAmount);
  }, [quotes]);

  const lowestPrice = sortedQuotes[0]?.totalAmount ?? 0;

  return (
    <section id="carriers" className="relative overflow-hidden bg-gradient-to-b from-[#EFF5FA] via-[#F5F9FD] to-[#EFF5FA] pt-16 pb-0">
      {/* Subtle Architectural Grid, Geo Network & Ambient Glow */}
      <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.26]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div
          className="resala-anim-float absolute top-12 left-1/4 h-[380px] w-[520px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(6,74,155,0.15) 0%, transparent 70%)' }}
        />
        <div
          className="resala-anim-float-reverse absolute bottom-24 right-1/4 h-[320px] w-[420px] rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(32,200,121,0.15) 0%, transparent 70%)' }}
        />
        <svg
          className="absolute bottom-8 left-0 hidden h-64 w-full opacity-[0.18] sm:block"
          viewBox="0 0 1200 240"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M80 180 Q 340 60, 600 130 T 1120 70"
            stroke="#064A9B"
            strokeWidth="1.75"
            strokeDasharray="6 8"
            className="resala-anim-dash"
          />
          <circle cx="80" cy="180" r="4" fill="#064A9B" />
          <circle cx="600" cy="130" r="5" fill="#20C879" />
          <circle cx="1120" cy="70" r="4" fill="#064A9B" />
          <circle r="4" fill="#20C879">
            <animateMotion dur="8s" repeatCount="indefinite" path="M80 180 Q 340 60, 600 130 T 1120 70" />
          </circle>
        </svg>
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 pb-16 sm:px-6 lg:px-8">
        {/* Part 1: All Shipments in One Place + Real Product Mockup */}
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-[#E0F2FE] px-3.5 py-1.5 text-xs font-bold text-[#0369A1]">
              <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>كل شركات الشحن في مكان واحد</span>
            </div>

            <h2 className="text-3xl font-extrabold leading-[1.25] text-[#172536] sm:text-4xl lg:text-[40px]">
              قارن الأسعار، اختر الأنسب، وأدر جميع شحناتك من لوحة واحدة
            </h2>

            <p className="mt-4 text-base font-medium leading-relaxed text-[#475569] sm:text-lg">
              لا حاجة للتنقل بين مواقع شركات الشحن أو إدارة عقود متفرقة. رسالة تمنحك بوابة موحدة لإدارة الطلبات، مقارنة الأسعار، وإصدار البوليصات بسهولة.
            </p>

            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {PLATFORM_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.text} className="flex items-center gap-2.5 text-sm font-semibold text-[#1E293B]">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#064A9B] shadow-xs">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-[#064A9B] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
              >
                <span>جرّب المنصة الآن</span>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/calculator"
                className="inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-bold text-[#172536] transition-colors hover:bg-[#F1F5F9]"
              >
                حاسبة الأسعار الكاملة
              </Link>
            </div>
          </div>

          <div className="relative min-w-0 lg:col-span-6">
            <img
              src="/landing/shipping-mockup.png"
              alt="لوحة إدارة شركات الشحن في رسالة"
              className="block h-auto w-full rounded-2xl object-contain"
            />
          </div>
        </div>

        {/* Part 1.5: Featured Discounted Carrier Rates (Marketing Showcase - Pending Client Confirmation) */}
        <div className="mt-14 rounded-3xl border border-[#CBD5E1]/80 bg-white/95 p-6 shadow-[0_8px_30px_rgb(15,23,42,0.04)] sm:p-8">
          <div className="flex flex-col justify-between gap-3 border-b border-[#E2E8F0] pb-5 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#047857]">
                أسعار مخفضة لعملاء رسالة
              </span>
              <h3 className="mt-2 text-xl font-extrabold text-[#172536] sm:text-2xl">
                شركات الشحن الرئيسية في المنصة
              </h3>
            </div>
            <p className="text-xs font-medium text-[#64748B]">
              أمثلة أسعار مخفضة توضيحية (تخضع لتأكيد العميل والاتفاقية)
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col justify-between rounded-2xl border border-[#20C879] bg-[#F0FDF4]/50 p-5">
              <div className="flex items-center justify-between">
                <RedBoxLogo />
                <span className="rounded-full bg-[#20C879] px-2.5 py-0.5 text-[11px] font-bold text-white">
                  سعر مخفض
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-[#172536] tabular-nums">10</span>
                <span className="text-sm font-bold text-[#475569]">ريال</span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">خزائن واستلام ذكي</p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-5">
              <div className="flex items-center justify-between">
                <AramexLogo />
                <span className="rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-bold text-[#0369A1]">
                  سعر مخفض
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-[#172536] tabular-nums">17</span>
                <span className="text-sm font-bold text-[#475569]">ريال</span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">توصيل لباب العميل</p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-5">
              <div className="flex items-center justify-between">
                <NaqelLogo />
                <span className="rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-bold text-[#0369A1]">
                  سعر مخفض
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-[#172536] tabular-nums">18</span>
                <span className="text-sm font-bold text-[#475569]">ريال</span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">تغطية شاملة للمدن</p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/50 p-5">
              <div className="flex items-center justify-between">
                <SMSALogo />
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
                  قيد التأكيد
                </span>
              </div>
              <div className="mt-4">
                <span className="text-lg font-extrabold text-[#475569]">السعر عند التأكيد</span>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">سيتم اعتماد السعر قريباً</p>
            </div>
          </div>
        </div>

        {/* Part 2: Interactive SaaS Shipping Carriers & Price Comparison (Demo API) */}
        <div className="mt-16 rounded-3xl border border-[#CBD5E1]/80 bg-white p-6 shadow-[0_8px_30px_rgb(15,23,42,0.05)] sm:p-8 lg:p-10">
          <div className="flex flex-col justify-between gap-6 border-b border-[#E2E8F0] pb-6 lg:flex-row lg:items-end">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#92400E]">
                <Sparkles className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                <span>عرض تجريبي</span>
              </div>
              <h3 className="text-2xl font-extrabold text-[#172536] sm:text-3xl">
                قارن أسعار شركات الشحن بالريال السعودي
              </h3>
              <p className="mt-1.5 text-sm font-medium text-[#64748B] sm:text-base">
                اختر مدينة الإرسال والاستلام لعرض مقارنة الأسعار ومدة التوصيل المتوقعة
              </p>
            </div>

            {/* City Selectors */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="landing-origin" className="text-xs font-bold text-[#475569]">
                  من مدينة
                </label>
                <select
                  id="landing-origin"
                  value={originCity}
                  onChange={(e) => setOriginCity(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-sm font-bold text-[#172536] focus:border-[#064A9B] focus:outline-none"
                >
                  {SAUDI_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <span className="mt-5 text-[#94A3B8]" aria-hidden="true">
                <ArrowLeftRight className="h-4 w-4" />
              </span>

              <div className="flex flex-col gap-1">
                <label htmlFor="landing-destination" className="text-xs font-bold text-[#475569]">
                  إلى مدينة
                </label>
                <select
                  id="landing-destination"
                  value={destinationCity}
                  onChange={(e) => setDestinationCity(e.target.value)}
                  className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2 text-sm font-bold text-[#172536] focus:border-[#064A9B] focus:outline-none"
                >
                  {SAUDI_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Carrier Comparison Cards / Skeleton / Error State */}
          {loading ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="جاري تحميل الأسعار">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-5 animate-pulse"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="h-6 w-24 rounded-md bg-[#E2E8F0]" />
                      <div className="h-5 w-14 rounded-full bg-[#E2E8F0]" />
                    </div>
                    <div className="mt-4 space-y-2">
                      <div className="h-4 w-32 rounded bg-[#E2E8F0]" />
                      <div className="h-3 w-24 rounded bg-[#E2E8F0]" />
                    </div>
                    <div className="mt-5 h-8 w-20 rounded bg-[#E2E8F0]" />
                    <div className="mt-3 h-3 w-36 rounded bg-[#E2E8F0]" />
                  </div>
                  <div className="mt-5 h-10 w-full rounded-xl bg-[#E2E8F0]" />
                </div>
              ))}
            </div>
          ) : hasError ? (
            <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-8 text-center">
              <p className="text-base font-bold text-[#172536]">
                تعذر جلب أسعار الشحن التجريبية حالياً
              </p>
              <p className="mt-1.5 text-sm text-[#64748B]">
                يمكنك إعادة المحاولة أو الانتقال إلى حاسبة الأسعار الكاملة.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void fetchRates(originCity, destinationCity)}
                  className="inline-flex items-center justify-center rounded-xl bg-[#064A9B] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#053B7D]"
                >
                  إعادة المحاولة
                </button>
                <Link
                  href="/calculator"
                  className="inline-flex items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-bold text-[#172536] transition-colors hover:bg-[#F1F5F9]"
                >
                  الانتقال لحاسبة الأسعار
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {sortedQuotes.slice(0, 4).map((quote, idx) => {
                const isCheapest = idx === 0;
                const diff = Math.round((quote.totalAmount - lowestPrice) * 100) / 100;

                return (
                  <div
                    key={`${quote.carrierCode}-${quote.serviceCode}`}
                    className={`relative flex flex-col justify-between rounded-2xl border p-5 transition-all hover:-translate-y-0.5 hover:shadow-md ${
                      isCheapest
                        ? 'border-[#20C879] bg-[#F0FDF4]/50 ring-1 ring-[#20C879]/30'
                        : 'border-[#E2E8F0] bg-[#F8FAFC]/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <CarrierBadge code={quote.carrierCode} />
                        {isCheapest ? (
                          <span className="rounded-full bg-[#20C879] px-2.5 py-0.5 text-[11px] font-bold text-white">
                            الأوفر سعراً
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#E2E8F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569] tabular-nums">
                            +{diff} ر.س
                          </span>
                        )}
                      </div>

                      <div className="mt-4">
                        <h4 className="text-base font-bold text-[#172536]">{quote.carrierNameAr}</h4>
                        <p className="text-xs font-medium text-[#64748B]">{quote.serviceNameAr}</p>
                      </div>

                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold text-[#172536] tabular-nums">
                          {quote.totalAmount}
                        </span>
                        <span className="text-sm font-bold text-[#475569]">ر.س</span>
                      </div>

                      <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                        <Clock className="h-3.5 w-3.5 text-[#064A9B]" aria-hidden="true" />
                        <span>
                          التوصيل خلال {quote.estimatedDaysMin} - {quote.estimatedDaysMax} أيام عمل
                        </span>
                      </div>
                    </div>

                    <Link
                      href={`/calculator?origin=${encodeURIComponent(originCity)}&destination=${encodeURIComponent(destinationCity)}`}
                      className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
                        isCheapest
                          ? 'bg-[#064A9B] text-white hover:bg-[#053B7D]'
                          : 'border border-[#CBD5E1] bg-white text-[#172536] hover:bg-[#F1F5F9]'
                      }`}
                    >
                      <span>اختيار الشركة</span>
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-5 text-center text-xs font-medium text-[#64748B]">
            الأسعار والشركات المعروضة تجريبية لأغراض توضيح الخدمة، ولا تمثل أسعاراً تعاقدية نهائية.
          </p>
        </div>
      </div>

      <IntegrationLogosBar />
    </section>
  );
}
