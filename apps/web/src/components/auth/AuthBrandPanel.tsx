'use client';

import React from 'react';
import { FileCheck2, MapPin, PackageCheck, Scale, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';

interface AuthBrandPanelProps {
  variant: 'login' | 'register';
}

export function AuthBrandPanel({ variant }: AuthBrandPanelProps) {
  const { locale } = useLocale();
  const isAr = locale === 'ar';

  const copy =
    variant === 'login'
      ? {
          badge: isAr ? 'بوابة التجار الموحدة' : 'Unified Merchant Portal',
          title: isAr
            ? 'تحكم كامل في شحناتك وتسوياتك المالية'
            : 'Complete control over your shipments & COD settlements',
          subtitle: isAr
            ? 'قارن أسعار شركات الشحن، أصدر البوليصات فورياً، وتابع كل طلب لحظياً من لوحة واحدة.'
            : 'Compare carrier rates in real time, issue shipping labels instantly, and track every order from one workspace.',
        }
      : {
          badge: isAr ? 'ابدأ خلال دقيقتين' : 'Get started in 2 minutes',
          title: isAr
            ? 'اربط متجرك وابدأ الشحن بأفضل الأسعار'
            : 'Connect your store and ship at the best rates',
          subtitle: isAr
            ? 'حساب واحد يمنحك ربطاً مباشراً مع سلة وزد وشوبيفاي، وتسويات COD سريعة، وتقارير دقيقة.'
            : 'One account gives you direct integration with Salla, Zid & Shopify, fast COD settlements, and accurate analytics.',
        };

  return (
    <aside
      aria-hidden="true"
      className="relative hidden flex-col justify-between overflow-hidden bg-[#101828] p-10 text-white lg:flex xl:p-12"
    >
      {/* Subtle Architectural Grid & Ambient Indigo/Violet Glows */}
      <div className="pointer-events-none absolute inset-0 select-none">
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(167,139,250,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(167,139,250,0.22) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div
          className="absolute -top-24 -end-24 h-96 w-96 rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, #635BFF 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-24 -start-24 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #A78BFA 0%, transparent 70%)' }}
        />
      </div>

      {/* Top Badge */}
      <div className="relative z-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-[#A78BFA] backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{copy.badge}</span>
        </span>

        <h2 className="mt-6 max-w-md text-2xl font-bold leading-snug tracking-tight text-white xl:text-3xl">
          {copy.title}
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-[#98A2B3]">
          {copy.subtitle}
        </p>
      </div>

      {/* Center Geometric Logistics Network Visual */}
      <div className="relative z-10 my-8 rounded-2xl border border-white/10 bg-[#172033]/80 p-6 shadow-2xl backdrop-blur-md">
        {/* Mini Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF]/20 text-[#A78BFA]">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">
                {isAr ? 'مسار الشحنة الذكي' : 'Smart Route Engine'}
              </p>
              <p className="text-[11px] text-[#98A2B3]">
                {isAr ? 'الرياض ← جدة • توصيل سريع' : 'Riyadh → Jeddah • Express'}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#16A36A]/15 px-2.5 py-1 text-[11px] font-semibold text-[#4ADE80]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16A36A]" />
            {isAr ? 'متصل' : 'Live'}
          </span>
        </div>

        {/* SVG Route Visualization */}
        <div className="relative my-5">
          <svg viewBox="0 0 360 90" fill="none" className="h-20 w-full">
            <path
              d="M 24 65 C 100 15, 180 75, 250 30 C 285 10, 315 20, 336 25"
              stroke="url(#auth-route-grad)"
              strokeWidth="2.5"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />
            <circle cx="24" cy="65" r="5" fill="#635BFF" />
            <circle cx="165" cy="48" r="4" fill="#A78BFA" />
            <circle cx="336" cy="25" r="5.5" fill="#16A36A" />
            <defs>
              <linearGradient id="auth-route-grad" x1="24" y1="65" x2="336" y2="25" gradientUnits="userSpaceOnUse">
                <stop stopColor="#635BFF" />
                <stop offset="0.5" stopColor="#A78BFA" />
                <stop offset="1" stopColor="#16A36A" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Bottom Illustrative Capability Pills (no unverified metrics) */}
        <div className="grid grid-cols-3 gap-2.5 border-t border-white/10 pt-4 text-center">
          <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 px-2 py-2.5">
            <Scale className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
            <p className="text-[11px] font-medium text-[#E5E7EF]">{isAr ? 'مقارنة فورية' : 'Rate Compare'}</p>
          </div>
          <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 px-2 py-2.5">
            <FileCheck2 className="h-4 w-4 text-[#635BFF]" aria-hidden="true" />
            <p className="text-[11px] font-medium text-[#E5E7EF]">{isAr ? 'إصدار بوليصات' : 'Instant Labels'}</p>
          </div>
          <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 px-2 py-2.5">
            <MapPin className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
            <p className="text-[11px] font-medium text-[#E5E7EF]">{isAr ? 'تتبع لحظي' : 'Live Tracking'}</p>
          </div>
        </div>
      </div>

      {/* Bottom Trust Footer */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-[#98A2B3]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#A78BFA]" />
          <span>{isAr ? 'اتصال مشفّر وآمن بالكامل' : 'End-to-end encrypted'}</span>
        </div>
        <div className="flex items-center gap-2">
          <PackageCheck className="h-4 w-4 text-[#16A36A]" />
          <span>{isAr ? 'جاهز للتجارة الإلكترونية' : 'Enterprise Ready'}</span>
        </div>
      </div>
    </aside>
  );
}
