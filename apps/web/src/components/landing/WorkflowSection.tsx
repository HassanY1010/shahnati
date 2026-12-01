'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft, FileCheck2, Layers, Link2, Scale } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    title: 'اربط متجرك',
    description: 'وصّل متجرك في سلة أو زد أو شوبيفاي خلال دقائق بدون تعقيد تقني',
    icon: Link2,
    numberColor: 'text-[#20C879]',
  },
  {
    number: '02',
    title: 'اجمع شركات الشحن في مكان واحد',
    description: 'أدر عقودك وشحناتك مع أرامكس وسمسا وسبل وغيرها من لوحة تحكم موحدة',
    icon: Layers,
    numberColor: 'text-[#064A9B]',
  },
  {
    number: '03',
    title: 'قارن الأسعار واختر الشركة المناسبة',
    description: 'اعرض أسعار الشحن بالريال السعودي واختر الناقل الأوفر أو الأسرع لكل طلب',
    icon: Scale,
    numberColor: 'text-[#064A9B]',
  },
  {
    number: '04',
    title: 'أصدر بوليصة الشحن وتابع الشحنة',
    description: 'أصدر البوليصات فوراً وتابع حالة التوصيل لحظياً مع إشعارات تلقائية للعملاء',
    icon: FileCheck2,
    numberColor: 'text-[#064A9B]',
  },
];

export function WorkflowSection() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-gradient-to-b from-white via-[#F6FAFE] to-[#EFF5FA] py-16 lg:py-20">
      {/* Soft Radial Glow & Animated Connecting Route Arc */}
      <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
        <div
          className="resala-anim-pulse absolute top-0 left-1/2 h-[300px] w-[600px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(6,74,155,0.14) 0%, transparent 70%)' }}
        />
        <svg
          className="absolute top-1/2 left-0 hidden h-28 w-full -translate-y-1/2 opacity-30 lg:block"
          viewBox="0 0 1200 120"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M120 60 Q 380 10, 600 60 T 1080 60"
            stroke="#064A9B"
            strokeWidth="2"
            strokeDasharray="6 8"
            className="resala-anim-dash"
          />
          <circle r="4.5" fill="#20C879">
            <animateMotion dur="7s" repeatCount="indefinite" path="M1080 60 Q 820 110, 600 60 T 120 60" />
          </circle>
        </svg>
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold text-[#172536] sm:text-4xl lg:text-[40px]">
            آلية العمل في رسالة؟
          </h2>
          <p className="mt-3 text-lg font-medium text-[#475569] sm:text-[19px]">
            أربع خطوات بسيطة لتحويل شحن متجرك إلى عملية مؤتمتة بالكامل
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                style={{ transitionDelay: `${idx * 90}ms` }}
                className={`relative rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)] transition-all duration-500 hover:shadow-md ${
                  visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                }`}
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
