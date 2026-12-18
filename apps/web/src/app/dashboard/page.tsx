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
    processing: number;
    inTransit: number;
    inProgress: number;
    delivered: number;
    failed: number;
    deliveryRatePercent: number;
  };
  shippingCosts: { totalCost: string; currency: string };
  returns: { total: number; completed: number; returnRatePercent: number };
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
        ? await apiFetch<MerchantOverviewResponse>('/analytics/overview')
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
      value: overview?.shipments.processing ?? 0,
      href: '/dashboard/shipments',
      icon: Clock,
      color: 'text-[#064A9B]',
      cardBg: 'bg-[#EFF6FF]/90 border-[#BFDBFE]/80',
      iconBg: 'bg-[#DBEAFE] text-[#064A9B]',
      linkColor: 'text-[#064A9B]',
    },
    {
      label: isAr ? 'في الانتظار' : 'Pending',
      value: overview?.orders.new ?? 0,
      href: '/dashboard/orders',
      icon: Clock,
      color: 'text-[#D97706]',
      cardBg: 'bg-[#FFFBEB]/90 border-[#FDE68A]/80',
      iconBg: 'bg-[#FEF3C7] text-[#D97706]',
      linkColor: 'text-[#B45309]',
    },
    {
      label: isAr ? 'في الطريق' : 'In Transit',
      value: overview?.shipments.inTransit ?? 0,
      href: '/dashboard/shipments',
      icon: Truck,
      color: 'text-[#0284C7]',
      cardBg: 'bg-[#ECFEFF]/90 border-[#A5F3FC]/80',
      iconBg: 'bg-[#CFFAFE] text-[#0284C7]',
      linkColor: 'text-[#0369A1]',
    },
    {
      label: isAr ? 'فشل التوصيل' : 'Delivery Failed',
      value: overview?.shipments.failed ?? 0,
      href: '/dashboard/shipments',
      icon: HelpCircle,
      color: 'text-[#7C3AED]',
      cardBg: 'bg-[#F5F3FF]/90 border-[#DDD6FE]/80',
      iconBg: 'bg-[#EDE9FE] text-[#7C3AED]',
      linkColor: 'text-[#6D28D9]',
    },
    {
      label: isAr ? 'تم التسليم' : 'Delivered',
      value: overview?.shipments.delivered ?? 0,
      href: '/dashboard/shipments',
      icon: CheckCircle2,
      color: 'text-[#20C879]',
      cardBg: 'bg-[#ECFDF5]/90 border-[#A7F3D0]/80',
      iconBg: 'bg-[#D1FAE5] text-[#20C879]',
      linkColor: 'text-[#047857]',
    },
    {
      label: isAr ? 'مرتجع' : 'Returned',
      value: overview?.returns.completed ?? 0,
      href: '/dashboard/returns',
      icon: RotateCcw,
      color: 'text-[#EA580C]',
      cardBg: 'bg-[#FFF7ED]/90 border-[#FED7AA]/80',
      iconBg: 'bg-[#FFEDD5] text-[#EA580C]',
      linkColor: 'text-[#C2410C]',
    },
    {
      label: isAr ? 'ملغي' : 'Cancelled',
      value: overview?.orders.canceled ?? 0,
      href: '/dashboard/orders',
      icon: Ban,
      color: 'text-[#DC2626]',
      cardBg: 'bg-[#FEF2F2]/90 border-[#FECACA]/80',
      iconBg: 'bg-[#FEE2E2] text-[#DC2626]',
      linkColor: 'text-[#B91C1C]',
    },
    {
      label: isAr ? 'جميع الطلبات' : 'All Orders',
      value: overview?.orders.total ?? 0,
      href: '/dashboard/orders',
      icon: ShoppingBag,
      color: 'text-[#334155]',
      cardBg: 'bg-[#F8FAFC]/95 border-[#CBD5E1]/80',
      iconBg: 'bg-[#E2E8F0] text-[#334155]',
      linkColor: 'text-[#334155]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-[#172536]">
          {isAr ? `مرحباً، ${user?.fullName ?? 'تاجر شحنتي'}` : `Welcome, ${user?.fullName ?? 'Merchant'}`}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#475569]">
          {isAr
            ? 'شحن ميسّر، في منصة واحدة — تتبّع عملياتك وإدارتها وتحسينها بسهولة في مكان واحد.'
            : 'Streamlined shipping in one platform — track, manage, and optimize your operations.'}
        </p>
      </div>

      {error ? <Alert variant="danger">{error}</Alert> : null}

      {/* 3 Quick Action Hero Cards (SHAHNATI Identity) */}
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

      {/* Quick Overview Grid (8 Pastel Status Cards) */}
      <section className="rounded-2xl border border-[#DCE7F5] bg-gradient-to-b from-[#F4F8FC] to-[#EFF5FA] p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-[#064A9B]" aria-hidden="true" />
            <h2 className="text-sm font-extrabold text-[#172536]">
              {isAr ? 'عرض سريع' : 'Quick Overview'}
            </h2>
          </div>
          <span className="rounded-lg border border-[#CBD5E1]/70 bg-white/90 px-3 py-1 text-xs font-semibold text-[#475569]">
            {isAr ? 'الإحصائيات الفعلية' : 'Live Stats'}
          </span>
        </div>

        {!canViewAnalytics ? (
          <Alert variant="warning">
            {isAr
              ? 'لا تملك صلاحية عرض الإحصائيات التحليلية لهذا المتجر.'
              : 'You do not have permission to view analytics for this store.'}
          </Alert>
        ) : error ? (
          <Alert variant="danger">{error}</Alert>
        ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {statusCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`flex flex-col items-center justify-between rounded-xl border p-4 text-center shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${card.cardBg}`}
              >
                <span className="self-start rounded-md bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#334155] shadow-2xs">
                  {card.label}
                </span>

                <div className={`my-3 flex h-11 w-11 items-center justify-center rounded-full ${card.iconBg}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>

                {loading ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  <p className={`tabular-nums text-2xl font-extrabold ${card.color}`}>{card.value}</p>
                )}

                <Link
                  href={card.href}
                  className={`mt-2 text-xs font-semibold hover:underline ${card.linkColor}`}
                >
                  {isAr ? '+ عرض التفاصيل' : '+ View Details'}
                </Link>
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* Bottom Support & Guide Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-xs">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#064A9B]/10 text-[#064A9B]">
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-sm font-extrabold text-[#172536]">
            {isAr ? 'إرسال شحنتي' : 'Send a Message'}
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
