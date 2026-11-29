'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Layers,
  PackageCheck,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { useLocale } from '@/components/layout/LocaleProvider';

interface CatalogCarrier {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  capability?: {
    supportsRates: boolean;
    supportsLabels: boolean;
    supportsTracking: boolean;
    supportsCod: boolean;
    supportsReturns: boolean;
  } | null;
  shippingServices: Array<{
    id: string;
    code: string;
    nameAr: string;
    nameEn: string;
    deliveryType: string;
  }>;
}

interface CatalogPlan {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  monthlyPrice: number;
  currency: string;
  includedShipmentsLimit?: number | null;
}

export default function SolutionsPage() {
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';
  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  const [carriers, setCarriers] = useState<CatalogCarrier[]>([]);
  const [plans, setPlans] = useState<CatalogPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/public/catalog')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed'))))
      .then((data: { carriers?: CatalogCarrier[]; plans?: CatalogPlan[] }) => {
        if (!active) return;
        setCarriers(data.carriers ?? []);
        setPlans(data.plans ?? []);
      })
      .catch(() => {
        if (!active) return;
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const solutionCards = isAr
    ? [
        {
          icon: Store,
          title: 'للمتاجر الإلكترونية النامية',
          description:
            'اربط متجرك واستورد طلباتك دفعة واحدة، وقارن أسعار الشحن تلقائياً لاختيار الناقل الأنسب لكل طلب.',
          bullets: ['إدارة عدة متاجر من حساب واحد', 'استيراد الطلبات وتجهيزها للشحن', 'إصدار بوالص PDF فورية'],
        },
        {
          icon: Truck,
          title: 'للفرق والعمليات اللوجستية',
          description:
            'توحيد الربط مع شركات الشحن عبر واجهة موحدة لمتابعة الشحنات والمرتجعات وحالات التوصيل لحظياً.',
          bullets: ['تتبع موحد للأحداث الزمنية', 'إدارة المرتجعات وتكاليفها', 'توزيع الصلاحيات لأعضاء الفريق'],
        },
        {
          icon: Wallet,
          title: 'للإدارة المالية والدفع عند الاستلام',
          description:
            'محفظة إلكترونية ونظام قيود مزدوجة بالريال السعودي لفصل أرصدة التاجر ومستحقات التحصيل بدقة.',
          bullets: ['تسوية مبالغ الدفع عند الاستلام COD', 'كشوف حساب ومعاملات شفافة', 'تقارير مالية قابلة للتصدير'],
        },
      ]
    : [
        {
          icon: Store,
          title: 'For Growing E-Commerce Stores',
          description:
            'Connect your storefronts, import orders in batches, and automatically compare shipping quotes for every order.',
          bullets: ['Multi-store workspace isolation', 'Bulk order import & dispatch', 'Instant printable PDF waybills'],
        },
        {
          icon: Truck,
          title: 'For Logistics & Operations Teams',
          description:
            'Unify carrier integrations through one standardized engine to track deliveries and handle returns in real time.',
          bullets: ['Unified shipment tracking timeline', 'End-to-end returns management', 'Role-based team permissions'],
        },
        {
          icon: Wallet,
          title: 'For Finance & COD Reconciliation',
          description:
            'Built-in SAR wallet and double-entry ledger separating merchant balances, COD collections, and shipping fees.',
          bullets: ['Accurate COD remittance tracking', 'Transparent wallet transaction logs', 'Exportable financial reports'],
        },
      ];

  return (
    <div className="flex min-h-screen flex-col bg-[var(--shn-bg-canvas)] text-[var(--shn-ink-primary)]">
      <SiteHeader />

      <main className="flex-1">
        <section className="border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--shn-primary)]">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'حلول شحنتي للأعمال' : 'SHAHNATI Business Solutions'}</span>
              </span>
              <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
                {isAr
                  ? 'حلول شحن ومالية مصممة خصيصاً للتجارة الإلكترونية في السعودية'
                  : 'Shipping & Financial Solutions Built for Saudi E-Commerce'}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[var(--shn-ink-secondary)]">
                {isAr
                  ? 'سواء كنت تدير متجراً ناشئاً أو عمليات شحن يومية عالية الحجم، تمنحك شحنتي البنية التقنية والتشغيلية لتوحيد شركات الشحن وتقليل التكاليف.'
                  : 'Whether you operate a growing store or high-volume daily logistics, Shahnati gives you the unified infrastructure to streamline carriers and control costs.'}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-[var(--shn-radius-md)] bg-[var(--shn-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--shn-primary-hover)]"
                >
                  <span>{isAr ? 'ابدأ الآن' : 'Get Started'}</span>
                  <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/calculator"
                  className="inline-flex items-center gap-2 rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]"
                >
                  <span>{isAr ? 'جرّب حاسبة الأسعار' : 'Try Rate Calculator'}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Solutions Pillars */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            {solutionCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-6 shadow-xs"
                >
                  <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[var(--shn-radius-md)] border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] text-[var(--shn-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-bold">{card.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--shn-ink-secondary)]">
                    {card.description}
                  </p>
                  <ul className="mt-4 space-y-2">
                    {card.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-center gap-2 text-xs font-medium text-[var(--shn-ink-secondary)]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--shn-primary)]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        {/* Live Carriers from Backend */}
        <section className="border-y border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-bold">
                  {isAr ? 'الناقلون والخدمات المفعّلة في المنصة' : 'Active Carriers & Services'}
                </h2>
                <p className="mt-1 text-sm text-[var(--shn-ink-secondary)]">
                  {isAr
                    ? 'بيانات متزامنة مباشرة مع محرك شركات الشحن في الخادم.'
                    : 'Synchronized directly with the live carrier engine.'}
                </p>
              </div>
              <Link
                href="/calculator"
                className="text-sm font-semibold text-[var(--shn-primary)] hover:underline"
              >
                {isAr ? 'احسب تكلفة شحنتك ←' : 'Calculate shipping rate →'}
              </Link>
            </div>

            {loading ? (
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-36 animate-pulse rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-subtle)]"
                  />
                ))}
              </div>
            ) : carriers.length === 0 ? (
              <p className="mt-6 text-sm text-[var(--shn-ink-muted)]">
                {isAr ? 'لا توجد شركات شحن معروضة حالياً.' : 'No active carriers available.'}
              </p>
            ) : (
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {carriers.map((carrier) => (
                  <div
                    key={carrier.id}
                    className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-[var(--shn-ink-primary)]">
                        {isAr ? carrier.nameAr : carrier.nameEn}
                      </h3>
                      <span className="rounded bg-[var(--shn-primary-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--shn-primary)]">
                        {carrier.code}
                      </span>
                    </div>
                    {(isAr ? carrier.descriptionAr : carrier.descriptionEn) ? (
                      <p className="mt-2 text-xs leading-relaxed text-[var(--shn-ink-secondary)]">
                        {isAr ? carrier.descriptionAr : carrier.descriptionEn}
                      </p>
                    ) : null}
                    {carrier.shippingServices.length > 0 ? (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {carrier.shippingServices.map((svc) => (
                          <span
                            key={svc.id}
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] px-2.5 py-0.5 text-[11px] text-[var(--shn-ink-secondary)]"
                          >
                            <PackageCheck className="h-3 w-3 text-[var(--shn-primary)]" />
                            {isAr ? svc.nameAr : svc.nameEn}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Subscription Plans from Backend */}
        {plans.length > 0 ? (
          <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-2xl font-bold">
              {isAr ? 'الباقات المتاحة للتجار' : 'Available Merchant Plans'}
            </h2>
            <p className="mt-1 text-sm text-[var(--shn-ink-secondary)]">
              {isAr
                ? 'اختر الباقة المناسبة لحجم شحنات متجرك بالريال السعودي.'
                : 'Choose the plan that matches your monthly shipment volume in SAR.'}
            </p>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-6"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold">{isAr ? plan.nameAr : plan.nameEn}</h3>
                      <ShieldCheck className="h-4 w-4 text-[var(--shn-primary)]" />
                    </div>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-2xl font-bold text-[var(--shn-primary)]">
                        {plan.monthlyPrice}
                      </span>
                      <span className="text-xs text-[var(--shn-ink-muted)]">
                        {plan.currency} / {isAr ? 'شهرياً' : 'mo'}
                      </span>
                    </div>
                    {(isAr ? plan.descriptionAr : plan.descriptionEn) ? (
                      <p className="mt-2 text-xs text-[var(--shn-ink-secondary)]">
                        {isAr ? plan.descriptionAr : plan.descriptionEn}
                      </p>
                    ) : null}
                    {plan.includedShipmentsLimit ? (
                      <p className="mt-3 text-xs font-medium text-[var(--shn-ink-primary)]">
                        {isAr
                          ? `تشمل حتى ${plan.includedShipmentsLimit} شحنة شهرياً`
                          : `Includes up to ${plan.includedShipmentsLimit} shipments/month`}
                      </p>
                    ) : null}
                  </div>
                  <Link
                    href="/register"
                    className="mt-6 inline-flex items-center justify-center rounded-[var(--shn-radius-md)] border border-[var(--shn-primary)] px-4 py-2 text-xs font-semibold text-[var(--shn-primary)] transition-colors hover:bg-[var(--shn-primary)] hover:text-white"
                  >
                    {isAr ? 'ابدأ بهذه الباقة' : 'Start with this plan'}
                  </Link>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
