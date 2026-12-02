'use client';

import React from 'react';
import Link from 'next/link';
import { Globe } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import { AuthBrandPanel } from './AuthBrandPanel';

interface AuthLayoutProps {
  variant: 'login' | 'register';
  children: React.ReactNode;
}

export function AuthLayout({ variant, children }: AuthLayoutProps) {
  const { locale, dir, toggleLocale } = useLocale();
  const isAr = locale === 'ar';

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#F7F8FC] font-['IBM_Plex_Sans_Arabic','Inter',sans-serif] text-[#172033] antialiased lg:grid lg:grid-cols-12"
    >
      {/* Form Column */}
      <div className="flex min-h-screen flex-col justify-between bg-[#F7F8FC] px-4 py-6 sm:px-8 lg:col-span-7 lg:px-12 xl:px-16">
        {/* Top Bar: Logo + Language Switcher */}
        <header className="mx-auto flex w-full max-w-[500px] items-center justify-between">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#101828] text-white shadow-sm transition-transform duration-150 group-hover:scale-[1.03]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <rect x="2" y="5" width="20" height="14" rx="2.5" />
                <path d="m2 7 10 6 10-6" />
                <path d="M16 14h3" />
              </svg>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-base font-extrabold tracking-tight text-[#172033]">
                رسالة
              </span>
              <span className="text-[9px] font-bold tracking-[0.18em] text-[#635BFF]">
                RESALA
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#667085] shadow-2xs transition-colors hover:border-[#CBD5E1] hover:text-[#172033] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
          >
            <Globe className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
            <span>{isAr ? 'English' : 'العربية'}</span>
          </button>
        </header>

        {/* Main Form Container */}
        <main className="mx-auto my-6 w-full max-w-[500px] sm:my-8">
          {/* Compact Mobile Brand Strip (visible only below lg) */}
          <div className="mb-4 flex items-center justify-between rounded-xl bg-[#101828] px-4 py-2.5 text-white shadow-sm lg:hidden">
            <span className="text-xs font-semibold text-[#A78BFA]">
              {isAr ? 'بوابة التجار الموحدة' : 'Unified Merchant Portal'}
            </span>
            <span className="text-[11px] font-medium text-[#98A2B3]">
              {isAr ? 'مقارنة أسعار • إصدار بوليصات' : 'Compare Rates • Instant Labels'}
            </span>
          </div>

          <div className="rounded-2xl border border-[#E5E7EF] bg-white p-6 shadow-[0_8px_30px_rgba(16,24,40,0.04)] sm:p-8">
            {children}
          </div>
        </main>

        {/* Authentication Footer */}
        <footer className="mx-auto flex w-full max-w-[500px] flex-wrap items-center justify-between gap-3 text-xs text-[#667085]">
          <span>
            {isAr ? '© 2026 منصة رسالة للشحن' : '© 2026 RESALA Shipping'}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/terms"
              className="font-medium text-[#667085] transition-colors hover:text-[#635BFF]"
            >
              {isAr ? 'شروط الاستخدام' : 'Terms'}
            </Link>
            <Link
              href="/privacy"
              className="font-medium text-[#667085] transition-colors hover:text-[#635BFF]"
            >
              {isAr ? 'سياسة الخصوصية' : 'Privacy'}
            </Link>
            <a
              href="mailto:support@shahnati.sa"
              className="font-medium text-[#667085] transition-colors hover:text-[#635BFF]"
            >
              {isAr ? 'الدعم' : 'Support'}
            </a>
          </div>
        </footer>
      </div>

      {/* Brand Visual Column (Desktop) */}
      <div className="hidden lg:col-span-5 lg:flex">
        <AuthBrandPanel variant={variant} />
      </div>
    </div>
  );
}
