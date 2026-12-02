'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Loader2, MapPin, PackageSearch, Search, Truck } from 'lucide-react';
import { AccreditationsAndFooter } from '@/components/landing/AccreditationsAndFooter';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { useLocale } from '@/components/layout/LocaleProvider';

interface TrackingEventItem {
  id: string;
  eventType: string;
  originalStatus: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  location?: string | null;
  eventTimestamp: string;
}

interface PublicTrackingResult {
  trackingNumber: string;
  internalShipmentNumber: string;
  status: string;
  carrier: {
    code: string;
    nameAr: string;
    nameEn: string;
  };
  originCity?: string | null;
  destinationCity?: string | null;
  bookedAt?: string | null;
  deliveredAt?: string | null;
  updatedAt: string;
  events: TrackingEventItem[];
}

export default function TrackPage() {
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicTrackingResult | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || loading) return;

    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/public/tracking/${encodeURIComponent(trimmed)}`);
      if (res.status === 404) {
        setError(
          isAr
            ? 'لم يتم العثور على شحنة بهذا الرقم. تأكد من رقم التتبع أو رقم الشحنة الداخلي.'
            : 'No shipment found with this number. Please check your tracking or shipment number.',
        );
        return;
      }
      if (!res.ok) {
        setError(isAr ? 'تعذر جلب بيانات التتبع حالياً.' : 'Unable to fetch tracking details right now.');
        return;
      }
      const data = (await res.json()) as PublicTrackingResult;
      setResult(data);
    } catch {
      setError(isAr ? 'تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى.' : 'Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir={dir} className="min-h-screen bg-[#EFF5FA] text-[#172536]">
      <LandingNavbar />

      <main className="py-12 lg:py-20">
        <div className="mx-auto max-w-[900px] px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#E0F2FE] px-3.5 py-1.5 text-xs font-bold text-[#0369A1]">
              <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'تتبع الشحنات العام' : 'Public Shipment Tracking'}</span>
            </span>
            <h1 className="mt-4 text-3xl font-extrabold text-[#172536] sm:text-4xl">
              {isAr ? 'تتبع شحنتك' : 'Track Your Shipment'}
            </h1>
            <p className="mt-3 text-sm font-medium text-[#475569] sm:text-base">
              {isAr
                ? 'أدخل رقم التتبع الخاص بشركة الشحن أو رقم الشحنة في رسالة (مثل SHN-2026-...).'
                : 'Enter your carrier tracking number or RESALA shipment number (e.g. SHN-2026-...).'}
            </p>
          </div>

          <form
            onSubmit={handleTrack}
            className="mx-auto mt-8 flex max-w-2xl flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-xs sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-[#64748B]" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isAr ? 'أدخل رقم التتبع أو رقم الشحنة...' : 'Enter tracking or shipment number...'}
                aria-label={isAr ? 'رقم التتبع' : 'Tracking number'}
                className="h-11 w-full rounded-xl border border-transparent bg-[#F8FAFC] pe-4 ps-10 text-sm text-[#172536] placeholder:text-[#64748B] focus:border-[#064A9B] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#064A9B] px-6 text-sm font-bold text-white transition-colors hover:bg-[#053B7D] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{isAr ? 'جاري البحث...' : 'Tracking...'}</span>
                </>
              ) : (
                <span>{isAr ? 'تتبع' : 'Track'}</span>
              )}
            </button>
          </form>

          {error ? (
            <div
              role="alert"
              className="mx-auto mt-6 flex max-w-2xl items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {result ? (
            <div className="mx-auto mt-8 max-w-2xl space-y-6">
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1F5F9] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#064A9B]/10 text-[#064A9B]">
                      <Truck className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#64748B]">
                        {isAr ? result.carrier.nameAr : result.carrier.nameEn}
                      </p>
                      <h2 className="tabular-nums text-lg font-extrabold text-[#172536]">
                        {result.trackingNumber || result.internalShipmentNumber}
                      </h2>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#ECFDF5] px-3.5 py-1 text-xs font-bold text-[#047857]">
                    {result.status}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 text-sm text-[#475569] sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#064A9B]" aria-hidden="true" />
                    <span>
                      {isAr ? 'من:' : 'From:'} {result.originCity || '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#20C879]" aria-hidden="true" />
                    <span>
                      {isAr ? 'إلى:' : 'To:'} {result.destinationCity || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
                <h3 className="mb-4 text-base font-extrabold text-[#172536]">
                  {isAr ? 'السجل الزمني للشحنة' : 'Shipment Timeline'}
                </h3>
                {result.events.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    {isAr ? 'لا توجد أحداث تتبع مسجلة حتى الآن.' : 'No tracking events recorded yet.'}
                  </p>
                ) : (
                  <ol className="space-y-4 border-s-2 border-[#E2E8F0] ps-5">
                    {result.events.map((ev, idx) => (
                      <li key={ev.id} className="relative">
                        <span
                          className={`absolute -start-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full ${
                            idx === 0 ? 'bg-[#20C879]' : 'bg-[#CBD5E1]'
                          }`}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[#172536]">
                            {isAr ? ev.descriptionAr || ev.originalStatus : ev.descriptionEn || ev.originalStatus}
                          </p>
                          <span className="inline-flex items-center gap-1 text-xs tabular-nums text-[#64748B]">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {new Date(ev.eventTimestamp).toLocaleString(isAr ? 'ar-SA' : 'en-US')}
                          </span>
                        </div>
                        {ev.location ? (
                          <p className="mt-1 text-xs font-medium text-[#64748B]">{ev.location}</p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </main>

      <AccreditationsAndFooter />
    </div>
  );
}
