'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  PackageCheck,
  XCircle,
} from 'lucide-react';
import type { ReturnRequestDto } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Modal,
  PageHeader,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function ReturnDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { dict } = useLocale();
  const t = dict.returnsPage;

  const [ret, setRet] = useState<ReturnRequestDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<'reject' | 'cancel' | 'inspect' | null>(null);
  const [modalText, setModalText] = useState('');

  const loadReturn = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<ReturnRequestDto>(`/returns/${id}`);
      setRet(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load return request');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadReturn();
  }, [loadReturn]);

  const runAction = async (path: string, body?: Record<string, unknown>) => {
    if (!ret || busy) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/returns/${ret.id}${path}`, {
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
      });
      await loadReturn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadLabel = async () => {
    if (!ret || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ downloadUrl: string }>(`/returns/${ret.id}/label`);
      window.open(res.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download return label');
    } finally {
      setBusy(false);
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMode) return;
    if (modalMode === 'reject') {
      await runAction('/reject', { reason: modalText.trim() });
    } else if (modalMode === 'cancel') {
      await runAction('/cancel', { reason: modalText.trim() });
    } else if (modalMode === 'inspect') {
      await runAction('/inspect', { inspectionNotes: modalText.trim() || undefined });
    }
    setModalMode(null);
    setModalText('');
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">...</div>;
  }

  if (!ret) {
    return (
      <div className="space-y-4">
        <Alert variant="danger">{error ?? 'Return request not found'}</Alert>
        <Link href="/dashboard/returns">
          <Button variant="outline">{t.backToList}</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t.detailsTitle}: ${ret.returnNumber}`}
        description={ret.reason}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/returns">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4" />
                {t.backToList}
              </Button>
            </Link>
            {ret.status === 'REQUESTED' ? (
              <>
                <Button disabled={busy} onClick={() => void runAction('/approve')}>
                  <CheckCircle2 className="h-4 w-4" />
                  {t.approveBtn}
                </Button>
                <Button
                  variant="danger"
                  disabled={busy}
                  onClick={() => setModalMode('reject')}
                >
                  <XCircle className="h-4 w-4" />
                  {t.rejectBtn}
                </Button>
              </>
            ) : null}
            {ret.status === 'APPROVED' ? (
              <Button
                disabled={busy}
                onClick={() => void runAction('/label', { format: 'PDF' })}
              >
                <FileText className="h-4 w-4" />
                {t.generateLabelBtn}
              </Button>
            ) : null}
            {ret.label?.status === 'READY' ? (
              <Button disabled={busy} onClick={() => void handleDownloadLabel()}>
                <Download className="h-4 w-4" />
                {t.downloadLabelBtn}
              </Button>
            ) : null}
            {['APPROVED', 'LABEL_READY', 'PICKUP_SCHEDULED', 'IN_TRANSIT'].includes(
              ret.status,
            ) ? (
              <Button disabled={busy} onClick={() => void runAction('/receive')}>
                <PackageCheck className="h-4 w-4" />
                {t.receiveBtn}
              </Button>
            ) : null}
            {ret.status === 'RECEIVED' ? (
              <Button disabled={busy} onClick={() => setModalMode('inspect')}>
                <ClipboardCheck className="h-4 w-4" />
                {t.inspectBtn}
              </Button>
            ) : null}
            {ret.status === 'INSPECTED' ? (
              <Button disabled={busy} onClick={() => void runAction('/complete')}>
                <CheckCircle2 className="h-4 w-4" />
                {t.completeBtn}
              </Button>
            ) : null}
            {['REQUESTED', 'APPROVED', 'LABEL_PENDING', 'LABEL_READY', 'PICKUP_SCHEDULED'].includes(
              ret.status,
            ) ? (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => setModalMode('cancel')}
              >
                {t.cancelBtn}
              </Button>
            ) : null}
          </div>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t.statusLabel}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">{t.statusLabel}</span>
              <div className="flex items-center gap-2">
                <Badge variant="info">{ret.status}</Badge>
                {ret.isDemo ? <Badge variant="warning">{t.demoBadge}</Badge> : null}
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t.trackingLabel}</span>
              <span className="font-mono">{ret.returnTrackingNumber ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t.reasonLabel}</span>
              <span>{ret.reason}</span>
            </div>
            {ret.inspectionNotes ? (
              <div className="flex justify-between">
                <span className="text-slate-500">{t.inspectionNotesLabel}</span>
                <span>{ret.inspectionNotes}</span>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.itemsToReturnTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {ret.items?.map((it) => (
              <div key={it.id} className="flex justify-between border-b pb-2 last:border-0">
                <span>
                  {it.name} {it.sku ? `(${it.sku})` : ''}
                </span>
                <span className="font-mono font-semibold">× {it.quantity}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t.timelineTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {ret.statusHistory?.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between border-b pb-2 last:border-0 text-sm"
            >
              <div>
                <span className="font-mono font-medium">
                  {h.fromStatus ? `${h.fromStatus} → ` : ''}
                  {h.toStatus}
                </span>
                {h.reason ? (
                  <p className="text-xs text-slate-500 mt-0.5">{h.reason}</p>
                ) : null}
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {new Date(h.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Modal
        open={modalMode !== null}
        onClose={() => setModalMode(null)}
        title={
          modalMode === 'reject'
            ? t.rejectBtn
            : modalMode === 'cancel'
              ? t.cancelBtn
              : t.inspectBtn
        }
      >
        <form onSubmit={handleModalSubmit} className="space-y-4">
          <FormField
            label={modalMode === 'inspect' ? t.inspectionNotesLabel : t.reasonLabel}
            required={modalMode !== 'inspect'}
          >
            <Input
              value={modalText}
              onChange={(e) => setModalText(e.target.value)}
              required={modalMode !== 'inspect'}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalMode(null)}>
              {t.closeBtn}
            </Button>
            <Button type="submit" disabled={busy}>
              {t.confirmBtn}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
