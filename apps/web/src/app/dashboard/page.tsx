'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { OrderDto, PaginatedResponse, ShipmentDto } from '@shahnati/shared';
import {
  Calculator,
  Package,
  Plus,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  SimpleBarChart,
  SimpleDonutChart,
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
import {
  getActiveMembership,
  getActiveTenantRoleCode,
  hasTenantPermission,
  isStaffRole,
} from '@/lib/auth/permissions';
import { useAuthStore } from '@/stores/auth.store';

interface MerchantOverviewResponse {
  orders: { total: number; new: number; completed: number; canceled: number };
  shipments: {
    total: number;
    inProgress: number;
    delivered: number;
    failed: number;
    deliveryRatePercent: number;
  };
  shippingCosts: { totalCost: string; currency: string };
  returns: { total: number; returnRatePercent: number };
  wallet: { availableBalance: string; pendingCodBalance: string; currency: string };
}

export default function DashboardOverviewPage() {
  const { dict, locale } = useLocale();
  const user = useAuthStore((s) => s.user);
  const activeMerchantId = useAuthStore((s) => s.activeMerchantId);

  const activeMembership = getActiveMembership(user, activeMerchantId);
  const activeRoleCode = getActiveTenantRoleCode(user, activeMerchantId);
  const staffMode = isStaffRole(user, activeMerchantId);
  const canViewAnalytics = hasTenantPermission(user, activeMerchantId, 'analytics:read');
  const canViewShipments = hasTenantPermission(user, activeMerchantId, 'shipments:read');
  const canCreateShipment = hasTenantPermission(user, activeMerchantId, 'shipments:create');
  const canViewOrders = hasTenantPermission(user, activeMerchantId, 'orders:read');
  const canCreateOrder = hasTenantPermission(user, activeMerchantId, 'orders:create');
  const canQuoteRates = hasTenantPermission(user, activeMerchantId, ['rates:quote', 'rates:read']);
  const canCreateReturn = hasTenantPermission(user, activeMerchantId, 'returns:create');

  const [overview, setOverview] = useState<MerchantOverviewResponse | null>(null);
  const [recentShipments, setRecentShipments] = useState<ShipmentDto[]>([]);
  const [recentOrders, setRecentOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    if (!activeMerchantId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const tasks: Promise<void>[] = [];

      if (canViewAnalytics) {
        tasks.push(
          apiFetch<MerchantOverviewResponse>('/analytics/overview?preset=last_30_days').then(
            (res) => setOverview(res),
          ),
        );
      } else {
        setOverview(null);
      }

      if (canViewShipments) {
        tasks.push(
          apiFetch<PaginatedResponse<ShipmentDto>>('/shipments?page=1&limit=5').then((res) =>
            setRecentShipments(res.items ?? []),
          ),
        );
      } else {
        setRecentShipments([]);
      }

      if (canViewOrders) {
        tasks.push(
          apiFetch<PaginatedResponse<OrderDto>>('/orders?page=1&limit=5').then((res) =>
            setRecentOrders(res.items ?? []),
          ),
        );
      } else {
        setRecentOrders([]);
      }

      await Promise.all(tasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [activeMerchantId, canViewAnalytics, canViewOrders, canViewShipments, dict.auth.genericError]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const roleBadge =
    (activeRoleCode && dict.dashboard.roleBadges[activeRoleCode]) || activeRoleCode || '';

  return (
    <div className="space-y-6">
      <PageHeader
        title={staffMode ? dict.dashboard.staffTitle : dict.dashboard.title}
        description={staffMode ? dict.dashboard.staffSubtitle : dict.dashboard.subtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label },
        ]}
        actions={
          roleBadge ? (
            <Badge variant={staffMode ? 'info' : 'primary'} dot>
              {roleBadge}
            </Badge>
          ) : null
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {/* Welcome Banner */}
      <Card className="border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)]/50">
        <CardContent className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--shn-primary)]">
              {activeMembership?.merchantName ?? dict.brandName}
            </p>
            <h2 className="mt-1 text-lg font-bold text-[var(--shn-ink-primary)]">
              {locale === 'ar'
                ? `مرحباً، ${user?.fullName ?? dict.accountMenu.previewUser}`
                : `Welcome back, ${user?.fullName ?? dict.accountMenu.previewUser}`}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--shn-ink-secondary)]">
              {staffMode ? dict.dashboard.staffSubtitle : dict.dashboard.subtitle}
            </p>
          </div>
          {canViewShipments && overview ? (
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/shipments?status=IN_TRANSIT">
                <Badge variant="info" className="cursor-pointer px-3 py-1.5 text-xs">
                  {dict.shipmentsPage.statusLabels.IN_TRANSIT}: {overview.shipments.inProgress}
                </Badge>
              </Link>
              <Link href="/dashboard/shipments?status=DELIVERED">
                <Badge variant="success" className="cursor-pointer px-3 py-1.5 text-xs">
                  {dict.shipmentsPage.statusLabels.DELIVERED}: {overview.shipments.delivered}
                </Badge>
              </Link>
              <Link href="/dashboard/shipments?status=FAILED">
                <Badge variant="danger" className="cursor-pointer px-3 py-1.5 text-xs">
                  {dict.shipmentsPage.statusLabels.FAILED}: {overview.shipments.failed}
                </Badge>
              </Link>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Merchant KPIs (only fetched & shown if analytics:read is granted) */}
      {canViewAnalytics ? (
        loading ? (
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
                  <span>{dict.analyticsReportsPage.kpis.totalOrders}</span>
                  <ShoppingBag className="h-4 w-4 text-[var(--shn-primary)]" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold tabular-nums">{overview.orders.total}</p>
                <p className="mt-1 text-xs text-[var(--shn-ink-muted)]">
                  New: {overview.orders.new} | Completed: {overview.orders.completed}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-xs font-medium text-[var(--shn-ink-muted)]">
                  <span>{dict.analyticsReportsPage.kpis.totalShipments}</span>
                  <Package className="h-4 w-4 text-[var(--shn-primary)]" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold tabular-nums">{overview.shipments.total}</p>
                <p className="mt-1 text-xs text-[var(--shn-ink-muted)]">
                  {dict.analyticsReportsPage.kpis.deliveryRate}:{' '}
                  {overview.shipments.deliveryRatePercent}%
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-xs font-medium text-[var(--shn-ink-muted)]">
                  <span>{dict.analyticsReportsPage.kpis.walletAvailable}</span>
                  <Wallet className="h-4 w-4 text-[var(--shn-primary)]" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold tabular-nums text-[var(--shn-primary)]">
                  {overview.wallet.availableBalance} {overview.wallet.currency}
                </p>
                <p className="mt-1 text-xs text-[var(--shn-ink-muted)]">
                  COD Pending: {overview.wallet.pendingCodBalance} {overview.wallet.currency}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-xs font-medium text-[var(--shn-ink-muted)]">
                  <span>{dict.analyticsReportsPage.kpis.shippingCost}</span>
                  <TrendingUp className="h-4 w-4 text-[var(--shn-primary)]" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold tabular-nums">
                  {overview.shippingCosts.totalCost} {overview.shippingCosts.currency}
                </p>
                <p className="mt-1 text-xs text-[var(--shn-ink-muted)]">
                  {dict.analyticsReportsPage.kpis.returnsTotal}: {overview.returns.total}
                </p>
              </CardContent>
            </Card>
          </div>
        ) : null
      ) : null}

      {/* Analytics Charts (only shown if analytics:read is granted) */}
      {canViewAnalytics && overview ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {locale === 'ar' ? 'توزيع حالات الشحنات' : 'Shipment Status Distribution'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SimpleDonutChart
                emptyLabel={dict.common.noData}
                data={[
                  {
                    label: dict.shipmentsPage.statusLabels.IN_TRANSIT ?? 'In Progress',
                    value: overview.shipments.inProgress,
                  },
                  {
                    label: dict.shipmentsPage.statusLabels.DELIVERED ?? 'Delivered',
                    value: overview.shipments.delivered,
                  },
                  {
                    label: dict.shipmentsPage.statusLabels.FAILED ?? 'Failed',
                    value: overview.shipments.failed,
                  },
                ].filter((d) => d.value > 0)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {locale === 'ar' ? 'ملخص حالات الطلبات' : 'Orders Breakdown'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SimpleBarChart
                emptyLabel={dict.common.noData}
                data={[
                  { label: locale === 'ar' ? 'جديد' : 'New', value: overview.orders.new },
                  { label: locale === 'ar' ? 'مكتمل' : 'Completed', value: overview.orders.completed },
                  { label: locale === 'ar' ? 'ملغي' : 'Canceled', value: overview.orders.canceled },
                ]}
              />
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Quick Actions (filtered by permissions) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{dict.dashboard.quickActionsTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {canCreateShipment ? (
            <Link href="/dashboard/shipments/new">
              <Button variant="primary" size="sm">
                <Plus className="h-4 w-4" />
                <span>{dict.shipmentsPage.createBtn}</span>
              </Button>
            </Link>
          ) : null}
          {canCreateOrder ? (
            <Link href="/dashboard/orders">
              <Button variant="outline" size="sm">
                <ShoppingBag className="h-4 w-4" />
                <span>{dict.ordersPage.createBtn}</span>
              </Button>
            </Link>
          ) : null}
          {canQuoteRates ? (
            <Link href="/dashboard/rates">
              <Button variant="outline" size="sm">
                <Calculator className="h-4 w-4" />
                <span>{dict.nav.items.rates.label}</span>
              </Button>
            </Link>
          ) : null}
          {canCreateReturn ? (
            <Link href="/dashboard/returns/new">
              <Button variant="outline" size="sm">
                <RotateCcw className="h-4 w-4" />
                <span>{dict.returnsPage.createBtn}</span>
              </Button>
            </Link>
          ) : null}
        </CardContent>
      </Card>

      {/* Recent Operational Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        {canViewShipments ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">{dict.dashboard.recentShipmentsTitle}</CardTitle>
              <Link href="/dashboard/shipments">
                <Button variant="ghost" size="sm">
                  {dict.shipmentsPage.viewBtn}
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-40 w-full" />
              ) : recentShipments.length === 0 ? (
                <EmptyState
                  title={dict.shipmentsPage.noShipments}
                  description={dict.shipmentsPage.subtitle}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{dict.shipmentsPage.trackingNumber}</TableHead>
                      <TableHead>{dict.shipmentsPage.status}</TableHead>
                      <TableHead>{dict.shipmentsPage.totalPrice}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentShipments.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono text-xs">
                          <Link
                            href={`/dashboard/shipments/${s.id}`}
                            className="text-[var(--shn-primary)] hover:underline"
                          >
                            {s.trackingNumber ?? s.id.slice(0, 8)}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Badge variant="info">{s.shipmentStatus}</Badge>
                        </TableCell>
                        <TableCell className="tabular-nums text-xs">
                          {s.shippingCost} {s.currency}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        ) : null}

        {canViewOrders ? (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">{dict.dashboard.recentOrdersTitle}</CardTitle>
              <Link href="/dashboard/orders">
                <Button variant="ghost" size="sm">
                  {dict.nav.items.orders.label}
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-40 w-full" />
              ) : recentOrders.length === 0 ? (
                <EmptyState title={dict.common.noData} description={dict.ordersPage.subtitle} />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{dict.ordersPage.orderNumberLabel}</TableHead>
                      <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
                      <TableHead>{dict.ordersPage.totalLabel}</TableHead>
                      <TableHead>{dict.financePage.dateLabel}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentOrders.map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="font-mono text-xs">
                          <Link
                            href={`/dashboard/orders/${o.id}`}
                            className="text-[var(--shn-primary)] hover:underline"
                          >
                            {o.orderNumber}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Badge variant="neutral">{o.status}</Badge>
                        </TableCell>
                        <TableCell className="tabular-nums text-xs">{o.totalAmount} SAR</TableCell>
                        <TableCell className="tabular-nums text-xs text-[var(--shn-ink-muted)]">
                          {new Date(o.createdAt).toLocaleDateString(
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
        ) : null}
      </div>

      {/* Support Section */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center justify-between gap-4 py-5">
            <div>
              <h3 className="text-sm font-bold text-[var(--shn-ink-primary)]">
                {locale === 'ar' ? 'مركز المساعدة والدعم' : 'Help & Support Center'}
              </h3>
              <p className="mt-1 text-xs text-[var(--shn-ink-secondary)]">
                {locale === 'ar'
                  ? 'هل تحتاج مساعدة في ربط متجرك أو إدارة الشحنات؟'
                  : 'Need assistance connecting your store or managing shipments?'}
              </p>
            </div>
            <Link href="/dashboard/help">
              <Button variant="outline" size="sm">
                {dict.nav.items.help.label}
              </Button>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-4 py-5">
            <div>
              <h3 className="text-sm font-bold text-[var(--shn-ink-primary)]">
                {locale === 'ar' ? 'حاسبة الأسعار الفورية' : 'Instant Rate Calculator'}
              </h3>
              <p className="mt-1 text-xs text-[var(--shn-ink-secondary)]">
                {locale === 'ar'
                  ? 'قارن أسعار شركات الشحن قبل إنشاء الشحنة.'
                  : 'Compare carrier quotes before creating a shipment.'}
              </p>
            </div>
            <Link href="/dashboard/rates">
              <Button variant="outline" size="sm">
                {dict.nav.items.rates.label}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
