'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

interface AuthPrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingText?: string;
}

export function AuthPrimaryButton({
  loading = false,
  loadingText,
  disabled,
  children,
  className = '',
  ...props
}: AuthPrimaryButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#5249F5] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#635BFF]/25 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
