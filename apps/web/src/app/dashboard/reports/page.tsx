'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type {
  AnalyticsDatePreset,
  ReportExportFormatValue,
  ReportExportJobDto,
  ReportTypeValue,
} from '@shahnati/shared';
import {
  SimpleBarChart,
  SimpleDonutChart,
  SimpleLineChart,
} from '@/components/charts/AnalyticsCharts';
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

interface MerchantOverviewResponse {
  orders: {
    total: number;
    new: number;
    completed: number;
    canceled: number;
    trend: Array<{ date: string; count: number }>;
  };
  shipments: {
    total: number;
    inProgress: number;
    delivered: number;
    failed: number;
    canceled: number;
    deliveryRatePercent: number;
    byStatus: Record<string, number>;
  };
  shippingCosts: {
    totalCost: string;
    currency: string;
    byCarrier: Array<{ code: string; nameEn: string; nameAr: string; cost: string }>;
  };
  returns: { total: number; returnRatePercent: number; refundedAmount: string };
  cod: { expectedAmount: string; collectedAmount: string; remittedAmount: string; pendingAmount: string };
  wallet: { availableBalance: string; pendingCodBalance: string; reservedBalance: string; currency: string };
}

interface ReportDataResponse {
  columns: string[];
  rows: Array<Record<string, unknown>>;
  total: number;
}

const REPORT_TYPES: ReportTypeValue[] = [
  'ORDERS',
  'SHIPMENTS',
  'CARRIER_PERFORMANCE',
  'RETURNS',
  'COD',
  'FINANCIAL_TRANSACTIONS',
  'INVOICES_PAYMENTS',
  'SUBSCRIPTIONS',
  'MERCHANT_PERFORMANCE',
];

export default function MerchantReportsAnalyticsPage() {
  const { dict, locale } = useLocale();
  const t = dict.analyticsReportsPage;

  const [preset, setPreset] = useState<AnalyticsDatePreset>('last_30_days');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportType, setReportType] = useState<ReportTypeValue>('ORDERS');

  const [overview, setOverview] = useState<MerchantOverviewResponse | null>(null);
  const [reportData, setReportData] = useState<ReportDataResponse | null>(null);
  const [exportJobs, setExportJobs] = useState<ReportExportJobDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const buildQueryString = useCallback(() => {
    const qs = new URLSearchParams({ preset });
    if (preset === 'custom' && startDate && endDate) {
      qs.set('startDate', startDate);
      qs.set('endDate', endDate);
    }
    return qs.toString();
  }, [preset, startDate, endDate]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryString();
      const [ov, rep, jobs] = await Promise.all([
        apiFetch<MerchantOverviewResponse>(`/analytics/overview?${qs}`),
        apiFetch<ReportDataResponse>(`/reports/${reportType}?${qs}&page=1&limit=20`),
        apiFetch<ReportExportJobDto[]>('/reports/exports/jobs'),
      ]);
      setOverview(ov);
      setReportData(rep);
      setExportJobs(jobs);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errorState);
    } finally {
      setLoading(false);
    }
  }, [buildQueryString, reportType, t.errorState]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleExport = async (format: ReportExportFormatValue) => {
    setError(null);
    try {
      await apiFetch('/reports/exports', {
        method: 'POST',
        body: JSON.stringify({
          reportType,
          format,
          preset,
          ...(preset === 'custom' && startDate && endDate ? { startDate, endDate } : {}),
        }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errorState);
    }
  };

  const handleDownload = async (jobId: string) => {
    try {
      const res = await apiFetch<{ downloadUrl?: string; inlineBase64?: string }>(
        `/reports/exports/${jobId}/download`,
      );
      if (res.downloadUrl) {
        window.open(res.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.errorState);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t.title} description={t.subtitle} />

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 pt-4">
          <div className="w-48">
            <label className="mb-1 block text-xs font-medium text-slate-600">{t.presetLabel}</label>
            <Select
              value={preset}
              onChange={(e) => setPreset(e.target.value as AnalyticsDatePreset)}
              options={[
                { value: 'today', label: 'Today' },
                { value: 'yesterday', label: 'Yesterday' },
                { value: 'last_7_days', label: 'Last 7 Days' },
                { value: 'last_30_days', label: 'Last 30 Days' },
                { value: 'this_month', label: 'This Month' },
                { value: 'last_month', label: 'Last Month' },
                { value: 'this_year', label: 'This Year' },
                { value: 'custom', label: 'Custom' },
              ]}
            />
          </div>
          {preset === 'custom' ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">{t.customFrom}</label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">{t.customTo}</label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </>
          ) : null}
          <Button onClick={() => void loadAll()} disabled={loading}>
            {t.applyBtn}
          </Button>
        </CardContent>
      </Card>

      {error ? <Alert variant="danger">{error}</Alert> : null}
      {loading && !overview ? <p className="text-sm text-slate-500">{t.loadingState}</p> : null}

      {overview ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader><CardTitle className="text-xs text-slate-500">{t.kpis.totalOrders}</CardTitle></CardHeader>
              <CardContent className="text-2xl font-bold">{overview.orders.total}</CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-xs text-slate-500">{t.kpis.totalShipments}</CardTitle></CardHeader>
              <CardContent className="text-2xl font-bold">
                {overview.shipments.total}{' '}
                <span className="text-xs font-normal text-teal-700">
                  ({overview.shipments.deliveryRatePercent}% {t.kpis.deliveryRate})
                </span>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-xs text-slate-500">{t.kpis.shippingCost}</CardTitle></CardHeader>
              <CardContent className="text-2xl font-bold">
                {overview.shippingCosts.totalCost} {overview.shippingCosts.currency}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-xs text-slate-500">{t.kpis.walletAvailable}</CardTitle></CardHeader>
              <CardContent className="text-2xl font-bold">
                {overview.wallet.availableBalance} {overview.wallet.currency}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader><CardTitle className="text-sm">{t.charts.ordersTrend}</CardTitle></CardHeader>
              <CardContent>
                <SimpleLineChart
                  data={overview.orders.trend.map((p) => ({ label: p.date, value: p.count }))}
                  emptyLabel={t.emptyState}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">{t.charts.carrierCostComparison}</CardTitle></CardHeader>
              <CardContent>
                <SimpleBarChart
                  data={overview.shippingCosts.byCarrier.map((c) => ({
                    label: locale === 'ar' ? c.nameAr : c.nameEn,
                    value: Number(c.cost),
                  }))}
                  unit="SAR"
                  emptyLabel={t.emptyState}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">{t.charts.shipmentDistribution}</CardTitle></CardHeader>
              <CardContent>
                <SimpleDonutChart
                  data={Object.entries(overview.shipments.byStatus).map(([label, value]) => ({
                    label,
                    value,
                  }))}
                  emptyLabel={t.emptyState}
                />
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>{t.reportsSectionTitle}</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as ReportTypeValue)}
              className="w-56"
              options={REPORT_TYPES.map((rt) => ({ value: rt, label: rt }))}
            />
            <Button variant="secondary" onClick={() => void handleExport('CSV')}>{t.exportCsv}</Button>
            <Button variant="secondary" onClick={() => void handleExport('XLSX')}>{t.exportXlsx}</Button>
            <Button variant="secondary" onClick={() => void handleExport('PDF')}>{t.exportPdf}</Button>
          </div>
        </CardHeader>
        <CardContent>
          {reportData && reportData.rows.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  {reportData.columns.map((col) => (
                    <TableHead key={col}>{col}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {reportData.rows.map((row, idx) => (
                  <TableRow key={idx}>
                    {reportData.columns.map((col) => (
                      <TableCell key={col}>{String(row[col] ?? '')}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState title={t.emptyState} description={t.subtitle} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{t.exportsTitle}</CardTitle></CardHeader>
        <CardContent>
          {exportJobs.length === 0 ? (
            <EmptyState title={t.emptyState} description={t.subtitle} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Format</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Rows</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exportJobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell>{job.reportType}</TableCell>
                    <TableCell>{job.format}</TableCell>
                    <TableCell>
                      <Badge variant={job.status === 'COMPLETED' ? 'success' : 'neutral'}>
                        {job.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{job.rowCount ?? '-'}</TableCell>
                    <TableCell>
                      {job.status === 'COMPLETED' ? (
                        <Button size="sm" variant="secondary" onClick={() => void handleDownload(job.id)}>
                          {t.downloadBtn}
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
