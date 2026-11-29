'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Compass, Lock, Scale, ShieldCheck, Truck } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { useLocale } from '@/components/layout/LocaleProvider';

export default function AboutPage() {
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';
  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  const principles = isAr
    ? [
        {
          icon: ShieldCheck,
          title: 'عزل تام لبيانات كل تاجر',
          description:
            'صُممت شحنتي من اليوم الأول ببنية متعددة المستأجرين تضمن خصوصية بيانات متاجرك، طلباتك، عملائك، ومحفظتك المالية.',
        },
        {
          icon: Scale,
          title: 'دقة مالية بمحاسبة القيود المزدوجة',
          description:
            'نؤمن أن إدارة الشحن لا تنفصل عن الإدارة المالية؛ لذلك يوثّق النظام كل ريال في تكاليف الشحن وتحصيلات COD عبر قيود محاسبية دقيقة.',
        },
        {
          icon: Truck,
          title: 'ربط موحد مع شركات الشحن',
          description:
            'بدلاً من تشتيت فريقك بين لوحات متعددة لشركات النقل، توحّد شحنتي التسعير وإصدار البوالص والتتبع والمرتجعات في مكان واحد.',
        },
        {
          icon: Lock,
          title: 'أمان واعتمادية للإنتاج',
          description:
            'تخزين خاص للبوالص، معالجة غير متزامنة للمهام الحساسة، ومراجعة مستمرة لضمان استمرارية التشغيل لمتجرك.',
        },
      ]
    : [
        {
          icon: ShieldCheck,
          title: 'Strict Multi-Tenant Isolation',
          description:
            'Shahnati was architected from day one so every merchant’s stores, orders, customers, and financial wallets remain strictly isolated.',
        },
        {
          icon: Scale,
          title: 'Double-Entry Financial Precision',
          description:
            'Logistics and finance belong together. Every shipping charge and COD collection is recorded in SAR with auditable double-entry precision.',
        },
        {
          icon: Truck,
          title: 'Unified Carrier Connectivity',
          description:
            'Instead of juggling multiple carrier portals, Shahnati unifies rate quotes, label issuance, tracking, and returns in one workspace.',
        },
        {
          icon: Lock,
          title: 'Production-Grade Reliability',
          description:
            'Private label storage, resilient background queues, and strict validation built for continuous commercial operations.',
        },
      ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--shn-bg-canvas)] text-[var(--shn-ink-primary)]">
      <SiteHeader />

      <main className="flex-1">
        <section className="border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--shn-primary)]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'قصتنا ورؤيتنا' : 'Our Story & Mission'}</span>
            </span>

            <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
              {isAr
                ? 'لماذا بنينا منصة شحنتي للسوق السعودي؟'
                : 'Why We Built Shahnati for Saudi Commerce'}
            </h1>

            <div className="mt-6 space-y-4 text-base leading-relaxed text-[var(--shn-ink-secondary)]">
              <p>
                {isAr
                  ? 'انطلقت فكرة شحنتي من تحدٍّ يومي يواجه المتاجر الإلكترونية والشركات في المملكة: تعدد شركات الشحن، اختلاف صيغ الأسعار، صعوبة تتبع المرتجعات، وتشابك تسويات الدفع عند الاستلام (COD) في جداول يدوية متفرقة.'
                  : 'Shahnati started from a daily operational challenge facing e-commerce merchants in Saudi Arabia: fragmented carrier portals, inconsistent pricing, manual return tracking, and error-prone Cash-on-Delivery (COD) spreadsheets.'}
              </p>
              <p>
                {isAr
                  ? 'هدفنا بسيط وواضح: تمكين التاجر وفريق العمليات من مقارنة الأسعار، إصدار البوالص، متابعة كل شحنة لحظياً، وضبط المحفظة المالية بالريال السعودي من منصة عربية احترافية واحدة.'
                  : 'Our mission is straightforward: empower merchants and operations teams to compare rates, issue labels, track every delivery in real time, and reconcile SAR financials from one unified platform.'}
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-bold">
            {isAr ? 'المبادئ التي نبني عليها' : 'The Principles Guiding Our Platform'}
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {principles.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-6"
                >
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-[var(--shn-radius-md)] border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] text-[var(--shn-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--shn-ink-secondary)]">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-[var(--shn-radius-xl)] border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] p-6 sm:p-8">
            <div>
              <h3 className="text-xl font-bold">
                {isAr ? 'ابدأ رحلتك اللوجستية مع شحنتي اليوم' : 'Start Your Logistics Journey with Shahnati'}
              </h3>
              <p className="mt-1 text-sm text-[var(--shn-ink-secondary)]">
                {isAr
                  ? 'أنشئ حساب متجرك مجاناً أو جرّب حاسبة أسعار الشحن.'
                  : 'Create your merchant account or try our live shipping rate calculator.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-[var(--shn-radius-md)] bg-[var(--shn-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--shn-primary-hover)]"
              >
                <span>{isAr ? 'إنشاء حساب تاجر' : 'Create Merchant Account'}</span>
                <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/calculator"
                className="inline-flex items-center gap-2 rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]"
              >
                <span>{isAr ? 'حاسبة الأسعار' : 'Rate Calculator'}</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
