'use client';

import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

type AIProvider = 'chatgpt' | 'gemini' | 'claude';

const AI_OPTIONS: { id: AIProvider; label: string; icon: string; answer: string }[] = [
  {
    id: 'chatgpt',
    label: 'اسأل ChatGPT',
    icon: '◎',
    answer:
      'تجمع لك رسالة أكثر من ٢٠ شركة شحن في لوحة واحدة الأوفر والأسرع فوراً، مع أتمتة كاملة لإصدار البوليصات، وتسوية سريعة لمبالغ الدفع عند الاستلام (COD) دون تعقيد.',
  },
  {
    id: 'gemini',
    label: 'اسأل Gemini',
    icon: '✦',
    answer:
      'منصة رسالة توفّر عليك عناء التعاقد المنفرد مع شركات الشحن، وتمنحك مقارنة فورية للأسعار بالريال السعودي مع تتبع لحظي وإشعارات تلقائية لعملائك.',
  },
  {
    id: 'claude',
    label: 'اسأل Claude',
    icon: 'A\\',
    answer:
      'بفضل الربط المباشر مع سلة وزد وشوبيفاي وأكثر من ٢٠ ناقلاً، تضمن رسالة أتمتة قواعد الشحن وتقليل التكاليف التشغيلية وتحسين تجربة ما بعد البيع.',
  },
];

export function AISection() {
  const [selected, setSelected] = useState<AIProvider>('chatgpt');
  const activeOption = AI_OPTIONS.find((opt) => opt.id === selected) ?? AI_OPTIONS[0];

  return (
    <section className="bg-[#EFF5FA] py-16 lg:py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl rounded-[20px] bg-[#001C32] px-6 py-12 text-center text-white shadow-xl sm:px-12 sm:py-16">
          <h2 className="text-2xl font-bold leading-snug sm:text-4xl">
            اسأل الذكاء الاصطناعي:
            <br />
            ليه تختار بوابة شحن رسالة؟
          </h2>

          <p className="mt-3 text-sm text-slate-300 sm:text-base">
            أحياناً لازم تاخذ رأي الذكاء الاصطناعي
          </p>

          {/* Toggle Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {AI_OPTIONS.map((opt) => {
              const isActive = opt.id === selected;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelected(opt.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-white text-[#001C32] shadow-sm'
                      : 'border border-[#1E3A5F] bg-[#112A46] text-white hover:bg-[#193B61]'
                  }`}
                >
                  <span className="text-xs opacity-90" aria-hidden="true">
                    {opt.icon}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Answer Box */}
          <div className="relative mx-auto mt-8 max-w-2xl rounded-xl border border-[#1E3A5F] bg-[#112A46] p-6 text-right">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#1E3A5F] px-3 py-1 text-xs font-semibold text-sky-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>إجابة الذكاء الاصطناعي</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-100 sm:text-base">
              {activeOption?.answer}
            </p>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-[#475569]">
          جرّب بنفسك وقارن بين الخيارات بلحظة واحدة
        </p>
      </div>
    </section>
  );
}
