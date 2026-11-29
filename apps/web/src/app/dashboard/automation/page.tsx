'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Zap } from 'lucide-react';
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
  Input,
  PageHeader,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

interface AutomationRuleItem {
  id: string;
  name: string;
  triggerType: string;
  isActive: boolean;
  priority: number;
}

export default function AutomationPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';

  const [items, setItems] = useState<AutomationRuleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState('ORDER_CREATED');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<AutomationRuleItem[]>('/automation');
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load rules');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/automation', {
        method: 'POST',
        body: JSON.stringify({ name, triggerType }),
      });
      setName('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create rule');
    }
  };

  const handleToggle = async (id: string) => {
    try {
      await apiFetch(`/automation/${id}/toggle`, { method: 'PATCH' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle rule');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/automation/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete rule');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.nav.items.automation.label}
        description={dict.nav.items.automation.description}
        actions={
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            <span>{isAr ? 'إضافة قاعدة' : 'Add Rule'}</span>
          </Button>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isAr ? 'قاعدة أتمتة جديدة' : 'New Automation Rule'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={isAr ? 'اسم القاعدة' : 'Rule Name'} required />
              <Select
                value={triggerType}
                onChange={(e) => setTriggerType(e.target.value)}
                options={[
                  { value: 'ORDER_CREATED', label: isAr ? 'عند إنشاء طلب' : 'On Order Created' },
                  { value: 'COD_ORDER', label: isAr ? 'للطلبات الدفع عند الاستلام' : 'On COD Order' },
                  { value: 'HIGH_WEIGHT', label: isAr ? 'للشحنات الثقيلة' : 'On Heavy Shipment' },
                ]}
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  {dict.common.cancel}
                </Button>
                <Button type="submit">{dict.common.save}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">{dict.common.loading}</div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Zap className="h-8 w-8 text-slate-400" />}
              title={isAr ? 'لا توجد قواعد أتمتة' : 'No automation rules'}
              description={dict.nav.items.automation.description}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{isAr ? 'القاعدة' : 'Rule'}</TableHead>
                    <TableHead>{isAr ? 'الحدث' : 'Trigger'}</TableHead>
                    <TableHead>{isAr ? 'الحالة' : 'Status'}</TableHead>
                    <TableHead>{isAr ? 'إجراءات' : 'Actions'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.name}</TableCell>
                      <TableCell className="font-mono text-xs">{r.triggerType}</TableCell>
                      <TableCell>
                        <Badge variant={r.isActive ? 'success' : 'neutral'}>
                          {r.isActive ? (isAr ? 'مفعلة' : 'Active') : (isAr ? 'معطلة' : 'Paused')}
                        </Badge>
                      </TableCell>
                      <TableCell className="flex items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleToggle(r.id)}>
                          {r.isActive ? (isAr ? 'إيقاف' : 'Pause') : (isAr ? 'تفعيل' : 'Enable')}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDelete(r.id)}>
                          <Trash2 className="h-4 w-4 text-rose-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
