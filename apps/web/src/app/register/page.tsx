'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { AuthSessionResponse } from '@shahnati/shared';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { z } from 'zod';
import { AuthFormField } from '@/components/auth/AuthFormField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { AuthPasswordField } from '@/components/auth/AuthPasswordField';
import { AuthPhoneField } from '@/components/auth/AuthPhoneField';
import { AuthPrimaryButton } from '@/components/auth/AuthPrimaryButton';
import { AuthTurnstileField } from '@/components/auth/AuthTurnstileField';
import { useLocale } from '@/components/layout/LocaleProvider';
import { useAuthStore } from '@/stores/auth.store';

const BUSINESS_TYPES = [
  'ONLINE_STORE',
  'SHIPPING_COMPANY',
  'LOGISTICS_PROVIDER',
  'TRADER_DISTRIBUTOR',
  'OTHER',
] as const;

const SHIPMENT_VOLUMES = [
  'UNDER_50',
  'FROM_50_TO_200',
  'FROM_201_TO_500',
  'FROM_501_TO_1000',
  'OVER_1000',
] as const;

const step1Schema = z.object({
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
});

const registerSchema = z
  .object({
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
    businessType: z.enum(BUSINESS_TYPES),
    businessTypeOther: z.string().trim().max(120).optional(),
    monthlyShipmentVolume: z.enum(SHIPMENT_VOLUMES),
    hasOnlineStore: z.boolean(),
    storeWebsiteUrl: z
      .string()
      .trim()
      .max(255)
      .optional()
      .refine((val) => !val || /^https?:\/\/.+\..+/.test(val), {
        message: 'INVALID_URL',
      }),
    password: z.string().min(8).max(128),
    confirmPassword: z.string().min(8).max(128),
    turnstileToken: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
      ? z.string().min(10)
      : z.string().optional(),
    acceptTerms: z.literal(true),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'PASSWORD_MISMATCH',
  })
  .refine(
    (data) => data.businessType !== 'OTHER' || Boolean(data.businessTypeOther && data.businessTypeOther.trim().length >= 2),
    {
      path: ['businessTypeOther'],
      message: 'OTHER_REQUIRED',
    },
  );

type RegisterFormValues = z.infer<typeof registerSchema>;

const registerResolver: Resolver<RegisterFormValues> = async (values) => {
  const parsed = registerSchema.safeParse(values);
  if (parsed.success) {
    return { values: parsed.data, errors: {} };
  }
  const fieldErrors: Record<string, { type: string; message: string }> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !fieldErrors[key]) {
      fieldErrors[key] = { type: issue.code, message: issue.message };
    }
  }
  return { values: {}, errors: fieldErrors };
};

export default function RegisterPage() {
  const router = useRouter();
  const { locale, dir, dict } = useLocale();
  const isAr = locale === 'ar';
  const NextArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const PrevArrow = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const setSession = useAuthStore((s) => s.setSession);
  const [step, setStep] = useState<1 | 2>(1);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    trigger,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: registerResolver,
    mode: 'onTouched',
    defaultValues: {
      phone: '',
      hasOnlineStore: false,
      storeWebsiteUrl: '',
      turnstileToken: '',
    },
  });

  const passwordValue = watch('password') ?? '';
  const confirmPasswordValue = watch('confirmPassword') ?? '';
  const passwordsMatch =
    passwordValue.length >= 8 && confirmPasswordValue.length >= 8 && passwordValue === confirmPasswordValue;
  const selectedBusinessType = watch('businessType');
  const hasOnlineStore = watch('hasOnlineStore');

  const handleTurnstileToken = useCallback(
    (token: string) => {
      setValue('turnstileToken', token, { shouldValidate: true });
    },
    [setValue],
  );

  const handleNextStep = async () => {
    const step1Values = {
      fullName: getValues('fullName'),
      merchantName: getValues('merchantName'),
      email: getValues('email'),
      phone: getValues('phone'),
    };
    const parsed = step1Schema.safeParse(step1Values);
    if (parsed.success) {
      setStep(2);
      return;
    }
    await trigger(['fullName', 'merchantName', 'email', 'phone']);
  };

  const onSubmit = async (values: RegisterFormValues) => {
    if (isSubmitting || isSuccess) return;
    setServerError(null);
    try {
      const payload = {
        fullName: values.fullName,
        merchantName: values.merchantName,
        email: values.email,
        phone: values.phone ? values.phone : undefined,
        businessType: values.businessType,
        businessTypeOther:
          values.businessType === 'OTHER' && values.businessTypeOther?.trim()
            ? values.businessTypeOther.trim()
            : undefined,
        monthlyShipmentVolume: values.monthlyShipmentVolume,
        hasOnlineStore: values.hasOnlineStore,
        storeWebsiteUrl:
          values.hasOnlineStore && values.storeWebsiteUrl?.trim()
            ? values.storeWebsiteUrl.trim()
            : undefined,
        password: values.password,
        turnstileToken: values.turnstileToken,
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
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-[26px]">
          {isAr ? 'ابدأ رحلتك مع شحنتي' : 'Start your journey with SHAHNATI'}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#667085]">
          {isAr
            ? 'أنشئ حساب متجرك واستفد من حلول الشحن الذكية.'
            : 'Create your merchant account and unlock smart shipping solutions.'}
        </p>

        {/* Stepper Progress Indicator */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className={step === 1 ? 'text-[#635BFF]' : 'text-[#16A36A]'}>
              {isAr ? '1. بيانات الحساب' : '1. Account Details'}
            </span>
            <span className={step === 2 ? 'text-[#635BFF]' : 'text-[#667085]'}>
              {isAr ? '2. تفاصيل المتجر والأمان' : '2. Store & Security'}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EF]">
            <div
              className="h-full rounded-full bg-[#635BFF] transition-all duration-300 ease-out"
              style={{ width: step === 1 ? '50%' : '100%' }}
            />
          </div>
        </div>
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

        {step === 1 ? (
          <div className="space-y-4">
            <AuthFormField
              id="reg-fullname"
              label={dict.auth.fullNameLabel}
              placeholder={isAr ? 'أحمد محمد' : 'Ahmed Mohammed'}
              autoComplete="name"
              autoFocus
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

            <div className="pt-1">
              <AuthPrimaryButton type="button" onClick={handleNextStep}>
                <span>{isAr ? 'التالي' : 'Continue'}</span>
                <NextArrow className="h-4 w-4" aria-hidden="true" />
              </AuthPrimaryButton>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Business Type */}
            <div className="space-y-1.5">
              <label htmlFor="reg-business-type" className="block text-sm font-semibold text-[#172033]">
                {isAr ? 'نوع النشاط التجاري' : 'Business Type'}
                <span className="ms-1 text-[#DC4545]" aria-hidden="true">*</span>
              </label>
              <select
                id="reg-business-type"
                disabled={isSubmitting || isSuccess}
                defaultValue=""
                className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#172033] transition-all duration-150 focus:outline-none ${
                  errors.businessType
                    ? 'border-[#DC4545] focus:border-[#DC4545] focus:ring-4 focus:ring-[#DC4545]/12'
                    : 'border-[#E5E7EF] hover:border-[#CBD5E1] focus:border-[#635BFF] focus:ring-4 focus:ring-[#635BFF]/12'
                }`}
                {...register('businessType')}
              >
                <option value="" disabled>
                  {isAr ? 'اختر نوع النشاط...' : 'Select business type...'}
                </option>
                <option value="ONLINE_STORE">{isAr ? 'متجر إلكتروني' : 'Online Store'}</option>
                <option value="SHIPPING_COMPANY">{isAr ? 'شركة شحن' : 'Shipping Company'}</option>
                <option value="LOGISTICS_PROVIDER">{isAr ? 'شركة خدمات لوجستية' : 'Logistics Provider'}</option>
                <option value="TRADER_DISTRIBUTOR">{isAr ? 'تاجر أو موزع' : 'Trader or Distributor'}</option>
                <option value="OTHER">{isAr ? 'نشاط تجاري آخر' : 'Other Business Activity'}</option>
              </select>
              {errors.businessType ? (
                <p role="alert" className="text-xs font-medium text-[#DC4545]">
                  {isAr ? 'يرجى اختيار نوع النشاط التجاري' : 'Please select your business type'}
                </p>
              ) : null}
            </div>

            {selectedBusinessType === 'OTHER' ? (
              <AuthFormField
                id="reg-business-other"
                label={isAr ? 'حدد نوع النشاط التجاري' : 'Specify business type'}
                placeholder={isAr ? 'مثال: مصنع، تجارة جملة...' : 'e.g. Manufacturer, Wholesale...'}
                required
                disabled={isSubmitting || isSuccess}
                error={
                  errors.businessTypeOther
                    ? isAr
                      ? 'يرجى كتابة وصف نوع النشاط التجاري'
                      : 'Please specify your business type'
                    : undefined
                }
                {...register('businessTypeOther')}
              />
            ) : null}

            {/* Monthly Shipment Volume */}
            <div className="space-y-1.5">
              <label htmlFor="reg-volume" className="block text-sm font-semibold text-[#172033]">
                {isAr ? 'كم عدد الشحنات التي تتوقع إرسالها شهرياً؟' : 'Expected monthly shipment volume'}
                <span className="ms-1 text-[#DC4545]" aria-hidden="true">*</span>
              </label>
              <select
                id="reg-volume"
                disabled={isSubmitting || isSuccess}
                defaultValue=""
                className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#172033] transition-all duration-150 focus:outline-none ${
                  errors.monthlyShipmentVolume
                    ? 'border-[#DC4545] focus:border-[#DC4545] focus:ring-4 focus:ring-[#DC4545]/12'
                    : 'border-[#E5E7EF] hover:border-[#CBD5E1] focus:border-[#635BFF] focus:ring-4 focus:ring-[#635BFF]/12'
                }`}
                {...register('monthlyShipmentVolume')}
              >
                <option value="" disabled>
                  {isAr ? 'اختر متوسط الشحنات الشهرية...' : 'Select monthly volume...'}
                </option>
                <option value="UNDER_50">{isAr ? 'أقل من 50 شحنة' : 'Less than 50 shipments'}</option>
                <option value="FROM_50_TO_200">{isAr ? 'من 50 إلى 200 شحنة' : '50 to 200 shipments'}</option>
                <option value="FROM_201_TO_500">{isAr ? 'من 201 إلى 500 شحنة' : '201 to 500 shipments'}</option>
                <option value="FROM_501_TO_1000">{isAr ? 'من 501 إلى 1000 شحنة' : '501 to 1,000 shipments'}</option>
                <option value="OVER_1000">{isAr ? 'أكثر من 1000 شحنة' : 'More than 1,000 shipments'}</option>
              </select>
              {errors.monthlyShipmentVolume ? (
                <p role="alert" className="text-xs font-medium text-[#DC4545]">
                  {isAr ? 'يرجى اختيار متوسط الشحنات الشهرية' : 'Please select expected monthly volume'}
                </p>
              ) : null}
            </div>

            {/* Has Online Store */}
            <div className="space-y-2 rounded-xl border border-[#E5E7EF] bg-[#F7F8FC]/60 p-3.5">
              <span className="block text-sm font-semibold text-[#172033]">
                {isAr ? 'هل لديك متجر إلكتروني حالياً؟' : 'Do you currently have an online store?'}
              </span>
              <div className="flex items-center gap-6">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#172033]">
                  <input
                    type="radio"
                    checked={hasOnlineStore === true}
                    onChange={() => setValue('hasOnlineStore', true)}
                    disabled={isSubmitting || isSuccess}
                    className="h-4 w-4 accent-[#635BFF]"
                  />
                  <span>{isAr ? 'نعم' : 'Yes'}</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#172033]">
                  <input
                    type="radio"
                    checked={hasOnlineStore === false}
                    onChange={() => setValue('hasOnlineStore', false)}
                    disabled={isSubmitting || isSuccess}
                    className="h-4 w-4 accent-[#635BFF]"
                  />
                  <span>{isAr ? 'لا' : 'No'}</span>
                </label>
              </div>

              {hasOnlineStore ? (
                <div className="pt-2">
                  <AuthFormField
                    id="reg-store-url"
                    type="url"
                    label={isAr ? 'رابط المتجر الإلكتروني' : 'Online Store URL'}
                    optionalText={isAr ? 'اختياري' : 'Optional'}
                    placeholder="https://yourstore.sa"
                    dir="ltr"
                    className={isAr ? 'text-right' : 'text-left'}
                    disabled={isSubmitting || isSuccess}
                    error={
                      errors.storeWebsiteUrl
                        ? isAr
                          ? 'يرجى إدخال رابط صحيح يبدأ بـ https:// أو http://'
                          : 'Please enter a valid URL starting with https:// or http://'
                        : undefined
                    }
                    {...register('storeWebsiteUrl')}
                  />
                </div>
              ) : null}
            </div>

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

            <div className="space-y-1">
              <AuthPasswordField
                id="reg-confirm-password"
                label={isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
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
                disabled={isSubmitting || isSuccess}
                {...register('confirmPassword')}
              />
              {passwordsMatch && !errors.confirmPassword ? (
                <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#16A36A]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? 'كلمتا المرور متطابقتان' : 'Passwords match'}</span>
                </p>
              ) : null}
            </div>

            {/* Cloudflare Turnstile CAPTCHA */}
            <AuthTurnstileField
              onTokenChange={handleTurnstileToken}
              error={
                errors.turnstileToken
                  ? isAr
                    ? 'يرجى إكمال التحقق الأمني للمتابعة'
                    : 'Please complete the security verification to continue'
                  : undefined
              }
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
                  <Link href="/terms" target="_blank" className="font-semibold text-[#635BFF] hover:underline">
                    {isAr ? 'شروط الاستخدام' : 'Terms of Service'}
                  </Link>
                  {isAr ? ' و' : ' and '}
                  <Link href="/privacy" target="_blank" className="font-semibold text-[#635BFF] hover:underline">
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

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={isSubmitting || isSuccess}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EF] bg-white px-4 text-sm font-semibold text-[#172033] transition-colors hover:bg-[#F7F8FC] disabled:opacity-60"
              >
                <PrevArrow className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'رجوع' : 'Back'}</span>
              </button>
              <AuthPrimaryButton
                type="submit"
                loading={isSubmitting || isSuccess}
                loadingText={isAr ? 'جاري إنشاء الحساب...' : 'Creating account...'}
              >
                {dict.auth.registerAction}
              </AuthPrimaryButton>
            </div>
          </div>
        )}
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
