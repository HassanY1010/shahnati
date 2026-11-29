'use client';

import React from 'react';
import Link from 'next/link';
import { Layers } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import { Badge, Button, EmptyState, PageHeader } from '@/components/ui';

export default function DashboardOverviewPage() {
  const { dict } = useLocale();

  return (
    <div>
      <PageHeader
        title={dict.dashboard.title}
        description={dict.dashboard.subtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.nav.items.overview.label },
        ]}
        actions={<Badge variant="primary" dot>{dict.common.previewModeBadge}</Badge>}
      />

      <EmptyState
        icon={<Layers className="h-6 w-6" aria-hidden="true" />}
        title={dict.dashboard.emptyTitle}
        description={dict.dashboard.emptyDescription}
        actions={
          <>
            <Link href="/design-system">
              <Button variant="primary">{dict.dashboard.emptyAction}</Button>
            </Link>
            <Link href="/#health">
              <Button variant="outline">{dict.dashboard.emptySecondaryAction}</Button>
            </Link>
          </>
        }
      />
    </div>
  );
}
