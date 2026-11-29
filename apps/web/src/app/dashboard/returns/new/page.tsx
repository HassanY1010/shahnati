'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import type { PaginatedResponse, ReturnRequestDto, ShipmentDto } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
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

interface ShipmentItemWithDetail extends ShipmentDto {
  items?: Array<{ id: string; name: string; sku: string | null; quantity: number }>;
}

export default function NewReturnPage() {
  const { dict } = useLocale();
  const t = dict.returnsPage;
  const router = useRouter();

  const [shipments, setShipments] = useState<ShipmentDto[]>([]);
  const [selectedShipmentId, setSelectedShipmentId] = useState('');
  const [shipmentDetail, setShipmentDetail] = useState<ShipmentItemWithDetail | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiFetch<PaginatedResponse<ShipmentDto>>('/shipments?limit=50');
        setShipments(res.items ?? []);
      } catch {
        // Ignore initial load errors
      }
    })();
  }, []);

  const handleShipmentChange = async (shipmentId: string) => {
    setSelectedShipmentId(shipmentId);
    setShipmentDetail(null);
    setQuantities({});
    if (!shipmentId) return;
    try {
      const detail = await apiFetch<ShipmentItemWithDetail>(`/shipments/${shipmentId}`);
      setShipmentDetail(detail);
      const initialQty: Record<string, number> = {};
      for (const item of detail.items ?? []) {
        initialQty[item.id] = item.quantity;
      }
      setQuantities(initialQty);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shipment items');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShipmentId || !shipmentDetail || submitting) return;

    const items = (shipmentDetail.items ?? [])
      .filter((it) => (quantities[it.id] ?? 0) > 0)
      .map((it) => ({
        shipmentItemId: it.id,
        quantity: quantities[it.id] ?? 1,
      }));

    if (items.length === 0) {
      setError('Select at least one item with quantity >= 1');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `ret-${Date.now()}`;

      const created = await apiFetch<ReturnRequestDto>('/returns', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey },
        body: JSON.stringify({
          shipmentId: selectedShipmentId,
          reason: reason.trim(),
          customerNotes: customerNotes.trim() || undefined,
          items,
        }),
      });
      router.push(`/dashboard/returns/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create return request');
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.newTitle}
        description={t.newSubtitle}
        actions={
          <Link href="/dashboard/returns">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              {t.backToList}
            </Button>
          </Link>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t.selectShipment}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField label={t.selectShipment} required>
              <Select
                value={selectedShipmentId}
                onChange={(e) => void handleShipmentChange(e.target.value)}
                options={[
                  { value: '', label: t.selectShipmentPlaceholder },
                  ...shipments.map((s) => ({
                    value: s.id,
                    label: `${s.internalShipmentNumber} (${s.shipmentStatus})`,
                  })),
                ]}
              />
            </FormField>
            <FormField label={t.reasonLabel} required>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </FormField>
            <FormField label={t.customerNotesLabel}>
              <Input
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
              />
            </FormField>
          </CardContent>
        </Card>

        {shipmentDetail?.items?.length ? (
          <Card>
            <CardHeader>
              <CardTitle>{t.itemsToReturnTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {shipmentDetail.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border rounded-lg p-3"
                >
                  <div>
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      SKU: {item.sku ?? '—'} | Max: {item.quantity}
                    </p>
                  </div>
                  <div className="w-28">
                    <Input
                      type="number"
                      min={0}
                      max={item.quantity}
                      value={quantities[item.id] ?? 0}
                      onChange={(e) =>
                        setQuantities((prev) => ({
                          ...prev,
                          [item.id]: Math.max(0, Math.min(item.quantity, Number(e.target.value))),
                        }))
                      }
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={submitting || !selectedShipmentId || !reason.trim()}
          >
            {submitting ? t.creatingBtn : t.submitCreateBtn}
          </Button>
        </div>
      </form>
    </div>
  );
}
