'use client';

import React from 'react';

interface MockupBrandOverlayProps {
  showDashboardTitle?: boolean;
}

export function MockupBrandOverlay({
  showDashboardTitle = true,
}: MockupBrandOverlayProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-20"
      dir="rtl"
    >
      {/* Cover and replace the original SHAHNATI logo */}
      <div
        className="absolute flex flex-col items-center justify-center overflow-hidden bg-white text-center"
        style={{
          top: '3.5%',
          right: '6.8%',
          width: '18.5%',
          height: '9%',
          borderRadius: '3px',
        }}
      >
        <span
          className="block whitespace-nowrap font-extrabold leading-tight text-[#172536]"
          style={{ fontSize: 'clamp(6px, 1vw, 12px)' }}
        >
          شحنتي
        </span>

        <span
          className="block whitespace-nowrap font-bold leading-tight tracking-[0.12em] text-[#064A9B]"
          style={{ fontSize: 'clamp(4px, 0.55vw, 7px)' }}
        >
          SHAHNATI
        </span>
      </div>

      {/* Cover and replace the original dashboard title */}
      {showDashboardTitle && (
        <div
          className="absolute flex items-center justify-center overflow-hidden bg-[#F8FAFC] px-1 text-center"
          style={{
            top: '11.5%',
            right: '21.5%',
            width: '28%',
            minHeight: '6%',
            borderRadius: '2px',
          }}
        >
          <span
            className="whitespace-nowrap font-bold leading-tight text-[#172536]"
            style={{ fontSize: 'clamp(6px, 0.85vw, 11px)' }}
          >
            لوحة التحكم - شحنتي
          </span>
        </div>
      )}
    </div>
  );
}
