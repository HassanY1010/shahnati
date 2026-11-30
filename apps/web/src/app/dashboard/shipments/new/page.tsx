'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Calculator, Truck } from 'lucide-react';
import type {
  PaymentMethodType,
  RateComparisonResponse,
  ShipmentDto,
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
  FormField,
  Input,
  PageHeader,
  Select,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

interface SimpleOrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  shippingCity: string;
  shippingStreet?: string | null;
  totalAmount: string;
  paymentMethod: PaymentMethodType;
}

export default function NewShipmentPage() {
  const { dict, locale } = useLocale();
  const t = dict.shipmentsPage;
  const router = useRouter();

  const [orders, setOrders] = useState<SimpleOrderItem[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');

  const [pickupContactName, setPickupContactName] = useState('مستودع رسالة');
  const [pickupPhone, setPickupPhone] = useState('+966500000001');
  const [pickupCity, setPickupCity] = useState('الرياض');
  const [pickupStreet, setPickupStreet] = useState('طريق الملك فهد');

  const [deliveryContactName, setDeliveryContactName] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [deliveryCity, setDeliveryCity] = useState('جدة');
  const [deliveryStreet, setDeliveryStreet] = useState('');

  const [quotesResponse, setQuotesResponse] = useState<RateComparisonResponse | null>(null);
  const [selectedQuoteId, setSelectedQuoteId] = useState('');

  const [calculating, setCalculating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<{ items: SimpleOrderItem[] }>('/orders?limit=50');
        setOrders(res.items ?? []);
      } catch {
        // Non-blocking: user sees empty select
      }
    })();
  }, []);

  const handleOrderChange = (orderId: string) => {
    setSelectedOrderId(orderId);
    const found = orders.find((o) => o.id === orderId);
    if (found) {
      setDeliveryContactName(found.customerName ?? '');
      setDeliveryPhone(found.customerPhone ?? '');
      setDeliveryCity(found.shippingCity || 'جدة');
      setDeliveryStreet(found.shippingStreet ?? '');
      setQuotesResponse(null);
      setSelectedQuoteId('');
    }
  };

  const handleCalculateQuotes = async () => {
    setCalculating(true);
    setError(null);
    try {
      const selectedOrder = orders.find((o) => o.id === selectedOrderId);
      const res = await apiFetch<RateComparisonResponse>('/rates/quote', {
        method: 'POST',
        body: JSON.stringify({
          orderId: selectedOrderId || undefined,
          originCity: pickupCity,
          destinationCity: deliveryCity,
          actualWeightKg: '2.5',
          lengthCm: '30',
          widthCm: '20',
          heightCm: '15',
          paymentMethod: selectedOrder?.paymentMethod ?? 'PREPAID',
          codAmount:
            selectedOrder?.paymentMethod === 'COD'
              ? String(selectedOrder.totalAmount)
              : '0',
        }),
      });
      setQuotesResponse(res);
      if (res.quotes.length > 0) {
        setSelectedQuoteId(res.bestBalancedQuoteId ?? res.quotes[0]!.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to calculate quotes');
    } finally {
      setCalculating(false);
    }
  };

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId || !selectedQuoteId || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `ship-${Date.now()}`;

      const created = await apiFetch<ShipmentDto>('/shipments', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({
          orderId: selectedOrderId,
          shippingQuoteId: selectedQuoteId,
          pickupAddress: {
            contactName: pickupContactName,
            phone: pickupPhone,
            city: pickupCity,
            street: pickupStreet || undefined,
          },
          deliveryAddress: {
            contactName: deliveryContactName,
            phone: deliveryPhone,
            city: deliveryCity,
            street: deliveryStreet || undefined,
          },
        }),
      });

      router.push(`/dashboard/shipments/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create shipment');
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.newTitle}
        description={t.newSubtitle}
        actions={
          <Link href="/dashboard/shipments">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              {t.backToList}
            </Button>
          </Link>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <form onSubmit={handleCreateShipment} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t.selectOrder}</CardTitle>
          </CardHeader>
          <CardContent>
            <FormField label={t.selectOrder} required>
              <Select
                value={selectedOrderId}
                onChange={(e) => handleOrderChange(e.target.value)}
                options={[
                  { value: '', label: t.selectOrderPlaceholder },
                  ...orders.map((o) => ({
                    value: o.id,
                    label: `${o.orderNumber} — ${o.customerName} (${o.shippingCity})`,
                  })),
                ]}
              />
            </FormField>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t.pickupAddressSection}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <FormField label={t.nameLabel} required>
                <Input
                  value={pickupContactName}
                  onChange={(e) => setPickupContactName(e.target.value)}
                  required
                />
              </FormField>
              <FormField label={t.phoneLabel} required>
                <Input
                  value={pickupPhone}
                  onChange={(e) => setPickupPhone(e.target.value)}
                  required
                />
              </FormField>
              <FormField label={t.cityLabel} required>
                <Input
                  value={pickupCity}
                  onChange={(e) => setPickupCity(e.target.value)}
                  required
                />
              </FormField>
              <FormField label={t.streetLabel}>
                <Input
                  value={pickupStreet}
                  onChange={(e) => setPickupStreet(e.target.value)}
                />
              </FormField>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.deliveryAddressSection}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <FormField label={t.nameLabel} required>
                <Input
                  value={deliveryContactName}
                  onChange={(e) => setDeliveryContactName(e.target.value)}
                  required
                />
              </FormField>
              <FormField label={t.phoneLabel} required>
                <Input
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                  required
                />
              </FormField>
              <FormField label={t.cityLabel} required>
                <Input
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                  required
                />
              </FormField>
              <FormField label={t.streetLabel}>
                <Input
                  value={deliveryStreet}
                  onChange={(e) => setDeliveryStreet(e.target.value)}
                />
              </FormField>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t.selectQuoteLabel}</CardTitle>
            <Button
              type="button"
              variant="outline"
              disabled={calculating || !pickupCity || !deliveryCity}
              onClick={handleCalculateQuotes}
            >
              <Calculator className="h-4 w-4" />
              {calculating ? t.calculatingQuotes : t.calculateQuotesBtn}
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {quotesResponse?.quotes.map((q) => (
              <label
                key={q.id}
                className={`flex items-center justify-between p-4 rounded-lg border cursor-pointer transition ${
                  selectedQuoteId === q.id
                    ? 'border-blue-600 bg-blue-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shippingQuoteId"
                    value={q.id}
                    checked={selectedQuoteId === q.id}
                    onChange={() => setSelectedQuoteId(q.id)}
                  />
                  <div>
                    <div className="flex items-center gap-2 font-medium">
                      <Truck className="h-4 w-4 text-slate-500" />
                      <span>
                        {locale === 'ar' ? q.carrierNameAr : q.carrierNameEn}
                      </span>
                      {q.isDemo ? (
                        <Badge variant="warning">{t.demoBadge}</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      ETA: {q.estimatedDaysMin}-{q.estimatedDaysMax} d
                    </p>
                  </div>
                </div>
                <div className="text-end font-mono font-semibold">
                  {q.totalPrice} {q.currency}
                </div>
              </label>
            ))}

            <div className="pt-4 flex justify-end">
              <Button
                type="submit"
                disabled={submitting || !selectedOrderId || !selectedQuoteId}
              >
                {submitting ? t.creatingBtn : t.submitCreateBtn}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
