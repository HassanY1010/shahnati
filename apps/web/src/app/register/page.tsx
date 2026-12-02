'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AuthSessionResponse } from '@shahnati/shared';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AuthFormField } from '@/components/auth/AuthFormField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthPasswordField } from '@/components/auth/AuthPasswordField';
import { AuthPrimaryButton } from '@/components/auth/AuthPrimaryButton';
import { useLocale } from '@/components/layout/LocaleProvider';
import { useAuthStore } from '@/stores/auth.store';

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  merchantName: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(20).optional(),
  password: z.string().min(8).max(128),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { locale, dict } = useLocale();
  const isAr = locale === 'ar';
  const setSession = useAuthStore((s) => s.setSession);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const passwordValue = watch('password') ?? '';

  const onSubmit = async (values: RegisterFormValues) => {
    if (isSubmitting || isSuccess) return;
    setServerError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(values),
      });

      const data = (await res.json()) as Partial<AuthSessionResponse> & { message?: string };
      if (!res.ok || !data.accessToken || !data.user) {
        setServerError(data.message ?? dict.auth.genericError);
        return;
      }

      setIsSuccess(true);
      setSession({
        accessToken: data.accessToken,
        user: data.user,
        csrfToken: data.csrfToken,
      });
      router.replace('/dashboard');
    } catch {
      setServerError(dict.auth.genericError);
    }
  };

  return (
    <AuthLayout variant="register">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-[26px]">
          {dict.auth.registerTitle}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#667085]">
          {dict.auth.registerSubtitle}
        </p>
      </div>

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

        {isSuccess ? (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-[#16A36A]/25 bg-[#16A36A]/10 px-3.5 py-3 text-xs font-medium text-[#16A36A]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isAr ? 'تم إنشاء الحساب بنجاح، جاري التوجيه...' : 'Account created successfully, redirecting...'}
            </span>
          </div>
        ) : null}

        <AuthFormField
          id="reg-fullname"
          label={dict.auth.fullNameLabel}
          placeholder={isAr ? 'أحمد محمد' : 'Ahmed Mohammed'}
          autoComplete="name"
          error={
            errors.fullName
              ? isAr
                ? 'الاسم الكامل يجب أن لا يقل عن حرفين'
                : 'Full name must be at least 2 characters'
              : undefined
          }
          required
          disabled={isSubmitting || isSuccess}
          {...register('fullName')}
        />

        <AuthFormField
          id="reg-merchant"
          label={dict.auth.merchantNameLabel}
          placeholder={isAr ? 'متجر رونق' : 'Rawnaq Store'}
          autoComplete="organization"
          error={
            errors.merchantName
              ? isAr
                ? 'اسم المتجر يجب أن لا يقل عن حرفين'
                : 'Store name must be at least 2 characters'
              : undefined
          }
          required
          disabled={isSubmitting || isSuccess}
          {...register('merchantName')}
        />

        <AuthFormField
          id="reg-email"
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
          disabled={isSubmitting || isSuccess}
          {...register('email')}
        />

        <AuthFormField
          id="reg-phone"
          type="tel"
          label={dict.auth.phoneLabel}
          optionalText={isAr ? 'اختياري' : 'Optional'}
          placeholder="+966 5X XXX XXXX"
          autoComplete="tel"
          dir="ltr"
          className={isAr ? 'text-right' : 'text-left'}
          error={
            errors.phone
              ? isAr
                ? 'رقم الجوال طويل جداً'
                : 'Phone number is too long'
              : undefined
          }
          disabled={isSubmitting || isSuccess}
          {...register('phone')}
        />

        <AuthPasswordField
          id="reg-password"
          label={dict.auth.passwordLabel}
          placeholder="••••••••"
          autoComplete="new-password"
          hint={isAr ? '8 أحرف على الأقل' : 'At least 8 characters'}
          showStrength
          valueForStrength={passwordValue}
          error={
            errors.password
              ? isAr
                ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'
                : 'Password must be at least 8 characters'
              : undefined
          }
          required
          disabled={isSubmitting || isSuccess}
          {...register('password')}
        />

        <div className="pt-1">
          <AuthPrimaryButton
            type="submit"
            loading={isSubmitting || isSuccess}
            loadingText={isAr ? 'جاري إنشاء الحساب...' : 'Creating account...'}
          >
            {dict.auth.registerAction}
          </AuthPrimaryButton>
        </div>
      </form>

      <div className="mt-6 border-t border-[#E5E7EF] pt-5 text-center">
        <p className="text-sm text-[#667085]">
          {isAr ? 'لديك حساب بالفعل؟' : 'Already have an account?'}{' '}
          <Link
            href="/login"
            className="font-semibold text-[#635BFF] transition-colors hover:text-[#5249F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
          >
            {isAr ? 'تسجيل الدخول' : 'Sign in'}
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
