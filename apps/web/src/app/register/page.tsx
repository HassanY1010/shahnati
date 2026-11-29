'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import type { AuthSessionResponse } from '@shahnati/shared';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useLocale } from '@/components/layout/LocaleProvider';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Alert, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, FormField, Input } from '@/components/ui';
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
  const { dict } = useLocale();
  const setSession = useAuthStore((s) => s.setSession);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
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
    <div className="flex min-h-screen flex-col bg-[var(--shn-bg-canvas)]">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{dict.auth.registerTitle}</CardTitle>
            <CardDescription>{dict.auth.registerSubtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError ? <Alert variant="danger">{serverError}</Alert> : null}

              <FormField
                label={dict.auth.fullNameLabel}
                htmlFor="reg-fullname"
                error={errors.fullName?.message}
                required
              >
                <Input
                  id="reg-fullname"
                  hasError={Boolean(errors.fullName)}
                  {...register('fullName')}
                />
              </FormField>

              <FormField
                label={dict.auth.merchantNameLabel}
                htmlFor="reg-merchant"
                error={errors.merchantName?.message}
                required
              >
                <Input
                  id="reg-merchant"
                  hasError={Boolean(errors.merchantName)}
                  {...register('merchantName')}
                />
              </FormField>

              <FormField
                label={dict.auth.emailLabel}
                htmlFor="reg-email"
                error={errors.email?.message}
                required
              >
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  hasError={Boolean(errors.email)}
                  {...register('email')}
                />
              </FormField>

              <FormField
                label={dict.auth.phoneLabel}
                htmlFor="reg-phone"
                error={errors.phone?.message}
              >
                <Input id="reg-phone" type="tel" {...register('phone')} />
              </FormField>

              <FormField
                label={dict.auth.passwordLabel}
                htmlFor="reg-password"
                error={errors.password?.message}
                required
              >
                <Input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  hasError={Boolean(errors.password)}
                  {...register('password')}
                />
              </FormField>

              <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
                {dict.auth.registerAction}
              </Button>
            </form>

            <div className="mt-5 border-t border-[var(--shn-border)] pt-4 text-center">
              <Link
                href="/login"
                className="text-xs font-semibold text-[var(--shn-primary)] hover:underline"
              >
                {dict.auth.hasAccount}
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
