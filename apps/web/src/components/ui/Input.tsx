'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError = false, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          'flex h-11 w-full rounded-[var(--shn-radius-md)] border bg-[var(--shn-bg-surface)] px-3.5 py-2 text-sm text-[var(--shn-ink-primary)] placeholder:text-[var(--shn-ink-muted)] transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)] disabled:cursor-not-allowed disabled:bg-[var(--shn-bg-subtle)] disabled:opacity-60',
          hasError
            ? 'border-[var(--shn-danger)]'
            : 'border-[var(--shn-border-strong)] hover:border-[var(--shn-ink-muted)]',
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError = false, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'flex min-h-[88px] w-full rounded-[var(--shn-radius-md)] border bg-[var(--shn-bg-surface)] px-3 py-2 text-sm text-[var(--shn-ink-primary)] placeholder:text-[var(--shn-ink-muted)] transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)] disabled:cursor-not-allowed disabled:bg-[var(--shn-bg-subtle)] disabled:opacity-60',
          hasError
            ? 'border-[var(--shn-danger)]'
            : 'border-[var(--shn-border-strong)] hover:border-[var(--shn-ink-muted)]',
          className,
        )}
        {...props}
      />
    );
  },
);

Textarea.displayName = 'Textarea';
