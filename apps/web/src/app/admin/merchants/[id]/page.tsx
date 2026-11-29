'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import type { AuditLogItemDto, MerchantMemberDto, MerchantProfileDto } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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

interface MerchantDetailResponse extends MerchantProfileDto {
  members: MerchantMemberDto[];
  auditLogs: AuditLogItemDto[];
}

export default function AdminMerchantDetailPage() {
  const params = useParams<{ id: string }>();
  const { dict, locale } = useLocale();
  const [detail, setDetail] = useState<MerchantDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<MerchantDetailResponse>(`/admin/merchants/${params.id}`);
      setDetail(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError, params.id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={detail?.name ?? dict.admin.merchantDetailTitle}
        description={detail?.slug}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.admin.shellTitle, href: '/admin' },
          { label: dict.admin.merchantsTitle, href: '/admin/merchants' },
          { label: detail?.name ?? dict.admin.merchantDetailTitle },
        ]}
        actions={
          detail ? (
            <Badge
              variant={
                detail.status === 'ACTIVE'
                  ? 'success'
                  : detail.status === 'SUSPENDED'
                    ? 'danger'
                    : 'warning'
              }
              dot
            >
              {detail.status}
            </Badge>
          ) : null
        }
      />

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : detail ? (
        <div className="space-y-6">
          {detail.suspensionReason ? (
            <Alert variant="danger" title={dict.admin.suspendReasonLabel}>
              {detail.suspensionReason}
            </Alert>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>{dict.merchantMgmt.membersTitle}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{dict.auth.fullNameLabel}</TableHead>
                    <TableHead>{dict.auth.emailLabel}</TableHead>
                    <TableHead>{dict.merchantMgmt.roleLabel}</TableHead>
                    <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.members.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">{m.user.fullName}</TableCell>
                      <TableCell dir="ltr" className="text-xs">{m.user.email}</TableCell>
                      <TableCell>
                        <Badge variant="neutral">{m.role.code}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={m.status === 'ACTIVE' ? 'success' : 'danger'} dot>
                          {m.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{dict.admin.auditTitle}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Action</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.auditLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {log.action}
                      </TableCell>
                      <TableCell className="text-xs text-[var(--shn-ink-secondary)]">
                        {log.entityType}
                      </TableCell>
                      <TableCell className="tabular-nums text-xs text-[var(--shn-ink-muted)]">
                        {new Date(log.createdAt).toLocaleString(
                          locale === 'ar' ? 'ar-SA' : 'en-US',
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
