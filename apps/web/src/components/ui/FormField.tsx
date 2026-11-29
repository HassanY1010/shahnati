import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function FormField({
  label,
  htmlFor,
  helperText,
  error,
  required = false,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-[var(--shn-ink-primary)]"
      >
        {label}
        {required ? (
          <span className="ms-1 text-[var(--shn-danger)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-[var(--shn-danger)]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[var(--shn-ink-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
}
