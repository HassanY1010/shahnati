'use client';

import React from 'react';

export function AuthLogisticsMap() {
  return (
    <div className="pointer-events-none relative w-full select-none overflow-hidden" aria-hidden="true">
      <svg
        viewBox="0 0 420 180"
        fill="none"
        className="h-auto w-full opacity-85"
        role="img"
        aria-label="Logistics Network Map"
      >
        {/* Subtle Dotted World / Regional Grid Silhouette */}
        <g fill="#A78BFA" fillOpacity="0.22">
          {/* North America / West */}
          <circle cx="48" cy="48" r="1.6" />
          <circle cx="62" cy="44" r="1.6" />
          <circle cx="76" cy="52" r="1.6" />
          <circle cx="56" cy="64" r="1.6" />
          <circle cx="72" cy="68" r="1.6" />
          <circle cx="88" cy="60" r="1.6" />
          <circle cx="64" cy="82" r="1.6" />
          <circle cx="80" cy="84" r="1.6" />
          <circle cx="92" cy="108" r="1.6" />
          <circle cx="104" cy="122" r="1.6" />
          <circle cx="96" cy="136" r="1.6" />

          {/* Europe & MENA / Central */}
          <circle cx="176" cy="38" r="1.6" />
          <circle cx="192" cy="36" r="1.6" />
          <circle cx="208" cy="42" r="1.6" />
          <circle cx="184" cy="52" r="1.6" />
          <circle cx="200" cy="54" r="1.6" />
          <circle cx="216" cy="56" r="1.6" />
          <circle cx="190" cy="74" r="1.6" />
          <circle cx="206" cy="78" r="1.6" />
          <circle cx="222" cy="82" r="1.6" />
          <circle cx="238" cy="86" r="1.6" />
          <circle cx="252" cy="90" r="1.6" />
          <circle cx="202" cy="98" r="1.6" />
          <circle cx="218" cy="106" r="1.6" />
          <circle cx="212" cy="124" r="1.6" />
          <circle cx="226" cy="136" r="1.6" />

          {/* Asia & East */}
          <circle cx="272" cy="48" r="1.6" />
          <circle cx="288" cy="44" r="1.6" />
          <circle cx="304" cy="50" r="1.6" />
          <circle cx="320" cy="56" r="1.6" />
          <circle cx="336" cy="62" r="1.6" />
          <circle cx="284" cy="66" r="1.6" />
          <circle cx="300" cy="70" r="1.6" />
          <circle cx="316" cy="74" r="1.6" />
          <circle cx="332" cy="80" r="1.6" />
          <circle cx="348" cy="84" r="1.6" />
          <circle cx="310" cy="96" r="1.6" />
          <circle cx="328" cy="102" r="1.6" />
          <circle cx="348" cy="130" r="1.6" />
          <circle cx="364" cy="136" r="1.6" />
        </g>

        {/* Connecting Shipping Route Arcs */}
        <path
          d="M 88 60 Q 150 25, 222 82"
          stroke="url(#map-arc-1)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M 222 82 Q 275 50, 332 80"
          stroke="url(#map-arc-2)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <path
          d="M 206 78 Q 225 96, 252 90"
          stroke="#16A36A"
          strokeWidth="1.75"
          strokeDasharray="3 3"
        />

        {/* Active Hub Nodes */}
        {/* West Hub */}
        <circle cx="88" cy="60" r="4" fill="#635BFF" fillOpacity="0.3" />
        <circle cx="88" cy="60" r="2.2" fill="#A78BFA" />

        {/* Central / KSA Hub */}
        <circle cx="222" cy="82" r="7" fill="#635BFF" fillOpacity="0.25" />
        <circle cx="222" cy="82" r="3.5" fill="#635BFF" stroke="#FFFFFF" strokeWidth="1.2" />

        {/* Regional Hub */}
        <circle cx="252" cy="90" r="5" fill="#16A36A" fillOpacity="0.25" />
        <circle cx="252" cy="90" r="2.5" fill="#4ADE80" />

        {/* East Hub */}
        <circle cx="332" cy="80" r="4" fill="#A78BFA" fillOpacity="0.28" />
        <circle cx="332" cy="80" r="2.2" fill="#A78BFA" />

        <defs>
          <linearGradient id="map-arc-1" x1="88" y1="60" x2="222" y2="82" gradientUnits="userSpaceOnUse">
            <stop stopColor="#A78BFA" stopOpacity="0.4" />
            <stop offset="1" stopColor="#635BFF" />
          </linearGradient>
          <linearGradient id="map-arc-2" x1="222" y1="82" x2="332" y2="80" gradientUnits="userSpaceOnUse">
            <stop stopColor="#635BFF" />
            <stop offset="1" stopColor="#4ADE80" stopOpacity="0.7" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
