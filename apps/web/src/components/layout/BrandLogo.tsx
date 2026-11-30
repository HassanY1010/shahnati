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
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--shn-radius-md)] bg-[#064A9B] text-white">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <rect x="2" y="5" width="20" height="14" rx="2.5" />
          <path d="m2 7 10 6 10-6" />
          <path d="M16 14h3" />
        </svg>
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
