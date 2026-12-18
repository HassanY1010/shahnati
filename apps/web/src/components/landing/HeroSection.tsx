'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronLeft, MapPin, Package, QrCode, Truck } from 'lucide-react';
import {
  AramexLogo,
  NaqelLogo,
  RedBoxLogo,
  SallaLogo,
  ShopifyLogo,
  SMSALogo,
  ZidLogo,
} from './BrandLogos';

export function IntegrationLogosBar() {
  return (
    <div className="border-y border-[#E2E8F0] bg-white/90 py-6 backdrop-blur-xs">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        {/* Group 1: E-commerce Platforms */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:justify-start">
          <span className="rounded-full bg-[#EFF5FA] px-3 py-1 text-xs font-bold text-[#064A9B]">
            منصات التجارة الإلكترونية
          </span>
          <div className="flex flex-wrap items-center gap-5 text-[#172536]">
            <SallaLogo />
            <ZidLogo />
            <ShopifyLogo />
          </div>
        </div>

        <div className="hidden h-6 w-px bg-[#E2E8F0] lg:block" aria-hidden="true" />

        {/* Group 2: Shipping Carriers */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:justify-end">
          <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#047857]">
            شركات الشحن
          </span>
          <div className="flex flex-wrap items-center gap-5 text-[#172536]">
            <AramexLogo />
            <SMSALogo />
            <NaqelLogo />
            <RedBoxLogo />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroSection() {
  const [parallax, setParallax] = React.useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    setParallax({ x, y });
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      className="relative overflow-hidden bg-gradient-to-b from-[#F4F8FC] via-[#EFF5FA] to-[#E8F1FA] pt-12 pb-0 lg:pt-16"
    >
      {/* Layered Animated Mesh Glows, Particles & Shipping Route */}
      <div
        className="pointer-events-none absolute inset-0 select-none transition-transform duration-500 ease-out"
        style={{ transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)` }}
        aria-hidden="true"
      >
        <div
          className="resala-anim-float absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full opacity-45 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(6,74,155,0.24) 0%, rgba(6,74,155,0) 70%)' }}
        />
        <div
          className="resala-anim-float-reverse absolute top-32 left-[-8%] h-[360px] w-[360px] rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(32,200,121,0.2) 0%, rgba(32,200,121,0) 70%)' }}
        />
        <div
          className="absolute inset-0 opacity-[0.32]"
          style={{
            backgroundImage: 'radial-gradient(#94A3B8 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Floating Light Particles (Desktop) */}
        <span className="resala-anim-particle absolute top-24 right-[18%] hidden h-2 w-2 rounded-full bg-[#064A9B]/40 sm:block" />
        <span
          className="resala-anim-particle absolute top-48 left-[22%] hidden h-2.5 w-2.5 rounded-full bg-[#20C879]/50 sm:block"
          style={{ animationDelay: '2.2s' }}
        />
        <span
          className="resala-anim-particle absolute bottom-28 right-[42%] hidden h-1.5 w-1.5 rounded-full bg-[#064A9B]/35 sm:block"
          style={{ animationDelay: '4.1s' }}
        />

        {/* Animated SVG Shipping Route with Moving Light Dot */}
        <svg
          className="absolute top-8 left-0 h-full w-full opacity-[0.22]"
          viewBox="0 0 1200 600"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            id="hero-shipping-route"
            d="M-50 420 C 260 280, 520 500, 880 220 C 1020 110, 1140 130, 1250 80"
            stroke="#064A9B"
            strokeWidth="2"
            strokeDasharray="6 8"
            className="resala-anim-dash"
          />
          <circle cx="880" cy="220" r="5" fill="#20C879" />
          <circle cx="320" cy="360" r="4" fill="#064A9B" />
          <circle r="4.5" fill="#20C879">
            <animateMotion dur="9s" repeatCount="indefinite" path="M-50 420 C 260 280, 520 500, 880 220 C 1020 110, 1140 130, 1250 80" />
          </circle>
        </svg>
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 pb-14 sm:px-6 lg:px-8 lg:pb-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Right Column (RTL): Copy & CTAs */}
          <div className="lg:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-[#047857]">
              <Truck className="h-3.5 w-3.5 text-[#20C879]" aria-hidden="true" />
              <span>المنصة المتكاملة للشحن في المملكة</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-[1.25] tracking-tight text-[#172536] sm:text-4xl lg:text-[48px]">
              كل شركات الشحن في مكان واحد،
              <span className="mt-1 block text-[#064A9B]">أدر شحناتك وقارن الأسعار بسهولة</span>
            </h1>

            <p className="mt-5 text-base font-medium leading-relaxed text-[#475569] sm:text-lg">
              منصة شحنتي SHAHNATI تجمع لك أفضل شركات الشحن في لوحة تحكم واحدة؛ قارن الأسعار بالريال السعودي، اختر الناقل الأنسب، وأصدر البوليصات وتابع طلباتك لحظياً.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-[#064A9B] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
              >
                <span>ابدأ الآن مجاناً</span>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-bold text-[#172536] transition-colors hover:bg-[#F1F5F9]"
              >
                احجز عرض توضيحي
              </Link>
            </div>

            {/* Accreditation Row */}
            <div className="mt-8 flex flex-wrap items-center gap-4 text-xs text-[#64748B]">
              <span>معتمد من:</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#172536]">المركز السعودي للأعمال</span>
                <span className="text-[#CBD5E1]">|</span>
                <span>وزارة التجارة</span>
              </div>
              <CheckCircle2 className="h-4 w-4 text-[#064A9B]" aria-hidden="true" />
            </div>
          </div>

          {/* Custom Premium SaaS Visual Composition */}
          <div className="relative min-w-0 lg:col-span-6">
            <div className="relative mx-auto max-w-[560px] py-4 sm:px-4">
              {/* Subtle Ambient Backdrop Glow */}
              <div
                className="pointer-events-none absolute -inset-4 rounded-[36px] opacity-60 blur-2xl"
                style={{
                  background:
                    'radial-gradient(circle at 30% 20%, rgba(6,74,155,0.14), transparent 60%), radial-gradient(circle at 75% 80%, rgba(32,200,121,0.14), transparent 60%)',
                }}
                aria-hidden="true"
              />

              {/* Main Shipping Hub Card */}
              <div className="relative rounded-3xl border border-[#CBD5E1]/90 bg-white/95 p-5 shadow-[0_18px_40px_-15px_rgba(6,74,155,0.14)] backdrop-blur-md sm:p-6">
                {/* Top Hub Header */}
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#064A9B] to-[#043673] text-white shadow-xs">
                      <Package className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-[#172536]">بوابة الشحن الموحدة</p>
                      <p className="text-[11px] font-medium text-[#64748B]">مقارنة فورية وإصدار بوليصات</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-[11px] font-bold text-[#047857]">
                    <span className="h-2 w-2 rounded-full bg-[#20C879]" />
                    متصل بالناقلين
                  </span>
                </div>

                {/* Inter-city Route Network */}
                <div className="mt-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                    <span>مسار الشحن النشط</span>
                    <span className="text-[#064A9B]">تغطية شاملة للمملكة</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-[#172536]">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 shadow-2xs">
                      <MapPin className="h-3.5 w-3.5 text-[#064A9B]" aria-hidden="true" />
                      الرياض
                    </span>
                    <div className="relative mx-2 flex-1">
                      <div className="h-0.5 w-full border-t-2 border-dashed border-[#064A9B]/35" />
                      <span className="absolute -top-1 left-1/4 h-2 w-2 rounded-full bg-[#064A9B]" />
                      <Truck
                        className="resala-anim-float absolute -top-2.5 left-1/2 h-4 w-4 -translate-x-1/2 text-[#20C879]"
                        aria-hidden="true"
                      />
                      <span className="absolute -top-1 right-1/4 h-2 w-2 rounded-full bg-[#20C879]" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 shadow-2xs">
                      <MapPin className="h-3.5 w-3.5 text-[#20C879]" aria-hidden="true" />
                      جدة
                    </span>
                  </div>
                </div>

                {/* Carrier Rate Cards Grid */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-[#20C879] bg-[#F0FDF4]/80 p-2.5 text-center shadow-2xs transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="flex justify-center">
                      <RedBoxLogo />
                    </div>
                    <p className="mt-2 text-base font-extrabold text-[#172536] tabular-nums">10 ر.س</p>
                    <span className="mt-1 inline-block rounded-full bg-[#20C879] px-2 py-0.5 text-[10px] font-bold text-white">
                      الأوفر
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-center shadow-2xs transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="flex justify-center">
                      <AramexLogo />
                    </div>
                    <p className="mt-2 text-base font-extrabold text-[#172536] tabular-nums">17 ر.س</p>
                    <span className="mt-1 inline-block rounded-full bg-[#EFF5FA] px-2 py-0.5 text-[10px] font-semibold text-[#064A9B]">
                      سريع
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-center shadow-2xs transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="flex justify-center">
                      <NaqelLogo />
                    </div>
                    <p className="mt-2 text-base font-extrabold text-[#172536] tabular-nums">18 ر.س</p>
                    <span className="mt-1 inline-block rounded-full bg-[#EFF5FA] px-2 py-0.5 text-[10px] font-semibold text-[#064A9B]">
                      قياسي
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-center shadow-2xs transition-transform duration-200 hover:-translate-y-0.5">
                    <div className="flex justify-center">
                      <SMSALogo />
                    </div>
                    <p className="mt-2 text-xs font-bold text-[#475569]">حسب الاتفاقية</p>
                    <span className="mt-1 inline-block rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                      معتمد
                    </span>
                  </div>
                </div>

                {/* Waybill / Tracking Card */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#172536] p-3.5 text-white">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                      <QrCode className="h-5 w-5 text-[#20C879]" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">بوليصة شحن #RS-84920</p>
                      <p className="text-[11px] text-slate-300">جاهزة للطباعة والتتبع اللحظي</p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#20C879]/20 px-2.5 py-1 text-[11px] font-bold text-[#20C879]">
                    في الطريق
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <IntegrationLogosBar />
    </section>
  );
}
