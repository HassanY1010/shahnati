'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, hasError = false, ...props }, ref) => {
    return (
      <div className="relative w-full">
        <select
          ref={ref}
          className={cn(
            'h-11 w-full appearance-none rounded-[var(--shn-radius-md)] border bg-[var(--shn-bg-surface)] ps-3.5 pe-9 text-sm text-[var(--shn-ink-primary)] transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)] disabled:cursor-not-allowed disabled:bg-[var(--shn-bg-subtle)] disabled:opacity-60',
            hasError
              ? 'border-[var(--shn-danger)]'
              : 'border-[var(--shn-border-strong)] hover:border-[var(--shn-ink-muted)]',
            className,
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 end-3 h-4 w-4 -translate-y-1/2 text-[var(--shn-ink-muted)]"
          aria-hidden="true"
        />
      </div>
    );
  },
);

Select.displayName = 'Select';
