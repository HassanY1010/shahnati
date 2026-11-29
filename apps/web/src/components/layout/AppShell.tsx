'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Palette,
  Settings,
  User,
  X,
} from 'lucide-react';
import { Avatar, Badge, Dropdown } from '@/components/ui';
import { logoutSession } from '@/lib/api-client';
import { NAV_GROUPS, NAV_ITEMS } from '@/lib/navigation/nav-config';
import { cn } from '@/lib/utils/cn';
import { useAuthStore } from '@/stores/auth.store';
import { BrandLogo } from './BrandLogo';
import { useLocale } from './LocaleProvider';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { dict, dir, toggleLocale } = useLocale();
  const user = useAuthStore((s) => s.user);
  const activeMerchantId = useAuthStore((s) => s.activeMerchantId);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeMembership =
    user?.memberships.find((m) => m.merchantId === activeMerchantId) ?? user?.memberships[0];
  const displayName = user?.fullName ?? dict.accountMenu.previewUser;
  const displaySub = activeMembership?.merchantName ?? dict.accountMenu.previewRole;
  const initials = (user?.fullName ?? 'SH').slice(0, 2).toUpperCase();

  const handleLogout = async () => {
    await logoutSession();
    router.replace('/login');
  };

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [mobileOpen]);

  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  const renderNavLinks = (isMobile: boolean) => (
    <nav aria-label="Main navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((groupKey) => {
        const items = NAV_ITEMS.filter((item) => item.group === groupKey);
        return (
          <div key={groupKey} className="space-y-1">
            {(!collapsed || isMobile) ? (
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--shn-ink-muted)]">
                {dict.nav.groups[groupKey]}
              </p>
            ) : (
              <div className="mx-2 border-t border-[var(--shn-border)] pt-2" />
            )}
            {items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  title={collapsed && !isMobile ? dict.nav.items[item.key].label : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-[var(--shn-radius-md)] px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]',
                    isActive
                      ? 'bg-[var(--shn-primary-soft)] text-[var(--shn-primary)] font-semibold'
                      : 'text-[var(--shn-ink-secondary)] hover:bg-[var(--shn-bg-subtle)] hover:text-[var(--shn-ink-primary)]',
                    collapsed && !isMobile && 'justify-center px-2',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {(!collapsed || isMobile) ? (
                    <span className="truncate">{dict.nav.items[item.key].label}</span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[var(--shn-bg-canvas)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 flex-col border-e border-[var(--shn-border)] bg-[var(--shn-bg-surface)] transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[72px]' : 'w-[260px]',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--shn-border)] px-3.5">
          <BrandLogo compact={collapsed} />
        </div>

        {renderNavLinks(false)}

        <div className="border-t border-[var(--shn-border)] p-3">
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? dict.common.expandSidebar : dict.common.collapseSidebar}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-[var(--shn-radius-md)] px-2.5 py-2 text-xs font-medium text-[var(--shn-ink-secondary)] transition-colors hover:bg-[var(--shn-bg-subtle)] hover:text-[var(--shn-ink-primary)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]',
              collapsed && 'justify-center',
            )}
          >
            <CollapseIcon
              className={cn('h-4 w-4 shrink-0', dir === 'rtl' && 'scale-x-[-1]')}
              aria-hidden="true"
            />
            {!collapsed ? (
              <span>{collapsed ? dict.common.expandSidebar : dict.common.collapseSidebar}</span>
            ) : null}
          </button>
        </div>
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
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={dict.common.close}
                className="rounded-[var(--shn-radius-md)] p-1.5 text-[var(--shn-ink-muted)] hover:bg-[var(--shn-bg-subtle)] hover:text-[var(--shn-ink-primary)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavLinks(true)}
          </aside>
        </div>
      ) : null}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--shn-border)] bg-[var(--shn-bg-surface)]/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={dict.common.openMenu}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>
            <Badge variant="info" dot className="hidden sm:inline-flex">
              {dict.common.previewModeBadge}
            </Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--shn-radius-md)] border border-[var(--shn-border-strong)] bg-[var(--shn-bg-surface)] px-3 text-xs font-semibold text-[var(--shn-ink-primary)] transition-colors hover:bg-[var(--shn-bg-subtle)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--shn-primary)]" aria-hidden="true" />
              <span>{dict.common.switchLang}</span>
            </button>

            <Dropdown
              align="end"
              trigger={({ open, toggle }) => (
                <button
                  type="button"
                  onClick={toggle}
                  aria-expanded={open}
                  className="inline-flex h-9 items-center gap-2 rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] bg-[var(--shn-bg-surface)] px-2 text-start transition-colors hover:bg-[var(--shn-bg-subtle)] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]"
                >
                  <Avatar initials={initials} size="sm" />
                  <span className="hidden text-xs font-medium text-[var(--shn-ink-primary)] sm:inline">
                    {displayName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--shn-ink-muted)]" aria-hidden="true" />
                </button>
              )}
            >
              {(close) => (
                <div className="space-y-1">
                  <div className="border-b border-[var(--shn-border)] px-3 py-2">
                    <p className="text-xs font-semibold text-[var(--shn-ink-primary)]">
                      {displayName}
                    </p>
                    <p className="text-[11px] text-[var(--shn-ink-muted)]">
                      {displaySub}
                    </p>
                  </div>
                  <Link
                    href="/design-system"
                    onClick={close}
                    className="flex items-center gap-2 rounded-[var(--shn-radius-md)] px-3 py-2 text-xs font-medium text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]"
                  >
                    <Palette className="h-3.5 w-3.5 text-[var(--shn-primary)]" aria-hidden="true" />
                    <span>{dict.accountMenu.designSystem}</span>
                  </Link>
                  <Link
                    href="/dashboard/settings"
                    onClick={close}
                    className="flex items-center gap-2 rounded-[var(--shn-radius-md)] px-3 py-2 text-xs font-medium text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]"
                  >
                    <Settings className="h-3.5 w-3.5 text-[var(--shn-ink-muted)]" aria-hidden="true" />
                    <span>{dict.accountMenu.preferences}</span>
                  </Link>
                  {user ? (
                    <button
                      type="button"
                      onClick={() => {
                        close();
                        void handleLogout();
                      }}
                      className="flex w-full items-center gap-2 rounded-[var(--shn-radius-md)] px-3 py-2 text-xs font-medium text-[var(--shn-danger)] hover:bg-[var(--shn-danger-bg)]"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dict.auth.logoutAction}</span>
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      onClick={close}
                      className="flex items-center gap-2 rounded-[var(--shn-radius-md)] px-3 py-2 text-xs font-medium text-[var(--shn-primary)] hover:bg-[var(--shn-bg-subtle)]"
                    >
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dict.auth.loginAction}</span>
                    </Link>
                  )}
                </div>
              )}
            </Dropdown>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
