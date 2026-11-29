'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { AuditLogItemDto, PaginatedResponse } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  EmptyState,
  PageHeader,
  Pagination,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function AdminAuditLogsPage() {
  const { dict, locale } = useLocale();
  const [data, setData] = useState<PaginatedResponse<AuditLogItemDto> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<PaginatedResponse<AuditLogItemDto>>(
        `/admin/audit-logs?page=${page}&limit=15`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError, page]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.admin.auditTitle}
        description={dict.admin.auditSubtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.admin.shellTitle, href: '/admin' },
          { label: dict.admin.auditTitle },
        ]}
      />

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : !data || data.items.length === 0 ? (
        <EmptyState title={dict.common.noData} description={dict.admin.auditSubtitle} />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.admin.actionLabel}</TableHead>
                <TableHead>{dict.admin.entityLabel}</TableHead>
                <TableHead>{dict.admin.actorLabel}</TableHead>
                <TableHead>{dict.admin.timestampLabel}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>
                    <Badge variant="info">{log.action}</Badge>
                  </TableCell>
                  <TableCell dir="ltr" className="font-mono text-xs">
                    {log.entityType} ({log.entityId.slice(0, 8)}...)
                  </TableCell>
                  <TableCell dir="ltr" className="font-mono text-xs text-[var(--shn-ink-muted)]">
                    {log.actorUserId ? `${log.actorUserId.slice(0, 8)}...` : 'SYSTEM'}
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
          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
