'use client';

import React from 'react';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useLocale } from '@/components/layout/LocaleProvider';
import { Alert, Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, PageHeader } from '@/components/ui';
import { NAV_ITEMS } from '@/lib/navigation/nav-config';

export default function DashboardSectionPage() {
  const params = useParams<{ section: string }>();
  const { dict } = useLocale();

  const navItem = NAV_ITEMS.find((item) => item.slug === params.section && item.slug !== '');
  if (!navItem) {
    notFound();
  }

  const Icon = navItem.icon;
  const copy = dict.nav.items[navItem.key];

  if (navItem.key === 'settings') {
    return (
      <div className="space-y-6">
        <PageHeader
          title={copy.label}
          description={copy.description}
          breadcrumbs={[
            { label: dict.brandName, href: '/' },
            { label: dict.nav.items.overview.label, href: '/dashboard' },
            { label: copy.label },
          ]}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{dict.merchantMgmt.profileTitle}</CardTitle>
              <CardDescription>{dict.merchantMgmt.profileSubtitle}</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/dashboard/settings/merchant">
                <Button variant="primary" size="sm">{dict.merchantMgmt.profileTitle}</Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{dict.merchantMgmt.membersTitle}</CardTitle>
              <CardDescription>{dict.merchantMgmt.membersSubtitle}</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/dashboard/settings/members">
                <Button variant="primary" size="sm">{dict.merchantMgmt.membersTitle}</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.label}
        description={copy.description}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: copy.label },
        ]}
        actions={<Badge variant="info">{dict.common.previewModeBadge}</Badge>}
      />

      <Alert variant="info" title={dict.dashboard.futureModuleTitle}>
        {dict.dashboard.structureNote}
      </Alert>

      <EmptyState
        icon={<Icon className="h-6 w-6" aria-hidden="true" />}
        title={copy.label}
        description={dict.dashboard.futureModuleDescription}
        actions={
          <Link href="/dashboard">
            <Button variant="outline">{dict.common.backToOverview}</Button>
          </Link>
        }
      />
    </div>
  );
}
