'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from '@/components/layout/LocaleProvider';
import { refreshAccessSession } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth.store';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { dict } = useLocale();
  const accessToken = useAuthStore((s) => s.accessToken);
  const initialized = useAuthStore((s) => s.initialized);
  const [checking, setChecking] = useState(!accessToken);

  useEffect(() => {
    let active = true;

    async function verify() {
      if (useAuthStore.getState().accessToken) {
        if (active) setChecking(false);
        return;
      }

      const nextToken = await refreshAccessSession();
      if (!active) return;

      if (!nextToken) {
        router.replace('/login');
      } else {
        setChecking(false);
      }
    }

    void verify();
    return () => {
      active = false;
    };
  }, [initialized, router]);

  if (checking || !accessToken) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--shn-bg-canvas)] text-sm text-[var(--shn-ink-muted)]">
        {dict.auth.sessionChecking}
      </div>
    );
  }

  return <>{children}</>;
}
