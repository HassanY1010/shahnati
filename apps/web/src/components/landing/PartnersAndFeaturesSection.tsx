'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronLeft, Wallet } from 'lucide-react';

export function PartnersAndFeaturesSection() {
  return (
    <section className="relative overflow-hidden bg-[#EFF5FA] py-14 lg:py-20">
      {/* Dot Pattern + Animated Mesh Glows & Floating Shapes */}
      <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.25]"
          style={{
            backgroundImage: 'radial-gradient(#94A3B8 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div
          className="resala-anim-float absolute top-20 right-[-5%] h-[360px] w-[360px] rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(6,74,155,0.2) 0%, transparent 70%)' }}
        />
        <div
          className="resala-anim-float-reverse absolute bottom-10 left-[-5%] h-[340px] w-[340px] rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(32,200,121,0.18) 0%, transparent 70%)' }}
        />
        <div className="resala-anim-particle absolute top-1/3 left-[12%] hidden h-3 w-3 rounded-full bg-[#20C879]/40 sm:block" />
        <div
          className="resala-anim-particle absolute bottom-1/3 right-[14%] hidden h-2.5 w-2.5 rounded-full bg-[#064A9B]/35 sm:block"
          style={{ animationDelay: '3s' }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* Partners Pill Bar */}
        <div className="mb-14 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-[#CBD5E1] bg-white px-6 py-4 shadow-sm">
          <span className="text-sm font-bold text-[#172536]">شركاؤنا</span>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-base font-bold text-[#172536]">
            <span>سلة</span>
            <span>زد</span>
            <span>shopify</span>
            <span>أرامكس</span>
            <div className="flex flex-col items-center leading-none">
              <span className="font-black">smsa</span>
              <span className="text-[9px] text-[#64748B]">سمسا</span>
            </div>
            <span>سمسا</span>
            <span className="font-black">SPL</span>
            <span>سبل</span>
            <span>أجييكس</span>
          </div>
        </div>

        {/* Section Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold text-[#172536] sm:text-4xl lg:text-[40px]">
            مزايا رسالة الذكية
          </h2>
          <p className="mt-3 text-lg font-medium text-[#475569] sm:text-[19px]">
            كل ما تحتاجه لإدارة عمليات الشحن بكفاءة من لوحة تحكم واحدة
          </p>
        </div>

        {/* 2x2 Bento Grid */}
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Card 1: Shipping Rules Automation */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#172536]">أتمتة قواعد الشحن</h3>
              <div className="flex h-6 w-11 items-center rounded-full bg-[#064A9B] p-1">
                <div className="h-4 w-4 rounded-full bg-white" />
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#EFF5FA] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#172536]">
                <span className="rounded-md bg-white px-2.5 py-1 shadow-xs">طلب جديد</span>
                <span className="text-[#64748B]">←</span>
                <span className="rounded-md bg-white px-2.5 py-1 shadow-xs">الرياض</span>
                <span className="text-[#64748B]">←</span>
                <span className="rounded-md bg-[#ECFDF5] px-2.5 py-1 text-[#047857]">
                  اختيار أرخص ناقل تلقائياً
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs text-[#475569]">
                <span>تلقائياً وإتمام الشحن</span>
                <div className="flex h-5 w-9 items-center justify-end rounded-full bg-[#064A9B] p-0.5">
                  <div className="h-4 w-4 rounded-full bg-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Instant Rate Calculator */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)]">
            <h3 className="mb-4 text-lg font-bold text-[#172536]">حاسبة الأسعار الفورية</h3>

            <div className="grid gap-3 sm:grid-cols-12">
              <div className="space-y-2 sm:col-span-4">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#EFF5FA] px-3 py-1.5 text-xs font-semibold text-[#172536]">
                  الرياض
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#EFF5FA] px-3 py-1.5 text-xs font-semibold text-[#172536]">
                  جدة
                </div>
                <div className="rounded-lg bg-[#E2E8F0] py-1.5 text-center text-xs font-bold text-[#172536]">
                  إصدار البوليصة
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:col-span-8">
                <div className="rounded-xl border border-[#FDBA74] bg-[#FFF7ED] p-2 text-center">
                  <span className="inline-block rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[9px] font-bold text-[#20C879]">
                    الأوفر
                  </span>
                  <p className="mt-1 text-[10px] font-black text-[#EA580C]">aramex</p>
                  <p className="my-1 text-[11px] font-bold text-[#172536]">١٨ ر.س</p>
                  <div className="rounded bg-[#064A9B] py-1 text-[9px] font-semibold text-white">
                    اختر الناقل
                  </div>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#EFF5FA] p-2 text-center">
                  <p className="mt-4 text-[10px] font-black text-[#4F46E5]">smsa</p>
                  <p className="my-1 text-[11px] font-bold text-[#172536]">٢١ ر.س</p>
                  <div className="rounded bg-[#064A9B] py-1 text-[9px] font-semibold text-white">
                    اختر الناقل
                  </div>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#EFF5FA] p-2 text-center">
                  <p className="mt-4 text-[10px] font-black text-[#172536]">SPL</p>
                  <p className="my-1 text-[11px] font-bold text-[#172536]">٢٢ ر.س</p>
                  <div className="rounded bg-[#064A9B] py-1 text-[9px] font-semibold text-white">
                    إصدار البوليصة
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: COD Settlements */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-[#172536]">تسويات الدفع عند الاستلام COD</h3>
                <p className="mt-3 text-2xl font-bold text-[#064A9B] tabular-nums" dir="ltr">
                  148,500 ر.س
                </p>
                <span className="mt-2 inline-block rounded-full bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#475569]">
                  تسويات يومية فورية
                </span>
              </div>

              {/* Mini Bar Chart */}
              <div className="flex items-end gap-2 rounded-xl border border-[#E2E8F0] bg-[#EFF5FA] p-4">
                <Wallet className="mb-auto h-5 w-5 text-[#064A9B]" />
                {[35, 55, 42, 70, 50, 85, 65].map((h, i) => (
                  <div
                    key={i}
                    className={`w-2.5 rounded-t ${
                      i >= 4 ? 'bg-[#20C879]' : 'bg-[#064A9B]'
                    }`}
                    style={{ height: `${h * 0.65}px` }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Card 4: Warehouses, Inventory & Returns */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)]">
            <h3 className="mb-4 text-lg font-bold text-[#172536]">
              المستودعات والمخزون والمرتجعات
            </h3>

            <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#EFF5FA] p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#172536]">تحديث المخزون</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#20C879]">
                  <CheckCircle2 className="h-3 w-3" />
                  مكتمل
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-[#E2E8F0] pt-3 text-[#475569]">
                <div>
                  <p>المخزون</p>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-[#E2E8F0]">
                    <div className="h-1.5 w-4/5 rounded-full bg-[#064A9B]" />
                  </div>
                </div>
                <div>
                  <p>المرتجعات</p>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-[#E2E8F0]">
                    <div className="h-1.5 w-1/3 rounded-full bg-[#20C879]" />
                  </div>
                </div>
                <div>
                  <p>الرد</p>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-[#E2E8F0]">
                    <div className="h-1.5 w-3/5 rounded-full bg-[#064A9B]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom CTAs */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-lg bg-[#064A9B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
          >
            <span>فعّل حسابك خلال دقائق</span>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-semibold text-[#172536] transition-colors hover:bg-[#F1F5F9]"
          >
            تواصل مع خبرائنا
          </Link>
        </div>
      </div>
    </section>
  );
}
