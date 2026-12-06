'use client';

import { useEffect, useRef } from 'react';
import type * as MapLibreGL from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface DeliveryLocationMapProps {
  latitude: number | null;
  longitude: number | null;
  onChange?: (lat: number, lng: number) => void;
  readOnly?: boolean;
  height?: string;
}

// Default center: Riyadh, Saudi Arabia
const DEFAULT_LAT = 24.7136;
const DEFAULT_LNG = 46.6753;

export function DeliveryLocationMap({
  latitude,
  longitude,
  onChange,
  readOnly = false,
  height = '260px',
}: DeliveryLocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreGL.Map | null>(null);
  const markerRef = useRef<MapLibreGL.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  // Latest coordinates available at map-creation time. Read inside the map
  // lifecycle effect (which must only re-run for `readOnly` changes) so that
  // coordinate updates never tear down and rebuild the map.
  const coordsRef = useRef({ latitude, longitude });
  coordsRef.current = { latitude, longitude };

  useEffect(() => {
    if (!containerRef.current) return;
    let cancelled = false;
    let mapInstance: MapLibreGL.Map | null = null;
    let markerInstance: MapLibreGL.Marker | null = null;

    void (async () => {
      const maplibregl = await import('maplibre-gl');
      if (cancelled || !containerRef.current) return;

      // Read coordinates after the await so values that arrived while the map
      // module was loading are still honored (no stale initial center).
      const initialLat = coordsRef.current.latitude ?? DEFAULT_LAT;
      const initialLng = coordsRef.current.longitude ?? DEFAULT_LNG;

      const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: [initialLng, initialLat],
      zoom:
        coordsRef.current.latitude != null && coordsRef.current.longitude != null ? 13 : 10,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-left');

    const marker = new maplibregl.Marker({
      color: '#064A9B',
      draggable: !readOnly,
    })
      .setLngLat([initialLng, initialLat])
      .addTo(map);

    if (!readOnly) {
      marker.on('dragend', () => {
        const pos = marker.getLngLat();
        onChangeRef.current?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
      });

      map.on('click', (e) => {
        const lat = Number(e.lngLat.lat.toFixed(6));
        const lng = Number(e.lngLat.lng.toFixed(6));
        marker.setLngLat([lng, lat]);
        onChangeRef.current?.(lat, lng);
      });
    }

      mapInstance = map;
      markerInstance = marker;
      mapRef.current = map;
      markerRef.current = marker;
    })();

    return () => {
      cancelled = true;
      markerInstance?.remove();
      mapInstance?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [readOnly]);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    if (latitude != null && longitude != null) {
      markerRef.current.setLngLat([longitude, latitude]);
      mapRef.current.flyTo({ center: [longitude, latitude], zoom: Math.max(mapRef.current.getZoom(), 12) });
    }
  }, [latitude, longitude]);

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full rounded-xl border border-slate-200 overflow-hidden bg-slate-100"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          {latitude != null && longitude != null
            ? `الإحداثيات المختارة: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
            : 'انقر على الخريطة أو اسحب المؤشر لتحديد موقع المستلم'}
        </span>
        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              if (!navigator.geolocation) return;
              navigator.geolocation.getCurrentPosition((pos) => {
                onChange?.(
                  Number(pos.coords.latitude.toFixed(6)),
                  Number(pos.coords.longitude.toFixed(6)),
                );
              });
            }}
            className="text-[var(--shn-primary)] hover:underline font-medium"
          >
            استخدام موقعي الحالي
          </button>
        )}
      </div>
    </div>
  );
}
