'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Upload } from 'lucide-react';
import type { OrderDto, PaginatedResponse, PaymentMethodType } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  FormField,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function OrdersPage() {
  const { dict } = useLocale();
  const { notify } = useToast();

  const [data, setData] = useState<PaginatedResponse<OrderDto> | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('PREPAID');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('100.00');
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(paymentFilter ? { paymentMethod: paymentFilter } : {}),
      });
      const res = await apiFetch<PaginatedResponse<OrderDto>>(`/orders?${qs.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError, page, paymentFilter, search, statusFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({
          orderNumber,
          paymentMethod,
          customer: {
            name: customerName,
            phone: customerPhone,
          },
          items: [
            {
              name: itemName,
              quantity: Number(quantity),
              unitPrice,
            },
          ],
        }),
      });
      setCreateOpen(false);
      setOrderNumber('');
      setCustomerName('');
      setCustomerPhone('');
      setItemName('');
      notify({ title: dict.ordersPage.createBtn, type: 'success' });
      await loadOrders();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.ordersPage.title}
        description={dict.ordersPage.subtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.ordersPage.title },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/orders/import">
              <Button variant="outline">
                <Upload className="h-4 w-4" />
                <span>{dict.ordersPage.importBtn}</span>
              </Button>
            </Link>
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>{dict.ordersPage.createBtn}</span>
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="w-full max-w-xs">
          <Input
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder={dict.merchantMgmt.searchPlaceholder}
          />
        </div>
        <div className="w-44">
          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            options={[
              { value: '', label: dict.admin.allStatuses },
              { value: 'PENDING', label: 'PENDING' },
              { value: 'CONFIRMED', label: 'CONFIRMED' },
              { value: 'PROCESSING', label: 'PROCESSING' },
              { value: 'READY_FOR_SHIPPING', label: 'READY_FOR_SHIPPING' },
              { value: 'CANCELLED', label: 'CANCELLED' },
            ]}
          />
        </div>
        <div className="w-40">
          <Select
            value={paymentFilter}
            onChange={(e) => {
              setPage(1);
              setPaymentFilter(e.target.value);
            }}
            options={[
              { value: '', label: dict.ordersPage.paymentMethodLabel },
              { value: 'PREPAID', label: 'PREPAID' },
              { value: 'COD', label: 'COD' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : !data || data.items.length === 0 ? (
        <EmptyState title={dict.common.noData} description={dict.ordersPage.subtitle} />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.ordersPage.orderNumberLabel}</TableHead>
                <TableHead>{dict.ordersPage.customerNameLabel}</TableHead>
                <TableHead>{dict.ordersPage.paymentMethodLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
                <TableHead>{dict.ordersPage.totalLabel}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="tabular-nums font-semibold">
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      className="text-[var(--shn-primary)] hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="text-sm font-medium">{order.customer?.name ?? '—'}</p>
                      <p dir="ltr" className="text-xs text-[var(--shn-ink-muted)]">
                        {order.customer?.phone ?? ''}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="neutral">{order.paymentMethod}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        order.status === 'CANCELLED'
                          ? 'danger'
                          : order.status === 'READY_FOR_SHIPPING'
                            ? 'success'
                            : 'info'
                      }
                      dot
                    >
                      {order.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums font-semibold">
                    {order.totalAmount} {order.currency}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={dict.ordersPage.createBtn}
        closeLabel={dict.common.close}
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <FormField label={dict.ordersPage.orderNumberLabel} htmlFor="ord-num" required>
            <Input
              id="ord-num"
              dir="ltr"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              required
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={dict.ordersPage.customerNameLabel} htmlFor="ord-cname" required>
              <Input
                id="ord-cname"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
              />
            </FormField>
            <FormField label={dict.ordersPage.customerPhoneLabel} htmlFor="ord-cphone" required>
              <Input
                id="ord-cphone"
                dir="ltr"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                required
              />
            </FormField>
          </div>
          <FormField label={dict.ordersPage.paymentMethodLabel} htmlFor="ord-pay" required>
            <Select
              id="ord-pay"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodType)}
              options={[
                { value: 'PREPAID', label: 'PREPAID' },
                { value: 'COD', label: 'COD' },
              ]}
            />
          </FormField>
          <FormField label={dict.ordersPage.itemNameLabel} htmlFor="ord-item" required>
            <Input
              id="ord-item"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              required
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label={dict.ordersPage.qtyLabel} htmlFor="ord-qty" required>
              <Input
                id="ord-qty"
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </FormField>
            <FormField label={dict.ordersPage.unitPriceLabel} htmlFor="ord-price" required>
              <Input
                id="ord-price"
                dir="ltr"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                required
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {dict.common.save}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
