'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import { AppShell } from '../ui/AppShell';
import { PaginationBar } from '../ui/PaginationBar';

export default function DriverTelemetryNative() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ONLINE' | 'IN_TRIP' | 'OFFLINE' | 'LOW_BAT'>('ALL');
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState('ALL');
  const [sortBy, setSortBy] = useState<'ONLINE' | 'NAME' | 'BATTERY'>('ONLINE');
  const [pageSize, setPageSize] = useState(12);
  const [page, setPage] = useState(1);
  const [collapsed, setCollapsed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [liveAlert, setLiveAlert] = useState<any | null>(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['telemetry-directory', page, pageSize, search, statusFilter],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (search.trim()) sp.set('search', search.trim());
      if (statusFilter === 'ONLINE' || statusFilter === 'OFFLINE' || statusFilter === 'IN_TRIP') {
        sp.set('online', statusFilter);
      }
      return apiRequest(`/api/telemetry/directory?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
    refetchInterval: 20_000,
  });

  // Real-time Server-Sent Events (SSE) subscription for live GPS radar & Overspeed/Tamper alerts
  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    const es = new EventSource('/api/realtime/stream', { withCredentials: true });
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['telemetry-directory'] });
    };
    const onAlert = (ev: MessageEvent) => {
      try {
        const payload = JSON.parse(ev.data);
        setLiveAlert(payload);
        setTimeout(() => setLiveAlert(null), 10_000);
      } catch {}
      refresh();
    };
    es.addEventListener('telemetry.updated', refresh);
    es.addEventListener('custody.updated', refresh);
    es.addEventListener('alert.created', onAlert as EventListener);
    return () => es.close();
  }, [queryClient]);

  const drivers: any[] = data?.drivers || [];

  const channels = useMemo(() => {
    const set = new Set<string>();
    drivers.forEach((d) => {
      if (d.assigned_partner_name) set.add(d.assigned_partner_name);
    });
    return Array.from(set);
  }, [drivers]);

  const counts = useMemo(() => ({
    ALL: drivers.length,
    ONLINE: drivers.filter((d) => d.online).length,
    IN_TRIP: drivers.filter((d) => d.in_trip).length,
    OFFLINE: drivers.filter((d) => !d.online).length,
    LOW_BAT: drivers.filter((d) => typeof d.battery_pct === 'number' && d.battery_pct < 25).length,
  }), [drivers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = drivers.filter((d) => {
      if (statusFilter === 'ONLINE' && !d.online) return false;
      if (statusFilter === 'IN_TRIP' && !d.in_trip) return false;
      if (statusFilter === 'OFFLINE' && d.online) return false;
      if (statusFilter === 'LOW_BAT' && !(typeof d.battery_pct === 'number' && d.battery_pct < 25)) return false;
      if (channel !== 'ALL' && d.assigned_partner_name !== channel) return false;
      if (q) {
        return (
          (d.full_name || '').toLowerCase().includes(q) ||
          (d.id || '').toLowerCase().includes(q) ||
          (d.phone || '').toLowerCase().includes(q) ||
          (d.national_id_iqama || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'NAME') return (a.full_name || '').localeCompare(b.full_name || '', 'ar');
      if (sortBy === 'BATTERY') return (a.battery_pct ?? 100) - (b.battery_pct ?? 100);
      return Number(b.online) - Number(a.online) || (a.full_name || '').localeCompare(b.full_name || '', 'ar');
    });
    return list;
  }, [drivers, statusFilter, channel, search, sortBy]);

  const totalPages = Math.max(1, data?.meta?.totalPages ?? Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered;
  const selected = drivers.find((d) => d.id === selectedId) || pageItems[0] || null;

  return (
    <AppShell
      pageTitle="مركز التتبع اللحظي وفلاتر السائقين"
      pageSubtitle="معمارية مصممة لاستيعاب مئات السائقين بفلترة فورية وترقيم (Pagination) وبث تليمتري كل 15 ثانية"
      headerActions={
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="px-3.5 py-2 rounded-xl bg-[#111827] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">{collapsed ? 'expand_more' : 'expand_less'}</span>
          <span>{collapsed ? 'إظهار الدليل والفلاتر' : 'طيّ الدليل'}</span>
        </button>
      }
    >
      {liveAlert && (
        <div className="p-3.5 rounded-2xl bg-rose-600 text-white text-xs font-black flex items-center justify-between shadow-lg animate-pulse">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-lg">warning</span>
            <span>{liveAlert.message || `تنبيه فوري (${liveAlert.alert_type}) — ${liveAlert.plate_number || ''}`}</span>
          </div>
          <button type="button" onClick={() => setLiveAlert(null)} className="cursor-pointer">✕</button>
        </div>
      )}
      {/* Scalable 12-Column Filter & Directory Card */}
      <div className="bg-white rounded-2xl border border-[#F1F0F5] shadow-[0_4px_20px_-2px_rgba(139,92,246,0.05)] overflow-hidden">
        {/* Status Pills Row */}
        <div className="px-5 py-3.5 border-b border-[#F1F0F5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['ALL', `الكل (${counts.ALL})`],
                ['ONLINE', `متصل (${counts.ONLINE})`],
                ['IN_TRIP', `في رحلة (${counts.IN_TRIP})`],
                ['OFFLINE', `غير متصل (${counts.OFFLINE})`],
                ['LOW_BAT', `بطارية منخفضة (${counts.LOW_BAT})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setStatusFilter(key);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === key
                    ? 'text-white shadow-sm'
                    : 'bg-[#F8F7FC] text-[#6B7280] border border-[#F1F0F5] hover:border-[#DDD6FE]'
                }`}
                style={
                  statusFilter === key
                    ? { background: 'linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)' }
                    : undefined
                }
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#6B7280] font-bold">
            <span>{filtered.length} سائق مطابق</span>
            {(statusFilter !== 'ALL' || search || channel !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('ALL');
                  setSearch('');
                  setChannel('ALL');
                  setPage(1);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#F3E8FF] text-[#7C3AED] cursor-pointer"
              >
                إعادة ضبط
              </button>
            )}
          </div>
        </div>

        {/* 12-Column Filter Controls */}
        <div className="px-5 py-3.5 bg-[#FAF8FF] border-b border-[#F1F0F5] grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-lg pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ابحث بالاسم، كود السائق، الهوية، أو رقم الجوال..."
              className="w-full pr-10 pl-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={channel}
              onChange={(e) => {
                setChannel(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs font-semibold"
            >
              <option value="ALL">كل القطاعات والقنوات ({channels.length})</option>
              {channels.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2 text-xs font-semibold"
            >
              <option value="ONLINE">الترتيب: المتصل أولاً</option>
              <option value="NAME">الترتيب: أبجدي</option>
              <option value="BATTERY">الترتيب: أقل بطارية</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs font-semibold"
            >
              {[6, 12, 25, 50].map((n) => (
                <option key={n} value={n}>
                  عرض {n} / صفحة
                </option>
              ))}
            </select>
          </div>
        </div>

        {!collapsed && (
          <>
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>السائق والكود</th>
                    <th>القطاع / القناة</th>
                    <th>المركبة واللوحة</th>
                    <th>الحالة والسرعة</th>
                    <th>البطارية</th>
                    <th>التتبع</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-xs text-[#6B7280]">
                        جاري تحديث بيانات التتبع...
                      </td>
                    </tr>
                  ) : pageItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-xs text-[#6B7280]">
                        لا يوجد سائقون يطابقون معايير الفلترة الحالية.
                      </td>
                    </tr>
                  ) : (
                    pageItems.map((d) => {
                      const isSel = selected?.id === d.id;
                      return (
                        <tr key={d.id} className={isSel ? 'bg-[#F3E8FF]/40' : ''}>
                          <td>
                            <div className="font-bold text-[#111827]">{d.full_name}</div>
                            <div className="text-[11px] text-[#6B7280] font-mono">
                              {d.id} • {d.phone || '—'}
                            </div>
                          </td>
                          <td>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F8F7FC] border border-[#EDE9FE] text-[#4B5563]">
                              {d.assigned_partner_name}
                            </span>
                          </td>
                          <td className="text-xs text-[#6B7280]">
                            {d.assigned_vehicle_plate} • {d.assigned_vehicle_model}
                          </td>
                          <td>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                d.in_trip
                                  ? 'bg-[#EDE9FE] text-[#7C3AED] border-[#DDD6FE]'
                                  : d.online
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-[#F3F1FA] text-[#6B7280] border-[#EDE9FE]'
                              }`}
                            >
                              {d.in_trip
                                ? `في رحلة • ${d.speed_kmh} كم/س`
                                : d.online
                                  ? `متصل • ${d.speed_kmh} كم/س`
                                  : 'غير متصل'}
                            </span>
                          </td>
                          <td className="font-mono text-xs font-bold">
                            {typeof d.battery_pct === 'number' ? `${d.battery_pct}%` : '—'}
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => setSelectedId(d.id)}
                              className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                                isSel
                                  ? 'text-white'
                                  : 'bg-[#F3E8FF] text-[#7C3AED] hover:bg-[#EDE9FE]'
                              }`}
                              style={
                                isSel
                                  ? { background: 'linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)' }
                                  : undefined
                              }
                            >
                              {isSel ? 'محدد الآن' : 'تتبع'}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-5 pb-4">
              <PaginationBar
                meta={data?.meta}
                page={page}
                limit={pageSize}
                onPageChange={setPage}
                onLimitChange={setPageSize}
                isFetching={isFetching}
                pageSizeOptions={[6, 12, 25, 50]}
                label="سائق"
              />
            </div>
          </>
        )}
      </div>

      {/* Selected Driver Telemetry Snapshot */}
      {selected && (
        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.05)] grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div>
            <div className="text-[11px] font-bold text-[#7C3AED]">السائق المحدد على التتبع</div>
            <div className="text-base font-extrabold text-[#111827] mt-0.5">{selected.full_name}</div>
            <div className="text-xs font-mono text-[#6B7280]">{selected.id} • {selected.phone}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5]">
            <div className="text-[11px] text-[#6B7280]">إحداثيات GPS</div>
            <div className="text-xs font-mono font-bold text-[#111827] mt-0.5" dir="ltr">
              {typeof selected.lat === 'number' && typeof selected.lng === 'number'
                ? `${selected.lat.toFixed(4)}, ${selected.lng.toFixed(4)}`
                : 'بانتظار أول بث GPS'}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5]">
            <div className="text-[11px] text-[#6B7280]">السرعة اللحظية</div>
            <div className="text-sm font-mono font-extrabold text-[#111827] mt-0.5">{selected.speed_kmh} كم/س</div>
          </div>
          <div className="p-3 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5]">
            <div className="text-[11px] text-[#6B7280]">القطاع التشغيلي</div>
            <div className="text-xs font-bold text-[#111827] mt-0.5">{selected.assigned_partner_name}</div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
