'use client';

import React, { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import { AppShell } from '../ui/AppShell';
import { PaginationBar } from '../ui/PaginationBar';

const TYPE_META: Record<string, { label: string; icon: string; accent: string }> = {
  MOTORCYCLE: { label: 'الدراجات النارية (الموتوسيكلات)', icon: 'two_wheeler', accent: 'from-violet-600 to-fuchsia-600' },
  CAR: { label: 'السيارات الميدانية', icon: 'directions_car', accent: 'from-blue-600 to-cyan-600' },
  VAN: { label: 'فانات التوزيع والشحن', icon: 'local_shipping', accent: 'from-emerald-600 to-teal-600' },
};

export default function FleetPoliciesNative() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<any | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [toast, setToast] = useState<string | null>(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['fleet-policies', page, limit],
    queryFn: () => apiRequest(`/api/fleet-policies?page=${page}&limit=${limit}`),
    placeholderData: keepPreviousData,
  });

  const saveMutation = useMutation({
    mutationFn: (pol: any) =>
      apiRequest(`/api/fleet-policies/${pol.vehicle_type}`, {
        method: 'PATCH',
        body: JSON.stringify({
          overspeed_limit_kmh: Number(pol.overspeed_limit_kmh),
          maintenance_interval_km: Number(pol.maintenance_interval_km),
          warning_threshold_km: Number(pol.warning_threshold_km),
          daily_allowance_sar: Number(pol.daily_allowance_sar),
          required_safety_items: String(pol.safetyText || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      }),
    onSuccess: (_res, pol) => {
      queryClient.invalidateQueries({ queryKey: ['fleet-policies'] });
      setEditing(null);
      setToast(`تم تحديث سياسة (${pol.vehicle_type}) وإبطال كاش Redis وتوثيقها بـ SHA-256 بنجاح`);
      setTimeout(() => setToast(null), 4000);
    },
  });

  const policies: any[] = data?.policies || [];

  return (
    <AppShell
      pageTitle="محرك سياسات الأسطول متعدد الأصول (Fleet Policies)"
      pageSubtitle="ضبط حدود السرعة، فواصل الصيانة الدورية، البدلات اليومية، وبنود سلامة TGA لكل فئة مركبة — Server-Driven + Redis Cache"
    >
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">✕</button>
        </div>
      )}

      {isLoading ? (
        <div className="p-10 text-center text-sm text-slate-400">جاري تحميل سياسات الأسطول...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {policies.map((pol) => {
            const meta = TYPE_META[pol.vehicle_type] || { label: pol.vehicle_type, icon: 'directions_car', accent: 'from-slate-700 to-slate-900' };
            return (
              <div key={pol.vehicle_type} className="bg-white rounded-2xl border border-[#ECEAF3] shadow-sm overflow-hidden flex flex-col">
                <div className={`p-4 text-white bg-gradient-to-l ${meta.accent} flex items-center justify-between`}>
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-2xl">{meta.icon}</span>
                    <div>
                      <div className="text-sm font-black">{meta.label}</div>
                      <div className="text-[11px] font-mono opacity-85">{pol.vehicle_type}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...pol,
                        safetyText: (pol.required_safety_items || []).join('\n'),
                      })
                    }
                    className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold cursor-pointer"
                  >
                    تعديل السياسة
                  </button>
                </div>

                <div className="p-4 space-y-3 text-xs flex-1">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[10.5px] text-slate-500">الحد الأقصى للسرعة</div>
                      <div className="font-mono font-black text-base text-rose-600">{pol.overspeed_limit_kmh} كم/س</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[10.5px] text-slate-500">البدل اليومي (WPS)</div>
                      <div className="font-mono font-black text-base text-emerald-600">{Number(pol.daily_allowance_sar).toFixed(2)} ر.س</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[10.5px] text-slate-500">فاصل الصيانة الدورية</div>
                      <div className="font-mono font-bold text-slate-800">{Number(pol.maintenance_interval_km).toLocaleString()} كم</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[10.5px] text-slate-500">عتبة التنبيه المبكر</div>
                      <div className="font-mono font-bold text-amber-600">{Number(pol.warning_threshold_km).toLocaleString()} كم</div>
                    </div>
                  </div>

                  <div>
                    <div className="font-bold text-slate-700 mb-1.5">بنود السلامة الإلزامية (TGA Safety Gate):</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(pol.required_safety_items || []).map((item: string) => (
                        <span key={item} className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 text-[11px] font-semibold">
                          ✓ {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="bg-white rounded-2xl border border-[#ECEAF3] px-5 pb-4">
        <PaginationBar
          meta={data?.meta}
          page={page}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={setLimit}
          isFetching={isFetching}
          label="سياسة أسطول"
        />
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">تعديل سياسة {editing.vehicle_type}</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-700">الحد الأقصى للسرعة (كم/س)</span>
                <input
                  type="number"
                  value={editing.overspeed_limit_kmh}
                  onChange={(e) => setEditing({ ...editing, overspeed_limit_kmh: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">البدل اليومي (ر.س)</span>
                <input
                  type="number"
                  step="0.5"
                  value={editing.daily_allowance_sar}
                  onChange={(e) => setEditing({ ...editing, daily_allowance_sar: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">فاصل الصيانة (كم)</span>
                <input
                  type="number"
                  value={editing.maintenance_interval_km}
                  onChange={(e) => setEditing({ ...editing, maintenance_interval_km: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-slate-700">عتبة التنبيه المبكر (كم)</span>
                <input
                  type="number"
                  value={editing.warning_threshold_km}
                  onChange={(e) => setEditing({ ...editing, warning_threshold_km: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-bold text-slate-700">بنود السلامة الإلزامية (كل بند في سطر منفصل — Server-Driven UI):</span>
              <textarea
                rows={4}
                value={editing.safetyText}
                onChange={(e) => setEditing({ ...editing, safetyText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer">
                إلغاء
              </button>
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate(editing)}
                className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer"
              >
                {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ وتحديث Redis الفوري'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
