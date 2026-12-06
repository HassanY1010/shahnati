'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldAlert,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { Avatar, Badge, Button, Dropdown, EmptyState } from '@/components/ui';
import { logoutSession } from '@/lib/api-client';
import {
  getActiveMembership,
  getActiveTenantRoleCode,
  hasTenantPermission,
  isPlatformAdmin,
} from '@/lib/auth/permissions';
import {
  isDashboardPathAuthorized,
  TREEK_SIDEBAR_SECTIONS,
} from '@/lib/navigation/nav-config';
import { cn } from '@/lib/utils/cn';
import { useAuthStore } from '@/stores/auth.store';
import { BrandLogo } from './BrandLogo';
import { useLocale } from './LocaleProvider';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { dict, locale, dir, toggleLocale } = useLocale();
  const user = useAuthStore((s) => s.user);
  const activeMerchantId = useAuthStore((s) => s.activeMerchantId);
  const setActiveMerchantId = useAuthStore((s) => s.setActiveMerchantId);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    'inventory-group': true,
    'finance-group': true,
  });

  const activeMembership = getActiveMembership(user, activeMerchantId);
  const activeRoleCode = getActiveTenantRoleCode(user, activeMerchantId);
  const userIsPlatformAdmin = isPlatformAdmin(user);
  const isAuthorizedForCurrentPath = isDashboardPathAuthorized(pathname, user, activeMerchantId);

  const displayName = user?.fullName ?? dict.accountMenu.previewUser;
  const displaySub = activeMembership?.merchantName ?? dict.accountMenu.previewRole;
  const roleBadgeLabel =
    (activeRoleCode && dict.dashboard.roleBadges[activeRoleCode]) || activeRoleCode || '';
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

  // Platform admins (SUPER_ADMIN, ADMIN) should always use /admin, never /dashboard
  useEffect(() => {
    if (user && userIsPlatformAdmin) {
      router.replace('/admin');
    }
  }, [user, userIsPlatformAdmin, router]);

  if (user && userIsPlatformAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--shn-bg-canvas)] text-sm text-[var(--shn-ink-muted)]">
        {dict.auth.sessionChecking}
      </div>
    );
  }

  const CollapseIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  const renderNavLinks = (isMobile: boolean) => (
    <nav aria-label="Main navigation" className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
      {TREEK_SIDEBAR_SECTIONS.map((section) => {
        if (section.requiredPermissions && !hasTenantPermission(user, activeMerchantId, section.requiredPermissions)) {
          return null;
        }
        const Icon = section.icon;
        const label = locale === 'ar' ? section.labelAr : section.labelEn;

        if (section.children && section.children.length > 0) {
          const visibleChildren = section.children.filter(
            (c) => !c.requiredPermissions || hasTenantPermission(user, activeMerchantId, c.requiredPermissions),
          );
          if (visibleChildren.length === 0) return null;
          const isOpen = Boolean(openGroups[section.id]);

          return (
            <div key={section.id} className="space-y-1">
              <button
                type="button"
                onClick={() => setOpenGroups((prev) => ({ ...prev, [section.id]: !prev[section.id] }))}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between rounded-[var(--shn-radius-md)] px-2.5 py-2 text-sm font-semibold text-[#374151] transition-colors hover:bg-[#F3F7FC]"
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
                  {!collapsed || isMobile ? <span className="truncate">{label}</span> : null}
                </span>
                {!collapsed || isMobile ? (
                  <ChevronDown
                    className={cn('h-3.5 w-3.5 text-[#64748B] transition-transform', isOpen ? 'rotate-180' : '')}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
              {isOpen && (!collapsed || isMobile) ? (
                <div className="space-y-1 ps-6">
                  {visibleChildren.map((child) => {
                    const ChildIcon = child.icon;
                    const isChildActive = pathname === child.href || pathname.startsWith(`${child.href}/`);
                    const childLabel = locale === 'ar' ? child.labelAr : child.labelEn;
                    return (
                      <Link
                        key={child.id}
                        href={child.href}
                        onClick={() => isMobile && setMobileOpen(false)}
                        aria-current={isChildActive ? 'page' : undefined}
                        className={cn(
                          'relative flex items-center gap-2.5 rounded-[var(--shn-radius-md)] px-2.5 py-1.5 text-xs transition-colors hover:bg-[#F3F7FC] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]',
                          isChildActive
                            ? 'bg-[#FFFFFF] font-semibold text-[#1055A0]'
                            : 'bg-[#FFFFFF] font-medium text-[#374151]',
                        )}
                      >
                        {isChildActive ? (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-1 start-0 w-[3px] rounded-full bg-[#1055A0]"
                          />
                        ) : null}
                        <ChildIcon
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isChildActive ? 'text-[#1055A0]' : 'text-[#64748B]',
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{childLabel}</span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        }

        const isActive =
          section.href === '/dashboard'
            ? pathname === '/dashboard'
            : Boolean(section.href && (pathname === section.href || pathname.startsWith(`${section.href}/`)));

        return (
          <Link
            key={section.id}
            href={section.href ?? '/dashboard'}
            onClick={() => isMobile && setMobileOpen(false)}
            aria-current={isActive ? 'page' : undefined}
            title={collapsed && !isMobile ? label : undefined}
            className={cn(
              'relative flex items-center gap-3 rounded-[var(--shn-radius-md)] px-2.5 py-2 text-sm transition-colors hover:bg-[#F3F7FC] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]',
              isActive
                ? 'bg-[#FFFFFF] font-semibold text-[#1055A0]'
                : 'bg-[#FFFFFF] font-medium text-[#374151]',
              collapsed && !isMobile && 'justify-center px-2',
            )}
          >
            {isActive ? (
              <span
                aria-hidden="true"
                className="absolute inset-y-1.5 start-0 w-[3px] rounded-full bg-[#1055A0]"
              />
            ) : null}
            <Icon
              className={cn('h-4 w-4 shrink-0', isActive ? 'text-[#1055A0]' : 'text-[#64748B]')}
              aria-hidden="true"
            />
            {!collapsed || isMobile ? <span className="truncate">{label}</span> : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-[var(--shn-bg-canvas)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 flex-col border-e border-[#E5E7EB] bg-[#FFFFFF] transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[72px]' : 'w-[260px]',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-3.5">
          <BrandLogo compact={collapsed} />
        </div>

        {!collapsed && roleBadgeLabel ? (
          <div className="px-4 pt-3">
            <Badge variant={activeRoleCode === 'MERCHANT' ? 'primary' : 'info'} dot>
              {roleBadgeLabel}
            </Badge>
          </div>
        ) : null}

        {renderNavLinks(false)}

        <div className="border-t border-[#E5E7EB] p-3 space-y-1">
          {userIsPlatformAdmin ? (
            <Link
              href="/admin"
              className={cn(
                'flex items-center gap-2 rounded-[var(--shn-radius-md)] px-2.5 py-2 text-xs font-semibold text-[#1055A0] transition-colors hover:bg-[#F3F7FC]',
                collapsed && 'justify-center',
              )}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>{dict.accountMenu.platformAdminLink}</span> : null}
            </Link>
          ) : null}

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? dict.common.expandSidebar : dict.common.collapseSidebar}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-[var(--shn-radius-md)] px-2.5 py-2 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F3F7FC] focus-visible:outline-none focus-visible:shadow-[var(--shn-focus-ring)]',
              collapsed && 'justify-center',
            )}
          >
            <CollapseIcon
              className={cn('h-4 w-4 shrink-0 text-[#64748B]', dir === 'rtl' && 'scale-x-[-1]')}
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
          <aside className="relative z-10 flex w-[272px] max-w-[85vw] flex-col border-e border-[#E5E7EB] bg-[#FFFFFF] shadow-[var(--shn-shadow-md)]">
            <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-4">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={dict.common.close}
                className="rounded-[var(--shn-radius-md)] p-1.5 text-[#64748B] transition-colors hover:bg-[#F3F7FC] hover:text-[#374151]"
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
            {user && user.memberships.length > 1 ? (
              <Dropdown
                align="start"
                trigger={({ open, toggle }) => (
                  <button
                    type="button"
                    onClick={toggle}
                    aria-expanded={open}
                    className="inline-flex h-9 items-center gap-2 rounded-[var(--shn-radius-md)] border border-[var(--shn-border)] bg-[var(--shn-bg-subtle)] px-3 text-xs font-semibold text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-surface)]"
                  >
                    <Building2 className="h-3.5 w-3.5 text-[var(--shn-primary)]" />
                    <span className="max-w-[140px] truncate">{activeMembership?.merchantName}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--shn-ink-muted)]" />
                  </button>
                )}
              >
                {(close) => (
                  <div className="space-y-1 p-1 min-w-[200px]">
                    <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--shn-ink-muted)]">
                      {dict.accountMenu.switchMerchant}
                    </p>
                    {user.memberships.map((m) => (
                      <button
                        key={m.merchantId}
                        type="button"
                        onClick={() => {
                          setActiveMerchantId(m.merchantId);
                          close();
                          router.refresh();
                        }}
                        className={cn(
                          'flex w-full items-center justify-between rounded-[var(--shn-radius-md)] px-2.5 py-2 text-xs font-medium text-start',
                          m.merchantId === activeMembership?.merchantId
                            ? 'bg-[var(--shn-primary-soft)] text-[var(--shn-primary)] font-semibold'
                            : 'text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]',
                        )}
                      >
                        <span className="truncate">{m.merchantName}</span>
                        <Badge variant="neutral" className="text-[10px]">
                          {dict.dashboard.roleBadges[m.roleCode] ?? m.roleCode}
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}
              </Dropdown>
            ) : activeMembership ? (
              <Badge variant="neutral" className="hidden sm:inline-flex">
                <Building2 className="h-3 w-3 me-1 text-[var(--shn-primary)]" />
                {activeMembership.merchantName}
              </Badge>
            ) : null}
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
                    <p className="text-[11px] text-[var(--shn-ink-muted)]">{displaySub}</p>
                  </div>
                  {userIsPlatformAdmin ? (
                    <Link
                      href="/admin"
                      onClick={close}
                      className="flex items-center gap-2 rounded-[var(--shn-radius-md)] px-3 py-2 text-xs font-medium text-[var(--shn-primary)] hover:bg-[var(--shn-bg-subtle)]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dict.accountMenu.platformAdminLink}</span>
                    </Link>
                  ) : null}
                  {hasTenantPermission(user, activeMerchantId, 'tenant:update') ? (
                    <Link
                      href="/dashboard/settings/merchant"
                      onClick={close}
                      className="flex items-center gap-2 rounded-[var(--shn-radius-md)] px-3 py-2 text-xs font-medium text-[var(--shn-ink-primary)] hover:bg-[var(--shn-bg-subtle)]"
                    >
                      <Settings className="h-3.5 w-3.5 text-[var(--shn-ink-muted)]" aria-hidden="true" />
                      <span>{dict.accountMenu.preferences}</span>
                    </Link>
                  ) : null}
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

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          {!isAuthorizedForCurrentPath ? (
            <div className="flex min-h-[60vh] items-center justify-center">
              <EmptyState
                icon={<ShieldAlert className="h-6 w-6 text-[var(--shn-danger)]" />}
                title={dict.dashboard.forbiddenTitle}
                description={dict.dashboard.forbiddenDescription}
                actions={
                  <Link href="/dashboard">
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
  );
}
