'use client';

import React from 'react';
import Link from 'next/link';
import { Bell, CheckCircle2, ChevronLeft, Home, Layers, MapPin, Package, Search, Settings, Truck } from 'lucide-react';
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
  return (
    <section className="bg-[#EFF5FA] pt-12 pb-0 lg:pt-16">
      <div className="mx-auto max-w-[1200px] px-4 pb-14 sm:px-6 lg:px-8 lg:pb-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Right Column (RTL): Copy & CTAs */}
          <div className="lg:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-[#047857]">
              <Truck className="h-3.5 w-3.5 text-[#20C879]" aria-hidden="true" />
              <span>المنصة المتكاملة للشحن في المملكة</span>
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.2] text-[#172536] sm:text-5xl lg:text-[52px]">
              رسالة للشحن , شحن اسهل ونمو اكبر ورسالة تسهل الطريق
            </h1>

            <p className="mt-5 text-lg font-medium leading-relaxed text-[#475569] sm:text-[19px]">
              اربط متجرك الإلكتروني بأكثر من ٢٠ شركة شحن، تابع الطلبات، وأدر عمليات الشحن بسهولة من لوحة تحكم واحدة وبلا تعقيد.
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
                <span>وزارة التجارة / style</span>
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
