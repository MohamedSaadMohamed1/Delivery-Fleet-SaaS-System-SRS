'use client';

import React, { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../ui/AppShell';
import { KpiCard } from '../ui/KpiCard';
import { Modal } from '../ui/Modal';
import { PaginationBar } from '../ui/PaginationBar';
import { apiRequest } from '../../lib/apiClient';

export default function UserDetailsNative() {
  const queryClient = useQueryClient();
  const [openAdd, setOpenAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('FLEET_SUPERVISOR');
  const [department, setDepartment] = useState('إدارة العمليات الميدانية');

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['tenant-users', page, limit, search],
    queryFn: () => {
      const sp = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search.trim()) sp.set('search', search.trim());
      return apiRequest(`/api/users?${sp.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/api/users', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName,
          email,
          password: password || undefined,
          role,
          department,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenant-users'] });
      setOpenAdd(false);
      setFullName('');
      setEmail('');
      setPassword('');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/api/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tenant-users'] }),
  });

  const users: any[] = data?.users || [];

  return (
    <AppShell
      pageTitle="المستخدمون والصلاحيات (RBAC)"
      pageSubtitle="إدارة حسابات المشرفين، مراقبي الرواتب، والمدققين مع التوثيق الفوري في سجل التدقيق"
      headerActions={
        <button
          type="button"
          onClick={() => setOpenAdd(true)}
          className="px-4 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <span className="material-symbols-outlined text-base">person_add</span>
          إضافة مستخدم جديد
        </button>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard title="إجمالي المستخدمين" value={users.length} icon="admin_panel_settings" />
          <KpiCard
            title="المدراء التنفيذيون"
            value={users.filter((u) => u.role === 'SUPER_ADMIN').length}
            icon="shield_person"
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
          <KpiCard
            title="الحسابات النشطة"
            value={users.filter((u) => u.is_active !== false).length}
            icon="verified_user"
            iconBg="bg-blue-50"
            iconColor="text-blue-600"
          />
        </div>

        <div className="bg-white rounded-2xl border border-[#F1F0F5] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-[#111827]">حسابات المستخدمين ({data?.meta?.total ?? users.length})</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="بحث بالاسم أو البريد أو الدور..."
              className="px-3.5 py-2 rounded-xl border border-[#E5E2F0] text-xs w-64 focus:outline-none focus:border-[#7C3AED]"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#F1F0F5] text-[#6B7280]">
                  <th className="py-3 px-3 font-bold">الاسم</th>
                  <th className="py-3 px-3 font-bold">البريد الإلكتروني</th>
                  <th className="py-3 px-3 font-bold">الدور (RBAC)</th>
                  <th className="py-3 px-3 font-bold">الإدارة / الفرع</th>
                  <th className="py-3 px-3 font-bold">الحالة</th>
                  <th className="py-3 px-3 font-bold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F3FA]">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#6B7280]">جاري التحميل...</td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FAF8FF]">
                      <td className="py-3 px-3 font-bold text-[#111827]">{u.full_name}</td>
                      <td className="py-3 px-3 font-mono text-[#4B5563]">{u.email}</td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#EDE9FE] text-[#6D28D9] font-mono font-bold text-[11px]">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#6B7280]">{u.department || 'المركز الرئيسي'}</td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                          {u.status_label || 'نشط'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {u.role !== 'SUPER_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(u.id)}
                            className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-bold cursor-pointer"
                          >
                            حذف
                          </button>
                        )}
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
            label="مستخدم"
          />
        </div>
      </div>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="إنشاء مستخدم جديد بالمنظومة">
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">الاسم الكامل</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">البريد الإلكتروني</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">كلمة المرور</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="مثال: Fleet@2026!"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">الدور الوظيفي</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
              >
                <option value="FLEET_SUPERVISOR">مشرف أسطول (FLEET_SUPERVISOR)</option>
                <option value="PAYROLL_CONTROLLER">مراقب رواتب (PAYROLL_CONTROLLER)</option>
                <option value="AUDITOR">مدقق مالي (AUDITOR)</option>
                <option value="SUPER_ADMIN">مدير عام (SUPER_ADMIN)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">القسم</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E2F0]"
              />
            </div>
          </div>
          <button
            type="button"
            disabled={!fullName.trim() || !email.trim() || createMutation.isPending}
            onClick={() => createMutation.mutate()}
            className="w-full py-2.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold cursor-pointer disabled:opacity-50"
          >
            {createMutation.isPending ? 'جاري الإنشاء...' : 'حفظ وإنشاء الحساب'}
          </button>
        </div>
      </Modal>
    </AppShell>
  );
}
