'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Layers,
  PackageCheck,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { AccreditationsAndFooter } from '@/components/landing/AccreditationsAndFooter';
import { LandingNavbar } from '@/components/landing/LandingNavbar';
import { useLocale } from '@/components/layout/LocaleProvider';

interface CatalogCarrier {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  shippingServices: Array<{
    id: string;
    code: string;
    nameAr: string;
    nameEn: string;
    deliveryType: string;
  }>;
}

interface CatalogPlan {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  monthlyPriceSar: number | string;
  yearlyPriceSar?: number | string | null;
  includedShipments: number;
}

export default function SolutionsPage() {
  const { locale, dir } = useLocale();
  const isAr = locale === 'ar';
  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  const [carriers, setCarriers] = useState<CatalogCarrier[]>([]);
  const [plans, setPlans] = useState<CatalogPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/catalog')
      .then(async (res) => {
        if (!res.ok) throw new Error('CATALOG_ERROR');
        return (await res.json()) as { carriers?: CatalogCarrier[]; plans?: CatalogPlan[] };
      })
      .then((data) => {
        if (!active) return;
        setCarriers(data.carriers ?? []);
        setPlans(data.plans ?? []);
      })
      .catch(() => {
        if (!active) return;
        setError(
          isAr
            ? 'تعذر تحميل بيانات الكتالوج حالياً، يرجى المحاولة لاحقاً.'
            : 'Unable to load catalog data right now. Please try again later.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAr]);

  const segments = isAr
    ? [
        {
          icon: Store,
          title: 'المتاجر الإلكترونية النامية',
          points: [
            'ربط عدة متاجر إلكترونية',
            'استيراد الطلبات دفعة واحدة',
            'مقارنة أسعار شركات الشحن',
            'إصدار بوالص الشحن بصيغة PDF فوراً',
          ],
        },
        {
          icon: Truck,
          title: 'الفرق والعمليات اللوجستية',
          points: [
            'توحيد الربط مع شركات الشحن',
            'تتبع موحد للأحداث الزمنية',
            'إدارة المرتجعات',
            'توزيع صلاحيات الفريق',
          ],
        },
        {
          icon: Wallet,
          title: 'الإدارة المالية والدفع عند الاستلام COD',
          points: [
            'محفظة إلكترونية',
            'نظام محاسبي قائم على القيود المزدوجة بالريال السعودي',
            'تسوية مبالغ الدفع عند الاستلام COD',
            'كشوف الحساب والتقارير المالية',
          ],
        },
      ]
    : [
        {
          icon: Store,
          title: 'Growing Online Stores',
          points: [
            'Connect multiple online stores',
            'Bulk order import in one step',
            'Instant carrier rate comparison',
            'Instant PDF shipping label generation',
          ],
        },
        {
          icon: Truck,
          title: 'Logistics & Operations Teams',
          points: [
            'Unified carrier integration',
            'Unified tracking event timeline',
            'Returns management',
            'Role-based team permissions',
          ],
        },
        {
          icon: Wallet,
          title: 'Finance & Cash on Delivery (COD)',
          points: [
            'Dedicated electronic wallet',
            'Double-entry accounting in SAR',
            'COD settlement tracking',
            'Account statements & financial reports',
          ],
        },
      ];

  return (
    <div dir={dir} className="min-h-screen bg-[#EFF5FA] text-[#172536]">
      <LandingNavbar />

      <main>
        {/* Hero Intro */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#F4F8FC] via-[#EFF5FA] to-white py-14 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-bold text-[#047857]">
              <Layers className="h-3.5 w-3.5 text-[#20C879]" aria-hidden="true" />
              <span>{isAr ? 'حلول متكاملة للشحن والإدارة المالية' : 'Unified Shipping & Financial Solutions'}</span>
            </span>

            <h1 className="mx-auto mt-5 max-w-3xl text-3xl font-extrabold leading-tight text-[#172536] sm:text-4xl lg:text-[44px]">
              {isAr
                ? 'حلول مصممة لتوحيد عمليات الشحن والمالية لمتجرك'
                : 'Solutions designed to unify your shipping & financial operations'}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-relaxed text-[#475569] sm:text-lg">
              {isAr
                ? 'تجمع منصة شحنتي بين مقارنة أسعار الشحن، إصدار البوالص، تتبع الشحنات، والإدارة المالية بالريال السعودي في مساحة عمل واحدة.'
                : 'SHAHNATI brings together rate comparison, label issuance, live tracking, and SAR financial accounting in one unified workspace.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-[#064A9B] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#053B7D]"
              >
                <span>{isAr ? 'إنشاء حساب تاجر' : 'Create Merchant Account'}</span>
                <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/calculator"
                className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-bold text-[#172536] transition-colors hover:bg-[#F8FAFC]"
              >
                <span>{isAr ? 'حاسبة الأسعار' : 'Rate Calculator'}</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Three Target Segments */}
        <section className="bg-white py-14 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-3">
              {segments.map((seg) => {
                const Icon = seg.icon;
                return (
                  <div
                    key={seg.title}
                    className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#064A9B]/10 text-[#064A9B]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 text-lg font-extrabold text-[#172536]">{seg.title}</h2>
                    <ul className="mt-4 space-y-2.5">
                      {seg.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5 text-sm font-medium text-[#475569]">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#20C879]" aria-hidden="true" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Live Public Catalog */}
        <section className="bg-[#EFF5FA] py-14 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-extrabold text-[#172536] sm:text-3xl">
                {isAr ? 'شركات الشحن والباقات المتاحة' : 'Available Carriers & Plans'}
              </h2>
              <p className="mt-2 text-sm font-medium text-[#475569]">
                {isAr ? 'بيانات مباشرة من كتالوج المنصة العام' : 'Live data from the public platform catalog'}
              </p>
            </div>

            {loading ? (
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-36 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white p-6" />
                ))}
              </div>
            ) : error ? (
              <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-red-200 bg-red-50 p-5 text-center text-sm font-medium text-red-700">
                {error}
              </div>
            ) : (
              <div className="mt-10 space-y-12">
                {/* Carriers */}
                <div>
                  <h3 className="mb-4 text-base font-bold text-[#172536]">
                    {isAr ? 'شركات الشحن' : 'Shipping Carriers'}
                  </h3>
                  {carriers.length === 0 ? (
                    <p className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-center text-sm text-[#64748B]">
                      {isAr ? 'لا توجد شركات شحن متاحة حالياً.' : 'No carriers available at the moment.'}
                    </p>
                  ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {carriers.map((c) => (
                        <div key={c.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#064A9B]/10 text-[#064A9B]">
                              <PackageCheck className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div>
                              <h4 className="text-base font-bold text-[#172536]">
                                {isAr ? c.nameAr : c.nameEn}
                              </h4>
                              <span className="text-xs font-semibold text-[#64748B]">{c.code}</span>
                            </div>
                          </div>
                          {c.shippingServices.length > 0 ? (
                            <div className="mt-4 flex flex-wrap gap-1.5">
                              {c.shippingServices.map((svc) => (
                                <span
                                  key={svc.id}
                                  className="rounded-full bg-[#EFF5FA] px-2.5 py-1 text-[11px] font-semibold text-[#064A9B]"
                                >
                                  {isAr ? svc.nameAr : svc.nameEn}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Plans */}
                <div>
                  <h3 className="mb-4 text-base font-bold text-[#172536]">
                    {isAr ? 'الباقات المتاحة' : 'Available Plans'}
                  </h3>
                  {plans.length === 0 ? (
                    <p className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-center text-sm text-[#64748B]">
                      {isAr ? 'لا توجد باقات متاحة حالياً.' : 'No plans available at the moment.'}
                    </p>
                  ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {plans.map((p) => (
                        <div key={p.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
                          <h4 className="text-lg font-extrabold text-[#172536]">
                            {isAr ? p.nameAr : p.nameEn}
                          </h4>
                          <p className="mt-2 tabular-nums text-2xl font-extrabold text-[#064A9B]">
                            {p.monthlyPriceSar} <span className="text-xs font-semibold text-[#64748B]">SAR / {isAr ? 'شهر' : 'mo'}</span>
                          </p>
                          <p className="mt-2 text-xs font-medium text-[#475569]">
                            {isAr
                              ? `تشمل ${p.includedShipments} شحنة`
                              : `Includes ${p.includedShipments} shipments`}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <AccreditationsAndFooter />
    </div>
  );
}
