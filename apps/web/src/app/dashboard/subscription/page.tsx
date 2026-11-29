'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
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
  CardHeader,
  CardTitle,
  EmptyState,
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

export default function MerchantSubscriptionPage() {
  const { dict, locale } = useLocale();
  const t = dict.subscriptionsPage;

  const [activeTab, setActiveTab] = useState('plans');
  const [plans, setPlans] = useState<SubscriptionPlanDto[]>([]);
  const [currentSub, setCurrentSub] = useState<MerchantSubscriptionDto | null>(null);
  const [invoices, setInvoices] = useState<SubscriptionInvoiceDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [plansRes, curRes, invRes] = await Promise.all([
        apiFetch<SubscriptionPlanDto[]>('/subscriptions/plans'),
        apiFetch<{ subscription: MerchantSubscriptionDto | null }>('/subscriptions/current'),
        apiFetch<PaginatedResponse<SubscriptionInvoiceDto>>('/subscriptions/invoices?limit=25'),
      ]);
      setPlans(plansRes ?? []);
      setCurrentSub(curRes.subscription ?? null);
      setInvoices(invRes.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load subscription data');
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubscribeOrSwitch = async (planId: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      if (!currentSub || ['CANCELED', 'EXPIRED'].includes(currentSub.status)) {
        await apiFetch('/subscriptions/start', {
          method: 'POST',
          body: JSON.stringify({ planId }),
        });
      } else {
        await apiFetch('/subscriptions/change-plan', {
          method: 'POST',
          body: JSON.stringify({ newPlanId: planId, effectiveImmediately: true }),
        });
      }
      setSuccess(t.currentTab);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Subscription action failed');
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch('/subscriptions/cancel', {
        method: 'POST',
        body: JSON.stringify({ immediate: false, reason: 'Merchant requested cancellation' }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t.title} description={t.subtitle} />

      {error ? <Alert variant="danger">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'plans',
            label: t.plansTab,
            content: (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {plans.map((p) => (
                  <Card key={p.id}>
                    <CardHeader>
                      <CardTitle>{locale === 'ar' ? p.nameAr : p.nameEn}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="text-2xl font-bold font-mono">
                        {p.price} {p.currency} / {p.billingCycle}
                      </div>
                      <p className="text-xs text-slate-500">
                        {locale === 'ar' ? p.descriptionAr : p.descriptionEn}
                      </p>
                      <Button
                        className="w-full"
                        disabled={busy || currentSub?.planId === p.id}
                        onClick={() => void handleSubscribeOrSwitch(p.id)}
                      >
                        {currentSub ? t.switchPlanBtn : t.subscribeBtn}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ),
          },
          {
            id: 'current',
            label: t.currentTab,
            content: (
              <Card>
                <CardContent className="pt-6 space-y-3 text-sm">
                  {!currentSub ? (
                    <EmptyState
                      icon={<CreditCard className="h-8 w-8 text-slate-400" />}
                      title={t.noData}
                      description={t.subtitle}
                    />
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500">{t.statusLabel}</span>
                        <Badge variant="info">{currentSub.status}</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">{t.billingCycleLabel}</span>
                        <span>{currentSub.billingCycle}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">{t.periodEndLabel}</span>
                        <span className="font-mono">
                          {new Date(currentSub.currentPeriodEnd).toLocaleDateString()}
                        </span>
                      </div>
                      {['TRIALING', 'ACTIVE', 'PAST_DUE'].includes(currentSub.status) &&
                      !currentSub.cancelAtPeriodEnd ? (
                        <div className="pt-3">
                          <Button
                            variant="danger"
                            disabled={busy}
                            onClick={() => void handleCancel()}
                          >
                            {t.cancelBtn}
                          </Button>
                        </div>
                      ) : null}
                    </>
                  )}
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
                  {invoices.length === 0 ? (
                    <EmptyState
                      icon={<CreditCard className="h-8 w-8 text-slate-400" />}
                      title={t.noData}
                      description={t.subtitle}
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t.invoiceNumber}</TableHead>
                          <TableHead>{t.statusLabel}</TableHead>
                          <TableHead>{t.amountLabel}</TableHead>
                          <TableHead>{t.periodEndLabel}</TableHead>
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
                            <TableCell className="font-mono text-xs">
                              {new Date(inv.dueAt).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}
