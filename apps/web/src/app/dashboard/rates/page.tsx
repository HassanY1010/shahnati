'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calculator } from 'lucide-react';
import type {
  PaymentMethodType,
  RateComparisonResponse,
  ShippingZoneDto,
} from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function RatesPage() {
  const { dict, locale } = useLocale();
  const [activeTab, setActiveTab] = useState('compare');
  const [zones, setZones] = useState<ShippingZoneDto[]>([]);

  const [originCity, setOriginCity] = useState('الرياض');
  const [destinationCity, setDestinationCity] = useState('جدة');
  const [actualWeightKg, setActualWeightKg] = useState('3.5');
  const [lengthCm, setLengthCm] = useState('30');
  const [widthCm, setWidthCm] = useState('20');
  const [heightCm, setHeightCm] = useState('15');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('PREPAID');
  const [codAmount, setCodAmount] = useState('0');

  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RateComparisonResponse | null>(null);

  useEffect(() => {
    void apiFetch<ShippingZoneDto[]>('/rates/zones')
      .then(setZones)
      .catch(() => undefined);
  }, []);

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalculating(true);
    setError(null);
    try {
      const res = await apiFetch<RateComparisonResponse>('/rates/quote', {
        method: 'POST',
        body: JSON.stringify({
          originCity,
          destinationCity,
          actualWeightKg,
          lengthCm: lengthCm || undefined,
          widthCm: widthCm || undefined,
          heightCm: heightCm || undefined,
          paymentMethod,
          codAmount: paymentMethod === 'COD' ? codAmount : '0',
        }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setCalculating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.ratesPage.title}
        description={dict.ratesPage.subtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.ratesPage.title },
        ]}
      />

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'compare',
            label: dict.ratesPage.compareTab,
            content: (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calculator className="h-4 w-4 text-[var(--shn-primary)]" />
                      <span>{dict.ratesPage.calculateBtn}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCalculate} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <FormField label={dict.ratesPage.originCityLabel} htmlFor="rt-orig" required>
                          <Input
                            id="rt-orig"
                            value={originCity}
                            onChange={(e) => setOriginCity(e.target.value)}
                            required
                          />
                        </FormField>
                        <FormField label={dict.ratesPage.destCityLabel} htmlFor="rt-dest" required>
                          <Input
                            id="rt-dest"
                            value={destinationCity}
                            onChange={(e) => setDestinationCity(e.target.value)}
                            required
                          />
                        </FormField>
                        <FormField label={dict.ratesPage.weightLabel} htmlFor="rt-weight" required>
                          <Input
                            id="rt-weight"
                            dir="ltr"
                            value={actualWeightKg}
                            onChange={(e) => setActualWeightKg(e.target.value)}
                            required
                          />
                        </FormField>
                        <FormField label={dict.ordersPage.paymentMethodLabel} htmlFor="rt-pay">
                          <Select
                            id="rt-pay"
                            value={paymentMethod}
                            onChange={(e) =>
                              setPaymentMethod(e.target.value as PaymentMethodType)
                            }
                            options={[
                              { value: 'PREPAID', label: 'PREPAID' },
                              { value: 'COD', label: 'COD' },
                            ]}
                          />
                        </FormField>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-4">
                        <FormField label={dict.ratesPage.dimensionsLabel} htmlFor="rt-l">
                          <Input
                            id="rt-l"
                            dir="ltr"
                            placeholder="L"
                            value={lengthCm}
                            onChange={(e) => setLengthCm(e.target.value)}
                          />
                        </FormField>
                        <FormField label="W (cm)" htmlFor="rt-w">
                          <Input
                            id="rt-w"
                            dir="ltr"
                            placeholder="W"
                            value={widthCm}
                            onChange={(e) => setWidthCm(e.target.value)}
                          />
                        </FormField>
                        <FormField label="H (cm)" htmlFor="rt-h">
                          <Input
                            id="rt-h"
                            dir="ltr"
                            placeholder="H"
                            value={heightCm}
                            onChange={(e) => setHeightCm(e.target.value)}
                          />
                        </FormField>
                        {paymentMethod === 'COD' ? (
                          <FormField label={dict.ratesPage.codAmountLabel} htmlFor="rt-cod">
                            <Input
                              id="rt-cod"
                              dir="ltr"
                              value={codAmount}
                              onChange={(e) => setCodAmount(e.target.value)}
                            />
                          </FormField>
                        ) : null}
                      </div>

                      <Button type="submit" variant="primary" loading={calculating}>
                        {dict.ratesPage.calculateBtn}
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                {error ? <Alert variant="danger">{error}</Alert> : null}

                {result ? (
                  <div className="space-y-4">
                    <Alert variant="warning">{dict.ratesPage.demoDisclaimer}</Alert>

                    {result.quotes.length === 0 ? (
                      <EmptyState title={dict.common.noData} description={dict.ratesPage.subtitle} />
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{dict.carriersPage.title}</TableHead>
                            <TableHead>{dict.ratesPage.basePriceLabel}</TableHead>
                            <TableHead>{dict.ratesPage.additionalLabel}</TableHead>
                            <TableHead>{dict.ratesPage.vatLabel}</TableHead>
                            <TableHead>{dict.ratesPage.totalLabel}</TableHead>
                            <TableHead>{dict.ratesPage.etaLabel}</TableHead>
                            <TableHead>{dict.ratesPage.sourceLabel}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {result.quotes.map((q) => (
                            <TableRow key={q.id}>
                              <TableCell>
                                <div className="space-y-1">
                                  <Link
                                    href={`/dashboard/rates/${q.id}`}
                                    className="font-semibold text-[var(--shn-primary)] hover:underline"
                                  >
                                    {locale === 'ar' ? q.carrierNameAr : q.carrierNameEn}
                                  </Link>
                                  <div className="flex flex-wrap gap-1">
                                    {q.isDemo ? <Badge variant="warning">DEMO</Badge> : null}
                                    {q.id === result.cheapestQuoteId ? (
                                      <Badge variant="success">{dict.ratesPage.cheapestBadge}</Badge>
                                    ) : null}
                                    {q.id === result.fastestQuoteId ? (
                                      <Badge variant="info">{dict.ratesPage.fastestBadge}</Badge>
                                    ) : null}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="tabular-nums">{q.basePrice}</TableCell>
                              <TableCell className="tabular-nums">{q.additionalCharges}</TableCell>
                              <TableCell className="tabular-nums">{q.vatAmount}</TableCell>
                              <TableCell className="tabular-nums font-bold">
                                {q.totalPrice} {q.currency}
                              </TableCell>
                              <TableCell className="tabular-nums text-xs">
                                {q.estimatedDaysMin !== null
                                  ? `${q.estimatedDaysMin}-${q.estimatedDaysMax ?? q.estimatedDaysMin} d`
                                  : '—'}
                              </TableCell>
                              <TableCell>
                                <Badge variant="neutral">{q.source}</Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}

                    {result.failedCarriers.length > 0 ? (
                      <Alert variant="info">
                        {result.failedCarriers
                          .map((f) => `${f.carrierCode}: ${f.reason}`)
                          .join(' | ')}
                      </Alert>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ),
          },
          {
            id: 'zones',
            label: dict.ratesPage.zonesTab,
            content: (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>{dict.merchantMgmt.nameLabel}</TableHead>
                    <TableHead>Cities</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {zones.map((z) => (
                    <TableRow key={z.id}>
                      <TableCell className="font-mono text-xs font-semibold">{z.code}</TableCell>
                      <TableCell>{locale === 'ar' ? z.nameAr : z.nameEn}</TableCell>
                      <TableCell className="text-xs text-[var(--shn-ink-secondary)]">
                        {Array.isArray(z.cities) ? z.cities.join(', ') : ''}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ),
          },
        ]}
      />
    </div>
  );
}
