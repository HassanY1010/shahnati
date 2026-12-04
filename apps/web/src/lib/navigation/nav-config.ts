import type { AuthenticatedUserProfile } from '@shahnati/shared';
import type { LucideIcon } from 'lucide-react';
import {
  Award,
  BarChart3,
  Bell,
  Box,
  Boxes,
  Building2,
  Calculator,
  CreditCard,
  FileSearch,
  HelpCircle,
  LayoutDashboard,
  MessageSquare,
  Package,
  Receipt,
  RotateCcw,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  Truck,
  Users,
  Wallet,
  Warehouse,
  Zap,
} from 'lucide-react';
import {
  canAccessAdminRoute,
  hasTenantPermission,
  isPlatformAdmin,
  type PlatformRoleCode,
} from '@/lib/auth/permissions';
import type { AppDictionary } from '@/lib/i18n/dictionaries';

export type NavItemKey = keyof AppDictionary['nav']['items'];
export type NavGroupKey = keyof AppDictionary['nav']['groups'];

export interface NavItemConfig {
  key: NavItemKey;
  slug: string;
  href: string;
  icon: LucideIcon;
  group: NavGroupKey;
  /**
   * Required permissions (ANY match grants visibility/access) in active tenant context.
   * Empty/undefined = visible to any authenticated active tenant member.
   */
  requiredPermissions?: string[];
}

export interface AdminNavItemConfig {
  key: 'overview' | 'merchants' | 'users' | 'analytics' | 'audit' | 'finance' | 'subscriptions';
  href: string;
  icon: LucideIcon;
  allowedRoles: PlatformRoleCode[];
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    key: 'overview',
    slug: '',
    href: '/dashboard',
    icon: LayoutDashboard,
    group: 'operations',
  },
  {
    key: 'shipments',
    slug: 'shipments',
    href: '/dashboard/shipments',
    icon: Package,
    group: 'operations',
    requiredPermissions: ['shipments:read'],
  },
  {
    key: 'orders',
    slug: 'orders',
    href: '/dashboard/orders',
    icon: ShoppingBag,
    group: 'operations',
    requiredPermissions: ['orders:read'],
  },
  {
    key: 'returns',
    slug: 'returns',
    href: '/dashboard/returns',
    icon: RotateCcw,
    group: 'operations',
    requiredPermissions: ['returns:read'],
  },
  {
    key: 'carriers',
    slug: 'carriers',
    href: '/dashboard/carriers',
    icon: Truck,
    group: 'logistics',
    requiredPermissions: ['carriers:read'],
  },
  {
    key: 'rates',
    slug: 'rates',
    href: '/dashboard/rates',
    icon: Calculator,
    group: 'logistics',
    requiredPermissions: ['rates:read', 'rates:quote'],
  },
  {
    key: 'warehouses',
    slug: 'warehouses',
    href: '/dashboard/warehouses',
    icon: Warehouse,
    group: 'logistics',
    requiredPermissions: ['stores:read'],
  },
  {
    key: 'map',
    slug: 'map',
    href: '/dashboard/map',
    icon: Truck,
    group: 'logistics',
    requiredPermissions: ['shipments:read'],
  },
  {
    key: 'inventory',
    slug: 'inventory',
    href: '/dashboard/inventory',
    icon: Boxes,
    group: 'logistics',
    requiredPermissions: ['orders:read'],
  },
  {
    key: 'products',
    slug: 'products',
    href: '/dashboard/products',
    icon: Tag,
    group: 'logistics',
    requiredPermissions: ['orders:read'],
  },
  {
    key: 'boxes',
    slug: 'boxes',
    href: '/dashboard/boxes',
    icon: Box,
    group: 'logistics',
    requiredPermissions: ['shipments:read'],
  },
  {
    key: 'automation',
    slug: 'automation',
    href: '/dashboard/automation',
    icon: Zap,
    group: 'logistics',
    requiredPermissions: ['tenant:update'],
  },
  {
    key: 'finance',
    slug: 'finance',
    href: '/dashboard/finance',
    icon: Wallet,
    group: 'financeAndAdmin',
    requiredPermissions: ['finance:read'],
  },
  {
    key: 'codWallet',
    slug: 'finance',
    href: '/dashboard/finance?tab=cod',
    icon: Wallet,
    group: 'financeAndAdmin',
    requiredPermissions: ['finance:read'],
  },
  {
    key: 'transactions',
    slug: 'finance',
    href: '/dashboard/finance?tab=transactions',
    icon: Receipt,
    group: 'financeAndAdmin',
    requiredPermissions: ['finance:read'],
  },
  {
    key: 'loyalty',
    slug: 'loyalty',
    href: '/dashboard/loyalty',
    icon: Award,
    group: 'financeAndAdmin',
    requiredPermissions: ['analytics:read'],
  },
  {
    key: 'reports',
    slug: 'reports',
    href: '/dashboard/reports',
    icon: BarChart3,
    group: 'financeAndAdmin',
    requiredPermissions: ['analytics:read', 'reports:read'],
  },
  {
    key: 'stores',
    slug: 'stores',
    href: '/dashboard/stores',
    icon: Store,
    group: 'financeAndAdmin',
    requiredPermissions: ['stores:read'],
  },
  {
    key: 'subscription',
    slug: 'subscription',
    href: '/dashboard/subscription',
    icon: CreditCard,
    group: 'financeAndAdmin',
    requiredPermissions: ['subscriptions:read'],
  },
  {
    key: 'notifications',
    slug: 'notifications',
    href: '/dashboard/notifications',
    icon: Bell,
    group: 'financeAndAdmin',
    requiredPermissions: ['notifications:read'],
  },
  {
    key: 'members',
    slug: 'settings/members',
    href: '/dashboard/settings/members',
    icon: Users,
    group: 'financeAndAdmin',
    requiredPermissions: ['tenant:members:read'],
  },
  {
    key: 'settings',
    slug: 'settings',
    href: '/dashboard/settings/merchant',
    icon: Settings,
    group: 'financeAndAdmin',
    requiredPermissions: ['tenant:update'],
  },
  {
    key: 'tickets',
    slug: 'tickets',
    href: '/dashboard/tickets',
    icon: MessageSquare,
    group: 'support',
  },
  {
    key: 'help',
    slug: 'help',
    href: '/dashboard/help',
    icon: HelpCircle,
    group: 'support',
  },
];

export const NAV_GROUPS: NavGroupKey[] = ['operations', 'logistics', 'financeAndAdmin', 'support'];

export interface SidebarSectionConfig {
  id: string;
  labelAr: string;
  labelEn: string;
  href?: string;
  icon: LucideIcon;
  requiredPermissions?: string[];
  children?: Array<{
    id: string;
    labelAr: string;
    labelEn: string;
    href: string;
    icon: LucideIcon;
    requiredPermissions?: string[];
  }>;
}

export const TREEK_SIDEBAR_SECTIONS: SidebarSectionConfig[] = [
  { id: 'home', labelAr: 'الرئيسية', labelEn: 'Home', href: '/dashboard', icon: LayoutDashboard },
  {
    id: 'shipments',
    labelAr: 'الشحنات',
    labelEn: 'Shipments',
    href: '/dashboard/shipments',
    icon: Package,
    requiredPermissions: ['shipments:read'],
  },
  {
    id: 'rates',
    labelAr: 'حاسبة الأسعار',
    labelEn: 'Rate Calculator',
    href: '/dashboard/rates',
    icon: Calculator,
    requiredPermissions: ['rates:quote', 'rates:read'],
  },
  {
    id: 'reports',
    labelAr: 'التقارير',
    labelEn: 'Reports',
    href: '/dashboard/reports',
    icon: BarChart3,
    requiredPermissions: ['reports:read'],
  },
  {
    id: 'stores',
    labelAr: 'قنوات البيع',
    labelEn: 'Sales Channels',
    href: '/dashboard/stores',
    icon: Store,
    requiredPermissions: ['stores:read'],
  },
  {
    id: 'carriers',
    labelAr: 'شركات الشحن',
    labelEn: 'Carriers',
    href: '/dashboard/carriers',
    icon: Truck,
    requiredPermissions: ['carriers:read'],
  },
  {
    id: 'warehouses',
    labelAr: 'المستودعات',
    labelEn: 'Warehouses',
    href: '/dashboard/warehouses',
    icon: Warehouse,
  },
  {
    id: 'inventory-group',
    labelAr: 'المخزون',
    labelEn: 'Inventory',
    icon: Boxes,
    children: [
      { id: 'products', labelAr: 'المنتجات', labelEn: 'Products', href: '/dashboard/products', icon: Tag },
      { id: 'boxes', labelAr: 'الصناديق', labelEn: 'Boxes', href: '/dashboard/boxes', icon: Box },
      { id: 'inventory', labelAr: 'جرد المخزون', labelEn: 'Stock', href: '/dashboard/inventory', icon: Boxes },
    ],
  },
  { id: 'automation', labelAr: 'الأتمتة', labelEn: 'Automation', href: '/dashboard/automation', icon: Zap },
  {
    id: 'finance-group',
    labelAr: 'المالية',
    labelEn: 'Finance',
    icon: Wallet,
    children: [
      {
        id: 'codWallet',
        labelAr: 'محفظة الدفع عند الاستلام',
        labelEn: 'COD Wallet',
        href: '/dashboard/finance',
        icon: Wallet,
        requiredPermissions: ['finance:read'],
      },
      { id: 'loyalty', labelAr: 'نقاط الولاء', labelEn: 'Loyalty Points', href: '/dashboard/loyalty', icon: Award },
    ],
  },
  { id: 'tickets', labelAr: 'التذاكر', labelEn: 'Tickets', href: '/dashboard/tickets', icon: MessageSquare },
  { id: 'help', labelAr: 'دليل الاستخدام', labelEn: 'User Guide', href: '/dashboard/help', icon: HelpCircle },
];

export const ADMIN_NAV_ITEMS: AdminNavItemConfig[] = [
  {
    key: 'overview',
    href: '/admin',
    icon: LayoutDashboard,
    allowedRoles: ['SUPER_ADMIN', 'ADMIN'],
  },
  {
    key: 'merchants',
    href: '/admin/merchants',
    icon: Building2,
    allowedRoles: ['SUPER_ADMIN', 'ADMIN'],
  },
  {
    key: 'users',
    href: '/admin/users',
    icon: Users,
    allowedRoles: ['SUPER_ADMIN', 'ADMIN'],
  },
  {
    key: 'analytics',
    href: '/admin/analytics',
    icon: BarChart3,
    allowedRoles: ['SUPER_ADMIN', 'ADMIN'],
  },
  {
    key: 'audit',
    href: '/admin/audit',
    icon: FileSearch,
    allowedRoles: ['SUPER_ADMIN', 'ADMIN'],
  },
  {
    key: 'finance',
    href: '/admin/finance',
    icon: Wallet,
    allowedRoles: ['SUPER_ADMIN'],
  },
  {
    key: 'subscriptions',
    href: '/admin/subscriptions',
    icon: CreditCard,
    allowedRoles: ['SUPER_ADMIN'],
  },
];

/**
 * Route-level authorization rules for /dashboard/* sub-paths.
 * Evaluated before rendering any dashboard page content.
 */
export const DASHBOARD_ROUTE_RULES: Array<{ prefix: string; permissions: string[] }> = [
  { prefix: '/dashboard/shipments/new', permissions: ['shipments:create'] },
  { prefix: '/dashboard/shipments', permissions: ['shipments:read'] },
  { prefix: '/dashboard/orders/import', permissions: ['orders:import'] },
  { prefix: '/dashboard/orders', permissions: ['orders:read'] },
  { prefix: '/dashboard/returns/new', permissions: ['returns:create'] },
  { prefix: '/dashboard/returns', permissions: ['returns:read'] },
  { prefix: '/dashboard/carriers', permissions: ['carriers:read'] },
  { prefix: '/dashboard/rates', permissions: ['rates:read', 'rates:quote'] },
  { prefix: '/dashboard/finance', permissions: ['finance:read'] },
  { prefix: '/dashboard/reports', permissions: ['analytics:read', 'reports:read'] },
  { prefix: '/dashboard/stores', permissions: ['stores:read'] },
  { prefix: '/dashboard/subscription', permissions: ['subscriptions:read'] },
  { prefix: '/dashboard/notifications', permissions: ['notifications:read'] },
  { prefix: '/dashboard/settings/members', permissions: ['tenant:members:read'] },
  { prefix: '/dashboard/settings/merchant', permissions: ['tenant:update'] },
  { prefix: '/dashboard/settings', permissions: ['tenant:update', 'tenant:members:read'] },
];

export const ADMIN_ROUTE_RULES: Array<{ prefix: string; allowedRoles: PlatformRoleCode[] }> = [
  { prefix: '/admin/finance', allowedRoles: ['SUPER_ADMIN'] },
  { prefix: '/admin/subscriptions', allowedRoles: ['SUPER_ADMIN'] },
  { prefix: '/admin/merchants', allowedRoles: ['SUPER_ADMIN', 'ADMIN'] },
  { prefix: '/admin/users', allowedRoles: ['SUPER_ADMIN', 'ADMIN'] },
  { prefix: '/admin/analytics', allowedRoles: ['SUPER_ADMIN', 'ADMIN'] },
  { prefix: '/admin/audit', allowedRoles: ['SUPER_ADMIN', 'ADMIN'] },
  { prefix: '/admin', allowedRoles: ['SUPER_ADMIN', 'ADMIN'] },
];

export function getAuthorizedTenantNavItems(
  user: AuthenticatedUserProfile | null | undefined,
  activeMerchantId: string | null | undefined,
): NavItemConfig[] {
  return NAV_ITEMS.filter((item) => {
    if (!item.requiredPermissions || item.requiredPermissions.length === 0) {
      return Boolean(user && user.memberships.length > 0);
    }
    return hasTenantPermission(user, activeMerchantId, item.requiredPermissions);
  });
}

export function getAuthorizedAdminNavItems(
  user: AuthenticatedUserProfile | null | undefined,
): AdminNavItemConfig[] {
  return ADMIN_NAV_ITEMS.filter((item) => canAccessAdminRoute(user, item.allowedRoles));
}

export function isDashboardPathAuthorized(
  pathname: string,
  user: AuthenticatedUserProfile | null | undefined,
  activeMerchantId: string | null | undefined,
): boolean {
  if (!user) return false;
  if (pathname === '/dashboard') return true;
  if (user.memberships.length === 0) return isPlatformAdmin(user);
  const matched = DASHBOARD_ROUTE_RULES.find((rule) => pathname.startsWith(rule.prefix));
  if (!matched) return true;
  return hasTenantPermission(user, activeMerchantId, matched.permissions);
}

export function isAdminPathAuthorized(
  pathname: string,
  user: AuthenticatedUserProfile | null | undefined,
): boolean {
  const matched = ADMIN_ROUTE_RULES.find((rule) => pathname.startsWith(rule.prefix));
  if (!matched) return canAccessAdminRoute(user, ['SUPER_ADMIN', 'ADMIN']);
  return canAccessAdminRoute(user, matched.allowedRoles);
}
