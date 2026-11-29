'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import type { ShippingQuoteDto } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function QuoteDetailPage() {
  const params = useParams<{ id: string }>();
  const { dict, locale } = useLocale();
  const [quote, setQuote] = useState<ShippingQuoteDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch<ShippingQuoteDto>(`/rates/quotes/${params.id}`);
        if (active) setQuote(res);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : dict.auth.genericError);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [dict.auth.genericError, params.id]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={quote ? (locale === 'ar' ? quote.carrierNameAr : quote.carrierNameEn) : '...'}
        description={quote ? `${quote.originCity} -> ${quote.destinationCity}` : ''}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.ratesPage.title, href: '/dashboard/rates' },
          { label: dict.ratesPage.breakdownTitle },
        ]}
        actions={
          quote ? (
            <div className="flex gap-2">
              {quote.isDemo ? <Badge variant="warning">DEMO</Badge> : null}
              <Badge variant={quote.status === 'VALID' ? 'success' : 'danger'} dot>
                {quote.status}
              </Badge>
            </div>
          ) : null
        }
      />

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : quote ? (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{dict.ratesPage.breakdownTitle}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 tabular-nums text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-[var(--shn-ink-muted)]">Actual / Volumetric / Chargeable</p>
                <p className="font-semibold">
                  {quote.actualWeightKg} / {quote.volumetricWeightKg} / {quote.chargeableWeightKg} kg
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--shn-ink-muted)]">{dict.ratesPage.totalLabel}</p>
                <p className="text-lg font-bold text-[var(--shn-primary)]">
                  {quote.totalPrice} {quote.currency}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--shn-ink-muted)]">{dict.ratesPage.expiresLabel}</p>
                <p className="font-medium">
                  {new Date(quote.expiresAt).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-US')}
                </p>
              </div>
            </CardContent>
          </Card>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Component</TableHead>
                <TableHead>Taxable</TableHead>
                <TableHead>{dict.ratesPage.totalLabel}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {quote.items.map((item, idx) => (
                <TableRow key={`${item.code}-${idx}`}>
                  <TableCell className="font-medium">
                    {locale === 'ar' ? item.labelAr : item.labelEn}
                  </TableCell>
                  <TableCell>
                    <Badge variant={item.taxable ? 'info' : 'neutral'}>
                      {item.taxable ? 'TAXABLE' : 'EXEMPT / TAX'}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums font-semibold">
                    {item.amount} {quote.currency}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  );
}
