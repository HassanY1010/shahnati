'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import { cn } from '@/lib/utils/cn';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  const { dir } = useLocale();
  const SeparatorIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center flex-wrap gap-1.5', className)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={`${item.label}-${idx}`}>
            {idx > 0 ? (
              <SeparatorIcon className="h-3.5 w-3.5 text-[var(--shn-ink-muted)]" aria-hidden="true" />
            ) : null}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="text-xs font-medium text-[var(--shn-ink-muted)] transition-colors hover:text-[var(--shn-ink-primary)]"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? 'page' : undefined}
                className={cn(
                  'text-xs font-semibold',
                  isLast ? 'text-[var(--shn-ink-primary)]' : 'text-[var(--shn-ink-muted)]',
                )}
              >
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('mb-6 space-y-2', className)}>
      {breadcrumbs && breadcrumbs.length > 0 ? <Breadcrumb items={breadcrumbs} /> : null}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--shn-ink-primary)] sm:text-2xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-1 text-sm text-[var(--shn-ink-secondary)]">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}
