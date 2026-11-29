'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, Database, HardDrive, Layers, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  DEFAULT_CURRENCY,
  DEFAULT_TIMEZONE,
  type DependencyStatus,
  type HealthCheckResponse,
} from '@shahnati/shared';
import { useLocale } from '@/components/layout/LocaleProvider';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { fetchApiHealth } from '@/services/health.service';

function StatusBadge({
  status,
  label,
}: {
  status: 'ok' | 'degraded' | DependencyStatus;
  label: string;
}) {
  const styles: Record<string, string> = {
    ok: 'bg-[var(--shn-success-bg)] text-[var(--shn-success)]',
    up: 'bg-[var(--shn-success-bg)] text-[var(--shn-success)]',
    degraded: 'bg-[var(--shn-warning-bg)] text-[var(--shn-warning)]',
    not_configured: 'bg-[var(--shn-info-bg)] text-[var(--shn-info)]',
    down: 'bg-[var(--shn-danger-bg)] text-[var(--shn-danger)]',
  };

  return (
    <span
      className={`inline-flex items-center rounded-[var(--shn-radius-sm)] px-2 py-0.5 text-xs font-semibold ${
        styles[status] ?? styles.not_configured
      }`}
    >
      {label}
    </span>
  );
}

export default function HomePage() {
  const { dict } = useLocale();
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApiHealth();
      setHealth(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.statusPanel.unreachable);
      setHealth(null);
    } finally {
      setLoading(false);
    }
  }, [dict.statusPanel.unreachable]);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-[var(--shn-radius-sm)] border border-[var(--shn-border)] bg-[var(--shn-bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--shn-primary)]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.hero.badge}</span>
              </div>

              <h1 className="text-3xl font-bold leading-tight tracking-tight text-[var(--shn-ink-primary)] sm:text-4xl">
                {dict.hero.title}
              </h1>

              <p className="mt-4 text-base leading-relaxed text-[var(--shn-ink-secondary)] sm:text-lg">
                {dict.hero.subtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-[var(--shn-radius-md)] bg-[var(--shn-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--shn-primary-hover)]"
                >
                  {dict.hero.dashboardCta}
                </Link>
                <Link
                  href="/design-system"
                  className="inline-flex items-center justify-center rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--shn-ink-primary)] transition-colors hover:bg-[var(--shn-bg-subtle)]"
                >
                  {dict.hero.designSystemCta}
                </Link>
                <a
                  href="#health"
                  className="inline-flex items-center justify-center rounded-[var(--shn-radius-md)] px-4 py-2.5 text-sm font-medium text-[var(--shn-ink-secondary)] transition-colors hover:bg-[var(--shn-bg-subtle)] hover:text-[var(--shn-ink-primary)]"
                >
                  {dict.hero.primaryCta}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Engineering Pillars */}
        <section id="pillars" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="mb-6 text-lg font-bold text-[var(--shn-ink-primary)]">
            {dict.pillars.heading}
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {dict.pillars.items.map((item) => (
              <div
                key={item.title}
                className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-5 shadow-[var(--shn-shadow-xs)]"
              >
                <h3 className="text-base font-semibold text-[var(--shn-ink-primary)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--shn-ink-secondary)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Live System Health Panel */}
        <section id="health" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="rounded-[var(--shn-radius-lg)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-6 shadow-[var(--shn-shadow-xs)]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--shn-border)] pb-4">
              <div className="flex items-center gap-2.5">
                <Activity className="h-5 w-5 text-[var(--shn-primary)]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[var(--shn-ink-primary)]">
                  {dict.statusPanel.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void loadHealth()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--shn-ink-primary)] transition-colors hover:bg-[var(--shn-bg-subtle)] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{dict.hero.primaryCta}</span>
              </button>
            </div>

            {loading && !health ? (
              <p className="text-sm text-[var(--shn-ink-muted)]">{dict.statusPanel.checking}</p>
            ) : error ? (
              <div className="rounded-[var(--shn-radius-md)] border border-[var(--shn-danger)]/20 bg-[var(--shn-danger-bg)] p-4 text-sm text-[var(--shn-danger)]">
                {dict.statusPanel.unreachable}: {error}
              </div>
            ) : health ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex items-center justify-between rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] p-3.5">
                  <span className="text-sm font-medium text-[var(--shn-ink-secondary)]">
                    {dict.statusPanel.apiLabel}
                  </span>
                  <StatusBadge
                    status={health.status}
                    label={dict.statusPanel.statusMap[health.status]}
                  />
                </div>

                <div className="flex items-center justify-between rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] p-3.5">
                  <span className="flex items-center gap-2 text-sm font-medium text-[var(--shn-ink-secondary)]">
                    <Database className="h-4 w-4 text-[var(--shn-ink-muted)]" aria-hidden="true" />
                    {dict.statusPanel.dbLabel}
                  </span>
                  <StatusBadge
                    status={health.dependencies.database.status}
                    label={dict.statusPanel.statusMap[health.dependencies.database.status]}
                  />
                </div>

                <div className="flex items-center justify-between rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] p-3.5">
                  <span className="flex items-center gap-2 text-sm font-medium text-[var(--shn-ink-secondary)]">
                    <Layers className="h-4 w-4 text-[var(--shn-ink-muted)]" aria-hidden="true" />
                    {dict.statusPanel.redisLabel}
                  </span>
                  <StatusBadge
                    status={health.dependencies.redis.status}
                    label={dict.statusPanel.statusMap[health.dependencies.redis.status]}
                  />
                </div>

                <div className="flex items-center justify-between rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] p-3.5">
                  <span className="flex items-center gap-2 text-sm font-medium text-[var(--shn-ink-secondary)]">
                    <HardDrive className="h-4 w-4 text-[var(--shn-ink-muted)]" aria-hidden="true" />
                    {dict.statusPanel.storageLabel}
                  </span>
                  <StatusBadge
                    status={health.dependencies.storage.status}
                    label={dict.statusPanel.statusMap[health.dependencies.storage.status]}
                  />
                </div>

                <div className="flex items-center justify-between rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] p-3.5">
                  <span className="text-sm font-medium text-[var(--shn-ink-secondary)]">
                    {dict.statusPanel.timezoneLabel}
                  </span>
                  <span className="tabular-nums text-xs font-semibold text-[var(--shn-ink-primary)]">
                    {health.timezone || DEFAULT_TIMEZONE}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] p-3.5">
                  <span className="text-sm font-medium text-[var(--shn-ink-secondary)]">
                    {dict.statusPanel.currencyLabel}
                  </span>
                  <span className="tabular-nums text-xs font-semibold text-[var(--shn-ink-primary)]">
                    {DEFAULT_CURRENCY}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--shn-border)] bg-[var(--shn-bg-surface)] py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-[var(--shn-ink-muted)] sm:px-6">
          <span>{dict.footer.copyright}</span>
          <span>{dict.footer.phaseNote}</span>
        </div>
      </footer>
    </div>
  );
}
