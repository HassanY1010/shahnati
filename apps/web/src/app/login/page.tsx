'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AuthSessionResponse } from '@shahnati/shared';
import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { AuthFormField } from '@/components/auth/AuthFormField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthPasswordField } from '@/components/auth/AuthPasswordField';
import { AuthPrimaryButton } from '@/components/auth/AuthPrimaryButton';
import { useLocale } from '@/components/layout/LocaleProvider';
import { getPostLoginRedirectPath } from '@/lib/auth/permissions';
import { useAuthStore } from '@/stores/auth.store';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.boolean().optional(),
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
    mode: 'onTouched',
    defaultValues: {
      rememberMe: true,
    },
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
      router.replace(getPostLoginRedirectPath(data.user));
    } catch {
      setServerError(
        isAr
          ? 'تعذر الاتصال بالخادم، يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.'
          : 'Unable to reach the server. Please check your connection and try again.',
      );
    }
  };

  return (
    <AuthLayout variant="login">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-[26px]">
          {isAr ? 'مرحباً بعودتك 👋' : 'Welcome back 👋'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#667085]">
          {isAr
            ? 'سجّل دخولك لمتابعة متجرك وشحناتك من مكان واحد.'
            : 'Sign in to manage your store and shipments in one place.'}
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
          autoFocus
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

        {/* Remember Me + Forgot Password */}
        <div className="flex items-center justify-between gap-3 pt-0.5">
          <label
            htmlFor="login-remember"
            className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#172033] select-none"
          >
            <input
              id="login-remember"
              type="checkbox"
              disabled={isSubmitting || isSuccess}
              className="h-4 w-4 rounded border-[#CBD5E1] text-[#635BFF] accent-[#635BFF] focus:ring-2 focus:ring-[#635BFF]/25"
              {...register('rememberMe')}
            />
            <span>{isAr ? 'تذكرني' : 'Remember me'}</span>
          </label>

          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[#635BFF] transition-colors hover:text-[#5249F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]"
          >
            {isAr ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
          </Link>
        </div>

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

      {/* Security & Trust Indicator + Support */}
      <div className="mt-5 flex flex-col items-center gap-2 text-center">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#667085]">
          <ShieldCheck className="h-4 w-4 text-[#16A36A]" aria-hidden="true" />
          <span>{isAr ? 'حسابك وبيانات متجرك محمية' : 'Your account and store data are protected'}</span>
        </div>
        <a
          href="mailto:support@shahnati.sa"
          className="text-xs font-medium text-[#667085] transition-colors hover:text-[#635BFF] hover:underline"
        >
          {isAr ? 'تحتاج مساعدة في تسجيل الدخول؟' : 'Need help signing in?'}
        </a>
      </div>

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
