'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Building2, Globe, LayoutGrid, LogOut, ShieldAlert, Users } from 'lucide-react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { useLocale } from '@/components/layout/LocaleProvider';
import { Avatar, Badge, Button, EmptyState } from '@/components/ui';
import { logoutSession } from '@/lib/api-client';
import { cn } from '@/lib/utils/cn';
import { useAuthStore } from '@/stores/auth.store';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { dict, toggleLocale } = useLocale();
  const user = useAuthStore((s) => s.user);

  const isPlatformAdmin =
    user?.platformRoles.includes('SUPER_ADMIN') || user?.platformRoles.includes('ADMIN');

  const navItems = [
    { href: '/admin', label: dict.admin.overviewTitle, icon: LayoutGrid },
    { href: '/admin/merchants', label: dict.admin.merchantsTitle, icon: Building2 },
    { href: '/admin/users', label: dict.admin.usersTitle, icon: Users },
  ];

  const handleLogout = async () => {
    await logoutSession();
    router.replace('/login');
  };

  return (
    <AuthGuard>
      {!isPlatformAdmin ? (
        <div className="flex min-h-screen items-center justify-center bg-[var(--shn-bg-canvas)] p-6">
          <EmptyState
            icon={<ShieldAlert className="h-6 w-6 text-[var(--shn-danger)]" />}
            title={dict.admin.forbiddenTitle}
            description={dict.admin.forbiddenDescription}
            actions={
              <Link href="/dashboard">
                <Button variant="primary">{dict.common.backToOverview}</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="flex min-h-screen w-full overflow-x-hidden bg-[var(--shn-bg-canvas)]">
          <aside className="hidden w-[250px] shrink-0 flex-col border-e border-[var(--shn-border)] bg-[var(--shn-bg-surface)] lg:flex">
            <div className="flex h-16 items-center border-b border-[var(--shn-border)] px-4">
              <BrandLogo href="/admin" />
            </div>
            <div className="px-4 pt-4">
              <Badge variant="primary" dot>{dict.admin.shellTitle}</Badge>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/admin'
                    ? pathname === '/admin'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 rounded-[var(--shn-radius-md)] px-3 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'bg-[var(--shn-primary-soft)] text-[var(--shn-primary)] font-semibold'
                        : 'text-[var(--shn-ink-secondary)] hover:bg-[var(--shn-bg-subtle)] hover:text-[var(--shn-ink-primary)]',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-[var(--shn-border)] p-3">
              <Link
                href="/dashboard"
                className="block rounded-[var(--shn-radius-md)] px-3 py-2 text-xs font-medium text-[var(--shn-ink-secondary)] hover:bg-[var(--shn-bg-subtle)]"
              >
                {dict.common.backToOverview}
              </Link>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)] px-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-[var(--shn-ink-primary)] lg:hidden">
                  {dict.admin.shellTitle}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={toggleLocale}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] px-3 text-xs font-semibold text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]"
                >
                  <Globe className="h-3.5 w-3.5 text-[var(--shn-primary)]" />
                  <span>{dict.common.switchLang}</span>
                </button>
                <div className="flex items-center gap-2 rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] px-2.5 py-1">
                  <Avatar initials={(user?.fullName ?? 'AD').slice(0, 2).toUpperCase()} size="sm" />
                  <span className="hidden text-xs font-medium sm:inline">{user?.fullName}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => void handleLogout()}>
                  <LogOut className="h-4 w-4 text-[var(--shn-danger)]" />
                </Button>
              </div>
            </header>
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
          </div>
        </div>
      )}
    </AuthGuard>
  );
}
