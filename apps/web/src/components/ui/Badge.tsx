import React from 'react';
import { cn } from '@/lib/utils/cn';

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

const badgeClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-[var(--shn-bg-subtle)] text-[var(--shn-ink-secondary)] border-[var(--shn-border)]',
  primary: 'bg-[var(--shn-primary-soft)] text-[var(--shn-primary)] border-[var(--shn-primary-border)]',
  success: 'bg-[var(--shn-success-bg)] text-[var(--shn-success)] border-[var(--shn-success-border)]',
  warning: 'bg-[var(--shn-warning-bg)] text-[var(--shn-warning)] border-[var(--shn-warning-border)]',
  danger: 'bg-[var(--shn-danger-bg)] text-[var(--shn-danger)] border-[var(--shn-danger-border)]',
  info: 'bg-[var(--shn-info-bg)] text-[var(--shn-info)] border-[var(--shn-info-border)]',
};

const dotClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-[var(--shn-ink-muted)]',
  primary: 'bg-[var(--shn-primary)]',
  success: 'bg-[var(--shn-success)]',
  warning: 'bg-[var(--shn-warning)]',
  danger: 'bg-[var(--shn-danger)]',
  info: 'bg-[var(--shn-info)]',
};

export function Badge({
  className,
  variant = 'neutral',
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[var(--shn-radius-sm)] border px-2 py-0.5 text-xs font-semibold',
        badgeClasses[variant],
        className,
      )}
      {...props}
    >
      {dot ? (
        <span className={cn('h-1.5 w-1.5 rounded-full', dotClasses[variant])} aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}
