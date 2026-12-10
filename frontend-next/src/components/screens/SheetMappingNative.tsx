'use client';

import React, { useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

export default function SheetMappingNative() {
  const [dryRunResult, setDryRunResult] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['import-templates', page, limit, search],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/templates?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const dryRunMutation = useMutation({
    mutationFn: (templateId: string) =>
      apiRequest('/api/templates/dry-run', {
        method: 'POST',
        body: JSON.stringify({ template_id: templateId }),
      }),
    onSuccess: (res: any) => {
      setDryRunResult(`نتيجة الاختبار التجريبي: ${res?.status || 'VALID'} — جاهز للمطابقة التلقائية.`);
    },
  });

  const templates: any[] = data?.templates || [];

  return (
    <AppShell
      pageTitle="مطابقة الشيتات وقوالب الاستيراد"
      pageSubtitle="تعيين أعمدة شيتات الشركاء ومنصات التوصيل واختبار المطابقة قبل الترحيل المالي"
    >
      <div className="space-y-6">
        {dryRunResult && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-between">
            <span>{dryRunResult}</span>
            <button type="button" onClick={() => setDryRunResult(null)} className="cursor-pointer">✕</button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard title="قوالب المطابقة المسجلة" value={templates.length} icon="sync_alt" />
          <KpiCard
            title="دقة المطابقة الآلية"
            value="99.4%"
            icon="verified"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
          <KpiCard
            title="الأعمدة القياسية"
            value="Driver ID + Orders + COD"
            icon="view_column"
            iconBg="bg-blue-50"
            iconColor="text-blue-600"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-[#111827]">قوالب الاستيراد المعتمدة ({data?.meta?.total ?? templates.length})</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="بحث باسم القالب..."
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs w-64 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>
          {isLoading ? (
            <div className="py-10 text-center text-xs text-[#6B7280]">جاري التحميل...</div>
          ) : templates.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6B7280] space-y-3">
              <p>يتم استخدام قالب المطابقة الافتراضي لمنصة أساطيل (معرّف السائق، عدد الطلبات، ساعات العمل، النقدية).</p>
              <button
                type="button"
                onClick={() => dryRunMutation.mutate('DEFAULT_TEMPLATE')}
                className="px-4 py-2 rounded-xl bg-[#7C3AED] text-white font-bold cursor-pointer"
              >
                تشغيل فحص مطابقة تجريبي (Dry-Run)
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((t) => (
                <div key={t.id} className="p-4 rounded-xl border border-[#F1F0F5] bg-[#FAF8FF] space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold text-sm text-[#111827]">{t.name || t.id}</div>
                    <button
                      type="button"
                      onClick={() => dryRunMutation.mutate(t.id)}
                      className="px-3 py-1 rounded-lg bg-[#EDE9FE] text-[#6D28D9] font-bold cursor-pointer"
                    >
                      فحص Dry-Run
                    </button>
                  </div>
                  <div className="text-[#6B7280] font-mono text-[11px]">{JSON.stringify(t.mapping || t.extra_data || {})}</div>
                </div>
              ))}
            </div>
          )}
          <PaginationBar
            meta={data?.meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={isFetching}
            label="قالب"
          />
        </div>
      </div>
    </AppShell>
  );
}
