'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
  className?: string;
}

export function Tooltip({ content, children, className }: TooltipProps) {
  return (
    <span className={cn('group relative inline-flex', className)}>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full start-1/2 z-50 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-[var(--shn-radius-sm)] bg-[var(--shn-secondary)] px-2.5 py-1 text-xs font-medium text-white shadow-[var(--shn-shadow-sm)] group-hover:block group-focus-within:block"
      >
        {content}
      </span>
    </span>
  );
}

export interface AvatarProps {
  initials: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const avatarSizes = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
};

export function Avatar({ initials, size = 'md', className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--shn-primary-soft)] font-bold text-[var(--shn-primary)] border border-[var(--shn-primary-border)]',
        avatarSizes[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}
