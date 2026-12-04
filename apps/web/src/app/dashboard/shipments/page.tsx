'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpDown,
  ChevronDown,
  Columns3,
  Download,
  Filter,
  Package,
  Plus,
  RefreshCw,
  Search,
  Upload,
} from 'lucide-react';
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
import { CreateShipmentModal } from '@/components/shipments/CreateShipmentModal';
import {
  SyncOrderModal,
  UploadOrdersModal,
} from '@/components/shipments/ShipmentActionModals';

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
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadMenuOpen, setUploadMenuOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [uploadModalMode, setUploadModalMode] = useState<'standard' | 'salla' | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'internalShipmentNumber' | 'warehouse' | 'customerName' | 'phone' | 'createdAt' | 'paymentType'>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    internalShipmentNumber: true,
    errors: true,
    warehouse: true,
    customerName: true,
    customerAddress: true,
    customerCity: true,
    customerPhone: true,
    shortAddress: true,
    createdAt: true,
    packagesCount: true,
    paymentType: true,
    status: true,
    label: true,
    cost: true,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const initialStatus = params.get('status');
    if (initialStatus && SHIPMENT_STATUSES.includes(initialStatus as ShipmentStatusType)) {
      setStatusFilter(initialStatus);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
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
  }, [page, limit, debouncedSearch, statusFilter]);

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
        title={locale === 'ar' ? 'الشحنات' : 'Shipments'}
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
            <Button variant="outline" size="sm" onClick={() => setSyncModalOpen(true)} disabled={syncing}>
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{t.syncOrdersBtn}</span>
            </Button>
            <div className="relative">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setUploadMenuOpen((prev) => !prev)}
              >
                <Upload className="h-4 w-4" />
                <span>{locale === 'ar' ? 'رفع طلبات' : 'Upload Orders'}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
              {uploadMenuOpen ? (
                <div className="absolute end-0 z-30 mt-2 w-48 rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] py-1 shadow-[var(--shn-shadow-md)]">
                  <button
                    type="button"
                    onClick={() => {
                      setUploadMenuOpen(false);
                      setUploadModalMode('standard');
                    }}
                    className="block w-full px-4 py-2 text-start text-sm text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]"
                  >
                    {locale === 'ar' ? 'رفع طلبات' : 'Upload Orders'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadMenuOpen(false);
                      setUploadModalMode('salla');
                    }}
                    className="block w-full px-4 py-2 text-start text-sm text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]"
                  >
                    {locale === 'ar' ? 'رفع طلبات سلة' : 'Upload Salla Orders'}
                  </button>
                </div>
              ) : null}
            </div>
            <Button onClick={() => setCreateModalOpen(true)}>
              <Plus className="h-4 w-4" />
              {t.createBtn}
            </Button>
          </div>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}
      {syncNotice ? <Alert variant="info">{syncNotice}</Alert> : null}

      <Card>
        <CardContent className="pt-6 space-y-4">
          {/* Interactive Status Tabs (Pill Bar with Counts) */}
          <div className="flex flex-nowrap items-center gap-1 overflow-x-auto rounded-full border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-1.5">
            {([
              { key: '', label: locale === 'ar' ? 'جميع الطلبات' : t.allStatuses },
              { key: 'DRAFT', label: locale === 'ar' ? 'قيد التنفيذ' : (t.statusLabels.DRAFT ?? 'DRAFT') },
              { key: 'PENDING_BOOKING', label: locale === 'ar' ? 'في انتظار المستلم' : (t.statusLabels.PENDING_BOOKING ?? 'PENDING_BOOKING') },
              { key: 'IN_TRANSIT', label: locale === 'ar' ? 'جاري شحنها' : (t.statusLabels.IN_TRANSIT ?? 'IN_TRANSIT') },
              { key: 'DELIVERED', label: locale === 'ar' ? 'تم توصيلها' : (t.statusLabels.DELIVERED ?? 'DELIVERED') },
              { key: 'RETURNED', label: locale === 'ar' ? 'مرتجعات' : (t.statusLabels.RETURNED ?? 'RETURNED') },
              { key: 'DELIVERY_FAILED', label: locale === 'ar' ? 'المرفوضة' : (t.statusLabels.DELIVERY_FAILED ?? 'DELIVERY_FAILED') },
              { key: 'BOOKING_UNKNOWN', label: locale === 'ar' ? 'المعلقة' : (t.statusLabels.BOOKING_UNKNOWN ?? 'BOOKING_UNKNOWN') },
              { key: 'CANCELLED', label: locale === 'ar' ? 'الملغاة' : (t.statusLabels.CANCELLED ?? 'CANCELLED') },
            ] as const).map(({ key: st, label }) => {
              const active = statusFilter === st;
              const count =
                st === ''
                  ? total
                  : shipments.filter((item) => item.shipmentStatus === st).length;
              return (
                <button
                  key={st || 'ALL'}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--shn-primary)] text-[var(--shn-ink-inverse)] shadow-[var(--shn-shadow-xs)]'
                      : 'text-[var(--shn-ink-secondary)] hover:bg-[var(--shn-bg-surface)] hover:text-[var(--shn-ink-primary)]'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--shn-bg-subtle)] text-[var(--shn-ink-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 absolute top-3.5 start-3.5 text-[var(--shn-ink-muted)]" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t.searchPlaceholder}
                className="ps-10"
              />
            </div>

            <div className="relative">
              <Button
                variant="outline"
                onClick={() => setFilterOpen((prev) => !prev)}
              >
                <Filter className="h-4 w-4" />
                <span>{locale === 'ar' ? 'تصفية' : 'Filter'}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
              {filterOpen ? (
                <div className="absolute end-0 z-30 mt-2 w-60 rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-3 shadow-[var(--shn-shadow-md)]">
                  <Select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                      setFilterOpen(false);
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
              ) : null}
            </div>

            <div className="relative">
              <Button
                variant="outline"
                onClick={() => setColumnsMenuOpen((prev) => !prev)}
              >
                <Columns3 className="h-4 w-4" />
                <span>{locale === 'ar' ? 'إظهار الأعمدة' : 'Show Columns'}</span>
              </Button>
              {columnsMenuOpen ? (
                <div className="absolute end-0 z-30 mt-2 w-56 rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-2 shadow-[var(--shn-shadow-md)] space-y-1">
                  {[
                    { key: 'internalShipmentNumber', label: locale === 'ar' ? 'رقم الطلب' : 'Order #' },
                    { key: 'errors', label: locale === 'ar' ? 'الأخطاء' : 'Errors' },
                    { key: 'warehouse', label: locale === 'ar' ? 'اسم المستودع' : 'Warehouse' },
                    { key: 'customerName', label: locale === 'ar' ? 'اسم العميل' : 'Customer' },
                    { key: 'customerAddress', label: locale === 'ar' ? 'عنوان العميل' : 'Address' },
                    { key: 'customerCity', label: locale === 'ar' ? 'مدينة العميل' : 'City' },
                    { key: 'customerPhone', label: locale === 'ar' ? 'هاتف العميل' : 'Phone' },
                    { key: 'shortAddress', label: locale === 'ar' ? 'العنوان المختصر' : 'Short Address' },
                    { key: 'createdAt', label: locale === 'ar' ? 'تاريخ الطلب' : 'Date' },
                    { key: 'packagesCount', label: locale === 'ar' ? 'عدد الطرود' : 'Packages' },
                    { key: 'paymentType', label: locale === 'ar' ? 'طريقة الدفع' : 'Payment' },
                    { key: 'status', label: t.status },
                    { key: 'label', label: t.labelStatus },
                    { key: 'cost', label: t.totalPrice },
                  ].map((col) => (
                    <label
                      key={col.key}
                      className="flex cursor-pointer items-center gap-2 rounded-[var(--shn-radius-sm)] px-2 py-1.5 text-xs font-medium text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]"
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns[col.key] ?? true}
                        onChange={(e) =>
                          setVisibleColumns((prev) => ({
                            ...prev,
                            [col.key]: e.target.checked,
                          }))
                        }
                        className="h-3.5 w-3.5 rounded border-[var(--shn-border-strong)] accent-[var(--shn-primary)]"
                      />
                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        aria-label={locale === 'ar' ? 'تحديد الكل' : 'Select all'}
                        checked={shipments.length > 0 && selectedIds.length === shipments.length}
                        onChange={(e) =>
                          setSelectedIds(e.target.checked ? shipments.map((s) => s.id) : [])
                        }
                        className="h-4 w-4 rounded border-[var(--shn-border-strong)] accent-[var(--shn-primary)]"
                      />
                    </TableHead>
                    {visibleColumns.internalShipmentNumber ? (
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => {
                            setSortDir((d) => (sortBy === 'internalShipmentNumber' && d === 'asc' ? 'desc' : 'asc'));
                            setSortBy('internalShipmentNumber');
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:text-[var(--shn-primary)]"
                        >
                          <span>{locale === 'ar' ? 'رقم الطلب' : 'Order #'}</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </TableHead>
                    ) : null}
                    {visibleColumns.errors ? (
                      <TableHead>{locale === 'ar' ? 'الأخطاء' : 'Errors'}</TableHead>
                    ) : null}
                    {visibleColumns.warehouse ? (
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => {
                            setSortDir((d) => (sortBy === 'warehouse' && d === 'asc' ? 'desc' : 'asc'));
                            setSortBy('warehouse');
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:text-[var(--shn-primary)]"
                        >
                          <span>{locale === 'ar' ? 'اسم المستودع' : 'Warehouse'}</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </TableHead>
                    ) : null}
                    {visibleColumns.customerName ? (
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => {
                            setSortDir((d) => (sortBy === 'customerName' && d === 'asc' ? 'desc' : 'asc'));
                            setSortBy('customerName');
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:text-[var(--shn-primary)]"
                        >
                          <span>{locale === 'ar' ? 'اسم العميل' : 'Customer'}</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </TableHead>
                    ) : null}
                    {visibleColumns.customerAddress ? (
                      <TableHead>{locale === 'ar' ? 'عنوان العميل' : 'Address'}</TableHead>
                    ) : null}
                    {visibleColumns.customerCity ? (
                      <TableHead>{locale === 'ar' ? 'مدينة العميل' : 'City'}</TableHead>
                    ) : null}
                    {visibleColumns.customerPhone ? (
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => {
                            setSortDir((d) => (sortBy === 'phone' && d === 'asc' ? 'desc' : 'asc'));
                            setSortBy('phone');
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:text-[var(--shn-primary)]"
                        >
                          <span>{locale === 'ar' ? 'هاتف العميل' : 'Phone'}</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </TableHead>
                    ) : null}
                    {visibleColumns.shortAddress ? (
                      <TableHead>{locale === 'ar' ? 'العنوان المختصر' : 'Short Address'}</TableHead>
                    ) : null}
                    {visibleColumns.createdAt ? (
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => {
                            setSortDir((d) => (sortBy === 'createdAt' && d === 'asc' ? 'desc' : 'asc'));
                            setSortBy('createdAt');
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:text-[var(--shn-primary)]"
                        >
                          <span>{locale === 'ar' ? 'تاريخ الطلب' : 'Date'}</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </TableHead>
                    ) : null}
                    {visibleColumns.packagesCount ? (
                      <TableHead>{locale === 'ar' ? 'عدد الطرود' : 'Packages'}</TableHead>
                    ) : null}
                    {visibleColumns.paymentType ? (
                      <TableHead>
                        <button
                          type="button"
                          onClick={() => {
                            setSortDir((d) => (sortBy === 'paymentType' && d === 'asc' ? 'desc' : 'asc'));
                            setSortBy('paymentType');
                          }}
                          className="inline-flex items-center gap-1 font-semibold hover:text-[var(--shn-primary)]"
                        >
                          <span>{locale === 'ar' ? 'طريقة الدفع' : 'Payment'}</span>
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      </TableHead>
                    ) : null}
                    {visibleColumns.status ? <TableHead>{t.status}</TableHead> : null}
                    {visibleColumns.label ? <TableHead>{t.labelStatus}</TableHead> : null}
                    {visibleColumns.cost ? <TableHead>{t.totalPrice}</TableHead> : null}
                    <TableHead>{t.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={16} className="py-10 text-center text-sm text-[var(--shn-ink-muted)]">
                        ...
                      </TableCell>
                    </TableRow>
                  ) : shipments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={16} className="py-12">
                        <EmptyState
                          icon={<Package className="h-8 w-8 text-[var(--shn-ink-muted)]" />}
                          title={t.noShipments}
                          description={t.subtitle}
                          actions={
                            <Button size="sm" onClick={() => setCreateModalOpen(true)}>
                              {t.createBtn}
                            </Button>
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    [...shipments]
                    .sort((a, b) => {
                      const dir = sortDir === 'asc' ? 1 : -1;
                      if (sortBy === 'internalShipmentNumber') {
                        return a.internalShipmentNumber.localeCompare(b.internalShipmentNumber) * dir;
                      }
                      if (sortBy === 'warehouse') {
                        return (a.pickupAddress?.contactName ?? '').localeCompare(b.pickupAddress?.contactName ?? '') * dir;
                      }
                      if (sortBy === 'customerName') {
                        return (a.deliveryAddress?.contactName ?? '').localeCompare(b.deliveryAddress?.contactName ?? '') * dir;
                      }
                      if (sortBy === 'phone') {
                        return (a.deliveryAddress?.phone ?? '').localeCompare(b.deliveryAddress?.phone ?? '') * dir;
                      }
                      if (sortBy === 'paymentType') {
                        return String(a.paymentType ?? '').localeCompare(String(b.paymentType ?? '')) * dir;
                      }
                      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
                    })
                    .map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(s.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id),
                            )
                          }
                          className="h-4 w-4 rounded border-[var(--shn-border-strong)] accent-[var(--shn-primary)]"
                        />
                      </TableCell>
                      {visibleColumns.internalShipmentNumber ? (
                        <TableCell className="font-mono text-xs">
                          <div>{s.internalShipmentNumber}</div>
                          {s.trackingNumber ? (
                            <div className="text-[11px] text-[var(--shn-ink-muted)]">{s.trackingNumber}</div>
                          ) : null}
                        </TableCell>
                      ) : null}
                      {visibleColumns.errors ? (
                        <TableCell className="text-xs">
                          {s.shipmentStatus === 'FAILED' || s.shipmentStatus === 'DELIVERY_FAILED' ? (
                            <Badge variant="danger">{t.statusLabels[s.shipmentStatus] ?? s.shipmentStatus}</Badge>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      ) : null}
                      {visibleColumns.warehouse ? (
                        <TableCell className="text-xs text-[var(--shn-ink-primary)]">
                          {s.pickupAddress?.contactName ?? '—'}
                        </TableCell>
                      ) : null}
                      {visibleColumns.customerName ? (
                        <TableCell className="text-xs font-medium text-[var(--shn-ink-primary)]">
                          {s.deliveryAddress?.contactName ?? '—'}
                        </TableCell>
                      ) : null}
                      {visibleColumns.customerAddress ? (
                        <TableCell className="text-xs text-[var(--shn-ink-secondary)]">
                          {s.deliveryAddress?.street ?? '—'}
                        </TableCell>
                      ) : null}
                      {visibleColumns.customerCity ? (
                        <TableCell className="text-xs text-[var(--shn-ink-secondary)]">
                          {s.deliveryAddress?.city ?? '—'}
                        </TableCell>
                      ) : null}
                      {visibleColumns.customerPhone ? (
                        <TableCell className="font-mono text-xs text-[var(--shn-ink-secondary)]">
                          {s.deliveryAddress?.phone ?? '—'}
                        </TableCell>
                      ) : null}
                      {visibleColumns.shortAddress ? (
                        <TableCell className="text-xs text-[var(--shn-ink-muted)]">
                          {s.deliveryAddress?.district ?? '—'}
                        </TableCell>
                      ) : null}
                      {visibleColumns.createdAt ? (
                        <TableCell className="text-xs text-[var(--shn-ink-muted)] tabular-nums">
                          {new Date(s.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US')}
                        </TableCell>
                      ) : null}
                      {visibleColumns.packagesCount ? (
                        <TableCell className="text-xs text-center tabular-nums">1</TableCell>
                      ) : null}
                      {visibleColumns.paymentType ? (
                        <TableCell className="text-xs">
                          {s.paymentType === 'COD'
                            ? locale === 'ar'
                              ? 'دفع عند الاستلام'
                              : 'COD'
                            : locale === 'ar'
                              ? 'مدفوع مسبقاً'
                              : 'Prepaid'}
                        </TableCell>
                      ) : null}
                      {visibleColumns.status ? (
                        <TableCell>
                          <Badge variant={getStatusVariant(s.shipmentStatus)}>
                            {t.statusLabels[s.shipmentStatus] ?? s.shipmentStatus}
                          </Badge>
                        </TableCell>
                      ) : null}
                      {visibleColumns.label ? (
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
                      ) : null}
                      {visibleColumns.cost ? (
                        <TableCell className="font-mono text-sm">
                          {s.shippingCost} {s.currency}
                        </TableCell>
                      ) : null}
                      <TableCell>
                        <Link href={`/dashboard/shipments/${s.id}`}>
                          <Button size="sm" variant="outline">
                            {t.viewBtn}
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                  )}
                </TableBody>
              </Table>
            </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--shn-border)] pt-3">
            <span className="text-xs text-[var(--shn-ink-muted)] tabular-nums">
              {locale === 'ar'
                ? `عرض ${total === 0 ? 0 : (page - 1) * limit + 1} إلى ${Math.min(page * limit, total)} من ${total} نتيجة`
                : `Showing ${total === 0 ? 0 : (page - 1) * limit + 1} to ${Math.min(page * limit, total)} of ${total} results`}
            </span>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--shn-ink-secondary)]">
                {locale === 'ar' ? 'لكل صفحة' : 'Per page'}
              </span>
              <div className="w-20">
                <Select
                  value={String(limit)}
                  onChange={(e) => {
                    setLimit(Number(e.target.value) || 10);
                    setPage(1);
                  }}
                  options={[
                    { value: '10', label: '10' },
                    { value: '25', label: '25' },
                    { value: '50', label: '50' },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                &lsaquo;
              </Button>
              <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-[var(--shn-radius-md)] bg-[var(--shn-primary)] px-2.5 text-xs font-semibold text-white tabular-nums">
                {page}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                &rsaquo;
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <CreateShipmentModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={() => {
          void loadShipments();
        }}
        locale={locale}
      />

      <SyncOrderModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        onSynced={(msg) => {
          setSyncNotice(msg);
          void loadShipments();
        }}
        locale={locale}
      />

      <UploadOrdersModal
        open={uploadModalMode !== null}
        mode={uploadModalMode ?? 'standard'}
        onClose={() => setUploadModalMode(null)}
        onUploaded={(msg) => {
          setSyncNotice(msg);
          void loadShipments();
        }}
        locale={locale}
      />
    </div>
  );
}
