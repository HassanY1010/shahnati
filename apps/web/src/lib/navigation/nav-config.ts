import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  Calculator,
  FileText,
  LayoutDashboard,
  MapPin,
  Package,
  RotateCcw,
  Settings,
  ShoppingBag,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import type { AppDictionary } from '@/lib/i18n/dictionaries';

export type NavItemKey = keyof AppDictionary['nav']['items'];
export type NavGroupKey = keyof AppDictionary['nav']['groups'];

export interface NavItemConfig {
  key: NavItemKey;
  slug: string;
  href: string;
  icon: LucideIcon;
  group: NavGroupKey;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { key: 'overview', slug: '', href: '/dashboard', icon: LayoutDashboard, group: 'operations' },
  { key: 'shipments', slug: 'shipments', href: '/dashboard/shipments', icon: Package, group: 'operations' },
  { key: 'orders', slug: 'orders', href: '/dashboard/orders', icon: ShoppingBag, group: 'operations' },
  { key: 'returns', slug: 'returns', href: '/dashboard/returns', icon: RotateCcw, group: 'operations' },

  { key: 'carriers', slug: 'carriers', href: '/dashboard/carriers', icon: Truck, group: 'logistics' },
  { key: 'rates', slug: 'rates', href: '/dashboard/rates', icon: Calculator, group: 'logistics' },
  { key: 'labels', slug: 'labels', href: '/dashboard/labels', icon: FileText, group: 'logistics' },
  { key: 'tracking', slug: 'tracking', href: '/dashboard/tracking', icon: MapPin, group: 'logistics' },

  { key: 'finance', slug: 'finance', href: '/dashboard/finance', icon: Wallet, group: 'financeAndAdmin' },
  { key: 'reports', slug: 'reports', href: '/dashboard/reports', icon: BarChart3, group: 'financeAndAdmin' },
  { key: 'stores', slug: 'stores', href: '/dashboard/stores', icon: Store, group: 'financeAndAdmin' },
  { key: 'settings', slug: 'settings', href: '/dashboard/settings', icon: Settings, group: 'financeAndAdmin' },
];

export const NAV_GROUPS: NavGroupKey[] = ['operations', 'logistics', 'financeAndAdmin'];
