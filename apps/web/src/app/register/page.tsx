'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AuthSessionResponse } from '@shahnati/shared';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { AuthFormField } from '@/components/auth/AuthFormField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthPasswordField } from '@/components/auth/AuthPasswordField';
import { AuthPhoneField } from '@/components/auth/AuthPhoneField';
import { AuthPrimaryButton } from '@/components/auth/AuthPrimaryButton';
import { useLocale } from '@/components/layout/LocaleProvider';
import { useAuthStore } from '@/stores/auth.store';

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  merchantName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z
    .string()
    .max(20)
    .optional()
    .refine((val) => !val || /^\+\d{7,18}$/.test(val), {
      message: 'INVALID_PHONE',
    }),
  password: z.string().min(8).max(128),
  acceptTerms: z.literal(true),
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
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: {
      phone: '',
    },
  });

  const passwordValue = watch('password') ?? '';

  const onSubmit = async (values: RegisterFormValues) => {
    if (isSubmitting || isSuccess) return;
    setServerError(null);
    try {
      const payload = {
        fullName: values.fullName,
        merchantName: values.merchantName,
        email: values.email,
        phone: values.phone ? values.phone : undefined,
        password: values.password,
      };

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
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
      setServerError(
        isAr
          ? 'تعذر الاتصال بالخادم، يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.'
          : 'Unable to reach the server. Please check your connection and try again.',
      );
    }
  };

  return (
    <AuthLayout variant="register">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-[26px]">
          {isAr ? 'ابدأ رحلتك مع رسالة' : 'Start your journey with RESALA'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#667085]">
          {isAr
            ? 'أنشئ حساب متجرك واستفد من حلول الشحن الذكية.'
            : 'Create your merchant account and unlock smart shipping solutions.'}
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

        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <AuthPhoneField
              id="reg-phone"
              label={dict.auth.phoneLabel}
              optionalText={isAr ? 'اختياري' : 'Optional'}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              disabled={isSubmitting || isSuccess}
              error={
                errors.phone
                  ? isAr
                    ? 'يرجى إدخال رقم جوال صحيح'
                    : 'Please enter a valid phone number'
                  : undefined
              }
            />
          )}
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

        {/* Terms & Privacy Consent */}
        <div className="space-y-1 pt-0.5">
          <label
            htmlFor="reg-terms"
            className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#667085] select-none"
          >
            <input
              id="reg-terms"
              type="checkbox"
              disabled={isSubmitting || isSuccess}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] text-[#635BFF] accent-[#635BFF] focus:ring-2 focus:ring-[#635BFF]/25"
              {...register('acceptTerms')}
            />
            <span>
              {isAr ? 'أوافق على ' : 'I agree to the '}
              <Link
                href="/terms"
                target="_blank"
                className="font-semibold text-[#635BFF] hover:underline"
              >
                {isAr ? 'شروط الاستخدام' : 'Terms of Service'}
              </Link>
              {isAr ? ' و' : ' and '}
              <Link
                href="/privacy"
                target="_blank"
                className="font-semibold text-[#635BFF] hover:underline"
              >
                {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
              </Link>
              .
            </span>
          </label>
          {errors.acceptTerms ? (
            <p role="alert" className="text-xs font-medium text-[#DC4545]">
              {isAr
                ? 'يجب الموافقة على شروط الاستخدام وسياسة الخصوصية للمتابعة'
                : 'You must accept the Terms of Service and Privacy Policy to continue'}
            </p>
          ) : null}
        </div>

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
