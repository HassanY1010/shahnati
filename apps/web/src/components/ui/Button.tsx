'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--shn-primary)] text-[var(--shn-ink-inverse)] hover:bg-[var(--shn-primary-hover)] active:bg-[var(--shn-primary-active)] border border-transparent',
  secondary:
    'bg-[var(--shn-secondary)] text-[var(--shn-ink-inverse)] hover:bg-[var(--shn-secondary-hover)] border border-transparent',
  outline:
    'bg-[var(--shn-bg-surface)] text-[var(--shn-ink-primary)] border border-[var(--shn-border-strong)] hover:bg-[var(--shn-bg-subtle)]',
  ghost:
    'bg-transparent text-[var(--shn-ink-secondary)] border border-transparent hover:bg-[var(--shn-bg-subtle)] hover:text-[var(--shn-ink-primary)]',
  danger:
    'bg-[var(--shn-danger)] text-[var(--shn-ink-inverse)] hover:opacity-90 border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center rounded-[var(--shn-radius-md)] font-semibold transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)] disabled:pointer-events-none disabled:opacity-50',
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
