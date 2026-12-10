'use client';

import React, { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import { AppShell } from '../ui/AppShell';
import { PaginationBar } from '../ui/PaginationBar';

export default function FleetEquipmentNative() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [showAdd, setShowAdd] = useState(false);
  const [serial, setSerial] = useState('');
  const [eqType, setEqType] = useState('THERMAL_BOX');
  const [capacity, setCapacity] = useState('45');
  const [hygiene, setHygiene] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['fleet-equipment', statusFilter, search, page, limit],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (statusFilter !== 'ALL') sp.set('status', statusFilter);
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/fleet-equipment?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const addMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/fleet-equipment', {
        method: 'POST',
        body: JSON.stringify({
          serial_number: serial.trim(),
          equipment_type: eqType,
          hygiene_verified: hygiene,
          specs: { capacity_liters: Number(capacity || 45) },
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fleet-equipment'] });
      setShowAdd(false);
      setSerial('');
      setToast('تم تسجيل المعدة/الصندوق الحراري بنجاح في قاعدة البيانات');
      setTimeout(() => setToast(null), 3500);
    },
  });

  const toggleHygieneMutation = useMutation({
    mutationFn: (item: any) =>
      apiRequest(`/api/fleet-equipment/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ hygiene_verified: !item.hygiene_verified }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fleet-equipment'] });
      setToast('تم تحديث حالة التعقيم والنظافة وتوثيقها في دفتر الأستاذ SHA-256');
      setTimeout(() => setToast(null), 3500);
    },
  });

  const items: any[] = data?.equipment || [];

  return (
    <AppShell
      pageTitle="عهدة الصناديق الحرارية والمعدات المستقلة (Fleet Equipment)"
      pageSubtitle="إدارة الصناديق الحرارية وأجهزة الدفع POS والخوذات بدورة حياة وتعقيم مستقلة عن المركبات"
      headerActions={
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">add_box</span>
          <span>إضافة صندوق / معدة</span>
        </button>
      }
    >
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {['ALL', 'AVAILABLE', 'ASSIGNED', 'UNDER_MAINTENANCE'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                statusFilter === st
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {st === 'ALL' ? 'الكل' : st === 'AVAILABLE' ? 'متاح للتسليم' : st === 'ASSIGNED' ? 'مسلّم لسائق' : 'تحت الصيانة'}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="بحث بالرقم التسلسلي أو المعرّف..."
          className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs w-60 focus:outline-none focus:border-violet-600"
        />
      </div>

      <div className="bg-white rounded-2xl border border-[#ECEAF3] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4">الرقم التسلسلي</th>
                <th className="py-3 px-4">نوع المعدة</th>
                <th className="py-3 px-4">الحالة التشغيلية</th>
                <th className="py-3 px-4">شهادة النظافة والتعقيم</th>
                <th className="py-3 px-4">السائق المرتبط</th>
                <th className="py-3 px-4 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">جاري التحميل...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">لا توجد معدات مطابقة</td></tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {item.serial_number}
                      <div className="text-[10.5px] text-slate-400">#{item.id}</div>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700">
                      {item.equipment_type === 'THERMAL_BOX' ? '📦 صندوق حراري' : item.equipment_type === 'POS_TERMINAL' ? '💳 جهاز نقاط بيع POS' : '🪖 خوذة حماية'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        item.status === 'AVAILABLE'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}>
                        {item.status === 'AVAILABLE' ? 'متاح' : item.status === 'ASSIGNED' ? 'مسلّم بعهدة' : item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        item.hygiene_verified
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {item.hygiene_verified ? '✓ معقّم ومعتمد' : '✗ غير معقّم (محظور تسليمه)'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{item.assigned_driver_id || '—'}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => toggleHygieneMutation.mutate(item)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold cursor-pointer"
                      >
                        {item.hygiene_verified ? 'إلغاء الاعتماد' : 'توثيق التعقيم ✓'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 pb-4">
          <PaginationBar
            meta={data?.meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={isFetching}
            label="صندوق / معدة"
          />
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3.5 text-xs shadow-2xl">
            <h3 className="text-base font-black">إضافة صندوق حراري أو معدة جديدة</h3>
            <label className="block space-y-1">
              <span className="font-bold">نوع المعدة</span>
              <select value={eqType} onChange={(e) => setEqType(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                <option value="THERMAL_BOX">صندوق حراري (THERMAL_BOX)</option>
                <option value="POS_TERMINAL">جهاز نقاط بيع (POS_TERMINAL)</option>
                <option value="HELMET">خوذة حماية (HELMET)</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-bold">الرقم التسلسلي الفريد</span>
              <input value={serial} onChange={(e) => setSerial(e.target.value)} placeholder="SN-THBOX-003" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            </label>
            <label className="block space-y-1">
              <span className="font-bold">السعة اللترية / المواصفات</span>
              <input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
            </label>
            <label className="flex items-center gap-2 font-bold">
              <input type="checkbox" checked={hygiene} onChange={(e) => setHygiene(e.target.checked)} />
              <span>تم فحص النظافة والتعقيم (جاهز للتسليم)</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">إلغاء</button>
              <button type="button" onClick={() => addMutation.mutate()} disabled={!serial.trim() || addMutation.isPending} className="px-4 py-2 rounded-xl bg-violet-600 text-white font-bold cursor-pointer">
                حفظ المعدة
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
