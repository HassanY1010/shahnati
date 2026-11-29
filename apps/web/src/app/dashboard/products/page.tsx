'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Tag, Trash2 } from 'lucide-react';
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

interface ProductItem {
  id: string;
  sku: string;
  name: string;
  weightKg: string | number;
  price: string | number;
  currency: string;
  isActive: boolean;
}

export default function ProductsPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';
  const user = useAuthStore((s) => s.user);
  const activeMerchantId = useAuthStore((s) => s.activeMerchantId);
  const canCreate = hasTenantPermission(user, activeMerchantId, 'tenant:update');
  const canDelete = hasTenantPermission(user, activeMerchantId, 'tenant:update');

  const [items, setItems] = useState<ProductItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [weightKg, setWeightKg] = useState('0.5');
  const [price, setPrice] = useState('0');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<ProductItem[]>(`/products${qs}`);
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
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
      await apiFetch('/products', {
        method: 'POST',
        body: JSON.stringify({
          sku,
          name,
          weightKg: Number(weightKg) || 0.5,
          price: Number(price) || 0,
        }),
      });
      setSku('');
      setName('');
      setWeightKg('0.5');
      setPrice('0');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/products/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.nav.items.products.label}
        description={dict.nav.items.products.description}
        actions={
          canCreate ? (
            <Button onClick={() => setShowForm((v) => !v)}>
              <Plus className="h-4 w-4" />
              <span>{isAr ? 'إضافة منتج' : 'Add Product'}</span>
            </Button>
          ) : null
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {showForm && canCreate ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isAr ? 'منتج جديد' : 'New Product'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2">
              <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU" required />
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={isAr ? 'اسم المنتج' : 'Product Name'} required />
              <Input type="number" step="0.01" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} placeholder={isAr ? 'الوزن (كجم)' : 'Weight (kg)'} required />
              <Input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder={isAr ? 'السعر (SAR)' : 'Price (SAR)'} required />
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
              placeholder={isAr ? 'بحث بالاسم أو SKU...' : 'Search name or SKU...'}
              className="ps-9"
            />
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">{dict.common.loading}</div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Tag className="h-8 w-8 text-slate-400" />}
              title={isAr ? 'لا توجد منتجات' : 'No products yet'}
              description={dict.nav.items.products.description}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>{isAr ? 'المنتج' : 'Product'}</TableHead>
                    <TableHead>{isAr ? 'الوزن' : 'Weight'}</TableHead>
                    <TableHead>{isAr ? 'السعر' : 'Price'}</TableHead>
                    <TableHead>{isAr ? 'الحالة' : 'Status'}</TableHead>
                    {canDelete ? <TableHead>{isAr ? 'إجراءات' : 'Actions'}</TableHead> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="tabular-nums text-xs">{p.weightKg} kg</TableCell>
                      <TableCell className="tabular-nums text-xs">{p.price} {p.currency}</TableCell>
                      <TableCell>
                        <Badge variant={p.isActive ? 'success' : 'neutral'}>
                          {p.isActive ? (isAr ? 'نشط' : 'Active') : (isAr ? 'معطل' : 'Inactive')}
                        </Badge>
                      </TableCell>
                      {canDelete ? (
                        <TableCell>
                          <Button size="sm" variant="ghost" onClick={() => handleDelete(p.id)}>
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
