'use client';

import React from 'react';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useLocale } from '@/components/layout/LocaleProvider';

export default function TermsPage() {
  const { locale } = useLocale();
  const isAr = locale === 'ar';

  return (
    <AuthLayout variant="register">
      <h1 className="text-2xl font-bold text-[#172033]">
        {isAr ? 'شروط الاستخدام' : 'Terms of Service'}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#667085]">
        {isAr
          ? 'باستخدامك لمنصة شحنتي (SHAHNATI) لإدارة الشحن والربط اللوجستي، فإنك توافق على الالتزام بالأنظمة المعمول بها في المملكة العربية السعودية، واستخدام بيانات المتجر والشحنات لأغراض مشروعة فقط.'
          : 'By using the SHAHNATI shipping aggregation platform, you agree to comply with applicable regulations and use merchant and shipment data solely for legitimate commerce operations.'}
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
