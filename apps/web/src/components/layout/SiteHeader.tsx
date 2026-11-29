'use client';

import React from 'react';
import Link from 'next/link';
import { Globe } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useLocale } from './LocaleProvider';

export function SiteHeader() {
  const { dict, toggleLocale } = useLocale();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLogo />

        <nav className="flex items-center gap-3 sm:gap-5">
          <a
            href="#features"
            className="hidden text-sm font-medium text-[var(--shn-ink-secondary)] transition-colors hover:text-[var(--shn-ink-primary)] md:inline-block"
          >
            {dict.landing.nav.features}
          </a>
          <a
            href="#how-it-works"
            className="hidden text-sm font-medium text-[var(--shn-ink-secondary)] transition-colors hover:text-[var(--shn-ink-primary)] md:inline-block"
          >
            {dict.landing.nav.howItWorks}
          </a>
          <Link
            href="/login"
            className="text-sm font-semibold text-[var(--shn-ink-primary)] transition-colors hover:text-[var(--shn-primary)]"
          >
            {dict.auth.loginAction}
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center rounded-[var(--shn-radius-md)] bg-[var(--shn-primary)] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--shn-primary-hover)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)] sm:text-sm"
          >
            {dict.landing.nav.getStarted}
          </Link>
          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex items-center gap-1.5 rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--shn-ink-primary)] transition-colors hover:bg-[var(--shn-bg-subtle)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--shn-primary)]" aria-hidden="true" />
            <span>{dict.common.switchLang}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
