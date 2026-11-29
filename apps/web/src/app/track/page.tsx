'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, MapPin, PackageSearch, Search, Truck } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { useLocale } from '@/components/layout/LocaleProvider';
import { Alert, Button, Card, CardContent, CardHeader, CardTitle, Input } from '@/components/ui';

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
  const { locale } = useLocale();
  const isAr = locale === 'ar';

  const [trackingNumber, setTrackingNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicTrackingResult | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackingNumber.trim();
    if (!cleaned) return;

    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch(`/api/public/tracking/${encodeURIComponent(cleaned)}`);
      const data = (await res.json()) as PublicTrackingResult & { message?: string };

      if (!res.ok) {
        setError(
          res.status === 404
            ? isAr
              ? 'لم يتم العثور على شحنة بهذا الرقم. تأكد من رقم التتبع أو رقم الشحنة الداخلي.'
              : 'No shipment found with this tracking number. Please verify and try again.'
            : data.message ?? (isAr ? 'تعذر جلب بيانات التتبع' : 'Unable to fetch tracking data'),
        );
        return;
      }

      setResult(data);
    } catch {
      setError(isAr ? 'تعذر الاتصال بخدمة التتبع' : 'Unable to reach tracking service');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--shn-bg-canvas)] text-[var(--shn-ink-primary)]">
      <SiteHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--shn-primary)]">
            <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'تتبع الشحنات المباشر' : 'Live Shipment Tracking'}</span>
          </span>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            {isAr ? 'تتبع شحنتك لحظة بلحظة' : 'Track Your Shipment in Real Time'}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--shn-ink-secondary)] sm:text-base">
            {isAr
              ? 'أدخل رقم التتبع الخاص بشركة الشحن أو رقم الشحنة في شحنتي للاطلاع على آخر حالة ومسار التوصيل.'
              : 'Enter your carrier tracking number or internal Shahnati shipment reference to view live delivery milestones.'}
          </p>
        </div>

        <Card className="mt-8">
          <CardContent className="p-5 sm:p-6">
            <form onSubmit={handleTrack} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder={isAr ? 'مثال: SHN-2026-... أو رقم بوليصة الناقل' : 'e.g. SHN-2026-... or carrier tracking number'}
                  required
                />
              </div>
              <Button type="submit" disabled={loading} className="shrink-0">
                <Search className="me-2 h-4 w-4" aria-hidden="true" />
                {loading
                  ? isAr
                    ? 'جاري البحث...'
                    : 'Searching...'
                  : isAr
                    ? 'تتبع الشحنة'
                    : 'Track Shipment'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {error ? (
          <Alert variant="warning" className="mt-6">
            {error}
          </Alert>
        ) : null}

        {result ? (
          <Card className="mt-6">
            <CardHeader className="border-b border-[var(--shn-border)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">
                    {isAr ? 'تفاصيل الشحنة' : 'Shipment Status'}: {result.trackingNumber}
                  </CardTitle>
                  <p className="mt-1 text-xs text-[var(--shn-ink-muted)]">
                    {isAr ? result.carrier.nameAr : result.carrier.nameEn} • {result.internalShipmentNumber}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--shn-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--shn-primary)]">
                  <Truck className="h-3.5 w-3.5" />
                  {result.status}
                </span>
              </div>
            </CardHeader>

            <CardContent className="p-6">
              <div className="grid gap-4 rounded-[var(--shn-radius-md)] bg-[var(--shn-bg-canvas)] p-4 text-sm sm:grid-cols-3">
                <div>
                  <span className="block text-xs text-[var(--shn-ink-muted)]">
                    {isAr ? 'من' : 'Origin'}
                  </span>
                  <span className="font-semibold">{result.originCity ?? '—'}</span>
                </div>
                <div>
                  <span className="block text-xs text-[var(--shn-ink-muted)]">
                    {isAr ? 'إلى' : 'Destination'}
                  </span>
                  <span className="font-semibold">{result.destinationCity ?? '—'}</span>
                </div>
                <div>
                  <span className="block text-xs text-[var(--shn-ink-muted)]">
                    {isAr ? 'آخر تحديث' : 'Last Updated'}
                  </span>
                  <span className="font-semibold">
                    {new Date(result.updatedAt).toLocaleString(isAr ? 'ar-SA' : 'en-US')}
                  </span>
                </div>
              </div>

              <h3 className="mt-6 text-sm font-bold text-[var(--shn-ink-primary)]">
                {isAr ? 'سجل حركة الشحنة' : 'Tracking Timeline'}
              </h3>

              {result.events.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--shn-ink-muted)]">
                  {isAr
                    ? 'تم تسجيل الشحنة وجارٍ انتظار أول تحديث من شركة الشحن.'
                    : 'Shipment registered; awaiting initial carrier scan event.'}
                </p>
              ) : (
                <ol className="mt-4 space-y-4 border-s-2 border-[var(--shn-border)] ps-5">
                  {result.events.map((ev) => (
                    <li key={ev.id} className="relative">
                      <span className="absolute -start-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[var(--shn-primary)] text-white">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold">
                          {(isAr ? ev.descriptionAr : ev.descriptionEn) || ev.originalStatus}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--shn-ink-muted)]">
                          <Clock className="h-3 w-3" />
                          {new Date(ev.eventTimestamp).toLocaleString(isAr ? 'ar-SA' : 'en-US')}
                        </span>
                      </div>
                      {ev.location ? (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--shn-ink-secondary)]">
                          <MapPin className="h-3 w-3" />
                          {ev.location}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        ) : null}

        <div className="mt-10 text-center text-xs text-[var(--shn-ink-muted)]">
          {isAr ? 'هل أنت تاجر وتريد إدارة شحنات متجرك؟ ' : 'Are you a merchant managing store shipments? '}
          <Link href="/login" className="font-semibold text-[var(--shn-primary)] hover:underline">
            {isAr ? 'سجّل الدخول إلى لوحة التحكم' : 'Sign in to Dashboard'}
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
