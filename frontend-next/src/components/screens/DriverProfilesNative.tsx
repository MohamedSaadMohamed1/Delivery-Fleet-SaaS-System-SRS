'use client';

import React, { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { Modal } from '../ui/Modal';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف PDF'));
    reader.readAsDataURL(file);
  });
}

export default function DriverProfilesNative() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'ALL' | 'EXPIRING_CONTRACT'>('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [selectedDriver, setSelectedDriver] = useState<any | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [pdfFilename, setPdfFilename] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['driver-profiles-all', page, limit, search],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/drivers?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const contractMutation = useMutation({
    mutationFn: ({
      driverId,
      payload,
    }: {
      driverId: string;
      payload: {
        contract_start_date?: string;
        contract_end_date?: string;
        contract_pdf_base64?: string;
        contract_pdf_filename?: string;
      };
    }) =>
      apiRequest(`/api/drivers/${driverId}/contract`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['driver-profiles-all'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-alerts'] });
      if (res?.driver) setSelectedDriver(res.driver);
      setPdfBase64(null);
      setPdfFilename(null);
      setBanner({
        type: 'success',
        text: 'تم حفظ عقد السائق (التواريخ وملف الـ PDF في MinIO S3) وتحديث إنذارات الانتهاء بنجاح.',
      });
    },
    onError: (err: any) => {
      setBanner({ type: 'error', text: err?.message || 'تعذر حفظ عقد السائق.' });
    },
  });

  const drivers: any[] = data?.drivers || data?.items || [];
  const expiringContracts = drivers.filter(
    (d) => typeof d.contract_days_left === 'number' && d.contract_days_left <= 30,
  );
  const withPdfCount = drivers.filter((d) => Boolean(d.contract_pdf_url || d.contract_pdf_key)).length;
  const dualLicensed = drivers.filter(
    (d) => Array.isArray(d.allowed_vehicle_types) && d.allowed_vehicle_types.includes('MOTORCYCLE'),
  ).length;

  const filtered = drivers.filter((d) => {
    if (filterTab === 'EXPIRING_CONTRACT') {
      if (typeof d.contract_days_left !== 'number' || d.contract_days_left > 30) return false;
    }
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      String(d.full_name || '').toLowerCase().includes(q) ||
      String(d.id || '').toLowerCase().includes(q) ||
      String(d.national_id_iqama || '').toLowerCase().includes(q) ||
      String(d.phone || '').toLowerCase().includes(q) ||
      String(d.assigned_partner_name || '').toLowerCase().includes(q)
    );
  });

  const openDriverDossier = (d: any) => {
    setSelectedDriver(d);
    setStartDate(d.contract_start_date || new Date().toISOString().slice(0, 10));
    setEndDate(d.contract_end_date || '');
    setPdfBase64(null);
    setPdfFilename(null);
  };

  const handleSaveDriverContract = () => {
    if (!selectedDriver) return;
    if (!startDate || !endDate) {
      setBanner({ type: 'error', text: 'يرجى تحديد تاريخ بداية ونهاية عقد السائق.' });
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      setBanner({ type: 'error', text: 'تاريخ نهاية عقد السائق يجب أن يكون بعد تاريخ البداية.' });
      return;
    }
    contractMutation.mutate({
      driverId: selectedDriver.id,
      payload: {
        contract_start_date: startDate,
        contract_end_date: endDate,
        ...(pdfBase64 ? { contract_pdf_base64: pdfBase64, contract_pdf_filename: pdfFilename || undefined } : {}),
      },
    });
  };

  return (
    <AppShell
      pageTitle="ملفات السائقين وعقود العمل (PDF)"
      pageSubtitle="عقود عمل السائقين (PDF في MinIO S3)، تواريخ البداية والنهاية، إنذارات اقتراب الانتهاء، وصلاحيات فئات الرخص"
    >
      <div className="space-y-6">
        {banner && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{banner.text}</span>
            <button type="button" onClick={() => setBanner(null)} className="cursor-pointer px-2">
              ✕
            </button>
          </div>
        )}

        {/* Proactive Expiring Driver Contracts Banner */}
        {expiringContracts.length > 0 && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-xl text-red-600 shrink-0">notifications_active</span>
              <div>
                <div className="font-extrabold text-red-900">
                  إنذار عقود السائقين: يوجد {expiringContracts.length} سائق قارب عقده على الانتهاء (≤ 30 يوماً)!
                </div>
                <div className="text-red-800 mt-0.5">
                  {expiringContracts
                    .map(
                      (d) =>
                        `${d.full_name} (${d.contract_days_left < 0 ? 'منتهي' : `متبقي ${d.contract_days_left} يوم`})`,
                    )
                    .join(' • ')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFilterTab('EXPIRING_CONTRACT')}
              className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
            >
              تصفية العقود القريبة للانتهاء
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="إجمالي ملفات السائقين" value={drivers.length} icon="assignment_ind" />
          <KpiCard
            title="عقود PDF الموثّقة"
            value={`${withPdfCount} / ${drivers.length}`}
            icon="picture_as_pdf"
            iconBg="bg-rose-50"
            iconColor="text-rose-600"
            footerLeft="محفوظة بـ MinIO S3 الخاص"
          />
          <KpiCard
            title="عقود قاربت على الانتهاء"
            value={expiringContracts.length}
            icon="event_busy"
            iconBg={expiringContracts.length > 0 ? 'bg-red-50' : 'bg-emerald-50'}
            iconColor={expiringContracts.length > 0 ? 'text-red-600' : 'text-emerald-600'}
            footerLeft="تنبيهات ≤ 30 يوم + Cron يومي"
          />
          <KpiCard
            title="حاملو رخصة دراجات نارية"
            value={dualLicensed}
            icon="two_wheeler"
            iconBg="bg-blue-50"
            iconColor="text-blue-600"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold text-[#111827]">دليل الملفات وعقود السائقين ({filtered.length})</h2>
              <button
                type="button"
                onClick={() => setFilterTab('ALL')}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                  filterTab === 'ALL' ? 'bg-[#7C3AED] text-white' : 'bg-[#F8F7FC] text-[#4B5563]'
                }`}
              >
                الكل ({drivers.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('EXPIRING_CONTRACT')}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                  filterTab === 'EXPIRING_CONTRACT' ? 'bg-red-600 text-white' : 'bg-red-50 text-red-700'
                }`}
              >
                قرب انتهاء العقد ({expiringContracts.length})
              </button>
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="بحث بالاسم أو المعرّف أو الهوية أو القطاع..."
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs w-72 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-xs text-[#6B7280]">جاري تحميل الملفات...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((d) => {
                const types: string[] = Array.isArray(d.allowed_vehicle_types) ? d.allowed_vehicle_types : ['CAR'];
                const daysLeft = typeof d.contract_days_left === 'number' ? d.contract_days_left : null;
                const isCritical = daysLeft !== null && daysLeft <= 15;
                const isWarning = daysLeft !== null && daysLeft > 15 && daysLeft <= 30;

                return (
                  <div
                    key={d.id}
                    className={`p-4 rounded-2xl border space-y-3 text-xs transition-all ${
                      isCritical
                        ? 'border-red-300 bg-red-50/30'
                        : isWarning
                          ? 'border-amber-300 bg-amber-50/30'
                          : 'border-[#F1F0F5] hover:border-[#D8B4FE] bg-[#FAF8FF]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-sm text-[#111827]">{d.full_name}</div>
                        <div className="font-mono text-[11px] text-[#7C3AED] mt-0.5">
                          {d.id} • {d.assigned_partner_name || 'عام'}
                        </div>
                      </div>
                      {daysLeft !== null ? (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            isCritical
                              ? 'bg-red-100 text-red-700'
                              : isWarning
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {daysLeft < 0 ? 'عقد منتهي' : `العقد: ${daysLeft} يوم`}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                          بدون تاريخ عقد
                        </span>
                      )}
                    </div>

                    {/* Contract Start / End Box */}
                    <div className="p-2.5 rounded-xl bg-white border border-[#ECEAF5] grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <div className="text-[#6B7280]">بداية عقد السائق</div>
                        <div className="font-mono font-bold text-[#111827] mt-0.5">
                          {d.contract_start_date || '—'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#6B7280]">نهاية عقد السائق</div>
                        <div className="font-mono font-bold text-[#111827] mt-0.5">{d.contract_end_date || '—'}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-[#6B7280]">الإقامة: </span>
                        <span className="font-mono font-bold">{d.iqama_expiry_date || '—'}</span>
                      </div>
                      <div>
                        <span className="text-[#6B7280]">الراتب: </span>
                        <span className="font-mono font-bold">{Number(d.base_salary || 0).toLocaleString()} ر.س</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {types.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-[#EDE9FE] text-[#6D28D9] font-bold text-[10px]"
                        >
                          {t === 'MOTORCYCLE' ? 'دراجة نارية' : t === 'VAN' ? 'فان' : 'سيارة'}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {d.contract_pdf_url && (
                        <a
                          href={d.contract_pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold flex items-center justify-center gap-1"
                        >
                          <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                          عرض PDF
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openDriverDossier(d)}
                        className="flex-1 py-2 rounded-xl bg-white hover:bg-[#F3E8FF] border border-[#E5E2F0] text-[#6D28D9] font-bold cursor-pointer"
                      >
                        إدارة العقد والملف
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <PaginationBar
            meta={data?.meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={isFetching}
            label="ملف سائق"
          />
        </div>
      </div>

      {/* Driver Dossier & PDF Contract Management Modal */}
      <Modal
        open={Boolean(selectedDriver)}
        onClose={() => setSelectedDriver(null)}
        title={`ملف وعقد السائق: ${selectedDriver?.full_name || ''}`}
        subtitle={`${selectedDriver?.id || ''} • ${selectedDriver?.phone || ''} • ${selectedDriver?.assigned_partner_name || ''}`}
      >
        {selectedDriver && (
          <div className="space-y-4 text-xs">
            {/* Driver Employment Contract Editor (Start/End Dates + PDF Upload) */}
            <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-[#E9D5FF] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-extrabold text-[#5B21B6] text-sm">عقد عمل السائق (PDF + تواريخ السريان)</div>
                {selectedDriver.contract_pdf_url && (
                  <a
                    href={selectedDriver.contract_pdf_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1 text-[11px]"
                  >
                    <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                    فتح نسخة PDF الحالية
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">تاريخ بداية العقد *</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">تاريخ نهاية العقد *</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">رفع أو تحديث عقد السائق (ملف PDF)</label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const b64 = await readFileAsBase64(file);
                    setPdfBase64(b64);
                    setPdfFilename(file.name);
                  }}
                  className="w-full text-[11px] file:ml-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[#7C3AED] file:text-white file:font-bold file:cursor-pointer"
                />
                {pdfFilename && (
                  <div className="text-emerald-700 font-bold mt-1">تم اختيار الملف: {pdfFilename}</div>
                )}
              </div>

              <button
                type="button"
                disabled={contractMutation.isPending}
                onClick={handleSaveDriverContract}
                className="w-full py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer disabled:opacity-60"
              >
                {contractMutation.isPending ? 'جاري الرفع والحفظ...' : 'حفظ عقد السائق وتحديث الإنذارات'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#F8F7FC]">
                <div className="text-[#6B7280]">الحساب البنكي (IBAN)</div>
                <div className="font-mono font-bold mt-1">{selectedDriver.iban || '—'}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F7FC]">
                <div className="text-[#6B7280]">رقم الهوية / الإقامة</div>
                <div className="font-mono font-bold mt-1">{selectedDriver.national_id_iqama || '—'}</div>
              </div>
            </div>

            <div>
              <div className="font-bold mb-2">تواريخ انتهاء الرخص حسب الفئة</div>
              <pre className="p-3 rounded-xl bg-[#F8F7FC] font-mono text-[11px] overflow-x-auto">
                {JSON.stringify(
                  selectedDriver.license_expiries || { DEFAULT: selectedDriver.license_expiry_date },
                  null,
                  2,
                )}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
