'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import type { CarrierDto } from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Alert,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import { apiFetch } from '@/lib/api-client';

export default function CarrierDetailPage() {
  const params = useParams<{ id: string }>();
  const { dict, locale } = useLocale();
  const [carrier, setCarrier] = useState<CarrierDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch<CarrierDto>(`/carriers/${params.id}`);
        if (active) setCarrier(res);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : dict.auth.genericError);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [dict.auth.genericError, params.id]);

  const cap = carrier?.capability;
  const rows = cap
    ? [
        ['Create Shipment', cap.supportsCreateShipment],
        ['Cancel Shipment', cap.supportsCancelShipment],
        ['Tracking', cap.supportsTracking],
        ['PDF Labels', cap.supportsLabels],
        ['Returns', cap.supportsReturns],
        ['COD', cap.supportsCod],
        ['Webhooks', cap.supportsWebhooks],
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={carrier ? (locale === 'ar' ? carrier.nameAr : carrier.nameEn) : '...'}
        description={
          carrier ? (locale === 'ar' ? carrier.descriptionAr : carrier.descriptionEn) ?? '' : ''
        }
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.carriersPage.title, href: '/dashboard/carriers' },
          { label: carrier?.code ?? '...' },
        ]}
        actions={
          carrier?.isDemo ? <Badge variant="warning">{dict.carriersPage.demoBadge}</Badge> : null
        }
      />

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : carrier ? (
        <Card>
          <CardHeader>
            <CardTitle>{dict.carriersPage.capabilitiesTitle}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Capability</TableHead>
                  <TableHead>{dict.merchantMgmt.statusLabel}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(([label, supported]) => (
                  <TableRow key={String(label)}>
                    <TableCell className="font-medium">{String(label)}</TableCell>
                    <TableCell>
                      <Badge variant={supported ? 'success' : 'neutral'} dot>
                        {supported ? 'SUPPORTED' : 'NOT_SUPPORTED'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
