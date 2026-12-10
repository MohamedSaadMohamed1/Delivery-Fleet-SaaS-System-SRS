'use client';

import React, { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import { AppShell } from '../ui/AppShell';
import { PaginationBar } from '../ui/PaginationBar';

function readPdfAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف PDF'));
    reader.readAsDataURL(file);
  });
}

export default function FleetMaintenanceNative() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'PERIODIC' | 'SOS' | 'ACCIDENTS'>('PERIODIC');
  const [queuePage, setQueuePage] = useState(1);
  const [queueLimit, setQueueLimit] = useState(10);
  const [woPage, setWoPage] = useState(1);
  const [woLimit, setWoLimit] = useState(10);
  const [incPage, setIncPage] = useState(1);
  const [incLimit, setIncLimit] = useState(10);
  const [toast, setToast] = useState<string | null>(null);

  // Modals state
  const [completeWo, setCompleteWo] = useState<any | null>(null);
  const [swapIncident, setSwapIncident] = useState<any | null>(null);
  const [replacementId, setReplacementId] = useState('');
  const [assessIncident, setAssessIncident] = useState<any | null>(null);
  const [assessForm, setAssessForm] = useState({
    final_repair_cost_sar: '2000',
    insurance_covered_sar: '0',
    use_insurance_deductible: false,
    insurance_deductible: '1500',
    driver_fault_pct: '100',
    installments_count: '',
  });

  const { data: overview, isFetching: fetchingOverview } = useQuery({
    queryKey: ['maintenance-overview', queuePage, queueLimit],
    queryFn: () => apiRequest(`/api/maintenance/overview?page=${queuePage}&limit=${queueLimit}`),
    placeholderData: keepPreviousData,
  });

  const { data: workOrdersData, isFetching: fetchingWo } = useQuery({
    queryKey: ['maintenance-work-orders', woPage, woLimit],
    queryFn: () => apiRequest(`/api/maintenance/work-orders?page=${woPage}&limit=${woLimit}`),
    placeholderData: keepPreviousData,
  });

  const { data: incidentsData, isFetching: fetchingInc } = useQuery({
    queryKey: ['fleet-incidents', incPage, incLimit],
    queryFn: () => apiRequest(`/api/incidents?page=${incPage}&limit=${incLimit}`),
    placeholderData: keepPreviousData,
  });

  const { data: availVehiclesData } = useQuery({
    queryKey: ['available-vehicles-swap'],
    queryFn: () => apiRequest('/api/vehicles/available?limit=50'),
    enabled: Boolean(swapIncident),
  });

  // Live SSE listener for instant SOS breakdown / accident alerts
  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/realtime/stream', { withCredentials: true });
    const refreshAll = () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-overview'] });
      queryClient.invalidateQueries({ queryKey: ['maintenance-work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-incidents'] });
    };
    es.addEventListener('alert.created', refreshAll);
    es.addEventListener('custody.updated', refreshAll);
    es.addEventListener('violation.updated', refreshAll);
    return () => es.close();
  }, [queryClient]);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  const openWoMutation = useMutation({
    mutationFn: (v: any) =>
      apiRequest('/api/maintenance/work-orders', {
        method: 'POST',
        body: JSON.stringify({
          vehicle_id: v.vehicle_id,
          category: 'PERIODIC_SERVICE',
          workshop_name: 'ورشة أساطيل المعتمدة',
          odometer_at_service: v.odometer_km,
        }),
      }),
    onSuccess: (_res, v) => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-overview'] });
      queryClient.invalidateQueries({ queryKey: ['maintenance-work-orders'] });
      showNotice(`تم فتح أمر صيانة دورية للمركبة ${v.plate_number} وحجبها عن الاستلام حتى الإغلاق`);
    },
  });

  const completeWoMutation = useMutation({
    mutationFn: (wo: any) =>
      apiRequest(`/api/maintenance/work-orders/${wo.id}/complete`, {
        method: 'PATCH',
        body: JSON.stringify({
          odometer_at_service: Number(wo.odometer_at_service),
          parts_cost_sar: Number(wo.parts_cost_sar || 0),
          labor_cost_sar: Number(wo.labor_cost_sar || 0),
          notes: wo.notes || 'إتمام الصيانة الدورية المعتمدة',
          ...(wo.invoice_pdf_base64
            ? {
                invoice_pdf_base64: wo.invoice_pdf_base64,
                invoice_pdf_filename: wo.invoice_pdf_filename || `${wo.id}_invoice.pdf`,
              }
            : {}),
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-overview'] });
      queryClient.invalidateQueries({ queryKey: ['maintenance-work-orders'] });
      setCompleteWo(null);
      showNotice('تم إغلاق أمر الصيانة وحفظ PDF وتحديث العداد وموعد الصيانة القادمة بختم SHA-256');
    },
  });

  const uploadWoPdfMutation = useMutation({
    mutationFn: ({
      woId,
      invoice_pdf_base64,
      invoice_pdf_filename,
    }: {
      woId: string;
      invoice_pdf_base64: string;
      invoice_pdf_filename: string;
    }) =>
      apiRequest(`/api/maintenance/work-orders/${woId}/pdf`, {
        method: 'POST',
        body: JSON.stringify({ invoice_pdf_base64, invoice_pdf_filename }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-work-orders'] });
      showNotice('تم رفع ملف PDF الصيانة وحفظه في MinIO S3 وتوثيقه بـ SHA-256');
    },
  });

  const quickSwapMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/api/incidents/${swapIncident.id}/quick-swap`, {
        method: 'POST',
        body: JSON.stringify({ replacement_vehicle_id: replacementId }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-overview'] });
      queryClient.invalidateQueries({ queryKey: ['maintenance-work-orders'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-incidents'] });
      setSwapIncident(null);
      setReplacementId('');
      showNotice(`تم الاستبدال الميداني السريع بنجاح! المركبة البديلة: ${res.replacement_plate} • أمر ورشة #${res.work_order_id}`);
    },
  });

  const assessLiabilityMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/api/incidents/${assessIncident.id}/assess-liability`, {
        method: 'POST',
        body: JSON.stringify({
          final_repair_cost_sar: Number(assessForm.final_repair_cost_sar || 0),
          insurance_covered_sar: Number(assessForm.insurance_covered_sar || 0),
          use_insurance_deductible: assessForm.use_insurance_deductible,
          insurance_deductible: assessForm.use_insurance_deductible
            ? Number(assessForm.insurance_deductible || 0)
            : undefined,
          driver_fault_pct: Number(assessForm.driver_fault_pct || 100),
          ...(assessForm.installments_count ? { installments_count: Number(assessForm.installments_count) } : {}),
        }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['maintenance-overview'] });
      queryClient.invalidateQueries({ queryKey: ['fleet-incidents'] });
      setAssessIncident(null);
      showNotice(
        `تم اعتماد تحميل الإصلاح (${res.incident.driver_liability_sar} ر.س على السائق) وإنشاء خطة التقسيط في مسير WPS بنجاح`,
      );
    },
  });

  const resolveDisputeMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'RESUME' | 'WAIVE' }) =>
      apiRequest(`/api/incidents/${id}/resolve-dispute`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fleet-incidents'] });
      queryClient.invalidateQueries({ queryKey: ['maintenance-overview'] });
      showNotice('تم توثيق قرار اللجنة على اعتراض الحادث وتحديث خطة WPS بختم SHA-256');
    },
  });

  const kpis = overview?.kpis || {};
  const serviceQueue: any[] = overview?.service_queue || [];
  const workOrders: any[] = workOrdersData?.work_orders || [];
  const incidents: any[] = incidentsData?.incidents || [];
  const breakdowns = incidents.filter((i) => i.incident_type === 'EMERGENCY_BREAKDOWN');
  const accidents = incidents.filter((i) => i.incident_type === 'ACCIDENT');

  // Live preview of driver liability inside modal
  const previewRepair = Number(assessForm.final_repair_cost_sar || 0);
  const previewIns = Number(assessForm.insurance_covered_sar || 0);
  const previewFault = Math.max(0, Math.min(100, Number(assessForm.driver_fault_pct || 0)));
  const previewDriverShare = assessForm.use_insurance_deductible
    ? Math.min(previewRepair || Number(assessForm.insurance_deductible || 0), Number(assessForm.insurance_deductible || 0) * (previewFault / 100))
    : Math.max(0, previewRepair - previewIns) * (previewFault / 100);

  return (
    <AppShell
      pageTitle="مركز الصيانة الدورية، الأعطال الطارئة (SOS)، والحوادث"
      pageSubtitle="إدارة أوامر الورش، تنبيهات اقتراب الصيانة، الاستبدال الميداني السريع، وتحميل تكاليف إصلاح الحوادث على السائق عبر WPS"
    >
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">✕</button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
        <div className="bg-white rounded-2xl p-3.5 border border-[#ECEAF3]">
          <div className="text-slate-500">قريبة من الصيانة</div>
          <div className="text-xl font-black text-amber-600 font-mono mt-1">{kpis.due_soon_count ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-[#ECEAF3]">
          <div className="text-slate-500">متجاوزة للصيانة</div>
          <div className="text-xl font-black text-rose-600 font-mono mt-1">{kpis.overdue_count ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-[#ECEAF3]">
          <div className="text-slate-500">داخل الورشة الآن</div>
          <div className="text-xl font-black text-blue-600 font-mono mt-1">{kpis.in_workshop_count ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-[#ECEAF3]">
          <div className="text-slate-500">أعطال SOS مفتوحة</div>
          <div className="text-xl font-black text-rose-700 font-mono mt-1">{kpis.open_breakdowns ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-[#ECEAF3]">
          <div className="text-slate-500">حوادث قيد المتابعة</div>
          <div className="text-xl font-black text-violet-700 font-mono mt-1">{kpis.open_accidents ?? 0}</div>
        </div>
        <div className="bg-white rounded-2xl p-3.5 border border-[#ECEAF3]">
          <div className="text-slate-500">ذمم حوادث (WPS)</div>
          <div className="text-xl font-black text-emerald-700 font-mono mt-1">
            {Number(kpis.driver_liability_outstanding_sar || 0).toLocaleString()} ر.س
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'PERIODIC', label: `🔧 الصيانة الدورية وأوامر الورش (${workOrders.length})` },
          { id: 'SOS', label: `🚨 الأعطال الطارئة SOS (${breakdowns.length})` },
          { id: 'ACCIDENTS', label: `💥 الحوادث وتحميل الإصلاحات (${accidents.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
              tab === t.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PERIODIC MAINTENANCE & WORK ORDERS */}
      {tab === 'PERIODIC' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#ECEAF3] overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 font-black text-xs text-slate-800">
              طابور الصيانة الوقائية (مرتب من الأقرب للاستحقاق — السيارات والدراجات النارية)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">المركبة</th>
                    <th className="py-2.5 px-4">العداد الحالي</th>
                    <th className="py-2.5 px-4">موعد الصيانة القادمة</th>
                    <th className="py-2.5 px-4">الحالة الوقائية</th>
                    <th className="py-2.5 px-4 text-center">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {serviceQueue.map((v) => (
                    <tr key={v.vehicle_id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-slate-900">
                          {v.vehicle_type === 'MOTORCYCLE' ? '🏍️ ' : '🚗 '}
                          {v.model}
                        </div>
                        <div className="font-mono text-[11px] text-blue-700">{v.plate_number}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold">{Number(v.odometer_km).toLocaleString()} كم</td>
                      <td className="py-2.5 px-4 font-mono">
                        {Number(v.next_service_odometer_km).toLocaleString()} كم
                        <div className={`text-[10.5px] font-bold ${v.km_remaining <= 300 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {v.km_remaining <= 0
                            ? `متأخرة بـ ${Math.abs(v.km_remaining)} كم`
                            : `متبقي ${v.km_remaining} كم`}
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                          v.urgency === 'AUTO_BLOCKED'
                            ? 'bg-rose-600 text-white'
                            : v.urgency === 'OVERDUE'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : v.urgency === 'DUE_SOON'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {v.urgency === 'AUTO_BLOCKED'
                            ? 'محجوبة تلقائياً (تجاوزت +500كم)'
                            : v.urgency === 'OVERDUE'
                              ? 'متأخرة عن الصيانة'
                              : v.urgency === 'DUE_SOON'
                                ? 'اقترب الموعد'
                                : 'سليمة'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => openWoMutation.mutate(v)}
                          disabled={v.status === 'MAINTENANCE' || openWoMutation.isPending}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                        >
                          {v.status === 'MAINTENANCE' ? 'في الورشة' : 'فتح أمر ورشة'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-4">
              <PaginationBar
                meta={overview?.meta}
                page={queuePage}
                limit={queueLimit}
                onPageChange={setQueuePage}
                onLimitChange={setQueueLimit}
                isFetching={fetchingOverview}
                label="مركبة في جدول الصيانة"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ECEAF3] overflow-hidden shadow-sm">
            <div className="px-4 py-3 border-b border-slate-100 font-black text-xs text-slate-800">
              أوامر العمل المفتوحة والمكتملة (Work Orders)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">رقم الأمر</th>
                    <th className="py-2.5 px-4">المركبة والنوع</th>
                    <th className="py-2.5 px-4">الورشة</th>
                    <th className="py-2.5 px-4">التكلفة والجهة</th>
                    <th className="py-2.5 px-4">الحالة</th>
                    <th className="py-2.5 px-4 text-center">ملف PDF الصيانة</th>
                    <th className="py-2.5 px-4 text-center">إغلاق</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {workOrders.map((wo) => (
                    <tr key={wo.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono font-bold">#{wo.id}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-bold">{wo.vehicle_id} ({wo.vehicle_type})</div>
                        <div className="text-[10.5px] text-slate-500">{wo.category}</div>
                      </td>
                      <td className="py-2.5 px-4">{wo.workshop_name || '—'}</td>
                      <td className="py-2.5 px-4 font-mono font-bold">
                        {Number(wo.total_cost_sar || 0).toLocaleString()} ر.س
                        <div className="text-[10px] text-slate-400">المتحمّل: {wo.cost_bearer}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                          wo.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                        }`}>
                          {wo.status === 'COMPLETED' ? 'مكتمل وموثق' : 'داخل الورشة'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          {wo.invoice_pdf_url ? (
                            <a
                              href={wo.invoice_pdf_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold inline-flex items-center gap-1 text-[11px]"
                            >
                              <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                              عرض PDF
                            </a>
                          ) : (
                            <span className="text-[10.5px] text-slate-400">بدون PDF</span>
                          )}
                          <label className="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold inline-flex items-center gap-1 text-[10.5px] cursor-pointer">
                            <span className="material-symbols-outlined text-sm">upload_file</span>
                            {wo.invoice_pdf_url ? 'تحديث' : 'رفع PDF'}
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const b64 = await readPdfAsBase64(file);
                                uploadWoPdfMutation.mutate({
                                  woId: wo.id,
                                  invoice_pdf_base64: b64,
                                  invoice_pdf_filename: file.name,
                                });
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        {wo.status !== 'COMPLETED' ? (
                          <button
                            type="button"
                            onClick={() => setCompleteWo({ ...wo })}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            إغلاق واعتماد ✓
                          </button>
                        ) : (
                          <span className="text-emerald-600 font-bold">✓</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 pb-4">
              <PaginationBar
                meta={workOrdersData?.meta}
                page={woPage}
                limit={woLimit}
                onPageChange={setWoPage}
                onLimitChange={setWoLimit}
                isFetching={fetchingWo}
                label="أمر عمل"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ROADSIDE SOS BREAKDOWNS */}
      {tab === 'SOS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {breakdowns.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border border-[#ECEAF3] text-center text-xs text-slate-400 col-span-2">
              لا توجد بلاغات أعطال طارئة حالياً
            </div>
          ) : (
            breakdowns.map((inc) => (
              <div key={inc.id} className="bg-white rounded-2xl border border-rose-200 p-4 space-y-3 text-xs shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-black text-rose-700">🚨 SOS #{inc.id}</span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10.5px]">
                    {inc.status}
                  </span>
                </div>
                <div className="font-bold text-slate-900">
                  {inc.extra_data?.driver_name || inc.driver_id} — {inc.extra_data?.plate_number || inc.vehicle_id}
                </div>
                <p className="text-slate-600 leading-relaxed">{inc.description}</p>
                {inc.location_address && (
                  <div className="text-[11px] text-slate-500">📍 {inc.location_address}</div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  {inc.location_lat && inc.location_lng ? (
                    <a
                      href={`https://maps.google.com/?q=${inc.location_lat},${inc.location_lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 font-bold underline"
                    >
                      فتح موقع GPS للسطحة ↗
                    </a>
                  ) : <span />}
                  {!inc.replacement_vehicle_id ? (
                    <button
                      type="button"
                      onClick={() => setSwapIncident(inc)}
                      className="px-3 py-1.5 rounded-xl bg-violet-600 text-white font-bold cursor-pointer"
                    >
                      استبدال مركبة سريع (Quick Swap)
                    </button>
                  ) : (
                    <span className="text-emerald-700 font-bold">✓ تم التبديل بـ {inc.replacement_vehicle_id}</span>
                  )}
                </div>
              </div>
            ))
          )}
          <div className="bg-white rounded-2xl border border-[#ECEAF3] px-4 pb-4 col-span-full">
            <PaginationBar
              meta={incidentsData?.meta}
              page={incPage}
              limit={incLimit}
              onPageChange={setIncPage}
              onLimitChange={setIncLimit}
              isFetching={fetchingInc}
              label="بلاغ"
            />
          </div>
        </div>
      )}

      {/* TAB 3: ACCIDENTS & DRIVER LIABILITY */}
      {tab === 'ACCIDENTS' && (
        <div className="space-y-4">
          {accidents.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border border-[#ECEAF3] text-center text-xs text-slate-400">
              لا توجد حوادث مرورية مسجلة حالياً
            </div>
          ) : (
            accidents.map((inc) => (
              <div key={inc.id} className="bg-white rounded-2xl border border-[#ECEAF3] p-4 space-y-3 text-xs shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-black text-slate-900">#{inc.id}</span>
                    {inc.najm_report_number && (
                      <span className="mr-2 px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono text-[11px] font-bold">
                        نجم #{inc.najm_report_number}
                      </span>
                    )}
                    <span className="mr-2 font-bold text-slate-700">
                      {inc.extra_data?.driver_name || inc.driver_id} • {inc.extra_data?.plate_number || inc.vehicle_id}
                    </span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                    inc.status === 'DISPUTED'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : inc.status === 'LIABILITY_ASSIGNED'
                        ? 'bg-violet-50 text-violet-700 border border-violet-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {inc.status}
                  </span>
                </div>
                <p className="text-slate-600">{inc.description}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 bg-slate-50 p-3 rounded-xl">
                  <div>
                    <div className="text-[10.5px] text-slate-500">إجمالي الإصلاح</div>
                    <div className="font-mono font-black">{inc.final_repair_cost_sar.toLocaleString()} ر.س</div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-slate-500">نسبة خطأ السائق</div>
                    <div className="font-mono font-black text-rose-600">{inc.driver_fault_pct}%</div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-slate-500">المحمّل على السائق</div>
                    <div className="font-mono font-black text-violet-700">{inc.driver_liability_sar.toLocaleString()} ر.س</div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-slate-500">خطة تقسيط WPS</div>
                    <div className="font-mono font-bold text-emerald-700">
                      {inc.deduction_plan
                        ? `${inc.deduction_plan.monthly_installment_sar} ر.س/شهر (${inc.deduction_plan.status})`
                        : 'لم تُعتمد بعد'}
                    </div>
                  </div>
                </div>
                {inc.dispute_reason && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                    اعتراض السائق (القسط مجمّد): «{inc.dispute_reason}»
                  </div>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAssessIncident(inc);
                      setAssessForm({
                        final_repair_cost_sar: String(inc.final_repair_cost_sar || inc.estimated_cost_sar || 1500),
                        insurance_covered_sar: String(inc.insurance_covered_sar || 0),
                        use_insurance_deductible: Boolean(inc.insurance_deductible),
                        insurance_deductible: String(inc.insurance_deductible || 1500),
                        driver_fault_pct: String(inc.driver_fault_pct ?? 100),
                        installments_count: '',
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold cursor-pointer"
                  >
                    اعتماد التكلفة وتقسيط WPS
                  </button>
                  {inc.status === 'DISPUTED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => resolveDisputeMutation.mutate({ id: inc.id, decision: 'RESUME' })}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold cursor-pointer"
                      >
                        رفض الاعتراض واستئناف القسط
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveDisputeMutation.mutate({ id: inc.id, decision: 'WAIVE' })}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        إعفاء السائق ✓
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
          <div className="bg-white rounded-2xl border border-[#ECEAF3] px-4 pb-4">
            <PaginationBar
              meta={incidentsData?.meta}
              page={incPage}
              limit={incLimit}
              onPageChange={setIncPage}
              onLimitChange={setIncLimit}
              isFetching={fetchingInc}
              label="حادث"
            />
          </div>
        </div>
      )}

      {/* Modal: Complete Maintenance Work Order */}
      {completeWo && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 text-xs shadow-2xl">
            <h3 className="text-base font-black">إغلاق أمر الصيانة #{completeWo.id}</h3>
            <label className="block space-y-1">
              <span className="font-bold">قراءة العداد عند الخروج من الورشة (كم)</span>
              <input
                type="number"
                value={completeWo.odometer_at_service}
                onChange={(e) => setCompleteWo({ ...completeWo, odometer_at_service: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold">تكلفة قطع الغيار (ر.س)</span>
                <input
                  type="number"
                  value={completeWo.parts_cost_sar}
                  onChange={(e) => setCompleteWo({ ...completeWo, parts_cost_sar: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">أجور العمالة (ر.س)</span>
                <input
                  type="number"
                  value={completeWo.labor_cost_sar}
                  onChange={(e) => setCompleteWo({ ...completeWo, labor_cost_sar: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-bold">ملاحظات وتفاصيل الإصلاح</span>
              <input
                type="text"
                value={completeWo.notes || ''}
                onChange={(e) => setCompleteWo({ ...completeWo, notes: e.target.value })}
                placeholder="مثال: تغيير زيت وفلتر وفحص الفرامل"
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </label>
            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1.5">
              <label className="block font-bold text-rose-900">ملف فاتورة / تقرير التصليح (PDF)</label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const b64 = await readPdfAsBase64(file);
                  setCompleteWo((prev: any) => ({
                    ...prev,
                    invoice_pdf_base64: b64,
                    invoice_pdf_filename: file.name,
                  }));
                }}
                className="w-full text-[11px] file:ml-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-rose-600 file:text-white file:font-bold file:cursor-pointer"
              />
              {completeWo.invoice_pdf_filename && (
                <div className="text-emerald-700 font-bold">✓ تم اختيار الملف: {completeWo.invoice_pdf_filename}</div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCompleteWo(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">إلغاء</button>
              <button
                type="button"
                disabled={completeWoMutation.isPending}
                onClick={() => completeWoMutation.mutate(completeWo)}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
              >
                اعتماد الإغلاق وإتاحة المركبة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Quick Vehicle Swap */}
      {swapIncident && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 text-xs shadow-2xl">
            <h3 className="text-base font-black">استبدال مركبة سريع — بلاغ #{swapIncident.id}</h3>
            <p className="text-slate-500">سيتم إخلاء المركبة المعطلة وفتح أمر ورشة تلقائياً وتسليم المركبة البديلة بعهدة السائق بعد فحص الرخصة والصيانة.</p>
            <select
              value={replacementId}
              onChange={(e) => setReplacementId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            >
              <option value="">اختر مركبة بديلة متاحة...</option>
              {(availVehiclesData?.vehicles || []).map((v: any) => (
                <option key={v.id} value={v.id}>
                  {v.plate_number} — {v.model_name || v.model} ({v.vehicle_type})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSwapIncident(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">إلغاء</button>
              <button
                type="button"
                disabled={!replacementId || quickSwapMutation.isPending}
                onClick={() => quickSwapMutation.mutate()}
                className="px-4 py-2 rounded-xl bg-violet-600 text-white font-bold cursor-pointer"
              >
                تأكيد التبديل الفوري
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Assess Accident Liability & WPS Deduction Plan */}
      {assessIncident && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 text-xs shadow-2xl">
            <h3 className="text-base font-black">اعتماد تكلفة إصلاح الحادث #{assessIncident.id}</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold">إجمالي فاتورة الإصلاح (ر.س)</span>
                <input
                  type="number"
                  value={assessForm.final_repair_cost_sar}
                  onChange={(e) => setAssessForm({ ...assessForm, final_repair_cost_sar: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">تغطية التأمين (ر.س)</span>
                <input
                  type="number"
                  value={assessForm.insurance_covered_sar}
                  onChange={(e) => setAssessForm({ ...assessForm, insurance_covered_sar: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">نسبة خطأ السائق (%)</span>
                <input
                  type="number"
                  value={assessForm.driver_fault_pct}
                  onChange={(e) => setAssessForm({ ...assessForm, driver_fault_pct: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold">عدد الأقساط (فارغ = سقف 25% تلقائي)</span>
                <input
                  type="number"
                  placeholder="تلقائي (25% WPS)"
                  value={assessForm.installments_count}
                  onChange={(e) => setAssessForm({ ...assessForm, installments_count: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 font-bold">
              <input
                type="checkbox"
                checked={assessForm.use_insurance_deductible}
                onChange={(e) => setAssessForm({ ...assessForm, use_insurance_deductible: e.target.checked })}
              />
              <span>تطبيق مبلغ التحمّل التأميني فقط (Deductible)</span>
            </label>
            {assessForm.use_insurance_deductible && (
              <input
                type="number"
                value={assessForm.insurance_deductible}
                onChange={(e) => setAssessForm({ ...assessForm, insurance_deductible: e.target.value })}
                placeholder="مبلغ التحمّل (مثلاً 1500 ر.س)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
              />
            )}
            <div className="p-3 rounded-xl bg-violet-50 border border-violet-200 font-bold text-violet-900">
              المبلغ المحمّل على السائق: <span className="font-mono text-base">{previewDriverShare.toFixed(2)} ر.س</span> (يُربط تلقائياً بمسير WPS مع احترام سقف 25% القانوني)
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAssessIncident(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">إلغاء</button>
              <button
                type="button"
                disabled={assessLiabilityMutation.isPending}
                onClick={() => assessLiabilityMutation.mutate()}
                className="px-4 py-2 rounded-xl bg-violet-600 text-white font-bold cursor-pointer"
              >
                اعتماد وتفعيل التقسيط بـ SHA-256
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
