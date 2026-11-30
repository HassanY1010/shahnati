'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { LandingLogo } from './LandingNavbar';
import { SaudiEmblemIcon } from './BrandLogos';

const ACCREDITATIONS = [
  { title: 'المركز السعودي', subtitle: 'والربط اللوجستي' },
  { title: 'المتولارية السعودية', subtitle: 'Logistics Regulators' },
  { title: 'سبل SPL', subtitle: 'البريد السعودي' },
  { title: 'وزارة التجارة', subtitle: 'وزارة السعودية' },
  { title: 'وزارة التجارة والاستثمار', subtitle: 'Ministry of Commerce' },
  { title: 'معروف', subtitle: 'Maroof' },
];

export function AccreditationsAndFooter() {
  return (
    <>
      {/* Official Accreditations */}
      <section className="border-t border-[#E2E8F0] bg-[#F1F5F9] py-10">
        <div className="mx-auto max-w-[1200px] px-4 text-center sm:px-6 lg:px-8">
          <h3 className="text-sm font-bold text-[#172536]">
            الاعتمادات والتراخيص الرسمية
          </h3>

          <div className="mt-6 flex justify-center">
            <img
              src="/landing/accreditations-bar.png"
              alt="الاعتمادات والتراخيص الرسمية"
              className="max-h-24 w-auto object-contain"
            />
          </div>
        </div>
      </section>

      {/* Dark Footer */}
      <footer className="relative bg-[#001C32] text-white">
        <div className="mx-auto max-w-[1200px] px-4 pt-14 pb-8 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {/* Column 1: Brand */}
            <div>
              <LandingLogo dark />
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                المنصة المتكاملة للشحن والربط اللوجستي في المملكة العربية السعودية
              </p>
              <div className="mt-5 flex items-center gap-3 text-slate-400">
                <a href="#linkedin" aria-label="LinkedIn" className="hover:text-white">
                  in
                </a>
                <a href="#x" aria-label="X" className="hover:text-white">
                  𝕏
                </a>
                <a href="#instagram" aria-label="Instagram" className="hover:text-white">
                  IG
                </a>
                <a href="#facebook" aria-label="Facebook" className="hover:text-white">
                  f
                </a>
                <a href="#youtube" aria-label="YouTube" className="hover:text-white">
                  ▶
                </a>
              </div>
            </div>

            {/* Column 2: Contact Us */}
            <div>
              <h4 className="text-base font-bold text-white">تواصل معنا</h4>
              <ul className="mt-4 space-y-3 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  <span dir="ltr">+966 50 000 0000</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  <a href="mailto:support@shahnati.sa" dir="ltr" className="hover:text-white">
                    support@shahnati.sa
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <MessageCircle className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  <span>المحادثة المباشرة</span>
                </li>
              </ul>
            </div>

            {/* Column 3: Technical Integration */}
            <div>
              <h4 className="text-base font-bold text-white">الربط التقني</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link href="/solutions" className="hover:text-white">
                    شركات الشحن
                  </Link>
                </li>
                <li>
                  <Link href="/solutions" className="hover:text-white">
                    منصات التجارة الإلكترونية
                  </Link>
                </li>
                <li>
                  <Link href="/solutions" className="hover:text-white">
                    المطورون وواجهات API البرمجية
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-white">
                    كن شريكاً معنا
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Pages */}
            <div>
              <h4 className="text-base font-bold text-white">صفحات</h4>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link href="/" className="hover:text-white">
                    الرئيسية
                  </Link>
                </li>
                <li>
                  <Link href="/calculator" className="hover:text-white">
                    حاسبة الأسعار
                  </Link>
                </li>
                <li>
                  <Link href="/solutions" className="hover:text-white">
                    باقات الأسعار
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-white">
                    سياسة الخصوصية
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-white">
                    شروط وأحكام
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#1E3A5F] pt-6 sm:flex-row">
            <p className="text-xs text-slate-400">
              جميع الحقوق محفوظة © 2026 منصة رسالة
            </p>
            <a
              href="https://wa.me/966500000000"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#1E3A5F] bg-[#112A46] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#193B61]"
            >
              <MessageCircle className="h-4 w-4 text-[#20C879]" aria-hidden="true" />
              <span>أيقونة واتساب للدعم</span>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
