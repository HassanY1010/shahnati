'use client';

import React from 'react';

interface AuthFormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optionalText?: string;
}

export const AuthFormField = React.forwardRef<HTMLInputElement, AuthFormFieldProps>(
  function AuthFormField(
    { id, label, error, hint, optionalText, required, className = '', ...props },
    ref
  ) {
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = error ? errorId : hint ? hintId : undefined;

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={id} className="block text-[13px] font-semibold text-[#172033]">
            {label}
            {required ? (
              <span className="ms-1 text-[#DC4545]" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
          {optionalText ? (
            <span className="text-[11px] font-medium text-[#667085]">{optionalText}</span>
          ) : null}
        </div>

        <input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          required={required}
          className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-[#172033] placeholder:text-[#98A2B3] transition-all duration-150 focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F7F8FC] disabled:text-[#667085] ${
            error
              ? 'border-[#DC4545] focus:border-[#DC4545] focus:ring-4 focus:ring-[#DC4545]/12'
              : 'border-[#E5E7EF] hover:border-[#CBD5E1] focus:border-[#635BFF] focus:ring-4 focus:ring-[#635BFF]/12'
          } ${className}`}
          {...props}
        />

        {error ? (
          <p id={errorId} role="alert" className="text-xs font-medium text-[#DC4545]">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-xs text-[#667085]">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);
