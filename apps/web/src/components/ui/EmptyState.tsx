import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actions?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, actions, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--shn-radius-lg)] border border-dashed border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] px-6 py-12 text-center',
        className,
      )}
    >
      {icon ? (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--shn-bg-subtle)] text-[var(--shn-primary)]">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-bold text-[var(--shn-ink-primary)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--shn-ink-secondary)]">
        {description}
      </p>
      {actions ? <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{actions}</div> : null}
    </div>
  );
}

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-[var(--shn-radius-md)] bg-[var(--shn-bg-subtle)]', className)}
      {...props}
    />
  );
}
