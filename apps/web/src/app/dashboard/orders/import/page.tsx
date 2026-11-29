'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Upload } from 'lucide-react';
import type { OrderImportJobDto } from '@shahnati/shared';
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
  FormField,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useToast,
} from '@/components/ui';
import { apiFetch, refreshAccessSession } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth.store';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') ?? 'http://localhost:4000/api/v1';

export default function OrderImportPage() {
  const { dict } = useLocale();
  const { notify } = useToast();
  const [jobs, setJobs] = useState<OrderImportJobDto[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<OrderImportJobDto[]>('/orders/imports');
      setJobs(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError]);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      let token = useAuthStore.getState().accessToken;
      if (!token) {
        token = await refreshAccessSession();
      }
      const formData = new FormData();
      formData.append('file', file);

      const headers = new Headers();
      if (token) headers.set('Authorization', `Bearer ${token}`);
      const merchantId = useAuthStore.getState().activeMerchantId;
      if (merchantId) headers.set('X-Merchant-Id', merchantId);
      headers.set('Idempotency-Key', `web-${file.name}-${file.size}-${Date.now()}`);

      const res = await fetch(`${API_BASE_URL}/orders/imports`, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message ?? dict.auth.genericError);
      }

      setFile(null);
      notify({ title: dict.ordersPage.uploadBtn, type: 'success' });
      await loadJobs();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.ordersPage.importTitle}
        description={dict.ordersPage.importSubtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.ordersPage.title, href: '/dashboard/orders' },
          { label: dict.ordersPage.importTitle },
        ]}
        actions={
          <Button variant="outline" size="sm" onClick={() => void loadJobs()}>
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{dict.ordersPage.uploadBtn}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <FormField label={dict.ordersPage.fileLabel} htmlFor="import-file" required>
              <input
                id="import-file"
                type="file"
                accept=".csv,.xlsx"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm text-[var(--shn-ink-secondary)] file:me-3 file:rounded-[var(--shn-radius-md)] file:border file:border-[var(--shn-border-strong)] file:bg-[var(--shn-bg-subtle)] file:px-3 file:py-1.5 file:text-xs file:font-semibold"
              />
            </FormField>
            <Button type="submit" variant="primary" loading={uploading} disabled={!file}>
              <Upload className="h-4 w-4" />
              <span>{dict.ordersPage.uploadBtn}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {!loading && jobs.length === 0 ? (
        <EmptyState title={dict.common.noData} description={dict.ordersPage.importSubtitle} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{dict.ordersPage.fileLabel}</TableHead>
              <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
              <TableHead>{dict.ordersPage.rowsSummary}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {jobs.map((job) => (
              <TableRow key={job.id}>
                <TableCell className="font-medium">{job.fileName}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      job.status === 'COMPLETED'
                        ? 'success'
                        : job.status === 'FAILED'
                          ? 'danger'
                          : 'info'
                    }
                    dot
                  >
                    {job.status}
                  </Badge>
                </TableCell>
                <TableCell className="tabular-nums text-xs">
                  {`Total: ${job.totalRows} | OK: ${job.successCount} | Skipped: ${job.skippedCount} | Failed: ${job.failedCount}`}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
