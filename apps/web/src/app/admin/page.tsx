'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, Users } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from '@/components/ui';

export default function AdminOverviewPage() {
  const { dict } = useLocale();

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.admin.overviewTitle}
        description={dict.admin.overviewSubtitle}
        breadcrumbs={[
          { label: dict.brandName, href: '/' },
          { label: dict.admin.shellTitle },
        ]}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[var(--shn-primary)]" />
              <span>{dict.admin.merchantsTitle}</span>
            </CardTitle>
            <CardDescription>{dict.admin.merchantsSubtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin/merchants">
              <Button variant="primary" size="sm">{dict.admin.merchantsTitle}</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[var(--shn-primary)]" />
              <span>{dict.admin.usersTitle}</span>
            </CardTitle>
            <CardDescription>{dict.admin.usersSubtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin/users">
              <Button variant="primary" size="sm">{dict.admin.usersTitle}</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
