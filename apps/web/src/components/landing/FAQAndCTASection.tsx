'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Minus, Plus } from 'lucide-react';

const FAQS = [
  {
    q: 'كيف يعمل نظام رسالة؟',
    a: 'يوفر نظام رسالة بوابة متكاملة للشحن والتوصيل مع أفضل شركات الشحن المحلية والعالمية في لوحة واحدة',
  },
  {
    q: 'كيف يمكنني تتبع طلباتي؟',
    a: 'يمكنك تتبع جميع شحناتك لحظياً من خلال لوحة التحكم أو عبر صفحة تتبع الشحنات برقم البوليصة، مع إرسال إشعارات تلقائية للعملاء.',
  },
  {
    q: 'هل تدعم المنصة الدفع عند الاستلام وإدارة المستودعات؟',
    a: 'نعم، تدعم رسالة تحصيل وتسويات الدفع عند الاستلام (COD) بشكل فوري، بالإضافة إلى إدارة المستودعات والمخزون والمرتجعات.',
  },
  {
    q: 'كيف يتم حساب تكلفة الشحن بالريال السعودي؟',
    a: 'يتم حساب التكلفة تلقائياً بالريال السعودي بناءً على الوزن والأبعاد والوجهة، مع عرض مقارنة فورية بين جميع شركات الشحن لاختيار الأوفر.',
  },
];

export function FAQAndCTASection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="bg-[#EFF5FA] py-16 lg:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-extrabold text-[#172536] sm:text-4xl lg:text-[40px]">
          الأسئلة الشائعة
        </h2>

        <div className="mx-auto mt-10 max-w-3xl space-y-3.5">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-xs transition-all"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-right font-bold text-[#172536] hover:bg-[#EFF5FA]"
                >
                  <span className="text-sm sm:text-base">{item.q}</span>
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center text-[#064A9B]">
                    {isOpen ? (
                      <Minus className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Plus className="h-5 w-5" aria-hidden="true" />
                    )}
                  </span>
                </button>
                {isOpen && (
                  <div className="border-t border-[#F1F5F9] px-6 py-4 text-sm leading-relaxed text-[#475569]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="mx-auto mt-16 max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-[#172536] sm:text-3xl">
            جاهز لتجربة أسرع وأسهل حلول الشحن في المملكة؟
          </h2>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-[#064A9B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
            >
              <span>انطلق اليوم</span>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/solutions"
              className="inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-semibold text-[#172536] transition-colors hover:bg-[#F1F5F9]"
            >
              اكتشف حلول الشحن
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
