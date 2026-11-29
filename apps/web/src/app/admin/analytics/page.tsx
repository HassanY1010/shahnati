'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

interface AdminOverviewResponse {
  platformOverview: {
    totalMerchants: number;
    activeMerchants: number;
    suspendedMerchants: number;
    newMerchantsInPeriod: number;
    activeSubscriptions: number;
    pastDueSubscriptions: number;
  };
  shippingOperations: {
    totalShipments: number;
    delivered: number;
    failed: number;
    canceled: number;
  };
  subscriptionRevenue: {
    collectedRevenue: string;
    succeededPaymentsCount: number;
    pendingInvoicesAmount: string;
    overdueInvoicesAmount: string;
    currency: string;
  };
  operationalHealth: {
    redisStatus: string;
    storageStatus: string;
    emailStatus: string;
    failedEmailDeliveries: number;
    failedReportJobs: number;
  };
}

export default function AdminAnalyticsPage() {
  const { dict } = useLocale();
  const t = dict.adminAnalyticsPage;

  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await apiFetch<AdminOverviewResponse>('/admin/analytics/overview?preset=last_30_days');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin analytics');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async () => {
    try {
      await apiFetch('/admin/reports/exports', {
        method: 'POST',
        body: JSON.stringify({
          reportType: 'PLATFORM_OVERVIEW',
          format: 'CSV',
          preset: 'last_30_days',
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.title}
        description={t.subtitle}
        actions={<Button onClick={() => void handleExport()}>{t.exportPlatformReport}</Button>}
      />
      {error ? <Alert variant="danger">{error}</Alert> : null}

      {data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle className="text-xs text-slate-500">{t.merchantsTotal}</CardTitle></CardHeader>
            <CardContent className="text-2xl font-bold">
              {data.platformOverview.totalMerchants} (Active: {data.platformOverview.activeMerchants})
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs text-slate-500">{t.activeSubs}</CardTitle></CardHeader>
            <CardContent className="text-2xl font-bold">
              {data.platformOverview.activeSubscriptions}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs text-slate-500">{t.collectedRevenue}</CardTitle></CardHeader>
            <CardContent className="text-2xl font-bold text-teal-700">
              {data.subscriptionRevenue.collectedRevenue} {data.subscriptionRevenue.currency}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs text-slate-500">{t.pendingInvoices}</CardTitle></CardHeader>
            <CardContent className="text-xl font-semibold">
              {data.subscriptionRevenue.pendingInvoicesAmount} {data.subscriptionRevenue.currency}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs text-slate-500">{t.totalShipments}</CardTitle></CardHeader>
            <CardContent className="text-2xl font-bold">
              {data.shippingOperations.totalShipments} (Delivered: {data.shippingOperations.delivered})
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs text-slate-500">{t.operationalHealth}</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2 text-xs">
              <Badge variant="neutral">Redis: {data.operationalHealth.redisStatus}</Badge>
              <Badge variant="neutral">Storage: {data.operationalHealth.storageStatus}</Badge>
              <Badge variant="neutral">Email: {data.operationalHealth.emailStatus}</Badge>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
