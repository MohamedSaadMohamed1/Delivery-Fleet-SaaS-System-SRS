'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

function getPreviousMonthIso(): string {
  const now = new Date();
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getCurrentMonthIso(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export default function PayrollWpsNative() {
  const queryClient = useQueryClient();
  const prevMonthDefault = useMemo(() => getPreviousMonthIso(), []);
  const currMonthDefault = useMemo(() => getCurrentMonthIso(), []);

  const [search, setSearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Async Background Export Job Controls (defaults to Previous Month!)
  const [exportPeriod, setExportPeriod] = useState(prevMonthDefault);
  const [exportFormat, setExportFormat] = useState<'XLSX' | 'SIF' | 'CSV'>('XLSX');
  const [activeJob, setActiveJob] = useState<any | null>(null);
  const [jobsPage, setJobsPage] = useState(1);
  const [jobsLimit, setJobsLimit] = useState(6);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['wps-payroll', page, limit, search, periodFilter],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      if (periodFilter !== 'ALL') sp.set('period', periodFilter);
      return apiRequest(`/api/payroll?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const { data: jobsData, isFetching: fetchingJobs } = useQuery({
    queryKey: ['payroll-export-jobs', jobsPage, jobsLimit],
    queryFn: () => apiRequest(`/api/payroll/export-jobs?page=${jobsPage}&limit=${jobsLimit}`),
    placeholderData: keepPreviousData,
    refetchInterval:
      activeJob && activeJob.status !== 'COMPLETED' && activeJob.status !== 'FAILED' ? 1500 : false,
  });

  // Live SSE Listener for instant non-blocking progress & ready notifications
  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/realtime/stream', { withCredentials: true });
    const onProgress = (ev: MessageEvent) => {
      try {
        const p = JSON.parse(ev.data);
        setActiveJob((prev: any) => ({ ...(prev || {}), ...p, id: p.job_id || prev?.id }));
        queryClient.invalidateQueries({ queryKey: ['payroll-export-jobs'] });
      } catch {}
    };
    const onReady = (ev: MessageEvent) => {
      try {
        const p = JSON.parse(ev.data);
        setActiveJob((prev: any) => ({
          ...(prev || {}),
          ...p,
          id: p.job_id || prev?.id,
          status: 'COMPLETED',
          progress: 100,
          stage_label: `جاهز للتحميل (${p.total_drivers} سائق • ${Number(p.total_net_payout_sar || 0).toLocaleString()} ر.س)`,
        }));
        queryClient.invalidateQueries({ queryKey: ['payroll-export-jobs'] });
        queryClient.invalidateQueries({ queryKey: ['wps-payroll'] });
        setBanner({
          type: 'success',
          text: `اكتمل احتساب وتصدير رواتب شهر ${p.period} (${p.format}) في الخلفية — جاهز للتحميل الآن!`,
        });
      } catch {}
    };
    es.addEventListener('payroll.export.progress', onProgress as EventListener);
    es.addEventListener('payroll.export.ready', onReady as EventListener);
    return () => es.close();
  }, [queryClient]);

  // Sync activeJob with polled jobs list if SSE missed an event
  useEffect(() => {
    if (!activeJob?.id || !jobsData?.jobs) return;
    const match = (jobsData.jobs as any[]).find((j) => j.id === activeJob.id);
    if (match && (match.progress >= (activeJob.progress || 0) || match.status === 'COMPLETED' || match.status === 'FAILED')) {
      setActiveJob(match);
      if (match.status === 'COMPLETED' && activeJob.status !== 'COMPLETED') {
        queryClient.invalidateQueries({ queryKey: ['wps-payroll'] });
      }
    }
  }, [jobsData, activeJob, queryClient]);

  const enqueueExportMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/payroll/export-jobs', {
        method: 'POST',
        body: JSON.stringify({
          period: exportPeriod,
          format: exportFormat,
          recalculate: true,
        }),
      }),
    onSuccess: (res: any) => {
      setActiveJob(res.job || { id: res.job_id, period: res.period, format: res.format, status: 'QUEUED', progress: 10 });
      queryClient.invalidateQueries({ queryKey: ['payroll-export-jobs'] });
      setBanner({
        type: 'success',
        text: res.message || `تمت جدولة احتساب وتصدير شهر ${exportPeriod} في الخلفية (202 Accepted) بدون أي بطء على المنصة.`,
      });
    },
    onError: (err: any) => {
      setBanner({ type: 'error', text: err?.message || 'تعذر بدء مهمة التصدير.' });
    },
  });

  const recalcMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/payroll/recalculate', {
        method: 'POST',
        body: JSON.stringify({ period: periodFilter !== 'ALL' ? periodFilter : currMonthDefault }),
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['wps-payroll'] });
      setBanner({
        type: 'success',
        text: `تمت إعادة احتساب مسير الرواتب لشهر ${res?.period || currMonthDefault} لـ ${res?.paystubs?.length || 0} سائق.`,
      });
    },
  });

  const paystubs: any[] = data?.paystubs || data?.items || [];
  const exportJobs: any[] = jobsData?.jobs || [];

  const sectors = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of paystubs) {
      if (p.assigned_partner_id) {
        map.set(p.assigned_partner_id, p.assigned_partner_name || p.assigned_partner_id);
      }
    }
    return Array.from(map.entries());
  }, [paystubs]);

  const filtered = paystubs.filter((p) => {
    if (sectorFilter !== 'ALL' && p.assigned_partner_id !== sectorFilter) return false;
    return true;
  });

  const totalNet = filtered.reduce((s, p) => s + Number(p.net_payout_sar ?? p.net_payout ?? 0), 0);
  const totalContractRev = filtered.reduce((s, p) => s + Number(p.contract_revenue_sar || 0), 0);
  const totalOrderBonuses = filtered.reduce((s, p) => s + Number(p.orders_bonus ?? p.order_bonus_sar ?? 0), 0);
  const totalAccidents = filtered.reduce((s, p) => s + Number(p.accident_repair_deduction || 0), 0);
  const netMargin = totalContractRev - totalNet;

  return (
    <AppShell
      pageTitle="مسيرات الرواتب وحماية الأجور (WPS)"
      pageSubtitle="احتساب خلفي غير متزامن على دفعات (Async Chunked Worker + Redis + MinIO S3 + SSE) لرواتب الشهر السابق دون إبطاء المنصة"
      headerActions={
        <button
          type="button"
          disabled={recalcMutation.isPending}
          onClick={() => recalcMutation.mutate()}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-base">calculate</span>
          {recalcMutation.isPending ? 'جاري الاحتساب...' : 'تحديث مسير الشهر المعروض'}
        </button>
      }
    >
      <div className="space-y-6">
        {banner && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between ${
              banner.type === 'success'
                ? 'bg-[#F3E8FF] border-[#D8B4FE] text-[#5B21B6]'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{banner.text}</span>
            <button type="button" onClick={() => setBanner(null)} className="cursor-pointer px-2">
              ✕
            </button>
          </div>
        )}

        {/* 1-Click Async Previous Month Payroll Calculation & Export Engine */}
        <div className="bg-gradient-to-l from-[#4C1D95] via-[#6D28D9] to-[#7C3AED] rounded-2xl p-5 text-white shadow-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10.5px] font-extrabold">
                  معالجة خلفية غير متزامنة • Chunked Worker + S3 + SSE
                </span>
              </div>
              <h2 className="text-base font-black">
                احتساب وتصدير قائمة رواتب الشهر السابق بضغطة زر
              </h2>
              <p className="text-xs text-purple-100">
                يُنفَّذ الحساب على دفعات صغيرة في الخلفية (50 سائق/دفعة + تجميع SQL) مع قفل Redis لمنع التكرار وحفظ الملف مباشرة في MinIO S3 دون إبطاء التطبيق.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="month"
                value={exportPeriod}
                onChange={(e) => setExportPeriod(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-white text-xs font-mono font-bold focus:outline-none"
                title="اختر الشهر المطلوب (الافتراضي: الشهر السابق)"
              />
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-white text-[#4C1D95] text-xs font-extrabold cursor-pointer"
              >
                <option value="XLSX">Excel (.xlsx) — ورقتان (تفصيلي + ملخص قطاعات)</option>
                <option value="SIF">ملف البنك WPS (.sif)</option>
                <option value="CSV">ملف CSV (UTF-8 عربي)</option>
              </select>
              <button
                type="button"
                disabled={enqueueExportMutation.isPending}
                onClick={() => enqueueExportMutation.mutate()}
                className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-60 transition-colors"
              >
                <span className="material-symbols-outlined text-base">rocket_launch</span>
                <span>
                  {enqueueExportMutation.isPending
                    ? 'جاري الجدولة...'
                    : `احتساب وتصدير شهر ${exportPeriod}`}
                </span>
              </button>
            </div>
          </div>

          {/* Live Progress Bar for Active Job */}
          {activeJob && (
            <div className="p-3.5 rounded-xl bg-white/12 border border-white/20 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold flex items-center gap-2">
                  <span className="font-mono text-emerald-200">{activeJob.id}</span>
                  <span>• {activeJob.stage_label || activeJob.status}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black">{activeJob.progress ?? 0}%</span>
                  {activeJob.status === 'COMPLETED' && activeJob.download_url && (
                    <a
                      href={activeJob.download_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black inline-flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">download</span>
                      تحميل {activeJob.filename || 'الملف'}
                    </a>
                  )}
                </div>
              </div>
              <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    activeJob.status === 'FAILED' ? 'bg-rose-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(5, Number(activeJob.progress || 10)))}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="إجمالي صافي مسير الرواتب"
            value={totalNet.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            unit="ر.س"
            icon="payments"
            footerLeft={`لعدد ${filtered.length} سائق في الصفحة`}
          />
          <KpiCard
            title="إيراد العقود المولّد"
            value={totalContractRev.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            unit="ر.س"
            icon="request_quote"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
            footerLeft="الطلبات × سعر عقد القطاع"
            footerBadge={
              totalContractRev > 0
                ? `هامش: ${netMargin >= 0 ? '+' : ''}${netMargin.toLocaleString('en-US', { maximumFractionDigits: 0 })} ر.س`
                : undefined
            }
            footerBadgeClass={netMargin >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}
          />
          <KpiCard
            title="مكافآت شرائح العقود"
            value={totalOrderBonuses.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            unit="ر.س"
            icon="workspace_premium"
            iconBg="bg-blue-50"
            iconColor="text-blue-600"
            footerLeft="تُحسب من العقد الساري للقطاع"
          />
          <KpiCard
            title="أقساط إصلاح الحوادث"
            value={totalAccidents.toLocaleString('en-US', { maximumFractionDigits: 2 })}
            unit="ر.س"
            icon="car_crash"
            iconBg="bg-amber-50"
            iconColor="text-amber-600"
            footerLeft="بحد أقصى 25% من الأساسي"
          />
        </div>

        {/* Paystubs Table */}
        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold text-[#111827]">
                كشف الرواتب التفصيلي ({data?.meta?.total ?? filtered.length})
              </h2>
              <select
                value={periodFilter}
                onChange={(e) => {
                  setPeriodFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-1.5 rounded-xl border border-[#E5E2F0] text-xs font-bold text-[#374151] bg-white"
              >
                <option value="ALL">جميع الفترات</option>
                <option value={currMonthDefault}>الشهر الحالي ({currMonthDefault})</option>
                <option value={prevMonthDefault}>الشهر السابق ({prevMonthDefault})</option>
              </select>
              <select
                value={sectorFilter}
                onChange={(e) => setSectorFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#E5E2F0] text-xs font-bold text-[#374151] bg-white"
              >
                <option value="ALL">جميع القطاعات</option>
                {sectors.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="بحث بالسائق أو القطاع أو الفترة..."
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs w-72 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#F1F0F5] text-[#6B7280]">
                  <th className="py-3 px-2.5 font-bold">السائق / الفترة</th>
                  <th className="py-3 px-2.5 font-bold">القطاع والعقد المطبّق</th>
                  <th className="py-3 px-2.5 font-bold">الطلبات / الشريحة</th>
                  <th className="py-3 px-2.5 font-bold">الأساسي</th>
                  <th className="py-3 px-2.5 font-bold">مكافأة العقد</th>
                  <th className="py-3 px-2.5 font-bold">بدل المركبات</th>
                  <th className="py-3 px-2.5 font-bold">الاستقطاعات</th>
                  <th className="py-3 px-2.5 font-bold">صافي الراتب</th>
                  <th className="py-3 px-2.5 font-bold">إيراد العقد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F3FA]">
                {isLoading ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-[#6B7280]">
                      جاري تحميل كشوف الرواتب...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-[#6B7280]">
                      لا توجد بيانات رواتب لهذه الفترة. اضغط «احتساب وتصدير شهر {exportPeriod}» بالأعلى لتوليدها فوراً.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const net = Number(p.net_payout_sar ?? p.net_payout ?? 0);
                    const totalDed =
                      Number(p.violations_deductions || p.traffic_violations_deduction || 0) +
                      Number(p.accident_repair_deduction || 0);
                    const orderBonus = Number(p.orders_bonus ?? p.order_bonus_sar ?? 0);
                    const contractRev = Number(p.contract_revenue_sar || 0);
                    const hasContract = Boolean(p.applied_contract_id);

                    return (
                      <tr key={p.id || p.driver_id} className="hover:bg-[#FAF8FF]">
                        <td className="py-3 px-2.5">
                          <div className="font-bold text-[#111827]">{p.driver_name || p.driver_id}</div>
                          <div className="text-[11px] font-mono text-[#6B7280]">
                            {p.driver_id} • <span className="text-[#7C3AED] font-bold">{p.period}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2.5">
                          <div className="font-bold text-[#374151]">{p.assigned_partner_name || 'غير محدد'}</div>
                          {hasContract ? (
                            <div className="text-[10.5px] text-emerald-700 font-semibold mt-0.5">
                              <span className="font-mono">{p.applied_contract_id}</span> • {p.contract_rate_sar} ر.س/طلب
                            </div>
                          ) : (
                            <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[10px] font-bold">
                              لا يوجد عقد نشط للقطاع
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2.5">
                          <div className="font-mono font-bold text-[#111827]">
                            {p.completed_orders_count ?? '—'} / {p.monthly_target_orders ?? '—'}
                          </div>
                          {p.tier_achieved && (
                            <span
                              className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                String(p.tier_achieved).startsWith('TIER_')
                                  ? 'bg-[#EDE9FE] text-[#6D28D9]'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {p.tier_achieved} ({p.target_achievement_pct ?? 0}%)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2.5 font-mono">{Number(p.base_salary || 0).toLocaleString()} ر.س</td>
                        <td className="py-3 px-2.5 font-mono text-emerald-700 font-bold">
                          +{orderBonus.toLocaleString()} ر.س
                        </td>
                        <td className="py-3 px-2.5 font-mono text-blue-700 font-bold">
                          +{Number(p.vehicle_allowance_sar || 0).toLocaleString()} ر.س
                        </td>
                        <td className="py-3 px-2.5 font-mono text-red-600 font-bold">
                          -{totalDed.toLocaleString()} ر.س
                        </td>
                        <td className="py-3 px-2.5 font-mono font-extrabold text-[#6D28D9]">
                          {net.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.س
                        </td>
                        <td className="py-3 px-2.5 font-mono font-bold text-emerald-700">
                          {contractRev.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.س
                        </td>
                      </tr>
                    );
                  })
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
            label="كشف راتب"
          />
        </div>

        {/* Export History Panel (Stored in MinIO S3 — Instant Re-Download without Recomputing!) */}
        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#111827]">
                سجل ملفات الرواتب المصدّرة (MinIO S3 Archive)
              </h2>
              <p className="text-[11px] text-[#6B7280]">
                يمكنك إعادة تحميل أي ملف رواتب شهري محفوظ مسبقاً بروابط موقّعة آمنة دون إعادة الحساب.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#F3E8FF] text-[#6D28D9] text-xs font-bold">
              {jobsData?.meta?.total ?? exportJobs.length} ملف محفوظ
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#F1F0F5] text-[#6B7280]">
                  <th className="py-2.5 px-3 font-bold">رقم المهمة</th>
                  <th className="py-2.5 px-3 font-bold">الشهر</th>
                  <th className="py-2.5 px-3 font-bold">الصيغة</th>
                  <th className="py-2.5 px-3 font-bold">السائقون</th>
                  <th className="py-2.5 px-3 font-bold">إجمالي الصافي</th>
                  <th className="py-2.5 px-3 font-bold">الحالة</th>
                  <th className="py-2.5 px-3 font-bold">التاريخ</th>
                  <th className="py-2.5 px-3 font-bold">التحميل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F3FA]">
                {exportJobs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#6B7280]">
                      لم يتم تنفيذ أي عملية تصدير بعد — جرّب زر «احتساب وتصدير شهر {exportPeriod}» بالأعلى!
                    </td>
                  </tr>
                ) : (
                  exportJobs.map((j) => (
                    <tr key={j.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#7C3AED]">{j.id}</td>
                      <td className="py-2.5 px-3 font-mono font-extrabold text-[#111827]">{j.period}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-mono font-bold text-[11px]">
                          {j.format}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold">{j.total_drivers}</td>
                      <td className="py-2.5 px-3 font-mono font-extrabold text-emerald-700">
                        {Number(j.total_net_payout_sar || 0).toLocaleString()} ر.س
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                            j.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : j.status === 'FAILED'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {j.status === 'COMPLETED' ? 'مكتمل ✓' : j.status === 'FAILED' ? 'فشل' : `${j.progress}%`}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[#6B7280]">
                        {j.created_at ? new Date(j.created_at).toLocaleString('ar-SA') : '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        {j.status === 'COMPLETED' && j.download_url ? (
                          <a
                            href={j.download_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-sm">download</span>
                            تحميل
                          </a>
                        ) : (
                          <span className="text-[#9CA3AF]">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            meta={jobsData?.meta}
            page={jobsPage}
            limit={jobsLimit}
            onPageChange={setJobsPage}
            onLimitChange={setJobsLimit}
            isFetching={fetchingJobs}
            label="ملف تصدير"
          />
        </div>
      </div>
    </AppShell>
  );
}
