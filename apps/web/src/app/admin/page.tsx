'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { AuditLogItemDto, PaginatedResponse } from '@shahnati/shared';
import {
  Activity,
  BarChart3,
  Building2,
  CreditCard,
  FileSearch,
  Package,
  Users,
  Wallet,
} from 'lucide-react';
import { SimpleBarChart } from '@/components/charts/AnalyticsCharts';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';
import { isSuperAdmin } from '@/lib/auth/permissions';
import { useAuthStore } from '@/stores/auth.store';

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

export default function AdminOverviewPage() {
  const { dict, locale } = useLocale();
  const user = useAuthStore((s) => s.user);
  const userIsSuperAdmin = isSuperAdmin(user);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [recentLogs, setRecentLogs] = useState<AuditLogItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovRes, logsRes] = await Promise.all([
        apiFetch<AdminOverviewResponse>('/admin/analytics/overview?preset=last_30_days'),
        apiFetch<PaginatedResponse<AuditLogItemDto>>('/admin/audit-logs?page=1&limit=5'),
      ]);
      setOverview(ovRes);
      setRecentLogs(logsRes.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.admin.overviewTitle}
        description={dict.admin.overviewSubtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.admin.shellTitle },
        ]}
        actions={
          <Badge variant={userIsSuperAdmin ? 'primary' : 'info'} dot>
            {userIsSuperAdmin
              ? dict.dashboard.roleBadges.SUPER_ADMIN
              : dict.dashboard.roleBadges.ADMIN}
          </Badge>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : overview ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[var(--shn-ink-muted)]">
                <span>{dict.adminAnalyticsPage.merchantsTotal}</span>
                <Building2 className="h-4 w-4 text-[var(--shn-primary)]" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums">
                {overview.platformOverview.totalMerchants}
              </p>
              <p className="mt-1 text-xs text-[var(--shn-ink-muted)]">
                ACTIVE: {overview.platformOverview.activeMerchants} | SUSPENDED:{' '}
                {overview.platformOverview.suspendedMerchants}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[var(--shn-ink-muted)]">
                <span>{dict.adminAnalyticsPage.totalShipments}</span>
                <Package className="h-4 w-4 text-[var(--shn-primary)]" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tabular-nums">
                {overview.shippingOperations.totalShipments}
              </p>
              <p className="mt-1 text-xs text-[var(--shn-ink-muted)]">
                Delivered: {overview.shippingOperations.delivered} | Failed:{' '}
                {overview.shippingOperations.failed}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[var(--shn-ink-muted)]">
                <span>
                  {userIsSuperAdmin
                    ? dict.adminAnalyticsPage.collectedRevenue
                    : dict.adminAnalyticsPage.activeSubs}
                </span>
                <CreditCard className="h-4 w-4 text-[var(--shn-primary)]" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              {userIsSuperAdmin ? (
                <>
                  <p className="text-2xl font-bold tabular-nums text-[var(--shn-primary)]">
                    {overview.subscriptionRevenue.collectedRevenue}{' '}
                    {overview.subscriptionRevenue.currency}
                  </p>
                  <p className="mt-1 text-xs text-[var(--shn-ink-muted)]">
                    {dict.adminAnalyticsPage.activeSubs}:{' '}
                    {overview.platformOverview.activeSubscriptions}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-2xl font-bold tabular-nums">
                    {overview.platformOverview.activeSubscriptions}
                  </p>
                  <p className="mt-1 text-xs text-[var(--shn-ink-muted)]">
                    Past Due: {overview.platformOverview.pastDueSubscriptions}
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-xs font-medium text-[var(--shn-ink-muted)]">
                <span>{dict.adminAnalyticsPage.operationalHealth}</span>
                <Activity className="h-4 w-4 text-[var(--shn-primary)]" />
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              <Badge variant={overview.operationalHealth.redisStatus === 'up' ? 'success' : 'neutral'}>
                Redis: {overview.operationalHealth.redisStatus}
              </Badge>
              <Badge variant={overview.operationalHealth.storageStatus === 'up' ? 'success' : 'neutral'}>
                Storage: {overview.operationalHealth.storageStatus}
              </Badge>
              <Badge variant="neutral">Email: {overview.operationalHealth.emailStatus}</Badge>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Role-aware Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-[var(--shn-primary)]" />
              <span>{dict.admin.merchantsTitle}</span>
            </CardTitle>
            <CardDescription>{dict.admin.merchantsSubtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin/merchants">
              <Button variant="primary" size="sm">
                {dict.admin.merchantsTitle}
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-[var(--shn-primary)]" />
              <span>{dict.admin.usersTitle}</span>
            </CardTitle>
            <CardDescription>{dict.admin.usersSubtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin/users">
              <Button variant="primary" size="sm">
                {dict.admin.usersTitle}
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-[var(--shn-primary)]" />
              <span>{dict.admin.analyticsTitle}</span>
            </CardTitle>
            <CardDescription>{dict.adminAnalyticsPage.subtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin/analytics">
              <Button variant="outline" size="sm">
                {dict.admin.analyticsTitle}
              </Button>
            </Link>
          </CardContent>
        </Card>

        {userIsSuperAdmin ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Wallet className="h-4 w-4 text-[var(--shn-primary)]" />
                  <span>{dict.admin.financeTitle}</span>
                </CardTitle>
                <CardDescription>{dict.adminFinancePage.subtitle}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/admin/finance">
                  <Button variant="primary" size="sm">
                    {dict.admin.financeTitle}
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CreditCard className="h-4 w-4 text-[var(--shn-primary)]" />
                  <span>{dict.admin.subscriptionsTitle}</span>
                </CardTitle>
                <CardDescription>{dict.adminSubscriptionsPage.subtitle}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/admin/subscriptions">
                  <Button variant="primary" size="sm">
                    {dict.admin.subscriptionsTitle}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>

      {overview ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{dict.admin.analyticsTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleBarChart
              emptyLabel={dict.common.noData}
              data={[
                { label: dict.adminAnalyticsPage.merchantsTotal, value: overview.platformOverview.totalMerchants },
                { label: dict.adminAnalyticsPage.activeSubs, value: overview.platformOverview.activeMerchants },
                { label: dict.adminAnalyticsPage.totalShipments, value: overview.shippingOperations.totalShipments },
              ]}
            />
          </CardContent>
        </Card>
      ) : null}

      {/* Recent Audit Logs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSearch className="h-4 w-4 text-[var(--shn-primary)]" />
              <span>{dict.admin.recentAuditTitle}</span>
            </CardTitle>
          </div>
          <Link href="/admin/audit">
            <Button variant="outline" size="sm">
              {dict.admin.auditTitle}
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <EmptyState title={dict.common.noData} description={dict.admin.auditSubtitle} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{dict.admin.actionLabel}</TableHead>
                  <TableHead>{dict.admin.entityLabel}</TableHead>
                  <TableHead>{dict.admin.timestampLabel}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <Badge variant="info">{log.action}</Badge>
                    </TableCell>
                    <TableCell dir="ltr" className="font-mono text-xs">
                      {log.entityType}
                    </TableCell>
                    <TableCell className="tabular-nums text-xs text-[var(--shn-ink-muted)]">
                      {new Date(log.createdAt).toLocaleString(
                        locale === 'ar' ? 'ar-SA' : 'en-US',
                        { timeZone: 'Asia/Riyadh' },
                      )}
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
