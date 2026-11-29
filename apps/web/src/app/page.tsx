'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  FileText,
  Layers,
  Lock,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { SiteHeader } from '../components/layout/SiteHeader';
import { SiteFooter } from '../components/layout/SiteFooter';
import { useLocale } from '../components/layout/LocaleProvider';

const FEATURE_ICONS = [Truck, FileText, MapPin, Wallet, Store, BarChart3];

interface CatalogCarrier {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  capability?: {
    supportsRates: boolean;
    supportsLabels: boolean;
    supportsTracking: boolean;
  } | null;
}

export default function HomePage() {
  const { dict, dir, locale } = useLocale();
  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const isAr = locale === 'ar';

  const [carriers, setCarriers] = useState<CatalogCarrier[]>([]);
  const [carriersLoading, setCarriersLoading] = useState(true);
  const [carriersError, setCarriersError] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'https://shahnati-api.onrender.com/api/v1';
    fetch(`${apiBase}/public/catalog`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed');
        return res.json();
      })
      .then((data) => {
        const list = Array.isArray(data?.carriers) ? data.carriers : Array.isArray(data) ? data : [];
        setCarriers(list);
      })
      .catch(() => {
        setCarriersError(true);
      })
      .finally(() => {
        setCarriersLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-[var(--shn-bg-canvas)] text-[var(--shn-ink-primary)]">
      <SiteHeader />

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:py-24">
            <div className="lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] px-3.5 py-1 text-xs font-semibold text-[var(--shn-primary)]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.landing.hero.badge}</span>
              </div>

              <h1 className="text-3xl font-bold leading-tight tracking-tight text-[var(--shn-ink-primary)] sm:text-5xl sm:leading-[1.15]">
                {dict.landing.hero.title}
              </h1>

              <p className="mt-5 text-base leading-relaxed text-[var(--shn-ink-secondary)] sm:text-lg">
                {dict.landing.hero.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 rounded-[var(--shn-radius-md)] bg-[var(--shn-primary)] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--shn-primary-hover)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
                >
                  <span>{dict.landing.hero.primaryCta}</span>
                  <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] px-6 py-3 text-sm font-semibold text-[var(--shn-ink-primary)] transition-colors hover:bg-[var(--shn-bg-subtle)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
                >
                  <span>{dict.landing.hero.secondaryCta}</span>
                </Link>
              </div>

              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {dict.landing.hero.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-sm font-medium text-[var(--shn-ink-secondary)]"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[var(--shn-primary)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Code-rendered Operational System Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-[var(--shn-radius-xl)] border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-5 shadow-md transition-transform duration-300 hover:-translate-y-0.5">
                <div className="mb-4 flex items-center justify-between border-b border-[var(--shn-border)] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-bold text-[var(--shn-ink-primary)]">
                      {isAr ? 'نظام تشغيل شحنتي • لوحة التاجر' : 'Shahnati OS • Merchant Workspace'}
                    </span>
                  </div>
                  <span className="rounded-full bg-[var(--shn-primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--shn-primary)]">
                    {isAr ? 'تشغيل فعلي' : 'Live Ops'}
                  </span>
                </div>
                <div className="grid gap-3">
                  <div className="rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-4 transition-colors hover:border-[var(--shn-primary-border)]">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-[var(--shn-ink-muted)]">
                        {isAr ? 'بوالص الشحن والتتبع' : 'Waybills & Live Tracking'}
                      </p>
                      <span className="font-mono text-[11px] text-[var(--shn-primary)]">PDF / ZPL</span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[var(--shn-ink-primary)]">
                      {isAr ? 'إصدار فوري • متابعة المسار • إدارة المرتجعات' : 'Instant Labels • Live Milestones • Returns'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-4 transition-colors hover:border-[var(--shn-primary-border)]">
                      <p className="text-xs text-[var(--shn-ink-muted)]">
                        {isAr ? 'المحفظة المالية' : 'SAR Wallet'}
                      </p>
                      <p className="mt-1 text-sm font-bold text-emerald-600">
                        {isAr ? 'تسوية COD وقيود مزدوجة' : 'COD & Double-Entry'}
                      </p>
                    </div>
                    <div className="rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-4 transition-colors hover:border-[var(--shn-primary-border)]">
                      <p className="text-xs text-[var(--shn-ink-muted)]">
                        {isAr ? 'التقارير والمستودعات' : 'Reports & Warehouses'}
                      </p>
                      <p className="mt-1 text-sm font-bold text-[var(--shn-primary)]">
                        {isAr ? 'مخزون • منتجات • أتمتة' : 'Inventory • Products • Rules'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Features Grid */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--shn-primary)]">
              {dict.landing.features.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[var(--shn-ink-primary)] sm:text-3xl">
              {dict.landing.features.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--shn-ink-secondary)] sm:text-base">
              {dict.landing.features.subheading}
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {dict.landing.features.items.map((feature, index) => {
              const Icon = FEATURE_ICONS[index] ?? Layers;
              return (
                <article
                  key={feature.title}
                  className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[var(--shn-radius-md)] border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] text-[var(--shn-primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--shn-ink-primary)]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--shn-ink-secondary)]">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Trust Metrics */}
        <section className="border-y border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <h2 className="text-center text-xl font-bold text-[var(--shn-ink-primary)]">
              {dict.landing.trust.heading}
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              {dict.landing.trust.items.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col items-center rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-6 text-center"
                >
                  <Lock className="mb-3 h-6 w-6 text-[var(--shn-primary)]" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-[var(--shn-ink-primary)]">{item.label}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--shn-ink-secondary)]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works (5 Steps) */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--shn-primary)]">
              {dict.landing.workflow.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[var(--shn-ink-primary)] sm:text-3xl">
              {dict.landing.workflow.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--shn-ink-secondary)] sm:text-base">
              {dict.landing.workflow.subheading}
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {dict.landing.workflow.steps.map((item) => (
              <div
                key={item.step}
                className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-6"
              >
                <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-[var(--shn-primary)] px-2.5 text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-[var(--shn-ink-primary)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--shn-ink-secondary)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Certified Carriers */}
        <section className="border-y border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--shn-primary)]">
                {dict.landing.carriers.eyebrow}
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[var(--shn-ink-primary)] sm:text-3xl">
                {dict.landing.carriers.heading}
              </h2>
            </div>

            {carriersLoading ? (
              <p className="mt-6 text-sm text-[var(--shn-ink-muted)]">
                {dict.landing.carriers.loadingText}
              </p>
            ) : carriersError || carriers.length === 0 ? (
              <p className="mt-6 text-sm text-[var(--shn-ink-muted)]">
                {dict.landing.carriers.errorText}
              </p>
            ) : (
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {carriers.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Truck className="h-5 w-5 text-[var(--shn-primary)]" />
                      <h3 className="text-sm font-bold text-[var(--shn-ink-primary)]">
                        {isAr ? c.nameAr : c.nameEn}
                      </h3>
                    </div>
                    <p className="mt-2 font-mono text-xs text-[var(--shn-ink-muted)]">{c.code}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* FAQ Section */}
        <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--shn-primary)]">
              {dict.landing.faq.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[var(--shn-ink-primary)] sm:text-3xl">
              {dict.landing.faq.heading}
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {dict.landing.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.question}
                  className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start text-sm font-bold text-[var(--shn-ink-primary)]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-[var(--shn-border)] px-5 py-3.5 text-sm leading-relaxed text-[var(--shn-ink-secondary)]">
                      {item.answer}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* Final Conversion CTA Banner */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[var(--shn-radius-xl)] border border-[var(--shn-primary-border)] bg-[var(--shn-primary-soft)] p-8 sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold text-[var(--shn-ink-primary)]">
                {dict.landing.ctaBanner.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--shn-ink-secondary)] sm:text-base">
                {dict.landing.ctaBanner.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-[var(--shn-radius-md)] bg-[var(--shn-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--shn-primary-hover)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
              >
                <span>{dict.landing.ctaBanner.primaryCta}</span>
                <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--shn-ink-primary)] transition-colors hover:bg-[var(--shn-bg-subtle)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
              >
                <span>{dict.landing.ctaBanner.secondaryCta}</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
