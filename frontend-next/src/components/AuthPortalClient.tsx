'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export type OperatingMode = 'DIRECT_FLEET' | 'BROKERS_ONLY' | 'HYBRID';

interface TenantWorkspace {
  id: string;
  company_name: string;
  brand_short?: string;
  operating_mode: OperatingMode;
  commercial_reg?: string;
  admin_name?: string;
  admin_email?: string;
}

const MODE_META: Record<
  OperatingMode,
  {
    title: string;
    subtitle: string;
    badge: string;
    badgeClass: string;
    icon: string;
    enabledModules: string[];
    hiddenOrAdapted: string;
  }
> = {
  DIRECT_FLEET: {
    title: 'أسطول خاص فقط (بدون سمسار)',
    subtitle: 'الشركة تملك وتدير مركباتها وسائقيها مباشرة عبر مناطق وفروع تشغيلية بدون وسطاء',
    badge: 'أسطول خاص مباشر (Direct Fleet)',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: 'directions_car',
    enabledModules: [
      'إدارة مركبات الشركة وصيانتها الدورية',
      'فحص العهدة الميداني 360° للسائقين',
      'قطاعات ومناطق الأسطول الخاص',
      'مسيرات الرواتب المباشرة (WPS)',
      'التتبع اللحظي وملفات الإقامة والرخص',
    ],
    hiddenOrAdapted: 'إخفاء قوائم السماسرة 3PL والتركيز الكامل على كفاءة الأسطول المباشر',
  },
  BROKERS_ONLY: {
    title: 'عبر سماسرة أسطول فقط (بدون أسطول خاص)',
    subtitle: 'الشركة تعتمد بالكامل على سماسرة ومقاولي أسطول (3PL) لتوريد السائقين والمركبات',
    badge: 'تشغيل سماسرة ومقاولين (3PL Only)',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: 'handshake',
    enabledModules: [
      'دليل السماسرة ومقاولي الأسطول (3PL)',
      'عقود السماسرة وشرائح العمولات SLA',
      'مطابقة شيتات المنصات والتسويات',
      'توزيع السائقين التابعين لكل سمسار',
      'كشوف مستخلصات السماسرة والتدقيق',
    ],
    hiddenOrAdapted: 'تكييف المنصة بالكامل لإدارة مقاولي 3PL والتسويات المالية الآلية',
  },
  HYBRID: {
    title: 'الاثنين معاً (أسطول خاص + سماسرة أسطول)',
    subtitle: 'الشركة تدير أسطولها الخاص المباشر وتتعاقد أيضاً مع سماسرة أسطول لتغطية الذروة والتوسع',
    badge: 'نظام هجين متكامل (خاص + سماسرة)',
    badgeClass: 'bg-[#F3E8FF] text-[#7C3AED] border-[#DDD6FE]',
    icon: 'hub',
    enabledModules: [
      'إدارة الأسطول الخاص + مركبات السماسرة',
      'فحص العهدة 360° لأسطول الشركة',
      'دليل السماسرة (3PL) + القطاعات المباشرة',
      'عقود السماسرة ولوائح تسعير المناطق',
      'رواتب WPS للمباشرين + تسويات السماسرة',
    ],
    hiddenOrAdapted: 'تفعيل كافة الوحدات مع تصنيف كل سائق ومركبة (أسطول خاص مقابل سمسار 3PL)',
  },
};

export default function AuthPortalClient({
  initialTab = 'login',
}: {
  initialTab?: 'login' | 'register';
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state
  const [companyName, setCompanyName] = useState('');
  const [brandShort, setBrandShort] = useState('');
  const [crNumber, setCrNumber] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [operatingMode, setOperatingMode] = useState<OperatingMode>('HYBRID');

  const activateSessionAndRedirect = () => {
    if (typeof window !== 'undefined') {
      // Pure HttpOnly Cookie session — purge any legacy localStorage auth tokens
      [
        'asateel_auth_token',
        'asateel_tenant_id',
        'asateel_tenant_data',
        'asateel_operating_mode',
        'asateel_user_name',
        'asateel_user_email',
        'asateel_role',
      ].forEach((k) => localStorage.removeItem(k));
    }
    const params = new URLSearchParams(window.location.search);
    const nextPath = params.get('next');
    window.location.href = nextPath && nextPath.startsWith('/') ? nextPath : '/live-ops';
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني الرسمي وكلمة المرور.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.tenant) {
        setErrorMsg(data?.error || data?.message || 'بيانات الدخول غير صحيحة — تأكد من البريد وكلمة المرور.');
        return;
      }
      activateSessionAndRedirect();
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم — يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !adminEmail.trim() || !adminName.trim()) {
      setErrorMsg('يرجى إدخال اسم الشركة، اسم المدير التنفيذي، والبريد الإلكتروني الرسمي.');
      return;
    }
    if (registerPassword.length < 8) {
      setErrorMsg('كلمة المرور يجب أن لا تقل عن 8 أحرف.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName.trim(),
          brand_short: (brandShort || companyName).trim(),
          commercial_reg: crNumber.trim() || undefined,
          admin_name: adminName.trim(),
          admin_email: adminEmail.trim(),
          password: registerPassword,
          operating_mode: operatingMode,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.tenant) {
        setErrorMsg(data?.error || data?.message || 'حدث خطأ أثناء تأسيس نسخة الشركة المستقلة.');
        return;
      }
      activateSessionAndRedirect();
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم أثناء تأسيس نسخة الشركة.');
    } finally {
      setLoading(false);
    }
  };

  const selectedMeta = MODE_META[operatingMode];

  return (
    <div dir="rtl" className="min-h-screen bg-[#F8F7FC] text-[#111827] flex flex-col justify-between relative selection:bg-purple-600 selection:text-white">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#F1F0F5] px-6 py-3.5 shadow-[0_4px_20px_-2px_rgba(139,92,246,0.06)]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#D946EF] shadow-[0_6px_16px_-4px_rgba(139,92,246,0.45)] flex items-center justify-center text-white">
              <span className="material-symbols-outlined text-xl">local_shipping</span>
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
                <span>أساطيل السحابية | Asateel Fleet Cloud</span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F3E8FF] text-[#7C3AED] border border-[#DDD6FE]">
                  Multi-Tenant RLS
                </span>
              </div>
              <p className="text-xs text-slate-500">
                منصة إدارة وتشغيل الأساطيل الموحدة — عزل تام للبيانات وتشفير JWT + PostgreSQL RLS
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center bg-[#F3F1FA] p-1 rounded-xl border border-[#EDE9FE]">
              <button
                type="button"
                onClick={() => { setErrorMsg(''); setActiveTab('login'); }}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-white text-[#7C3AED] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="material-symbols-outlined text-base text-[#7C3AED]">login</span>
                <span>تسجيل الدخول</span>
              </button>
              <button
                type="button"
                onClick={() => { setErrorMsg(''); setActiveTab('register'); }}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'register'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="material-symbols-outlined text-base text-emerald-600">add_business</span>
                <span>تأسيس شركة جديدة</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => router.push('/')}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[#E5E2F0] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <span className="material-symbols-outlined text-base text-[#7C3AED]">home</span>
              <span>الرئيسية</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-6 py-8 flex-1">
        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
            <span className="material-symbols-outlined text-lg text-rose-600">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {activeTab === 'login' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-5 bg-white rounded-2xl p-7 border border-[#F1F0F5] shadow-[0_4px_20px_-2px_rgba(139,92,246,0.06)]">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-[#EDE9FE] border border-[#DDD6FE] flex items-center justify-center text-[#7C3AED]">
                  <span className="material-symbols-outlined text-2xl">verified_user</span>
                </div>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">تسجيل الدخول الآمن</h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    ادخل بريد الشركة وكلمة المرور للوصول لنسخة شركتك المعزولة
                  </p>
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    البريد الإلكتروني الرسمي
                  </label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@company.sa"
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E2F0] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8B5CF6] focus:ring-4 focus:ring-purple-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    كلمة المرور
                  </label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E2F0] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#8B5CF6] focus:ring-4 focus:ring-purple-500/20 transition-all font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-5 rounded-xl bg-gradient-to-l from-[#8B5CF6] to-[#D946EF] hover:from-[#7C3AED] hover:to-[#C026D3] text-white shadow-[0_6px_18px_-4px_rgba(139,92,246,0.42)] font-extrabold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">rocket_launch</span>
                  <span>{loading ? 'جاري التحقق وفتح النسخة...' : 'تسجيل الدخول لنسخة الشركة'}</span>
                </button>
              </form>

              <div className="mt-6 pt-6 border-t border-slate-100">
                <div className="p-4 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-extrabold text-slate-900">شركة جديدة على المنصة؟</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      أنشئ مساحة عمل معزولة بقاعدة PostgreSQL RLS خلال 30 ثانية
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setErrorMsg(''); setActiveTab('register'); }}
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all cursor-pointer"
                  >
                    + تسجيل شركة جديدة
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl p-7 border border-[#F1F0F5] shadow-[0_4px_20px_-2px_rgba(139,92,246,0.06)] space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#7C3AED]">shield_lock</span>
                  <span>حماية مؤسسية متقدمة وعزل بيانات 100%</span>
                </h2>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Production Security Active
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5] space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#111827]">
                    <span className="material-symbols-outlined text-lg text-[#7C3AED]">database</span>
                    <span>عزل PostgreSQL RLS إلزامي</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    كل شركة معزولة على مستوى صفوف قاعدة البيانات نفسها مع منع أي وصول متقاطع بين المنشآت.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5] space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#111827]">
                    <span className="material-symbols-outlined text-lg text-emerald-600">lock</span>
                    <span>جلسات JWT + HttpOnly Cookies</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    تشفير كلمات المرور عبر Bcrypt مع تجديد تلقائي للجلسات وحماية كاملة لمسارات لوحة التحكم.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5] space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#111827]">
                    <span className="material-symbols-outlined text-lg text-sky-600">cloud_done</span>
                    <span>تخزين وثائق مشفّر (Signed URLs)</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    صور الإقامة ورخصة القيادة محفوظة في حاوية سحابية خاصة وتُعرض بروابط مؤقتة لمدة 15 دقيقة فقط.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#F8F7FC] border border-[#F1F0F5] space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#111827]">
                    <span className="material-symbols-outlined text-lg text-amber-600">verified</span>
                    <span>دفتر أستاذ محمي بـ SHA-256</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    توثيق تسلسلي غير قابل للتعديل لجميع عمليات السائقين، الاستيراد الجماعي، والرواتب WPS.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-8 bg-white rounded-2xl p-7 border border-[#F1F0F5] shadow-[0_4px_20px_-2px_rgba(139,92,246,0.06)]">
              <div className="flex items-center gap-3 pb-5 mb-6 border-b border-slate-100">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                  <span className="material-symbols-outlined text-2xl">domain_add</span>
                </div>
                <div>
                  <h1 className="text-lg font-extrabold text-slate-900">
                    تأسيس نسخة مستقلة لشركة جديدة (Workspace Onboarding)
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    أدخل بيانات شركتك واختر نمط التشغيل ليتم تهيئة المساحة المعزولة تلقائياً
                  </p>
                </div>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-6">
                <div>
                  <h2 className="text-xs font-extrabold text-[#7C3AED] mb-3 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#7C3AED] text-white inline-flex items-center justify-center text-[11px] font-bold">1</span>
                    <span>البيانات التجارية وبيانات مدير النسخة</span>
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">اسم الشركة الرسمي *</label>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="مثال: شركة كيتي للخدمات اللوجستية"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E2F0] text-sm text-slate-900 focus:outline-none focus:border-[#8B5CF6] focus:ring-4 focus:ring-purple-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">الاسم المختصر</label>
                      <input
                        type="text"
                        value={brandShort}
                        onChange={(e) => setBrandShort(e.target.value)}
                        placeholder="مثال: كيتي"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E2F0] text-sm text-slate-900 focus:outline-none focus:border-[#8B5CF6] focus:ring-4 focus:ring-purple-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">رقم السجل التجاري (CR)</label>
                      <input
                        type="text"
                        value={crNumber}
                        onChange={(e) => setCrNumber(e.target.value)}
                        placeholder="1010xxxxxx"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E2F0] text-sm text-slate-900 font-mono focus:outline-none focus:border-[#8B5CF6] focus:ring-4 focus:ring-purple-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">اسم المدير التنفيذي *</label>
                      <input
                        type="text"
                        required
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        placeholder="سلمان القحطاني"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E2F0] text-sm text-slate-900 focus:outline-none focus:border-[#8B5CF6] focus:ring-4 focus:ring-purple-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">البريد الإلكتروني الرسمي *</label>
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="admin@company.sa"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E2F0] text-sm text-slate-900 font-mono focus:outline-none focus:border-[#8B5CF6] focus:ring-4 focus:ring-purple-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">كلمة المرور (8 أحرف فأكثر) *</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={registerPassword}
                        onChange={(e) => setRegisterPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E2F0] text-sm text-slate-900 font-mono focus:outline-none focus:border-[#8B5CF6] focus:ring-4 focus:ring-purple-500/20"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-xs font-extrabold text-[#7C3AED] mb-3 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#7C3AED] text-white inline-flex items-center justify-center text-[11px] font-bold">2</span>
                    <span>اختر نمط إدارة الأسطول *</span>
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {(['DIRECT_FLEET', 'BROKERS_ONLY', 'HYBRID'] as OperatingMode[]).map((modeKey) => {
                      const m = MODE_META[modeKey];
                      const selected = operatingMode === modeKey;
                      return (
                        <div
                          key={modeKey}
                          onClick={() => setOperatingMode(modeKey)}
                          className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                            selected
                              ? 'border-[#7C3AED] bg-[#F3E8FF]/40'
                              : 'border-slate-200 bg-white hover:border-[#DDD6FE]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-3">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                  selected ? 'bg-[#7C3AED] text-white' : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                <span className="material-symbols-outlined text-xl">{m.icon}</span>
                              </div>
                              <input
                                type="radio"
                                checked={selected}
                                onChange={() => setOperatingMode(modeKey)}
                                className="w-4 h-4 accent-[#7C3AED]"
                              />
                            </div>
                            <h3 className="text-sm font-extrabold text-slate-900 mb-1">{m.title}</h3>
                            <p className="text-xs leading-relaxed mb-3 text-slate-500">{m.subtitle}</p>
                          </div>
                          <div className={`pt-2.5 border-t text-[11px] font-bold ${selected ? 'border-[#DDD6FE] text-[#7C3AED]' : 'border-slate-100 text-slate-400'}`}>
                            {selected ? 'النمط المختار حالياً ✓' : 'اضغط للاختيار'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('login')}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                  >
                    العودة لتسجيل الدخول
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-7 py-3 rounded-xl bg-gradient-to-l from-[#8B5CF6] to-[#D946EF] hover:from-[#7C3AED] hover:to-[#C026D3] text-white font-extrabold text-sm transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-lg">check_circle</span>
                    <span>{loading ? 'جاري تأسيس النسخة...' : `تأسيس نسخة الشركة (${selectedMeta.title}) والدخول فوراً`}</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-4 bg-white rounded-2xl p-6 border border-[#F1F0F5] shadow-[0_4px_20px_-2px_rgba(139,92,246,0.06)] space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#7C3AED] flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">{selectedMeta.icon}</span>
                </div>
                <div>
                  <div className="text-[11px] font-bold text-[#7C3AED]">معاينة هندسة النسخة المختارة</div>
                  <div className="text-sm font-extrabold text-slate-900">{selectedMeta.title}</div>
                </div>
              </div>
              <div className="space-y-2 pt-2 border-t border-slate-100">
                {selectedMeta.enabledModules.map((mod) => (
                  <div key={mod} className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F8F7FC] text-xs font-bold text-slate-700">
                    <span className="material-symbols-outlined text-base text-emerald-600">check_circle</span>
                    <span>{mod}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
