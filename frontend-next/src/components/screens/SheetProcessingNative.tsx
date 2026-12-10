'use client';

import React, { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { Modal } from '../ui/Modal';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

export default function SheetProcessingNative() {
  const queryClient = useQueryClient();
  const [openUpload, setOpenUpload] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filename, setFilename] = useState('orders-batch-2026-12.xlsx');
  const [rowsCount, setRowsCount] = useState(120);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['sheet-queues', page, limit, search],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/sheets/queues?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const enqueueMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/sheets/enqueue', {
        method: 'POST',
        body: JSON.stringify({ filename, rows_count: rowsCount }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sheet-queues'] });
      setOpenUpload(false);
    },
  });

  const queues: any[] = data?.queues || data?.items || [];

  return (
    <AppShell
      pageTitle="طوابير معالجة الشيتات"
      pageSubtitle="رفع ومعالجة ملفات طلبات منصات التوصيل ومطابقتها مع حسابات السائقين"
      headerActions={
        <button
          type="button"
          onClick={() => setOpenUpload(true)}
          className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">upload_file</span>
          رفع شيت جديد للطابور
        </button>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard title="إجمالي الشيتات" value={queues.length} icon="receipt_long" />
          <KpiCard
            title="المعالجة بنجاح"
            value={queues.filter((q) => q.status === 'PROCESSED').length}
            icon="check_circle"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
          <KpiCard
            title="قيد الانتظار"
            value={queues.filter((q) => q.status !== 'PROCESSED').length}
            icon="hourglass_top"
            iconBg="bg-amber-50"
            iconColor="text-amber-600"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-[#111827]">سجل الشيتات ({data?.meta?.total ?? queues.length})</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="بحث باسم الملف..."
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs w-64 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#F1F0F5] text-[#6B7280]">
                  <th className="py-3 px-3 font-bold">المعرف</th>
                  <th className="py-3 px-3 font-bold">اسم الملف</th>
                  <th className="py-3 px-3 font-bold">عدد السجلات</th>
                  <th className="py-3 px-3 font-bold">الحالة</th>
                  <th className="py-3 px-3 font-bold">تاريخ المعالجة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F3FA]">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#6B7280]">جاري التحميل...</td>
                  </tr>
                ) : queues.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#6B7280]">
                      لا توجد ملفات شيتات مرفوعة بعد. يمكنك رفع شيت جديد من الزر بالأعلى.
                    </td>
                  </tr>
                ) : (
                  queues.map((q) => (
                    <tr key={q.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-3 px-3 font-mono font-bold text-[#7C3AED]">{q.id}</td>
                      <td className="py-3 px-3 font-bold text-[#111827]">{q.filename}</td>
                      <td className="py-3 px-3 font-mono">{q.rows_count ?? '—'}</td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                          {q.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#6B7280]">
                        {q.created_at ? new Date(q.created_at).toLocaleString('ar-SA') : '—'}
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
            label="ملف شيت"
          />
        </div>
      </div>

      <Modal open={openUpload} onClose={() => setOpenUpload(false)} title="إضافة شيت تشغيل جديد للطابور">
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1">اسم ملف الإكسل / CSV</label>
            <input
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">عدد صفوف الطلبات</label>
            <input
              type="number"
              value={rowsCount}
              onChange={(e) => setRowsCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
            />
          </div>
          <button
            type="button"
            disabled={enqueueMutation.isPending}
            onClick={() => enqueueMutation.mutate()}
            className="w-full py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer"
          >
            {enqueueMutation.isPending ? 'جاري الإرسال...' : 'إدراج ومعالجة فورية'}
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
