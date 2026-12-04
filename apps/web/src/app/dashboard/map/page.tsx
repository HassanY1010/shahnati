'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type * as MapLibreGL from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MapPin, Package, RefreshCw, Warehouse } from 'lucide-react';
import type { PaginatedResponse, ShipmentDto } from '@shahnati/shared';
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
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';
import { ACTIVE_MAP_PROVIDER } from '@/lib/map/map-provider';

interface WarehouseItem {
  id: string;
  name: string;
  code: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
}

export default function LogisticsMapPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<MapLibreGL.Map | null>(null);

  const [warehouses, setWarehouses] = useState<WarehouseItem[]>([]);
  const [shipments, setShipments] = useState<ShipmentDto[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const loadOperationalData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [whRes, shRes] = await Promise.all([
        apiFetch<WarehouseItem[]>('/warehouses').catch(() => []),
        apiFetch<PaginatedResponse<ShipmentDto>>('/shipments?page=1&limit=25').catch(() => ({
          items: [],
          total: 0,
          page: 1,
          limit: 25,
        })),
      ]);
      setWarehouses(Array.isArray(whRes) ? whRes : []);
      setShipments(Array.isArray(shRes.items) ? shRes.items : []);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to load logistics data');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadOperationalData();
  }, [loadOperationalData]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    setMapError(null);

    let cancelled = false;
    let mapInstance: MapLibreGL.Map | null = null;

    void (async () => {
      const maplibregl = await import('maplibre-gl');
      if (cancelled || !mapContainerRef.current) return;

      if (typeof maplibregl.setWorkerUrl === 'function') {
        maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
      }

      const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: ACTIVE_MAP_PROVIDER.styleUrl,
      center: ACTIVE_MAP_PROVIDER.defaultCenter,
      zoom: ACTIVE_MAP_PROVIDER.defaultZoom,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.AttributionControl({
        compact: false,
        customAttribution: ACTIVE_MAP_PROVIDER.attribution,
      }),
    );
    map.addControl(new maplibregl.NavigationControl(), 'top-right');

    map.on('error', (event) => {
      const msg = event?.error?.message ?? '';
      if (msg.toLowerCase().includes('worker')) {
        setMapError(
          isAr
            ? 'تعذر تشغيل محرك الخريطة (Web Worker) في المتصفح.'
            : 'Unable to initialize map Web Worker in the browser.',
        );
        return;
      }
      setMapError(
        isAr
          ? 'تعذر تحميل بلاطات الخريطة من المزود المجاني حالياً. يمكنك إعادة المحاولة يدوياً، وتبقى قائمة الشحنات والمستودعات متاحة.'
          : 'Unable to load map tiles from the public provider right now. You can retry manually; shipments and warehouses remain available.',
      );
    });

      mapInstance = map;
      mapInstanceRef.current = map;
    })();

    return () => {
      cancelled = true;
      mapInstance?.remove();
      mapInstanceRef.current = null;
    };
  }, [retryKey, isAr]);

  const warehousesWithCoords = warehouses.filter(
    (w) => typeof w.latitude === 'number' && typeof w.longitude === 'number',
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.nav.items.map.label}
        description={dict.nav.items.map.description}
        actions={
          <Button variant="outline" size="sm" onClick={() => setRetryKey((k) => k + 1)}>
            <RefreshCw className="h-4 w-4" />
            <span>{isAr ? 'إعادة تحميل الخريطة' : 'Reload Map'}</span>
          </Button>
        }
      />

      {dataError ? <Alert variant="danger">{dataError}</Alert> : null}
      {mapError ? (
        <Alert variant="warning">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{mapError}</span>
            <Button size="sm" variant="outline" onClick={() => setRetryKey((k) => k + 1)}>
              {isAr ? 'إعادة المحاولة' : 'Retry'}
            </Button>
          </div>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8 overflow-hidden">
          <CardContent className="p-0">
            <div ref={mapContainerRef} className="h-[440px] w-full bg-slate-100" />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--shn-border)] bg-[var(--shn-bg-surface)] px-4 py-2 text-xs text-[var(--shn-ink-muted)]">
              <span>{ACTIVE_MAP_PROVIDER.attribution}</span>
              <span>
                {isAr
                  ? `المستودعات بإحداثيات: ${warehousesWithCoords.length} / ${warehouses.length}`
                  : `Warehouses with coordinates: ${warehousesWithCoords.length} / ${warehouses.length}`}
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Warehouse className="h-4 w-4 text-[var(--shn-primary)]" />
                <span>{dict.nav.items.warehouses.label}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {loadingData ? (
                <p className="text-xs text-slate-500">{dict.common.loading}</p>
              ) : warehouses.length === 0 ? (
                <EmptyState
                  icon={<MapPin className="h-6 w-6 text-slate-400" />}
                  title={isAr ? 'لا توجد مستودعات' : 'No warehouses'}
                  description={dict.nav.items.warehouses.description}
                />
              ) : (
                warehouses.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[var(--shn-ink-primary)]">{w.name}</p>
                      <p className="text-[var(--shn-ink-muted)]">{w.city}</p>
                    </div>
                    <Badge variant="neutral">
                      {typeof w.latitude === 'number'
                        ? `${w.latitude.toFixed(2)}, ${w.longitude?.toFixed(2)}`
                        : isAr
                          ? 'إحداثيات غير متوفرة'
                          : 'No coords'}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="h-4 w-4 text-[var(--shn-primary)]" />
                <span>{dict.nav.items.shipments.label}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {loadingData ? (
                <p className="text-xs text-slate-500">{dict.common.loading}</p>
              ) : shipments.length === 0 ? (
                <p className="text-xs text-[var(--shn-ink-muted)]">
                  {dict.shipmentsPage.noShipments}
                </p>
              ) : (
                shipments.slice(0, 6).map((s) => (
                  <Link
                    key={s.id}
                    href={`/dashboard/shipments/${s.id}`}
                    className="flex items-center justify-between rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] p-2.5 text-xs hover:bg-[var(--shn-bg-subtle)]"
                  >
                    <span className="font-mono font-semibold">{s.internalShipmentNumber}</span>
                    <Badge variant="info">
                      {dict.shipmentsPage.statusLabels[s.shipmentStatus] ?? s.shipmentStatus}
                    </Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
