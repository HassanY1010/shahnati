'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Truck } from 'lucide-react';
import type { CarrierAccountDto, CarrierDto, PaginatedResponse } from '@shahnati/shared';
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
  FormField,
  Input,
  Modal,
  PageHeader,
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

export default function CarriersPage() {
  const { dict, locale } = useLocale();
  const { notify } = useToast();

  const [carriers, setCarriers] = useState<CarrierDto[]>([]);
  const [accounts, setAccounts] = useState<CarrierAccountDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [selectedCarrierId, setSelectedCarrierId] = useState('');
  const [accountLabel, setAccountLabel] = useState('');
  const [credKey1, setCredKey1] = useState('');
  const [credKey2, setCredKey2] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CarrierAccountDto | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cList, aList] = await Promise.all([
        apiFetch<CarrierDto[]>('/carriers'),
        apiFetch<PaginatedResponse<CarrierAccountDto>>('/carrier-accounts?limit=50'),
      ]);
      setCarriers(cList);
      setAccounts(aList.items);
      if (cList[0] && !selectedCarrierId) {
        setSelectedCarrierId(cList[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.genericError);
    } finally {
      setLoading(false);
    }
  }, [dict.auth.genericError, selectedCarrierId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedCarrier = carriers.find((c) => c.id === selectedCarrierId);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCarrier) return;
    setSubmitting(true);

    const credentials: Record<string, string> = {};
    if (selectedCarrier.adapterKey === 'DEMO_CARRIER_A' && credKey1 && credKey2) {
      credentials['apiKey'] = credKey1;
      credentials['accountNumber'] = credKey2;
    } else if (selectedCarrier.adapterKey === 'DEMO_CARRIER_B' && credKey1 && credKey2) {
      credentials['clientId'] = credKey1;
      credentials['clientSecret'] = credKey2;
    } else if (selectedCarrier.adapterKey === 'DEMO_CARRIER_C' && credKey1) {
      credentials['token'] = credKey1;
    }

    try {
      await apiFetch('/carrier-accounts', {
        method: 'POST',
        body: JSON.stringify({
          carrierId: selectedCarrier.id,
          accountLabel,
          ...(Object.keys(credentials).length > 0 ? { credentials } : {}),
        }),
      });
      setAddOpen(false);
      setAccountLabel('');
      setCredKey1('');
      setCredKey2('');
      notify({ title: dict.carriersPage.addAccountBtn, type: 'success' });
      await loadData();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestConnection = async (accountId: string) => {
    try {
      const res = await apiFetch<{ connectionStatus: string; message: string }>(
        `/carrier-accounts/${accountId}/test-connection`,
        { method: 'POST' },
      );
      notify({ title: res.connectionStatus, description: res.message, type: 'info' });
      await loadData();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    }
  };

  const handleToggleStatus = async (account: CarrierAccountDto) => {
    const nextStatus = account.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    try {
      await apiFetch(`/carrier-accounts/${account.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadData();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/carrier-accounts/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      notify({
        title: err instanceof Error ? err.message : dict.auth.genericError,
        type: 'danger',
      });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title={dict.carriersPage.title}
        description={dict.carriersPage.subtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.carriersPage.title },
        ]}
        actions={
          <Button
            variant="primary"
            onClick={() => setAddOpen(true)}
            disabled={carriers.length === 0}
          >
            <Plus className="h-4 w-4" />
            <span>{dict.carriersPage.addAccountBtn}</span>
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[var(--shn-ink-primary)]">
              {dict.carriersPage.availableTitle}
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {carriers.map((c) => (
                <Card key={c.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="flex items-center gap-2">
                        <Truck className="h-4 w-4 text-[var(--shn-primary)]" />
                        <span>{locale === 'ar' ? c.nameAr : c.nameEn}</span>
                      </CardTitle>
                      {c.isDemo ? <Badge variant="warning">{dict.carriersPage.demoBadge}</Badge> : null}
                    </div>
                    <CardDescription>
                      {locale === 'ar' ? c.descriptionAr : c.descriptionEn}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between">
                    <span className="tabular-nums text-xs text-[var(--shn-ink-muted)]">
                      {dict.carriersPage.maxWeightLabel}: {c.capability?.maxWeightKg ?? '—'}
                    </span>
                    <Link href={`/dashboard/carriers/${c.id}`}>
                      <Button variant="outline" size="sm">
                        {dict.carriersPage.capabilitiesTitle}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[var(--shn-ink-primary)]">
              {dict.carriersPage.accountsTitle}
            </h2>
            {accounts.length === 0 ? (
              <EmptyState title={dict.common.noData} description={dict.carriersPage.subtitle} />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{dict.carriersPage.accountLabel}</TableHead>
                    <TableHead>{dict.carriersPage.title}</TableHead>
                    <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
                    <TableHead>{dict.carriersPage.connectionStatusLabel}</TableHead>
                    <TableHead>{dict.merchantMgmt.actionsLabel}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((acc) => (
                    <TableRow key={acc.id}>
                      <TableCell className="font-semibold">{acc.accountLabel}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>
                            {acc.carrier
                              ? locale === 'ar'
                                ? acc.carrier.nameAr
                                : acc.carrier.nameEn
                              : acc.carrierId}
                          </span>
                          {acc.carrier?.isDemo ? (
                            <Badge variant="warning">DEMO</Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={acc.status === 'ACTIVE' ? 'success' : 'danger'} dot>
                          {acc.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            acc.connectionStatus === 'CONNECTED'
                              ? 'success'
                              : acc.connectionStatus === 'SIMULATED_READY'
                                ? 'info'
                                : acc.connectionStatus === 'ERROR'
                                  ? 'danger'
                                  : 'neutral'
                          }
                        >
                          {acc.connectionStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void handleTestConnection(acc.id)}
                          >
                            {dict.carriersPage.testSimBtn}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleToggleStatus(acc)}
                          >
                            {acc.status === 'ACTIVE'
                              ? dict.carriersPage.disableBtn
                              : dict.carriersPage.enableBtn}
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setDeleteTarget(acc)}
                          >
                            {dict.carriersPage.deleteBtn}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        </>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={dict.carriersPage.addAccountBtn}
        closeLabel={dict.common.close}
      >
        <form onSubmit={handleCreateAccount} className="space-y-4">
          <Alert variant="info">{dict.carriersPage.credentialsNote}</Alert>
          <FormField label={dict.carriersPage.title} htmlFor="ca-carrier" required>
            <Select
              id="ca-carrier"
              value={selectedCarrierId}
              onChange={(e) => setSelectedCarrierId(e.target.value)}
              options={carriers.map((c) => ({
                value: c.id,
                label: `${locale === 'ar' ? c.nameAr : c.nameEn}${c.isDemo ? ' [DEMO]' : ''}`,
              }))}
            />
          </FormField>
          <FormField label={dict.carriersPage.accountLabel} htmlFor="ca-label" required>
            <Input
              id="ca-label"
              value={accountLabel}
              onChange={(e) => setAccountLabel(e.target.value)}
              required
            />
          </FormField>
          <FormField
            label={
              selectedCarrier?.adapterKey === 'DEMO_CARRIER_B'
                ? 'Demo Client ID'
                : selectedCarrier?.adapterKey === 'DEMO_CARRIER_C'
                  ? 'Demo Token'
                  : 'Demo API Key'
            }
            htmlFor="ca-k1"
          >
            <Input
              id="ca-k1"
              type="password"
              dir="ltr"
              value={credKey1}
              onChange={(e) => setCredKey1(e.target.value)}
            />
          </FormField>
          {selectedCarrier?.adapterKey !== 'DEMO_CARRIER_C' ? (
            <FormField
              label={
                selectedCarrier?.adapterKey === 'DEMO_CARRIER_B'
                  ? 'Demo Client Secret'
                  : 'Demo Account Number'
              }
              htmlFor="ca-k2"
            >
              <Input
                id="ca-k2"
                type="password"
                dir="ltr"
                value={credKey2}
                onChange={(e) => setCredKey2(e.target.value)}
              />
            </FormField>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              {dict.common.cancel}
            </Button>
            <Button type="submit" variant="primary" loading={submitting}>
              {dict.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={dict.carriersPage.deleteConfirmTitle}
        closeLabel={dict.common.close}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              {dict.common.cancel}
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()}>
              {dict.carriersPage.deleteBtn}
            </Button>
          </>
        }
      >
        <p>{dict.carriersPage.deleteConfirmBody}</p>
      </Modal>
    </div>
  );
}
