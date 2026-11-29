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

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { dict } = useLocale();
  const setSession = useAuthStore((s) => s.setSession);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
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
            <CardTitle>{dict.auth.loginTitle}</CardTitle>
            <CardDescription>{dict.auth.loginSubtitle}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError ? <Alert variant="danger">{serverError}</Alert> : null}

              <FormField
                label={dict.auth.emailLabel}
                htmlFor="login-email"
                error={errors.email?.message}
                required
              >
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  hasError={Boolean(errors.email)}
                  {...register('email')}
                />
              </FormField>

              <FormField
                label={dict.auth.passwordLabel}
                htmlFor="login-password"
                error={errors.password?.message}
                required
              >
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  hasError={Boolean(errors.password)}
                  {...register('password')}
                />
              </FormField>

              <Button type="submit" variant="primary" className="w-full" loading={isSubmitting}>
                {dict.auth.loginAction}
              </Button>
            </form>

            <div className="mt-5 border-t border-[var(--shn-border)] pt-4 text-center">
              <Link
                href="/register"
                className="text-xs font-semibold text-[var(--shn-primary)] hover:underline"
              >
                {dict.auth.noAccount}
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
