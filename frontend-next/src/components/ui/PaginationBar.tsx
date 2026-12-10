'use client';

import React from 'react';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface PaginationBarProps {
  meta?: PaginationMeta | null;
  page: number;
  limit: number;
  onPageChange: (nextPage: number) => void;
  onLimitChange?: (nextLimit: number) => void;
  isFetching?: boolean;
  pageSizeOptions?: number[];
  label?: string;
}

export function PaginationBar({
  meta,
  page,
  limit,
  onPageChange,
  onLimitChange,
  isFetching = false,
  pageSizeOptions = [6, 10, 20, 50],
  label = 'سجل',
}: PaginationBarProps) {
  const total = meta?.total ?? 0;
  const totalPages = Math.max(1, meta?.totalPages ?? Math.ceil(total / Math.max(1, limit)));
  const currentPage = Math.min(Math.max(1, meta?.page ?? page), totalPages);
  const hasPrev = meta?.hasPrev ?? currentPage > 1;
  const hasNext = meta?.hasNext ?? currentPage < totalPages;

  const from = total === 0 ? 0 : (currentPage - 1) * limit + 1;
  const to = Math.min(total, currentPage * limit);

  // Build compact page number list (e.g. 1 ... 4 5 6 ... 12)
  const pages: Array<number | 'ellipsis'> = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push('ellipsis');
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (currentPage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
  }

  return (
    <div
      dir="rtl"
      className="flex flex-wrap items-center justify-between gap-3 pt-4 mt-4 border-t border-[#F1F0F5] text-xs"
    >
      {/* Left / Info + Page Size */}
      <div className="flex flex-wrap items-center gap-3 text-[#6B7280]">
        <span className="font-semibold">
          عرض <strong className="text-[#111827] font-mono">{from}</strong> –{' '}
          <strong className="text-[#111827] font-mono">{to}</strong> من أصل{' '}
          <strong className="text-[#7C3AED] font-mono">{total}</strong> {label}
        </span>

        {onLimitChange && (
          <label className="flex items-center gap-1.5">
            <span>لكل صفحة:</span>
            <select
              value={limit}
              onChange={(e) => {
                onLimitChange(Number(e.target.value));
                onPageChange(1);
              }}
              className="px-2 py-1 rounded-lg border border-[#E5E2F0] bg-white font-mono font-bold text-[#111827] focus:outline-none focus:border-[#7C3AED] cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}

        {isFetching && (
          <span className="text-[#7C3AED] font-bold animate-pulse">جاري التحديث...</span>
        )}
      </div>

      {/* Right / Page Controls */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={!hasPrev || isFetching}
          onClick={() => onPageChange(currentPage - 1)}
          className="px-2.5 py-1.5 rounded-lg border border-[#E5E2F0] bg-white hover:bg-[#F3E8FF] text-[#374151] hover:text-[#6D28D9] font-bold disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1 cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-sm">chevron_right</span>
          السابق
        </button>

        {pages.map((item, idx) =>
          item === 'ellipsis' ? (
            <span key={`e-${idx}`} className="px-1.5 text-[#9CA3AF] font-bold">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={`min-w-8 h-8 px-2 rounded-lg font-mono font-bold transition-colors cursor-pointer ${
                item === currentPage
                  ? 'bg-[#7C3AED] text-white shadow-xs'
                  : 'bg-white border border-[#E5E2F0] text-[#374151] hover:bg-[#F3E8FF] hover:text-[#6D28D9]'
              }`}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={!hasNext || isFetching}
          onClick={() => onPageChange(currentPage + 1)}
          className="px-2.5 py-1.5 rounded-lg border border-[#E5E2F0] bg-white hover:bg-[#F3E8FF] text-[#374151] hover:text-[#6D28D9] font-bold disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1 cursor-pointer transition-colors"
        >
          التالي
          <span className="material-symbols-outlined text-sm">chevron_left</span>
        </button>
      </div>
    </div>
  );
}
