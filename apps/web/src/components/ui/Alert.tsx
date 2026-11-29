import React from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const alertStyles: Record<AlertVariant, string> = {
  info: 'bg-[var(--shn-info-bg)] border-[var(--shn-info-border)] text-[var(--shn-info)]',
  success: 'bg-[var(--shn-success-bg)] border-[var(--shn-success-border)] text-[var(--shn-success)]',
  warning: 'bg-[var(--shn-warning-bg)] border-[var(--shn-warning-border)] text-[var(--shn-warning)]',
  danger: 'bg-[var(--shn-danger-bg)] border-[var(--shn-danger-border)] text-[var(--shn-danger)]',
};

const alertIcons: Record<AlertVariant, React.ReactNode> = {
  info: <Info className="h-4 w-4 shrink-0" aria-hidden="true" />,
  success: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
  warning: <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />,
  danger: <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
};

export function Alert({ variant = 'info', title, children, className }: AlertProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-3 rounded-[var(--shn-radius-md)] border px-4 py-3 text-sm',
        alertStyles[variant],
        className,
      )}
    >
      <div className="mt-0.5">{alertIcons[variant]}</div>
      <div className="space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="text-xs leading-relaxed opacity-95">{children}</div>
      </div>
    </div>
  );
}
