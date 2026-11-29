'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <label
        htmlFor={inputId}
        className={cn(
          'inline-flex cursor-pointer items-center gap-2.5 text-sm text-[var(--shn-ink-primary)] select-none',
          props.disabled && 'cursor-not-allowed opacity-60',
          className,
        )}
      >
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className="h-4 w-4 rounded-[var(--shn-radius-sm)] border border-[var(--shn-border-strong)] accent-[var(--shn-primary)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
          {...props}
        />
        <span>{label}</span>
      </label>
    );
  },
);

Checkbox.displayName = 'Checkbox';

export interface RadioOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name: string;
  options: RadioOption[];
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export function RadioGroup({ name, options, value, onChange, className }: RadioGroupProps) {
  return (
    <div role="radiogroup" className={cn('flex flex-wrap gap-4', className)}>
      {options.map((opt) => (
        <label
          key={opt.value}
          className={cn(
            'inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--shn-ink-primary)] select-none',
            opt.disabled && 'cursor-not-allowed opacity-60',
          )}
        >
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={value === opt.value}
            disabled={opt.disabled}
            onChange={(e) => onChange?.(e.target.value)}
            className="h-4 w-4 accent-[var(--shn-primary)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
          />
          <span>{opt.label}</span>
        </label>
      ))}
    </div>
  );
}
