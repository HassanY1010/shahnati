'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileText,
  Layers,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { SiteHeader } from '../components/layout/SiteHeader';
import { useLocale } from '../components/layout/LocaleProvider';
import { BrandLogo } from '../components/layout/BrandLogo';

const FEATURE_ICONS = [Truck, FileText, MapPin, Wallet, Store, BarChart3];

export default function HomePage() {
  const { dict, dir } = useLocale();
  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen bg-[var(--shn-bg-canvas)] text-[var(--shn-ink-primary)]">
      <SiteHeader />

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="max-w-3xl">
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
                  className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-6 shadow-xs transition-shadow hover:shadow-sm"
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

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-[var(--shn-border)] bg-[var(--shn-bg-surface)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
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

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {dict.landing.workflow.steps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-canvas)] p-6"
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
          </div>
        </section>

        {/* Final Conversion CTA Banner */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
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

      <footer className="border-t border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-[var(--shn-ink-muted)] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo href="/" />
          </div>
          <div className="flex flex-col gap-1 sm:items-end">
            <span>{dict.footer.copyright}</span>
            <span>{dict.footer.phaseNote}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
