'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Globe, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useLocale } from './LocaleProvider';

export function SiteHeader() {
  const { dict, toggleLocale } = useLocale();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '/', label: dict.landing.nav.home },
    { href: '/solutions', label: dict.landing.nav.solutions },
    { href: '/calculator', label: dict.landing.nav.calculator },
    { href: '/about', label: dict.landing.nav.about },
    { href: '/track', label: dict.landing.nav.track },
  ];

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLogo />

        <nav className="hidden items-center gap-5 lg:flex" aria-label="Primary">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? 'font-semibold text-[var(--shn-primary)]'
                  : 'text-[var(--shn-ink-secondary)] hover:text-[var(--shn-ink-primary)]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            href="/login"
            className="hidden text-sm font-semibold text-[var(--shn-ink-primary)] transition-colors hover:text-[var(--shn-primary)] sm:inline-block"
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
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={dict.common.openMenu}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] text-[var(--shn-ink-primary)] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-[var(--shn-border)] bg-[var(--shn-bg-surface)] px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-2" aria-label="Mobile">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-[var(--shn-radius-md)] px-3 py-2 text-sm font-medium transition-colors ${
                  isActive(item.href)
                    ? 'bg-[var(--shn-primary-soft)] font-semibold text-[var(--shn-primary)]'
                    : 'text-[var(--shn-ink-secondary)] hover:bg-[var(--shn-bg-subtle)] hover:text-[var(--shn-ink-primary)]'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-[var(--shn-radius-md)] px-3 py-2 text-sm font-semibold text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)] sm:hidden"
            >
              {dict.auth.loginAction}
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
