'use client';

import React, { useState } from 'react';
import Link from 'next/link';

type OperatingModeKey = 'HYBRID' | 'DIRECT_FLEET' | 'BROKERS_ONLY';
type ShowcaseTabKey = 'live_ops' | 'custody' | 'payroll' | 'violations' | 'mobile_app';
type VideoTabKey = 'complete' | 'web' | 'mobile';

const OPERATING_MODES: Record<
  OperatingModeKey,
  {
    title: string;
    badge: string;
    subtitle: string;
    icon: string;
    accent: string;
    modules: string[];
    benefit: string;
  }
> = {
  HYBRID: {
    title: 'النظام الهجين (أسطول خاص + سماسرة 3PL)',
    badge: 'الأكثر مرونة للشركات المتوسعة',
    subtitle:
      'أدِر أسطولك الخاص المملوك للشركة بالكامل مع التعاقد المرن مع سماسرة ومقاولي الأسطول (3PL) لتغطية أوقات الذروة والمواسم.',
    icon: 'hub',
    accent: 'from-blue-600 to-indigo-600',
    modules: [
      'فحص العهدة 360° والصيانة لمركبات الشركة الخاصة',
      'دليل السماسرة (3PL)، الضمانات البنكية، وعقود الـ SLA',
      'تصنيف تلقائي لكل سائق ومركبة وشيت (مباشر مقابل سمسار)',
      'محرك تسويات مزدوج: رواتب WPS للمباشرين + مستخلصات السماسرة',
    ],
    benefit: 'مثالي لشركات التوصيل والخدمات اللوجستية التي تجمع بين الأسطول الخاص والمقاولين.',
  },
  DIRECT_FLEET: {
    title: 'أسطول خاص مباشر (بدون وسطاء)',
    badge: 'تحكم كامل في الأصول والمناديب',
    subtitle:
      'مخصص للشركات التي تملك وتدير سياراتها ودراجاتها وسائقيها مباشرة عبر فروع ومناطق تشغيلية داخلية.',
    icon: 'directions_car',
    accent: 'from-emerald-600 to-teal-600',
    modules: [
      'قفل الوردية الرقمي Redlock وإلزامية تصوير الـ 4 جهات والتوقيع',
      'تتبع لحظي للسرعة والبطارية ومسارات GPS لكل كابتن',
      'إدارة المناطق والقطاعات التشغيلية (Zones & Hubs) ولوائح الحوافز',
      'صرف رواتب الكباتن وتوليد ملفات حماية الأجور (WPS SIF) بضغطة زر',
    ],
    benefit: 'يخفض تكلفة الأعطال والمخالفات غير المنسوبة بنسبة تصل إلى 85%.',
  },
  BROKERS_ONLY: {
    title: 'إدارة سماسرة ومقاولي الأسطول (3PL فقط)',
    badge: 'أتمتة كاملة لعقود ومستخلصات المقاولين',
    subtitle:
      'للمنصات والشركات التي تعتمد بالكامل على مقاولي وسماسرة الأسطول لتوريد السائقين والمركبات وتحتاج حوكمة دقيقة.',
    icon: 'handshake',
    accent: 'from-amber-500 to-orange-600',
    modules: [
      'دليل شامل للمقاولين ومتابعة نسب الالتزام باتفاقيات SLA',
      'مطابقة آلية لشيتات الإنجاز وخصم غرامات التأخير تلقائياً',
      'إدارة الضمانات البنكية، شرائح العمولات، ومواعيد تجديد العقود',
      'إصدار فواتير ومستخلصات السماسرة مع سجل قيود محاسبي غير قابل للتعديل',
    ],
    benefit: 'يختصر وقت تسوية شيتات السماسرة الشهرية من أيام إلى دقائق معدودة.',
  },
};

const SHOWCASE_TABS: Record<
  ShowcaseTabKey,
  {
    label: string;
    icon: string;
    title: string;
    desc: string;
    image: string;
    isMobile?: boolean;
    secondaryImage?: string;
    points: string[];
  }
> = {
  live_ops: {
    label: 'غرفة العمليات الحية',
    icon: 'monitoring',
    title: 'رؤية لحظية كاملة لأسطولك على خريطة واحدة',
    desc: 'تابع مواقع الكباتن بالثانية، سرعة المركبات، حالة شحن الهاتف والشبكة، والطلبات الجارية مع درج تنبيهات ذكي يتزامن مباشرة مع تطبيق السائق.',
    image: '/media/web-live-ops.png',
    points: [
      'خريطة حية بمؤشرات الكثافة والمناطق الجغرافية (Geofencing)',
      'بطاقة تتبع لحظية لكل سائق تعرض السرعة والبطارية والطلب الحالي',
      'تحديث تلقائي لمؤشرات الأداء (KPIs) وتصدير تقارير PDF وExcel فوراً',
    ],
  },
  custody: {
    label: 'العهدة الذكية 360°',
    icon: 'verified_user',
    title: 'حماية أصولك عبر محاضر فحص واستلام موثقة رقمياً',
    desc: 'لن تبدأ أي وردية بدون استلام مركبة معتمدة وتصوير جهاتها الأربع والتوقيع الإلكتروني، مع مقارنة آلية للعداد والوقود عند التسليم وإخلاء الطرف.',
    image: '/media/web-custody.png',
    points: [
      'أرشفة فورية لصور الجهات الأربع والتوقيع الرقمي برقم محضر رسمي',
      'حساب تلقائي للمسافة المقطوعة ونسبة استهلاك الوقود خلال الوردية',
      'تحديث فوري لحالة المركبة في الأسطول (متاحة • مستلمة • في الصيانة)',
    ],
  },
  payroll: {
    label: 'الرواتب وحماية الأجور WPS',
    icon: 'payments',
    title: 'مسيرات رواتب آلية متوافقة 100% مع نظام WPS السعودي',
    desc: 'محرك مالي ذكي يجمع الراتب الأساسي وعمولات التارجت وبدلات الذروة ويخصم المخالفات المعتمدة تلقائياً مع توليد ملف الصرف البنكي (SIF File) بضغطة زر.',
    image: '/media/web-payroll.png',
    points: [
      'تحقق تلقائي من توثيق الحسابات البنكية (IBAN) بنسبة 100%',
      'توليد فوري لملف حماية الأجور (SIF) وتصدير كشوفات Excel/CSV',
      'انعكاس لحظي لكشف الراتب التفصيلي داخل محفظة كل سائق بالتطبيق',
    ],
  },
  violations: {
    label: 'مخالفات ساهر والاعتراضات',
    icon: 'gavel',
    title: 'إسناد تلقائي لمخالفات ساهر وإيفاء بالثانية دون نزاعات',
    desc: 'يطابق النظام وقت وتاريخ كل مخالفة مرورية مع سجل محاضر العهدة لإسنادها بدقة لحامل المركبة، مع دورة اعتراض إداري منظمة تحمي حقوق الجميع.',
    image: '/media/web-violations.png',
    points: [
      'مطابقة آلية بين توقيت المخالفة ومحضر العهدة النشط بالدقيقة والثانية',
      'استقبال اعتراضات السائقين المسببة من التطبيق وتجميد الاستقطاع مؤقتاً',
      'قرارات فورية للمشرف (قبول الإعفاء أو اعتماد الخصم) موثقة بسجل التدقيق',
    ],
  },
  mobile_app: {
    label: 'تطبيق السائق الميداني',
    icon: 'smartphone',
    title: 'تطبيق عربي متكامل يمنح الكابتن كل أدواته الميدانية',
    desc: 'من الدخول برمز OTP وفحص العهدة 360° وحتى بدء وإنهاء الرحلات بتتبع GPS ومتابعة التارجت والمحفظة البنكية وتقديم الاعتراضات.',
    image: '/media/mobile-trip.png',
    secondaryImage: '/media/mobile-wallet.png',
    isMobile: true,
    points: [
      'دورة عهدة كاملة (استلام بداية الوردية + تسليم وإخلاء طرف مع ملخص فوري)',
      'تتبع رحلات GPS حي مع حفظ نقاط المسار وتحديث تلقائي للتارجت اليومي',
      'شفافية كاملة في شرائح البونص الشهري وكشف الراتب والوثائق الرسمية TGA',
    ],
  },
};

const VIDEO_OPTIONS: Record<
  VideoTabKey,
  { label: string; duration: string; src: string; desc: string }
> = {
  complete: {
    label: 'المنظومة كاملة (داشبورد + تطبيق)',
    duration: '8:36',
    src: '/media/asateel_complete_platform_guide.mp4',
    desc: 'شرح صوتي عربي شامل يغطي جميع شاشات لوحة التحكم الإدارية وتطبيق السائق الميداني معاً.',
  },
  web: {
    label: 'لوحة التحكم الإدارية ERP',
    duration: '4:25',
    src: '/media/asateel_web_dashboard_guide.mp4',
    desc: 'جولة تفصيلية بالتعليق الصوتي في الـ 10 وحدات الإدارية والمالية والتشغيلية بالداشبورد.',
  },
  mobile: {
    label: 'تطبيق السائق الميداني',
    duration: '4:30',
    src: '/media/asateel_driver_app_full_guide.mp4',
    desc: 'تجربة حية مشروحة بالصوت: الدخول بـ OTP، استلام العهدة، الرحلة الحية، التسليم، المحفظة والمخالفات.',
  },
};

const FAQ_ITEMS = [
  {
    q: 'هل بيانات شركتنا معزولة تماماً عن الشركات الأخرى على المنصة؟',
    a: 'نعم بالكامل. تعمل منصة أساطيل ببنية Multi-Tenant مع عزل صارم على مستوى قواعد البيانات والعمليات (Row-Level Security)، بحيث تمتلك كل شركة معرفاً مستقلاً وسجلات سائقين ومركبات وقيود محاسبية معزولة 100%.',
  },
  {
    q: 'هل النظام متوافق مع اشتراطات الهيئة العامة للنقل (TGA وصل) وحماية الأجور (WPS)؟',
    a: 'بالتأكيد. يتضمن النظام متابعة آلية لصلاحية بطاقات التشغيل والسائق المهني (TGA) والفحص الدوري والاستمارة، كما يُخرج ملفات الرواتب متوافقة بالكامل مع متطلبات نظام حماية الأجور السعودي (WPS SIF).',
  },
  {
    q: 'كيف يمنع النظام تسرب المركبات أو ضياع مسؤولية مخالفات ساهر؟',
    a: 'عبر نظام قفل الوردية الذكي (Redlock FR-3.2)؛ إذ لا يستطيع السائق استقبال أي رحلة قبل توثيق عهدة المركبة بـ 4 صور حية وتوقيع إلكتروني. وعند ورود أي مخالفة، يربطها النظام تلقائياً بحامل العهدة في نفس الدقيقة والثانية.',
  },
  {
    q: 'هل يمكن تغيير نمط تشغيل الشركة لاحقاً من أسطول خاص إلى نظام هجين؟',
    a: 'نعم، بضغطة زر واحدة من داخل لوحة التحكم يمكنك التبديل بين أنماط التشغيل الثلاثة (أسطول خاص، سماسرة 3PL، أو النظام الهجين) دون فقدان أي بيانات تاريخية.',
  },
  {
    q: 'كم يستغرق تفعيل المنصة وتدريب فريق العمليات والسائقين؟',
    a: 'يمكنك تأسيس مساحة عمل شركتك فوراً خلال أقل من دقيقتين، ورفع بيانات السائقين والمركبات عبر قوالب Excel، وبدء تشغيل تطبيق السائقين في نفس اليوم.',
  },
];

export default function LandingPageClient() {
  const [selectedMode, setSelectedMode] = useState<OperatingModeKey>('HYBRID');
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseTabKey>('live_ops');
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<VideoTabKey>('complete');
  const [billingCycle, setBillingCycle] = useState<'annual' | 'monthly'>('annual');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Interactive ROI Calculator State
  const [driversCount, setDriversCount] = useState(120);
  const [vehiclesCount, setVehiclesCount] = useState(85);

  // Demo Request Form State
  const [demoCompany, setDemoCompany] = useState('');
  const [demoPhone, setDemoPhone] = useState('');
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  // Estimated Monthly ROI Formulas
  const hoursSavedPerMonth = Math.round(driversCount * 1.4 + vehiclesCount * 0.8);
  const saherLeakageSaved = Math.round(vehiclesCount * 145);
  const opsCostSaved = Math.round(hoursSavedPerMonth * 48 + saherLeakageSaved);

  const currentMode = OPERATING_MODES[selectedMode];
  const currentTab = SHOWCASE_TABS[activeShowcase];
  const currentVideo = VIDEO_OPTIONS[activeVideo];

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoCompany.trim() || !demoPhone.trim()) return;
    setDemoSubmitted(true);
  };

  return (
    <div className="asateel-landing min-h-screen bg-[#F8FAFC] text-[#0F172A] overflow-x-hidden">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .asateel-landing [data-dark-section="true"] h1,
            .asateel-landing [data-dark-section="true"] h2,
            .asateel-landing [data-dark-section="true"] h3,
            .asateel-landing [data-dark-section="true"] h4 {
              color: #FFFFFF !important;
            }
          `,
        }}
      />
      {/* =================================================================== */}
      {/* 1. STICKY GLASSMORPHIC TOP NAVBAR                                   */}
      {/* =================================================================== */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-blue-600/25 group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[26px]">local_shipping</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold text-slate-900 tracking-tight">
                  أساطيل السحابية
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  ERP Cloud
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500">
                منصة تشغيل وإدارة أساطيل التوصيل الموحدة
              </p>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#modes" className="hover:text-blue-600 transition-colors">
              أنماط التشغيل
            </a>
            <a href="#showcase" className="hover:text-blue-600 transition-colors">
              جولة المنصة
            </a>
            <a href="#features" className="hover:text-blue-600 transition-colors">
              المزايا
            </a>
            <a href="#roi" className="hover:text-blue-600 transition-colors">
              حاسبة التوفير
            </a>
            <a href="#pricing" className="hover:text-blue-600 transition-colors">
              الباقات
            </a>
            <a href="#faq" className="hover:text-blue-600 transition-colors">
              الأسئلة الشائعة
            </a>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/login"
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 hover:text-blue-700 hover:bg-slate-100 transition-colors"
            >
              تسجيل الدخول
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-l from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-600/25 transition-all hover:-translate-y-0.5"
            >
              <span>ابدأ مجاناً</span>
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            </Link>
          </div>
        </div>
      </header>

      {/* =================================================================== */}
      {/* 2. HERO SECTION (DUAL-DEVICE SHOWCASE + VIDEO DEMO CTA)             */}
      {/* =================================================================== */}
      <section className="relative pt-14 pb-20 lg:pt-20 lg:pb-28 overflow-hidden bg-gradient-to-b from-white via-[#F8FAFC] to-[#EFF6FF]/60">
        {/* Ambient Background Accents */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-[520px] h-[520px] rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #3B82F6 0%, transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute top-1/3 -left-32 w-[460px] h-[460px] rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #10B981 0%, transparent 70%)' }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Hero Copy (Right in RTL) */}
            <div className="lg:col-span-6 text-right">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-6 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>متوافق مع الهيئة العامة للنقل (TGA وصل) وحماية الأجور WPS</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-extrabold text-slate-900 leading-[1.22] mb-6">
                نظام التشغيل الموحد لإدارة{' '}
                <span className="bg-gradient-to-l from-blue-600 via-indigo-600 to-sky-600 bg-clip-text text-transparent">
                  أساطيل التوصيل
                </span>{' '}
                والخدمات اللوجستية
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 max-w-2xl">
                اربط غرفة العمليات الحية بتطبيق السائق الميداني في منصة سحابية واحدة معزولة لكل
                شركة. تحكم في العهدة 360°، تتبع الـ GPS اللحظي، مطابقة شيتات المنصات، مخالفات ساهر،
                ومسيرات رواتب WPS بأتمتة كاملة ودقة 100%.
              </p>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 mb-10">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl text-base font-bold text-white bg-gradient-to-l from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-xl shadow-blue-600/25 transition-all hover:-translate-y-0.5"
                >
                  <span className="material-symbols-outlined text-[22px]">rocket_launch</span>
                  <span>أسّس نسخة شركتك مجاناً</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setActiveVideo('complete');
                    setVideoModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2.5 px-6 py-4 rounded-2xl text-base font-bold text-slate-800 bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 shadow-sm transition-all cursor-pointer"
                >
                  <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">play_arrow</span>
                  </span>
                  <span>شاهد الشرح الكامل بالفيديو</span>
                </button>
              </div>

              {/* Hero Micro-Metrics */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/80">
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono">
                    100%
                  </div>
                  <div className="text-xs font-semibold text-slate-500 mt-1">
                    عزل بيانات الشركات (RLS)
                  </div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-blue-600 font-mono">
                    360°
                  </div>
                  <div className="text-xs font-semibold text-slate-500 mt-1">
                    توثيق رقمي للعهد والمركبات
                  </div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 font-mono">
                    24ms
                  </div>
                  <div className="text-xs font-semibold text-slate-500 mt-1">
                    تزامن لحظي مع تطبيق السائق
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Dual-Device Visual Showcase (Left in RTL) */}
            <div className="lg:col-span-6 relative">
              {/* Desktop Browser Frame */}
              <div className="relative rounded-2xl bg-slate-900 p-2.5 shadow-2xl shadow-slate-900/20 border border-slate-700/80">
                <div className="flex items-center justify-between px-3 pb-2.5 pt-1 text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <div className="text-[11px] font-mono bg-slate-800 px-3 py-0.5 rounded-full text-slate-300">
                    app.asateel-erp.sa/live-ops
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>مباشر</span>
                  </div>
                </div>
                <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-[16/9]">
                  <img
                    src="/media/web-live-ops.png"
                    alt="لوحة التحكم الإدارية لأساطيل — غرفة العمليات الحية"
                    className="w-full h-full object-cover object-top"
                  />
                  {/* Quick Play Overlay Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveVideo('web');
                      setVideoModalOpen(true);
                    }}
                    className="absolute inset-0 bg-slate-900/10 hover:bg-slate-900/30 transition-colors flex items-center justify-center group cursor-pointer"
                    aria-label="تشغيل فيديو شرح لوحة التحكم"
                  >
                    <span className="w-16 h-16 rounded-full bg-white/95 text-blue-600 shadow-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                      <span className="material-symbols-outlined text-[36px]">play_arrow</span>
                    </span>
                  </button>
                </div>
              </div>

              {/* Overlapping Mobile Driver App Bezel */}
              <div className="hidden sm:block absolute -bottom-10 -left-4 w-44 md:w-48 rounded-[28px] bg-slate-900 p-2 shadow-2xl border-2 border-slate-700/90">
                <div className="rounded-[20px] overflow-hidden bg-white">
                  <img
                    src="/media/mobile-dashboard.png"
                    alt="تطبيق أساطيل الميداني للسائقين"
                    className="w-full h-auto block"
                  />
                </div>
              </div>

              {/* Floating Trust Chip Top-Right */}
              <div className="hidden md:flex items-center gap-2.5 absolute -top-5 -right-4 bg-white px-4 py-2.5 rounded-2xl shadow-xl border border-slate-200/80">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">verified</span>
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">قفل Redlock FR-3.2</div>
                  <div className="text-[11px] font-medium text-emerald-700">
                    محضر العهدة موثق بالصور والتوقيع
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. ECOSYSTEM COMPATIBILITY STRIP                                    */}
      {/* =================================================================== */}
      <section className="py-8 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-xs font-bold text-slate-400 uppercase tracking-wider mb-5">
            متكامل مع منظومة التوصيل والجهات التنظيمية في المملكة العربية السعودية
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            {[
              { name: 'جاهز (Jahez)', icon: 'delivery_dining', color: 'text-rose-600 bg-rose-50 border-rose-200' },
              { name: 'هنقرستيشن (HungerStation)', icon: 'fastfood', color: 'text-amber-700 bg-amber-50 border-amber-200' },
              { name: 'تويو (ToYou)', icon: 'local_mall', color: 'text-sky-700 bg-sky-50 border-sky-200' },
              { name: 'نينجا (Ninja)', icon: 'bolt', color: 'text-violet-700 bg-violet-50 border-violet-200' },
              { name: 'الهيئة العامة للنقل TGA وصل', icon: 'verified_user', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
              { name: 'إيفاء / ساهر', icon: 'gavel', color: 'text-slate-700 bg-slate-100 border-slate-200' },
              { name: 'حماية الأجور WPS', icon: 'account_balance', color: 'text-blue-700 bg-blue-50 border-blue-200' },
            ].map((p) => (
              <div
                key={p.name}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-bold ${p.color}`}
              >
                <span className="material-symbols-outlined text-[18px]">{p.icon}</span>
                <span>{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 4. INTERACTIVE 3 OPERATING MODES SWITCHER                           */}
      {/* =================================================================== */}
      <section id="modes" className="py-20 lg:py-24 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold mb-3">
              <span className="material-symbols-outlined text-[16px]">tune</span>
              <span>هندسة تشغيلية مرنة تتكيف مع نموذج عملك</span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4">
              منصة واحدة.. تتشكل تلقائياً حسب نمط أسطولك
            </h2>
            <p className="text-slate-600 text-base">
              اختر نمط التشغيل المناسب لشركتك لتشاهد كيف تتكيف الشاشات والمعادلات المالية واللوجستية
              تلقائياً دون أي تعقيد.
            </p>
          </div>

          {/* Mode Selector Pills */}
          <div className="grid md:grid-cols-3 gap-4 mb-8">
            {(Object.keys(OPERATING_MODES) as OperatingModeKey[]).map((key) => {
              const m = OPERATING_MODES[key];
              const isSelected = selectedMode === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedMode(key)}
                  className={`text-right p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white border-blue-600 shadow-xl shadow-blue-600/10'
                      : 'bg-white/70 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center text-white bg-gradient-to-br ${m.accent}`}
                    >
                      <span className="material-symbols-outlined text-[22px]">{m.icon}</span>
                    </div>
                    {isSelected && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        مُفعّل حالياً ✓
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900 mb-1">{m.title}</h3>
                  <p className="text-xs font-medium text-slate-500">{m.badge}</p>
                </button>
              );
            })}
          </div>

          {/* Active Mode Detail Card */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-900/5 p-6 sm:p-10">
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 mb-3">
                  {currentMode.badge}
                </span>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
                  {currentMode.title}
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed mb-5">
                  {currentMode.subtitle}
                </p>
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold mb-6 flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-emerald-600 text-[20px] mt-0.5">
                    tips_and_updates
                  </span>
                  <span>{currentMode.benefit}</span>
                </div>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-sm font-bold transition-colors"
                >
                  <span>تأسيس نسخة بهذا النمط الآن</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                </Link>
              </div>

              <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
                {currentMode.modules.map((mod, idx) => (
                  <div
                    key={mod}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3.5"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-600 text-white text-sm font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    <p className="text-sm font-bold text-slate-800 leading-relaxed">{mod}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 5. INTERACTIVE DUAL-PLATFORM SHOWCASE (REAL PRODUCT SCREENSHOTS)    */}
      {/* =================================================================== */}
      <section
        id="showcase"
        data-dark-section="true"
        className="py-20 lg:py-28 bg-gradient-to-b from-[#0B1120] via-[#0F172A] to-[#111C33] text-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 text-blue-300 border border-blue-400/30 text-xs font-bold mb-3">
                <span className="material-symbols-outlined text-[16px]">devices</span>
                <span>لقطات حقيقية من النظام الفعلي</span>
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-3">
                استعرض قوة المنصة: لوحة الإدارة + تطبيق الكابتن
              </h2>
              <p className="text-slate-400 text-base">
                تصفح الشاشات الحقيقية للمنظومة أو شغّل الشرح الصوتي الكامل بالفيديو للتعرف على كل
                تفصيل تشغيلي ومالي.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveVideo('complete');
                setVideoModalOpen(true);
              }}
              className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-600/30 transition-all self-start lg:self-auto cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">smart_display</span>
              <span>تشغيل جولة الفيديو الصوتية (8:36)</span>
            </button>
          </div>

          {/* Interactive Tabs */}
          <div className="flex flex-wrap gap-2.5 mb-8">
            {(Object.keys(SHOWCASE_TABS) as ShowcaseTabKey[]).map((key) => {
              const t = SHOWCASE_TABS[key];
              const active = activeShowcase === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveShowcase(key)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 border border-slate-700'
                  }`}
                >
                  <span className="material-symbols-outlined text-[19px]">{t.icon}</span>
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Showcase Content */}
          <div className="grid lg:grid-cols-12 gap-8 items-center bg-slate-900/70 border border-slate-800 rounded-3xl p-6 sm:p-8">
            {/* Description */}
            <div className="lg:col-span-5 order-2 lg:order-1">
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white mb-4 leading-snug">
                {currentTab.title}
              </h3>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6">
                {currentTab.desc}
              </p>
              <ul className="space-y-3.5 mb-8">
                {currentTab.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-3 text-sm text-slate-200 font-medium">
                    <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-slate-900 hover:bg-blue-50 text-sm font-extrabold transition-colors"
                >
                  <span>جرّبها في حسابك الآن</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_back</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setActiveVideo(currentTab.isMobile ? 'mobile' : 'web');
                    setVideoModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-sm font-bold transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">play_circle</span>
                  <span>فيديو شرح هذا الجزء</span>
                </button>
              </div>
            </div>

            {/* Real Screenshot Preview */}
            <div className="lg:col-span-7 order-1 lg:order-2">
              {currentTab.isMobile ? (
                <div className="flex items-center justify-center gap-6 py-2">
                  <div className="w-56 sm:w-64 rounded-[34px] bg-slate-950 p-2.5 border-2 border-slate-700 shadow-2xl">
                    <img
                      src={currentTab.image}
                      alt={currentTab.title}
                      className="w-full h-auto rounded-[24px] block"
                    />
                  </div>
                  {currentTab.secondaryImage && (
                    <div className="hidden sm:block w-56 sm:w-64 rounded-[34px] bg-slate-950 p-2.5 border-2 border-slate-700 shadow-2xl translate-y-4">
                      <img
                        src={currentTab.secondaryImage}
                        alt="محفظة السائق وكشف الراتب WPS"
                        className="w-full h-auto rounded-[24px] block"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-950">
                  <img
                    src={currentTab.image}
                    alt={currentTab.title}
                    className="w-full h-auto block"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 6. SIX CORE ENTERPRISE PILLARS (BENTO GRID)                         */}
      {/* =================================================================== */}
      <section id="features" className="py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold mb-3">
              <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
              <span>قدرات مؤسسية متكاملة</span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4">
              كل ما تحتاجه للسيطرة الكاملة على التشغيل والمالية
            </h2>
            <p className="text-slate-600 text-base">
              ست وحدات ذكية تعمل بتكامل لحظي لإغلاق كافة الثغرات التشغيلية والمحاسبية في شركات
              التوصيل.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: 'lock_clock',
                color: 'bg-amber-50 text-amber-600 border-amber-200',
                title: 'قفل الوردية Redlock والعهدة 360°',
                desc: 'يمنع النظام بدء أي رحلة قبل استلام مركبة معتمدة، تصوير جهاتها الـ 4، تسجيل العداد والوقود، والتوقيع الرقمي.',
              },
              {
                icon: 'radar',
                color: 'bg-sky-50 text-sky-600 border-sky-200',
                title: 'رادار التتبع الحي (GPS Breadcrumbs)',
                desc: 'حفظ لحظي لنقاط خط السير والسرعة وحالة البطارية والشبكة في قاعدة البيانات لضمان التزام ميداني كامل.',
              },
              {
                icon: 'table_view',
                color: 'bg-teal-50 text-teal-600 border-teal-200',
                title: 'المعالجة الآلية لشيتات المنصات',
                desc: 'ارفع شيتات جاهز وهنقرستيشن وتويو ليطابق النظام الأعمدة وأكواد السائقين ويحتسب التارجت والعمولات دون أخطاء.',
              },
              {
                icon: 'gavel',
                color: 'bg-rose-50 text-rose-600 border-rose-200',
                title: 'ربط ساهر وإيفاء والاعتراض الإداري',
                desc: 'ربط دقيق للمخالفة برقم محضر العهدة بالثانية، مع نظام اعتراضات مسبب من تطبيق السائق وتجميد مؤقت للاستقطاع.',
              },
              {
                icon: 'account_balance_wallet',
                color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
                title: 'محرك الرواتب وحماية الأجور WPS',
                desc: 'حساب تلقائي للأساسي، عمولات الشرائح، بدلات الذروة، والخصومات وتوليد ملف الصرف البنكي (SIF) بضغطة زر.',
              },
              {
                icon: 'menu_book',
                color: 'bg-indigo-50 text-indigo-600 border-indigo-200',
                title: 'سجل قيود غير قابل للتعديل (Ledger)',
                desc: 'توثيق مزدوج القيد لكل حركة مالية وتشغيلية مع عزل صارم لكل شركة لضمان حوكمة مالية وزكوية كاملة.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-7 rounded-2xl bg-slate-50/70 hover:bg-white border border-slate-200/80 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5 transition-all"
              >
                <div
                  className={`w-12 h-12 rounded-2xl border flex items-center justify-center mb-5 ${item.color}`}
                >
                  <span className="material-symbols-outlined text-[24px]">{item.icon}</span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 mb-2.5">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 7. INTERACTIVE ROI / SAVINGS CALCULATOR                             */}
      {/* =================================================================== */}
      <section id="roi" className="py-20 bg-[#F8FAFC] border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            data-dark-section="true"
            className="bg-gradient-to-bl from-slate-900 via-[#0F172A] to-blue-950 rounded-3xl p-8 sm:p-12 text-white shadow-2xl"
          >
            <div className="grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold mb-4">
                  <span className="material-symbols-outlined text-[16px]">calculate</span>
                  <span>حاسبة العائد والتوفير الشهري</span>
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">
                  كم ستوفر شركتك شهرياً مع أساطيل؟
                </h2>
                <p className="text-slate-300 text-sm sm:text-base mb-8 leading-relaxed">
                  حرّك المؤشرات حسب حجم أسطولك الحالي لحساب التوفير المتوقع من أتمتة الشيتات ومنع
                  تسرب المخالفات غير المنسوبة وإدارة العهد رقمياً.
                </p>

                {/* Sliders */}
                <div className="space-y-6">
                  <div>
                    <div className="flex items-center justify-between text-sm font-bold mb-2">
                      <span className="text-slate-200">عدد السائقين / الكباتن</span>
                      <span className="px-3 py-1 rounded-lg bg-blue-600/30 border border-blue-400/40 font-mono text-blue-200">
                        {driversCount} سائق
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={1000}
                      step={10}
                      value={driversCount}
                      onChange={(e) => setDriversCount(Number(e.target.value))}
                      className="w-full accent-blue-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-sm font-bold mb-2">
                      <span className="text-slate-200">عدد المركبات بالأسطول</span>
                      <span className="px-3 py-1 rounded-lg bg-emerald-600/30 border border-emerald-400/40 font-mono text-emerald-200">
                        {vehiclesCount} مركبة
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={800}
                      step={5}
                      value={vehiclesCount}
                      onChange={(e) => setVehiclesCount(Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Results Cards */}
              <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 p-6 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
                  <div className="text-xs font-bold text-emerald-300 mb-1">
                    إجمالي التوفير التشغيلي الشهري المتوقع
                  </div>
                  <div className="text-4xl sm:text-5xl font-extrabold text-white font-mono">
                    {opsCostSaved.toLocaleString('en-US')}{' '}
                    <span className="text-xl font-bold text-emerald-300">ر.س / شهرياً</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-2">
                    ما يعادل{' '}
                    <span className="font-bold text-white font-mono">
                      {(opsCostSaved * 12).toLocaleString('en-US')} ر.س
                    </span>{' '}
                    توفير سنوي مباشر لشركتك.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700">
                  <div className="text-xs font-semibold text-slate-400 mb-1">
                    ساعات العمل المُوفّرة شهرياً
                  </div>
                  <div className="text-3xl font-extrabold text-sky-300 font-mono">
                    {hoursSavedPerMonth} <span className="text-sm font-bold">ساعة</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    في مطابقة الشيتات والرواتب والعهد
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-800/80 border border-slate-700">
                  <div className="text-xs font-semibold text-slate-400 mb-1">
                    مخالفات ساهر محمية من الضياع
                  </div>
                  <div className="text-3xl font-extrabold text-amber-300 font-mono">
                    {saherLeakageSaved.toLocaleString('en-US')}{' '}
                    <span className="text-sm font-bold">ر.س</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    عبر الربط الدقيق بمحاضر العهدة
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 8. PRICING PLANS SECTION                                            */}
      {/* =================================================================== */}
      <section id="pricing" className="py-20 lg:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">
              باقات مرنة تنمو مع حجم أسطولك
            </h2>
            <p className="text-slate-600 text-base mb-6">
              ابدأ بتجربة مجانية كاملة لكافة الوحدات دون الحاجة لبطاقة ائتمانية.
            </p>

            {/* Billing Toggle */}
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  billingCycle === 'annual'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                اشتراك سنوي (وفر 20%)
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                اشتراك شهري
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-6 items-stretch">
            {[
              {
                name: 'باقة النمو (Starter)',
                subtitle: 'للأساطيل الناشئة حتى 50 سائقاً',
                priceMonthly: 1490,
                priceAnnual: 1190,
                featured: false,
                cta: 'ابدأ التجربة المجانية',
                features: [
                  'حتى 50 سائقاً ومركبة نشطة',
                  'تطبيق السائق الميداني (Android / iOS)',
                  'فحص العهدة 360° وقفل Redlock',
                  'غرفة العمليات الحية والتتبع المباشر',
                  'دعم فني عبر البريد والواتساب',
                ],
              },
              {
                name: 'باقة الأعمال (Business)',
                subtitle: 'للشركات المتوسطة والنظام الهجين حتى 300 سائق',
                priceMonthly: 3490,
                priceAnnual: 2790,
                featured: true,
                cta: 'تأسيس نسخة الأعمال الآن',
                features: [
                  'حتى 300 سائقاً ومركبة + سماسرة 3PL',
                  'المعالجة الآلية لشيتات جاهز وهنقرستيشن وتويو',
                  'مركز مخالفات ساهر ونظام الاعتراضات FR-6.5',
                  'محرك رواتب حماية الأجور (WPS SIF File)',
                  'سجل قيود محاسبي غير قابل للتعديل + عزل RLS',
                  'دعم فني مخصص وتدريب مباشر للفريق',
                ],
              },
              {
                name: 'باقة المؤسسات (Enterprise)',
                subtitle: 'للأساطيل الكبرى والتكاملات الخاصة غير المحدودة',
                priceMonthly: 0,
                priceAnnual: 0,
                featured: false,
                cta: 'تواصل مع فريق المبيعات',
                features: [
                  'عدد غير محدود من السائقين والمركبات والفروع',
                  'ربط API مخصص مع أنظمة ERP وSAP وOracle',
                  'استضافة سحابية مخصصة داخل المملكة العربية السعودية',
                  'اتفاقية مستوى خدمة SLA بنسبة توفر 99.95%',
                  'مدير حساب مخصص على مدار الساعة 24/7',
                ],
              },
            ].map((plan) => {
              const price = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
              return (
                <div
                  key={plan.name}
                  data-dark-section={plan.featured ? 'true' : undefined}
                  className={`rounded-3xl p-8 flex flex-col justify-between transition-all ${
                    plan.featured
                      ? 'bg-slate-900 text-white border-2 border-blue-500 shadow-2xl shadow-blue-900/20 lg:-translate-y-2'
                      : 'bg-slate-50 text-slate-900 border border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xl font-extrabold">{plan.name}</h3>
                      {plan.featured && (
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-blue-600 text-white">
                          الأكثر طلباً
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs font-medium mb-6 ${
                        plan.featured ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {plan.subtitle}
                    </p>

                    <div className="mb-7 pb-6 border-b border-slate-200/20">
                      {price > 0 ? (
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-4xl font-extrabold font-mono">
                            {price.toLocaleString('en-US')}
                          </span>
                          <span
                            className={`text-sm font-bold ${
                              plan.featured ? 'text-blue-300' : 'text-slate-500'
                            }`}
                          >
                            ر.س / شهرياً
                          </span>
                        </div>
                      ) : (
                        <div className="text-3xl font-extrabold">تسعير مخصص</div>
                      )}
                    </div>

                    <ul className="space-y-3.5 mb-8">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-sm font-medium">
                          <span
                            className={`material-symbols-outlined text-[18px] mt-0.5 ${
                              plan.featured ? 'text-emerald-400' : 'text-blue-600'
                            }`}
                          >
                            check_circle
                          </span>
                          <span className={plan.featured ? 'text-slate-200' : 'text-slate-700'}>
                            {f}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={price > 0 ? '/register' : '#contact'}
                    className={`w-full py-3.5 rounded-xl text-center text-sm font-extrabold transition-all block ${
                      plan.featured
                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30'
                        : 'bg-slate-900 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 9. FAQ ACCORDION                                                    */}
      {/* =================================================================== */}
      <section id="faq" className="py-20 bg-[#F8FAFC] border-t border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">
              الأسئلة الشائعة
            </h2>
            <p className="text-slate-600 text-base">
              إجابات سريعة وواضحة حول الأمان، الامتثال السعودي، وسرعة تشغيل المنصة.
            </p>
          </div>

          <div className="space-y-3.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-5 text-right flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-base font-extrabold text-slate-900">{item.q}</span>
                    <span
                      className={`material-symbols-outlined text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180 text-blue-600' : ''
                      }`}
                    >
                      expand_more
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3.5">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 10. FINAL CTA & DEMO REQUEST SECTION                                */}
      {/* =================================================================== */}
      <section id="contact" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            data-dark-section="true"
            className="rounded-3xl bg-gradient-to-l from-blue-700 via-indigo-700 to-slate-900 p-8 sm:p-12 text-white shadow-2xl"
          >
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 leading-tight">
                  جاهز لنقل إدارة أسطولك إلى المستوى التالي؟
                </h2>
                <p className="text-blue-100 text-base mb-7 max-w-2xl leading-relaxed">
                  أسّس مساحة عمل شركتك المعزولة خلال ثوانٍ وجرّب غرفة العمليات الحية وتطبيق السائق
                  الميداني فوراً، أو اطلب جلسة عرض مباشرة مع فريقنا.
                </p>
                <div className="flex flex-wrap gap-3.5">
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-white text-blue-800 hover:bg-blue-50 font-extrabold text-sm sm:text-base shadow-lg transition-all"
                  >
                    <span className="material-symbols-outlined text-[20px]">add_business</span>
                    <span>تأسيس نسخة شركة جديدة</span>
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-sm sm:text-base transition-all"
                  >
                    <span className="material-symbols-outlined text-[20px]">login</span>
                    <span>دخول لنسخة مسجلة</span>
                  </Link>
                </div>
              </div>

              {/* Quick Demo Request Box */}
              <div className="lg:col-span-5">
                <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6">
                  {demoSubmitted ? (
                    <div className="text-center py-6">
                      <div className="w-14 h-14 rounded-full bg-emerald-500/25 text-emerald-300 flex items-center justify-center mx-auto mb-3">
                        <span className="material-symbols-outlined text-[32px]">verified</span>
                      </div>
                      <h3 className="text-lg font-extrabold mb-1">تم استلام طلبك بنجاح!</h3>
                      <p className="text-xs text-blue-100 mb-4">
                        سيتواصل معك مستشار الحلول اللوجستية لشركة «{demoCompany}» خلال ساعات العمل.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setDemoSubmitted(false);
                          setDemoCompany('');
                          setDemoPhone('');
                        }}
                        className="text-xs font-bold text-emerald-300 underline cursor-pointer"
                      >
                        إرسال طلب آخر
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleDemoSubmit} className="space-y-3.5">
                      <div className="text-sm font-extrabold mb-1">
                        اطلب عرضاً تعريفياً مباشراً لشركتك
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="اسم الشركة أو المؤسسة"
                        value={demoCompany}
                        onChange={(e) => setDemoCompany(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="رقم الجوال (مثال: 055xxxxxxx)"
                        value={demoPhone}
                        onChange={(e) => setDemoPhone(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
                      />
                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
                      >
                        حجز جلسة عرض مجانية
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* 11. CLEAN ENTERPRISE FOOTER                                         */}
      {/* =================================================================== */}
      <footer className="bg-slate-950 text-slate-400 py-12 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                <span className="material-symbols-outlined text-[22px]">local_shipping</span>
              </div>
              <div>
                <div className="text-base font-extrabold text-white">
                  أساطيل السحابية | Asateel Fleet ERP
                </div>
                <div className="text-xs text-slate-400">
                  الرياض، المملكة العربية السعودية — منصة إدارة الأساطيل الموحدة
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-sm font-semibold">
              <Link href="/login" className="hover:text-white transition-colors">
                تسجيل الدخول
              </Link>
              <Link href="/register" className="hover:text-white transition-colors">
                تأسيس شركة جديدة
              </Link>
              <Link href="/live-ops" className="hover:text-white transition-colors">
                لوحة التحكم
              </Link>
              <button
                type="button"
                onClick={() => {
                  setActiveVideo('complete');
                  setVideoModalOpen(true);
                }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                فيديو الشرح الكامل
              </button>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} منظومة أساطيل السحابية. جميع الحقوق محفوظة.</span>
            <span>متوافق مع الهيئة العامة للنقل TGA (وصل) ونظام حماية الأجور WPS</span>
          </div>
        </div>
      </footer>

      {/* =================================================================== */}
      {/* 12. CINEMA VIDEO EXPLAINER MODAL (3 NARRATED FULL HD VIDEOS)        */}
      {/* =================================================================== */}
      {videoModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setVideoModalOpen(false)}
        >
          <div
            className="w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-blue-400 text-[24px]">
                  smart_display
                </span>
                <div>
                  <div className="text-sm sm:text-base font-extrabold text-white">
                    الشرح التفاعلي الصوتي لمنظومة أساطيل
                  </div>
                  <div className="text-xs text-slate-400">{currentVideo.desc}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVideoModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
                aria-label="إغلاق"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Video Switcher Tabs */}
            <div className="px-6 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap gap-2">
              {(Object.keys(VIDEO_OPTIONS) as VideoTabKey[]).map((vk) => {
                const vo = VIDEO_OPTIONS[vk];
                const isSel = activeVideo === vk;
                return (
                  <button
                    key={vk}
                    type="button"
                    onClick={() => setActiveVideo(vk)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isSel
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <span>{vo.label}</span>
                    <span className="px-1.5 py-0.5 rounded bg-black/25 font-mono text-[10px]">
                      {vo.duration}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* HTML5 Full HD Video Player */}
            <div className="bg-black aspect-video w-full">
              <video
                key={currentVideo.src}
                src={currentVideo.src}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
