'use client';

import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { Modal } from '../ui/Modal';
import { PaginationBar } from '../ui/PaginationBar';

interface BulkRow {
  full_name: string;
  national_id_iqama: string;
  phone: string;
  nationality: string;
  sponsorship_type: string;
  assigned_partner_name: string;
  base_salary: number;
  iqama_expiry_date?: string;
  license_expiry_date?: string;
  valid: boolean;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.readAsDataURL(file);
  });
}

function normalizeRow(raw: Record<string, any>): BulkRow {
  const get = (...keys: string[]) => {
    for (const k of Object.keys(raw)) {
      const low = k.trim().toLowerCase();
      if (keys.some((t) => low.includes(t))) {
        const val = String(raw[k] ?? '').trim();
        if (val) return val;
      }
    }
    return '';
  };
  const full_name = get('الاسم', 'name', 'driver');
  const national_id_iqama = get('الهوية', 'الإقامة', 'iqama', 'national');
  const phone = get('الجوال', 'الهاتف', 'phone', 'mobile');
  const nationality = get('الجنسية', 'nationality') || 'سعودي';
  const sponsorship_type = get('الكفالة', 'sponsor') || 'كفالة الشركة المباشرة';
  const assigned_partner_name = get('القناة', 'القطاع', 'الشريك', 'partner', 'sector') || 'أسطول خاص مباشر';
  const base_salary = Number(get('الراتب', 'salary') || 3500) || 0;
  const iqama_expiry_date = get('انتهاء الإقامة', 'iqama_expiry') || undefined;
  const license_expiry_date = get('انتهاء الرخصة', 'license_expiry') || undefined;
  return {
    full_name,
    national_id_iqama,
    phone,
    nationality,
    sponsorship_type,
    assigned_partner_name,
    base_salary,
    iqama_expiry_date,
    license_expiry_date,
    valid: Boolean(full_name && national_id_iqama),
  };
}

export default function DriversAffairsNative() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Add Single Driver Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newDriver, setNewDriver] = useState({
    full_name: '',
    national_id_iqama: '',
    phone: '',
    nationality: 'سعودي',
    assigned_partner_name: 'أسطول خاص مباشر',
    base_salary: 3500,
    iqama_expiry_date: '',
    license_expiry_date: '',
  });

  // Bulk Import Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkTab, setBulkTab] = useState<'file' | 'paste'>('file');
  const [pasteText, setPasteText] = useState('');
  const [bulkRows, setBulkRows] = useState<BulkRow[]>([]);

  // Documents FR-2.3 Modal
  const [docsDriver, setDocsDriver] = useState<any | null>(null);
  const [iqamaDate, setIqamaDate] = useState('');
  const [licenseDate, setLicenseDate] = useState('');
  const [iqamaB64, setIqamaB64] = useState('');
  const [licenseB64, setLicenseB64] = useState('');

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['drivers', page, limit, search],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/drivers?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const drivers: any[] = data?.drivers || [];

  const filtered = drivers;

  const compliantCount = drivers.filter((d) => d.doc_status !== 'EXPIRED').length;
  const expiringCount = drivers.filter((d) => d.doc_status === 'EXPIRING_SOON').length;
  const expiredCount = drivers.filter((d) => d.doc_status === 'EXPIRED').length;
  const compliancePct = drivers.length > 0 ? Math.round((compliantCount / drivers.length) * 100) : 100;

  const createMutation = useMutation({
    mutationFn: (payload: any) =>
      apiRequest('/api/drivers', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      queryClient.invalidateQueries({ queryKey: ['live-ops-stats'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-alerts'] });
      setAddOpen(false);
      setNewDriver({
        full_name: '',
        national_id_iqama: '',
        phone: '',
        nationality: 'سعودي',
        assigned_partner_name: 'أسطول خاص مباشر',
        base_salary: 3500,
        iqama_expiry_date: '',
        license_expiry_date: '',
      });
      notify('تم تسجيل السائق بنجاح في PostgreSQL وتوثيق القيد في دفتر الأستاذ');
    },
    onError: (e: any) => notify(e.message || 'تعذر إضافة السائق', 'error'),
  });

  const bulkMutation = useMutation({
    mutationFn: (rows: BulkRow[]) =>
      apiRequest('/api/drivers/bulk', {
        method: 'POST',
        body: JSON.stringify({ drivers: rows.filter((r) => r.valid) }),
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      queryClient.invalidateQueries({ queryKey: ['live-ops-stats'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-alerts'] });
      setBulkRows([]);
      setBulkOpen(false);
      notify(`تم استيراد ${res.added_count} سائق بنجاح (تخطي ${res.skipped_count} مكرر)`);
    },
    onError: (e: any) => notify(e.message || 'فشل الاستيراد الجماعي', 'error'),
  });

  const docsMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      apiRequest(`/api/drivers/${encodeURIComponent(id)}/documents`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-alerts'] });
      setDocsDriver(null);
      setIqamaB64('');
      setLicenseB64('');
      notify('تم حفظ صور الوثائق في التخزين السحابي الخاص (Signed URLs) وتحديث التواريخ');
    },
    onError: (e: any) => notify(e.message || 'تعذر حفظ الوثائق', 'error'),
  });

  const handleBulkFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const json: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      setBulkRows(json.map(normalizeRow));
    } catch {
      notify('تعذر قراءة ملف Excel/CSV', 'error');
    }
  };

  const parsePaste = (raw: string) => {
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;
    const sep = lines[0].includes('\t') ? '\t' : ',';
    const first = lines[0].split(sep).map((c) => c.trim());
    const hasHeader = first.some((c) => ['الاسم', 'الهوية', 'name', 'iqama'].some((k) => c.toLowerCase().includes(k)));
    const headers = hasHeader
      ? first
      : ['full_name', 'national_id_iqama', 'phone', 'nationality', 'sponsorship_type', 'assigned_partner_name', 'base_salary'];
    const dataLines = hasHeader ? lines.slice(1) : lines;
    const rows = dataLines.map((line) => {
      const cols = line.split(sep).map((c) => c.trim());
      const obj: Record<string, any> = {};
      headers.forEach((h, i) => { obj[h] = cols[i] ?? ''; });
      return normalizeRow(obj);
    });
    setBulkRows(rows);
  };

  const openDocsModal = (d: any) => {
    setDocsDriver(d);
    setIqamaDate(d.iqama_expiry_date || '');
    setLicenseDate(d.license_expiry_date || '');
    setIqamaB64('');
    setLicenseB64('');
  };

  return (
    <AppShell
      pageTitle="شؤون السائقين والامتثال الميداني (TGA Licensing)"
      pageSubtitle="إدارة شاملة للكوادر، الاستيراد الجماعي Excel/CSV، وأرشفة صور الإقامة والرخصة بـ Signed URLs"
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-l from-emerald-600 to-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <span className="material-symbols-outlined text-sm">upload_file</span>
            <span className="hidden md:inline">إضافة جماعية (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="px-3.5 py-2 rounded-xl text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-[0_6px_18px_-4px_rgba(139,92,246,0.42)]"
            style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)' }}
          >
            <span className="material-symbols-outlined text-sm">person_add</span>
            <span className="hidden sm:inline">تسجيل سائق +</span>
          </button>
        </div>
      }
    >
      {toast && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{toast.msg}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">✕</button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          title="سائقون متوافقون 100%"
          value={compliantCount}
          unit="سائقين"
          icon="check_circle"
          iconBg="bg-[#ECFDF5]"
          iconColor="text-emerald-600"
          footerLeft="بطاقات تشغيل TGA سارية"
          footerBadge="نشط"
          footerBadgeClass="bg-emerald-50 text-emerald-700"
        />
        <KpiCard
          title="تنتهي وثائقهم قريباً (<30 يوم)"
          value={expiringCount}
          unit="سائق"
          icon="warning"
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
          footerLeft="تنبيه آلي مسبق للتجديد"
          footerBadge="FR-2.3"
          footerBadgeClass="bg-amber-50 text-amber-700"
        />
        <KpiCard
          title="وثائق منتهية / إيقاف احترازي"
          value={expiredCount}
          unit="محظور"
          icon="block"
          iconBg="bg-rose-50"
          iconColor="text-rose-600"
          footerLeft="رخصة أو إقامة منتهية"
          footerBadge={expiredCount > 0 ? 'يتطلب إجراء' : 'نظيف'}
          footerBadgeClass={expiredCount > 0 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}
        />
        <KpiCard
          title="نسبة الامتثال النظامي الإجمالي"
          value={`${compliancePct}%`}
          unit="ممتاز"
          icon="verified_user"
          iconBg="bg-[#EDE9FE]"
          iconColor="text-[#7C3AED]"
          footerLeft="فحص الهيئة ولائحة النقل"
          footerBadge={`${drivers.length} سجل`}
          footerBadgeClass="bg-[#F3E8FF] text-[#7C3AED]"
        />
      </div>

      {/* Main Drivers Registry Card */}
      <div className="bg-white rounded-2xl border border-[#F1F0F5] shadow-[0_4px_20px_-2px_rgba(139,92,246,0.05)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F1F0F5] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EDE9FE] text-[#7C3AED] flex items-center justify-center">
              <span className="material-symbols-outlined text-lg">badge</span>
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[#111827]">سجل الكوادر والمناديب المعتمدين</h2>
              <p className="text-xs text-[#6B7280]">إجمالي السجلات المطابقة: {filtered.length} من {drivers.length}</p>
            </div>
          </div>

          <div className="relative w-full sm:w-80">
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-lg pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالاسم، رقم الهوية، الجوال، القطاع..."
              className="w-full pr-10 pl-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>معلومات السائق</th>
                <th>رقم الهوية والجنسية</th>
                <th>القطاع التشغيلي</th>
                <th>وثائق الإقامة والرخصة (FR-2.3)</th>
                <th>الامتثال</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-xs text-[#6B7280]">
                    جاري تحميل سجل السائقين من PostgreSQL...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-xs text-[#6B7280]">
                    لا توجد سجلات مطابقة للبحث.
                  </td>
                </tr>
              ) : (
                filtered.map((d, idx) => (
                  <tr key={d.id}>
                    <td className="font-mono text-xs text-[#6B7280]">{idx + 1}</td>
                    <td>
                      <div className="font-bold text-[#111827]">{d.full_name}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="code-pill">{d.id}</span>
                        <span className="text-[11px] text-[#6B7280]">{d.phone || '—'}</span>
                      </div>
                    </td>
                    <td>
                      <div className="code-pill inline-block">{d.national_id_iqama}</div>
                      <div className="text-[11px] text-[#6B7280] mt-1">{d.nationality || 'سعودي'}</div>
                    </td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>{d.assigned_partner_name || 'أسطول خاص مباشر'}</span>
                      </span>
                    </td>
                    <td>
                      <div className="space-y-1 text-[11px]">
                        <div>
                          <span className="text-[#6B7280]">إقامة: </span>
                          <span className="font-mono font-bold text-[#5B21B6]">
                            {d.iqama_expiry_date || 'غير محدد'}
                          </span>
                          {d.iqama_image_url && <span className="mr-1 text-emerald-600 font-bold">✓ صورة</span>}
                        </div>
                        <div>
                          <span className="text-[#6B7280]">رخصة: </span>
                          <span className="font-mono font-bold text-[#5B21B6]">
                            {d.license_expiry_date || 'غير محدد'}
                          </span>
                          {d.license_image_url && <span className="mr-1 text-emerald-600 font-bold">✓ صورة</span>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          d.doc_status === 'EXPIRED'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : d.doc_status === 'EXPIRING_SOON'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {d.doc_status === 'EXPIRED'
                          ? 'وثيقة منتهية'
                          : d.doc_status === 'EXPIRING_SOON'
                            ? 'قرب الانتهاء'
                            : 'متوافق 100%'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => openDocsModal(d)}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <span className="material-symbols-outlined text-sm">badge</span>
                        <span>الوثائق</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-5 pb-4">
          <PaginationBar
            meta={data?.meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={isFetching}
            label="سائق"
          />
        </div>
      </div>

      {/* Add Single Driver Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="تسجيل سائق جديد"
        subtitle="حفظ فوري ومباشر في قاعدة PostgreSQL المعزولة لشركتك"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate(newDriver);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">الاسم الكامل *</label>
              <input
                type="text"
                required
                value={newDriver.full_name}
                onChange={(e) => setNewDriver({ ...newDriver, full_name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">رقم الهوية / الإقامة *</label>
              <input
                type="text"
                required
                value={newDriver.national_id_iqama}
                onChange={(e) => setNewDriver({ ...newDriver, national_id_iqama: e.target.value })}
                className="w-full px-3.5 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">رقم الجوال</label>
              <input
                type="text"
                value={newDriver.phone}
                onChange={(e) => setNewDriver({ ...newDriver, phone: e.target.value })}
                className="w-full px-3.5 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">القطاع التشغيلي</label>
              <input
                type="text"
                value={newDriver.assigned_partner_name}
                onChange={(e) => setNewDriver({ ...newDriver, assigned_partner_name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">تاريخ انتهاء الإقامة</label>
              <input
                type="date"
                value={newDriver.iqama_expiry_date}
                onChange={(e) => setNewDriver({ ...newDriver, iqama_expiry_date: e.target.value })}
                className="w-full px-3.5 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">تاريخ انتهاء رخصة القيادة</label>
              <input
                type="date"
                value={newDriver.license_expiry_date}
                onChange={(e) => setNewDriver({ ...newDriver, license_expiry_date: e.target.value })}
                className="w-full px-3.5 py-2 text-sm font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1F0F5]">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 rounded-xl bg-[#F8F7FC] text-xs font-bold cursor-pointer">
              إلغاء
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-5 py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)' }}
            >
              {createMutation.isPending ? 'جاري الحفظ...' : 'حفظ السائق'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk Import Modal */}
      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="الاستيراد الجماعي للسائقين (Excel / CSV / لصق سريع)"
        subtitle="فحص تلقائي ومنع التكرار على مستوى PostgreSQL"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 p-1 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5] w-fit">
            <button
              type="button"
              onClick={() => setBulkTab('file')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                bulkTab === 'file' ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-[#6B7280]'
              }`}
            >
              رفع ملف Excel / CSV
            </button>
            <button
              type="button"
              onClick={() => setBulkTab('paste')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                bulkTab === 'paste' ? 'bg-white text-[#7C3AED] shadow-xs' : 'text-[#6B7280]'
              }`}
            >
              لصق سريع
            </button>
          </div>

          {bulkTab === 'file' ? (
            <div className="p-6 rounded-2xl border-2 border-dashed border-[#DDD6FE] bg-[#FAF8FF] text-center space-y-2">
              <span className="material-symbols-outlined text-4xl text-[#7C3AED]">upload_file</span>
              <div className="text-xs font-bold text-[#111827]">اختر ملف Excel (.xlsx / .xls) أو CSV</div>
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkFile} className="text-xs mx-auto" />
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="الاسم الكامل,رقم الهوية,الجوال,الجنسية,الكفالة,القطاع,الراتب"
                className="w-full p-3 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => parsePaste(pasteText)}
                className="px-4 py-1.5 rounded-xl bg-[#F3E8FF] text-[#7C3AED] text-xs font-bold cursor-pointer"
              >
                تحليل ومعاينة الصفوف
              </button>
            </div>
          )}

          {bulkRows.length > 0 && (
            <div className="border border-[#F1F0F5] rounded-xl overflow-hidden max-h-60 overflow-y-auto">
              <table>
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>الهوية</th>
                    <th>الجوال</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {bulkRows.map((r, i) => (
                    <tr key={i}>
                      <td className="font-bold">{r.full_name || '—'}</td>
                      <td className="font-mono text-xs">{r.national_id_iqama || '—'}</td>
                      <td className="font-mono text-xs">{r.phone || '—'}</td>
                      <td>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.valid ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                          {r.valid ? 'صالح' : 'ناقص'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1F0F5]">
            <button type="button" onClick={() => setBulkOpen(false)} className="px-4 py-2 rounded-xl bg-[#F8F7FC] text-xs font-bold cursor-pointer">
              إغلاق
            </button>
            <button
              type="button"
              disabled={bulkRows.filter((r) => r.valid).length === 0 || bulkMutation.isPending}
              onClick={() => bulkMutation.mutate(bulkRows)}
              className="px-5 py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)' }}
            >
              {bulkMutation.isPending
                ? 'جاري الاستيراد...'
                : `اعتماد استيراد ${bulkRows.filter((r) => r.valid).length} سائق`}
            </button>
          </div>
        </div>
      </Modal>

      {/* Driver Documents FR-2.3 Modal (Private S3 Signed URLs) */}
      <Modal
        open={Boolean(docsDriver)}
        onClose={() => setDocsDriver(null)}
        title={`وثائق السائق (FR-2.3): ${docsDriver?.full_name || ''}`}
        subtitle="تُحفظ الصور في حاوية S3/R2 خاصة وتُعرض بروابط موقّعة مؤقتة (15 دقيقة) مع فحص Magic Bytes"
      >
        {docsDriver && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Iqama */}
              <div className="p-4 rounded-2xl bg-[#F8F7FC] border border-[#F1F0F5] space-y-3">
                <div className="text-xs font-extrabold text-[#111827]">1. الهوية / الإقامة</div>
                <div>
                  <label className="block text-[11px] font-bold text-[#6B7280] mb-1">تاريخ الانتهاء</label>
                  <input
                    type="date"
                    value={iqamaDate}
                    onChange={(e) => setIqamaDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#6B7280] mb-1">صورة الإقامة (PNG/JPG/WebP حتى 5MB)</label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setIqamaB64(await readFileAsBase64(f));
                    }}
                    className="text-xs w-full"
                  />
                </div>
                {(iqamaB64 || docsDriver.iqama_image_url) && (
                  <img
                    src={iqamaB64 || docsDriver.iqama_image_url}
                    alt="صورة الإقامة"
                    className="w-full h-36 object-cover rounded-xl border border-[#E5E2F0]"
                  />
                )}
              </div>

              {/* License */}
              <div className="p-4 rounded-2xl bg-[#F8F7FC] border border-[#F1F0F5] space-y-3">
                <div className="text-xs font-extrabold text-[#111827]">2. رخصة القيادة</div>
                <div>
                  <label className="block text-[11px] font-bold text-[#6B7280] mb-1">تاريخ الانتهاء</label>
                  <input
                    type="date"
                    value={licenseDate}
                    onChange={(e) => setLicenseDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#6B7280] mb-1">صورة الرخصة (PNG/JPG/WebP حتى 5MB)</label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) setLicenseB64(await readFileAsBase64(f));
                    }}
                    className="text-xs w-full"
                  />
                </div>
                {(licenseB64 || docsDriver.license_image_url) && (
                  <img
                    src={licenseB64 || docsDriver.license_image_url}
                    alt="صورة رخصة القيادة"
                    className="w-full h-36 object-cover rounded-xl border border-[#E5E2F0]"
                  />
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#F1F0F5]">
              <button type="button" onClick={() => setDocsDriver(null)} className="px-4 py-2 rounded-xl bg-[#F8F7FC] text-xs font-bold cursor-pointer">
                إغلاق
              </button>
              <button
                type="button"
                disabled={docsMutation.isPending}
                onClick={() =>
                  docsMutation.mutate({
                    id: docsDriver.id,
                    payload: {
                      iqama_expiry_date: iqamaDate || undefined,
                      license_expiry_date: licenseDate || undefined,
                      ...(iqamaB64 ? { iqama_image_base64: iqamaB64 } : {}),
                      ...(licenseB64 ? { license_image_base64: licenseB64 } : {}),
                    },
                  })
                }
                className="px-5 py-2 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #D946EF 100%)' }}
              >
                {docsMutation.isPending ? 'جاري الرفع والحفظ...' : 'حفظ الوثائق والتواريخ'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
