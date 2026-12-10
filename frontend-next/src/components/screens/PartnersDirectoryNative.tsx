'use client';

import React, { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { Modal } from '../ui/Modal';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

export default function PartnersDirectoryNative() {
  const queryClient = useQueryClient();
  const [openAdd, setOpenAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [name, setName] = useState('');
  const [city, setCity] = useState('الرياض');
  const [kind, setKind] = useState('INTERNAL_SECTOR');

  const { data: meData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiRequest('/api/auth/me'),
  });
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['partners-list', page, limit, search],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/partners?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/partners', {
        method: 'POST',
        body: JSON.stringify({ name, city, entity_kind: kind, status: 'ACTIVE' }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partners-list'] });
      setOpenAdd(false);
      setName('');
    },
  });

  const isDirect = (meData?.tenant?.operating_mode || 'DIRECT_FLEET') === 'DIRECT_FLEET';
  const partners: any[] = data?.partners || data?.items || [];

  return (
    <AppShell
      pageTitle={isDirect ? 'قطاعات ومناطق الأسطول الخاص' : 'دليل السماسرة وشركاء 3PL'}
      pageSubtitle="إدارة النطاقات الجغرافية، الشركاء التشغيليين، ومعدلات الأداء"
      headerActions={
        <button
          type="button"
          onClick={() => setOpenAdd(true)}
          className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">add_business</span>
          {isDirect ? 'إضافة قطاع تشغيلي' : 'تسجيل شريك / سمسار'}
        </button>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard title="إجمالي القطاعات / الشركاء" value={partners.length} icon="handshake" />
          <KpiCard
            title="النشطة حالياً"
            value={partners.filter((p) => p.status === 'ACTIVE').length}
            icon="check_circle"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
          <KpiCard
            title="نمط التشغيل الحالي"
            value={isDirect ? 'أسطول خاص' : '3PL / هجين'}
            icon="hub"
            iconBg="bg-blue-50"
            iconColor="text-blue-600"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-[#111827]">قائمة القطاعات والشركاء ({data?.meta?.total ?? partners.length})</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="بحث باسم القطاع أو الشريك..."
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs w-64 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            <div className="col-span-full py-12 text-center text-xs text-[#6B7280]">جاري التحميل...</div>
          ) : partners.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-[#6B7280]">لا توجد قطاعات مسجلة بعد.</div>
          ) : (
            partners.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs hover:border-[#D8B4FE] transition-all space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-[#111827]">{p.name}</div>
                    <div className="text-[11px] font-mono text-[#6B7280] mt-0.5">{p.id}</div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                    {p.status || 'ACTIVE'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#F5F3FA]">
                  <div>
                    <div className="text-[#6B7280]">المدينة / النطاق</div>
                    <div className="font-bold mt-0.5">{p.city || p.region || 'المملكة العربية السعودية'}</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">التصنيف</div>
                    <div className="font-bold mt-0.5">{p.entity_kind || 'INTERNAL_SECTOR'}</div>
                  </div>
                </div>
              </div>
            ))
          )}
          </div>
          <PaginationBar
            meta={data?.meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={isFetching}
            label="قطاع / شريك"
          />
        </div>
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="إضافة قطاع / شريك جديد">
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">الاسم</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: أسطول خاص — شرق الرياض"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">المدينة</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">التصنيف</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
              >
                <option value="INTERNAL_SECTOR">قطاع أسطول خاص</option>
                <option value="BROKER_3PL">سمسار / مقاول 3PL</option>
                <option value="DELIVERY_PLATFORM">منصة توصيل شريكة</option>
              </select>
            </div>
          </div>
          <button
            type="button"
            disabled={!name.trim() || createMutation.isPending}
            onClick={() => createMutation.mutate()}
            className="w-full py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer disabled:opacity-50"
          >
            {createMutation.isPending ? 'جاري الحفظ...' : 'حفظ وإضافة'}
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
