'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Trash2, Warehouse } from 'lucide-react';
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

interface WarehouseItem {
  id: string;
  name: string;
  code: string;
  city: string;
  addressLine1: string;
  contactName: string;
  contactPhone: string;
  isDefault: boolean;
  isActive: boolean;
}

export default function WarehousesPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';
  const user = useAuthStore((s) => s.user);
  const activeMerchantId = useAuthStore((s) => s.activeMerchantId);
  const canManage = hasTenantPermission(user, activeMerchantId, 'tenant:update');

  const [items, setItems] = useState<WarehouseItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [city, setCity] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<WarehouseItem[]>(`/warehouses${qs}`);
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load warehouses');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/warehouses', {
        method: 'POST',
        body: JSON.stringify({ name, code, city, addressLine1, contactName, contactPhone }),
      });
      setName('');
      setCode('');
      setCity('');
      setAddressLine1('');
      setContactName('');
      setContactPhone('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create warehouse');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/warehouses/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete warehouse');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.nav.items.warehouses.label}
        description={dict.nav.items.warehouses.description}
        actions={
          canManage ? (
            <Button onClick={() => setShowForm((v) => !v)}>
              <Plus className="h-4 w-4" />
              <span>{isAr ? 'إضافة مستودع' : 'Add Warehouse'}</span>
            </Button>
          ) : null
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {showForm && canManage ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isAr ? 'مستودع جديد' : 'New Warehouse'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={isAr ? 'اسم المستودع' : 'Warehouse Name'} required />
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder={isAr ? 'الرمز (مثل WH-RUH)' : 'Code (e.g. WH-RUH)'} required />
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder={isAr ? 'المدينة' : 'City'} required />
              <Input value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} placeholder={isAr ? 'العنوان' : 'Address'} required />
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder={isAr ? 'اسم المسؤول' : 'Contact Name'} required />
              <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder={isAr ? 'رقم الجوال' : 'Phone'} required />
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
        <CardContent className="pt-6 space-y-4">
          <div className="relative max-w-sm">
            <Search className="h-4 w-4 absolute top-3 start-3 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'بحث بالاسم أو الرمز أو المدينة...' : 'Search name, code, or city...'}
              className="ps-9"
            />
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">{dict.common.loading}</div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Warehouse className="h-8 w-8 text-slate-400" />}
              title={isAr ? 'لا توجد مستودعات' : 'No warehouses yet'}
              description={dict.nav.items.warehouses.description}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{isAr ? 'الرمز' : 'Code'}</TableHead>
                    <TableHead>{isAr ? 'الاسم' : 'Name'}</TableHead>
                    <TableHead>{isAr ? 'المدينة' : 'City'}</TableHead>
                    <TableHead>{isAr ? 'المسؤول' : 'Contact'}</TableHead>
                    <TableHead>{isAr ? 'الحالة' : 'Status'}</TableHead>
                    {canManage ? <TableHead>{isAr ? 'إجراءات' : 'Actions'}</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((w) => (
                    <TableRow key={w.id}>
                      <TableCell className="font-mono text-xs">{w.code}</TableCell>
                      <TableCell className="font-medium">{w.name}</TableCell>
                      <TableCell>{w.city}</TableCell>
                      <TableCell className="text-xs">
                        {w.contactName} ({w.contactPhone})
                      </TableCell>
                      <TableCell>
                        <Badge variant={w.isActive ? 'success' : 'neutral'}>
                          {w.isActive ? (isAr ? 'نشط' : 'Active') : (isAr ? 'معطل' : 'Inactive')}
                        </Badge>
                      </TableCell>
                      {canManage ? (
                        <TableCell>
                          <Button size="sm" variant="ghost" onClick={() => handleDelete(w.id)}>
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
