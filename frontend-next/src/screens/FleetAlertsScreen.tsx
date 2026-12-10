// Pure Next.js 15 TypeScript Screen Module: FleetAlertsScreen (fleet-alerts)
export const FleetAlertsScreenData = {
  slug: "fleet-alerts",
  componentName: "FleetAlertsScreen",
  bodyHtml: `<aside class="fixed right-0 top-0 h-full w-72 bg-surface-sidebar text-on-primary z-50 flex flex-col justify-between overflow-y-auto shadow-2xl">
  <div class="flex flex-col">
    <div class="p-space-lg flex items-center justify-between border-b border-surface-sidebar/50">
      <div class="flex items-center gap-space-sm">
        <div class="w-10 h-10 rounded-xl bg-primary-container p-space-xs flex items-center justify-center">
          <span class="material-symbols-outlined text-secondary-container text-2xl">local_shipping</span>
        </div>
        <div>
          <div class="font-headline-sm text-headline-sm text-surface font-bold tracking-tight">أساطيل | Asateel ERP</div>
          <div class="flex items-center gap-space-xs mt-0.5">
            <span class="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
            <span class="font-label-sm text-label-sm text-secondary-fixed-dim uppercase tracking-wider font-semibold">Enterprise Hub</span>
          </div>
        </div>
      </div>
    </div>
    <nav class="flex flex-col gap-y-6 px-space-md py-space-lg" data-active-classes="bg-primary-container text-surface-container font-semibold shadow-sm">
      <div class="flex flex-col gap-y-1.5">
        <div class="px-space-sm pb-1 font-label-sm text-label-sm text-status-neutral/70 uppercase tracking-wider font-bold">العمليات الميدانية</div>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="live-ops" href="/live-ops">
          <span class="material-symbols-outlined text-xl">monitoring</span>
          <span class="font-body-md text-body-md">المؤشرات المباشرة</span>
        </a>
        <a aria-current="page" class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-colors bg-primary-container text-surface-container font-semibold shadow-sm" data-path="fleet-alerts" href="/fleet-alerts">
          <span class="material-symbols-outlined text-xl text-rose-600">emergency</span>
          <span class="font-body-md text-body-md">مركز الطوارئ والتنبيهات</span>
          <span class="mr-auto px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">4 عاجل</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="sheet-processing" href="/sheet-processing">
          <span class="material-symbols-outlined text-xl">receipt_long</span>
          <span class="font-body-md text-body-md">طوابير الشيتات</span>
        </a>
      </div>
      <div class="flex flex-col gap-y-1.5">
        <div class="px-space-sm pb-1 font-label-sm text-label-sm text-status-neutral/70 uppercase tracking-wider font-bold">قنوات الأسطول وسماسرة 3PL</div>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="partners-directory" href="/partners-directory">
          <span class="material-symbols-outlined text-xl">handshake</span>
          <span class="font-body-md text-body-md">الأسطول الخاص وسماسرة 3PL</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="contracts-pricing" href="/contracts-pricing">
          <span class="material-symbols-outlined text-xl">request_quote</span>
          <span class="font-body-md text-body-md">تكوين العقود والتسعير</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="sheet-mapping" href="/sheet-mapping">
          <span class="material-symbols-outlined text-xl">sync_alt</span>
          <span class="font-body-md text-body-md">مطابقة الشيتات</span>
        </a>
      </div>
      <div class="flex flex-col gap-y-1.5">
        <div class="px-space-sm pb-1 font-label-sm text-label-sm text-status-neutral/70 uppercase tracking-wider font-bold">الكوادر والامتثال</div>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="drivers-affairs" href="/drivers-affairs">
          <span class="material-symbols-outlined text-xl">badge</span>
          <span class="font-body-md text-body-md">شؤون السائقين</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="driver-profiles" href="/driver-profiles">
          <span class="material-symbols-outlined text-xl">assignment_ind</span>
          <span class="font-body-md text-body-md">ملفات السائقين ونماذج التشغيل</span>
        </a>
      </div>
      <div class="flex flex-col gap-y-1.5">
        <div class="px-space-sm pb-1 font-label-sm text-label-sm text-status-neutral/70 uppercase tracking-wider font-bold">إدارة الأسطول والأصول</div>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="fleet-vehicles" href="/fleet-vehicles">
          <span class="material-symbols-outlined text-xl">directions_car</span>
          <span class="font-body-md text-body-md">سجل المركبات</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="custody-inspections" href="/custody-inspections">
          <span class="material-symbols-outlined text-xl">fact_check</span>
          <span class="font-body-md text-body-md">فحص العهدة الميداني</span>
        </a>
      </div>
      <div class="flex flex-col gap-y-1.5">
        <div class="px-space-sm pb-1 font-label-sm text-label-sm text-status-neutral/70 uppercase tracking-wider font-bold">الشؤون المالية والرقابة</div>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="traffic-violations" href="/traffic-violations">
          <span class="material-symbols-outlined text-xl">warning</span>
          <span class="font-body-md text-body-md">المخالفات المرورية</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="payroll-wps" href="/payroll-wps">
          <span class="material-symbols-outlined text-xl">payments</span>
          <span class="font-body-md text-body-md">مسيرات الرواتب (WPS)</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="ledger-audit" href="/ledger-audit">
          <span class="material-symbols-outlined text-xl">account_balance</span>
          <span class="font-body-md text-body-md">سجل القيود والتدقيق</span>
        </a>
      </div>
    </nav>
  </div>
  <div class="p-space-md border-t border-surface-sidebar/50 bg-primary-container/30">
    <div class="flex items-center justify-between mb-2">
      <div class="flex items-center gap-2">
        <span class="w-2.5 h-2.5 rounded-full bg-status-success animate-ping"></span>
        <span class="font-label-md text-label-md text-surface font-semibold">الاتصال الحي 24ms</span>
      </div>
      <span class="font-label-sm text-label-sm text-status-success bg-status-success/10 px-2 py-0.5 rounded">نشط</span>
    </div>
    <div class="flex items-center justify-between text-status-neutral font-label-sm text-label-sm pt-2 border-t border-surface-sidebar/30">
      <span>امتثال الهيئة TGA</span>
      <span class="text-status-success font-semibold">100% متوافق</span>
    </div>
    <div class="flex items-center justify-between text-status-neutral font-label-sm text-label-sm mt-1">
      <span>نظام حماية الأجور WPS</span>
      <span class="text-status-success font-semibold">موثق</span>
    </div>
  </div>
</aside>

<div class="pr-72">
  <header class="fixed top-0 left-0 right-72 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.03)] z-40 flex items-center justify-between px-6 gap-4">
    <div id="headerWorkspaceMount" class="flex items-center shrink-0 min-w-[200px]"></div>
    <div class="header-search-wrapper flex-1 max-w-2xl relative">
      <span class="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg pointer-events-none">search</span>
      <input class="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-800 placeholder:text-slate-400 rounded-xl pr-10 pl-12 py-2 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-xs transition-all shadow-2xs" placeholder="بحث شامل في التنبيهات: رقم البلاغ، السائق، المركبة، رقم الطلب..." type="text"/>
      <kbd class="absolute left-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded shadow-2xs pointer-events-none">⌘K</kbd>
    </div>
    <div class="flex items-center gap-3 shrink-0">
      <button class="relative p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer" title="التنبيهات الميدانية">
        <span class="material-symbols-outlined text-xl">notifications</span>
        <span class="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
      </button>
      <div class="h-5 w-px bg-slate-200"></div>
      <div class="flex items-center gap-2.5">
        <div class="relative flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs ring-2 ring-slate-200 select-none">
          ف.س
          <span class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white"></span>
        </div>
        <div class="hidden md:block text-right">
          <div class="font-headline-sm text-xs text-slate-900 font-bold leading-tight">م. فهد السديري</div>
          <div class="font-label-sm text-[11px] text-slate-500">مدير العمليات المركزية</div>
        </div>
      </div>
    </div>
  </header>

  <main class="w-full min-h-screen bg-surface-canvas">
    <!-- Sub-Header & Alerts Command Bar -->
    <div class="px-6 py-2.5 bg-white border-b border-slate-200/80 flex flex-nowrap overflow-x-auto no-scrollbar items-center justify-between gap-3 relative shadow-2xs">
      <div class="flex items-center gap-3 shrink min-w-0 flex-nowrap">
        <a href="/live-ops" class="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center" title="الرجوع إلى الخريطة المباشرة">
          <span class="material-symbols-outlined text-xl">arrow_forward</span>
        </a>
        <div class="h-4 w-px bg-slate-200"></div>
        <div class="flex items-center gap-2 shrink min-w-0">
          <div class="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <span class="material-symbols-outlined text-base">emergency</span>
          </div>
          <h1 class="text-base font-extrabold text-slate-900 tracking-tight truncate whitespace-nowrap">مركز قيادة الطوارئ والتنبيهات الميدانية (Fleet Incident Center)</h1>
        </div>
        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
          <span class="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
          <span>4 حالات حرجة نشطة</span>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
        <button onclick="window.asateelToast('تحديث التنبيهات', 'تم فحص أجهزة التتبع والربط الميداني بنجاح', 'success')" class="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-slate-500">sync</span>
          <span>تحديث فوري</span>
        </button>
        <button onclick="window.asateelToast('تصدير التقرير', 'تم تصدير سجل البلاغات إلى ملف Excel', 'info')" class="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-slate-500">download</span>
          <span>تصدير البلاغات</span>
        </button>
        <button onclick="window.asateelToast('غرفة الطوارئ', 'تم إشعار مسؤولي العمليات ومساعدي 3PL بالمباشرة الفورية', 'warning')" class="flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold transition-all shadow-xs cursor-pointer">
          <span class="material-symbols-outlined text-sm">notification_important</span>
          <span>إطلاق بروتوكول أزمة +</span>
        </button>
      </div>
    </div>

    <!-- Main Canvas Content -->
    <div class="px-6 py-4 flex flex-col gap-4">
      <!-- Top 4 Summary Metric Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">حالات طارئة قصوى (P1)</div>
            <div class="text-2xl font-black text-rose-600 mt-1">2 <span class="text-xs font-normal text-slate-400">حالات</span></div>
            <div class="text-[11px] text-rose-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">warning</span>
              <span>تصادم وتأخير حاد</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">crisis_alert</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">تجاوزات النطاق (Geofence)</div>
            <div class="text-2xl font-black text-amber-600 mt-1">1 <span class="text-xs font-normal text-slate-400">مركبة</span></div>
            <div class="text-[11px] text-amber-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">near_me_disabled</span>
              <span>قطاع الدرعية</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">share_location</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">انقطاع إشارة التتبع (GPS Offline)</div>
            <div class="text-2xl font-black text-slate-800 mt-1">1 <span class="text-xs font-normal text-slate-400">مركبة</span></div>
            <div class="text-[11px] text-slate-500 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">signal_disconnected</span>
              <span>أكثر من 10 دقائق</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">wifi_off</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">متوسط وقت المعالجة (MTTR)</div>
            <div class="text-2xl font-black text-emerald-600 mt-1">4.2 <span class="text-xs font-normal text-slate-400">دقيقة</span></div>
            <div class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">check_circle</span>
              <span>ضمن المعيار القياسي</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">timer</span>
          </div>
        </div>
      </div>

      <!-- Incident Filters Bar -->
      <div class="bg-white p-3 rounded-xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-1.5 flex-wrap">
          <button class="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-xs shadow-2xs">الكل (32)</button>
          <button class="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors">حرجة جداً (4)</button>
          <button class="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors">تأخيرات SLA (12)</button>
          <button class="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors">نطاق جغرافي Geofence (8)</button>
          <button class="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors">سماسرة 3PL (15)</button>
          <button class="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors">محلولة ومغلقة (28)</button>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs text-slate-500 font-medium">ترتيب حسب:</span>
          <select class="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-semibold focus:outline-none">
            <option>الأعلى خطورة أولاً</option>
            <option>الأحدث زمناً</option>
            <option>أعلى تأخير بالدقائق</option>
          </select>
        </div>
      </div>

      <!-- Main Detailed 2-Column Grid: Incidents List (Col 7) & Incident Telemetry Inspector (Col 5) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <!-- Incidents List Column (Span 7) -->
        <div class="lg:col-span-7 flex flex-col gap-3">
          <!-- Card 1: Critical SLA Delay -->
          <div class="bg-white rounded-xl border-2 border-rose-500/40 p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
            <div class="absolute top-0 right-0 left-0 h-1 bg-rose-500"></div>
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
                <span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-black border border-rose-200">حالة طارئة P1</span>
                <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-mono font-bold">INC-901</span>
                <span class="text-xs text-slate-400">• منذ دقيقتين</span>
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 font-bold text-xs border border-rose-200">تأخير +18 دقيقة</span>
            </div>

            <h3 class="text-sm font-bold text-slate-900 mt-2">تجاوز الحد الأقصى لوقت التوصيل SLA — طلب جاهز للتسليم متوقف</h3>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">
              المركبة متوقفة في شارع الأمير محمد بن سعد (حي العقيق) بدون حركة لأكثر من 14 دقيقة بينما العميل ينتظر الاستلام.
            </p>

            <div class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
              <div>
                <span class="text-slate-400 block text-[10px]">السائق المسؤول</span>
                <span class="font-bold text-slate-800">طارق منصور الزهراني</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">القناة / المشغل</span>
                <span class="font-bold text-amber-700">سمسار: ركائز 3PL</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">رقم الشحنة</span>
                <span class="font-bold font-mono text-blue-600">ORD-88714</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">المركبة واللوحة</span>
                <span class="font-bold text-slate-800">أكسنت (ب س ر 1104)</span>
              </div>
            </div>

            <div class="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <div class="flex items-center gap-1.5">
                <button onclick="window.asateelToast('إعادة إسناد فوري', 'تم تحويل الطلب ORD-88714 لأقرب سائق (عبدالله الشهري - 600م)', 'success')" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm">flash_on</span>
                  <span>إعادة إسناد فوري لمركبة قريبة</span>
                </button>
                <button onclick="window.asateelToast('اتصال بالسائق', 'جاري طلب الرقم المباشر: 0501239871', 'info')" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm text-slate-500">call</span>
                  <span>اتصال بالسائق</span>
                </button>
              </div>
              <button onclick="window.asateelToast('مبررة', 'تم حفظ التبرير كازدحام مروري موثق', 'info')" class="text-xs text-slate-500 hover:text-slate-800 font-semibold hover:underline">
                إغلاق كحالة مبررة
              </button>
            </div>
          </div>

          <!-- Card 2: Crash Sensor Alert -->
          <div class="bg-white rounded-xl border border-rose-300 p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
            <div class="absolute top-0 right-0 left-0 h-1 bg-rose-600"></div>
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
                <span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-black border border-rose-200">حادث / تصادم</span>
                <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-mono font-bold">INC-902</span>
                <span class="text-xs text-slate-400">• منذ 11 دقيقة</span>
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200">G-Force 3.8G</span>
            </div>

            <h3 class="text-sm font-bold text-slate-900 mt-2">إنذار تباعد وتوقف مفاجئ حاد (Crash Telemetry)</h3>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">
              حساس التسارع للمركبة سجل تباطؤاً حاداً ومفاجئاً على مخرج 10 بالدائري الشرقي. تم تفعيل تنبيه الطوارئ لسلامة السائق.
            </p>

            <div class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
              <div>
                <span class="text-slate-400 block text-[10px]">السائق المسؤول</span>
                <span class="font-bold text-slate-800">فهد العتيبي</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">القناة / المشغل</span>
                <span class="font-bold text-emerald-700">أسطول خاص - الرياض</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">الموقع</span>
                <span class="font-bold text-slate-800">الدائري الشرقي مخرج 10</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">المركبة</span>
                <span class="font-bold text-slate-800">هايلوكس (ح ص ط 9021)</span>
              </div>
            </div>

            <div class="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <div class="flex items-center gap-1.5">
                <button onclick="window.asateelToast('بروتوكول نجم', 'تم فتح بلاغ حادث وإشعار مساندة نجم والمرور', 'error')" class="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm">emergency_home</span>
                  <span>بدء بروتوكول طوارئ نجم والمرور</span>
                </button>
                <button onclick="window.asateelToast('طلب إسعاف', 'تم توجيه اتصال الطوارئ الميداني 997', 'warning')" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm text-slate-500">call</span>
                  <span>اتصال بالسائق 0559981244</span>
                </button>
              </div>
              <span class="text-xs text-rose-600 font-bold">بث إشارة حي</span>
            </div>
          </div>

          <!-- Card 3: Geofence Breach -->
          <div class="bg-white rounded-xl border border-amber-300 p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
            <div class="absolute top-0 right-0 left-0 h-1 bg-amber-500"></div>
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
                <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-black border border-amber-200">خروج عن النطاق</span>
                <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-mono font-bold">INC-903</span>
                <span class="text-xs text-slate-400">• منذ 6 دقائق</span>
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-xs border border-amber-200">خارج القطاع +4.8 كم</span>
            </div>

            <h3 class="text-sm font-bold text-slate-900 mt-2">خروج المركبة عن النطاق الجغرافي المعتمد (Geofence Breach)</h3>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">
              تجاوزت المركبة حدود قطاع الدرعية باتجاه صلبوخ بمسافة 4.8 كم دون وجود أمر تسليم نشط على التطبيق.
            </p>

            <div class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
              <div>
                <span class="text-slate-400 block text-[10px]">السائق المسؤول</span>
                <span class="font-bold text-slate-800">محمد إقبال خان</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">القناة / السمسار</span>
                <span class="font-bold text-amber-700">سمسار: البيرق 3PL</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">المركبة</span>
                <span class="font-bold text-slate-800">فان شفروليه (ق ن ل 3310)</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">السرعة الحالية</span>
                <span class="font-bold text-slate-800">72 كم/س</span>
              </div>
            </div>

            <div class="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <div class="flex items-center gap-1.5">
                <button onclick="window.asateelToast('تنبيه السائق', 'تم إرسال إشعار صوتي فوري على تطبيق السائق للعودة للمسار', 'info')" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm">notifications_active</span>
                  <span>إرسال إنذار فوري لشاشة السائق</span>
                </button>
                <button onclick="window.asateelToast('تجميد الحساب', 'تم إيقاف إسناد الطلبات لحين مراجعة المشرف', 'warning')" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm text-slate-500">lock</span>
                  <span>تجميد مؤقت</span>
                </button>
              </div>
              <span class="text-xs text-amber-700 font-semibold">تحديث كل 3 ثوانٍ</span>
            </div>
          </div>

          <!-- Card 4: GPS Telemetry Loss -->
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
            <div class="absolute top-0 right-0 left-0 h-1 bg-slate-400"></div>
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
                <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-black border border-slate-200">فقدان إشارة GPS</span>
                <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-mono font-bold">INC-904</span>
                <span class="text-xs text-slate-400">• منذ 14 دقيقة</span>
              </div>
              <span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold text-xs border border-slate-200">غير متصل</span>
            </div>

            <h3 class="text-sm font-bold text-slate-900 mt-2">انقطاع بث الإشارة اللحظية لجهاز التتبع بالمركبة</h3>
            <p class="text-xs text-slate-600 mt-1 leading-relaxed">
              انقطع اتصال GPS بمركبة كيا بيجاس (ع ط س 7712) منذ 14 دقيقة في حي العليا مع وجود طلب جاري التسليم.
            </p>

            <div class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
              <div>
                <span class="text-slate-400 block text-[10px]">السائق المسؤول</span>
                <span class="font-bold text-slate-800">سعد ناصر القحطاني</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">القناة / السمسار</span>
                <span class="font-bold text-amber-700">سمسار: ركائز 3PL</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">آخر موقع موثق</span>
                <span class="font-bold text-slate-800">طريق العروبة - العليا</span>
              </div>
              <div>
                <span class="text-slate-400 block text-[10px]">شحنة جارية</span>
                <span class="font-bold font-mono text-blue-600">ORD-91102</span>
              </div>
            </div>

            <div class="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
              <div class="flex items-center gap-1.5">
                <button onclick="window.asateelToast('تحقق SMS', 'تم إرسال رابط تأكيد الموقع عبر الرسائل القصيرة', 'info')" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm">sms</span>
                  <span>إرسال SMS تحقق الموقع</span>
                </button>
                <button onclick="window.asateelToast('استعلام LBS', 'جاري جلب إحداثيات أقرب برج اتصالات للمركبة', 'info')" class="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm text-slate-500">cell_tower</span>
                  <span>تحديد موقع بديل عبر البرج LBS</span>
                </button>
              </div>
              <span class="text-xs text-slate-400 font-semibold">بطارية الجهاز 12%</span>
            </div>
          </div>
        </div>

        <!-- Incident Telemetry & Action Inspector (Span 5) -->
        <div class="lg:col-span-5 flex flex-col gap-3">
          <!-- Live Telemetry Radar Preview Box -->
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col gap-3">
            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-blue-600">radar</span>
                <h3 class="text-xs font-bold text-slate-900">الموقع الجغرافي الميداني للحادث المحدد (INC-901)</h3>
              </div>
              <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">إحداثيات دقيقة 1.2m</span>
            </div>

            <!-- Mini Static Map Preview Container -->
            <div class="relative w-full h-48 bg-slate-100 rounded-xl overflow-hidden border border-slate-200 select-none">
              <div class="absolute inset-0 w-full h-full opacity-85 bg-cover bg-center" style="background-image: url('https://lh3.googleusercontent.com/aida-public/AB6AXuADwNO_3OGf6HaJqV74HknEw2galpdSByBF8_ijO0FuA1Nx3qqNW3Nv6-TM-aO_4fWcRXrrr14GaDwgS7qf65wkwhmwm4WnQbER6m2U8SO8hI59npMn3cj8P_q7xHt587Gx7cou0JWIUbix4vu7PiHMesjEg4asWxFY5RQDNFEVvR5xGd-zqncs7hjlp7bdHPtoxCxU2iWKV_E0zVotIgLa8DfoBlOirDA4eSykCVkmP4SReYKBfBbx-w');"></div>
              
              <!-- Target Incident Pin -->
              <div class="absolute top-[45%] right-[50%] flex items-center justify-center">
                <span class="w-8 h-8 rounded-full bg-rose-500/30 animate-ping absolute"></span>
                <div class="w-7 h-7 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg border-2 border-white ring-2 ring-rose-500/40">
                  <span class="material-symbols-outlined text-sm">warning</span>
                </div>
              </div>

              <!-- Nearby Driver Pin available for Re-dispatch -->
              <div class="absolute top-[35%] right-[38%] flex items-center justify-center">
                <div class="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md border-2 border-white">
                  <span class="material-symbols-outlined text-xs">directions_car</span>
                </div>
                <div class="absolute -bottom-6 whitespace-nowrap bg-white text-slate-800 text-[10px] px-1.5 py-0.5 rounded font-bold shadow border border-slate-200">
                  متاح للإسناد (600م)
                </div>
              </div>

              <div class="absolute bottom-2 right-2 bg-white/95 backdrop-blur px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-800 border border-slate-200 shadow-2xs">
                حي العقيق • شارع الأمير محمد بن سعد
              </div>
            </div>

            <!-- Smart Intervention Form -->
            <div class="space-y-2.5 pt-1">
              <label class="block text-xs font-bold text-slate-700">الإجراء الميداني الفوري الموصى به بواسطة الذكاء الاصطناعي:</label>
              <div class="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
                <div class="flex items-center gap-2 text-xs font-bold text-blue-900">
                  <span class="material-symbols-outlined text-blue-600 text-base">auto_fix_high</span>
                  <span>إعادة توجيه الطلب ORD-88714 فورياً</span>
                </div>
                <p class="text-[11px] text-blue-800 leading-relaxed">
                  السائق طارق الزهراني متوقف منذ 14 دقيقة. يوجد سائق أسطول خاص متاح (عبدالله الشهري) على مسافة 600 متر يمكنه تسليم الطلب في 7 دقائق والحفاظ على تقييم SLA.
                </p>
                <button onclick="window.asateelToast('تم الإسناد بنجاح', 'تم سحب الطلب وتوجيهه للسائق عبدالله الشهري فورياً', 'success')" class="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-2xs">
                  اعتماد إعادة الإسناد الذكي الآن
                </button>
              </div>
            </div>
          </div>

          <!-- Incident Activity Audit Log -->
          <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col gap-3">
            <h3 class="text-xs font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center justify-between">
              <span>سجل الإجراءات والتدخلات الميدانية (Audit Trail)</span>
              <span class="text-[10px] text-slate-400">تحديث لحظي</span>
            </h3>
            <div class="space-y-3 text-xs">
              <div class="flex items-start gap-2.5">
                <div class="w-2 h-2 rounded-full bg-blue-600 mt-1 shrink-0"></div>
                <div>
                  <div class="font-bold text-slate-800">تم رصد توقف المركبة (ب س ر 1104)</div>
                  <div class="text-[11px] text-slate-500">نظام المراقبة الآلي • منذ دقيقتين</div>
                </div>
              </div>
              <div class="flex items-start gap-2.5">
                <div class="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0"></div>
                <div>
                  <div class="font-bold text-slate-800">إشعار إنذار تسارع G-Force (INC-902)</div>
                  <div class="text-[11px] text-slate-500">حساس المركبة CanBus • منذ 11 دقيقة</div>
                </div>
              </div>
              <div class="flex items-start gap-2.5">
                <div class="w-2 h-2 rounded-full bg-emerald-500 mt-1 shrink-0"></div>
                <div>
                  <div class="font-bold text-slate-800">تم حل وإغلاق بلاغ تأخير (INC-898) بنجاح</div>
                  <div class="text-[11px] text-slate-500">م. فهد السديري • منذ 24 دقيقة</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</div>
`,
  inlineScripts: [],
};
