'use client';

import React, { useState } from 'react';

export interface ChartPoint {
  label: string;
  value: number;
}

export function SimpleLineChart({
  data,
  emptyLabel,
}: {
  data: ChartPoint[];
  emptyLabel: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
        {emptyLabel}
      </div>
    );
  }

  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const width = 520;
  const height = 180;
  const pad = 24;
  const stepX = data.length > 1 ? (width - pad * 2) / (data.length - 1) : 0;

  const points = data.map((d, idx) => {
    const x = data.length === 1 ? width / 2 : pad + idx * stepX;
    const y = height - pad - (d.value / maxVal) * (height - pad * 2);
    return { x, y, ...d };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="relative w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full min-w-[320px]">
        <polyline
          fill="none"
          stroke="#0f766e"
          strokeWidth="2.5"
          points={polyline}
        />
        {points.map((p, idx) => (
          <g
            key={p.label}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={p.x} cy={p.y} r={hoveredIdx === idx ? 6 : 4} fill="#0f766e" />
            <text x={p.x} y={height - 6} textAnchor="middle" fontSize="10" fill="#64748b">
              {p.label.slice(5)}
            </text>
          </g>
        ))}
      </svg>
      {hoveredIdx !== null && points[hoveredIdx] ? (
        <div className="mt-1 text-center text-xs font-medium text-slate-700">
          {points[hoveredIdx].label}: {points[hoveredIdx].value}
        </div>
      ) : null}
    </div>
  );
}

export function SimpleBarChart({
  data,
  emptyLabel,
  unit = '',
}: {
  data: ChartPoint[];
  emptyLabel: string;
  unit?: string;
}) {
  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
        {emptyLabel}
      </div>
    );
  }
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="space-y-3">
      {data.map((d) => {
        const pct = Math.max(2, Math.round((d.value / maxVal) * 100));
        return (
          <div key={d.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-700">
              <span className="font-medium">{d.label}</span>
              <span>
                {d.value} {unit}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-teal-700" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const DONUT_COLORS = ['#0f766e', '#0284c7', '#d97706', '#dc2626', '#64748b', '#7c3aed'];

export function SimpleDonutChart({
  data,
  emptyLabel,
}: {
  data: ChartPoint[];
  emptyLabel: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!data.length || total === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
        {emptyLabel}
      </div>
    );
  }

  let cumulative = 0;
  const segments = data.map((d, idx) => {
    const pct = (d.value / total) * 100;
    const start = cumulative;
    cumulative += pct;
    return {
      ...d,
      pct: Math.round(pct),
      color: DONUT_COLORS[idx % DONUT_COLORS.length]!,
      dashArray: `${pct} ${100 - pct}`,
      dashOffset: 25 - start,
    };
  });

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 42 42" className="h-36 w-36 shrink-0">
        <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#f1f5f9" strokeWidth="6" />
        {segments.map((seg) => (
          <circle
            key={seg.label}
            cx="21"
            cy="21"
            r="15.915"
            fill="transparent"
            stroke={seg.color}
            strokeWidth="6"
            strokeDasharray={seg.dashArray}
            strokeDashoffset={seg.dashOffset}
          />
        ))}
      </svg>
      <div className="flex-1 space-y-1.5 text-xs">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              {seg.label}
            </span>
            <span className="font-medium text-slate-700">
              {seg.value} ({seg.pct}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
