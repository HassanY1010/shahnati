'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  FileText,
  Layers,
  Package,
  Truck,
  XCircle,
} from 'lucide-react';
import type { PaginatedResponse, ShipmentDto } from '@shahnati/shared';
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
  Input,
  Select,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth.store';

type PeriodPreset = 'half' | '7d' | '30d' | 'month' | 'custom';

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default function ReportsPage() {
  const { locale } = useLocale();
  const isAr = locale === 'ar';
  const user = useAuthStore((s) => s.user);

  const [period, setPeriod] = useState<PeriodPreset>('30d');
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return toIsoDate(d);
  });
  const [toDate, setToDate] = useState(() => toIsoDate(new Date()));

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const handlePeriodChange = (next: PeriodPreset) => {
    setPeriod(next);
    const now = new Date();
    const start = new Date(now);
    if (next === '7d') start.setDate(now.getDate() - 7);
    else if (next === '30d') start.setDate(now.getDate() - 30);
    else if (next === 'month') start.setDate(1);
    else if (next === 'half') start.setMonth(now.getMonth() - 6);
    if (next !== 'custom') {
      setFromDate(toIsoDate(start));
      setToDate(toIsoDate(now));
    }
  };

  const [summary, setSummary] = useState<{
    groupedRows: Array<{
      shipmentStatus: string;
      paymentType: string;
      isDemo: boolean;
      count: number;
      declaredSum: number;
    }>;
    dailyCounts: Array<{ day: string; count: number }>;
    weekdayCounts: Array<{ dow: number; count: number }>;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{
        groupedRows: Array<{
          shipmentStatus: string;
          paymentType: string;
          isDemo: boolean;
          count: number;
          declaredSum: number;
        }>;
        dailyCounts: Array<{ day: string; count: number }>;
        weekdayCounts: Array<{ dow: number; count: number }>;
      }>(`/analytics/reports-summary?fromDate=${encodeURIComponent(fromDate)}&toDate=${encodeURIComponent(toDate)}`);

      setSummary(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر تحميل بيانات التقارير.'
            : 'Failed to load reports data.',
      );
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, isAr]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const metrics = useMemo(() => {
    const rows = summary?.groupedRows ?? [];
    const countBy = (statuses: string[]) =>
      rows.filter((r) => statuses.includes(r.shipmentStatus)).reduce((s, r) => s + r.count, 0);

    const draftCount = countBy(['DRAFT']);
    const inTransitCount = countBy(['BOOKED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY']);
    const pendingCount = countBy(['BOOKING_UNKNOWN', 'CANCEL_PENDING']);
    const deliveredCount = countBy(['DELIVERED']);
    const awaitingPickupCount = countBy(['PENDING_BOOKING', 'LABEL_PENDING', 'LABEL_READY']);
    const rejectedCount = countBy(['FAILED', 'DELIVERY_FAILED']);
    const cancelledCount = countBy(['CANCELLED']);
    const totalCount = rows.reduce((s, r) => s + r.count, 0);

    const codCount = rows.filter((r) => r.paymentType === 'COD').reduce((s, r) => s + r.count, 0);
    const deliveredRows = rows.filter((r) => r.shipmentStatus === 'DELIVERED');
    const codDeliveredRows = deliveredRows.filter((r) => r.paymentType === 'COD');

    return {
      draftCount,
      inTransitCount,
      pendingCount,
      deliveredCount,
      awaitingPickupCount,
      rejectedCount,
      cancelledCount,
      totalCount,
      codCount,
      deliveredTotalCount: deliveredCount,
      totalOrdersValue: rows
        .filter((r) => r.shipmentStatus !== 'CANCELLED')
        .reduce((s, r) => s + r.declaredSum, 0),
      totalCodDeliveredValue: codDeliveredRows.reduce((s, r) => s + r.declaredSum, 0),
      totalDeliveredValue: deliveredRows.reduce((s, r) => s + r.declaredSum, 0),
      resalaCodValue: codDeliveredRows.filter((r) => !r.isDemo).reduce((s, r) => s + r.declaredSum, 0),
      privateContractCodValue: codDeliveredRows
        .filter((r) => r.isDemo)
        .reduce((s, r) => s + r.declaredSum, 0),
    };
  }, [summary]);

  const last11DaysChart = useMemo(() => {
    const dayMap = new Map((summary?.dailyCounts ?? []).map((d) => [d.day, d.count]));
    const days: Array<{ label: string; value: number }> = [];
    const end = new Date(`${toDate}T12:00:00`);
    for (let i = 10; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(end.getDate() - i);
      const iso = toIsoDate(d);
      days.push({ label: iso, value: dayMap.get(iso) ?? 0 });
    }
    return days;
  }, [summary, toDate]);

  const weekdayChart = useMemo(() => {
    const namesAr = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const namesEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const counts = Array(7).fill(0) as number[];
    for (const w of summary?.weekdayCounts ?? []) {
      if (w.dow >= 0 && w.dow <= 6) counts[w.dow] = w.count;
    }
    return counts.map((value, idx) => ({
      label: (isAr ? namesAr[idx] : namesEn[idx]) ?? String(idx),
      value,
    }));
  }, [summary, isAr]);

  const handleExportExcel = async () => {
    if (exporting) return;
    setExporting(true);
    setExportNotice(null);
    setError(null);
    try {
      // Lazy export: fetch every shipment page only on demand (backend caps
      // limit at 50). Any failed page aborts before a CSV is built, so a
      // partial or empty file is never downloaded.
      const firstPage = await apiFetch<PaginatedResponse<ShipmentDto>>(
        '/shipments?page=1&limit=50',
      );
      const allItems: ShipmentDto[] = [...(firstPage.items ?? [])];
      const totalPages = Math.max(1, Math.ceil((firstPage.total ?? 0) / 50));
      for (let p = 2; p <= totalPages; p++) {
        const nextPage = await apiFetch<PaginatedResponse<ShipmentDto>>(
          `/shipments?page=${p}&limit=50`,
        );
        allItems.push(...(nextPage.items ?? []));
      }

      const startMs = new Date(`${fromDate}T00:00:00`).getTime();
      const endMs = new Date(`${toDate}T23:59:59`).getTime();
      const rowsInRange = allItems.filter((s) => {
        const t = new Date(s.createdAt).getTime();
        return t >= startMs && t <= endMs;
      });

      if (rowsInRange.length === 0) {
        setExportNotice(
          isAr
            ? 'لا توجد شحنات ضمن الفترة المحددة.'
            : 'No shipments found for the selected period.',
        );
        return;
      }

      const headers = [
        'Shipment #',
        'Status',
        'Payment',
        'Declared Value',
        'Shipping Cost',
        'Currency',
        'Created At',
      ];
      const rows = rowsInRange.map((s) => [
        s.internalShipmentNumber,
        s.shipmentStatus,
        s.paymentType,
        s.declaredValue,
        s.shippingCost,
        s.currency,
        s.createdAt,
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
      a.download = `resala-report-${fromDate}-to-${toDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر تصدير التقرير.'
            : 'Failed to export report.',
      );
    } finally {
      setExporting(false);
    }
  };

  const statusCards = [
    {
      badge: isAr ? 'قيد التنفيذ' : 'Draft',
      title: isAr ? 'طلبات قيد التنفيذ' : 'Draft Orders',
      value: metrics.draftCount,
      statusQuery: 'DRAFT',
      borderClass: 'border-t-4 border-t-amber-500',
      badgeVariant: 'warning' as const,
      icon: <Clock className="h-4 w-4 text-amber-600" />,
    },
    {
      badge: isAr ? 'قيد الشحن' : 'In Transit',
      title: isAr ? 'جاري شحنها' : 'In Transit',
      value: metrics.inTransitCount,
      statusQuery: 'IN_TRANSIT',
      borderClass: 'border-t-4 border-t-[var(--shn-primary)]',
      badgeVariant: 'info' as const,
      icon: <Truck className="h-4 w-4 text-[var(--shn-primary)]" />,
    },
    {
      badge: isAr ? 'معلقة' : 'Pending',
      title: isAr ? 'الشحنة معلقة' : 'Pending Shipment',
      value: metrics.pendingCount,
      statusQuery: 'BOOKING_UNKNOWN',
      borderClass: 'border-t-4 border-t-amber-500',
      badgeVariant: 'warning' as const,
      icon: <Package className="h-4 w-4 text-amber-600" />,
    },
    {
      badge: isAr ? 'تم التسليم' : 'Delivered',
      title: isAr ? 'تم التسليم' : 'Delivered',
      value: metrics.deliveredCount,
      statusQuery: 'DELIVERED',
      borderClass: 'border-t-4 border-t-[var(--shn-secondary)]',
      badgeVariant: 'success' as const,
      icon: <CheckCircle2 className="h-4 w-4 text-[var(--shn-success)]" />,
    },
    {
      badge: isAr ? 'بانتظار الاستلام' : 'Awaiting Pickup',
      title: isAr ? 'بانتظار الاستلام' : 'Awaiting Pickup',
      value: metrics.awaitingPickupCount,
      statusQuery: 'PENDING_BOOKING',
      borderClass: 'border-t-4 border-t-amber-500',
      badgeVariant: 'warning' as const,
      icon: <Package className="h-4 w-4 text-amber-600" />,
    },
    {
      badge: isAr ? 'مرفوض' : 'Rejected',
      title: isAr ? 'مرفوض' : 'Rejected',
      value: metrics.rejectedCount,
      statusQuery: 'DELIVERY_FAILED',
      borderClass: 'border-t-4 border-t-[var(--shn-danger)]',
      badgeVariant: 'danger' as const,
      icon: <Ban className="h-4 w-4 text-[var(--shn-danger)]" />,
    },
    {
      badge: isAr ? 'ملغي' : 'Cancelled',
      title: isAr ? 'ملغي' : 'Cancelled',
      value: metrics.cancelledCount,
      statusQuery: 'CANCELLED',
      borderClass: 'border-t-4 border-t-slate-400',
      badgeVariant: 'neutral' as const,
      icon: <XCircle className="h-4 w-4 text-slate-500" />,
    },
    {
      badge: isAr ? 'الكل' : 'All',
      title: isAr ? 'جميع الطلبات' : 'All Orders',
      value: metrics.totalCount,
      statusQuery: '',
      borderClass: 'border-t-4 border-t-[var(--shn-primary)]',
      badgeVariant: 'primary' as const,
      icon: <Layers className="h-4 w-4 text-[var(--shn-primary)]" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-[var(--shn-radius-md)] bg-[var(--shn-primary-soft)] text-[var(--shn-primary)]">
          <FileText className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[var(--shn-ink-primary)]">
            {isAr ? 'التقارير' : 'Reports'}
          </h1>
          <p className="text-xs text-[var(--shn-ink-secondary)]">
            {isAr ? 'تحليل الأداء والإحصائيات' : 'Performance & Analytics'}
          </p>
        </div>
      </div>

      {error ? <Alert variant="danger">{error}</Alert> : null}
      {exportNotice ? <Alert variant="info">{exportNotice}</Alert> : null}

      {/* Report Filters */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--shn-ink-primary)]">
              {isAr ? 'عوامل تصفية التقرير' : 'Report Filters'}
            </h2>
            <span className="text-xs text-[var(--shn-ink-muted)] tabular-nums">
              {isAr
                ? `البيانات المعروضة من ${fromDate} إلى ${toDate}`
                : `Showing data from ${fromDate} to ${toDate}`}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-secondary)]">
                {isAr ? 'من تاريخ' : 'From Date'}
              </label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setPeriod('custom');
                  setFromDate(e.target.value);
                }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-secondary)]">
                {isAr ? 'إلى تاريخ' : 'To Date'}
              </label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setPeriod('custom');
                  setToDate(e.target.value);
                }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-secondary)]">
                {isAr ? 'الفترة' : 'Period'}
              </label>
              <Select
                value={period}
                onChange={(e) => handlePeriodChange(e.target.value as PeriodPreset)}
                options={[
                  { value: '7d', label: isAr ? 'آخر 7 أيام' : 'Last 7 days' },
                  { value: '30d', label: isAr ? 'آخر 30 يوماً' : 'Last 30 days' },
                  { value: 'month', label: isAr ? 'هذا الشهر' : 'This month' },
                  { value: 'half', label: isAr ? 'هذا النصف' : 'Last 6 months' },
                  { value: 'custom', label: isAr ? 'مخصص' : 'Custom' },
                ]}
              />
            </div>
          </div>

          <div>
            <Button onClick={handleExportExcel} disabled={loading} loading={exporting}>
              <Download className="h-4 w-4" />
              <span>{isAr ? 'تصدير إلى Excel' : 'Export to Excel'}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Section: Order & Shipment Statuses */}
      <Card>
        <CardContent className="p-4">
          <h2 className="text-sm font-bold text-[var(--shn-ink-primary)]">
            {isAr ? 'حالات الطلبات والشحنات' : 'Order & Shipment Statuses'}
          </h2>
          <p className="text-xs text-[var(--shn-ink-muted)]">
            {isAr
              ? 'أعداد الطلبات والشحنات ضمن الفترة المحددة'
              : 'Order and shipment counts within the selected period'}
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statusCards.map((card) => (
          <Card key={card.title} className={card.borderClass}>
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--shn-bg-canvas)]">
                  {card.icon}
                </div>
                <Badge variant={card.badgeVariant}>{card.badge}</Badge>
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--shn-ink-secondary)]">
                  {card.title}
                </p>
                <p className="mt-1 text-2xl font-bold text-[var(--shn-ink-primary)] tabular-nums">
                  {card.value}
                </p>
              </div>
              <Link
                href={
                  card.statusQuery
                    ? `/dashboard/shipments?status=${card.statusQuery}`
                    : '/dashboard/shipments'
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--shn-primary)] hover:underline"
              >
                <span>{isAr ? 'عرض المزيد' : 'View More'}</span>
                <ArrowLeft className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Section: Overview */}
      <Card>
        <CardContent className="p-4">
          <h2 className="text-sm font-bold text-[var(--shn-ink-primary)]">
            {isAr ? 'نظرة عامة' : 'Overview'}
          </h2>
          <p className="text-xs text-[var(--shn-ink-muted)]">
            {isAr
              ? 'ملخص كمي ومالي للطلبات بحسب الفترة المختارة'
              : 'Quantitative and financial summary for the selected period'}
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="border-t-4 border-t-[var(--shn-primary)]">
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <Badge variant="info">{isAr ? 'جديدة' : 'New'}</Badge>
            </div>
            <p className="text-sm font-bold text-[var(--shn-ink-primary)]">
              {isAr ? 'مجموع عدد الطلبات' : 'Total Orders Count'}
            </p>
            <p className="text-2xl font-bold text-[var(--shn-ink-primary)] tabular-nums">
              {metrics.totalCount}
            </p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-amber-500">
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <Badge variant="warning">{isAr ? 'عند الاستلام' : 'COD'}</Badge>
              <DollarSign className="h-4 w-4 text-amber-600" />
            </div>
            <p className="text-sm font-bold text-[var(--shn-ink-primary)]">
              {isAr ? 'عدد طلبات الدفع عند الاستلام' : 'COD Orders Count'}
            </p>
            <p className="text-2xl font-bold text-[var(--shn-ink-primary)] tabular-nums">
              {metrics.codCount}
            </p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-[var(--shn-secondary)]">
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <Badge variant="success">{isAr ? 'تم التسليم' : 'Delivered'}</Badge>
            </div>
            <p className="text-sm font-bold text-[var(--shn-ink-primary)]">
              {isAr ? 'عدد الطلبات التي تم توصيلها' : 'Delivered Orders Count'}
            </p>
            <p className="text-2xl font-bold text-[var(--shn-ink-primary)] tabular-nums">
              {metrics.deliveredTotalCount}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="border-t-4 border-t-[var(--shn-primary)]">
          <CardContent className="space-y-2 p-4">
            <Badge variant="primary">{isAr ? 'القيمة' : 'Value'}</Badge>
            <p className="text-sm font-bold text-[var(--shn-ink-primary)]">
              {isAr ? 'إجمالي قيمة الطلبات' : 'Total Orders Value'}
            </p>
            <p className="font-mono text-2xl font-bold text-[var(--shn-ink-primary)] tabular-nums">
              SAR {metrics.totalOrdersValue.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-amber-500">
          <CardContent className="space-y-2 p-4">
            <Badge variant="warning">{isAr ? 'عند الاستلام' : 'COD'}</Badge>
            <p className="text-sm font-bold text-[var(--shn-ink-primary)]">
              {isAr ? 'إجمالي معاملات الدفع عند الاستلام' : 'Total COD Transactions'}
            </p>
            <p className="font-mono text-2xl font-bold text-[var(--shn-ink-primary)] tabular-nums">
              SAR {metrics.totalCodDeliveredValue.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-[var(--shn-secondary)]">
          <CardContent className="space-y-2 p-4">
            <Badge variant="success">{isAr ? 'تم التسليم' : 'Delivered'}</Badge>
            <p className="text-sm font-bold text-[var(--shn-ink-primary)]">
              {isAr ? 'إجمالي قيمة الطلبات التي تم توصيلها' : 'Total Delivered Value'}
            </p>
            <p className="font-mono text-2xl font-bold text-[var(--shn-ink-primary)] tabular-nums">
              SAR {metrics.totalDeliveredValue.toFixed(2)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="border-t-4 border-t-[var(--shn-secondary)]">
          <CardContent className="space-y-2 p-4">
            <Badge variant="success">{isAr ? 'شحنتي' : 'SHAHNATI'}</Badge>
            <p className="text-sm font-bold text-[var(--shn-ink-primary)]">
              {isAr
                ? 'إجمالي معاملات الدفع عند الاستلام (تم تسليمها بواسطة شحنتي)'
                : 'Total COD (Delivered via SHAHNATI)'}
            </p>
            <p className="font-mono text-2xl font-bold text-[var(--shn-ink-primary)] tabular-nums">
              SAR {metrics.resalaCodValue.toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-[var(--shn-primary)]">
          <CardContent className="space-y-2 p-4">
            <Badge variant="info">{isAr ? 'عقد خاص' : 'Private Contract'}</Badge>
            <p className="text-sm font-bold text-[var(--shn-ink-primary)]">
              {isAr
                ? 'إجمالي معاملات الدفع عند الاستلام (تم تسليمها بعقد خاص)'
                : 'Total COD (Delivered via Private Contract)'}
            </p>
            <p className="font-mono text-2xl font-bold text-[var(--shn-ink-primary)] tabular-nums">
              SAR {metrics.privateContractCodValue.toFixed(2)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-t-4 border-t-[var(--shn-secondary)]">
          <CardHeader>
            <CardTitle className="text-sm">
              {isAr ? 'الشحنات حسب التاريخ' : 'Shipments by Date'}
            </CardTitle>
            <p className="text-xs text-[var(--shn-ink-muted)]">
              {isAr
                ? 'حتى آخر 11 يوماً من الفترة المحددة.'
                : 'Last 11 days of the selected period.'}
            </p>
          </CardHeader>
          <CardContent>
            <SimpleBarChart
              data={last11DaysChart}
              emptyLabel={isAr ? 'لا توجد بيانات' : 'No data'}
            />
          </CardContent>
        </Card>

        <Card className="border-t-4 border-t-[var(--shn-primary)]">
          <CardHeader>
            <CardTitle className="text-sm">
              {isAr ? 'الشحنات حسب يوم الأسبوع' : 'Shipments by Day of Week'}
            </CardTitle>
            <p className="text-xs text-[var(--shn-ink-muted)]">
              {isAr
                ? 'توزيع حسب يوم الأسبوع على كامل الفترة المحددة.'
                : 'Distribution by weekday across the selected period.'}
            </p>
          </CardHeader>
          <CardContent>
            <SimpleBarChart
              data={weekdayChart}
              emptyLabel={isAr ? 'لا توجد بيانات' : 'No data'}
            />
          </CardContent>
        </Card>
      </div>

      {/* Merchants Section */}
      <Card className="border-t-4 border-t-[var(--shn-secondary)]">
        <CardHeader>
          <CardTitle className="text-sm">{isAr ? 'التجار' : 'Merchants'}</CardTitle>
          <p className="text-xs text-[var(--shn-ink-muted)]">
            {isAr
              ? 'الشحنات المحتسبة للعمولة التي اكتملت ضمن الفترة المحددة'
              : 'Commissionable completed shipments within the selected period'}
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between rounded-[var(--shn-radius-md)] bg-[var(--shn-bg-canvas)] px-4 py-3 text-sm">
            <span className="font-semibold text-[var(--shn-ink-primary)]">
              {user?.fullName ?? (isAr ? 'التاجر الحالي' : 'Current Merchant')}
            </span>
            <span className="font-bold text-[var(--shn-primary)] tabular-nums">
              {metrics.deliveredCount} {isAr ? 'شحنة' : 'shipments'}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
