'use client';

import React, { useState } from 'react';
import { HelpCircle, MessageCircle, Calendar, CheckCircle2 } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
} from '@/components/ui';

export default function HelpPage() {
  const { dict, locale } = useLocale();
  const isAr = locale === 'ar';
  const [notified, setNotified] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.nav.items.help.label}
        description={dict.nav.items.help.description}
        breadcrumbs={[
          { label: dict.nav.items.overview.label, href: '/dashboard' },
          { label: dict.nav.items.help.label },
        ]}
      />

      <Card>
        <CardContent className="pt-6">
          <EmptyState
            icon={<HelpCircle className="h-10 w-10 text-[var(--shn-primary)]" />}
            title={isAr ? 'مركز المساعدة والدعم الفني' : 'Help & Support Center'}
            description={
              isAr
                ? 'نعمل على تجهيز قاعدة المعرفة التفاعلية ونظام التذاكر. يمكنك التواصل معنا مباشرة عبر القنوات المتاحة.'
                : 'We are preparing our interactive knowledge base and ticketing system. You can reach us directly through the channels below.'
            }
            actions={
              <Button
                variant={notified ? 'outline' : 'primary'}
                size="sm"
                onClick={() => setNotified(true)}
              >
                {notified ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>{isAr ? 'تم تسجيل اهتمامك' : 'Notification Registered'}</span>
                  </>
                ) : (
                  <span>{isAr ? 'نبلغك عند الإطلاق' : 'Notify me when available'}</span>
                )}
              </Button>
            }
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageCircle className="h-5 w-5 text-emerald-600" />
              <span>{isAr ? 'التواصل المباشر' : 'Direct Support'}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-[var(--shn-ink-secondary)]">
              {isAr
                ? 'تواصل مع فريق دعم شحنتي للاستفسارات التشغيلية والربط التقني.'
                : 'Reach out to the Shahnati support team for operational and technical inquiries.'}
            </p>
            <a
              href="mailto:support@shahnati.sa"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--shn-primary)] hover:underline"
            >
              support@shahnati.sa
            </a>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-5 w-5 text-[var(--shn-primary)]" />
              <span>{isAr ? 'حجز جلسة إرشادية' : 'Book Onboarding Session'}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-[var(--shn-ink-secondary)]">
              {isAr
                ? 'احجز جلسة تعريفية مع فريقنا لمساعدتك في إعداد متجرك وشركات الشحن.'
                : 'Schedule an onboarding session with our team to configure your store and carriers.'}
            </p>
            <span className="text-xs text-[var(--shn-ink-muted)]">
              {isAr ? 'متاح من الأحد إلى الخميس، 9 ص - 5 م' : 'Available Sun–Thu, 9 AM – 5 PM'}
            </span>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
