'use client';

import React from 'react';
import Link from 'next/link';
import { BrandLogo } from './BrandLogo';
import { useLocale } from './LocaleProvider';

export function SiteFooter() {
  const { dict } = useLocale();

  return (
    <footer className="border-t border-[var(--shn-border)] bg-[var(--shn-bg-surface)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 text-xs text-[var(--shn-ink-muted)] sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <BrandLogo href="/" />
          <nav className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--shn-ink-secondary)]">
            <Link href="/" className="hover:text-[var(--shn-primary)]">
              {dict.landing.nav.home}
            </Link>
            <Link href="/solutions" className="hover:text-[var(--shn-primary)]">
              {dict.landing.nav.solutions}
            </Link>
            <Link href="/calculator" className="hover:text-[var(--shn-primary)]">
              {dict.landing.nav.calculator}
            </Link>
            <Link href="/about" className="hover:text-[var(--shn-primary)]">
              {dict.landing.nav.about}
            </Link>
            <Link href="/track" className="hover:text-[var(--shn-primary)]">
              {dict.landing.nav.track}
            </Link>
          </nav>
        </div>

        <div className="flex flex-col items-start justify-between gap-2 border-t border-[var(--shn-border)] pt-4 sm:flex-row sm:items-center">
          <span>{dict.footer.copyright}</span>
          <span>{dict.footer.phaseNote}</span>
        </div>
      </div>
    </footer>
  );
}
