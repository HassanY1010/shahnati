'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthPasswordField } from '@/components/auth/AuthPasswordField';
import { AuthPrimaryButton } from '@/components/auth/AuthPrimaryButton';
import { useLocale } from '@/components/layout/LocaleProvider';

const resetSchema = z
  .object({
    newPassword: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'MISMATCH',
  });

type ResetFormValues = z.infer<typeof resetSchema>;

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const { locale, dict } = useLocale();
  const isAr = locale === 'ar';
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    mode: 'onTouched',
  });

  const passwordValue = watch('newPassword') ?? '';

  const onSubmit = async (values: ResetFormValues) => {
    if (isSubmitting || isSuccess || !token) return;
    setServerError(null);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          newPassword: values.newPassword,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setServerError(
          data.message ??
            (isAr ? 'الرابط غير صالح أو منتهي الصلاحية.' : 'Reset link is invalid or has expired.'),
        );
        return;
      }

      setIsSuccess(true);
    } catch {
      setServerError(dict.auth.genericError);
    }
  };

  if (!token) {
    return (
      <div className="space-y-5">
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#DC4545]/25 bg-[#DC4545]/8 p-4 text-xs font-medium text-[#DC4545]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {isAr
              ? 'رابط إعادة تعيين كلمة المرور مفقود أو غير صالح.'
              : 'Password reset token is missing or invalid.'}
          </span>
        </div>
        <Link
          href="/forgot-password"
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#635BFF] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#5249F5]"
        >
          {isAr ? 'طلب رابط جديد' : 'Request a new link'}
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-[26px]">
          {isAr ? 'تعيين كلمة مرور جديدة' : 'Set a new password'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#667085]">
          {isAr
            ? 'اختر كلمة مرور قوية لحماية حساب متجرك.'
            : 'Choose a strong password to protect your merchant account.'}
        </p>
      </div>

      {isSuccess ? (
        <div className="space-y-5">
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-[#16A36A]/25 bg-[#16A36A]/10 p-4 text-xs font-medium text-[#16A36A]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isAr
                ? 'تم تغيير كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول.'
                : 'Your password has been reset successfully. You can now sign in.'}
            </span>
          </div>
          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#635BFF] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#5249F5]"
          >
            {isAr ? 'الانتقال لتسجيل الدخول' : 'Go to sign in'}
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

          <AuthPasswordField
            id="reset-new-password"
            label={isAr ? 'كلمة المرور الجديدة' : 'New password'}
            placeholder="••••••••"
            autoComplete="new-password"
            hint={isAr ? '8 أحرف على الأقل' : 'At least 8 characters'}
            showStrength
            valueForStrength={passwordValue}
            error={
              errors.newPassword
                ? isAr
                  ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'
                  : 'Password must be at least 8 characters'
                : undefined
            }
            required
            disabled={isSubmitting}
            {...register('newPassword')}
          />

          <AuthPasswordField
            id="reset-confirm-password"
            label={isAr ? 'تأكيد كلمة المرور' : 'Confirm password'}
            placeholder="••••••••"
            autoComplete="new-password"
            error={
              errors.confirmPassword
                ? isAr
                  ? 'كلمتا المرور غير متطابقتين'
                  : 'Passwords do not match'
                : undefined
            }
            required
            disabled={isSubmitting}
            {...register('confirmPassword')}
          />

          <div className="pt-1">
            <AuthPrimaryButton
              type="submit"
              loading={isSubmitting}
              loadingText={isAr ? 'جاري الحفظ...' : 'Saving...'}
            >
              {isAr ? 'حفظ كلمة المرور الجديدة' : 'Save new password'}
            </AuthPrimaryButton>
          </div>
        </form>
      )}
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout variant="login">
      <Suspense fallback={<div className="py-8 text-center text-sm text-[#667085]">...</div>}>
        <ResetPasswordContent />
      </Suspense>
    </AuthLayout>
  );
}
