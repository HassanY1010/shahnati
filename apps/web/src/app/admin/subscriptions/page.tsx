'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import type {
  MerchantSubscriptionDto,
  PaginatedResponse,
  SubscriptionInvoiceDto,
  SubscriptionPlanDto,
} from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  FormField,
  Input,
  Modal,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

interface AdminSubRow extends MerchantSubscriptionDto {
  merchant?: { id: string; name: string };
}

export default function AdminSubscriptionsPage() {
  const { dict, locale } = useLocale();
  const t = dict.adminSubscriptionsPage;
  const ts = dict.subscriptionsPage;

  const [activeTab, setActiveTab] = useState('plans');
  const [plans, setPlans] = useState<SubscriptionPlanDto[]>([]);
  const [subs, setSubs] = useState<AdminSubRow[]>([]);
  const [invoices, setInvoices] = useState<SubscriptionInvoiceDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [planCode, setPlanCode] = useState('');
  const [planNameAr, setPlanNameAr] = useState('');
  const [planNameEn, setPlanNameEn] = useState('');
  const [planPrice, setPlanPrice] = useState('199.00');

  const [payInvoiceId, setPayInvoiceId] = useState<string | null>(null);
  const [paymentRef, setPaymentRef] = useState('');

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [pRes, sRes, iRes] = await Promise.all([
        apiFetch<SubscriptionPlanDto[]>('/admin/subscriptions/plans'),
        apiFetch<PaginatedResponse<AdminSubRow>>('/admin/subscriptions?limit=25'),
        apiFetch<PaginatedResponse<SubscriptionInvoiceDto>>('/admin/subscriptions/invoices?limit=25'),
      ]);
      setPlans(pRes ?? []);
      setSubs(sRes.items ?? []);
      setInvoices(iRes.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin subscriptions');
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/subscriptions/plans', {
        method: 'POST',
        body: JSON.stringify({
          code: planCode.trim(),
          nameAr: planNameAr.trim(),
          nameEn: planNameEn.trim(),
          price: planPrice.trim(),
          billingCycle: 'MONTHLY',
        }),
      });
      setCreateOpen(false);
      setPlanCode('');
      setPlanNameAr('');
      setPlanNameEn('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create plan');
    }
  };

  const handlePayInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoiceId || !paymentRef.trim()) return;
    try {
      await apiFetch(`/admin/subscriptions/invoices/${payInvoiceId}/pay`, {
        method: 'POST',
        body: JSON.stringify({ paymentReference: paymentRef.trim() }),
      });
      setPayInvoiceId(null);
      setPaymentRef('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record manual payment');
    }
  };

  const handleStatusChange = async (id: string, status: 'ACTIVE' | 'SUSPENDED') => {
    try {
      await apiFetch(`/admin/subscriptions/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.title}
        description={t.subtitle}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t.createPlanBtn}
          </Button>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'plans',
            label: t.plansTab,
            content: (
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>{ts.amountLabel}</TableHead>
                        <TableHead>{ts.billingCycleLabel}</TableHead>
                        <TableHead>{ts.statusLabel}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {plans.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-mono text-xs">{p.code}</TableCell>
                          <TableCell>{locale === 'ar' ? p.nameAr : p.nameEn}</TableCell>
                          <TableCell className="font-mono">
                            {p.price} {p.currency}
                          </TableCell>
                          <TableCell>{p.billingCycle}</TableCell>
                          <TableCell>
                            <Badge variant={p.isActive ? 'success' : 'danger'}>
                              {p.isActive ? 'ACTIVE' : 'INACTIVE'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'subscriptions',
            label: t.subscriptionsTab,
            content: (
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Merchant</TableHead>
                        <TableHead>Plan</TableHead>
                        <TableHead>{ts.statusLabel}</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subs.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell>{s.merchant?.name ?? s.merchantId}</TableCell>
                          <TableCell>{s.plan?.code ?? s.planId}</TableCell>
                          <TableCell>
                            <Badge variant="info">{s.status}</Badge>
                          </TableCell>
                          <TableCell className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void handleStatusChange(s.id, 'ACTIVE')}
                            >
                              {t.activateBtn}
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => void handleStatusChange(s.id, 'SUSPENDED')}
                            >
                              {t.suspendBtn}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'invoices',
            label: t.invoicesTab,
            content: (
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{ts.invoiceNumber}</TableHead>
                        <TableHead>{ts.statusLabel}</TableHead>
                        <TableHead>{ts.amountLabel}</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoices.map((inv) => (
                        <TableRow key={inv.id}>
                          <TableCell className="font-mono text-xs">
                            {inv.invoiceNumber}
                          </TableCell>
                          <TableCell>
                            <Badge variant={inv.status === 'PAID' ? 'success' : 'warning'}>
                              {inv.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono">
                            {inv.totalAmount} {inv.currency}
                          </TableCell>
                          <TableCell>
                            {inv.status !== 'PAID' && inv.status !== 'VOID' ? (
                              <Button
                                size="sm"
                                onClick={() => setPayInvoiceId(inv.id)}
                              >
                                {t.recordPaymentBtn}
                              </Button>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ),
          },
        ]}
      />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={t.createPlanBtn}>
        <form onSubmit={handleCreatePlan} className="space-y-3">
          <FormField label="Code" required>
            <Input value={planCode} onChange={(e) => setPlanCode(e.target.value)} required />
          </FormField>
          <FormField label="Name (AR)" required>
            <Input value={planNameAr} onChange={(e) => setPlanNameAr(e.target.value)} required />
          </FormField>
          <FormField label="Name (EN)" required>
            <Input value={planNameEn} onChange={(e) => setPlanNameEn(e.target.value)} required />
          </FormField>
          <FormField label="Price (SAR)" required>
            <Input value={planPrice} onChange={(e) => setPlanPrice(e.target.value)} required />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              {dict.returnsPage.closeBtn}
            </Button>
            <Button type="submit">{dict.returnsPage.confirmBtn}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={payInvoiceId !== null}
        onClose={() => setPayInvoiceId(null)}
        title={t.recordPaymentBtn}
      >
        <form onSubmit={handlePayInvoice} className="space-y-3">
          <FormField label={t.paymentRefLabel} required>
            <Input value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} required />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayInvoiceId(null)}>
              {dict.returnsPage.closeBtn}
            </Button>
            <Button type="submit">{dict.returnsPage.confirmBtn}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
