'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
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
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

interface LoyaltySummary {
  pointsBalance: number;
  tier: string;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  transactions: Array<{
    id: string;
    type: string;
    points: number;
    description: string;
    createdAt: string;
  }>;
}

export default function LoyaltyPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';

  const [data, setData] = useState<LoyaltySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<LoyaltySummary>('/loyalty');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load loyalty points');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.nav.items.loyalty.label}
        description={dict.nav.items.loyalty.description}
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">{dict.common.loading}</div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-[var(--shn-ink-muted)]">
                  {isAr ? 'الرصيد الحالي' : 'Current Balance'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[var(--shn-primary)]">{data.pointsBalance}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-[var(--shn-ink-muted)]">
                  {isAr ? 'المستوى' : 'Tier'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Badge variant="primary">{data.tier}</Badge>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-[var(--shn-ink-muted)]">
                  {isAr ? 'إجمالي النقاط المكتسبة' : 'Lifetime Earned'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{data.lifetimeEarned}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{isAr ? 'سجل النقاط' : 'Points History'}</CardTitle>
            </CardHeader>
            <CardContent>
              {data.transactions.length === 0 ? (
                <EmptyState
                  icon={<Award className="h-8 w-8 text-slate-400" />}
                  title={isAr ? 'لا توجد حركات نقاط بعد' : 'No points transactions yet'}
                  description={dict.nav.items.loyalty.description}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{isAr ? 'النوع' : 'Type'}</TableHead>
                      <TableHead>{isAr ? 'النقاط' : 'Points'}</TableHead>
                      <TableHead>{isAr ? 'الوصف' : 'Description'}</TableHead>
                      <TableHead>{isAr ? 'التاريخ' : 'Date'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.transactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell>{tx.type}</TableCell>
                        <TableCell className="font-mono font-bold">{tx.points}</TableCell>
                        <TableCell>{tx.description}</TableCell>
                        <TableCell className="text-xs text-slate-500">
                          {new Date(tx.createdAt).toLocaleDateString(isAr ? 'ar-SA' : 'en-US')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
