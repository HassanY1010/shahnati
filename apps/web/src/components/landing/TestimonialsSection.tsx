'use client';

import React from 'react';
import { Star } from 'lucide-react';

const TESTIMONIALS = [
  {
    name: 'متجر رونق',
    role: 'مشرف تجارة إلكترونية',
    initials: 'م ر',
    quote:
      'ساعدتنا المنصة كثيراً في إدارة شحناتنا عبر عدة شركات وتسهيل التواصل. دعم فني سريع ومتفهم يحل أي إشكال فوراً.',
  },
  {
    name: 'متجر المدار',
    role: 'مدير الأونلاين',
    initials: 'م م',
    quote:
      'نعتمد بالكامل على رسالة لتلبية حجم شحن عالي يومياً دون أي انقطاع. ميزة التتبع والربط الآلي تمنحنا راحة بال تامة.',
  },
  {
    name: 'متجر النخبة',
    role: 'مدير العمليات',
    initials: 'م ن',
    quote:
      'إدارة عدة شركات شحن من لوحة واحدة منحت عملاءنا مرونة غير مسبوقة. الخيارات المتنوعة سهلت تلبية كافة رغباتهم.',
  },
  {
    name: 'دار الأصالة',
    role: 'المدير التنفيذي',
    initials: 'د أ',
    quote:
      'حققنا وفراً ملحوظاً في تكاليف الشحن بفضل سهولة مقارنة الأسعار واختيار الناقل الأنسب لكل طلب. تجربة استثنائية بحق.',
  },
  {
    name: 'متجر إبداع',
    role: 'مؤسس المتجر',
    initials: 'م إ',
    quote:
      'الربط مع سلة وطباعة البوليصات بضغطة زر وفّر علينا ساعات من العمل اليومي وجعل تجهيز الطلبات أسرع بكثير.',
  },
  {
    name: 'متجر نسمة',
    role: 'مديرة خدمة العملاء',
    initials: 'م ن',
    quote:
      'تتبع الشحنات اللحظي وإشعارات العملاء قلّلت من استفسارات الدعم الفني وزادت من ثقة عملائنا في التوصيل.',
  },
  {
    name: 'متجر المسار',
    role: 'مدير اللوجستيات',
    initials: 'م س',
    quote:
      'تنوع شركات الشحن مثل أرامكس وناقل وريدبوكس في مكان واحد منحنا مرونة كبيرة لتغطية جميع مناطق المملكة.',
  },
  {
    name: 'متجر قمة',
    role: 'شريك مؤسس',
    initials: 'م ق',
    quote:
      'تقارير الشحن والمبيعات واضحة ودقيقة، وساعدتنا على تحسين هوامش الربح ومراقبة أداء كل ناقل بسهولة.',
  },
];

export function TestimonialsSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#EFF5FA] via-white to-[#EFF5FA] py-16 lg:py-20">
      {/* Subtle Rotating Geometric Rings & Center Radial Glow */}
      <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
        <div
          className="resala-anim-pulse absolute top-1/2 left-1/2 h-[440px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(6,74,155,0.14) 0%, transparent 70%)' }}
        />
        <div className="resala-anim-spin absolute -top-24 -left-24 h-72 w-72 rounded-full border border-dashed border-[#CBD5E1]/55" />
        <div className="resala-anim-spin absolute -bottom-24 -right-24 h-80 w-80 rounded-full border border-[#CBD5E1]/45" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold text-[#172536] sm:text-4xl lg:text-[40px]">آراء العملاء</h2>
          <div className="mx-auto mt-3 h-1 w-14 rounded-full bg-[#064A9B]" />
          <p className="mt-3 text-lg font-medium text-[#475569] sm:text-[19px]">
            شركاء النجاح يشاركون تجربتهم مع منصة رسالة
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TESTIMONIALS.map((item) => (
            <div
              key={item.name}
              className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)]"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-0.5 text-[#F59E0B]">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <span className="text-2xl font-serif leading-none text-[#064A9B]">“</span>
                </div>

                <p className="text-base font-medium leading-relaxed text-[#334155]">{item.quote}</p>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-[#F1F5F9] pt-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-sm font-bold text-[#064A9B]">
                  {item.initials}
                </div>
                <div>
                  <p className="text-base font-bold text-[#172536]">{item.name}</p>
                  <p className="text-sm text-[#64748B]">{item.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Scrollbar Indicator */}
        <div className="mx-auto mt-10 h-1.5 w-full max-w-4xl overflow-hidden rounded-full bg-[#E2E8F0]">
          <div className="h-full w-1/3 rounded-full bg-[#CBD5E1]" />
        </div>
      </div>
    </section>
  );
}
