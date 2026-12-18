'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Compass, Lock, Scale, ShieldCheck, Truck } from 'lucide-react';
import { AccreditationsAndFooter } from '@/components/landing/AccreditationsAndFooter';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { useLocale } from '@/components/layout/LocaleProvider';

export default function AboutPage() {
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';
  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  const principles = isAr
    ? [
        {
          icon: ShieldCheck,
          title: 'عزل بيانات كل تاجر',
          description:
            'بنية متعددة المستأجرين (Multi-Tenancy) تضمن عزل بيانات كل تاجر عن بقية التجار في الطلبات والشحنات والمحفظة المالية.',
        },
        {
          icon: Scale,
          title: 'الدقة المالية',
          description:
            'محاسبة قائمة على القيود المزدوجة بالريال السعودي، مع توثيق دقيق لتكاليف الشحن وتحصيلات الدفع عند الاستلام (COD).',
        },
        {
          icon: Truck,
          title: 'الربط الموحد',
          description:
            'توحيد الربط مع شركات الشحن وإدارة عمليات الشحن وإصدار البوالص والتتبع من مساحة عمل واحدة.',
        },
        {
          icon: Lock,
          title: 'الأمان والاعتمادية',
          description:
            'تخزين خاص لبوالص الشحن، معالجة غير متزامنة للمهام، وبنية مناسبة للاستخدام الإنتاجي.',
        },
      ]
    : [
        {
          icon: ShieldCheck,
          title: 'Strict Tenant Isolation',
          description:
            'Multi-tenant architecture designed to isolate each merchant’s orders, shipments, and financial records.',
        },
        {
          icon: Scale,
          title: 'Financial Precision',
          description:
            'Double-entry accounting in SAR, documenting shipping costs and Cash-on-Delivery (COD) collections accurately.',
        },
        {
          icon: Truck,
          title: 'Unified Carrier Integration',
          description:
            'Consolidate carrier connections, label generation, and shipment tracking into a single operational workspace.',
        },
        {
          icon: Lock,
          title: 'Security & Reliability',
          description:
            'Private storage for shipping labels, asynchronous job processing, and production-ready architecture.',
        },
      ];

  return (
    <div dir={dir} className="min-h-screen bg-[#EFF5FA] text-[#172536]">
      <LandingNavbar />

      <main>
        {/* Intro */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#F4F8FC] via-[#EFF5FA] to-white py-14 lg:py-20">
          <div className="mx-auto max-w-[1000px] px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#E0F2FE] px-3.5 py-1.5 text-xs font-bold text-[#0369A1]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'قصتنا ورؤيتنا' : 'Our Story & Vision'}</span>
            </span>

            <h1 className="mt-5 text-3xl font-extrabold leading-tight text-[#172536] sm:text-4xl lg:text-[44px]">
              {isAr
                ? 'بُنيت شحنتي لتوحيد الشحن والمالية للتجارة الإلكترونية السعودية'
                : 'Built to unify shipping and finance for Saudi e-commerce'}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-relaxed text-[#475569] sm:text-lg">
              {isAr
                ? 'تواجه المتاجر الإلكترونية تشتتاً بين لوحات شركات الشحن، صعوبة مقارنة الأسعار، وتعقيد تسويات الدفع عند الاستلام. جاءت شحنتي لتجمع العمليات اللوجستية والمالية في منصة واحدة مصممة لاحتياجات السوق السعودي.'
                : 'Online stores face fragmentation across carrier portals, manual rate comparisons, and complex COD settlements. SHAHNATI unifies logistics and finance in one platform tailored for the Saudi market.'}
            </p>
          </div>
        </section>

        {/* Four Principles */}
        <section className="bg-white py-14 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 sm:grid-cols-2">
              {principles.map((p) => {
                const Icon = p.icon;
                return (
                  <div
                    key={p.title}
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#064A9B]/10 text-[#064A9B]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 text-lg font-extrabold text-[#172536]">{p.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">{p.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="bg-[#001C32] py-14 text-white lg:py-16">
          <div className="mx-auto max-w-[900px] px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              {isAr ? 'جاهز لتوحيد عمليات الشحن لمتجرك؟' : 'Ready to unify your store’s shipping operations?'}
            </h2>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-[#064A9B] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
              >
                <span>{isAr ? 'ابدأ الآن مجاناً' : 'Get Started Free'}</span>
                <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/solutions"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-white/15"
              >
                <span>{isAr ? 'استكشف الحلول' : 'Explore Solutions'}</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <AccreditationsAndFooter />
    </div>
  );
}
