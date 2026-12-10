'use client';

import React, { useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { Modal } from '../ui/Modal';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

interface ContractFormState {
  id?: string;
  title: string;
  partner_id: string;
  start_date: string;
  end_date: string;
  base_order_rate_sar: number;
  surge_bonus_sar: number;
  monthly_target: number;
  sla_target_minutes: number;
  tier1_bonus_sar: number;
  tier2_bonus_sar: number;
  tier3_bonus_sar: number;
  notes: string;
  contract_pdf_base64?: string;
  contract_pdf_filename?: string;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف PDF'));
    reader.readAsDataURL(file);
  });
}

function todayIso(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}

const EMPTY_FORM = (): ContractFormState => ({
  title: '',
  partner_id: '',
  start_date: todayIso(0),
  end_date: todayIso(365),
  base_order_rate_sar: 18,
  surge_bonus_sar: 5,
  monthly_target: 350,
  sla_target_minutes: 35,
  tier1_bonus_sar: 300,
  tier2_bonus_sar: 450,
  tier3_bonus_sar: 650,
  notes: '',
});

export default function ContractsPricingNative() {
  const queryClient = useQueryClient();

  // Filter & Feedback
  const [filterTab, setFilterTab] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED' | 'EXPIRING'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create / Edit Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<ContractFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  // Guided Flow Popups (Active Block / Suspend Confirm / Delete Confirm)
  const [activeDeleteBlocked, setActiveDeleteBlocked] = useState<any | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<any | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  // Revenue Simulator
  const [calcOrders, setCalcOrders] = useState(350);
  const [calcRate, setCalcRate] = useState(18);
  const [calcSurgeOrders, setCalcSurgeOrders] = useState(40);
  const [calcSurgeBonus, setCalcSurgeBonus] = useState(6);
  const [calcTierBonus, setCalcTierBonus] = useState(300);
  const [calcResult, setCalcResult] = useState<any | null>(null);

  const { data: contractsData, isLoading, isFetching } = useQuery({
    queryKey: ['contracts-pricing', page, limit, filterTab, search],
    queryFn: () => {
      const sp = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        status: filterTab,
      });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/contracts?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const { data: partnersData } = useQuery({
    queryKey: ['partners-for-contracts'],
    queryFn: () => apiRequest('/api/partners?limit=100'),
  });

  const contracts: any[] = contractsData?.contracts || [];
  const summary = contractsData?.summary;
  const partners: any[] = partnersData?.partners || partnersData?.items || [];

  const activeContractsCount = summary?.active ?? contracts.filter((c) => c.status === 'ACTIVE').length;
  const suspendedContractsCount = summary?.suspended ?? contracts.filter((c) => c.status === 'SUSPENDED').length;
  const totalContractsCount = summary?.total ?? contracts.length;
  const expiringSoon: any[] =
    summary?.expiring_titles ||
    contracts.filter(
      (c) => c.status === 'ACTIVE' && typeof c.days_remaining === 'number' && c.days_remaining <= 30,
    );

  const avgRate = useMemo(() => {
    if (typeof summary?.avg_rate_sar === 'number') return summary.avg_rate_sar.toFixed(2);
    if (contracts.length === 0) return '0.00';
    const sum = contracts.reduce((s, c) => s + Number(c.base_order_rate_sar ?? c.base_rate_sar ?? 0), 0);
    return (sum / contracts.length).toFixed(2);
  }, [summary, contracts]);

  const filteredContracts = contracts;

  const saveMutation = useMutation({
    mutationFn: (payload: ContractFormState) => {
      const { id, ...body } = payload;
      if (id) {
        return apiRequest(`/api/contracts/${id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
      }
      return apiRequest('/api/contracts', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['contracts-pricing'] });
      setEditorOpen(false);
      setFormError(null);
      setBanner({
        type: 'success',
        text: vars.id ? 'تم تحديث بيانات العقد وتواريخ السريان بنجاح.' : 'تم إنشاء العقد الجديد وتفعيله وتوثيقه في سجل التدقيق.',
      });
    },
    onError: (err: any) => {
      setFormError(err?.message || 'تعذر حفظ العقد، يرجى التحقق من المدخلات.');
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: 'ACTIVE' | 'SUSPENDED'; reason?: string }) =>
      apiRequest(`/api/contracts/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      }),
    onSuccess: (res: any, vars) => {
      queryClient.invalidateQueries({ queryKey: ['contracts-pricing'] });
      setSuspendTarget(null);
      setSuspendReason('');
      // If user followed the guided popup to suspend first, immediately offer Step 2 (delete) or confirm suspension!
      if (activeDeleteBlocked && activeDeleteBlocked.id === vars.id && vars.status === 'SUSPENDED') {
        const updatedContract = res?.contract || { ...activeDeleteBlocked, status: 'SUSPENDED' };
        setActiveDeleteBlocked(null);
        setDeleteTarget(updatedContract);
        setBanner({
          type: 'success',
          text: 'الخطوة 1 مكتملة: تم إيقاف تنشيط العقد. يمكنك الآن إتمام الحذف النهائي أو الإبقاء عليه موقوفاً.',
        });
        return;
      }
      setBanner({
        type: 'success',
        text:
          vars.status === 'SUSPENDED'
            ? 'تم إيقاف تنشيط العقد بنجاح. أصبح الآن قابلاً للتعديل أو الحذف الآمن.'
            : 'تمت إعادة تنشيط العقد بنجاح.',
      });
    },
    onError: (err: any) => {
      setBanner({ type: 'error', text: err?.message || 'تعذر تحديث حالة العقد.' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/contracts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contracts-pricing'] });
      setDeleteTarget(null);
      setBanner({ type: 'success', text: 'تم حذف العقد الموقوف نهائياً وتوثيق العملية في سجل التدقيق (SHA-256).' });
    },
    onError: (err: any) => {
      setDeleteTarget(null);
      setBanner({ type: 'error', text: err?.message || 'لا يمكن حذف العقد قبل إيقاف تنشيطه.' });
    },
  });

  const uploadPdfMutation = useMutation({
    mutationFn: ({
      id,
      contract_pdf_base64,
      contract_pdf_filename,
    }: {
      id: string;
      contract_pdf_base64: string;
      contract_pdf_filename: string;
    }) =>
      apiRequest(`/api/contracts/${id}/pdf`, {
        method: 'POST',
        body: JSON.stringify({ contract_pdf_base64, contract_pdf_filename }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contracts-pricing'] });
      setBanner({ type: 'success', text: 'تم رفع ملف العقد (PDF) وتوثيقه في MinIO S3 وسجل التدقيق بنجاح.' });
    },
    onError: (err: any) => {
      setBanner({ type: 'error', text: err?.message || 'فشل رفع ملف PDF — تأكد من أنه ملف PDF صالح.' });
    },
  });

  const handleQuickPdfUpload = async (contractId: string, file?: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setBanner({ type: 'error', text: 'يُسمح فقط برفع ملفات بصيغة PDF.' });
      return;
    }
    try {
      const b64 = await readFileAsBase64(file);
      uploadPdfMutation.mutate({ id: contractId, contract_pdf_base64: b64, contract_pdf_filename: file.name });
    } catch (e: any) {
      setBanner({ type: 'error', text: e?.message || 'تعذر قراءة الملف' });
    }
  };

  const calcMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/contracts/calculate', {
        method: 'POST',
        body: JSON.stringify({
          orders: calcOrders,
          rate_sar: calcRate,
          surge_orders: calcSurgeOrders,
          surge_bonus_sar: calcSurgeBonus,
          tier_bonus_sar: calcTierBonus,
        }),
      }),
    onSuccess: (res) => setCalcResult(res),
  });

  const openCreateModal = () => {
    setFormError(null);
    setForm({
      ...EMPTY_FORM(),
      partner_id: partners[0]?.id || '',
    });
    setEditorOpen(true);
  };

  const openEditModal = (c: any) => {
    setFormError(null);
    setForm({
      id: c.id,
      title: c.title || '',
      partner_id: c.partner_id || '',
      start_date: c.start_date || todayIso(0),
      end_date: c.end_date || todayIso(365),
      base_order_rate_sar: Number(c.base_order_rate_sar ?? 18),
      surge_bonus_sar: Number(c.surge_bonus_sar ?? 0),
      monthly_target: Number(c.monthly_target ?? 350),
      sla_target_minutes: Number(c.sla_target_minutes ?? 35),
      tier1_bonus_sar: Number(c.tier1_bonus_sar ?? 0),
      tier2_bonus_sar: Number(c.tier2_bonus_sar ?? 0),
      tier3_bonus_sar: Number(c.tier3_bonus_sar ?? 0),
      notes: c.notes || '',
    });
    setEditorOpen(true);
  };

  const handleSaveSubmit = () => {
    if (!form.title.trim()) {
      setFormError('يرجى إدخال عنوان العقد أو اللائحة.');
      return;
    }
    if (!form.start_date || !form.end_date) {
      setFormError('يجب تحديد تاريخ بداية العقد وتاريخ نهايته.');
      return;
    }
    if (new Date(form.end_date) < new Date(form.start_date)) {
      setFormError('تاريخ نهاية العقد يجب أن يكون بعد تاريخ البداية.');
      return;
    }
    saveMutation.mutate(form);
  };

  const handleDeleteClick = (c: any) => {
    if (c.status === 'ACTIVE') {
      // Guided Flow Popup explaining the exact safe deletion flow!
      setActiveDeleteBlocked(c);
    } else {
      setDeleteTarget(c);
    }
  };

  const simulateFromContract = (c: any) => {
    setCalcOrders(Number(c.monthly_target ?? 350));
    setCalcRate(Number(c.base_order_rate_sar ?? 18));
    setCalcSurgeBonus(Number(c.surge_bonus_sar ?? 5));
    setCalcTierBonus(Number(c.tier1_bonus_sar ?? 300));
    setCalcResult(null);
  };

  const previewTotal =
    calcResult?.total_sar ??
    calcOrders * calcRate + calcSurgeOrders * calcSurgeBonus + calcTierBonus;

  return (
    <AppShell
      pageTitle="لوائح التسعير والعقود"
      pageSubtitle="إدارة ديناميكية لعقود القطاعات والشركاء بتواريخ البداية والنهاية، التعديل، إيقاف التنشيط، والحذف الآمن"
      headerActions={
        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
        >
          <span className="material-symbols-outlined text-base">add_circle</span>
          إنشاء عقد / لائحة جديدة
        </button>
      }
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

        {/* Proactive Contract Expiry Alert Banner */}
        {expiringSoon.length > 0 && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-xl text-amber-600 shrink-0">notifications_active</span>
              <div>
                <div className="font-extrabold text-amber-900">
                  إنذار اقتراب انتهاء العقود: يوجد {expiringSoon.length} عقد نشط ينتهي خلال 30 يوماً أو أقل!
                </div>
                <div className="text-amber-800 mt-0.5">
                  {expiringSoon
                    .map((c) => `${c.title} (${c.days_remaining < 0 ? 'منتهي' : `متبقي ${c.days_remaining} يوم`})`)
                    .join(' • ')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFilterTab('EXPIRING')}
              className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
            >
              عرض العقود القريبة للانتهاء
            </button>
          </div>
        )}

        {/* Top KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="العقود النشطة"
            value={activeContractsCount}
            icon="request_quote"
            footerLeft={`من إجمالي ${totalContractsCount} عقد`}
          />
          <KpiCard
            title="متوسط سعر الطلب الأساسي"
            value={avgRate}
            unit="ر.س"
            icon="payments"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
            footerLeft="للعقود السارية حالياً"
          />
          <KpiCard
            title="عقود قاربت على الانتهاء"
            value={expiringSoon.length}
            icon="event_upcoming"
            iconBg={expiringSoon.length > 0 ? 'bg-amber-50' : 'bg-slate-100'}
            iconColor={expiringSoon.length > 0 ? 'text-amber-600' : 'text-slate-500'}
            footerLeft="خلال 30 يوماً أو أقل"
            footerBadge={expiringSoon.length > 0 ? 'تحتاج تجديد' : 'مستقر'}
            footerBadgeClass={expiringSoon.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}
          />
          <KpiCard
            title="العقود الموقوفة"
            value={suspendedContractsCount}
            icon="pause_circle"
            iconBg="bg-slate-100"
            iconColor="text-slate-600"
            footerLeft="جاهزة للتعديل أو الحذف الآمن"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Contracts List */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-extrabold text-[#111827]">
                  العقود والاتفاقيات المعتمدة ({contractsData?.meta?.total ?? filteredContracts.length})
                </h2>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="بحث بالعقد أو القطاع..."
                  className="px-3 py-1.5 rounded-xl border border-[#E5E2F0] text-xs w-48 focus:outline-none focus:border-[#7C3AED]"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { key: 'ALL', label: `الكل (${totalContractsCount})` },
                  { key: 'ACTIVE', label: `النشطة (${activeContractsCount})` },
                  { key: 'SUSPENDED', label: `الموقوفة (${suspendedContractsCount})` },
                  { key: 'EXPIRING', label: `قرب الانتهاء (${expiringSoon.length})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setFilterTab(tab.key as any);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-colors ${
                      filterTab === tab.key
                        ? 'bg-[#7C3AED] text-white'
                        : 'bg-[#F8F7FC] text-[#4B5563] hover:bg-[#EDE9FE]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {isLoading ? (
              <div className="py-12 text-center text-xs text-[#6B7280]">جاري تحميل العقود...</div>
            ) : filteredContracts.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#6B7280] space-y-2">
                <p>لا توجد عقود مطابقة لهذا الفلتر.</p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-4 py-2 rounded-xl bg-[#EDE9FE] text-[#6D28D9] font-bold cursor-pointer"
                >
                  + إنشاء عقد جديد
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredContracts.map((c) => {
                  const isActive = c.status === 'ACTIVE';
                  const daysLeft = typeof c.days_remaining === 'number' ? c.days_remaining : null;
                  const isExpiring = isActive && daysLeft !== null && daysLeft <= 30 && daysLeft >= 0;
                  const isExpired = daysLeft !== null && daysLeft < 0;

                  return (
                    <div
                      key={c.id}
                      className={`p-4 rounded-2xl border transition-all space-y-3 ${
                        isActive
                          ? 'border-[#E9D5FF] bg-[#FAF8FF]/60 hover:border-[#C084FC]'
                          : 'border-slate-200 bg-slate-50/70'
                      }`}
                    >
                      {/* Header Row */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-sm text-[#111827]">{c.title}</span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                isActive
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {isActive ? 'نشط (ACTIVE)' : 'موقوف (SUSPENDED)'}
                            </span>
                            {isExpired && (
                              <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                                منتهي الصلاحية
                              </span>
                            )}
                            {isExpiring && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                متبقي {daysLeft} يوم فقط
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#6B7280] mt-1">
                            المرجع: <span className="font-mono font-bold text-[#7C3AED]">{c.id}</span> • القطاع / الشريك:{' '}
                            <span className="font-bold text-[#374151]">{c.partner_name || 'عام'}</span>
                          </div>
                        </div>

                        <div className="text-left">
                          <div className="text-[10px] text-[#6B7280]">سعر الطلب الأساسي</div>
                          <div className="font-mono text-lg font-extrabold text-[#6D28D9]">
                            {Number(c.base_order_rate_sar ?? 0).toFixed(2)} ر.س
                          </div>
                        </div>
                      </div>

                      {/* Start / End Dates + Rules Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
                        <div className="p-2.5 rounded-xl bg-white border border-[#F1F0F5]">
                          <div className="text-[#6B7280] flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs text-[#7C3AED]">calendar_today</span>
                            بداية العقد
                          </div>
                          <div className="font-mono font-bold text-[#111827] mt-0.5">{c.start_date || 'غير محدد'}</div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white border border-[#F1F0F5]">
                          <div className="text-[#6B7280] flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs text-amber-600">event_busy</span>
                            نهاية العقد
                          </div>
                          <div className="font-mono font-bold text-[#111827] mt-0.5">
                            {c.end_date || 'غير محدد'}
                            {daysLeft !== null && daysLeft >= 0 && (
                              <span className="text-[10px] text-[#6B7280] mr-1">({daysLeft} يوم)</span>
                            )}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white border border-[#F1F0F5]">
                          <div className="text-[#6B7280]">حافز الذروة + SLA</div>
                          <div className="font-bold text-[#111827] mt-0.5">
                            +{Number(c.surge_bonus_sar || 0)} ر.س • {Number(c.sla_target_minutes || 35)} د
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white border border-[#F1F0F5]">
                          <div className="text-[#6B7280]">الهدف الشهري</div>
                          <div className="font-mono font-bold text-[#111827] mt-0.5">
                            {Number(c.monthly_target || 350)} طلب/شهر
                          </div>
                        </div>
                      </div>

                      {/* Bonus Tiers Pill Row */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="text-[#6B7280] font-bold">شرائح الحوافز:</span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#EDE9FE] text-[#6D28D9] font-bold">
                          الشريحة 1: {Number(c.tier1_bonus_sar || 0)} ر.س
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#EDE9FE] text-[#6D28D9] font-bold">
                          الشريحة 2: {Number(c.tier2_bonus_sar || 0)} ر.س
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#EDE9FE] text-[#6D28D9] font-bold">
                          الشريحة 3: {Number(c.tier3_bonus_sar || 0)} ر.س
                        </span>
                      </div>

                      {/* Action Buttons Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#ECEAF5]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => simulateFromContract(c)}
                            className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F3E8FF] border border-[#E5E2F0] text-[#6D28D9] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-sm">calculate</span>
                            محاكاة
                          </button>

                          {c.contract_pdf_url ? (
                            <a
                              href={c.contract_pdf_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-1"
                            >
                              <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                              عرض عقد PDF
                            </a>
                          ) : (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[10.5px] font-bold">
                              لا يوجد PDF مرفق
                            </span>
                          )}

                          <label className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-[#E5E2F0] text-[#374151] text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                            <span className="material-symbols-outlined text-sm">upload_file</span>
                            {c.contract_pdf_url ? 'تحديث PDF' : 'رفع PDF'}
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              onChange={(e) => {
                                handleQuickPdfUpload(c.id, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-sm">edit</span>
                            تعديل العقد
                          </button>

                          {isActive ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSuspendReason('');
                                setSuspendTarget(c);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-sm">pause_circle</span>
                              إيقاف التنشيط
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={statusMutation.isPending}
                              onClick={() => statusMutation.mutate({ id: c.id, status: 'ACTIVE' })}
                              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-sm">play_circle</span>
                              إعادة التنشيط
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteClick(c)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-red-50/70 hover:bg-red-100 text-red-600 border border-dashed border-red-200'
                                : 'bg-red-600 hover:bg-red-700 text-white'
                            }`}
                          >
                            <span className="material-symbols-outlined text-sm">delete</span>
                            حذف العقد
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <PaginationBar
              meta={contractsData?.meta}
              page={page}
              limit={limit}
              onPageChange={setPage}
              onLimitChange={setLimit}
              isFetching={isFetching}
              label="عقد"
            />
          </div>

          {/* Interactive Revenue Simulator */}
          <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4 h-fit">
            <div>
              <h2 className="text-sm font-extrabold text-[#111827]">حاسبة إيرادات العقود الفورية</h2>
              <p className="text-[11px] text-[#6B7280] mt-0.5">
                اضغط "محاكاة في الحاسبة" على أي عقد لتعبئة أرقامه تلقائياً.
              </p>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">عدد الطلبات الشهري</label>
                <input
                  type="number"
                  value={calcOrders}
                  onChange={(e) => {
                    setCalcOrders(Number(e.target.value));
                    setCalcResult(null);
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E5E2F0]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">سعر الطلب (ر.س)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={calcRate}
                    onChange={(e) => {
                      setCalcRate(Number(e.target.value));
                      setCalcResult(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">حافز الشريحة (ر.س)</label>
                  <input
                    type="number"
                    value={calcTierBonus}
                    onChange={(e) => {
                      setCalcTierBonus(Number(e.target.value));
                      setCalcResult(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold mb-1">طلبات الذروة</label>
                  <input
                    type="number"
                    value={calcSurgeOrders}
                    onChange={(e) => {
                      setCalcSurgeOrders(Number(e.target.value));
                      setCalcResult(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">حافز الذروة (ر.س)</label>
                  <input
                    type="number"
                    value={calcSurgeBonus}
                    onChange={(e) => {
                      setCalcSurgeBonus(Number(e.target.value));
                      setCalcResult(null);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={calcMutation.isPending}
                onClick={() => calcMutation.mutate()}
                className="w-full py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer"
              >
                {calcMutation.isPending ? 'جاري الاحتساب...' : 'احتساب الإيراد المتوقع'}
              </button>
              <div className="p-4 rounded-xl bg-[#F3E8FF] text-[#5B21B6] space-y-1.5">
                <div className="text-[11px] font-bold">الإجمالي التقديري الشهري</div>
                <div className="text-2xl font-extrabold font-mono">
                  {Number(previewTotal).toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.س
                </div>
                <div className="text-[10.5px] text-[#6D28D9]/80 flex flex-wrap gap-2 pt-1 border-t border-[#DDD6FE]">
                  <span>أساسي: {(calcOrders * calcRate).toLocaleString()}</span>
                  <span>• ذروة: {(calcSurgeOrders * calcSurgeBonus).toLocaleString()}</span>
                  <span>• شريحة: {calcTierBonus.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Create / Edit Contract Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={form.id ? `تعديل العقد (${form.id})` : 'إنشاء عقد / لائحة تسعير جديدة'}
        subtitle="حدد تواريخ سريان العقد (البداية والنهاية) وشرائح التسعير والحوافز"
      >
        <div className="space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold">{formError}</div>
          )}

          <div>
            <label className="block font-bold mb-1">عنوان العقد / اللائحة *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="مثال: لائحة تسعير وحوافز قطاع شرق الرياض 2026"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">القطاع / الشريك المرتبط</label>
            <select
              value={form.partner_id}
              onChange={(e) => setForm({ ...form, partner_id: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0] bg-white"
            >
              <option value="">عام — جميع القطاعات</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.id})
                </option>
              ))}
            </select>
          </div>

          {/* Start & End Date Pickers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF8FF] border border-[#E9D5FF]">
            <div>
              <label className="block font-bold mb-1 text-[#5B21B6]">تاريخ بداية العقد *</label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-mono"
              />
            </div>
            <div>
              <label className="block font-bold mb-1 text-[#5B21B6]">تاريخ نهاية العقد *</label>
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold mb-1">سعر الطلب (ر.س)</label>
              <input
                type="number"
                step="0.5"
                value={form.base_order_rate_sar}
                onChange={(e) => setForm({ ...form, base_order_rate_sar: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">حافز الذروة (ر.س)</label>
              <input
                type="number"
                step="0.5"
                value={form.surge_bonus_sar}
                onChange={(e) => setForm({ ...form, surge_bonus_sar: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">الهدف الشهري</label>
              <input
                type="number"
                value={form.monthly_target}
                onChange={(e) => setForm({ ...form, monthly_target: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">هدف SLA (دقيقة)</label>
              <input
                type="number"
                value={form.sla_target_minutes}
                onChange={(e) => setForm({ ...form, sla_target_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold mb-1">حافز الشريحة 1 (ر.س)</label>
              <input
                type="number"
                value={form.tier1_bonus_sar}
                onChange={(e) => setForm({ ...form, tier1_bonus_sar: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">حافز الشريحة 2 (ر.س)</label>
              <input
                type="number"
                value={form.tier2_bonus_sar}
                onChange={(e) => setForm({ ...form, tier2_bonus_sar: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">حافز الشريحة 3 (ر.س)</label>
              <input
                type="number"
                value={form.tier3_bonus_sar}
                onChange={(e) => setForm({ ...form, tier3_bonus_sar: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-[#E5E2F0]"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1.5">
            <label className="block font-bold text-rose-900">نسخة العقد الموقّع (ملف PDF — اختياري)</label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const b64 = await readFileAsBase64(file);
                setForm((prev) => ({
                  ...prev,
                  contract_pdf_base64: b64,
                  contract_pdf_filename: file.name,
                }));
              }}
              className="w-full text-[11px] file:ml-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-rose-600 file:text-white file:font-bold file:cursor-pointer"
            />
            {form.contract_pdf_filename && (
              <div className="text-[11px] text-emerald-700 font-bold">تم اختيار الملف: {form.contract_pdf_filename}</div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={handleSaveSubmit}
              className="px-5 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer disabled:opacity-60"
            >
              {saveMutation.isPending ? 'جاري الحفظ...' : form.id ? 'حفظ التعديلات' : 'إنشاء وتفعيل العقد'}
            </button>
          </div>
        </div>
      </Modal>

      {/* 2. Guided Flow Popup: Cannot Delete ACTIVE Contract Directly! */}
      <Modal
        open={Boolean(activeDeleteBlocked)}
        onClose={() => setActiveDeleteBlocked(null)}
        title="لا يمكن حذف عقد نشط مباشرة!"
        subtitle="حماية الحوكمة المالية ومنع تعطل احتساب الرواتب والطلبات الجارية"
        maxWidth="max-w-lg"
      >
        {activeDeleteBlocked && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
              <span className="material-symbols-outlined text-2xl text-amber-600 shrink-0">gpp_maybe</span>
              <div className="space-y-1">
                <div className="font-extrabold text-amber-900 text-sm">
                  العقد «{activeDeleteBlocked.title}» ما زال نشطاً (ACTIVE)
                </div>
                <p className="text-amber-800 leading-relaxed">
                  يمنع النظام حذف أي عقد سارٍ بشكل مباشر لتفادي انقطاع التسعير أو تضارب مسيرات الرواتب.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-[#E9D5FF] space-y-3">
              <div className="font-extrabold text-[#5B21B6]">المسار الصحيح لحذف العقد بأمان:</div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#7C3AED] text-white font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <div>
                  <div className="font-bold text-[#111827]">إيقاف تنشيط العقد أولاً (SUSPENDED)</div>
                  <div className="text-[#6B7280]">لإيقاف ربطه بالطلبات الجديدة وتوثيق الإيقاف في سجل التدقيق.</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <div className="font-bold text-[#111827]">تأكيد الحذف النهائي بعد الإيقاف</div>
                  <div className="text-[#6B7280]">بمجرد تحويل حالته إلى «موقوف»، سيُفتح لك خيار الحذف النهائي مباشرة.</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveDeleteBlocked(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
              >
                إغلاق
              </button>
              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: activeDeleteBlocked.id,
                    status: 'SUSPENDED',
                    reason: 'إيقاف تمهيدي قبل الحذف الآمن',
                  })
                }
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-base">pause_circle</span>
                {statusMutation.isPending ? 'جاري الإيقاف...' : 'إيقاف تنشيط العقد الآن (الخطوة 1)'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* 3. Suspend Contract Confirmation Modal */}
      <Modal
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title="تأكيد إيقاف تنشيط العقد"
        subtitle={suspendTarget?.title}
        maxWidth="max-w-md"
      >
        {suspendTarget && (
          <div className="space-y-4 text-xs">
            <p className="text-[#4B5563] leading-relaxed">
              عند إيقاف تنشيط هذا العقد، لن يُطبَّق على الطلبات الجديدة، وستتمكن من تعديله أو حذفه نهائياً، كما يمكنك
              إعادة تنشيطه في أي وقت.
            </p>
            <div>
              <label className="block font-bold mb-1">سبب الإيقاف (اختياري للتدقيق)</label>
              <input
                type="text"
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="مثال: استبدال بلائحة تسعير جديدة للربع القادم"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
              >
                تراجع
              </button>
              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: suspendTarget.id,
                    status: 'SUSPENDED',
                    reason: suspendReason || undefined,
                  })
                }
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
              >
                {statusMutation.isPending ? 'جاري الإيقاف...' : 'تأكيد إيقاف التنشيط'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* 4. Permanent Delete Confirmation Modal (Only for SUSPENDED contracts) */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="تأكيد الحذف النهائي للعقد الموقوف"
        subtitle={deleteTarget?.title}
        maxWidth="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 space-y-1">
              <div className="font-extrabold">هل أنت متأكد من الحذف النهائي؟</div>
              <p>
                العقد <span className="font-mono font-bold">{deleteTarget.id}</span> موقوف حالياً. سيتم حذفه نهائياً من
                سجل العقود مع حفظ أثر العملية في سجل التدقيق المشفر (`SHA-256`).
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold cursor-pointer"
              >
                إلغاء (الإبقاء موقوفاً)
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer"
              >
                {deleteMutation.isPending ? 'جاري الحذف...' : 'حذف العقد نهائياً'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
