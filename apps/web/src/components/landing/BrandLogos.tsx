import React from 'react';

export function SallaLogo({ className = 'h-6' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-bold text-[#172536] ${className}`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[#172536]" aria-hidden="true">
        <path d="M12 2L4 6v6c0 5.5 3.4 10.6 8 12 4.6-1.4 8-6.5 8-12V6l-8-4zm0 2.2l6 3v4.8c0 4.4-2.6 8.5-6 9.8-3.4-1.3-6-5.4-6-9.8V7.2l6-3z" />
      </svg>
      <span className="text-lg tracking-tight">Salla</span>
    </span>
  );
}

export function ZidLogo({ className = 'h-6' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-bold text-[#172536] ${className}`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="#172536" strokeWidth="2.2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <path d="M8 8h8l-8 8h8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-lg tracking-tight">zid</span>
    </span>
  );
}

export function ShopifyLogo({ className = 'h-6' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-bold text-[#172536] ${className}`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[#172536]" aria-hidden="true">
        <path d="M19.5 7.5L17 7l-1-3h-2.5c-.3-1.2-1.4-2-2.5-2S8.8 2.8 8.5 4H6L5 7l-2.5.5L4 21h16l-.5-13.5zM11 3.5c.6 0 1 .4 1 .5h-2c0-.1.4-.5 1-.5zm-1.5 7c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5h-3z" />
      </svg>
      <span className="text-lg tracking-tight">shopify</span>
    </span>
  );
}

export function DHLLogo({ className = 'h-6' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center font-black italic tracking-wider text-[#172536] ${className}`}>
      <span className="border-y-2 border-[#172536] px-1.5 py-0.5 text-base leading-none">DHL</span>
    </span>
  );
}

export function SMSALogo({ className = 'h-6' }: { className?: string }) {
  return (
    <span className={`inline-flex flex-col items-center leading-none text-[#172536] ${className}`}>
      <span className="text-base font-black tracking-tight">smsa</span>
      <span className="text-[9px] font-semibold text-[#64748B]">سمسا</span>
    </span>
  );
}

export function SPLLogo({ className = 'h-6' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 font-black text-[#172536] ${className}`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[#172536]" aria-hidden="true">
        <path d="M3 12l18-7-7 18-2.5-8.5L3 12z" />
      </svg>
      <span className="text-lg tracking-tight">SPL</span>
    </span>
  );
}

export function SaudiEmblemIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="16" cy="16" r="13" className="stroke-[#064A9B]" />
      <path d="M16 7v12M12 11c2-1 6-1 8 0M10 21l12-6M22 21l-12-6" strokeLinecap="round" className="stroke-[#064A9B]" />
    </svg>
  );
}

export function AramexLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 font-black text-[#EA580C]">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="4" fill="#EA580C" />
        <path d="M7 14l4-5 3 3.5L17 9" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-base tracking-tight">aramex</span>
    </span>
  );
}

export function RedBoxLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 font-extrabold text-[#DC2626]">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" fill="#DC2626" />
        <path d="M3 7l9 5 9-5M12 12v10" stroke="#FFFFFF" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <span className="text-sm font-black tracking-tight">RedBox</span>
    </span>
  );
}

export function NaqelLogo() {
  return (
    <span className="inline-flex items-center gap-1.5 font-extrabold text-[#1E3A8A]">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
        <rect x="2" y="3" width="20" height="18" rx="4" fill="#1E3A8A" />
        <path d="M7 16V8l10 8V8" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-sm font-black tracking-tight">NAQEL</span>
    </span>
  );
}
