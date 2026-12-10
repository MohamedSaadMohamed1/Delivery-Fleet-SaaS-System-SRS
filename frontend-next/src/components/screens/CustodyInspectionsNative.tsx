'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { Modal } from '../ui/Modal';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

export default function CustodyInspectionsNative() {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedLog, setSelectedLog] = useState<any | null>(null);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['custody-logs', page, limit, search],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/custody?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const logs: any[] = data?.logs || data?.items || [];
  const filtered = logs.filter((l) => {
    if (filterType === 'DISCREPANCY') return Number(l.odometer_discrepancy || 0) > 15;
    if (filterType !== 'ALL' && l.custody_type !== filterType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        String(l.driver_name || l.driver_id || '').toLowerCase().includes(q) ||
        String(l.vehicle_plate || l.vehicle_id || '').toLowerCase().includes(q) ||
        String(l.id || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const checkouts = logs.filter((l) => l.custody_type === 'CHECKOUT').length;
  const checkins = logs.filter((l) => l.custody_type === 'CHECKIN').length;
  const discrepancies = logs.filter((l) => Number(l.odometer_discrepancy || 0) > 15).length;

  return (
    <AppShell
      pageTitle="فحص العهدة الميداني"
      pageSubtitle="محاضر الاستلام والتسليم بزوايا التصوير الأربع، كاشف تلاعب العداد، وربط الصناديق والمعدات"
      headerActions={
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <span className="material-symbols-outlined text-base">refresh</span>
          تحديث المحاضر
        </button>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="إجمالي محاضر العهدة" value={logs.length} icon="fact_check" footerLeft="موثقة بـ SHA-256" />
          <KpiCard
            title="محاضر الاستلام"
            value={checkouts}
            icon="login"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
            footerLeft="CHECKOUT"
          />
          <KpiCard
            title="محاضر الإخلاء والتسليم"
            value={checkins}
            icon="logout"
            iconBg="bg-blue-50"
            iconColor="text-blue-600"
            footerLeft="CHECKIN"
          />
          <KpiCard
            title="تنبيهات انحراف العداد"
            value={discrepancies}
            icon="warning"
            iconBg={discrepancies > 0 ? 'bg-red-50' : 'bg-slate-100'}
            iconColor={discrepancies > 0 ? 'text-red-600' : 'text-slate-500'}
            footerLeft="مقارنة العداد بـ GPS"
            footerBadge={discrepancies > 0 ? 'يتطلب مراجعة' : 'سليم'}
            footerBadgeClass={discrepancies > 0 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'ALL', label: `الكل (${logs.length})` },
                { key: 'CHECKOUT', label: 'استلام عهدة' },
                { key: 'CHECKIN', label: 'إخلاء وتسليم' },
                { key: 'DISCREPANCY', label: `انحراف عداد (${discrepancies})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterType(tab.key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    filterType === tab.key
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-[#F8F7FC] text-[#4B5563] hover:bg-[#EDE9FE]'
                  }`}
                >
                  {tab.label}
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
              placeholder="بحث بالسائق أو رقم اللوحة أو المحضر..."
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs w-64 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#F1F0F5] text-[#6B7280]">
                  <th className="py-3 px-3 font-bold">رقم المحضر</th>
                  <th className="py-3 px-3 font-bold">النوع</th>
                  <th className="py-3 px-3 font-bold">السائق</th>
                  <th className="py-3 px-3 font-bold">المركبة / الفئة</th>
                  <th className="py-3 px-3 font-bold">العداد (كم)</th>
                  <th className="py-3 px-3 font-bold">الوقود / الشحن</th>
                  <th className="py-3 px-3 font-bold">انحراف GPS</th>
                  <th className="py-3 px-3 font-bold">التاريخ</th>
                  <th className="py-3 px-3 font-bold">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F3FA]">
                {isLoading ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-[#6B7280]">
                      جاري تحميل محاضر العهدة من قاعدة البيانات...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-[#6B7280]">
                      لا توجد محاضر مطابقة للفلتر الحالي.
                    </td>
                  </tr>
                ) : (
                  filtered.map((log) => {
                    const disc = Number(log.odometer_discrepancy || 0);
                    const hasDisc = disc > 15;
                    return (
                      <tr key={log.id} className={`hover:bg-[#FAF8FF] ${hasDisc ? 'bg-red-50/40' : ''}`}>
                        <td className="py-3 px-3 font-mono font-bold text-[#7C3AED]">{log.id}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              log.custody_type === 'CHECKOUT'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {log.custody_type === 'CHECKOUT' ? 'استلام عهدة' : 'إخلاء عهدة'}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold text-[#111827]">{log.driver_name || log.driver_id}</td>
                        <td className="py-3 px-3">
                          <div className="font-bold">{log.vehicle_plate || log.vehicle_id}</div>
                          <div className="text-[11px] text-[#6B7280]">{log.vehicle_type || 'CAR'}</div>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold">
                          {Number(log.odometer_km || 0).toLocaleString()} كم
                        </td>
                        <td className="py-3 px-3 font-bold">{log.fuel_level_percent ?? log.fuel_level_pct ?? '—'}%</td>
                        <td className="py-3 px-3">
                          {hasDisc ? (
                            <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[11px]">
                              +{disc.toFixed(1)} كم اشتباه
                            </span>
                          ) : (
                            <span className="text-emerald-600 font-semibold">متطابق</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-[#6B7280]">
                          {log.created_at ? new Date(log.created_at).toLocaleString('ar-SA') : '—'}
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => setSelectedLog(log)}
                            className="px-3 py-1.5 rounded-lg bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#6D28D9] font-bold cursor-pointer"
                          >
                            معاينة الصور
                          </button>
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
            label="محضر عهدة"
          />
        </div>
      </div>

      <Modal
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={`تفاصيل محضر العهدة ${selectedLog?.id || ''}`}
        subtitle={`${selectedLog?.driver_name || selectedLog?.driver_id || ''} — ${selectedLog?.vehicle_plate || selectedLog?.vehicle_id || ''}`}
        maxWidth="max-w-3xl"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-[#F8F7FC]">
                <div className="text-[#6B7280]">نوع المحضر</div>
                <div className="font-extrabold mt-1">{selectedLog.custody_type}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F7FC]">
                <div className="text-[#6B7280]">قراءة العداد</div>
                <div className="font-extrabold mt-1">{selectedLog.odometer_km} كم</div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F7FC]">
                <div className="text-[#6B7280]">مسافة GPS</div>
                <div className="font-extrabold mt-1">{Number(selectedLog.gps_calculated_km || 0).toFixed(1)} كم</div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F7FC]">
                <div className="text-[#6B7280]">المعدة المربوطة</div>
                <div className="font-extrabold mt-1">{selectedLog.equipment_id || 'لا يوجد'}</div>
              </div>
            </div>

            {selectedLog.notes && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                <span className="font-bold">ملاحظات الميدان: </span>
                {selectedLog.notes}
              </div>
            )}

            <div>
              <div className="font-bold text-[#111827] mb-2">صور الفحص الميداني (MinIO S3)</div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'الأمام / المقود', url: selectedLog.photo_front_url || selectedLog.photos?.front },
                  { label: 'الخلف / الصندوق الحراري', url: selectedLog.photo_back_url || selectedLog.photos?.back },
                  { label: 'الجانب الأيمن', url: selectedLog.photo_right_url || selectedLog.photos?.right },
                  { label: 'الجانب الأيسر', url: selectedLog.photo_left_url || selectedLog.photos?.left },
                ].map((ph) => (
                  <div key={ph.label} className="border border-[#E5E2F0] rounded-xl overflow-hidden bg-[#FAF8FF]">
                    <div className="px-3 py-1.5 font-bold text-[#4B5563] border-b border-[#E5E2F0]">{ph.label}</div>
                    {ph.url ? (
                      <img src={ph.url} alt={ph.label} className="w-full h-40 object-cover" />
                    ) : (
                      <div className="h-32 flex items-center justify-center text-[#9CA3AF]">لم تُرفق صورة</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
