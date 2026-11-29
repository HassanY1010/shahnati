'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  FileText,
  MapPin,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';
import type {
  ShipmentDto,
  ShipmentLabelDto,
  ShipmentTrackingTimelineDto,
} from '@shahnati/shared';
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

export default function ShipmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { dict, locale } = useLocale();
  const t = dict.shipmentsPage;
  const tt = dict.trackingSection;

  const [shipment, setShipment] = useState<ShipmentDto | null>(null);
  const [timeline, setTimeline] = useState<ShipmentTrackingTimelineDto | null>(null);
  const [syncingTracking, setSyncingTracking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const loadShipment = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [data, trackData] = await Promise.all([
        apiFetch<ShipmentDto>(`/shipments/${id}`),
        apiFetch<ShipmentTrackingTimelineDto>(`/tracking/shipments/${id}`).catch(() => null),
      ]);
      setShipment(data);
      setTimeline(trackData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shipment');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadShipment();
  }, [loadShipment]);

  const handleSyncTracking = async () => {
    if (!shipment || syncingTracking) return;
    setSyncingTracking(true);
    setError(null);
    try {
      await apiFetch(`/tracking/shipments/${shipment.id}/sync`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      await loadShipment();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tracking sync failed');
    } finally {
      setSyncingTracking(false);
    }
  };

  const handleBook = async () => {
    if (!shipment || actionBusy) return;
    setActionBusy(true);
    setError(null);
    try {
      const updated = await apiFetch<ShipmentDto>(`/shipments/${shipment.id}/book`, {
        method: 'POST',
      });
      setShipment(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
      await loadShipment();
    } finally {
      setActionBusy(false);
    }
  };

  const handleGenerateLabel = async () => {
    if (!shipment || actionBusy) return;
    setActionBusy(true);
    setError(null);
    try {
      await apiFetch<ShipmentLabelDto>(`/shipments/${shipment.id}/label`, {
        method: 'POST',
        body: JSON.stringify({ format: 'PDF' }),
      });
      await loadShipment();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Label generation failed');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDownloadLabel = async () => {
    if (!shipment || actionBusy) return;
    setActionBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ downloadUrl: string }>(
        `/shipments/${shipment.id}/label`,
      );
      window.open(res.downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get label URL');
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipment || actionBusy || !cancelReason.trim()) return;
    setActionBusy(true);
    setError(null);
    try {
      const updated = await apiFetch<ShipmentDto>(`/shipments/${shipment.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      setShipment(updated);
      setCancelModalOpen(false);
      setCancelReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">...</div>;
  }

  if (!shipment) {
    return (
      <div className="space-y-4">
        <Alert variant="danger">{error ?? 'Shipment not found'}</Alert>
        <Link href="/dashboard/shipments">
          <Button variant="outline">{t.backToList}</Button>
        </Link>
      </div>
    );
  }

  const canBook =
    shipment.shipmentStatus === 'DRAFT' || shipment.shipmentStatus === 'FAILED';
  const canGenerateLabel =
    shipment.shipmentStatus === 'BOOKED' &&
    (!shipment.label || shipment.label.status !== 'READY');
  const canDownloadLabel = shipment.label?.status === 'READY';
  const canCancel = ['DRAFT', 'BOOKED', 'LABEL_PENDING', 'LABEL_READY'].includes(
    shipment.shipmentStatus,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t.detailsTitle}: ${shipment.internalShipmentNumber}`}
        description={
          shipment.trackingNumber
            ? `${t.trackingNumber}: ${shipment.trackingNumber}`
            : undefined
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/shipments">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4" />
                {t.backToList}
              </Button>
            </Link>
            {canBook ? (
              <Button disabled={actionBusy} onClick={handleBook}>
                <Send className="h-4 w-4" />
                {actionBusy ? t.bookingShipment : t.bookShipmentBtn}
              </Button>
            ) : null}
            {canGenerateLabel ? (
              <Button disabled={actionBusy} onClick={handleGenerateLabel}>
                <FileText className="h-4 w-4" />
                {actionBusy ? t.generatingLabel : t.generateLabelBtn}
              </Button>
            ) : null}
            {canDownloadLabel ? (
              <Button disabled={actionBusy} onClick={handleDownloadLabel}>
                <Download className="h-4 w-4" />
                {actionBusy ? t.downloadingLabel : t.downloadLabelBtn}
              </Button>
            ) : null}
            {canCancel ? (
              <Button
                variant="danger"
                disabled={actionBusy}
                onClick={() => setCancelModalOpen(true)}
              >
                <XCircle className="h-4 w-4" />
                {t.cancelShipmentBtn}
              </Button>
            ) : null}
          </div>
        }
      />

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {shipment.shipmentStatus === 'BOOKING_UNKNOWN' ? (
        <Alert variant="warning">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{t.bookingUnknownWarning}</span>
          </div>
        </Alert>
      ) : null}

      {shipment.isDemo ? (
        <Alert variant="info">{t.demoLabelNotice}</Alert>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t.financialSummaryTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">{t.status}</span>
              <Badge variant="info">{shipment.shipmentStatus}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t.carrier}</span>
              <span className="font-medium">
                {shipment.carrier
                  ? locale === 'ar'
                    ? shipment.carrier.nameAr
                    : shipment.carrier.nameEn
                  : shipment.carrierId}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t.trackingNumber}</span>
              <span className="font-mono">{shipment.trackingNumber ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{t.totalPrice}</span>
              <span className="font-mono font-semibold">
                {shipment.shippingCost} {shipment.currency}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.addressesTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="font-semibold text-slate-700">{t.pickupAddressSection}</p>
              <p>
                {shipment.pickupAddress.contactName} — {shipment.pickupAddress.phone}
              </p>
              <p className="text-slate-500">
                {shipment.pickupAddress.city}
                {shipment.pickupAddress.street
                  ? `, ${shipment.pickupAddress.street}`
                  : ''}
              </p>
            </div>
            <div className="border-t pt-2">
              <p className="font-semibold text-slate-700">{t.deliveryAddressSection}</p>
              <p>
                {shipment.deliveryAddress.contactName} —{' '}
                {shipment.deliveryAddress.phone}
              </p>
              <p className="text-slate-500">
                {shipment.deliveryAddress.city}
                {shipment.deliveryAddress.street
                  ? `, ${shipment.deliveryAddress.street}`
                  : ''}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{tt.title}</CardTitle>
          {shipment.trackingNumber &&
          !['DELIVERED', 'CANCELLED', 'RETURNED'].includes(shipment.shipmentStatus) ? (
            <Button
              size="sm"
              variant="outline"
              disabled={syncingTracking}
              onClick={() => void handleSyncTracking()}
            >
              <RefreshCw className="h-4 w-4" />
              {syncingTracking ? tt.syncingBtn : tt.syncBtn}
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          {timeline?.lastTrackingSyncAt ? (
            <div className="text-xs text-slate-500 flex flex-wrap gap-4">
              <span>
                {tt.lastSyncLabel}: {new Date(timeline.lastTrackingSyncAt).toLocaleString()}
              </span>
              {timeline.lastTrackingSyncStatus ? (
                <span>
                  {tt.syncStatusLabel}: {timeline.lastTrackingSyncStatus}
                </span>
              ) : null}
            </div>
          ) : null}
          {timeline?.lastTrackingSyncError ? (
            <Alert variant="warning">{timeline.lastTrackingSyncError}</Alert>
          ) : null}
          {!timeline?.events?.length ? (
            <p className="text-sm text-slate-500">{tt.noEvents}</p>
          ) : (
            <div className="space-y-3">
              {timeline.events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between border-b pb-3 last:border-0 text-sm"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="info">{ev.eventType}</Badge>
                      <Badge variant={ev.source === 'DEMO' ? 'warning' : 'success'}>
                        {ev.source === 'DEMO' ? tt.demoSourceBadge : tt.realSourceBadge}
                      </Badge>
                      <span className="text-xs text-slate-400 font-mono">
                        ({ev.originalStatus})
                      </span>
                    </div>
                    <p className="text-slate-700">
                      {locale === 'ar'
                        ? (ev.descriptionAr ?? ev.descriptionEn ?? ev.originalStatus)
                        : (ev.descriptionEn ?? ev.descriptionAr ?? ev.originalStatus)}
                    </p>
                    {ev.location ? (
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {ev.location}
                      </p>
                    ) : null}
                  </div>
                  <span className="text-xs text-slate-400 font-mono shrink-0">
                    {new Date(ev.eventTimestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.statusHistoryTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {shipment.statusHistory?.map((h) => (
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
          </div>
        </CardContent>
      </Card>

      <Modal
        open={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title={t.cancelShipmentBtn}
      >
        <form onSubmit={handleConfirmCancel} className="space-y-4">
          <FormField label={t.cancelReasonLabel} required>
            <Input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              required
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelModalOpen(false)}
            >
              {t.closeBtn}
            </Button>
            <Button type="submit" variant="danger" disabled={actionBusy}>
              {actionBusy ? t.cancellingShipment : t.confirmCancelBtn}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
