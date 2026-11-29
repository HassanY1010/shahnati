'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Globe, LogOut, Menu, ShieldAlert, Store, X } from 'lucide-react';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { useLocale } from '@/components/layout/LocaleProvider';
import { Avatar, Badge, Button, EmptyState } from '@/components/ui';
import { logoutSession } from '@/lib/api-client';
import { hasTenantMembership, isPlatformAdmin, isSuperAdmin } from '@/lib/auth/permissions';
import {
  getAuthorizedAdminNavItems,
  isAdminPathAuthorized,
  type AdminNavItemConfig,
} from '@/lib/navigation/nav-config';
import { cn } from '@/lib/utils/cn';
import { useAuthStore } from '@/stores/auth.store';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { dict, toggleLocale } = useLocale();
  const user = useAuthStore((s) => s.user);
  const [mobileOpen, setMobileOpen] = useState(false);

  const userIsPlatformAdmin = isPlatformAdmin(user);
  const userIsSuperAdmin = isSuperAdmin(user);
  const userHasTenant = hasTenantMembership(user);
  const navItems = getAuthorizedAdminNavItems(user);
  const isAuthorizedForCurrentPath = isAdminPathAuthorized(pathname, user);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const getAdminNavLabel = (key: AdminNavItemConfig['key']): string => {
    switch (key) {
      case 'overview':
        return dict.admin.overviewTitle;
      case 'merchants':
        return dict.admin.merchantsTitle;
      case 'users':
        return dict.admin.usersTitle;
      case 'analytics':
        return dict.admin.analyticsTitle;
      case 'audit':
        return dict.admin.auditTitle;
      case 'finance':
        return dict.admin.financeTitle;
      case 'subscriptions':
        return dict.admin.subscriptionsTitle;
    }
  };

  const handleLogout = async () => {
    await logoutSession();
    router.replace('/login');
  };

  const renderNav = () => (
    <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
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
            <span className="truncate">{getAdminNavLabel(item.key)}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <AuthGuard>
      {!userIsPlatformAdmin ? (
        <div className="flex min-h-screen items-center justify-center bg-[var(--shn-bg-canvas)] p-6">
          <EmptyState
            icon={<ShieldAlert className="h-6 w-6 text-[var(--shn-danger)]" />}
            title={dict.admin.forbiddenTitle}
            description={dict.admin.forbiddenDescription}
            actions={
              <Link href={userHasTenant ? '/dashboard' : '/'}>
                <Button variant="primary">{dict.common.backToOverview}</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="flex min-h-screen w-full overflow-x-hidden bg-[var(--shn-bg-canvas)]">
          <aside className="hidden w-[256px] shrink-0 flex-col border-e border-[var(--shn-border)] bg-[var(--shn-bg-surface)] lg:flex">
            <div className="flex h-16 items-center border-b border-[var(--shn-border)] px-4">
              <BrandLogo href="/admin" />
            </div>
            <div className="flex items-center gap-2 px-4 pt-4">
              <Badge variant={userIsSuperAdmin ? 'primary' : 'info'} dot>
                {userIsSuperAdmin
                  ? dict.dashboard.roleBadges.SUPER_ADMIN
                  : dict.dashboard.roleBadges.ADMIN}
              </Badge>
            </div>
            {renderNav()}
            {userHasTenant ? (
              <div className="border-t border-[var(--shn-border)] p-3">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 rounded-[var(--shn-radius-md)] px-3 py-2 text-xs font-medium text-[var(--shn-ink-secondary)] hover:bg-[var(--shn-bg-subtle)]"
                >
                  <Store className="h-3.5 w-3.5" />
                  <span>{dict.admin.merchantWorkspaceLink}</span>
                </Link>
              </div>
            ) : null}
          </aside>

          {/* Mobile Drawer */}
          {mobileOpen ? (
            <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
              <div
                className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
                onClick={() => setMobileOpen(false)}
              />
              <aside className="relative z-10 flex w-[272px] max-w-[85vw] flex-col border-e border-[var(--shn-border)] bg-[var(--shn-bg-surface)] shadow-[var(--shn-shadow-md)]">
                <div className="flex h-16 items-center justify-between border-b border-[var(--shn-border)] px-4">
                  <BrandLogo href="/admin" />
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label={dict.common.close}
                    className="rounded-[var(--shn-radius-md)] p-1.5 text-[var(--shn-ink-muted)] hover:bg-[var(--shn-bg-subtle)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {renderNav()}
              </aside>
            </div>
          ) : null}

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)] px-4 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label={dict.common.openMenu}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)] lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <span className="text-sm font-bold text-[var(--shn-ink-primary)]">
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
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
              {!isAuthorizedForCurrentPath ? (
                <div className="flex min-h-[60vh] items-center justify-center">
                  <EmptyState
                    icon={<ShieldAlert className="h-6 w-6 text-[var(--shn-danger)]" />}
                    title={dict.admin.forbiddenTitle}
                    description={dict.admin.forbiddenDescription}
                    actions={
                      <Link href="/admin">
                        <Button variant="primary">{dict.common.backToOverview}</Button>
                      </Link>
                    }
                  />
                </div>
              ) : (
                children
              )}
            </main>
          </div>
        </div>
      )}
    </AuthGuard>
  );
}
