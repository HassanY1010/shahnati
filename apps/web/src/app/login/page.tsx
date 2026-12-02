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

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { locale, dict } = useLocale();
  const isAr = locale === 'ar';
  const setSession = useAuthStore((s) => s.setSession);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    if (isSubmitting || isSuccess) return;
    setServerError(null);
    try {
      const res = await fetch('/api/auth/login', {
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
    <AuthLayout variant="login">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-[26px]">
          {dict.auth.loginTitle}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#667085]">
          {dict.auth.loginSubtitle}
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
              {isAr ? 'تم تسجيل الدخول بنجاح، جاري التوجيه للوحة التحكم...' : 'Signed in successfully, redirecting...'}
            </span>
          </div>
        ) : null}

        <AuthFormField
          id="login-email"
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

        <AuthPasswordField
          id="login-password"
          label={dict.auth.passwordLabel}
          placeholder="••••••••"
          autoComplete="current-password"
          error={
            errors.password
              ? isAr
                ? 'كلمة المرور مطلوبة'
                : 'Password is required'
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
            loadingText={isAr ? 'جاري تسجيل الدخول...' : 'Signing in...'}
          >
            {dict.auth.loginAction}
          </AuthPrimaryButton>
        </div>
      </form>

      <div className="mt-6 border-t border-[#E5E7EF] pt-5 text-center">
        <p className="text-sm text-[#667085]">
          {isAr ? 'ليس لديك حساب؟' : "Don't have an account?"}{' '}
          <Link
            href="/register"
            className="font-semibold text-[#635BFF] transition-colors hover:text-[#5249F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
          >
            {isAr ? 'إنشاء حساب تاجر جديد' : 'Create a merchant account'}
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
