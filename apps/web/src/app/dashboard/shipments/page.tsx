'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Package, Plus, RefreshCw, Search } from 'lucide-react';
import type { PaginatedResponse, ShipmentDto, ShipmentStatusType } from '@shahnati/shared';
import { SimpleBarChart } from '@/components/charts/AnalyticsCharts';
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
  Input,
  PageHeader,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

const SHIPMENT_STATUSES: ShipmentStatusType[] = [
  'DRAFT',
  'PENDING_BOOKING',
  'BOOKING',
  'BOOKED',
  'BOOKING_UNKNOWN',
  'LABEL_PENDING',
  'LABEL_READY',
  'FAILED',
  'CANCEL_PENDING',
  'CANCELLED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERY_FAILED',
  'DELIVERED',
  'RETURNED',
];

function getStatusVariant(
  status: ShipmentStatusType,
): 'success' | 'warning' | 'danger' | 'info' {
  switch (status) {
    case 'LABEL_READY':
    case 'BOOKED':
    case 'DELIVERED':
      return 'success';
    case 'FAILED':
    case 'CANCELLED':
    case 'DELIVERY_FAILED':
      return 'danger';
    case 'BOOKING_UNKNOWN':
    case 'CANCEL_PENDING':
    case 'PENDING_BOOKING':
    case 'LABEL_PENDING':
    case 'BOOKING':
      return 'warning';
    default:
      return 'info';
  }
}

export default function ShipmentsListPage() {
  const { dict, locale } = useLocale();
  const t = dict.shipmentsPage;

  const [shipments, setShipments] = useState<ShipmentDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const initialStatus = params.get('status');
    if (initialStatus && SHIPMENT_STATUSES.includes(initialStatus as ShipmentStatusType)) {
      setStatusFilter(initialStatus);
    }
  }, []);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);

      const res = await apiFetch<PaginatedResponse<ShipmentDto>>(
        `/shipments?${params.toString()}`,
      );
      setShipments(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shipments');
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, statusFilter]);

  useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  const handleSyncOrders = async () => {
    setSyncing(true);
    setSyncNotice(null);
    setError(null);
    try {
      await apiFetch('/orders/sync', { method: 'POST' });
      setSyncNotice(
        locale === 'ar' ? 'تمت مزامنة الطلبات بنجاح.' : 'Orders synced successfully.',
      );
      await loadShipments();
    } catch {
      setSyncNotice(
        locale === 'ar'
          ? 'تتم مزامنة الطلبات تلقائياً عبر ربط المتجر.'
          : 'Order sync is handled automatically via store integration.',
      );
    } finally {
      setSyncing(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.title}
        description={t.subtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!shipments.length}
              onClick={() => {
                if (!shipments.length) return;
                const headers = ['رقم الشحنة', 'رقم التتبع', 'الحالة', 'الناقل', 'التكلفة', 'العملة', 'تاريخ الإنشاء'];
                const rows = shipments.map((item) => [
                  item.internalShipmentNumber,
                  item.trackingNumber ?? '',
                  item.shipmentStatus,
                  item.carrier?.nameAr || item.carrier?.nameEn || '',
                  item.shippingCost,
                  item.currency,
                  item.createdAt,
                ]);
                const csv =
                  '\uFEFF' +
                  [headers, ...rows]
                    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
                    .join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `shipments-${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download className="h-4 w-4" />
              <span>تصدير CSV</span>
            </Button>
            <Button variant="outline" size="sm" onClick={handleSyncOrders} disabled={syncing}>
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{t.syncOrdersBtn}</span>
            </Button>
            <Link href="/dashboard/shipments/new">
              <Button>
                <Plus className="h-4 w-4" />
                {t.createBtn}
              </Button>
            </Link>
          </div>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}
      {syncNotice ? <Alert variant="info">{syncNotice}</Alert> : null}

      {shipments.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {locale === 'ar' ? 'توزيع حالات الشحنات' : 'Shipments by Status'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleBarChart
              emptyLabel={dict.common.noData}
              data={Object.entries(
                shipments.reduce<Record<string, number>>((acc, s) => {
                  acc[s.shipmentStatus] = (acc[s.shipmentStatus] ?? 0) + 1;
                  return acc;
                }, {}),
              ).map(([status, count]) => ({
                label: t.statusLabels[status] ?? status,
                value: count,
              }))}
            />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* Interactive Status Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--shn-border)] pb-3">
            {(['', 'DRAFT', 'BOOKED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELIVERY_FAILED', 'CANCELLED'] as const).map(
              (st) => {
                const active = statusFilter === st;
                const label = st === '' ? t.allStatuses : (t.statusLabels[st] ?? st);
                return (
                  <button
                    key={st || 'ALL'}
                    type="button"
                    onClick={() => {
                      setStatusFilter(st);
                      setPage(1);
                    }}
                    className={`rounded-[var(--shn-radius-md)] px-3.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[var(--shn-primary)] text-[var(--shn-ink-inverse)] shadow-[var(--shn-shadow-xs)]'
                        : 'bg-[var(--shn-bg-canvas)] text-[var(--shn-ink-secondary)] hover:bg-[var(--shn-bg-subtle)] hover:text-[var(--shn-ink-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              },
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute top-3 start-3 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t.searchPlaceholder}
                className="ps-9"
              />
            </div>
            <div className="w-full sm:w-56">
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: '', label: t.allStatuses },
                  ...SHIPMENT_STATUSES.map((s) => ({
                    value: s,
                    label: t.statusLabels[s] ?? s,
                  })),
                ]}
              />
            </div>
            <div className="w-full sm:w-32">
              <Select
                value={String(limit)}
                onChange={(e) => {
                  setLimit(Number(e.target.value) || 10);
                  setPage(1);
                }}
                options={[
                  { value: '10', label: `10 ${t.pageSizeLabel}` },
                  { value: '25', label: `25 ${t.pageSizeLabel}` },
                  { value: '50', label: `50 ${t.pageSizeLabel}` },
                ]}
              />
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">...</div>
          ) : shipments.length === 0 ? (
            <EmptyState
              icon={<Package className="h-8 w-8 text-slate-400" />}
              title={t.noShipments}
              description={t.subtitle}
              actions={
                <Link href="/dashboard/shipments/new">
                  <Button size="sm">{t.createBtn}</Button>
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>{t.trackingNumber}</TableHead>
                    <TableHead>{t.carrier}</TableHead>
                    <TableHead>{t.customerAddress}</TableHead>
                    <TableHead>{t.status}</TableHead>
                    <TableHead>{t.labelStatus}</TableHead>
                    <TableHead>{t.totalPrice}</TableHead>
                    <TableHead>{t.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shipments.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-xs">
                        {s.internalShipmentNumber}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {s.trackingNumber ?? '—'}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            {s.carrier
                              ? locale === 'ar'
                                ? s.carrier.nameAr
                                : s.carrier.nameEn
                              : s.carrierId}
                          </span>
                          {s.isDemo ? (
                            <Badge variant="warning">{t.demoBadge}</Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-[var(--shn-ink-secondary)]">
                        {s.deliveryAddress ? (
                          <div>
                            <p className="font-medium text-[var(--shn-ink-primary)]">
                              {s.deliveryAddress.contactName}
                            </p>
                            <p className="text-[var(--shn-ink-muted)]">
                              {s.deliveryAddress.city}
                            </p>
                          </div>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(s.shipmentStatus)}>
                          {t.statusLabels[s.shipmentStatus] ?? s.shipmentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {s.label ? (
                          <Badge
                            variant={
                              s.label.status === 'READY'
                                ? 'success'
                                : s.label.status === 'FAILED'
                                  ? 'danger'
                                  : 'warning'
                            }
                          >
                            {s.label.status} ({s.label.labelFormat})
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {s.shippingCost} {s.currency}
                      </TableCell>
                      <TableCell>
                        <Link href={`/dashboard/shipments/${s.id}`}>
                          <Button size="sm" variant="outline">
                            {t.viewBtn}
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {totalPages > 1 ? (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-500">
                {page} / {totalPages} ({total})
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  &larr;
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  &rarr;
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
