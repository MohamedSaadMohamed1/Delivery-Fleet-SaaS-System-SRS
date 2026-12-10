'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { CurvedAreaChart } from '../ui/CurvedAreaChart';
import { Modal } from '../ui/Modal';
import { PaginationBar } from '../ui/PaginationBar';

export default function LiveOpsNative() {
  const queryClient = useQueryClient();
  const [drvPage, setDrvPage] = useState(1);
  const [drvLimit, setDrvLimit] = useState(6);
  const [alertPage, setAlertPage] = useState(1);
  const [surgeModalOpen, setSurgeModalOpen] = useState(false);
  const [surgeSector, setSurgeSector] = useState('شمال الرياض — النخيل وحطين والعقيق');
  const [surgeNote, setSurgeNote] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const { data: stats, isLoading } = useQuery({
    queryKey: ['live-ops-stats'],
    queryFn: () => apiRequest('/api/live-ops/stats'),
    refetchInterval: 30_000,
  });

  // Real-time Server-Sent Events (SSE) subscription for instant zero-polling updates
  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/realtime/stream', { withCredentials: true });
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['live-ops-stats'] });
    };
    es.addEventListener('telemetry.updated', refresh);
    es.addEventListener('custody.updated', refresh);
    es.addEventListener('violation.updated', refresh);
    es.addEventListener('ledger.appended', refresh);
    return () => es.close();
  }, [queryClient]);

  const { data: alertsData, isFetching: fetchingAlerts } = useQuery({
    queryKey: ['compliance-alerts', alertPage],
    queryFn: () => apiRequest(`/api/compliance/alerts?page=${alertPage}&limit=5`),
    placeholderData: keepPreviousData,
  });

  const { data: driversPageData, isFetching: fetchingDrivers } = useQuery({
    queryKey: ['live-ops-drivers', drvPage, drvLimit],
    queryFn: () => apiRequest(`/api/drivers?page=${drvPage}&limit=${drvLimit}`),
    placeholderData: keepPreviousData,
  });

  const surgeMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/audit/log-action', {
        method: 'POST',
        body: JSON.stringify({
          entry_type: 'SURGE_SHIFT_DISPATCHED',
          account_debit: 'العمليات الميدانية — الوردية الطارئة',
          account_credit: `إطلاق وردية طارئة (${surgeSector})${surgeNote.trim() ? ` — ${surgeNote.trim()}` : ''}`,
          amount_sar: 0,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['live-ops-stats'] });
      setSurgeModalOpen(false);
      setSurgeNote('');
      setToastMsg('تم توثيق وإطلاق الوردية الطارئة في قاعدة البيانات ودفتر الأستاذ SHA-256');
      setTimeout(() => setToastMsg(null), 4000);
    },
  });

  const drvCount = Number(stats?.drivers_count ?? 0);
  const ordCount = Number(stats?.active_orders_today ?? 0);
  const slaAvg = Number(stats?.sla_average ?? 100);
  const vioCount = Number(stats?.unreconciled_violations ?? 0);
  const alerts: any[] = alertsData?.alerts || [];

  // 100% real 7-day trip counts directly from PostgreSQL (zero synthetic multipliers)
  const chartPoints: Array<{ label: string; value: number }> =
    Array.isArray(stats?.weekly_series) && stats.weekly_series.length > 0
      ? stats.weekly_series
      : [
          { label: 'الأحد', value: 0 },
          { label: 'الإثنين', value: 0 },
          { label: 'الثلاثاء', value: 0 },
          { label: 'الأربعاء', value: 0 },
          { label: 'الخميس', value: 0 },
          { label: 'الجمعة', value: 0 },
          { label: 'اليوم', value: 0 },
        ];

  return (
    <AppShell
      pageTitle="العمليات المباشرة ومؤشرات الأداء"
      pageSubtitle="مراقبة لحظية حية للأسطول والامتثال — مدعومة بـ PostgreSQL RLS + React Query"
      headerActions={
        <button
          type="button"
          onClick={() => setSurgeModalOpen(true)}
          className="px-3.5 py-2 rounded-xl text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-[0_6px_18px_-4px_rgba(139,92,246,0.42)]"
          style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)' }}
        >
          <span className="material-symbols-outlined text-sm">add_circle</span>
          <span className="hidden sm:inline">تخصيص وردية طارئة</span>
        </button>
      }
    >
      {/* Top 4 KPI Cards */}
      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer">✕</button>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          title="السائقون المسجلون"
          value={isLoading ? '...' : drvCount}
          unit={`/ ${drvCount} سائق`}
          icon="sports_motorsports"
          iconBg="bg-[#EDE9FE]"
          iconColor="text-[#7C3AED]"
          footerLeft="جاهزية الكوادر الميدانية"
          footerBadge="نشط 100%"
          footerBadgeClass="bg-[#EDE9FE] text-[#7C3AED]"
        />
        <KpiCard
          title="الطلبات المنجزة اليوم"
          value={isLoading ? '...' : ordCount}
          unit="طلب مكتمل"
          icon="task_alt"
          iconBg="bg-[#ECFDF5]"
          iconColor="text-emerald-600"
          footerLeft="متزامن لحظياً مع الخادم"
          footerBadge="بث حي"
          footerBadgeClass="bg-emerald-50 text-emerald-700"
        />
        <KpiCard
          title="معدل الالتزام بـ SLA"
          value={`${slaAvg}%`}
          unit="ضمن 35 دقيقة"
          icon="verified"
          iconBg="bg-[#F0F9FF]"
          iconColor="text-sky-600"
          footerLeft="معيار الجودة التشغيلي"
          footerBadge="معيار قياسي"
          footerBadgeClass="bg-sky-50 text-sky-700"
        />
        <KpiCard
          title="تنبيهات حرجة ومخالفات"
          value={vioCount}
          unit={vioCount > 0 ? 'تتطلب تدخلاً' : 'سجل نظيف'}
          icon="emergency_home"
          iconBg={vioCount > 0 ? 'bg-rose-50' : 'bg-[#ECFDF5]'}
          iconColor={vioCount > 0 ? 'text-rose-600' : 'text-emerald-600'}
          footerLeft="تنبيهات الوثائق FR-2.3"
          footerBadge={`${alerts.length} تنبيه`}
          footerBadgeClass={
            alerts.some((a) => a.severity === 'CRITICAL')
              ? 'bg-rose-50 text-rose-700'
              : 'bg-amber-50 text-amber-700'
          }
        />
      </div>

      {/* Curved Area Analytics Chart (8 cols) + Quick Actions (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <CurvedAreaChart
            title="تحليلات الأسطول والنشاط الأسبوعي (Fleet Performance)"
            subtitle={`منحنى الأداء الحي للكوادر المسجلة (${drvCount} سائق) والرحلات المكتملة (${ordCount})`}
            points={chartPoints}
          />
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.05)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#111827]">إجراءات سريعة (Quick Actions)</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#EDE9FE] text-[#7C3AED]">
              وصول مباشر
            </span>
          </div>

          <div className="space-y-3">
            <Link
              href="/drivers-affairs"
              className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8F7FC] hover:bg-[#F3E8FF]/70 border border-[#F1F0F5] hover:border-[#DDD6FE] transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#7C3AED] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">group_add</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#111827]">إضافة سائقين جماعياً</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-[#7C3AED] border border-[#DDD6FE]">
                    Excel / CSV
                  </span>
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  رفع عشرات السائقين وتواريخ الإقامة والرخصة بضغطة واحدة.
                </p>
              </div>
            </Link>

            <Link
              href="/driver-telemetry"
              className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8F7FC] hover:bg-[#ECFDF5]/70 border border-[#F1F0F5] hover:border-[#A7F3D0] transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-emerald-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">satellite_alt</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#111827]">التتبع اللحظي والفلاتر</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-emerald-600 border border-[#A7F3D0]">
                    {drvCount} سائق
                  </span>
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  بحث وفلترة فورية لمئات السائقين وحالة الاتصال والبطارية.
                </p>
              </div>
            </Link>

            <Link
              href="/fleet-alerts"
              className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8F7FC] hover:bg-[#F0F9FF]/70 border border-[#F1F0F5] hover:border-[#BAE6FD] transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F0F9FF] text-sky-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">notifications_active</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#111827]">تنبيهات الوثائق والامتثال</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-sky-600 border border-[#BAE6FD]">
                    FR-2.3
                  </span>
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5">
                  متابعة صلاحية الإقامات ورخص القيادة قبل انتهائها تلقائياً.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Split: Live Drivers Snapshot (8 cols) + Compliance Alerts Feed (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#F1F0F5] shadow-[0_4px_20px_-2px_rgba(139,92,246,0.05)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#F1F0F5] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-[#111827]">أحدث السائقين المسجلين في شركتك</h3>
              <p className="text-xs text-[#6B7280]">بيانات حية معزولة مباشرة من PostgreSQL 16 (RLS)</p>
            </div>
            <Link
              href="/drivers-affairs"
              className="text-xs font-bold text-[#7C3AED] hover:underline inline-flex items-center gap-1"
            >
              <span>إدارة الكل</span>
              <span className="material-symbols-outlined text-sm">arrow_back</span>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>الكود</th>
                  <th>اسم السائق</th>
                  <th>اللوحة والمركبة</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {(driversPageData?.drivers || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-xs text-[#6B7280]">
                      لا يوجد سائقون مسجلون بعد — ابدأ من شاشة شؤون السائقين.
                    </td>
                  </tr>
                ) : (
                  (driversPageData?.drivers || []).map((d: any) => (
                    <tr key={d.id}>
                      <td>
                        <span className="code-pill">{d.id}</span>
                      </td>
                      <td className="font-bold text-[#111827]">{d.full_name}</td>
                      <td className="text-xs text-[#6B7280]">
                        {d.assigned_vehicle_plate || 'غير معينة'} • {d.assigned_vehicle_model || '—'}
                      </td>
                      <td>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {d.status === 'ACTIVE' ? 'نشط' : d.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="px-5 pb-4">
            <PaginationBar
              meta={driversPageData?.meta}
              page={drvPage}
              limit={drvLimit}
              onPageChange={setDrvPage}
              onLimitChange={setDrvLimit}
              isFetching={fetchingDrivers}
              label="سائق"
            />
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#F1F0F5] shadow-[0_4px_20px_-2px_rgba(139,92,246,0.05)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#F1F0F5] flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#111827]">تنبيهات الامتثال المباشرة</h3>
            <Link href="/fleet-alerts" className="text-xs font-bold text-[#7C3AED] hover:underline">
              عرض الكل ({alertsData?.meta?.total ?? alerts.length})
            </Link>
          </div>
          <div className="p-4 space-y-2.5 flex-1">
            {alerts.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-emerald-50/70 border border-emerald-100 space-y-1.5">
                <span className="material-symbols-outlined text-3xl text-emerald-600">verified_user</span>
                <div className="text-xs font-extrabold text-emerald-800">سجل الامتثال مثالي (0 تنبيهات)</div>
              </div>
            ) : (
              alerts.map((a: any) => (
                <Link
                  key={a.id}
                  href="/fleet-alerts"
                  className="block p-3 rounded-xl bg-[#F8F7FC] hover:bg-[#F3E8FF]/60 border border-[#F1F0F5] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#111827] truncate">{a.title}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        a.severity === 'CRITICAL'
                          ? 'bg-rose-600 text-white'
                          : a.severity === 'WARNING'
                            ? 'bg-amber-500 text-white'
                            : 'bg-[#EDE9FE] text-[#7C3AED]'
                      }`}
                    >
                      {a.badge || a.severity}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B7280] mt-1 line-clamp-1">{a.detail}</p>
                </Link>
              ))
            )}
          </div>
          <div className="px-4 pb-3">
            <PaginationBar
              meta={alertsData?.meta}
              page={alertPage}
              limit={5}
              onPageChange={setAlertPage}
              isFetching={fetchingAlerts}
              label="تنبيه"
            />
          </div>
        </div>
      </div>

      {/* Emergency Surge Shift Modal */}
      <Modal
        open={surgeModalOpen}
        onClose={() => setSurgeModalOpen(false)}
        title="تخصيص الوردية الطارئة (Surge Shift)"
        subtitle="إرسال استدعاء فوري للسائقين الاحتياطيين في القطاع المستهدف"
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#111827] mb-1.5">القطاع المستهدف</label>
            <select
              value={surgeSector}
              onChange={(e) => setSurgeSector(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm"
            >
              <option>شمال الرياض — النخيل وحطين والعقيق</option>
              <option>وسط الرياض — العليا والسليمانية</option>
              <option>جدة — الشاطئ وأبحر</option>
              <option>الدمام — الخبر والظهران</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#111827] mb-1.5">ملاحظة / حافز الذروة</label>
            <input
              type="text"
              value={surgeNote}
              onChange={(e) => setSurgeNote(e.target.value)}
              placeholder="+15 ر.س / طلب إضافي خلال فترة الذروة"
              className="w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F1F0F5]">
            <button
              type="button"
              onClick={() => setSurgeModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-[#F8F7FC] text-[#6B7280] text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={surgeMutation.isPending}
              onClick={() => surgeMutation.mutate()}
              className="px-5 py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)' }}
            >
              {surgeMutation.isPending ? 'جاري التوثيق...' : 'تأكيد وإطلاق الوردية'}
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
