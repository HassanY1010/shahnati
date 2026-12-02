'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AuthFormField } from '@/components/auth/AuthFormField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthPrimaryButton } from '@/components/auth/AuthPrimaryButton';
import { useLocale } from '@/components/layout/LocaleProvider';

const forgotSchema = z.object({
  email: z.string().trim().email(),
});

type ForgotFormValues = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const { locale, dict } = useLocale();
  const isAr = locale === 'ar';
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    mode: 'onTouched',
  });

  const onSubmit = async (values: ForgotFormValues) => {
    if (isSubmitting || submitted) return;
    setServerError(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        setServerError(data.message ?? dict.auth.genericError);
        return;
      }

      setSubmitted(true);
    } catch {
      setServerError(
        isAr
          ? 'تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى.'
          : 'Unable to reach the server. Please try again.',
      );
    }
  };

  return (
    <AuthLayout variant="login">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-[26px]">
          {isAr ? 'استعادة كلمة المرور' : 'Reset your password'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#667085]">
          {isAr
            ? 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.'
            : 'Enter your email address and we will send you a link to reset your password.'}
        </p>
      </div>

      {submitted ? (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-[#16A36A]/25 bg-[#16A36A]/10 p-4 text-xs leading-relaxed font-medium text-[#16A36A]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isAr
                ? 'إذا كان هذا البريد الإلكتروني مسجلاً لدينا، فسيتم إرسال رابط إعادة تعيين كلمة المرور إليه خلال دقائق.'
                : 'If an account with that email exists, a password reset link will arrive shortly.'}
            </span>
          </div>

          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E7EF] bg-white px-5 text-sm font-semibold text-[#172033] transition-colors hover:bg-[#F7F8FC]"
          >
            <ArrowRight className={`h-4 w-4 ${isAr ? '' : 'rotate-180'}`} aria-hidden="true" />
            <span>{isAr ? 'العودة لتسجيل الدخول' : 'Back to sign in'}</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {serverError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#DC4545]/25 bg-[#DC4545]/8 px-3.5 py-3 text-xs font-medium text-[#DC4545]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          ) : null}

          <AuthFormField
            id="forgot-email"
            type="email"
            label={dict.auth.emailLabel}
            placeholder="merchant@store.sa"
            autoComplete="email"
            dir="ltr"
            className={isAr ? 'text-right' : 'text-left'}
            error={
              errors.email
                ? isAr
                  ? 'يرجى إدخال بريد إلكتروني صحيح'
                  : 'Please enter a valid email address'
                : undefined
            }
            required
            disabled={isSubmitting}
            {...register('email')}
          />

          <div className="pt-1">
            <AuthPrimaryButton
              type="submit"
              loading={isSubmitting}
              loadingText={isAr ? 'جاري الإرسال...' : 'Sending...'}
            >
              {isAr ? 'إرسال رابط الاستعادة' : 'Send reset link'}
            </AuthPrimaryButton>
          </div>
        </form>
      )}

      <div className="mt-6 border-t border-[#E5E7EF] pt-5 text-center">
        <Link
          href="/login"
          className="text-sm font-semibold text-[#635BFF] transition-colors hover:text-[#5249F5] hover:underline"
        >
          {isAr ? 'العودة إلى تسجيل الدخول' : 'Back to sign in'}
        </Link>
      </div>
    </AuthLayout>
  );
}
