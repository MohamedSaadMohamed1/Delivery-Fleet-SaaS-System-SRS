'use client';

import React from 'react';

interface KpiCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: string;
  iconBg?: string;
  iconColor?: string;
  footerLeft?: string;
  footerBadge?: string;
  footerBadgeClass?: string;
}

export function KpiCard({
  title,
  value,
  unit,
  icon,
  iconBg = 'bg-[#EDE9FE]',
  iconColor = 'text-[#7C3AED]',
  footerLeft,
  footerBadge,
  footerBadgeClass = 'bg-[#F3E8FF] text-[#7C3AED]',
}: KpiCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.05)] hover:border-[#E9D5FF] hover:shadow-[0_12px_28px_-6px_rgba(139,92,246,0.12)] transition-all flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#6B7280]">{title}</span>
        <span className={`w-9 h-9 rounded-xl ${iconBg} ${iconColor} flex items-center justify-center shrink-0`}>
          <span className="material-symbols-outlined text-lg">{icon}</span>
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-metric-display text-3xl font-extrabold text-[#111827] tracking-tight">
          {value}
        </span>
        {unit && <span className="text-xs font-semibold text-[#6B7280]">{unit}</span>}
      </div>
      {(footerLeft || footerBadge) && (
        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#F1F0F5] text-[11.5px]">
          <span className="text-[#6B7280] font-semibold">{footerLeft}</span>
          {footerBadge && (
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${footerBadgeClass}`}>
              {footerBadge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
