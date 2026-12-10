'use client';

import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import { AppShell } from '../ui/AppShell';
import { Modal } from '../ui/Modal';
import { PaginationBar } from '../ui/PaginationBar';

interface BulkVehicleRow {
  plate_number: string;
  model: string;
  vehicle_type: 'CAR' | 'MOTORCYCLE' | 'VAN';
  power_source: 'PETROL' | 'ELECTRIC' | 'HYBRID';
  odometer_km: number;
  year: number;
  engine_cc?: number;
  battery_capacity_kwh?: number;
  color?: string;
}

function parseVehicleType(raw?: string): 'CAR' | 'MOTORCYCLE' | 'VAN' {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'motorcycle' || s === 'moto' || s === 'bike' || s.includes('دراج') || s.includes('موتو') || s.includes('دباب')) {
    return 'MOTORCYCLE';
  }
  if (s === 'van' || s.includes('فان') || s.includes('شحن')) return 'VAN';
  return 'CAR';
}

function parsePowerSource(raw?: string): 'PETROL' | 'ELECTRIC' | 'HYBRID' {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'electric' || s === 'ev' || s.includes('كهرب')) return 'ELECTRIC';
  if (s === 'hybrid' || s.includes('هجين') || s.includes('هايبرد')) return 'HYBRID';
  return 'PETROL';
}

function normalizeVehicleExcelRow(raw: Record<string, any>): BulkVehicleRow {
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
  const vehicle_type = parseVehicleType(get('النوع', 'فئة', 'type', 'category'));
  const power_source = parsePowerSource(get('الطاقة', 'الوقود', 'power', 'fuel'));
  const ccRaw = Number(get('المحرك', 'سعة', 'cc', 'engine'));
  const kwhRaw = Number(get('البطارية', 'بطاريه', 'kwh', 'battery'));
  return {
    plate_number: get('اللوحة', 'لوحه', 'plate'),
    model: get('الموديل', 'الطراز', 'model', 'make'),
    vehicle_type,
    power_source,
    odometer_km: Number(get('العداد', 'كم', 'odometer', 'km')) || 0,
    year: Number(get('السنة', 'سنه', 'year')) || new Date().getFullYear(),
    ...(power_source === 'ELECTRIC'
      ? { battery_capacity_kwh: kwhRaw || 4.8 }
      : { engine_cc: ccRaw || (vehicle_type === 'MOTORCYCLE' ? 150 : 1500) }),
    color: get('اللون', 'color') || undefined,
  };
}

function readPdfAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة ملف PDF'));
    reader.readAsDataURL(file);
  });
}

export default function FleetVehiclesNative() {
  const queryClient = useQueryClient();
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'CAR' | 'MOTORCYCLE' | 'VAN'>('ALL');
  const [powerFilter, setPowerFilter] = useState<'ALL' | 'PETROL' | 'ELECTRIC'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [showAddMaint, setShowAddMaint] = useState(false);
  const [maintError, setMaintError] = useState<string | null>(null);
  const [maintForm, setMaintForm] = useState({
    status: 'COMPLETED',
    category: 'PERIODIC_SERVICE',
    service_date: new Date().toISOString().slice(0, 10),
    next_service_date: '',
    odometer_at_service: '',
    workshop_name: 'ورشة أساطيل المعتمدة',
    parts_cost_sar: '180',
    labor_cost_sar: '90',
    notes: '',
    invoice_pdf_base64: '',
    invoice_pdf_filename: '',
  });
  const [bulkTab, setBulkTab] = useState<'builder' | 'file' | 'paste'>('builder');
  const [pasteText, setPasteText] = useState('');
  const [bulkRows, setBulkRows] = useState<BulkVehicleRow[]>([
    { plate_number: '', model: '', vehicle_type: 'MOTORCYCLE', power_source: 'PETROL', odometer_km: 0, year: 2025, engine_cc: 150 },
    { plate_number: '', model: '', vehicle_type: 'CAR', power_source: 'PETROL', odometer_km: 0, year: 2025, engine_cc: 1500 },
  ]);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    plate_number: '',
    model: '',
    vehicle_type: 'MOTORCYCLE',
    power_source: 'PETROL',
    odometer_km: '0',
    engine_cc: '150',
    battery_capacity_kwh: '4.8',
  });

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['fleet-vehicles', typeFilter, powerFilter, search, page, limit],
    queryFn: () => {
      const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (typeFilter !== 'ALL') qs.set('vehicle_type', typeFilter);
      if (powerFilter !== 'ALL') qs.set('power_source', powerFilter);
      if (search.trim()) qs.set('search', search.trim());
      return apiRequest(`/api/vehicles?${qs.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const { data: dossier, isLoading: loadingDossier } = useQuery({
    queryKey: ['vehicle-dossier', selectedVehicleId],
    queryFn: () => apiRequest(`/api/maintenance/vehicle/${selectedVehicleId}/details`),
    enabled: Boolean(selectedVehicleId),
  });

  const recordMaintMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/api/maintenance/vehicle/${selectedVehicleId}/records`, {
        method: 'POST',
        body: JSON.stringify({
          status: maintForm.status,
          category: maintForm.category,
          service_date: maintForm.service_date,
          ...(maintForm.next_service_date ? { next_service_date: maintForm.next_service_date } : {}),
          ...(maintForm.odometer_at_service !== '' ? { odometer_at_service: Number(maintForm.odometer_at_service) } : {}),
          workshop_name: maintForm.workshop_name,
          parts_cost_sar: Number(maintForm.parts_cost_sar || 0),
          labor_cost_sar: Number(maintForm.labor_cost_sar || 0),
          notes: maintForm.notes,
          ...(maintForm.invoice_pdf_base64
            ? {
                invoice_pdf_base64: maintForm.invoice_pdf_base64,
                invoice_pdf_filename: maintForm.invoice_pdf_filename,
              }
            : {}),
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicle-dossier', selectedVehicleId] });
      queryClient.invalidateQueries({ queryKey: ['fleet-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['maintenance-overview'] });
      setShowAddMaint(false);
      setMaintError(null);
      setMaintForm((prev) => ({
        ...prev,
        notes: '',
        invoice_pdf_base64: '',
        invoice_pdf_filename: '',
      }));
      setToast('تم تسجيل الصيانة وتحديث التواريخ والعداد ورفع PDF في MinIO S3 بنجاح');
      setTimeout(() => setToast(null), 4500);
    },
    onError: (err: any) => {
      setMaintError(err?.message || 'تعذر تسجيل الصيانة — تحقق من قراءة العداد وملف الـ PDF.');
    },
  });

  const uploadWoPdfMutation = useMutation({
    mutationFn: ({
      woId,
      invoice_pdf_base64,
      invoice_pdf_filename,
    }: {
      woId: string;
      invoice_pdf_base64: string;
      invoice_pdf_filename: string;
    }) =>
      apiRequest(`/api/maintenance/work-orders/${woId}/pdf`, {
        method: 'POST',
        body: JSON.stringify({ invoice_pdf_base64, invoice_pdf_filename }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicle-dossier', selectedVehicleId] });
      setToast('تم رفع ملف PDF الصيانة وحفظه في MinIO S3 وتوثيقه بـ SHA-256');
      setTimeout(() => setToast(null), 4000);
    },
    onError: (err: any) => {
      setMaintError(err?.message || 'فشل رفع ملف PDF الصيانة');
    },
  });

  const openVehicleDetails = (v: any) => {
    setSelectedVehicleId(v.id);
    setShowAddMaint(false);
    setMaintError(null);
    setMaintForm((prev) => ({
      ...prev,
      odometer_at_service: String(v.odometer_km ?? 0),
      service_date: new Date().toISOString().slice(0, 10),
      next_service_date: '',
      invoice_pdf_base64: '',
      invoice_pdf_filename: '',
    }));
  };

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/vehicles', {
        method: 'POST',
        body: JSON.stringify({
          plate_number: form.plate_number.trim(),
          model: form.model.trim(),
          vehicle_type: form.vehicle_type,
          power_source: form.power_source,
          odometer_km: Number(form.odometer_km || 0),
          ...(form.power_source === 'ELECTRIC'
            ? { battery_capacity_kwh: Number(form.battery_capacity_kwh || 4.8), battery_health_pct: 100, swap_cycles: 0 }
            : { engine_cc: Number(form.engine_cc || 150) }),
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fleet-vehicles'] });
      setShowAdd(false);
      setForm({ ...form, plate_number: '', model: '', odometer_km: '0' });
      setToast('تم تسجيل المركبة في الأسطول بنجاح وتطبيق سياسة الصيانة الدورية تلقائياً');
      setTimeout(() => setToast(null), 3500);
    },
  });

  const serviceDoneMutation = useMutation({
    mutationFn: (v: any) =>
      apiRequest(`/api/vehicles/${v.id}/service-completed`, {
        method: 'POST',
        body: JSON.stringify({ odometer_km: v.odometer_km }),
      }),
    onSuccess: (_res, v) => {
      queryClient.invalidateQueries({ queryKey: ['fleet-vehicles'] });
      setToast(`تم اعتماد الصيانة الدورية لـ ${v.plate_number} وتحديث موعد الصيانة القادمة بـ SHA-256`);
      setTimeout(() => setToast(null), 4000);
    },
  });

  const bulkCreateMutation = useMutation({
    mutationFn: (rows: BulkVehicleRow[]) =>
      apiRequest('/api/vehicles/bulk', {
        method: 'POST',
        body: JSON.stringify({ vehicles: rows }),
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['fleet-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['maintenance-overview'] });
      setShowBulk(false);
      setBulkError(null);
      setBulkRows([
        { plate_number: '', model: '', vehicle_type: 'MOTORCYCLE', power_source: 'PETROL', odometer_km: 0, year: 2025, engine_cc: 150 },
        { plate_number: '', model: '', vehicle_type: 'CAR', power_source: 'PETROL', odometer_km: 0, year: 2025, engine_cc: 1500 },
      ]);
      const b = res?.breakdown || {};
      setToast(
        `تم الاستيراد الجماعي بنجاح: ${res?.imported_count ?? 0} أصل (سيارات: ${b.cars ?? 0}، دراجات: ${b.motorcycles ?? 0}، فانات: ${b.vans ?? 0})${res?.skipped_count ? ` • تم تجاوز ${res.skipped_count} لوحة مكررة` : ''}`,
      );
      setTimeout(() => setToast(null), 6000);
    },
    onError: (err: any) => {
      setBulkError(err?.message || 'حدث خطأ أثناء الاستيراد الجماعي للمركبات');
    },
  });

  const downloadExcelTemplate = () => {
    const sample = [
      {
        'رقم اللوحة': '8101 م ط ر',
        'الموديل': 'هوندا CB150R توصيل 2025',
        'النوع': 'دراجة نارية',
        'الطاقة': 'بنزين',
        'العداد': 0,
        'السنة': 2025,
        'سعة المحرك CC': 150,
        'سعة البطارية kWh': '',
        'اللون': 'أحمر',
      },
      {
        'رقم اللوحة': '8202 ك هـ ر',
        'الموديل': 'دراجة كهربائية E-Moto Pro 2025',
        'النوع': 'MOTORCYCLE',
        'الطاقة': 'كهرباء',
        'العداد': 120,
        'السنة': 2025,
        'سعة المحرك CC': '',
        'سعة البطارية kWh': 4.8,
        'اللون': 'أخضر',
      },
      {
        'رقم اللوحة': '8303 س ي ر',
        'الموديل': 'تويوتا يارس سيدان 2025',
        'النوع': 'سيارة',
        'الطاقة': 'بنزين',
        'العداد': 500,
        'السنة': 2025,
        'سعة المحرك CC': 1500,
        'سعة البطارية kWh': '',
        'اللون': 'أبيض',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Fleet_Import');
    XLSX.writeFile(wb, 'asateel-fleet-bulk-template.xlsx');
  };

  const handleBulkFileUpload = async (file?: File | null) => {
    if (!file) return;
    setBulkError(null);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const jsonRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });
      const parsed = jsonRows.map(normalizeVehicleExcelRow).filter((r) => r.plate_number || r.model);
      if (parsed.length === 0) {
        setBulkError('الملف لا يحتوي على صفوف صالحة. حمّل القالب الجاهز للتأكد من أسماء الأعمدة.');
        return;
      }
      setBulkRows(parsed);
      setBulkTab('builder');
    } catch {
      setBulkError('تعذر قراءة ملف Excel / CSV — تأكد من سلامة الملف.');
    }
  };

  const handleParsePasted = () => {
    setBulkError(null);
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setBulkError('يرجى لصق صف واحد على الأقل (رقم اللوحة، الموديل، النوع، الطاقة، العداد)');
      return;
    }
    const parsed: BulkVehicleRow[] = [];
    for (const line of lines) {
      const cols = line.split(/\t|,|;/).map((c) => c.trim());
      if (cols.length < 2) continue;
      // Skip header row if pasted
      if (/لوح|plate/i.test(cols[0]) && /موديل|model/i.test(cols[1])) continue;
      const vType = parseVehicleType(cols[2]);
      const pSrc = parsePowerSource(cols[3]);
      parsed.push({
        plate_number: cols[0] || '',
        model: cols[1] || '',
        vehicle_type: vType,
        power_source: pSrc,
        odometer_km: Number(cols[4]) || 0,
        year: Number(cols[5]) || new Date().getFullYear(),
        ...(pSrc === 'ELECTRIC'
          ? { battery_capacity_kwh: Number(cols[6]) || 4.8 }
          : { engine_cc: Number(cols[6]) || (vType === 'MOTORCYCLE' ? 150 : 1500) }),
      });
    }
    if (parsed.length === 0) {
      setBulkError('لم يتم العثور على صفوف صالحة في النص الملصق.');
      return;
    }
    setBulkRows(parsed);
    setBulkTab('builder');
  };

  const addQuickBulkRow = (vehicle_type: 'CAR' | 'MOTORCYCLE' | 'VAN', power_source: 'PETROL' | 'ELECTRIC') => {
    setBulkRows((prev) => [
      ...prev,
      {
        plate_number: '',
        model: '',
        vehicle_type,
        power_source,
        odometer_km: 0,
        year: new Date().getFullYear(),
        ...(power_source === 'ELECTRIC'
          ? { battery_capacity_kwh: 4.8 }
          : { engine_cc: vehicle_type === 'MOTORCYCLE' ? 150 : 1500 }),
      },
    ]);
  };

  const validBulkRows = bulkRows.filter((r) => r.plate_number.trim() && r.model.trim());

  const vehicles: any[] = data?.vehicles || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: vehicles.length, hasNext: false };

  return (
    <AppShell
      pageTitle="إدارة الأسطول متعدد الأصول (سيارات • دراجات نارية • كهربائية)"
      pageSubtitle="تتبع فواصل الصيانة الدورية، صحة بطاريات الدراجات الكهربائية، وحالة العهدة المباشرة"
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setBulkError(null);
              setShowBulk(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-sm">upload_file</span>
            <span>إضافة جماعية (Excel / متعدد)</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span className="material-symbols-outlined text-sm">add_circle</span>
            <span>إضافة مركبة / دراجة</span>
          </button>
        </div>
      }
    >
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'ALL', label: 'الكل' },
            { id: 'CAR', label: '🚗 سيارات (CAR)' },
            { id: 'MOTORCYCLE', label: '🏍️ دراجات نارية (MOTORCYCLE)' },
            { id: 'VAN', label: '🚐 فانات (VAN)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setTypeFilter(tab.id as any); setPage(1); }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                typeFilter === tab.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => { setPowerFilter((p) => (p === 'ELECTRIC' ? 'ALL' : 'ELECTRIC')); setPage(1); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              powerFilter === 'ELECTRIC' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-emerald-700 border-emerald-200'
            }`}
          >
            ⚡ كهربائية فقط
          </button>
        </div>

        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="بحث برقم اللوحة أو الطراز..."
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs w-64"
        />
      </div>

      <div className="bg-white rounded-2xl border border-[#ECEAF3] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4">المركبة واللوحة</th>
                <th className="py-3 px-4">الفئة والطاقة</th>
                <th className="py-3 px-4">المواصفات الفنية</th>
                <th className="py-3 px-4">العداد والصيانة الدورية</th>
                <th className="py-3 px-4">الحالة التشغيلية</th>
                <th className="py-3 px-4 text-center">صيانة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">جاري التحميل...</td></tr>
              ) : vehicles.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">لا توجد مركبات مطابقة</td></tr>
              ) : (
                vehicles.map((v) => {
                  const isMoto = v.vehicle_type === 'MOTORCYCLE';
                  const isElec = v.power_source === 'ELECTRIC';
                  const kmLeft = Number(v.km_until_service ?? 9999);
                  const warnKm = isMoto ? 300 : 1000;
                  const serviceDue = kmLeft <= warnKm;
                  return (
                    <tr
                      key={v.id}
                      onClick={() => openVehicleDetails(v)}
                      className="hover:bg-[#FAF8FF] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-base text-violet-600">
                            {isMoto ? 'two_wheeler' : 'directions_car'}
                          </span>
                          <span className="hover:text-violet-700 hover:underline">{v.model_name || v.model}</span>
                        </div>
                        <div className="font-mono text-[11px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded inline-block mt-1">
                          {v.plate_number}
                        </div>
                      </td>
                      <td className="py-3 px-4 space-y-1">
                        <div>
                          <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                            isMoto ? 'bg-violet-50 text-violet-700 border border-violet-200' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {isMoto ? 'دراجة نارية' : v.vehicle_type === 'VAN' ? 'فان شحن' : 'سيارة'}
                          </span>
                        </div>
                        <div>
                          <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                            isElec ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {isElec ? '⚡ كهربائية' : '⛽ بنزين'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                        {isElec ? (
                          <div>
                            <div>بطارية: {v.specs?.battery_capacity_kwh ?? 4.8} kWh (صحة {v.specs?.battery_health_pct ?? 97}%)</div>
                            <div>دورات التبديل: {v.specs?.swap_cycles ?? 0}</div>
                          </div>
                        ) : (
                          <div>{v.specs?.engine_cc ? `محرك ${v.specs.engine_cc}cc` : `موديل ${v.year || 2025}`}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-slate-800">{Number(v.odometer_km || 0).toLocaleString()} كم</div>
                        <div className={`text-[10.5px] font-bold ${serviceDue ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {kmLeft <= 0
                            ? `متأخرة عن الصيانة بـ ${Math.abs(kmLeft)} كم!`
                            : `متبقي ${kmLeft.toLocaleString()} كم على الصيانة`}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          v.status === 'AVAILABLE'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : v.status === 'IN_USE'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {v.status === 'AVAILABLE' ? 'متاحة' : v.status === 'IN_USE' ? 'قيد التشغيل' : 'صيانة'}
                        </span>
                      </td>
                      <td
                        className="py-3 px-4 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openVehicleDetails(v)}
                            className="px-2.5 py-1 rounded-lg bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#6D28D9] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <span className="material-symbols-outlined text-sm">build_circle</span>
                            التفاصيل والصيانة
                          </button>
                          <button
                            type="button"
                            onClick={() => serviceDoneMutation.mutate(v)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 text-[11px] font-bold cursor-pointer"
                          >
                            اعتماد سريع ✓
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
            label="مركبة / دراجة"
          />
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 text-xs shadow-2xl">
            <h3 className="text-base font-black">إضافة أصل جديد للأسطول</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold">نوع المركبة</span>
                <select value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  <option value="MOTORCYCLE">دراجة نارية (MOTORCYCLE)</option>
                  <option value="CAR">سيارة (CAR)</option>
                  <option value="VAN">فان شحن (VAN)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold">مصدر الطاقة</span>
                <select value={form.power_source} onChange={(e) => setForm({ ...form, power_source: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200">
                  <option value="PETROL">بنزين (PETROL)</option>
                  <option value="ELECTRIC">كهرباء (ELECTRIC)</option>
                  <option value="HYBRID">هجين (HYBRID)</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-bold">رقم اللوحة</span>
              <input value={form.plate_number} onChange={(e) => setForm({ ...form, plate_number: e.target.value })} placeholder="7104 م ط ر" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </label>
            <label className="block space-y-1">
              <span className="font-bold">الطراز والموديل</span>
              <input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="هوندا CB150R توصيل 2025" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold">قراءة العداد الحالية (كم)</span>
                <input type="number" value={form.odometer_km} onChange={(e) => setForm({ ...form, odometer_km: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
              </label>
              {form.power_source === 'ELECTRIC' ? (
                <label className="space-y-1">
                  <span className="font-bold">سعة البطارية (kWh)</span>
                  <input type="number" step="0.1" value={form.battery_capacity_kwh} onChange={(e) => setForm({ ...form, battery_capacity_kwh: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                </label>
              ) : (
                <label className="space-y-1">
                  <span className="font-bold">سعة المحرك (CC)</span>
                  <input type="number" value={form.engine_cc} onChange={(e) => setForm({ ...form, engine_cc: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono" />
                </label>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer">إلغاء</button>
              <button type="button" onClick={() => createMutation.mutate()} disabled={!form.plate_number.trim() || !form.model.trim() || createMutation.isPending} className="px-4 py-2 rounded-xl bg-violet-600 text-white font-bold cursor-pointer">
                تسجيل بالأسطول
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Bulk Add Fleet Modal (Cars, Petrol/Electric Motorcycles & Vans) */}
      <Modal
        open={showBulk}
        onClose={() => setShowBulk(false)}
        title="إضافة جماعية للأسطول (سيارات • دراجات نارية • كهربائية • فانات)"
        subtitle="ارفع ملف Excel/CSV أو الصق جدولاً أو أضف صفوفاً متعددة مباشرة — يتم تطبيق سياسات الصيانة الدورية تلقائياً لكل فئة"
        maxWidth="max-w-5xl"
      >
        <div className="space-y-4 text-xs">
          {bulkError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold">{bulkError}</div>
          )}

          {/* Mode Tabs + Template Download */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'builder', label: `جدول الإدخال المباشر (${bulkRows.length})`, icon: 'table_rows' },
                { key: 'file', label: 'رفع ملف Excel / CSV', icon: 'upload_file' },
                { key: 'paste', label: 'لصق مباشر من Excel', icon: 'content_paste' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setBulkTab(t.key as any)}
                  className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    bulkTab === t.key
                      ? 'bg-[#7C3AED] text-white'
                      : 'bg-[#F8F7FC] text-[#4B5563] hover:bg-[#EDE9FE]'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={downloadExcelTemplate}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">download</span>
              <span>تحميل قالب Excel جاهز</span>
            </button>
          </div>

          {bulkTab === 'file' && (
            <div className="p-8 rounded-2xl border-2 border-dashed border-[#D8B4FE] bg-[#FAF8FF] text-center space-y-3">
              <span className="material-symbols-outlined text-4xl text-[#7C3AED]">cloud_upload</span>
              <div className="font-extrabold text-sm text-[#111827]">
                اختر ملف Excel (.xlsx / .xls) أو CSV يحتوي على السيارات والدراجات
              </div>
              <p className="text-[#6B7280]">
                يدعم الأعمدة بالعربية والإنجليزية: رقم اللوحة، الموديل، النوع (سيارة/دراجة نارية/فان)، الطاقة (بنزين/كهرباء)، العداد، سعة المحرك/البطارية.
              </p>
              <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer">
                <span className="material-symbols-outlined text-base">folder_open</span>
                <span>اختيار ملف من الجهاز</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    handleBulkFileUpload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          )}

          {bulkTab === 'paste' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#F8F7FC] border border-[#E5E2F0] text-[#4B5563]">
                الصق الصفوف مفصولة بفاصلة أو Tab بالترتيب:
                <span className="font-mono font-bold text-[#6D28D9] mr-1">
                  رقم اللوحة, الموديل, النوع (CAR/MOTORCYCLE/VAN), الطاقة (PETROL/ELECTRIC), العداد, السنة, CC/kWh
                </span>
              </div>
              <textarea
                rows={6}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={`8101 م ط ر, هوندا CB150R 2025, دراجة نارية, بنزين, 0, 2025, 150\n8202 ك هـ ر, E-Moto Pro 2025, دراجة نارية, كهرباء, 50, 2025, 4.8\n8303 س ي ر, تويوتا يارس 2025, سيارة, بنزين, 1000, 2025, 1500`}
                className="w-full p-3.5 rounded-xl border border-[#E5E2F0] font-mono text-xs focus:outline-none focus:border-[#7C3AED]"
              />
              <button
                type="button"
                onClick={handleParsePasted}
                className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer"
              >
                تحليل ومعاينة الصفوف الملصقة ←
              </button>
            </div>
          )}

          {bulkTab === 'builder' && (
            <div className="space-y-3">
              {/* Quick Add Row Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => addQuickBulkRow('MOTORCYCLE', 'PETROL')}
                    className="px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 font-bold cursor-pointer"
                  >
                    + دراجة بنزين
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickBulkRow('MOTORCYCLE', 'ELECTRIC')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold cursor-pointer"
                  >
                    + دراجة كهربائية ⚡
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickBulkRow('CAR', 'PETROL')}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold cursor-pointer"
                  >
                    + سيارة
                  </button>
                  <button
                    type="button"
                    onClick={() => addQuickBulkRow('VAN', 'PETROL')}
                    className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold cursor-pointer"
                  >
                    + فان شحن
                  </button>
                </div>
                <span className="text-[11px] font-bold text-[#6B7280]">
                  جاهز للاستيراد: <strong className="text-emerald-600">{validBulkRows.length}</strong> من {bulkRows.length}
                </span>
              </div>

              <div className="overflow-x-auto border border-[#ECEAF3] rounded-xl max-h-80 overflow-y-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                    <tr>
                      <th className="py-2 px-2">#</th>
                      <th className="py-2 px-2">النوع</th>
                      <th className="py-2 px-2">الطاقة</th>
                      <th className="py-2 px-2">رقم اللوحة *</th>
                      <th className="py-2 px-2">الطراز والموديل *</th>
                      <th className="py-2 px-2">العداد (كم)</th>
                      <th className="py-2 px-2">CC / kWh</th>
                      <th className="py-2 px-2">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bulkRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60">
                        <td className="py-2 px-2 font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-2 px-2">
                          <select
                            value={row.vehicle_type}
                            onChange={(e) => {
                              const next = [...bulkRows];
                              next[idx] = { ...row, vehicle_type: e.target.value as any };
                              setBulkRows(next);
                            }}
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-bold"
                          >
                            <option value="MOTORCYCLE">🏍️ دراجة</option>
                            <option value="CAR">🚗 سيارة</option>
                            <option value="VAN">🚐 فان</option>
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <select
                            value={row.power_source}
                            onChange={(e) => {
                              const next = [...bulkRows];
                              const p = e.target.value as any;
                              next[idx] = {
                                ...row,
                                power_source: p,
                                ...(p === 'ELECTRIC' ? { battery_capacity_kwh: row.battery_capacity_kwh || 4.8 } : { engine_cc: row.engine_cc || 150 }),
                              };
                              setBulkRows(next);
                            }}
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-bold"
                          >
                            <option value="PETROL">بنزين</option>
                            <option value="ELECTRIC">كهرباء ⚡</option>
                            <option value="HYBRID">هجين</option>
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            value={row.plate_number}
                            onChange={(e) => {
                              const next = [...bulkRows];
                              next[idx] = { ...row, plate_number: e.target.value };
                              setBulkRows(next);
                            }}
                            placeholder="8101 م ط ر"
                            className="w-28 px-2 py-1 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            value={row.model}
                            onChange={(e) => {
                              const next = [...bulkRows];
                              next[idx] = { ...row, model: e.target.value };
                              setBulkRows(next);
                            }}
                            placeholder={row.vehicle_type === 'MOTORCYCLE' ? 'هوندا CB150R 2025' : 'تويوتا يارس 2025'}
                            className="w-44 px-2 py-1 rounded-lg border border-slate-200"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            value={row.odometer_km}
                            onChange={(e) => {
                              const next = [...bulkRows];
                              next[idx] = { ...row, odometer_km: Number(e.target.value) || 0 };
                              setBulkRows(next);
                            }}
                            className="w-20 px-2 py-1 rounded-lg border border-slate-200 font-mono"
                          />
                        </td>
                        <td className="py-2 px-2">
                          {row.power_source === 'ELECTRIC' ? (
                            <input
                              type="number"
                              step="0.1"
                              value={row.battery_capacity_kwh ?? 4.8}
                              onChange={(e) => {
                                const next = [...bulkRows];
                                next[idx] = { ...row, battery_capacity_kwh: Number(e.target.value) || 4.8 };
                                setBulkRows(next);
                              }}
                              className="w-16 px-2 py-1 rounded-lg border border-emerald-200 font-mono"
                              title="سعة البطارية kWh"
                            />
                          ) : (
                            <input
                              type="number"
                              value={row.engine_cc ?? 150}
                              onChange={(e) => {
                                const next = [...bulkRows];
                                next[idx] = { ...row, engine_cc: Number(e.target.value) || 150 };
                                setBulkRows(next);
                              }}
                              className="w-16 px-2 py-1 rounded-lg border border-slate-200 font-mono"
                              title="سعة المحرك CC"
                            />
                          )}
                        </td>
                        <td className="py-2 px-2">
                          <button
                            type="button"
                            onClick={() => setBulkRows((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-rose-600 hover:text-rose-800 font-bold cursor-pointer px-1"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F1F0F5]">
            <span className="text-[11px] text-[#6B7280]">
              يتم التحقق تلقائياً من منع تكرار أرقام اللوحات وتوثيق الدفعة بـ SHA-256.
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowBulk(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={validBulkRows.length === 0 || bulkCreateMutation.isPending}
                onClick={() => bulkCreateMutation.mutate(validBulkRows)}
                className="px-5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {bulkCreateMutation.isPending
                  ? 'جاري الاستيراد...'
                  : `اعتماد واستيراد ${validBulkRows.length} مركبة / دراجة`}
              </button>
            </div>
          </div>
        </div>
      </Modal>
      {/* Vehicle Details + Past & Next Maintenance Schedule + PDF Invoices Modal */}
      <Modal
        open={Boolean(selectedVehicleId)}
        onClose={() => setSelectedVehicleId(null)}
        title={
          dossier?.vehicle
            ? `${dossier.vehicle.model || dossier.vehicle.model_name} — ${dossier.vehicle.plate_number}`
            : 'تفاصيل المركبة وسجل الصيانات'
        }
        subtitle={
          dossier?.vehicle
            ? `${dossier.vehicle.id} • ${dossier.vehicle.vehicle_type === 'MOTORCYCLE' ? 'دراجة نارية' : dossier.vehicle.vehicle_type === 'VAN' ? 'فان شحن' : 'سيارة'} (${dossier.vehicle.power_source === 'ELECTRIC' ? 'كهربائية ⚡' : 'بنزين'})`
            : 'جاري التحميل...'
        }
        maxWidth="max-w-4xl"
      >
        {loadingDossier ? (
          <div className="py-12 text-center text-xs text-[#6B7280]">جاري تحميل تفاصيل المركبة وسجل الصيانات...</div>
        ) : dossier?.vehicle ? (
          <div className="space-y-5 text-xs">
            {maintError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold">{maintError}</div>
            )}

            {/* 1. Vehicle Specifications & Assigned Driver */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-[#F8F7FC] border border-[#ECEAF5]">
                <div className="text-[#6B7280]">العداد الحالي</div>
                <div className="font-mono font-extrabold text-sm text-[#111827] mt-0.5">
                  {Number(dossier.vehicle.odometer_km || 0).toLocaleString()} كم
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F7FC] border border-[#ECEAF5]">
                <div className="text-[#6B7280]">المواصفات الفنية</div>
                <div className="font-mono font-bold text-[#111827] mt-0.5">
                  {dossier.vehicle.power_source === 'ELECTRIC'
                    ? `${dossier.vehicle.specs?.battery_capacity_kwh ?? 4.8} kWh • صحة ${dossier.vehicle.specs?.battery_health_pct ?? 97}%`
                    : `${dossier.vehicle.specs?.engine_cc ? `${dossier.vehicle.specs.engine_cc}cc` : `سنة ${dossier.vehicle.year || 2025}`}`}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F7FC] border border-[#ECEAF5]">
                <div className="text-[#6B7280]">السائق الحالي</div>
                <div className="font-bold text-[#111827] mt-0.5">
                  {dossier.vehicle.assigned_driver?.full_name || 'غير معينة (متاحة)'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#F8F7FC] border border-[#ECEAF5]">
                <div className="text-[#6B7280]">إجمالي إنفاق الصيانة</div>
                <div className="font-mono font-extrabold text-[#6D28D9] mt-0.5">
                  {Number(dossier.summary?.total_spend_sar || 0).toLocaleString()} ر.س ({dossier.summary?.pdf_attached_count || 0} PDF)
                </div>
              </div>
            </div>

            {/* 2. Past & Upcoming Maintenance Dates Highlight Box */}
            {dossier.upcoming_maintenance && (
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  dossier.upcoming_maintenance.urgency === 'AUTO_BLOCKED' ||
                  dossier.upcoming_maintenance.urgency === 'OVERDUE'
                    ? 'bg-rose-50/70 border-rose-200'
                    : dossier.upcoming_maintenance.urgency === 'DUE_SOON'
                      ? 'bg-amber-50/70 border-amber-200'
                      : 'bg-emerald-50/60 border-emerald-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-sm text-[#111827] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-lg text-[#7C3AED]">event_repeat</span>
                    <span>تواريخ ومواعيد الصيانة (السابقة والتالية)</span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      dossier.upcoming_maintenance.urgency === 'AUTO_BLOCKED'
                        ? 'bg-rose-600 text-white'
                        : dossier.upcoming_maintenance.urgency === 'OVERDUE'
                          ? 'bg-rose-100 text-rose-800'
                          : dossier.upcoming_maintenance.urgency === 'DUE_SOON'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {dossier.upcoming_maintenance.urgency === 'AUTO_BLOCKED'
                      ? 'محجوبة تلقائياً (+500 كم تأخير)'
                      : dossier.upcoming_maintenance.urgency === 'OVERDUE'
                        ? `متأخرة بـ ${Math.abs(dossier.upcoming_maintenance.km_remaining)} كم`
                        : dossier.upcoming_maintenance.urgency === 'DUE_SOON'
                          ? `اقترب الموعد (${dossier.upcoming_maintenance.km_remaining} كم)`
                          : `سليمة — متبقي ${dossier.upcoming_maintenance.km_remaining} كم`}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                    <div className="text-[#6B7280] text-[11px]">تاريخ آخر صيانة سابقة</div>
                    <div className="font-mono font-extrabold text-sm text-[#111827] mt-0.5">
                      {dossier.upcoming_maintenance.last_service_date || 'لا يوجد سجل سابق'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                    <div className="text-[#6B7280] text-[11px]">تاريخ الصيانة التالية (المتوقع / المجدول)</div>
                    <div className="font-mono font-extrabold text-sm text-[#6D28D9] mt-0.5">
                      {dossier.upcoming_maintenance.next_service_date || '—'}
                      {typeof dossier.upcoming_maintenance.estimated_days_remaining === 'number' &&
                        dossier.upcoming_maintenance.estimated_days_remaining >= 0 && (
                          <span className="text-[10.5px] text-[#6B7280] mr-1.5">
                            (خلال ~{dossier.upcoming_maintenance.estimated_days_remaining} يوم)
                          </span>
                        )}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200/70">
                    <div className="text-[#6B7280] text-[11px]">عداد الصيانة القادمة</div>
                    <div className="font-mono font-extrabold text-sm text-[#111827] mt-0.5">
                      {Number(dossier.upcoming_maintenance.next_service_odometer_km || 0).toLocaleString()} كم
                      <span className="text-[10.5px] text-[#6B7280] mr-1">
                        (كل {Number(dossier.upcoming_maintenance.maintenance_interval_km || 0).toLocaleString()} كم)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. Toggleable "Record New Maintenance + Upload PDF" Form */}
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-extrabold text-sm text-[#111827]">
                سجل الصيانات السابقة والمجدولة ({dossier.maintenance_history?.length || 0})
              </h4>
              <button
                type="button"
                onClick={() => {
                  setMaintError(null);
                  setShowAddMaint((s) => !s);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">{showAddMaint ? 'close' : 'add_circle'}</span>
                <span>{showAddMaint ? 'إخفاء النموذج' : 'تسجيل صيانة جديدة + رفع PDF'}</span>
              </button>
            </div>

            {showAddMaint && (
              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-[#D8B4FE] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold mb-1">حالة الصيانة</label>
                    <select
                      value={maintForm.status}
                      onChange={(e) => setMaintForm({ ...maintForm, status: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-bold"
                    >
                      <option value="COMPLETED">صيانة مكتملة (تحديث العداد والموعد)</option>
                      <option value="SCHEDULED">صيانة مجدولة قادمة</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">تاريخ الصيانة *</label>
                    <input
                      type="date"
                      value={maintForm.service_date}
                      onChange={(e) => setMaintForm({ ...maintForm, service_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">تاريخ الصيانة التالية (اختياري)</label>
                    <input
                      type="date"
                      value={maintForm.next_service_date}
                      onChange={(e) => setMaintForm({ ...maintForm, next_service_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-bold mb-1">نوع الصيانة</label>
                    <select
                      value={maintForm.category}
                      onChange={(e) => setMaintForm({ ...maintForm, category: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white"
                    >
                      <option value="PERIODIC_SERVICE">صيانة دورية</option>
                      <option value="OIL_AND_FILTERS">تغيير زيت وفلاتر</option>
                      <option value="TIRES_AND_BRAKES">إطارات وفرامل</option>
                      <option value="BATTERY_SERVICE">صيانة بطارية كهربائية</option>
                      <option value="ACCIDENT_REPAIR">إصلاح حادث</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">قراءة العداد (كم)</label>
                    <input
                      type="number"
                      value={maintForm.odometer_at_service}
                      onChange={(e) => setMaintForm({ ...maintForm, odometer_at_service: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">تكلفة القطع (ر.س)</label>
                    <input
                      type="number"
                      value={maintForm.parts_cost_sar}
                      onChange={(e) => setMaintForm({ ...maintForm, parts_cost_sar: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">أجور الأيدي (ر.س)</label>
                    <input
                      type="number"
                      value={maintForm.labor_cost_sar}
                      onChange={(e) => setMaintForm({ ...maintForm, labor_cost_sar: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">اسم الورشة / المركز</label>
                    <input
                      value={maintForm.workshop_name}
                      onChange={(e) => setMaintForm({ ...maintForm, workshop_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">ملاحظات الصيانة</label>
                    <input
                      value={maintForm.notes}
                      onChange={(e) => setMaintForm({ ...maintForm, notes: e.target.value })}
                      placeholder="مثال: تغيير زيت + فلتر هواء + فحص الفرامل"
                      className="w-full px-3 py-2 rounded-xl border border-[#DDD6FE] bg-white"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1.5">
                  <label className="block font-bold text-rose-900">ملف فاتورة / تقرير الصيانة (PDF)</label>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const b64 = await readPdfAsBase64(file);
                      setMaintForm((prev) => ({
                        ...prev,
                        invoice_pdf_base64: b64,
                        invoice_pdf_filename: file.name,
                      }));
                    }}
                    className="w-full text-[11px] file:ml-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-rose-600 file:text-white file:font-bold file:cursor-pointer"
                  />
                  {maintForm.invoice_pdf_filename && (
                    <div className="text-emerald-700 font-bold">✓ تم اختيار الملف: {maintForm.invoice_pdf_filename}</div>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddMaint(false)}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    disabled={recordMaintMutation.isPending}
                    onClick={() => recordMaintMutation.mutate()}
                    className="px-5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer disabled:opacity-60"
                  >
                    {recordMaintMutation.isPending ? 'جاري الحفظ والرفع...' : 'حفظ الصيانة ورفع PDF'}
                  </button>
                </div>
              </div>
            )}

            {/* 4. Maintenance History Table with Per-Record PDF View & Upload */}
            <div className="overflow-x-auto border border-[#ECEAF3] rounded-xl">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3">التاريخ / الرقم</th>
                    <th className="py-2.5 px-3">النوع والورشة</th>
                    <th className="py-2.5 px-3">العداد</th>
                    <th className="py-2.5 px-3">التكلفة</th>
                    <th className="py-2.5 px-3">الحالة</th>
                    <th className="py-2.5 px-3 text-center">ملف PDF الصيانة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(dossier.maintenance_history || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#6B7280]">
                        لا توجد صيانات مسجلة لهذه المركبة بعد — اضغط «تسجيل صيانة جديدة + رفع PDF» بالأعلى.
                      </td>
                    </tr>
                  ) : (
                    (dossier.maintenance_history || []).map((wo: any) => (
                      <tr key={wo.id} className="hover:bg-[#FAF8FF]">
                        <td className="py-2.5 px-3">
                          <div className="font-mono font-bold text-[#111827]">{wo.service_date}</div>
                          <div className="font-mono text-[10.5px] text-[#7C3AED]">{wo.id}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-[#111827]">{wo.workshop_name || '—'}</div>
                          <div className="text-[10.5px] text-[#6B7280]">
                            {wo.category} {wo.notes ? `• ${wo.notes}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold">
                          {Number(wo.odometer_at_service || 0).toLocaleString()} كم
                        </td>
                        <td className="py-2.5 px-3 font-mono font-extrabold text-[#6D28D9]">
                          {Number(wo.total_cost_sar || 0).toLocaleString()} ر.س
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                              wo.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : wo.status === 'SCHEDULED'
                                  ? 'bg-violet-50 text-violet-700'
                                  : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {wo.status === 'COMPLETED'
                              ? 'مكتملة'
                              : wo.status === 'SCHEDULED'
                                ? 'مجدولة قادمة'
                                : 'في الورشة'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            {wo.invoice_pdf_url ? (
                              <a
                                href={wo.invoice_pdf_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold inline-flex items-center gap-1 text-[11px]"
                              >
                                <span className="material-symbols-outlined text-sm">picture_as_pdf</span>
                                عرض PDF
                              </a>
                            ) : (
                              <span className="text-[10.5px] text-slate-400">بدون PDF</span>
                            )}
                            <label className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold inline-flex items-center gap-1 text-[11px] cursor-pointer">
                              <span className="material-symbols-outlined text-sm">upload_file</span>
                              {wo.invoice_pdf_url ? 'تحديث' : 'رفع PDF'}
                              <input
                                type="file"
                                accept="application/pdf,.pdf"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const b64 = await readPdfAsBase64(file);
                                  uploadWoPdfMutation.mutate({
                                    woId: wo.id,
                                    invoice_pdf_base64: b64,
                                    invoice_pdf_filename: file.name,
                                  });
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Modal>
    </AppShell>
  );
}
