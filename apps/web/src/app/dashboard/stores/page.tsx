'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import type { PaginatedResponse, StoreDto, StorePlatformType } from '@shahnati/shared';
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
  useToast,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function StoresPage() {
  const { dict } = useLocale();
  const { notify } = useToast();
  const [data, setData] = useState<PaginatedResponse<StoreDto> | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<StorePlatformType>('MANUAL');
  const [externalStoreId, setExternalStoreId] = useState('');
  const [storeUrl, setStoreUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadStores = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const res = await apiFetch<PaginatedResponse<StoreDto>>(`/stores?${qs.toString()}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError, page, search]);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/stores', {
        method: 'POST',
        body: JSON.stringify({
          name,
          platform,
          externalStoreId: externalStoreId || undefined,
          storeUrl: storeUrl || undefined,
        }),
      });
      setCreateOpen(false);
      setName('');
      setExternalStoreId('');
      setStoreUrl('');
      notify({ title: dict.storesPage.addBtn, type: 'success' });
      await loadStores();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestConnection = async (storeId: string) => {
    try {
      const res = await apiFetch<{ status: string; message: string }>(
        `/stores/${storeId}/test-connection`,
        { method: 'POST' },
      );
      notify({ title: res.status, description: res.message, type: 'info' });
      await loadStores();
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
        title={dict.storesPage.title}
        description={dict.storesPage.subtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.storesPage.title },
        ]}
        actions={
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>{dict.storesPage.addBtn}</span>
          </Button>
        }
      />

      <div className="max-w-sm">
        <Input
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder={dict.merchantMgmt.searchPlaceholder}
        />
      </div>

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : !data || data.items.length === 0 ? (
        <EmptyState title={dict.common.noData} description={dict.storesPage.subtitle} />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{dict.storesPage.nameLabel}</TableHead>
                <TableHead>{dict.storesPage.platformLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
                <TableHead>{dict.storesPage.integrationLabel}</TableHead>
                <TableHead>{dict.merchantMgmt.actionsLabel}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((store) => (
                <TableRow key={store.id}>
                  <TableCell className="font-semibold">{store.name}</TableCell>
                  <TableCell>
                    <Badge variant="neutral">{store.platform}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={store.status === 'ACTIVE' ? 'success' : 'danger'} dot>
                      {store.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        store.integrationStatus === 'CONNECTED'
                          ? 'success'
                          : store.integrationStatus === 'ERROR'
                            ? 'danger'
                            : 'info'
                      }
                    >
                      {store.integrationStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleTestConnection(store.id)}
                    >
                      {dict.storesPage.testConnBtn}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={dict.storesPage.addBtn}
        closeLabel={dict.common.close}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <FormField label={dict.storesPage.nameLabel} htmlFor="st-name" required>
            <Input
              id="st-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </FormField>
          <FormField label={dict.storesPage.platformLabel} htmlFor="st-platform" required>
            <Select
              id="st-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as StorePlatformType)}
              options={[
                { value: 'MANUAL', label: 'MANUAL' },
                { value: 'SALLA', label: 'SALLA' },
                { value: 'ZID', label: 'ZID' },
                { value: 'SHOPIFY', label: 'SHOPIFY' },
                { value: 'CUSTOM_API', label: 'CUSTOM_API' },
              ]}
            />
          </FormField>
          <FormField label={dict.storesPage.externalIdLabel} htmlFor="st-ext">
            <Input
              id="st-ext"
              dir="ltr"
              value={externalStoreId}
              onChange={(e) => setExternalStoreId(e.target.value)}
            />
          </FormField>
          <FormField label={dict.storesPage.urlLabel} htmlFor="st-url">
            <Input
              id="st-url"
              type="url"
              dir="ltr"
              placeholder="https://example.com"
              value={storeUrl}
              onChange={(e) => setStoreUrl(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {dict.common.save}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
