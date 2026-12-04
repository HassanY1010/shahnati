'use client';

import React, { useState } from 'react';
import { Download, FileSpreadsheet, RefreshCw, Upload } from 'lucide-react';
import { Alert, Button, Input, Modal, Select } from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

interface SyncOrderModalProps {
  open: boolean;
  onClose: () => void;
  onSynced: (message: string) => void;
  locale: 'ar' | 'en';
}

export function SyncOrderModal({
  open,
  onClose,
  onSynced,
  locale,
}: SyncOrderModalProps) {
  const isAr = locale === 'ar';
  const [storeId, setStoreId] = useState('all');
  const [orderNumber, setOrderNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSync = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ syncedCount?: number; message?: string }>(
        '/shipments/sync',
        {
          method: 'POST',
          body: JSON.stringify({
            storeId: storeId === 'all' ? undefined : storeId,
            orderNumber: orderNumber.trim() || undefined,
          }),
        },
      );
      onSynced(
        res.message ??
          (isAr
            ? `تمت مزامنة الحالات بنجاح (${res.syncedCount ?? 0}).`
            : `Synced successfully (${res.syncedCount ?? 0}).`),
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر تنفيذ المزامنة.'
            : 'Sync failed.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isAr ? 'مزامنة طلب' : 'Sync Order'}
      description={
        isAr
          ? 'استيراد طلب محدد من متجر مرتبط'
          : 'Import a specific order from a connected store'
      }
      className="max-w-md"
    >
      <div className="space-y-4">
        {error ? <Alert variant="danger">{error}</Alert> : null}

        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
            {isAr ? 'المتجر' : 'Store'}
          </label>
          <Select
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            options={[
              { value: 'all', label: isAr ? 'جميع المتاجر المرتبطة' : 'All Connected Stores' },
              { value: 'salla', label: isAr ? 'متجر سلة' : 'Salla Store' },
              { value: 'zid', label: isAr ? 'متجر زد' : 'Zid Store' },
            ]}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[var(--shn-ink-primary)]">
            {isAr ? 'رقم الطلب' : 'Order Number'}
          </label>
          <Input
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder={isAr ? 'أدخل رقم الطلب' : 'Enter order number'}
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--shn-border)] pt-4">
          <Button variant="outline" onClick={onClose}>
            {isAr ? 'إلغاء' : 'Cancel'}
          </Button>
          <Button onClick={handleSync} loading={loading}>
            <RefreshCw className="h-4 w-4" />
            <span>{isAr ? 'مزامنة' : 'Sync'}</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}

interface UploadOrdersModalProps {
  open: boolean;
  mode: 'standard' | 'salla';
  onClose: () => void;
  onUploaded: (message: string) => void;
  locale: 'ar' | 'en';
}

export function UploadOrdersModal({
  open,
  mode,
  onClose,
  onUploaded,
  locale,
}: UploadOrdersModalProps) {
  const isAr = locale === 'ar';
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSalla = mode === 'salla';

  const handleDownloadTemplate = () => {
    const csv =
      '\uFEFForderNumber,customerName,customerPhone,shippingCity,shippingStreet,totalAmount,paymentMethod\nORD-1001,أحمد محمد,+966500000001,الرياض,حي العليا,150,PREPAID\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'resala-orders-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('source', isSalla ? 'salla' : 'csv');

      const text = await file.text();
      await apiFetch('/orders/import', {
        method: 'POST',
        body: JSON.stringify({
          source: isSalla ? 'salla' : 'csv',
          fileName: file.name,
          content: text,
        }),
      });

      onUploaded(
        isAr
          ? `تم رفع الملف (${file.name}) بنجاح.`
          : `Uploaded (${file.name}) successfully.`,
      );
      setFile(null);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر رفع الملف، يرجى التحقق من صيغة النموذج.'
            : 'Failed to upload file.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isSalla
          ? isAr
            ? 'رفع طلبات سلة'
            : 'Upload Salla Orders'
          : isAr
            ? 'رفع طلبات'
            : 'Upload Orders'
      }
      description={
        isSalla
          ? isAr
            ? 'يرجى رفع فقط الملف الذي يتم تصديره من موقع سلة'
            : 'Please upload only the file exported from Salla'
          : isAr
            ? 'يرجى رفع فقط الملف المطابق للنموذج المقترح'
            : 'Please upload only a file matching the template'
      }
      className="max-w-md"
    >
      <div className="space-y-4">
        {error ? <Alert variant="danger">{error}</Alert> : null}

        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--shn-radius-lg)] border-2 border-dashed border-[var(--shn-border-strong)] bg-[var(--shn-bg-canvas)] p-6 text-center transition-colors hover:border-[var(--shn-primary)]">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--shn-primary-soft)] text-[var(--shn-primary)]">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <span className="text-sm font-semibold text-[var(--shn-ink-primary)]">
            {file
              ? file.name
              : isAr
                ? 'اختر ملف الطلبات'
                : 'Choose Orders File'}
          </span>
          <span className="text-xs text-[var(--shn-ink-muted)]">
            XLSX أو XLS أو CSV
          </span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>

        {!isSalla ? (
          <Button
            variant="outline"
            className="w-full"
            onClick={handleDownloadTemplate}
          >
            <Download className="h-4 w-4" />
            <span>{isAr ? 'تحميل النموذج' : 'Download Template'}</span>
          </Button>
        ) : null}

        <div className="flex items-center justify-end gap-2 border-t border-[var(--shn-border)] pt-4">
          <Button variant="outline" onClick={onClose}>
            {isAr ? 'إلغاء' : 'Cancel'}
          </Button>
          <Button onClick={handleUpload} disabled={!file} loading={loading}>
            <Upload className="h-4 w-4" />
            <span>
              {isSalla
                ? isAr
                  ? 'رفع طلبات سلة'
                  : 'Upload Salla Orders'
                : isAr
                  ? 'رفع طلبات'
                  : 'Upload Orders'}
            </span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
