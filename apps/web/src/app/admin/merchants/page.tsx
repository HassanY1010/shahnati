'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { AdminMerchantListItem, PaginatedResponse } from '@shahnati/shared';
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
  Textarea,
  useToast,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function AdminMerchantsPage() {
  const { dict, locale } = useLocale();
  const { notify } = useToast();

  const [data, setData] = useState<PaginatedResponse<AdminMerchantListItem> | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [suspendTarget, setSuspendTarget] = useState<AdminMerchantListItem | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadMerchants = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      const res = await apiFetch<PaginatedResponse<AdminMerchantListItem>>(
        `/admin/merchants?${qs.toString()}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError, page, search, statusFilter]);

  useEffect(() => {
    void loadMerchants();
  }, [loadMerchants]);

  const handleSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendTarget) return;
    setActionLoading(true);
    try {
      await apiFetch(`/admin/merchants/${suspendTarget.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'SUSPENDED', reason: suspendReason }),
      });
      setSuspendTarget(null);
      setSuspendReason('');
      notify({ title: dict.admin.suspendAction, type: 'success' });
      await loadMerchants();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivate = async (merchant: AdminMerchantListItem) => {
    try {
      await apiFetch(`/admin/merchants/${merchant.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'ACTIVE' }),
      });
      notify({ title: dict.admin.reactivateAction, type: 'success' });
      await loadMerchants();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.admin.merchantsTitle}
        description={dict.admin.merchantsSubtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.admin.shellTitle, href: '/admin' },
          { label: dict.admin.merchantsTitle },
        ]}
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
        <div className="w-48">
          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            options={[
              { value: '', label: dict.admin.allStatuses },
              { value: 'ACTIVE', label: 'ACTIVE' },
              { value: 'SUSPENDED', label: 'SUSPENDED' },
              { value: 'PENDING', label: 'PENDING' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : !data || data.items.length === 0 ? (
        <EmptyState title={dict.common.noData} description={dict.admin.merchantsSubtitle} />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.merchantMgmt.nameLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.slugLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
                <TableHead>{dict.admin.membersCountLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.joinedAtLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.actionsLabel}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-semibold">
                    <Link
                      href={`/admin/merchants/${m.id}`}
                      className="text-[var(--shn-primary)] hover:underline"
                    >
                      {m.name}
                    </Link>
                  </TableCell>
                  <TableCell dir="ltr" className="text-xs text-[var(--shn-ink-secondary)]">
                    {m.slug}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        m.status === 'ACTIVE'
                          ? 'success'
                          : m.status === 'SUSPENDED'
                            ? 'danger'
                            : 'warning'
                      }
                      dot
                    >
                      {m.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{m._count.members}</TableCell>
                  <TableCell className="tabular-nums text-xs text-[var(--shn-ink-muted)]">
                    {new Date(m.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US')}
                  </TableCell>
                  <TableCell>
                    {m.status === 'SUSPENDED' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleReactivate(m)}
                      >
                        {dict.admin.reactivateAction}
                      </Button>
                    ) : (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setSuspendTarget(m)}
                      >
                        {dict.admin.suspendAction}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title={dict.admin.suspendModalTitle}
        closeLabel={dict.common.close}
      >
        <form onSubmit={handleSuspend} className="space-y-4">
          <FormField label={dict.admin.suspendReasonLabel} htmlFor="suspend-reason" required>
            <Textarea
              id="suspend-reason"
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              minLength={3}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSuspendTarget(null)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" variant="danger" loading={actionLoading}>
              {dict.admin.suspendAction}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
