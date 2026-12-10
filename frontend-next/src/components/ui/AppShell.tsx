'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest, logoutSession, silentRefreshSession } from '../../lib/apiClient';

interface NavSection {
  title: string;
  items: Array<{
    href: string;
    label: string;
    icon: string;
    livePill?: string;
    alertCount?: number;
  }>;
}

export function AppShell({
  pageTitle,
  pageSubtitle,
  headerActions,
  children,
}: {
  pageTitle: string;
  pageSubtitle?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  // Proactive HttpOnly cookie keep-alive: silently refresh every 20 minutes & when returning to an idle tab
  useEffect(() => {
    let lastRefreshAt = Date.now();
    const keepAlive = () => {
      if (Date.now() - lastRefreshAt < 5 * 60 * 1000) return;
      lastRefreshAt = Date.now();
      silentRefreshSession().catch(() => {});
    };
    const timer = window.setInterval(() => {
      lastRefreshAt = Date.now();
      silentRefreshSession().catch(() => {});
    }, 20 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') keepAlive();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const { data: meData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiRequest('/api/auth/me'),
  });

  const { data: alertsData } = useQuery({
    queryKey: ['compliance-alerts'],
    queryFn: () => apiRequest('/api/compliance/alerts'),
  });

  const trimmedSearch = globalSearch.trim();
  const { data: searchData } = useQuery({
    queryKey: ['global-search', trimmedSearch],
    queryFn: () => apiRequest(`/api/search?q=${encodeURIComponent(trimmedSearch)}`),
    enabled: trimmedSearch.length >= 2,
  });

  const switchModeMutation = useMutation({
    mutationFn: (operating_mode: 'DIRECT_FLEET' | 'BROKERS_ONLY' | 'HYBRID') =>
      apiRequest('/api/auth/tenant-mode', {
        method: 'PUT',
        body: JSON.stringify({ operating_mode }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth-me'] });
      queryClient.invalidateQueries({ queryKey: ['live-ops-stats'] });
    },
  });

  const tenant = meData?.tenant;
  const user = meData?.user;
  const mode: string = tenant?.operating_mode || 'DIRECT_FLEET';
  const urgentAlerts = (alertsData?.alerts || []).filter(
    (a: any) => a.severity === 'CRITICAL' || a.severity === 'WARNING',
  ).length;

  const modeLabel =
    mode === 'DIRECT_FLEET'
      ? 'بدون سمسار (أسطول خاص فقط)'
      : mode === 'BROKERS_ONLY'
        ? 'سماسرة ومقاولو أسطول (3PL)'
        : 'نظام هجين (خاص + سماسرة)';

  const sections: NavSection[] = [
    {
      title: 'العمليات الميدانية',
      items: [
        { href: '/live-ops', label: 'المؤشرات المباشرة', icon: 'monitoring' },
        { href: '/driver-telemetry', label: 'التتبع والتيليمتري اللحظي', icon: 'satellite_alt', livePill: 'بث حي' },
        { href: '/fleet-alerts', label: 'مركز الطوارئ والتنبيهات', icon: 'crisis_alert', alertCount: urgentAlerts },
        { href: '/sheet-processing', label: 'طوابير الشيتات', icon: 'receipt_long' },
      ],
    },
    {
      title: mode === 'DIRECT_FLEET' ? 'قطاعات الأسطول الخاص' : 'الشركاء وسماسرة 3PL',
      items: [
        {
          href: '/partners-directory',
          label: mode === 'DIRECT_FLEET' ? 'قطاعات ومناطق الأسطول' : 'دليل السماسرة والشركاء',
          icon: 'handshake',
        },
        { href: '/contracts-pricing', label: 'لوائح التسعير والعقود', icon: 'request_quote' },
        { href: '/sheet-mapping', label: 'مطابقة الشيتات', icon: 'sync_alt' },
      ],
    },
    {
      title: 'الكوادر والامتثال',
      items: [
        { href: '/drivers-affairs', label: 'شؤون السائقين', icon: 'badge' },
        { href: '/driver-profiles', label: 'ملفات السائقين ونماذج التشغيل', icon: 'assignment_ind' },
        { href: '/user-details', label: 'المستخدمون والصلاحيات', icon: 'admin_panel_settings' },
      ],
    },
    {
      title: 'إدارة الأسطول والأصول',
      items: [
        { href: '/fleet-vehicles', label: 'سجل المركبات والدراجات', icon: 'two_wheeler' },
        { href: '/fleet-maintenance', label: 'الصيانة والأعطال والحوادث', icon: 'build_circle' },
        { href: '/fleet-equipment', label: 'الصناديق والمعدات المستقلة', icon: 'inventory_2' },
        { href: '/fleet-policies', label: 'سياسات الأسطول (v2.0)', icon: 'tune' },
        { href: '/custody-inspections', label: 'فحص العهدة الميداني', icon: 'fact_check' },
      ],
    },
    {
      title: 'الشؤون المالية والرقابة',
      items: [
        { href: '/traffic-violations', label: 'المخالفات المرورية', icon: 'warning' },
        { href: '/payroll-wps', label: 'مسيرات الرواتب (WPS)', icon: 'payments' },
        { href: '/ledger-audit', label: 'سجل القيود والتدقيق', icon: 'account_balance' },
      ],
    },
  ];

  const companyShort = tenant?.brand_short || tenant?.company_name || 'أساطيل';
  const initials = (user?.full_name || 'م.ن')
    .split(/\s+/)
    .slice(0, 2)
    .map((s: string) => s[0])
    .join('.');

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8F7FC] text-[#111827] flex">
      {/* Mobile Backdrop */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-40 bg-[#111827]/40 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Sidebar (Fixed Right on Desktop, Slide-Over Drawer on Mobile) */}
      <aside
        className={`fixed top-0 right-0 bottom-0 z-50 w-72 bg-white border-l border-[#F1F0F5] shadow-[-4px_0_24px_-4px_rgba(139,92,246,0.05)] flex flex-col justify-between overflow-y-auto transition-transform duration-200 ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="p-5 border-b border-[#F1F0F5] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#7C3AED] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-2xl">local_shipping</span>
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#111827] truncate">{companyShort}</div>
                  <div className="text-[11px] font-bold text-[#7C3AED] truncate">{modeLabel}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="md:hidden w-8 h-8 rounded-lg bg-[#F8F7FC] text-[#6B7280] flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {/* 3-Mode Quick Switcher */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5]">
              {(
                [
                  ['DIRECT_FLEET', 'أسطول خاص'],
                  ['BROKERS_ONLY', 'سماسرة فقط'],
                  ['HYBRID', 'الاثنين معاً'],
                ] as const
              ).map(([mKey, label]) => (
                <button
                  key={mKey}
                  type="button"
                  disabled={switchModeMutation.isPending}
                  onClick={() => switchModeMutation.mutate(mKey)}
                  className={`py-1 px-1.5 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer ${
                    mode === mKey
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Navigation Sections */}
          <nav className="px-4 py-4 space-y-5">
            {sections.map((sec) => (
              <div key={sec.title} className="space-y-1">
                <div className="px-2.5 pb-1 text-[11px] font-bold text-[#9CA3AF]">{sec.title}</div>
                {sec.items.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold transition-all ${
                        active
                          ? 'bg-[#F3E8FF] text-[#7C3AED] font-bold shadow-[0_2px_10px_-2px_rgba(124,58,237,0.14)]'
                          : 'text-[#6B7280] hover:bg-[#F8F7FC] hover:text-[#111827]'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-[19px] shrink-0 ${
                          active ? 'text-[#7C3AED]' : 'text-[#9CA3AF]'
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                      {item.livePill && (
                        <span className="mr-auto px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold whitespace-nowrap shrink-0">
                          {item.livePill}
                        </span>
                      )}
                      {typeof item.alertCount === 'number' && item.alertCount > 0 && (
                        <span className="mr-auto px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold whitespace-nowrap shrink-0">
                          {item.alertCount} عاجل
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Promo & Cloud Status Card */}
        <div className="p-4 border-t border-[#EDE9FE] bg-gradient-to-br from-[#FAF8FF] to-[#F3E8FF] space-y-3">
          <div
            className="p-3.5 rounded-2xl text-white relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #1E1B4B 0%, #4C1D95 55%, #7E22CE 100%)',
              boxShadow: '0 10px 24px -6px rgba(124, 58, 237, 0.35)',
            }}
          >
            <div className="relative z-10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white/15 text-purple-100">
                  Asateel Cloud Pro
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>RLS نشط</span>
                </span>
              </div>
              <div className="text-xs font-extrabold text-white">أضف أسطولك بالكامل بثوانٍ</div>
              <div className="text-[10.5px] text-purple-200 leading-relaxed">
                استيراد Excel الجماعي مع تنبيهات انتهاء الإقامة والرخصة تلقائياً.
              </div>
              <Link
                href="/drivers-affairs"
                className="mt-1 w-full py-1.5 px-3 rounded-xl text-[11px] font-extrabold text-white inline-flex items-center justify-center gap-1.5"
                style={{ background: 'linear-gradient(135deg,#8B5CF6 0%,#D946EF 100%)' }}
              >
                <span className="material-symbols-outlined text-sm text-white">upload_file</span>
                <span>رفع سائقين (Excel)</span>
              </Link>
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold text-[#6B7280]">
            <span>قاعدة PostgreSQL RLS</span>
            <span className="text-emerald-600">محمي 100%</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 md:pr-72 flex flex-col min-h-screen">
        {/* Top Translucent Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-[#F1F0F5] shadow-[0_4px_20px_-6px_rgba(139,92,246,0.06)] px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="فتح القائمة الجانبية"
              className="md:hidden w-9 h-9 rounded-xl bg-[#F3E8FF] text-[#7C3AED] border border-[#DDD6FE] inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">menu</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm md:text-base font-extrabold text-[#111827] truncate">
                  {pageTitle}
                </h1>
                <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>{companyShort}</span>
                </span>
              </div>
              {pageSubtitle && (
                <p className="hidden sm:block text-[11.5px] text-[#6B7280] truncate">
                  {pageSubtitle}
                </p>
              )}
            </div>
          </div>

          {/* Global Search (Live PostgreSQL RLS Query) */}
          <div className="hidden lg:block flex-1 max-w-md relative">
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] text-lg pointer-events-none">
              search
            </span>
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="بحث شامل في الأسطول، السائقين، المركبات..."
              className="w-full bg-[#F8F7FC] border border-[#E5E2F0] rounded-xl pr-10 pl-4 py-2 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#8B5CF6] focus:bg-white transition-all"
            />
            {trimmedSearch.length >= 2 && searchData && (
              <div className="absolute left-0 right-0 top-11 z-50 bg-white rounded-2xl border border-[#EDE9FE] shadow-xl p-2 space-y-1 max-h-80 overflow-y-auto">
                {(searchData.drivers || []).map((d: any) => (
                  <Link
                    key={d.id}
                    href="/drivers-affairs"
                    onClick={() => setGlobalSearch('')}
                    className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F3E8FF]/60 text-xs"
                  >
                    <span className="font-bold text-[#111827]">{d.full_name}</span>
                    <span className="font-mono text-[10.5px] text-[#7C3AED]">{d.id}</span>
                  </Link>
                ))}
                {(searchData.vehicles || []).map((v: any) => (
                  <Link
                    key={v.id}
                    href="/fleet-vehicles"
                    onClick={() => setGlobalSearch('')}
                    className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-emerald-50 text-xs"
                  >
                    <span className="font-bold text-[#111827]">{v.model} ({v.plate_number})</span>
                    <span className="text-[10.5px] text-emerald-700">مركبة</span>
                  </Link>
                ))}
                {(searchData.partners || []).map((p: any) => (
                  <Link
                    key={p.id}
                    href="/partners-directory"
                    onClick={() => setGlobalSearch('')}
                    className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-sky-50 text-xs"
                  >
                    <span className="font-bold text-[#111827]">{p.name}</span>
                    <span className="text-[10.5px] text-sky-700">قطاع/شريك</span>
                  </Link>
                ))}
                {(searchData.drivers?.length || 0) +
                  (searchData.vehicles?.length || 0) +
                  (searchData.partners?.length || 0) ===
                  0 && (
                  <div className="px-3 py-3 text-center text-xs text-[#6B7280]">
                    لا توجد نتائج مطابقة في قاعدة بيانات شركتك.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Cluster */}
          <div className="flex items-center gap-2.5 shrink-0">
            {headerActions}
            <Link
              href="/fleet-alerts"
              title="مركز التنبيهات والوثائق"
              className="relative w-9 h-9 rounded-xl bg-[#F8F7FC] hover:bg-[#F3E8FF] text-[#6B7280] hover:text-[#7C3AED] border border-[#F1F0F5] flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined text-xl">notifications</span>
              {urgentAlerts > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                  {urgentAlerts}
                </span>
              )}
            </Link>

            <div className="hidden sm:flex items-center gap-2 pr-2 border-r border-[#F1F0F5]">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#D946EF] text-white text-xs font-extrabold flex items-center justify-center">
                {initials}
              </div>
              <div className="hidden xl:block text-right">
                <div className="text-xs font-bold text-[#111827] leading-tight">
                  {user?.full_name || 'مدير النظام'}
                </div>
                <div className="text-[10.5px] text-[#6B7280]">{companyShort}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => logoutSession()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </header>

        {/* Main Canvas */}
        <main className="flex-1 p-4 md:p-6 space-y-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
