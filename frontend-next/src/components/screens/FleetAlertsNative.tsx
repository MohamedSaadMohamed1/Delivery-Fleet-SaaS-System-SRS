'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import { AppShell } from '../ui/AppShell';
import { PaginationBar } from '../ui/PaginationBar';

export default function FleetAlertsNative() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'ALL' | 'CRITICAL' | 'WARNING' | 'INFO'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['compliance-alerts', page, limit, filter, search],
    queryFn: () => {
      const sp = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        severity: filter,
      });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/compliance/alerts?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const recheckMutation = useMutation({
    mutationFn: () => apiRequest('/api/compliance/run-check', { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['compliance-alerts'] }),
  });

  const alerts: any[] = data?.alerts || [];
  const summary = data?.summary;
  const totalAll = summary?.total ?? alerts.length;
  const crit = summary?.critical ?? alerts.filter((a) => a.severity === 'CRITICAL').length;
  const warn = summary?.warning ?? alerts.filter((a) => a.severity === 'WARNING').length;
  const info = summary?.info ?? alerts.filter((a) => a.severity === 'INFO').length;
  const visible = alerts;

  return (
    <AppShell
      pageTitle="مركز تنبيهات انتهاء الوثائق والامتثال (FR-2.3)"
      pageSubtitle="فحص آلي حي ويومي لصلاحية الإقامات ورخص القيادة والوثائق الناقصة على مستوى شركتك"
      headerActions={
        <button
          type="button"
          disabled={recheckMutation.isPending}
          onClick={() => recheckMutation.mutate()}
          className="px-3.5 py-2 rounded-xl text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)' }}
        >
          <span className="material-symbols-outlined text-sm">refresh</span>
          <span>{recheckMutation.isPending ? 'جاري الفحص...' : 'تشغيل فحص فوري'}</span>
        </button>
      }
    >
      <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.05)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['ALL', `الكل (${totalAll})`],
              ['CRITICAL', `حرج (${crit})`],
              ['WARNING', `تحذير <30 يوم (${warn})`],
              ['INFO', `متابعة ووثائق ناقصة (${info})`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setFilter(k);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                filter === k
                  ? 'text-white'
                  : 'bg-[#F8F7FC] text-[#6B7280] border border-[#F1F0F5]'
              }`}
              style={filter === k ? { background: 'linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)' } : undefined}
            >
              {label}
            </button>
          ))}
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="بحث في التنبيهات..."
            className="px-3 py-1.5 rounded-xl border border-[#E5E2F0] text-xs w-52 focus:outline-none focus:border-[#7C3AED]"
          />
        </div>
        <Link
          href="/drivers-affairs"
          className="text-xs font-bold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
        >
          <span>إدارة وثائق السائقين</span>
          <span className="material-symbols-outlined text-sm">arrow_back</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-12 text-center text-xs text-[#6B7280]">
          جاري فحص سجل الامتثال...
        </div>
      ) : visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-12 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-4xl">verified_user</span>
          </div>
          <h2 className="text-base font-extrabold text-[#111827]">لا توجد تنبيهات ضمن هذا التصنيف</h2>
          <p className="text-xs text-[#6B7280]">جميع الوثائق المفحوصة ضمن حالة آمنة.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((a) => (
            <div
              key={a.id}
              className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${
                a.severity === 'CRITICAL'
                  ? 'bg-rose-50/50 border-rose-200'
                  : a.severity === 'WARNING'
                    ? 'bg-amber-50/50 border-amber-200'
                    : 'bg-white border-[#F1F0F5]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      a.severity === 'CRITICAL'
                        ? 'bg-rose-600 text-white'
                        : a.severity === 'WARNING'
                          ? 'bg-amber-500 text-white'
                          : 'bg-[#EDE9FE] text-[#7C3AED]'
                    }`}
                  >
                    {a.badge || a.severity}
                  </span>
                  <span className="text-sm font-extrabold text-[#111827]">{a.title}</span>
                </div>
                <p className="text-xs text-[#6B7280]">{a.detail}</p>
              </div>
              <Link
                href="/drivers-affairs"
                className="px-3.5 py-2 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                <span className="material-symbols-outlined text-sm">upload_file</span>
                <span>رفع / تحديث الوثيقة</span>
              </Link>
            </div>
          ))}
          <div className="bg-white rounded-2xl border border-[#F1F0F5] px-5 pb-4">
            <PaginationBar
              meta={data?.meta}
              page={page}
              limit={limit}
              onPageChange={setPage}
              onLimitChange={setLimit}
              isFetching={isFetching}
              label="تنبيه"
            />
          </div>
        </div>
      )}
    </AppShell>
  );
}
