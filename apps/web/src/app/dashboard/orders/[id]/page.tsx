'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import type { OrderDto, OrderStatusType } from '@shahnati/shared';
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
  Modal,
  PageHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  useToast,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { dict } = useLocale();
  const { notify } = useToast();

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<OrderDto>(`/orders/${params.id}`);
      setOrder(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError, params.id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const handleStatusTransition = async (nextStatus: OrderStatusType) => {
    if (!order) return;
    try {
      const updated = await apiFetch<OrderDto>(`/orders/${order.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setOrder(updated);
      notify({ title: nextStatus, type: 'success' });
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    }
  };

  const handleCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setCancelling(true);
    try {
      const updated = await apiFetch<OrderDto>(`/orders/${order.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason }),
      });
      setOrder(updated);
      setCancelOpen(false);
      setCancelReason('');
      notify({ title: dict.ordersPage.cancelBtn, type: 'success' });
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={order ? `${dict.ordersPage.orderNumberLabel}: ${order.orderNumber}` : '...'}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.ordersPage.title, href: '/dashboard/orders' },
          { label: order?.orderNumber ?? '...' },
        ]}
        actions={
          order ? (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={order.status === 'CANCELLED' ? 'danger' : 'info'} dot>
                {order.status}
              </Badge>
              {order.status === 'PENDING' ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleStatusTransition('CONFIRMED')}
                >
                  CONFIRMED
                </Button>
              ) : null}
              {order.status === 'CONFIRMED' ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleStatusTransition('READY_FOR_SHIPPING')}
                >
                  READY_FOR_SHIPPING
                </Button>
              ) : null}
              {order.status !== 'CANCELLED' ? (
                <Button variant="danger" size="sm" onClick={() => setCancelOpen(true)}>
                  {dict.ordersPage.cancelBtn}
                </Button>
              ) : null}
            </div>
          ) : null
        }
      />

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : order ? (
        <div className="space-y-6">
          {order.cancellationReason ? (
            <Alert variant="danger" title={dict.ordersPage.cancelReasonLabel}>
              {order.cancellationReason}
            </Alert>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{dict.ordersPage.customerNameLabel}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                <p className="font-semibold">{order.customer?.name ?? '—'}</p>
                <p dir="ltr" className="text-[var(--shn-ink-secondary)]">
                  {order.customer?.phone ?? '—'}
                </p>
                <p className="text-[var(--shn-ink-muted)]">{order.customer?.city ?? ''}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{dict.ordersPage.totalLabel}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 tabular-nums text-sm">
                <p>
                  {dict.ordersPage.paymentMethodLabel}: <strong>{order.paymentMethod}</strong>
                </p>
                <p>
                  {dict.ordersPage.totalLabel}:{' '}
                  <strong>
                    {order.totalAmount} {order.currency}
                  </strong>
                </p>
              </CardContent>
            </Card>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.ordersPage.itemNameLabel}</TableHead>
                <TableHead>{dict.ordersPage.qtyLabel}</TableHead>
                <TableHead>{dict.ordersPage.unitPriceLabel}</TableHead>
                <TableHead>{dict.ordersPage.totalLabel}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(order.items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="tabular-nums">{item.quantity}</TableCell>
                  <TableCell className="tabular-nums">{item.unitPrice}</TableCell>
                  <TableCell className="tabular-nums font-semibold">{item.totalAmount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={dict.ordersPage.cancelBtn}
        closeLabel={dict.common.close}
      >
        <form onSubmit={handleCancel} className="space-y-4">
          <FormField label={dict.ordersPage.cancelReasonLabel} htmlFor="cancel-reason" required>
            <Textarea
              id="cancel-reason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              minLength={3}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" variant="danger" loading={cancelling}>
              {dict.ordersPage.cancelBtn}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
