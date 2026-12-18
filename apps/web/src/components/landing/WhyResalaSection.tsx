'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronLeft, XCircle } from 'lucide-react';

const COMPARISON_ROWS = [
  {
    without: 'التعامل مع منصات متعددة',
    withShahnati: 'منصة واحدة تجمع كل الشركات',
  },
  {
    without: 'مقارنة الأسعار يدوياً',
    withShahnati: 'مقارنة مركزية فورية بالريال السعودي',
  },
  {
    without: 'متابعة الشحنات بشكل منفصل',
    withShahnati: 'متابعة موحدة ولحظية لجميع الطلبات',
  },
  {
    without: 'تقارير وفواتير متفرقة',
    withShahnati: 'تقارير وإحصائيات شاملة من لوحة واحدة',
  },
];

export function WhyShahnatiSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#EFF5FA] via-[#F7FAFD] to-white py-16 lg:py-20">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
        <div
          className="resala-anim-pulse absolute top-1/2 left-1/2 h-[340px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(6,74,155,0.14) 0%, rgba(32,200,121,0.1) 55%, transparent 75%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full bg-[#E0F2FE] px-3.5 py-1 text-xs font-bold text-[#0369A1]">
            الفرق واضح من اليوم الأول
          </span>
          <h2 className="mt-3 text-3xl font-extrabold text-[#172536] sm:text-4xl lg:text-[40px]">
            لماذا شحنتي؟
          </h2>
          <p className="mt-3 text-base font-medium text-[#475569] sm:text-lg">
            وفّر وقت فريقك وتكاليف الشحن بالانتقال من الإدارة المتفرقة إلى منصة موحدة
          </p>
        </div>

        {/* Comparison Card */}
        <div className="mt-10 overflow-hidden rounded-3xl border border-[#CBD5E1]/80 bg-white shadow-[0_8px_30px_rgb(15,23,42,0.05)]">
          {/* Header Row */}
          <div className="grid grid-cols-2 border-b border-[#E2E8F0] bg-[#F8FAFC] text-center sm:text-right">
            <div className="px-4 py-4 sm:px-8">
              <span className="text-sm font-bold text-[#64748B] sm:text-base">بدون شحنتي</span>
            </div>
            <div className="border-r border-[#E2E8F0] bg-[#EFF5FA]/70 px-4 py-4 sm:px-8">
              <span className="text-sm font-extrabold text-[#064A9B] sm:text-base">مع شحنتي SHAHNATI</span>
            </div>
          </div>

          {/* Comparison Rows */}
          <div className="divide-y divide-[#F1F5F9]">
            {COMPARISON_ROWS.map((row) => (
              <div key={row.without} className="grid grid-cols-2 items-center">
                <div className="flex items-center gap-2.5 px-4 py-4 text-xs font-medium text-[#64748B] sm:px-8 sm:py-5 sm:text-base">
                  <XCircle className="h-4 w-4 shrink-0 text-[#94A3B8] sm:h-5 sm:w-5" aria-hidden="true" />
                  <span>{row.without}</span>
                </div>
                <div className="flex items-center gap-2.5 border-r border-[#E2E8F0] bg-[#F0FDF4]/40 px-4 py-4 text-xs font-bold text-[#172536] sm:px-8 sm:py-5 sm:text-base">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#20C879] sm:h-5 sm:w-5" aria-hidden="true" />
                  <span>{row.withShahnati}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-lg bg-[#064A9B] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
          >
            <span>ابدأ مع شحنتي الآن</span>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
