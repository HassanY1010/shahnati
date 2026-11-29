'use client';

import React from 'react';
import Link from 'next/link';
import { FileQuestion } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Button } from '@/components/ui';

export default function NotFoundPage() {
  const { dict } = useLocale();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--shn-bg-canvas)]">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-[var(--shn-radius-xl)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] p-8 text-center shadow-[var(--shn-shadow-sm)]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--shn-bg-subtle)] text-[var(--shn-primary)]">
            <FileQuestion className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="tabular-nums text-xs font-bold uppercase tracking-widest text-[var(--shn-primary)]">
            {dict.notFound.code}
          </p>
          <h1 className="mt-2 text-xl font-bold text-[var(--shn-ink-primary)]">
            {dict.notFound.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--shn-ink-secondary)]">
            {dict.notFound.description}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard">
              <Button variant="primary">{dict.notFound.action}</Button>
            </Link>
            <Link href="/">
              <Button variant="outline">{dict.common.backToHome}</Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
