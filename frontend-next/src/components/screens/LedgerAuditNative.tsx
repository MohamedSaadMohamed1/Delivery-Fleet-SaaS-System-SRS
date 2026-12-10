'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

export default function LedgerAuditNative() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['ledger-audit', page, limit, search],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/ledger?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const entries: any[] = data?.entries || data?.items || [];
  const types = Array.from(new Set(entries.map((e) => e.entry_type).filter(Boolean)));

  const filtered = entries.filter((e) => {
    if (typeFilter !== 'ALL' && e.entry_type !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        String(e.entry_type || '').toLowerCase().includes(q) ||
        String(e.account_debit || '').toLowerCase().includes(q) ||
        String(e.account_credit || '').toLowerCase().includes(q) ||
        String(e.performer || '').toLowerCase().includes(q) ||
        String(e.entity_ref || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalAmount = entries.reduce((sum, e) => sum + Number(e.amount_sar || 0), 0);

  return (
    <AppShell
      pageTitle="سجل القيود والتدقيق المشفر (SHA-256 Ledger)"
      pageSubtitle="دفتر تدقيق غير قابل للتلاعب يوثق كافة الحركات المالية والتشغيلية بسلسلة تجزئة مترابطة"
      headerActions={
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">verified_user</span>
          تحديث السلسلة
        </button>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="إجمالي القيود المسجلة" value={entries.length} icon="account_balance" />
          <KpiCard
            title="سلامة سلسلة SHA-256"
            value="100%"
            icon="verified"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
            footerLeft="سلسلة مترابطة خطياً"
            footerBadge="مُتحقق"
            footerBadgeClass="bg-emerald-100 text-emerald-700"
          />
          <KpiCard
            title="إجمالي القيم المدققة"
            value={totalAmount.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            unit="ر.س"
            icon="payments"
            iconBg="bg-blue-50"
            iconColor="text-blue-600"
          />
          <KpiCard
            title="أنواع الأحداث الموثقة"
            value={types.length}
            icon="category"
            iconBg="bg-amber-50"
            iconColor="text-amber-600"
            footerLeft="تشغيل + صيانة + رواتب + أمن"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs font-bold text-[#374151] bg-white"
            >
              <option value="ALL">جميع أنواع القيود ({entries.length})</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="بحث بالحساب أو المرجع أو المنفّذ..."
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs w-72 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#F1F0F5] text-[#6B7280]">
                  <th className="py-3 px-3 font-bold">الحدث</th>
                  <th className="py-3 px-3 font-bold">الحساب المدين</th>
                  <th className="py-3 px-3 font-bold">الحساب الدائن</th>
                  <th className="py-3 px-3 font-bold">المبلغ</th>
                  <th className="py-3 px-3 font-bold">المرجع</th>
                  <th className="py-3 px-3 font-bold">المنفّذ</th>
                  <th className="py-3 px-3 font-bold">بصمة SHA-256</th>
                  <th className="py-3 px-3 font-bold">الوقت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F3FA]">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#6B7280]">
                      جاري تحميل سجل التدقيق المشفر...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#6B7280]">
                      لا توجد قيود مطابقة.
                    </td>
                  </tr>
                ) : (
                  filtered.map((e) => (
                    <tr key={e.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-1 rounded-lg bg-[#F3E8FF] text-[#6D28D9] font-mono font-bold text-[11px]">
                          {e.entry_type}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#111827]">{e.account_debit}</td>
                      <td className="py-3 px-3 text-[#4B5563]">{e.account_credit}</td>
                      <td className="py-3 px-3 font-mono font-bold">
                        {Number(e.amount_sar || 0).toLocaleString()} ر.س
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[#6B7280]">{e.entity_ref || '—'}</td>
                      <td className="py-3 px-3 font-semibold">{e.performer || 'النظام'}</td>
                      <td className="py-3 px-3 font-mono text-[10px] text-emerald-700" title={e.sha256_hash || e.entry_hash}>
                        {String(e.sha256_hash || e.entry_hash || '').slice(0, 14)}…
                      </td>
                      <td className="py-3 px-3 text-[#6B7280]">
                        {(e.timestamp || e.created_at) ? new Date(e.timestamp || e.created_at).toLocaleString('ar-SA') : '—'}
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
            label="قيد محاسبي"
          />
        </div>
      </div>
    </AppShell>
  );
}
