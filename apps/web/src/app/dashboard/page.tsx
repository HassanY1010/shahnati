'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Ban,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  Link2,
  MessageCircle,
  Package,
  Plus,
  RotateCcw,
  ShoppingBag,
  Tag,
  Truck,
} from 'lucide-react';
import { useLocale } from '@/components/layout/LocaleProvider';
import { Alert, Skeleton } from '@/components/ui';
import { apiFetch } from '@/lib/api-client';
import { hasTenantPermission } from '@/lib/auth/permissions';
import { useAuthStore } from '@/stores/auth.store';

interface MerchantOverviewResponse {
  orders: { total: number; new: number; completed: number; canceled: number };
  shipments: {
    total: number;
    inProgress: number;
    delivered: number;
    failed: number;
    deliveryRatePercent: number;
  };
  shippingCosts: { totalCost: string; currency: string };
  returns: { total: number; returnRatePercent: number };
  wallet: { availableBalance: string; pendingCodBalance: string; currency: string };
}

export default function DashboardHomePage() {
  const { locale } = useLocale();
  const isAr = locale === 'ar';
  const user = useAuthStore((s) => s.user);
  const activeMerchantId = useAuthStore((s) => s.activeMerchantId);

  const canViewAnalytics = hasTenantPermission(user, activeMerchantId, 'analytics:read');

  const [overview, setOverview] = useState<MerchantOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const ov = canViewAnalytics
        ? await apiFetch<MerchantOverviewResponse>('/analytics/merchant/overview')
        : null;
      setOverview(ov);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر تحميل بيانات الرئيسية.'
            : 'Unable to load dashboard data.',
      );
    } finally {
      setLoading(false);
    }
  }, [canViewAnalytics, isAr]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const statusCards = [
    {
      label: isAr ? 'قيد التنفيذ' : 'In Progress',
      value: overview?.shipments.inProgress ?? 0,
      href: '/dashboard/shipments',
      icon: Clock,
      color: 'text-[#064A9B]',
      bg: 'bg-[#064A9B]/10',
    },
    {
      label: isAr ? 'في الانتظار' : 'Pending',
      value: overview?.orders.new ?? 0,
      href: '/dashboard/orders',
      icon: Clock,
      color: 'text-[#0284C7]',
      bg: 'bg-[#0284C7]/10',
    },
    {
      label: isAr ? 'في الطريق' : 'In Transit',
      value: overview?.shipments.inProgress ?? 0,
      href: '/dashboard/shipments',
      icon: Truck,
      color: 'text-[#0D9488]',
      bg: 'bg-[#0D9488]/10',
    },
    {
      label: isAr ? 'الشحنة معلقة' : 'On Hold',
      value: overview?.shipments.failed ?? 0,
      href: '/dashboard/shipments',
      icon: HelpCircle,
      color: 'text-[#7C3AED]',
      bg: 'bg-[#7C3AED]/10',
    },
    {
      label: isAr ? 'تم التسليم' : 'Delivered',
      value: overview?.shipments.delivered ?? 0,
      href: '/dashboard/shipments',
      icon: CheckCircle2,
      color: 'text-[#20C879]',
      bg: 'bg-[#20C879]/12',
    },
    {
      label: isAr ? 'مرتجع' : 'Returned',
      value: overview?.returns.total ?? 0,
      href: '/dashboard/returns',
      icon: RotateCcw,
      color: 'text-[#EA580C]',
      bg: 'bg-[#EA580C]/10',
    },
    {
      label: isAr ? 'ملغي' : 'Cancelled',
      value: overview?.orders.canceled ?? 0,
      href: '/dashboard/orders',
      icon: Ban,
      color: 'text-[#DC2626]',
      bg: 'bg-[#DC2626]/10',
    },
    {
      label: isAr ? 'جميع الطلبات' : 'All Orders',
      value: overview?.orders.total ?? 0,
      href: '/dashboard/orders',
      icon: ShoppingBag,
      color: 'text-[#172536]',
      bg: 'bg-[#172536]/10',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-[#172536]">
          {isAr ? `مرحباً، ${user?.fullName ?? 'تاجر رسالة'}` : `Welcome, ${user?.fullName ?? 'Merchant'}`}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#475569]">
          {isAr
            ? 'شحن ميسّر، في منصة واحدة — تتبّع عملياتك وإدارتها وتحسينها بسهولة في مكان واحد.'
            : 'Streamlined shipping in one platform — track, manage, and optimize your operations.'}
        </p>
      </div>

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {/* 3 Quick Action Hero Cards (RESALA Identity) */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link
          href="/dashboard/shipments/new"
          className="group flex flex-col items-center justify-center rounded-2xl border border-[#064A9B]/20 bg-gradient-to-br from-[#EFF5FA] to-[#DBEAFE] p-6 text-center shadow-xs transition-all hover:shadow-md"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#064A9B] text-white shadow-sm transition-transform group-hover:scale-105">
            <Plus className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-base font-extrabold text-[#172536]">
            {isAr ? 'إنشاء شحنة' : 'Create Shipment'}
          </h2>
          <p className="mt-1 text-xs font-medium text-[#475569]">
            {isAr ? 'أنشئ شحنة جديدة بسرعة وكفاءة' : 'Create a new shipment quickly'}
          </p>
        </Link>

        <Link
          href="/dashboard/stores"
          className="group flex flex-col items-center justify-center rounded-2xl border border-[#20C879]/25 bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] p-6 text-center shadow-xs transition-all hover:shadow-md"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#20C879] text-white shadow-sm transition-transform group-hover:scale-105">
            <Link2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-base font-extrabold text-[#172536]">
            {isAr ? 'ربط متجرك' : 'Connect Store'}
          </h2>
          <p className="mt-1 text-xs font-medium text-[#475569]">
            {isAr ? 'اربط متجرك لبدء إدارة عمليات الشحن' : 'Connect your store to manage shipping'}
          </p>
        </Link>

        <Link
          href="/dashboard/rates"
          className="group flex flex-col items-center justify-center rounded-2xl border border-amber-300/40 bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] p-6 text-center shadow-xs transition-all hover:shadow-md"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm transition-transform group-hover:scale-105">
            <Tag className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-base font-extrabold text-[#172536]">
            {isAr ? 'أسعار الشحن والعروض' : 'Shipping Rates'}
          </h2>
          <p className="mt-1 text-xs font-medium text-[#475569]">
            {isAr ? 'قارن الأسعار واختر الناقل الأنسب' : 'Compare rates and choose the best carrier'}
          </p>
        </Link>
      </div>

      {/* Quick Overview Grid (8 Status Cards) */}
      <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-[#064A9B]" aria-hidden="true" />
            <h2 className="text-sm font-extrabold text-[#172536]">
              {isAr ? 'عرض سريع' : 'Quick Overview'}
            </h2>
          </div>
          <span className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#475569]">
            {isAr ? 'الإحصائيات الفعلية' : 'Live Stats'}
          </span>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {statusCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="flex flex-col items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4 text-center transition-colors hover:bg-white"
              >
                <span className="self-start rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#475569] shadow-2xs">
                  {card.label}
                </span>

                <div className={`my-3 flex h-10 w-10 items-center justify-center rounded-full ${card.bg} ${card.color}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>

                {loading ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  <p className={`tabular-nums text-2xl font-extrabold ${card.color}`}>{card.value}</p>
                )}

                <Link
                  href={card.href}
                  className="mt-2 text-xs font-semibold text-[#064A9B] hover:underline"
                >
                  {isAr ? '+ عرض التفاصيل' : '+ View Details'}
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Support & Guide Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#064A9B]/10 text-[#064A9B]">
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-[#172536]">
            {isAr ? 'إرسال رسالة' : 'Send a Message'}
          </h3>
          <p className="mt-1 text-xs text-[#64748B]">
            {isAr ? 'راسل فريق الدعم عبر التذاكر' : 'Contact support via tickets'}
          </p>
          <Link
            href="/dashboard/tickets"
            className="mt-4 inline-flex items-center rounded-lg bg-[#064A9B] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#053B7D]"
          >
            {isAr ? 'تواصل معنا فوراً' : 'Contact Support'}
          </Link>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#20C879]/15 text-[#047857]">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-[#172536]">
            {isAr ? 'دليل الاستخدام' : 'User Guide'}
          </h3>
          <p className="mt-1 text-xs text-[#64748B]">
            {isAr ? 'تعرّف على خطوات التشغيل والربط' : 'Learn how to set up and ship'}
          </p>
          <Link
            href="/dashboard/help"
            className="mt-4 inline-flex items-center rounded-lg bg-[#064A9B] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#053B7D]"
          >
            {isAr ? 'فتح الدليل' : 'Open Guide'}
          </Link>
        </div>
      </div>
    </div>
  );
}
