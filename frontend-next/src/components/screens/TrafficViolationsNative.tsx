'use client';

import React, { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

export default function TrafficViolationsNative() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [notice, setNotice] = useState<string | null>(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['traffic-violations', page, limit, search],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/violations?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: string }) =>
      apiRequest(`/api/violations/${id}/resolve`, {
        method: 'PUT',
        body: JSON.stringify({ resolution: decision, status: decision }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['traffic-violations'] });
      setNotice('تم تحديث حالة المخالفة وتسجيل القرار في سجل التدقيق.');
    },
  });

  const reconcileMutation = useMutation({
    mutationFn: () => apiRequest('/api/violations/reconcile', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['traffic-violations'] });
      setNotice('تمت إعادة مطابقة المخالفات المرورية مع سجلات العهدة بنجاح.');
    },
  });

  const violations: any[] = data?.violations || data?.items || [];
  const filtered = violations.filter((v) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      String(v.driver_name || v.driver_id || '').toLowerCase().includes(q) ||
      String(v.vehicle_plate || '').toLowerCase().includes(q) ||
      String(v.violation_number || v.id || '').toLowerCase().includes(q)
    );
  });

  const totalAmount = violations.reduce((s, v) => s + Number(v.amount_sar || v.fine_amount || 0), 0);
  const disputedCount = violations.filter((v) => String(v.status || '').includes('DISPUTE')).length;
  const deductedCount = violations.filter((v) => String(v.status || '').includes('DEDUCT') || v.status === 'SETTLED').length;

  return (
    <AppShell
      pageTitle="المخالفات المرورية وإيفاء"
      pageSubtitle="ربط المخالفات تلقائياً بسجل العهدة الفعلي ومعالجة اعتراضات السائقين"
      headerActions={
        <button
          type="button"
          disabled={reconcileMutation.isPending}
          onClick={() => reconcileMutation.mutate()}
          className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">sync</span>
          مطابقة مع سجلات العهدة
        </button>
      }
    >
      <div className="space-y-6">
        {notice && (
          <div className="p-3.5 rounded-2xl bg-[#F3E8FF] border border-[#D8B4FE] text-[#5B21B6] text-xs font-bold flex items-center justify-between">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">✕</button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="إجمالي المخالفات" value={violations.length} icon="warning" />
          <KpiCard
            title="إجمالي الغرامات"
            value={totalAmount.toLocaleString()}
            unit="ر.س"
            icon="payments"
            iconBg="bg-red-50"
            iconColor="text-red-600"
          />
          <KpiCard
            title="تحت الاعتراض"
            value={disputedCount}
            icon="gavel"
            iconBg="bg-amber-50"
            iconColor="text-amber-600"
          />
          <KpiCard
            title="مسددة / مخصومة"
            value={deductedCount}
            icon="check_circle"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-[#111827]">سجل المخالفات المرورية ({filtered.length})</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="بحث برقم المخالفة أو السائق أو اللوحة..."
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs w-72 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#F1F0F5] text-[#6B7280]">
                  <th className="py-3 px-3 font-bold">رقم المخالفة</th>
                  <th className="py-3 px-3 font-bold">السائق المسؤول</th>
                  <th className="py-3 px-3 font-bold">اللوحة</th>
                  <th className="py-3 px-3 font-bold">الوصف</th>
                  <th className="py-3 px-3 font-bold">المبلغ</th>
                  <th className="py-3 px-3 font-bold">الحالة</th>
                  <th className="py-3 px-3 font-bold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F3FA]">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#6B7280]">جاري تحميل المخالفات...</td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#6B7280]">لا توجد مخالفات مسجلة حالياً.</td>
                  </tr>
                ) : (
                  filtered.map((v) => (
                    <tr key={v.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-3 px-3 font-mono font-bold text-[#7C3AED]">{v.violation_number || v.id}</td>
                      <td className="py-3 px-3 font-bold text-[#111827]">{v.driver_name || v.driver_id || 'غير محدد'}</td>
                      <td className="py-3 px-3 font-semibold">{v.vehicle_plate || '—'}</td>
                      <td className="py-3 px-3 text-[#4B5563]">{v.description || v.violation_type || 'مخالفة مرورية'}</td>
                      <td className="py-3 px-3 font-mono font-extrabold text-red-600">
                        {Number(v.amount_sar || v.fine_amount || 0).toLocaleString()} ر.س
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-[11px]">
                          {v.status_label || v.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => resolveMutation.mutate({ id: v.id, decision: 'APPROVED_FOR_DEDUCTION' })}
                          className="px-2.5 py-1 rounded-lg bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#6D28D9] font-bold cursor-pointer"
                        >
                          اعتماد الخصم
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveMutation.mutate({ id: v.id, decision: 'WAIVED' })}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                        >
                          إعفاء
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            meta={data?.meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={isFetching}
            label="مخالفة"
          />
        </div>
      </div>
    </AppShell>
  );
}
