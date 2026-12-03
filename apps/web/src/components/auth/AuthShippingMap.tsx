'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Package, Truck } from 'lucide-react';
import { AramexLogo, NaqelLogo, RedBoxLogo, SMSALogo } from '@/components/landing/BrandLogos';
import { useLocale } from '@/components/layout/LocaleProvider';

const NOTIFICATION_STATES = [
  {
    statusAr: 'خرجت الشحنة للتوصيل',
    statusEn: 'Out for delivery',
    cityAr: 'جدة',
    cityEn: 'Jeddah',
    carrier: 'Aramex',
    badgeColor: 'bg-[#38BDF8]/20 text-[#38BDF8]',
    icon: Truck,
  },
  {
    statusAr: 'استلم المندوب الشحنة',
    statusEn: 'Picked up by courier',
    cityAr: 'الرياض',
    cityEn: 'Riyadh',
    carrier: 'SMSA',
    badgeColor: 'bg-[#A78BFA]/20 text-[#A78BFA]',
    icon: Package,
  },
  {
    statusAr: 'تم تسليم الشحنة',
    statusEn: 'Shipment delivered',
    cityAr: 'الدمام',
    cityEn: 'Dammam',
    carrier: 'Naqel',
    badgeColor: 'bg-[#20C879]/20 text-[#4ADE80]',
    icon: CheckCircle2,
  },
];

export function AuthShippingMap() {
  const { locale } = useLocale();
  const isAr = locale === 'ar';
  const [notifIndex, setNotifIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setNotifIndex((prev) => (prev + 1) % NOTIFICATION_STATES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const activeNotif = NOTIFICATION_STATES[notifIndex]!;
  const NotifIcon = activeNotif.icon;

  return (
    <div className="space-y-3 select-none" aria-hidden="true">
      {/* Map Container with Teal Surroundings */}
      <div className="relative w-full overflow-hidden rounded-xl border border-white/15 bg-gradient-to-br from-[#0A2E36] via-[#0D4A54] to-[#0B2239] p-3 shadow-inner">
        {/* Floating Carrier Logo Cards around Map Edges */}
        <div className="resala-anim-float motion-reduce:animate-none absolute top-2.5 start-2.5 z-10 rounded-lg border border-white/25 bg-white/95 px-2 py-1 shadow-md">
          <div className="scale-75 origin-center">
            <AramexLogo />
          </div>
        </div>
        <div className="resala-anim-float-reverse motion-reduce:animate-none absolute top-2.5 end-2.5 z-10 rounded-lg border border-white/25 bg-white/95 px-2 py-1 shadow-md">
          <div className="scale-75 origin-center">
            <SMSALogo />
          </div>
        </div>
        <div className="resala-anim-float-reverse motion-reduce:animate-none absolute bottom-2.5 start-2.5 z-10 rounded-lg border border-white/25 bg-white/95 px-2 py-1 shadow-md">
          <div className="scale-75 origin-center">
            <NaqelLogo />
          </div>
        </div>
        <div className="resala-anim-float motion-reduce:animate-none absolute bottom-2.5 end-2.5 z-10 rounded-lg border border-white/25 bg-white/95 px-2 py-1 shadow-md">
          <div className="scale-75 origin-center">
            <RedBoxLogo />
          </div>
        </div>

        {/* Saudi Arabia SVG Map (Light White Fill) */}
        <svg
          viewBox="0 0 440 280"
          fill="none"
          className="relative z-0 mx-auto h-auto w-full max-h-[225px]"
          role="img"
          aria-label={isAr ? 'خريطة شبكة الشحن في المملكة العربية السعودية' : 'Saudi Arabia Shipping Network Map'}
        >
          {/* Saudi Arabia Geographic Silhouette - Light White */}
          <path
            d="M 88 48 L 106 38 L 128 34 L 154 44 L 182 40 L 214 48 L 246 62 L 278 78 L 306 96 L 330 112 L 348 124 L 366 138 L 378 164 L 364 192 L 332 206 L 292 218 L 252 228 L 216 238 L 186 246 L 166 234 L 152 212 L 138 190 L 124 166 L 112 142 L 100 116 L 86 90 L 76 66 Z"
            fill="#F8FAFC"
            fillOpacity="0.95"
            stroke="#5EEAD4"
            strokeOpacity="0.85"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />

          {/* Curved Dashed Shipping Routes */}
          {/* Riyadh -> Jeddah */}
          <path
            d="M 244 134 Q 186 146, 128 162"
            stroke="#064A9B"
            strokeWidth="1.75"
            strokeDasharray="5 5"
            className="resala-anim-dash motion-reduce:animate-none"
          />
          {/* Riyadh -> Dammam */}
          <path
            d="M 244 134 Q 286 118, 324 114"
            stroke="#16A36A"
            strokeWidth="1.75"
            strokeDasharray="5 5"
            className="resala-anim-dash motion-reduce:animate-none"
          />
          {/* Riyadh -> Buraidah -> Hail -> Tabuk */}
          <path
            d="M 244 134 Q 214 112, 198 100 Q 178 86, 166 78 Q 134 74, 102 74"
            stroke="#EF4444"
            strokeOpacity="0.85"
            strokeWidth="1.6"
            strokeDasharray="4 5"
            className="resala-anim-dash motion-reduce:animate-none"
          />
          {/* Riyadh -> Abha */}
          <path
            d="M 244 134 Q 212 184, 178 218"
            stroke="#064A9B"
            strokeOpacity="0.8"
            strokeWidth="1.5"
            strokeDasharray="4 5"
            className="resala-anim-dash motion-reduce:animate-none"
          />
          {/* Jeddah -> Makkah & Madinah */}
          <path
            d="M 128 162 Q 124 138, 134 118"
            stroke="#16A36A"
            strokeOpacity="0.85"
            strokeWidth="1.5"
            strokeDasharray="3 4"
          />

          {/* Moving Light Dots (Blue, Green, Red) */}
          <circle r="3.5" fill="#064A9B">
            <animateMotion dur="3.4s" repeatCount="indefinite" path="M 244 134 Q 186 146, 128 162" />
          </circle>
          <circle r="3.5" fill="#16A36A">
            <animateMotion dur="2.8s" repeatCount="indefinite" path="M 244 134 Q 286 118, 324 114" />
          </circle>
          <circle r="3.4" fill="#EF4444">
            <animateMotion dur="4.2s" repeatCount="indefinite" path="M 244 134 Q 214 112, 198 100 Q 178 86, 166 78 Q 134 74, 102 74" />
          </circle>
          <circle r="3.2" fill="#EF4444">
            <animateMotion dur="3.6s" repeatCount="indefinite" path="M 244 134 Q 212 184, 178 218" />
          </circle>

          {/* Major Hub: Riyadh */}
          <circle cx="244" cy="134" r="12" fill="#635BFF" fillOpacity="0.22" className="resala-anim-pulse motion-reduce:animate-none" />
          <circle cx="244" cy="134" r="5" fill="#635BFF" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="244" y="153" textAnchor="middle" fill="#0F172A" stroke="#F8FAFC" strokeWidth="3" paintOrder="stroke" fontSize="11" fontWeight="800">
            {isAr ? 'الرياض' : 'Riyadh'}
          </text>

          {/* Major Hub: Jeddah */}
          <circle cx="128" cy="162" r="9" fill="#064A9B" fillOpacity="0.2" className="resala-anim-pulse motion-reduce:animate-none" />
          <circle cx="128" cy="162" r="4" fill="#064A9B" stroke="#FFFFFF" strokeWidth="1.2" />
          <text x="114" y="178" textAnchor="middle" fill="#0F172A" stroke="#F8FAFC" strokeWidth="3" paintOrder="stroke" fontSize="10.5" fontWeight="700">
            {isAr ? 'جدة' : 'Jeddah'}
          </text>

          {/* Major Hub: Dammam */}
          <circle cx="324" cy="114" r="9" fill="#16A36A" fillOpacity="0.2" className="resala-anim-pulse motion-reduce:animate-none" />
          <circle cx="324" cy="114" r="4" fill="#16A36A" stroke="#FFFFFF" strokeWidth="1.2" />
          <text x="322" y="102" textAnchor="middle" fill="#0F172A" stroke="#F8FAFC" strokeWidth="3" paintOrder="stroke" fontSize="10.5" fontWeight="700">
            {isAr ? 'الدمام' : 'Dammam'}
          </text>

          {/* Buraidah */}
          <circle cx="198" cy="100" r="3" fill="#EF4444" />
          <text x="218" y="96" textAnchor="middle" fill="#0F172A" stroke="#F8FAFC" strokeWidth="2.5" paintOrder="stroke" fontSize="9.5" fontWeight="700">
            {isAr ? 'بريدة' : 'Buraidah'}
          </text>

          {/* Hail */}
          <circle cx="166" cy="78" r="3" fill="#EF4444" />
          <text x="166" y="67" textAnchor="middle" fill="#0F172A" stroke="#F8FAFC" strokeWidth="2.5" paintOrder="stroke" fontSize="9.5" fontWeight="700">
            {isAr ? 'حائل' : 'Hail'}
          </text>

          {/* Makkah */}
          <circle cx="144" cy="172" r="3" fill="#064A9B" />
          <text x="163" y="185" textAnchor="middle" fill="#0F172A" stroke="#F8FAFC" strokeWidth="2.5" paintOrder="stroke" fontSize="9.5" fontWeight="700">
            {isAr ? 'مكة' : 'Makkah'}
          </text>

          {/* Madinah */}
          <circle cx="134" cy="118" r="3" fill="#16A36A" />
          <text x="156" y="114" textAnchor="middle" fill="#0F172A" stroke="#F8FAFC" strokeWidth="2.5" paintOrder="stroke" fontSize="9.5" fontWeight="700">
            {isAr ? 'المدينة' : 'Madinah'}
          </text>

          {/* Tabuk */}
          <circle cx="102" cy="74" r="3" fill="#EF4444" />
          <text x="102" y="63" textAnchor="middle" fill="#0F172A" stroke="#F8FAFC" strokeWidth="2.5" paintOrder="stroke" fontSize="9.5" fontWeight="700">
            {isAr ? 'تبوك' : 'Tabuk'}
          </text>

          {/* Abha */}
          <circle cx="178" cy="218" r="3" fill="#064A9B" />
          <text x="178" y="234" textAnchor="middle" fill="#0F172A" stroke="#F8FAFC" strokeWidth="2.5" paintOrder="stroke" fontSize="9.5" fontWeight="700">
            {isAr ? 'أبها' : 'Abha'}
          </text>
        </svg>
      </div>

      {/* Cycling Shipment Notification Card (Visual Simulation) */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101828]/90 px-3.5 py-2.5 text-white transition-all duration-300">
        <div className="flex items-center gap-2.5">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${activeNotif.badgeColor}`}>
            <NotifIcon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold text-white">
              {isAr ? activeNotif.statusAr : activeNotif.statusEn}
            </p>
            <p className="text-[11px] text-[#98A2B3]">
              {activeNotif.carrier} • {isAr ? activeNotif.cityAr : activeNotif.cityEn}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-medium text-[#98A2B3]">
          <MapPin className="h-3 w-3 text-[#20C879]" />
          {isAr ? 'محاكاة بصرية' : 'Preview'}
        </span>
      </div>
    </div>
  );
}
