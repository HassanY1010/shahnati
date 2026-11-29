'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Wallet } from 'lucide-react';
import type {
  CodCollectionDto,
  PaginatedResponse,
  SettlementDto,
  WalletSummaryDto,
  WalletTransactionDto,
} from '@shahnati/shared';
import { SimpleBarChart } from '@/components/charts/AnalyticsCharts';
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

export default function MerchantFinancePage() {
  const { dict } = useLocale();
  const t = dict.financePage;

  const [activeTab, setActiveTab] = useState('transactions');
  const [wallet, setWallet] = useState<WalletSummaryDto | null>(null);
  const [txs, setTxs] = useState<WalletTransactionDto[]>([]);
  const [cods, setCods] = useState<CodCollectionDto[]>([]);
  const [settlements, setSettlements] = useState<SettlementDto[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadFinance = useCallback(async () => {
    setError(null);
    try {
      const [w, txRes, codRes, stlRes] = await Promise.all([
        apiFetch<WalletSummaryDto>('/finance/wallet'),
        apiFetch<PaginatedResponse<WalletTransactionDto>>('/finance/wallet/transactions?limit=25'),
        apiFetch<PaginatedResponse<CodCollectionDto>>('/finance/cod?limit=25'),
        apiFetch<PaginatedResponse<SettlementDto>>('/finance/settlements?limit=25'),
      ]);
      setWallet(w);
      setTxs(txRes.items ?? []);
      setCods(codRes.items ?? []);
      setSettlements(stlRes.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load financial data');
    }
  }, []);

  useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  const handleDownloadStatement = async (settlementId: string, settlementNumber: string) => {
    try {
      const statement = await apiFetch<Record<string, unknown>>(
        `/finance/settlements/${settlementId}/statement`,
      );
      const blob = new Blob([JSON.stringify(statement, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${settlementNumber}-statement.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download statement');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t.title} description={t.subtitle} />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-slate-500">{t.availableBalance}</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold font-mono">
            {wallet?.availableBalance ?? '0.00'} {wallet?.currency ?? 'SAR'}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-slate-500">{t.pendingCodBalance}</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold font-mono">
            {wallet?.pendingCodBalance ?? '0.00'} {wallet?.currency ?? 'SAR'}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-slate-500">{t.reservedBalance}</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold font-mono">
            {wallet?.reservedBalance ?? '0.00'} {wallet?.currency ?? 'SAR'}
          </CardContent>
        </Card>
      </div>

      {wallet ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleBarChart
              emptyLabel={dict.common.noData}
              data={[
                { label: t.availableBalance, value: Number(wallet.availableBalance) || 0 },
                { label: t.pendingCodBalance, value: Number(wallet.pendingCodBalance) || 0 },
                { label: t.reservedBalance, value: Number(wallet.reservedBalance) || 0 },
              ]}
            />
          </CardContent>
        </Card>
      ) : null}

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        items={[
          {
            id: 'transactions',
            label: t.transactionsTab,
            content: (
              <Card>
                <CardContent className="pt-6">
                  {txs.length === 0 ? (
                    <EmptyState
                      icon={<Wallet className="h-8 w-8 text-slate-400" />}
                      title={t.noData}
                      description={t.subtitle}
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t.descriptionLabel}</TableHead>
                          <TableHead>{t.directionLabel}</TableHead>
                          <TableHead>{t.amountLabel}</TableHead>
                          <TableHead>{t.balanceAfterLabel}</TableHead>
                          <TableHead>{t.dateLabel}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {txs.map((tx) => (
                          <TableRow key={tx.id}>
                            <TableCell className="text-sm">{tx.description}</TableCell>
                            <TableCell>
                              <Badge variant={tx.direction === 'CREDIT' ? 'success' : 'warning'}>
                                {tx.direction}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono">
                              {tx.amount} {tx.currency}
                            </TableCell>
                            <TableCell className="font-mono">
                              {tx.balanceAfter} {tx.currency}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {new Date(tx.createdAt).toLocaleString()}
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
          {
            id: 'cod',
            label: t.codTab,
            content: (
              <Card>
                <CardContent className="pt-6">
                  {cods.length === 0 ? (
                    <EmptyState
                      icon={<Wallet className="h-8 w-8 text-slate-400" />}
                      title={t.noData}
                      description={t.subtitle}
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t.statusLabel}</TableHead>
                          <TableHead>{t.codExpected}</TableHead>
                          <TableHead>{t.codCollected}</TableHead>
                          <TableHead>{t.codRemitted}</TableHead>
                          <TableHead>{t.dateLabel}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {cods.map((c) => (
                          <TableRow key={c.id}>
                            <TableCell>
                              <Badge variant="info">{c.status}</Badge>
                            </TableCell>
                            <TableCell className="font-mono">
                              {c.expectedAmount} {c.currency}
                            </TableCell>
                            <TableCell className="font-mono">
                              {c.collectedAmount ?? '—'}
                            </TableCell>
                            <TableCell className="font-mono">
                              {c.remittedAmount} {c.currency}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {new Date(c.createdAt).toLocaleDateString()}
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
          {
            id: 'settlements',
            label: t.settlementsTab,
            content: (
              <Card>
                <CardContent className="pt-6">
                  {settlements.length === 0 ? (
                    <EmptyState
                      icon={<Wallet className="h-8 w-8 text-slate-400" />}
                      title={t.noData}
                      description={t.subtitle}
                    />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t.settlementNumber}</TableHead>
                          <TableHead>{t.statusLabel}</TableHead>
                          <TableHead>{t.netPayout}</TableHead>
                          <TableHead>{t.dateLabel}</TableHead>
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
                            <TableCell className="font-mono font-semibold">
                              {s.netPayoutAmount} {s.currency}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {new Date(s.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  void handleDownloadStatement(s.id, s.settlementNumber)
                                }
                              >
                                <Download className="h-4 w-4" />
                                {t.downloadStatement}
                              </Button>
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
