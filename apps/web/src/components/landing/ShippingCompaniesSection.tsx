'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronLeft, MapPin } from 'lucide-react';
import { IntegrationLogosBar } from './HeroSection';

export function ShippingCompaniesSection() {
  return (
    <section className="bg-[#EFF5FA] pt-16 pb-0">
      <div className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Right Column (RTL): Text & CTAs */}
          <div className="lg:col-span-6">
            <div className="mb-4 inline-flex items-center rounded-full bg-[#E0F2FE] px-3.5 py-1.5 text-xs font-semibold text-[#0369A1]">
              ابدأ مجاناً بدون التزامات
            </div>

            <h2 className="text-3xl font-extrabold leading-[1.25] text-[#172536] sm:text-4xl lg:text-[40px]">
              أفضل شركات الشحن في مكان واحد
            </h2>

            <p className="mt-4 text-lg font-medium leading-relaxed text-[#475569] sm:text-[19px]">
              رسالة توفر لك بوابة شحن متكاملة تربطك بأفضل شركات التوصيل بأسعار تنافسية وإدارة سهلة لجميع شحناتك من مكان واحد.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-[#064A9B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
              >
                <span>جرّب المنصة الآن</span>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-semibold text-[#172536] transition-colors hover:bg-[#F1F5F9]"
              >
                تحدث مع فريقنا
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 text-xs text-[#64748B]">
              <span>معتمد من:</span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#172536]">المركز السعودي للأعمال</span>
                <span className="text-[#CBD5E1]">|</span>
                <span>وزارة التجارة / style</span>
              </div>
              <CheckCircle2 className="h-4 w-4 text-[#064A9B]" aria-hidden="true" />
            </div>
          </div>

          {/* Shipping Dashboard with Baked RESALA Branding */}
          <div className="relative lg:col-span-6 min-w-0">
            <img
              src="/landing/shipping-mockup.png"
              alt="لوحة إدارة شركات الشحن في رسالة"
              className="block h-auto w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      </div>

      <IntegrationLogosBar />
    </section>
  );
}
