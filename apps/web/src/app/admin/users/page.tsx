'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { AdminUserListItem, PaginatedResponse } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Input,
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
  useToast,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function AdminUsersPage() {
  const { dict, locale } = useLocale();
  const { notify } = useToast();

  const [data, setData] = useState<PaginatedResponse<AdminUserListItem> | null>(null);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(activeFilter ? { isActive: activeFilter } : {}),
      });
      const res = await apiFetch<PaginatedResponse<AdminUserListItem>>(
        `/admin/users?${qs.toString()}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [activeFilter, dict.auth.genericError, page, search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleToggleUser = async (user: AdminUserListItem) => {
    try {
      await apiFetch(`/admin/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      notify({
        title: user.isActive ? dict.admin.deactivateUserAction : dict.admin.activateUserAction,
        type: 'success',
      });
      await loadUsers();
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
        title={dict.admin.usersTitle}
        description={dict.admin.usersSubtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.admin.shellTitle, href: '/admin' },
          { label: dict.admin.usersTitle },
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
            value={activeFilter}
            onChange={(e) => {
              setPage(1);
              setActiveFilter(e.target.value);
            }}
            options={[
              { value: '', label: dict.admin.allStatuses },
              { value: 'true', label: 'ACTIVE' },
              { value: 'false', label: 'DISABLED' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : !data || data.items.length === 0 ? (
        <EmptyState title={dict.common.noData} description={dict.admin.usersSubtitle} />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.auth.fullNameLabel}</TableHead>
                <TableHead>{dict.auth.emailLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
                <TableHead>{dict.admin.membersCountLabel}</TableHead>
                <TableHead>{dict.admin.lastLoginLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.actionsLabel}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.fullName}</TableCell>
                  <TableCell dir="ltr" className="text-xs text-[var(--shn-ink-secondary)]">
                    {u.email}
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.isActive ? 'success' : 'danger'} dot>
                      {u.isActive ? 'ACTIVE' : 'DISABLED'}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">{u.memberships.length}</TableCell>
                  <TableCell className="tabular-nums text-xs text-[var(--shn-ink-muted)]">
                    {u.lastLoginAt
                      ? new Date(u.lastLoginAt).toLocaleString(
                          locale === 'ar' ? 'ar-SA' : 'en-US',
                        )
                      : '—'}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant={u.isActive ? 'danger' : 'outline'}
                      size="sm"
                      onClick={() => void handleToggleUser(u)}
                    >
                      {u.isActive ? dict.admin.deactivateUserAction : dict.admin.activateUserAction}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
