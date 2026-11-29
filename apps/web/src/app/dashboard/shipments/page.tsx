'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, Plus, Search } from 'lucide-react';
import type { PaginatedResponse, ShipmentDto, ShipmentStatusType } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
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
];

function getStatusVariant(
  status: ShipmentStatusType,
): 'success' | 'warning' | 'danger' | 'info' {
  switch (status) {
    case 'LABEL_READY':
    case 'BOOKED':
      return 'success';
    case 'FAILED':
    case 'CANCELLED':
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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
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
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  const totalPages = Math.max(1, Math.ceil(total / 10));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.title}
        description={t.subtitle}
        actions={
          <Link href="/dashboard/shipments/new">
            <Button>
              <Plus className="h-4 w-4" />
              {t.createBtn}
            </Button>
          </Link>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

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
                  ...SHIPMENT_STATUSES.map((s) => ({ value: s, label: s })),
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
                      <TableCell>
                        <Badge variant={getStatusVariant(s.shipmentStatus)}>
                          {s.shipmentStatus}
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
