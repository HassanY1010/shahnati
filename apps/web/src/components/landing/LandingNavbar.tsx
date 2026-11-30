'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

export function LandingLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 focus:outline-none">
      <div
        className={`flex h-9 w-9 items-center justify-center rounded-lg ${
          dark ? 'bg-white text-[#001C32]' : 'bg-[#064A9B] text-white'
        }`}
      >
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
          {/* Envelope / Message + Express Shipping Arrow */}
          <rect x="2" y="5" width="20" height="14" rx="2.5" />
          <path d="m2 7 10 6 10-6" />
          <path d="M16 14h3" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`text-lg font-extrabold tracking-tight ${
            dark ? 'text-white' : 'text-[#172536]'
          }`}
        >
          رسالة
        </span>
        <span
          className={`text-[9px] font-bold tracking-[0.18em] ${
            dark ? 'text-slate-300' : 'text-[#064A9B]'
          }`}
        >
          RESALA
        </span>
      </div>
    </Link>
  );
}

const NAV_LINKS = [
  { href: '/', label: 'الرئيسية', active: true },
  { href: '/solutions', label: 'الحلول' },
  { href: '/calculator', label: 'حاسبة الأسعار' },
  { href: '/about', label: 'قصتنا' },
  { href: '/track', label: 'تتبع شحنتك' },
  { href: '#blog', label: 'المدونة' },
];

export function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-20 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <LandingLogo />

        <nav className="hidden items-center gap-7 lg:flex" aria-label="التنقل الرئيسي">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`text-base font-bold transition-colors ${
                item.active
                  ? 'text-[#064A9B]'
                  : 'text-[#475569] hover:text-[#172536]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-5 lg:flex">
          <Link
            href="/register"
            className="rounded-lg bg-[#064A9B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
          >
            ابدأ الآن مجاناً
          </Link>
          <Link
            href="/login"
            className="text-sm font-semibold text-[#172536] transition-colors hover:text-[#064A9B]"
          >
            تسجيل الدخول
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="فتح القائمة"
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#172536] lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  item.active
                    ? 'bg-[#F1F5F9] font-semibold text-[#064A9B]'
                    : 'text-[#475569] hover:bg-[#EFF5FA]'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3">
              <Link
                href="/register"
                className="rounded-lg bg-[#064A9B] px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                ابدأ الآن مجاناً
              </Link>
              <Link
                href="/login"
                className="rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-center text-sm font-semibold text-[#172536]"
              >
                تسجيل الدخول
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
