'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  closeLabel?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  closeLabel = 'Close',
  children,
  footer,
  className,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shn-modal-title"
      onClick={onClose}
    >
      <div
        className={cn(
          'w-full max-w-lg rounded-[var(--shn-radius-xl)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] shadow-[var(--shn-shadow-md)]',
          className,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--shn-border)] px-5 py-4">
          <div>
            <h2 id="shn-modal-title" className="text-base font-bold text-[var(--shn-ink-primary)]">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-[var(--shn-ink-secondary)]">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="rounded-[var(--shn-radius-md)] p-1.5 text-[var(--shn-ink-muted)] transition-colors hover:bg-[var(--shn-bg-subtle)] hover:text-[var(--shn-ink-primary)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 text-sm text-[var(--shn-ink-secondary)]">{children}</div>

        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-[var(--shn-border)] px-5 py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
