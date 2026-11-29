'use client';

import React from 'react';
import Link from 'next/link';
import { PackageCheck } from 'lucide-react';
import { useLocale } from './LocaleProvider';
import { cn } from '@/lib/utils/cn';

export interface BrandLogoProps {
  compact?: boolean;
  href?: string;
  className?: string;
}

export function BrandLogo({ compact = false, href = '/', className }: BrandLogoProps) {
  const { dict } = useLocale();

  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center gap-2.5 rounded-[var(--shn-radius-md)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]',
        className,
      )}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--shn-radius-md)] bg-[var(--shn-primary)] text-white">
        <PackageCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact ? (
        <span className="min-w-0">
          <span className="flex items-baseline gap-1.5">
            <span className="text-base font-bold tracking-tight text-[var(--shn-ink-primary)]">
              {dict.brandName}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--shn-primary)]">
              {dict.brandEn}
            </span>
          </span>
          <span className="block truncate text-[11px] text-[var(--shn-ink-muted)]">
            {dict.brandTagline}
          </span>
        </span>
      ) : null}
    </Link>
  );
}
