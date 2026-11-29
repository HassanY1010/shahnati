'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, RotateCcw, Search } from 'lucide-react';
import type { PaginatedResponse, ReturnRequestDto, ReturnStatusType } from '@shahnati/shared';
import { SimpleDonutChart } from '@/components/charts/AnalyticsCharts';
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

const RETURN_STATUSES: ReturnStatusType[] = [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'LABEL_PENDING',
  'LABEL_READY',
  'PICKUP_SCHEDULED',
  'IN_TRANSIT',
  'RECEIVED',
  'INSPECTED',
  'COMPLETED',
  'CANCELLED',
];

function getReturnBadgeVariant(
  status: ReturnStatusType,
): 'success' | 'warning' | 'danger' | 'info' {
  switch (status) {
    case 'COMPLETED':
    case 'APPROVED':
    case 'LABEL_READY':
    case 'INSPECTED':
      return 'success';
    case 'REJECTED':
    case 'CANCELLED':
      return 'danger';
    case 'REQUESTED':
    case 'LABEL_PENDING':
    case 'PICKUP_SCHEDULED':
    case 'IN_TRANSIT':
      return 'warning';
    default:
      return 'info';
  }
}

export default function ReturnsListPage() {
  const { dict } = useLocale();
  const t = dict.returnsPage;

  const [returnsList, setReturnsList] = useState<ReturnRequestDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReturns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);

      const res = await apiFetch<PaginatedResponse<ReturnRequestDto>>(
        `/returns?${params.toString()}`,
      );
      setReturnsList(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load returns');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.title}
        description={t.subtitle}
        actions={
          <Link href="/dashboard/returns/new">
            <Button>
              <Plus className="h-4 w-4" />
              {t.createBtn}
            </Button>
          </Link>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {returnsList.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {dict.returnsPage.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleDonutChart
              emptyLabel={dict.common.noData}
              data={Object.entries(
                returnsList.reduce<Record<string, number>>((acc, r) => {
                  acc[r.status] = (acc[r.status] ?? 0) + 1;
                  return acc;
                }, {}),
              ).map(([status, count]) => ({ label: status, value: count }))}
            />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="pt-6 space-y-4">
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
                  ...RETURN_STATUSES.map((s) => ({ value: s, label: s })),
                ]}
              />
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">...</div>
          ) : returnsList.length === 0 ? (
            <EmptyState
              icon={<RotateCcw className="h-8 w-8 text-slate-400" />}
              title={t.noReturns}
              description={t.subtitle}
              actions={
                <Link href="/dashboard/returns/new">
                  <Button size="sm">{t.createBtn}</Button>
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.returnNumber}</TableHead>
                    <TableHead>{t.reasonLabel}</TableHead>
                    <TableHead>{t.statusLabel}</TableHead>
                    <TableHead>{t.trackingLabel}</TableHead>
                    <TableHead>{t.requestedAtLabel}</TableHead>
                    <TableHead>{t.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {returnsList.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs">
                        <div className="flex items-center gap-2">
                          <span>{r.returnNumber}</span>
                          {r.isDemo ? <Badge variant="warning">{t.demoBadge}</Badge> : null}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-sm">{r.reason}</TableCell>
                      <TableCell>
                        <Badge variant={getReturnBadgeVariant(r.status)}>{r.status}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {r.returnTrackingNumber ?? '—'}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {new Date(r.requestedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Link href={`/dashboard/returns/${r.id}`}>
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
