'use client';

import React, { useState } from 'react';

interface DataPoint {
  label: string;
  value: number;
}

export function CurvedAreaChart({
  title,
  subtitle,
  points,
  badge = 'آخر 7 أيام',
}: {
  title: string;
  subtitle: string;
  points: DataPoint[];
  badge?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const safePts = points.length > 0 ? points : [{ label: 'اليوم', value: 0 }];
  const maxVal = Math.max(10, ...safePts.map((p) => p.value));

  const coords = safePts.map((p, i) => {
    const x = 40 + i * (570 / Math.max(1, safePts.length - 1));
    const y = 165 - Math.round((p.value / maxVal) * 125);
    return { ...p, x: Math.round(x), y };
  });

  let lineD = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = Math.round((p0.x + p1.x) / 2);
    lineD += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  const areaD = `${lineD} L ${coords[coords.length - 1].x} 175 L ${coords[0].x} 175 Z`;

  return (
    <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.05)] flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#EDE9FE] text-[#7C3AED] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-lg">monitoring</span>
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-[#111827]">{title}</h2>
            <p className="text-[11.5px] text-[#6B7280]">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5 text-[#7C3AED]">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ background: 'linear-gradient(135deg,#8B5CF6,#D946EF)' }}
            />
            <span>النشاط التشغيلي</span>
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[#F3E8FF] text-[#7C3AED]">{badge}</span>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg viewBox="0 0 650 205" className="w-full h-52 min-w-[460px]" role="img" aria-label={title}>
          <defs>
            <linearGradient id="nativeCaiAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#D946EF" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="nativeCaiLineStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#D946EF" />
            </linearGradient>
          </defs>

          <line x1="30" y1="40" x2="625" y2="40" stroke="#F1F0F5" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="30" y1="85" x2="625" y2="85" stroke="#F1F0F5" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="30" y1="130" x2="625" y2="130" stroke="#F1F0F5" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="30" y1="175" x2="625" y2="175" stroke="#E5E2F0" strokeWidth="1" />

          <path d={areaD} fill="url(#nativeCaiAreaFill)" />
          <path d={lineD} fill="none" stroke="url(#nativeCaiLineStroke)" strokeWidth="3" strokeLinecap="round" />

          {coords.map((p, idx) => (
            <g
              key={p.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={hoveredIdx === idx ? 7 : 5}
                fill="#FFFFFF"
                stroke="#8B5CF6"
                strokeWidth="2.5"
              />
              {hoveredIdx === idx && (
                <g>
                  <rect x={p.x - 28} y={p.y - 34} width="56" height="22" rx="6" fill="#111827" />
                  <text x={p.x} y={p.y - 19} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                    {p.value}
                  </text>
                </g>
              )}
              <text x={p.x} y="195" textAnchor="middle" fill="#6B7280" fontSize="11" fontWeight="600">
                {p.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
