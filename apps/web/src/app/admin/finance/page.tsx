'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { PaginatedResponse, SettlementDto, WalletSummaryDto } from '@shahnati/shared';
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

interface AdminWalletRow extends WalletSummaryDto {
  merchant?: { id: string; name: string };
}

interface ReconciliationResponse {
  checkedAt: string;
  walletsChecked: number;
  codCollectionsChecked: number;
  discrepancyCount: number;
  discrepancies: Array<{
    type: string;
    entityId: string;
    expected: string;
    actual: string;
    details: string;
  }>;
}

export default function AdminFinancePage() {
  const { dict } = useLocale();
  const t = dict.adminFinancePage;
  const tf = dict.financePage;

  const [activeTab, setActiveTab] = useState('wallets');
  const [wallets, setWallets] = useState<AdminWalletRow[]>([]);
  const [settlements, setSettlements] = useState<SettlementDto[]>([]);
  const [recon, setRecon] = useState<ReconciliationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [paySettlementId, setPaySettlementId] = useState<string | null>(null);
  const [paymentRef, setPaymentRef] = useState('');

  const loadAdminFinance = useCallback(async () => {
    setError(null);
    try {
      const [wRes, sRes, rRes] = await Promise.all([
        apiFetch<AdminWalletRow[]>('/admin/finance/wallets'),
        apiFetch<PaginatedResponse<SettlementDto>>('/admin/finance/settlements?limit=25'),
        apiFetch<ReconciliationResponse>('/admin/finance/reconciliation'),
      ]);
      setWallets(wRes ?? []);
      setSettlements(sRes.items ?? []);
      setRecon(rRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin finance');
    }
  }, []);

  useEffect(() => {
    void loadAdminFinance();
  }, [loadAdminFinance]);

  const handleApprove = async (id: string) => {
    try {
      await apiFetch(`/admin/finance/settlements/${id}/approve`, { method: 'POST' });
      await loadAdminFinance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approve failed');
    }
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paySettlementId || !paymentRef.trim()) return;
    try {
      await apiFetch(`/admin/finance/settlements/${paySettlementId}/pay`, {
        method: 'POST',
        body: JSON.stringify({ paymentReference: paymentRef.trim() }),
      });
      setPaySettlementId(null);
      setPaymentRef('');
      await loadAdminFinance();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t.title} description={t.subtitle} />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'wallets',
            label: t.walletsTab,
            content: (
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t.merchantLabel}</TableHead>
                        <TableHead>{tf.availableBalance}</TableHead>
                        <TableHead>{tf.pendingCodBalance}</TableHead>
                        <TableHead>{tf.reservedBalance}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {wallets.map((w) => (
                        <TableRow key={w.id}>
                          <TableCell>{w.merchant?.name ?? w.merchantId}</TableCell>
                          <TableCell className="font-mono">
                            {w.availableBalance} {w.currency}
                          </TableCell>
                          <TableCell className="font-mono">
                            {w.pendingCodBalance} {w.currency}
                          </TableCell>
                          <TableCell className="font-mono">
                            {w.reservedBalance} {w.currency}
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
            id: 'settlements',
            label: t.settlementsTab,
            content: (
              <Card>
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{tf.settlementNumber}</TableHead>
                        <TableHead>{tf.statusLabel}</TableHead>
                        <TableHead>{tf.netPayout}</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {settlements.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell className="font-mono text-xs">
                            {s.settlementNumber}
                          </TableCell>
                          <TableCell>
                            <Badge variant="info">{s.status}</Badge>
                          </TableCell>
                          <TableCell className="font-mono">
                            {s.netPayoutAmount} {s.currency}
                          </TableCell>
                          <TableCell className="flex gap-2">
                            {s.status === 'PENDING_APPROVAL' ? (
                              <Button size="sm" onClick={() => void handleApprove(s.id)}>
                                {t.approveBtn}
                              </Button>
                            ) : null}
                            {s.status === 'APPROVED' ? (
                              <Button size="sm" onClick={() => setPaySettlementId(s.id)}>
                                {t.payBtn}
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
          {
            id: 'reconciliation',
            label: t.reconciliationTab,
            content: (
              <Card>
                <CardContent className="pt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {t.discrepanciesCount}: {recon?.discrepancyCount ?? 0}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void loadAdminFinance()}
                    >
                      <RefreshCw className="h-4 w-4" />
                      {t.runReconciliationBtn}
                    </Button>
                  </div>
                  {recon?.discrepancies.length === 0 ? (
                    <Alert variant="success">{t.noDiscrepancies}</Alert>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Expected</TableHead>
                          <TableHead>Actual</TableHead>
                          <TableHead>Details</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recon?.discrepancies.map((d, idx) => (
                          <TableRow key={`${d.entityId}-${idx}`}>
                            <TableCell className="font-mono text-xs">{d.type}</TableCell>
                            <TableCell className="font-mono">{d.expected}</TableCell>
                            <TableCell className="font-mono">{d.actual}</TableCell>
                            <TableCell className="text-xs">{d.details}</TableCell>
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

      <Modal
        open={paySettlementId !== null}
        onClose={() => setPaySettlementId(null)}
        title={t.payBtn}
      >
        <form onSubmit={handlePaySubmit} className="space-y-4">
          <FormField label={t.paymentRefLabel} required>
            <Input
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPaySettlementId(null)}
            >
              {dict.returnsPage.closeBtn}
            </Button>
            <Button type="submit">{dict.returnsPage.confirmBtn}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
