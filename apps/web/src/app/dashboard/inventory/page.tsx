'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Boxes, Plus } from 'lucide-react';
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
import { hasTenantPermission } from '@/lib/auth/permissions';
import { useAuthStore } from '@/stores/auth.store';

interface InventoryRecord {
  id: string;
  quantity: number;
  reservedQuantity: number;
  lowStockThreshold: number;
  warehouse: { id: string; name: string; code: string };
  product: { id: string; name: string; sku: string };
}

interface OptionItem {
  id: string;
  name: string;
  code?: string;
  sku?: string;
}

export default function InventoryPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';
  const user = useAuthStore((s) => s.user);
  const activeMerchantId = useAuthStore((s) => s.activeMerchantId);
  const canAdjust = hasTenantPermission(user, activeMerchantId, 'tenant:update');

  const [items, setItems] = useState<InventoryRecord[]>([]);
  const [warehouses, setWarehouses] = useState<OptionItem[]>([]);
  const [products, setProducts] = useState<OptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [warehouseId, setWarehouseId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('0');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [inv, wh, pr] = await Promise.all([
        apiFetch<InventoryRecord[]>('/inventory'),
        apiFetch<OptionItem[]>('/warehouses'),
        apiFetch<OptionItem[]>('/products'),
      ]);
      setItems(Array.isArray(inv) ? inv : []);
      setWarehouses(Array.isArray(wh) ? wh : []);
      setProducts(Array.isArray(pr) ? pr : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch('/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({
          warehouseId,
          productId,
          quantity: Number(quantity) || 0,
        }),
      });
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update inventory');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.nav.items.inventory.label}
        description={dict.nav.items.inventory.description}
        actions={
          canAdjust ? (
            <Button onClick={() => setShowForm((v) => !v)}>
              <Plus className="h-4 w-4" />
              <span>{isAr ? 'تحديث المخزون' : 'Adjust Stock'}</span>
            </Button>
          ) : null
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {showForm && canAdjust ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isAr ? 'تحديث كمية المخزون' : 'Update Stock Level'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdjust} className="grid gap-4 sm:grid-cols-3">
              <Select
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                options={[
                  { value: '', label: isAr ? 'اختر المستودع...' : 'Select warehouse...' },
                  ...warehouses.map((w) => ({ value: w.id, label: `${w.name} (${w.code})` })),
                ]}
              />
              <Select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                options={[
                  { value: '', label: isAr ? 'اختر المنتج...' : 'Select product...' },
                  ...products.map((p) => ({ value: p.id, label: `${p.name} (${p.sku})` })),
                ]}
              />
              <Input type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder={isAr ? 'الكمية' : 'Quantity'} required />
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

      {items.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? 'مستويات المخزون الحالية' : 'Current Stock Levels'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <SimpleBarChart
              emptyLabel={dict.common.noData}
              data={items.slice(0, 8).map((item) => ({
                label: item.product.sku,
                value: item.quantity,
              }))}
            />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">{dict.common.loading}</div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Boxes className="h-8 w-8 text-slate-400" />}
              title={isAr ? 'لا توجد سجلات مخزون' : 'No inventory records'}
              description={dict.nav.items.inventory.description}
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{isAr ? 'المنتج' : 'Product'}</TableHead>
                    <TableHead>{isAr ? 'المستودع' : 'Warehouse'}</TableHead>
                    <TableHead>{isAr ? 'الكمية المتاحة' : 'Available'}</TableHead>
                    <TableHead>{isAr ? 'الحالة' : 'Status'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => {
                    const low = item.quantity <= item.lowStockThreshold;
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <p className="font-medium">{item.product.name}</p>
                          <p className="font-mono text-xs text-slate-500">{item.product.sku}</p>
                        </TableCell>
                        <TableCell>{item.warehouse.name}</TableCell>
                        <TableCell className="font-mono text-sm font-bold">{item.quantity}</TableCell>
                        <TableCell>
                          <Badge variant={low ? 'warning' : 'success'}>
                            {low ? (isAr ? 'مخزون منخفض' : 'Low Stock') : (isAr ? 'متوفر' : 'In Stock')}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
