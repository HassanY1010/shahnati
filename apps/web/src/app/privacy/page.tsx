'use client';

import React from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useLocale } from '@/components/layout/LocaleProvider';

export default function PrivacyPage() {
  const { locale } = useLocale();
  const isAr = locale === 'ar';

  return (
    <AuthLayout variant="register">
      <h1 className="text-2xl font-bold text-[#172033]">
        {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#667085]">
        {isAr
          ? 'تلتزم منصة شحنتي (SHAHNATI) بحماية بيانات التجار والشحنات وعدم مشاركتها مع أي طرف ثالث إلا بالقدر اللازم لتنفيذ خدمات الشحن والتوصيل مع الناقلين المعتمدين.'
          : 'SHAHNATI is committed to protecting merchant and shipment data, sharing information only as required to fulfill shipping services with authorized carriers.'}
      </p>
      <p className="mt-3 text-xs text-[#667085]">
        {isAr
          ? 'ملاحظة: هذه النسخة الأساسية مخصصة للمراجعة القانونية قبل الاعتماد النهائي.'
          : 'Note: This baseline document is pending final legal review.'}
      </p>
      <div className="mt-6 border-t border-[#E5E7EF] pt-4">
        <Link href="/register" className="text-sm font-semibold text-[#635BFF] hover:underline">
          {isAr ? 'العودة إلى إنشاء الحساب' : 'Back to registration'}
        </Link>
      </div>
    </AuthLayout>
  );
}
