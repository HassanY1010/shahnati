'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Box, Plus, Trash2 } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';
import { hasTenantPermission } from '@/lib/auth/permissions';
import { useAuthStore } from '@/stores/auth.store';

interface BoxItem {
  id: string;
  name: string;
  code: string;
  lengthCm: string | number;
  widthCm: string | number;
  heightCm: string | number;
  maxWeightKg: string | number;
}

export default function BoxesPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';
  const user = useAuthStore((s) => s.user);
  const activeMerchantId = useAuthStore((s) => s.activeMerchantId);
  const canManage = hasTenantPermission(user, activeMerchantId, 'tenant:update');

  const [items, setItems] = useState<BoxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [lengthCm, setLengthCm] = useState('30');
  const [widthCm, setWidthCm] = useState('20');
  const [heightCm, setHeightCm] = useState('15');
  const [maxWeightKg, setMaxWeightKg] = useState('10');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<BoxItem[]>('/boxes');
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load boxes');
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
      await apiFetch('/boxes', {
        method: 'POST',
        body: JSON.stringify({
          name,
          code,
          lengthCm: Number(lengthCm),
          widthCm: Number(widthCm),
          heightCm: Number(heightCm),
          maxWeightKg: Number(maxWeightKg),
        }),
      });
      setName('');
      setCode('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create box');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/boxes/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete box');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.nav.items.boxes.label}
        description={dict.nav.items.boxes.description}
        actions={
          canManage ? (
            <Button onClick={() => setShowForm((v) => !v)}>
              <Plus className="h-4 w-4" />
              <span>{isAr ? 'إضافة صندوق' : 'Add Box'}</span>
            </Button>
          ) : null
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {showForm && canManage ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isAr ? 'صندوق تغليف جديد' : 'New Packaging Box'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-3">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={isAr ? 'الاسم' : 'Name'} required />
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder={isAr ? 'الرمز' : 'Code'} required />
              <Input type="number" value={maxWeightKg} onChange={(e) => setMaxWeightKg(e.target.value)} placeholder={isAr ? 'أقصى وزن (كجم)' : 'Max Weight (kg)'} required />
              <Input type="number" value={lengthCm} onChange={(e) => setLengthCm(e.target.value)} placeholder={isAr ? 'الطول (سم)' : 'Length (cm)'} required />
              <Input type="number" value={widthCm} onChange={(e) => setWidthCm(e.target.value)} placeholder={isAr ? 'العرض (سم)' : 'Width (cm)'} required />
              <Input type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} placeholder={isAr ? 'الارتفاع (سم)' : 'Height (cm)'} required />
              <div className="sm:col-span-3 flex justify-end gap-2">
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
              icon={<Box className="h-8 w-8 text-slate-400" />}
              title={isAr ? 'لا توجد صناديق' : 'No boxes yet'}
              description={dict.nav.items.boxes.description}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{isAr ? 'الرمز' : 'Code'}</TableHead>
                    <TableHead>{isAr ? 'الاسم' : 'Name'}</TableHead>
                    <TableHead>{isAr ? 'الأبعاد (سم)' : 'Dimensions (cm)'}</TableHead>
                    <TableHead>{isAr ? 'أقصى وزن' : 'Max Weight'}</TableHead>
                    {canManage ? <TableHead>{isAr ? 'إجراءات' : 'Actions'}</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="font-mono text-xs">{b.code}</TableCell>
                      <TableCell className="font-medium">{b.name}</TableCell>
                      <TableCell className="font-mono text-xs">{b.lengthCm} × {b.widthCm} × {b.heightCm}</TableCell>
                      <TableCell className="tabular-nums text-xs">{b.maxWeightKg} kg</TableCell>
                      {canManage ? (
                        <TableCell>
                          <Button size="sm" variant="ghost" onClick={() => handleDelete(b.id)}>
                            <Trash2 className="h-4 w-4 text-rose-500" />
                          </Button>
                        </TableCell>
                      ) : null}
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
