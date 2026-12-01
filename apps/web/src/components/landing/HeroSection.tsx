'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronLeft, Truck } from 'lucide-react';
import { DHLLogo, SallaLogo, ShopifyLogo, SMSALogo, SPLLogo, ZidLogo } from './BrandLogos';

export function IntegrationLogosBar() {
  return (
    <div className="border-y border-[#E2E8F0] bg-white py-5">
      <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-5 px-4 sm:px-6 md:flex-row lg:px-8">
        <p className="text-sm font-medium text-[#475569]">
          متوافق مع أبرز منصات التجارة وشركات الشحن في المملكة
        </p>
        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-[#172536]">
          <SallaLogo />
          <ZidLogo />
          <ShopifyLogo />
          <DHLLogo />
          <SMSALogo />
          <SPLLogo />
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
              منصة رسالة RESALA تجمع لك أفضل شركات الشحن في لوحة تحكم واحدة؛ قارن الأسعار بالريال السعودي، اختر الناقل الأنسب، وأصدر البوليصات وتابع طلباتك لحظياً.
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

          {/* Dashboard Mockup with Baked RESALA Branding */}
          <div className="relative lg:col-span-6 min-w-0">
            <img
              src="/landing/hero-mockup.png"
              alt="لوحة تحكم منصة رسالة لإدارة الشحن"
              className="block h-auto w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      </div>

      <IntegrationLogosBar />
    </section>
  );
}
