'use client';

import React from 'react';
import Link from 'next/link';
import { BarChart3, ChevronLeft, MapPin, Package, Warehouse } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    title: 'إشحن',
    description: 'إصدار فوري لبوليصات الشحن بأفضل سعر بالريال السعودي',
    icon: Package,
    numberColor: 'text-[#20C879]',
  },
  {
    number: '02',
    title: 'أدر',
    description: 'إدارة الطلبات والمستودعات والمخزون والمرتجعات من مكان واحد',
    icon: Warehouse,
    numberColor: 'text-[#064A9B]',
  },
  {
    number: '03',
    title: 'تتبع',
    description: 'تتبع لحظي لحالة كل شحنة وإشعارات تلقائية للعملاء',
    icon: MapPin,
    numberColor: 'text-[#064A9B]',
  },
  {
    number: '04',
    title: 'حلل',
    description: 'تقارير مالية شاملة وتسويات الدفع عند الاستلام COD',
    icon: BarChart3,
    numberColor: 'text-[#064A9B]',
  },
];

export function WorkflowSection() {
  return (
    <section className="bg-[#EFF5FA] py-16 lg:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold text-[#172536] sm:text-4xl lg:text-[40px]">
            آلية العمل في رسالة؟
          </h2>
          <p className="mt-3 text-lg font-medium text-[#475569] sm:text-[19px]">
            أربع خطوات بسيطة لتحويل شحن متجرك إلى عملية مؤتمتة بالكامل
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="relative rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)] transition-shadow hover:shadow-md"
              >
                <span
                  className={`absolute top-4 left-5 text-sm font-bold tabular-nums ${step.numberColor}`}
                >
                  {step.number}
                </span>

                <div className="mx-auto mt-2 flex h-12 w-12 items-center justify-center rounded-xl bg-[#064A9B] text-white">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>

                <h3 className="mt-5 text-xl font-bold text-[#172536]">{step.title}</h3>
                <p className="mt-2.5 text-base font-medium leading-relaxed text-[#475569]">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-lg bg-[#064A9B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
          >
            <span>ابدأ تجربة مجانية</span>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-semibold text-[#172536] transition-colors hover:bg-[#F1F5F9]"
          >
            احجز عرض توضيحي
          </Link>
        </div>
      </div>
    </section>
  );
}
