'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';

export interface TabItem {
  id: string;
  label: string;
  content: React.ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ items, activeTab, onChange, className }: TabsProps) {
  const current = items.find((item) => item.id === activeTab) ?? items[0];

  return (
    <div className={cn('w-full', className)}>
      <div
        role="tablist"
        className="flex flex-wrap gap-1 border-b border-[var(--shn-border)]"
      >
        {items.map((item) => {
          const isActive = item.id === current?.id;
          return (
            <button
              key={item.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => onChange(item.id)}
              className={cn(
                '-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]',
                isActive
                  ? 'border-[var(--shn-primary)] text-[var(--shn-primary)] font-semibold'
                  : 'border-transparent text-[var(--shn-ink-secondary)] hover:text-[var(--shn-ink-primary)]',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {current ? (
        <div role="tabpanel" className="pt-5">
          {current.content}
        </div>
      ) : null}
    </div>
  );
}
