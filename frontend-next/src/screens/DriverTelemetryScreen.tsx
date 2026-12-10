// Pure Next.js 15 TypeScript Screen Module: DriverTelemetryScreen (driver-telemetry)
export const DriverTelemetryScreenData = {
  slug: "driver-telemetry",
  componentName: "DriverTelemetryScreen",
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
        <a aria-current="page" class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-colors bg-primary-container text-surface-container font-semibold shadow-sm" data-path="driver-telemetry" href="/driver-telemetry">
          <span class="material-symbols-outlined text-xl text-blue-600">satellite_alt</span>
          <span class="font-body-md text-body-md">التتبع والتيليمتري اللحظي</span>
          <span class="mr-auto px-1.5 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold">بث حي</span>
        </a>
        <a class="flex items-center justify-start gap-2.5 gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="fleet-alerts" href="/fleet-alerts">
          <div class="flex items-center gap-space-sm">
            <span class="material-symbols-outlined text-xl text-rose-600">crisis_alert</span>
            <span class="font-body-md text-body-md">مركز الطوارئ والتنبيهات</span>
          </div>
          <span class="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">4 عاجل</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="sheet-processing" href="/sheet-processing">
          <span class="material-symbols-outlined text-xl">receipt_long</span>
          <span class="font-body-md text-body-md">طوابير الشيتات</span>
        </a>
      </div>
      <div class="flex flex-col gap-y-1.5">
        <div class="px-space-sm pb-1 font-label-sm text-label-sm text-status-neutral/70 uppercase tracking-wider font-bold">إدارة الشركاء والمنصات</div>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="partners-directory" href="/partners-directory">
          <span class="material-symbols-outlined text-xl">handshake</span>
          <span class="font-body-md text-body-md">دليل الشركاء</span>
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
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="fleet-vehicles" href="/fleet-vehicles">
          <span class="material-symbols-outlined text-xl">local_taxi</span>
          <span class="font-body-md text-body-md">أسطول المركبات</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="custody-inspections" href="/custody-inspections">
          <span class="material-symbols-outlined text-xl">fact_check</span>
          <span class="font-body-md text-body-md">جلسات الفحص والعهدة</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="traffic-violations" href="/traffic-violations">
          <span class="material-symbols-outlined text-xl">gavel</span>
          <span class="font-body-md text-body-md">إدارة المخالفات والاعتراضات</span>
        </a>
        <a class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg text-status-neutral hover:bg-primary-container/60 hover:text-surface transition-colors" data-path="payroll-wps" href="/payroll-wps">
          <span class="material-symbols-outlined text-xl">payments</span>
          <span class="font-body-md text-body-md">الرواتب ومطابقة WPS</span>
        </a>
      </div>
    </nav>
  </div>
  <div class="p-space-md border-t border-surface-sidebar/50 bg-primary-container/30">
    <div class="flex items-center gap-3">
      <div class="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-on-primary font-bold text-xs">أ.س</div>
      <div class="flex flex-col flex-1">
        <span class="text-xs font-bold text-on-surface">إدارة الحركة والعمليات</span>
        <span class="text-[10px] text-status-neutral">مركز القيادة الميدانية</span>
      </div>
    </div>
  </div>
</aside>

<div class="pr-72">
  <!-- Top Navigation Header (Proper mount spacing to avoid any tenant pill overlap) -->
  <header class="fixed top-0 left-0 right-72 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_3px_rgba(0,0,0,0.03)] z-40 flex items-center justify-between px-6 gap-4">
    <div id="headerWorkspaceMount" class="flex items-center shrink-0 min-w-[220px]"></div>

    <div class="header-search-wrapper flex-1 max-w-xl relative">
      <span class="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg pointer-events-none">search</span>
      <input id="globalDriverSearchInput" oninput="window.onDriverFilterSearch(this.value)" class="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-800 placeholder:text-slate-400 rounded-xl pr-10 pl-12 py-2 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-xs transition-all shadow-2xs" placeholder="بحث فوري في السائقين: الاسم، رقم الإقامة، لوحة المركبة، أو كود السائق..." type="text"/>
      <kbd class="absolute left-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded">ESC</kbd>
    </div>

    <div class="flex items-center gap-3">
      <!-- Live Heartbeat Status Badge -->
      <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
        <span id="liveFeedStatus">بث تليمتري حي (15 ثانية)</span>
      </div>

      <a href="http://localhost:8080" target="_blank" class="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors">
        <span class="material-symbols-outlined text-sm">smartphone</span>
        <span>تطبيق فلاتر</span>
      </a>
    </div>
  </header>

  <!-- Main Page Content -->
  <main class="w-full min-h-screen bg-slate-50/70 pt-20 p-6 space-y-6">

    <!-- Sub-Header Command Bar -->
    <div class="px-5 py-3.5 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3 min-w-0">
        <a href="/live-ops" class="w-9 h-9 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80 transition-colors flex items-center justify-center shrink-0" title="الرجوع إلى الخريطة المباشرة">
          <span class="material-symbols-outlined text-lg">arrow_forward</span>
        </a>
        <div class="min-w-0">
          <h1 class="text-sm sm:text-base font-extrabold text-slate-900 flex flex-wrap items-center gap-2">
            <span>مركز التتبع اللحظي وسجل شفتات السائقين</span>
            <span class="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold font-mono" id="activeDriverCodeBadge">—</span>
            <span class="text-xs font-bold text-slate-600" id="activeDriverNamePill"></span>
          </h1>
          <p class="text-[11.5px] text-slate-500 mt-0.5">رصد مباشر لحساسات الهاتف، شحن البطارية، السرعة اللحظية، وسجل الورديات والانتقال السريع بين مئات السائقين</p>
        </div>
      </div>

      <div class="flex items-center gap-2.5 shrink-0">
        <select id="telemetryDriverSelect" onchange="window.onTelemetryDriverChange(this.value)" class="hidden"></select>
        <button id="toggleDirectoryPanelBtn" type="button" onclick="window.toggleTelemetryDirectoryPanel()" class="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer transition-all">
          <span class="material-symbols-outlined text-base">groups</span>
          <span>دليل السائقين والفلاتر</span>
          <span id="dirPanelChevron" class="material-symbols-outlined text-base transition-transform">expand_less</span>
        </button>
      </div>
    </div>

    <!-- Enterprise Scalable Driver Directory & Filter Console (Supports 100s - 1,000s of Drivers) -->
    <div id="telemetryDirectoryCard" class="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      <!-- Top Bar: Title + Quick Status Segmented Tabs + Controls -->
      <div class="px-5 py-3.5 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2 text-xs font-extrabold text-slate-900">
            <span class="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
              <span class="material-symbols-outlined text-base">manage_search</span>
            </span>
            <span>دليل وفلاتر السائقين</span>
          </div>

          <!-- Quick Status Segmented Pills -->
          <div class="inline-flex items-center bg-white p-1 rounded-xl border border-slate-200/90 shadow-2xs text-[11px] font-bold">
            <button type="button" data-dir-status="ALL" onclick="window.setDirectoryStatusTab('ALL')" class="dir-status-tab px-3 py-1 rounded-lg bg-blue-600 text-white transition-all cursor-pointer">
              الكل (<span id="dirCountAll">0</span>)
            </button>
            <button type="button" data-dir-status="ONLINE" onclick="window.setDirectoryStatusTab('ONLINE')" class="dir-status-tab px-3 py-1 rounded-lg text-slate-600 hover:text-slate-900 transition-all cursor-pointer flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>متصل (<span id="dirCountOnline">0</span>)</span>
            </button>
            <button type="button" data-dir-status="OFFLINE" onclick="window.setDirectoryStatusTab('OFFLINE')" class="dir-status-tab px-3 py-1 rounded-lg text-slate-600 hover:text-slate-900 transition-all cursor-pointer flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
              <span>غير متصل (<span id="dirCountOffline">0</span>)</span>
            </button>
            <button type="button" data-dir-status="LOW_BATT" onclick="window.setDirectoryStatusTab('LOW_BATT')" class="dir-status-tab px-3 py-1 rounded-lg text-slate-600 hover:text-slate-900 transition-all cursor-pointer flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
              <span>بطارية منخفضة (<span id="dirCountLowBatt">0</span>)</span>
            </button>
          </div>
        </div>

        <div class="flex items-center gap-2 text-[11px]">
          <span class="font-bold text-slate-500" id="driversDirectoryCount">جاري التحميل...</span>
          <button type="button" onclick="window.resetTelemetryDirectoryFilters()" class="h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-bold inline-flex items-center gap-1 cursor-pointer transition-colors" title="إعادة ضبط جميع الفلاتر">
            <span class="material-symbols-outlined text-sm">restart_alt</span>
            <span>إعادة ضبط</span>
          </button>
        </div>
      </div>

      <!-- Unified Aligned 12-Col Filter Controls Row -->
      <div class="px-5 py-3 border-b border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3 items-center bg-white">
        <!-- Search (6 cols) -->
        <div class="relative md:col-span-6">
          <span class="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg pointer-events-none">search</span>
          <input id="driverSearchBox" oninput="window.onDirectorySearch(this.value)" type="text" placeholder="ابحث بالاسم، كود السائق (#DRV)، رقم الهوية، الجوال، أو لوحة المركبة..." class="w-full h-10 pr-10 pl-9 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 transition-all"/>
          <button id="clearDirSearchBtn" type="button" onclick="window.clearDirectorySearch()" class="hidden absolute left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 flex items-center justify-center cursor-pointer">
            <span class="material-symbols-outlined text-xs">close</span>
          </button>
        </div>

        <!-- Dynamic Sector / Channel Filter (3 cols) -->
        <div class="md:col-span-3">
          <select id="directoryPlatformFilter" onchange="window.onDirectoryFilterChange()" class="w-full h-10 px-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer transition-all">
            <option value="ALL">كل القطاعات والقنوات</option>
          </select>
        </div>

        <!-- Sort + Hidden Legacy Status Select (3 cols) -->
        <div class="md:col-span-3 flex items-center gap-2">
          <select id="directorySortFilter" onchange="window.onDirectoryFilterChange()" class="w-full h-10 px-3 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer transition-all">
            <option value="ONLINE_FIRST">الترتيب: المتصل أولاً</option>
            <option value="NAME_ASC">الترتيب: الاسم (أ ← ي)</option>
            <option value="SPEED_DESC">الترتيب: الأعلى سرعة</option>
            <option value="BATT_ASC">الترتيب: الأقل بطارية</option>
          </select>
          <select id="directoryStatusFilter" class="hidden"><option value="ALL">ALL</option></select>
        </div>
      </div>

      <!-- Scalable Compact Driver Table (No horizontal card strip! Scales cleanly to 1,000+ drivers) -->
      <div class="w-full overflow-x-auto">
        <table class="w-full text-right border-collapse text-xs">
          <thead>
            <tr class="bg-slate-50/80 text-slate-500 font-bold border-b border-slate-200/80 text-[11px]">
              <th class="py-2.5 px-4">السائق والكود</th>
              <th class="py-2.5 px-4">القطاع / القناة</th>
              <th class="py-2.5 px-4">المركبة واللوحة</th>
              <th class="py-2.5 px-4">الحالة والسرعة</th>
              <th class="py-2.5 px-4 text-center">البطارية</th>
              <th class="py-2.5 px-4 text-center w-32">التتبع</th>
            </tr>
          </thead>
          <tbody id="directoryDriversGrid" class="divide-y divide-slate-100">
            <!-- Injected dynamically with pagination -->
          </tbody>
        </table>
      </div>

      <!-- Clean Pagination Footer -->
      <div id="directoryPaginationBar" class="px-5 py-3 bg-slate-50/70 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div class="flex items-center gap-3 text-slate-500">
          <span id="dirPaginationSummary" class="font-semibold">عرض 0 من أصل 0 سائق</span>
          <div class="flex items-center gap-1.5">
            <span class="text-[11px]">عدد الصفوف:</span>
            <select id="dirPageSizeSelect" onchange="window.onDirectoryPageSizeChange(this.value)" class="h-7 px-2 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer focus:outline-none">
              <option value="6" selected>6</option>
              <option value="12">12</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
          </div>
        </div>
        <div id="dirPaginationControls" class="flex items-center gap-1.5"></div>
      </div>
    </div>

    <!-- Top KPI Telemetry Status Bar (Fixed icon text rendering bug) -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
      <!-- KPI 1: Speed -->
      <div class="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div class="space-y-1 text-right">
          <div class="text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm text-blue-600">speed</span>
            <span>السرعة اللحظية الحالية</span>
          </div>
          <div class="text-2xl font-black font-mono text-slate-900" id="kpiSpeed">45 كم/س</div>
          <div class="text-[11px] text-emerald-600 font-semibold" id="kpiSpeedStatus">✓ نطاق سرعة قانوني آمن</div>
        </div>
        <div class="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <span class="material-symbols-outlined text-2xl">speed</span>
        </div>
      </div>

      <!-- KPI 2: Phone Battery (FIXED: Uses standard battery icon, no text ligature leak) -->
      <div class="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div class="space-y-1 text-right">
          <div class="text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm text-emerald-600">battery_charging_full</span>
            <span>شحن هاتف السائق</span>
          </div>
          <div class="text-2xl font-black font-mono text-emerald-600 flex items-center gap-1" id="kpiBattery">
            <span>94%</span>
            <span class="text-sm">⚡</span>
          </div>
          <div class="text-[11px] text-slate-500" id="kpiBatteryStatus">متصل بشاحن المركبة (شحن نشط)</div>
        </div>
        <div class="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <span class="material-symbols-outlined text-2xl">battery_charging_full</span>
        </div>
      </div>

      <!-- KPI 3: Connectivity & Hardware -->
      <div class="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div class="space-y-1 text-right">
          <div class="text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm text-indigo-600">wifi</span>
            <span>حالة الشبكة ودقة الـ GPS</span>
          </div>
          <div class="text-xl font-bold text-slate-900 flex items-center gap-2" id="kpiNetwork">
            <span class="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-xs font-bold">Wi-Fi 5GHz</span>
            <span class="text-xs text-slate-500 font-mono font-bold">± 1.2 متر</span>
          </div>
          <div class="text-[11px] text-slate-500" id="kpiGpsStatus">14 قمر صناعي متصل • STC KSA</div>
        </div>
        <div class="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
          <span class="material-symbols-outlined text-2xl">radar</span>
        </div>
      </div>

      <!-- KPI 4: Active Shift Progress -->
      <div class="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div class="space-y-1 text-right">
          <div class="text-xs text-slate-500 font-medium flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm text-amber-600">route</span>
            <span>مسافة الوردية الحالية</span>
          </div>
          <div class="text-2xl font-black font-mono text-slate-900" id="kpiShiftDist">48.6 كم</div>
          <div class="text-[11px] text-slate-500" id="kpiShiftDuration">مدة الشفت: 45 دقيقة • 0 مخالفات</div>
        </div>
        <div class="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <span class="material-symbols-outlined text-2xl">timeline</span>
        </div>
      </div>
    </div>

    <!-- Main Grid: Right Live Tracking Card (Col 4) + Left Map & Shifts (Col 8) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

      <!-- RIGHT COLUMN: THE EXACT DEDICATED CARD (Polished, High-Fidelity, Correct RTL Alignment) -->
      <div class="lg:col-span-4 space-y-4">

        <div class="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5" id="dedicatedDriverCard">
          
          <!-- Card Header (RTL: Title on right, Status on left) -->
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <div class="flex items-center gap-2 shrink min-w-0">
              <div class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <span class="material-symbols-outlined text-xl">contact_emergency</span>
              </div>
              <h2 class="text-base font-bold text-slate-900 tracking-tight">بطاقة التتبع اللحظي للسائق</h2>
            </div>

            <!-- Left status badge: متصل (Wi-Fi) -->
            <span id="pageCardStatusBadge" class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/80 text-xs font-bold flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span>متصل (Wi-Fi)</span>
            </span>
          </div>

          <!-- Driver Profile Row (RTL: Avatar on right with live dot, name on left) -->
          <div class="flex items-center gap-4 pt-1">
            <!-- Avatar with initials & green dot -->
            <div class="relative shrink-0">
              <div class="w-14 h-14 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800 font-bold text-lg shadow-2xs" id="cardAvatar">
                ط.ز
              </div>
              <span class="w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white absolute bottom-0 left-0"></span>
            </div>

            <div class="text-right flex-1">
              <h3 class="text-base font-bold text-slate-900" id="cardDriverName">طارق بن سعد الزهراني</h3>
              <div class="text-xs text-slate-500 mt-1 font-mono flex items-center justify-start gap-2">
                <span id="cardDriverId" class="font-bold text-slate-700">#DRV-842</span>
                <span>•</span>
                <span class="text-blue-600 font-bold" id="cardPartnerPlatform">جاهز</span>
              </div>
            </div>
          </div>

          <!-- Two Metric Boxes (Current Speed + Phone Battery) -->
          <div class="grid grid-cols-2 gap-3 pt-1">
            <!-- Box 1: Current Speed -->
            <div class="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 text-right">
              <div class="text-xs text-slate-400 font-medium">السرعة الحالية</div>
              <div class="text-2xl font-black font-mono text-slate-900 mt-1" id="cardSpeedVal">45 كم/س</div>
            </div>

            <!-- Box 2: Phone Battery -->
            <div class="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 text-right">
              <div class="text-xs text-slate-400 font-medium">شحن هاتف السائق</div>
              <div class="flex items-center justify-start gap-1.5 text-2xl font-black font-mono text-emerald-600 mt-1">
                <span class="material-symbols-outlined text-emerald-600 text-xl">battery_charging_full</span>
                <span id="cardBatteryVal">94%</span>
                <span class="text-xs text-slate-400 font-normal font-sans" id="cardChargingVal">(بطارية)</span>
              </div>
            </div>
          </div>

          <!-- Vehicle & Order Details Card Container (RTL: Labels on right with colon, Values on left) -->
          <div class="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3 text-xs">
            <!-- Row 1: المركبة المخصصة -->
            <div class="flex items-center justify-between">
              <span class="text-slate-500 font-medium">المركبة المخصصة:</span>
              <strong class="text-slate-900 font-bold text-sm" id="cardVehicleModel">تويوتا يارس 2023</strong>
            </div>

            <!-- Row 2: لوحة المركبة (KSA Plate) -->
            <div class="flex items-center justify-between">
              <span class="text-slate-500 font-medium">لوحة المركبة:</span>
              <div class="px-3 py-1 rounded-md bg-white border border-slate-300 shadow-2xs font-mono font-bold text-xs text-slate-900 flex items-center gap-2">
                <span id="cardVehiclePlate">4102 ب د ل</span>
                <span class="text-slate-400 text-[10px]">| KSA</span>
              </div>
            </div>

            <!-- Row 3: الطلب الجاري -->
            <div class="flex items-center justify-between">
              <span class="text-slate-500 font-medium">الطلب الجاري:</span>
              <span class="font-mono font-bold text-blue-600 text-xs px-2 py-0.5 bg-blue-50 rounded" id="cardCurrentOrder">ORD-99120</span>
            </div>

            <!-- Row 4: خط السير الحالي -->
            <div class="flex items-start justify-between gap-2">
              <span class="text-slate-500 font-medium shrink-0">خط السير الحالي:</span>
              <span class="text-slate-800 font-semibold text-left flex-1" id="cardCurrentRoute">الرياض - حي النرجس -&gt; العليا</span>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="grid grid-cols-2 gap-3 pt-2">
            <!-- Button 1: تدقيق وتشغيل مسار الوردية ▶ (Blue) -->
            <button onclick="window.togglePagePlayback()" class="py-3 px-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer">
              <span class="material-symbols-outlined text-lg">route</span>
              <span>تشغيل مسار الوردية ▶</span>
            </button>

            <!-- Button 2: اتصال مباشر (White with border & green phone icon) -->
            <a id="cardCallLink" href="tel:0551234567" class="py-3 px-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs flex items-center justify-center gap-2 shadow-2xs transition-all">
              <span class="material-symbols-outlined text-emerald-600 text-lg">call</span>
              <span>اتصال مباشر</span>
            </a>
          </div>

        </div>

        <!-- Phone Hardware & Sync Diagnostics Box -->
        <div class="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 text-xs shadow-xs">
          <div class="flex items-center justify-between pb-2 border-b border-slate-100">
            <h4 class="font-bold text-slate-900 flex items-center gap-1.5">
              <span class="material-symbols-outlined text-slate-500 text-base">phonelink_setup</span>
              <span>تشخيصات أجهزة وهاتف السائق</span>
            </h4>
            <span class="text-[10.5px] font-bold text-emerald-600">سليم 100%</span>
          </div>

          <div class="grid grid-cols-2 gap-2 text-[11.5px]">
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span class="text-slate-400 block text-[10px]">حرارة بطارية الهاتف</span>
              <span class="font-bold text-slate-800">31.4 °C (طبيعي)</span>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span class="text-slate-400 block text-[10px]">معدل إرسال التيليمتري</span>
              <span class="font-bold text-slate-800">كل 15 ثانية</span>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span class="text-slate-400 block text-[10px]">نسخة تطبيق فلاتر</span>
              <span class="font-bold text-blue-600 font-mono">v2.4.0 (Flutter)</span>
            </div>
            <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <span class="text-slate-400 block text-[10px]">حالة مزامنة الـ GPS</span>
              <span class="font-bold text-emerald-600">مفعلة بالكامل (Active)</span>
            </div>
          </div>
        </div>

      </div>

      <!-- LEFT COLUMN: Live Map + Shift History with Pagination (Col 8) -->
      <div class="lg:col-span-8 space-y-6">
        
        <!-- Live Corridor Map Container -->
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
          <div class="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-blue-600">map</span>
              <h2 class="text-sm font-bold text-slate-900">الخريطة المباشرة ومسار الوردية الحالية</h2>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs text-slate-500 font-mono">الرياض - نطاق التغطية</span>
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
            </div>
          </div>

          <!-- Simulated High-Tech Map Canvas -->
          <div class="relative w-full h-[360px] bg-slate-100 overflow-hidden" id="telemetryMapCanvas">
            <!-- Map Background Image -->
            <img src="/api/placeholder/800/400" alt="Map View" class="w-full h-full object-cover opacity-90" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'800\\' height=\\'400\\' fill=\\'%23f1f5f9\\'><rect width=\\'100%\\' height=\\'100%\\'/><text x=\\'50%\\' y=\\'50%\\' dominant-baseline=\\'middle\\' text-anchor=\\'middle\\' fill=\\'%2394a3b8\\' font-family=\\'sans-serif\\' font-size=\\'18\\'>خريطة الرياض الرقمية التفاعلية</text></svg>'"/>

            <!-- SVG Route Line -->
            <svg class="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#2563EB" stop-opacity="0.8"/>
                  <stop offset="50%" stop-color="#059669" stop-opacity="0.9"/>
                  <stop offset="100%" stop-color="#3B82F6" stop-opacity="0.8"/>
                </linearGradient>
              </defs>
              <path d="M 120 290 Q 240 250 340 180 T 480 120 T 620 70" fill="none" stroke="url(#routeGradient)" stroke-width="4" stroke-dasharray="6 4" class="opacity-90"/>
            </svg>

            <!-- Start Point Marker -->
            <div class="absolute top-[72%] right-[80%] flex flex-col items-center">
              <span class="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold shadow-md">نقطة الانطلاق (العليا)</span>
              <div class="w-4 h-4 rounded-full bg-blue-600 ring-4 ring-blue-100 shadow-md mt-1"></div>
            </div>

            <!-- Customer Delivery Stop Marker -->
            <div class="absolute top-[45%] right-[54%] flex flex-col items-center">
              <span class="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold shadow-md">تسليم #ORD-8812</span>
              <div class="w-4 h-4 rounded-full bg-emerald-500 ring-4 ring-emerald-100 shadow-md mt-1"></div>
            </div>

            <!-- Live Animated Driver Vehicle Pin (Moving on Playback) -->
            <div id="liveDriverPin" class="absolute top-[20%] right-[22%] -translate-x-1/2 -translate-y-1/2 z-30 transition-all duration-700 flex flex-col items-center cursor-pointer">
              <!-- Live Floating Pin Tooltip (High contrast) -->
              <div class="bg-slate-900/95 backdrop-blur-md text-white text-[11px] px-3 py-1 rounded-xl font-bold shadow-xl border border-slate-700/70 whitespace-nowrap mb-1.5 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                <span id="pinDriverName">طارق الزهراني</span>
                <span class="text-blue-400 font-mono" id="pinSpeed">45 كم/س</span>
                <span class="text-emerald-400" id="pinBatt">🔋 94%</span>
              </div>
              <div class="relative flex items-center justify-center">
                <span class="w-10 h-10 rounded-full bg-blue-500/30 animate-ping absolute"></span>
                <div class="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xl border-2 border-white ring-4 ring-blue-500/20">
                  <span class="material-symbols-outlined text-lg">directions_car</span>
                </div>
              </div>
            </div>

            <!-- Map Floating Legend Overlay (High Contrast) -->
            <div class="absolute bottom-3 right-3 bg-slate-900/90 backdrop-blur-md text-white p-3 rounded-xl text-xs flex flex-col gap-1.5 border border-slate-700/70 shadow-xl z-20">
              <div class="font-bold text-[11px] pb-1 border-b border-slate-700/80 flex items-center justify-between gap-4">
                <span>تدرج سرعات المسار</span>
                <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
              </div>
              <div class="flex items-center gap-2 text-slate-200">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                <span>سرعة نظامية آمنة (أقل من 80 كم/س)</span>
              </div>
              <div class="flex items-center gap-2 text-slate-200">
                <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                <span>نطاق حذر (80 - 90 كم/س)</span>
              </div>
              <div class="flex items-center gap-2 text-slate-200">
                <span class="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                <span>تجاوز سرعة (> 90 كم/س) رصد ساهر</span>
              </div>
            </div>
          </div>

          <!-- Video-like Route Playback Control Bar -->
          <div class="p-4 bg-white border-t border-slate-200/80 flex flex-col gap-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <button id="pagePlayBtn" onclick="window.togglePagePlayback()" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer">
                  <span class="material-symbols-outlined text-base" id="pagePlayIcon">play_arrow</span>
                  <span id="pagePlayText">تشغيل تحريك المسار ▶</span>
                </button>
                <div class="text-xs text-slate-600 font-semibold flex items-center gap-1">
                  <span>المحطة:</span>
                  <span id="pageCurrentWpBadge" class="font-mono px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">1 / 9</span>
                </div>
              </div>

              <!-- Instant Speed Alert Pill -->
              <div id="pageSpeedAlertPill" class="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5">
                <span class="material-symbols-outlined text-sm">verified</span>
                <span>السرعة نظامية بالكامل (45 كم/س)</span>
              </div>
            </div>

            <!-- Timeline Scrubber Slider -->
            <div class="space-y-1">
              <input id="pagePlaybackSlider" type="range" min="0" max="8" value="0" oninput="window.onPagePlaybackChange(this.value)" class="w-full accent-blue-600 cursor-pointer h-2 bg-slate-200 rounded-lg"/>
              <div class="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span id="pageStartTime">بداية الشفت (01:15 ص)</span>
                <span id="pageCurrentTime" class="text-blue-600 font-bold">الموقع اللحظي (02:00 ص)</span>
              </div>
            </div>
          </div>
        </div>

        <!-- ======================================================== -->
        <!-- THE USER'S CORE REQUIREMENT: DRIVER SHIFT HISTORY & PAGINATION -->
        <!-- ======================================================== -->
        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden space-y-4 p-5">
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div class="flex items-center gap-2 shrink min-w-0">
              <div class="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 overflow-hidden">
                <span class="material-symbols-outlined text-xl">history</span>
              </div>
              <div>
                <h3 class="text-sm font-bold text-slate-900">سجل الشفتات والورديات المسجلة للسائق (Shift Records History)</h3>
                <p class="text-[11px] text-slate-500">استعراض كافة الورديات المحفوظة، المسافات المقطوعة، الطلبات المنجزة، وتدقيق المسار</p>
              </div>
            </div>

            <!-- Status filter inside shifts -->
            <div class="flex items-center gap-2">
              <select id="shiftStatusFilter" onchange="window.onShiftFilterChange()" class="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:outline-none">
                <option value="ALL">جميع الورديات</option>
                <option value="ACTIVE">الوردية النشطة فقط</option>
                <option value="COMPLETED">الورديات المكتملة</option>
              </select>
            </div>
          </div>

          <!-- Shifts Search Box -->
          <div class="relative">
            <span class="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">filter_alt</span>
            <input id="shiftSearchBox" oninput="window.onShiftSearch(this.value)" type="text" placeholder="بحث برقم الوردية، التاريخ، الملاحظات، أو لوحة المركبة..." class="w-full pr-8 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all"/>
          </div>

          <!-- Shifts List Container -->
          <div id="driverShiftsContainer" class="space-y-3">
            <!-- Dynamically populated shifts cards -->
          </div>

          <!-- Pagination Bar (باجنيشن احترافي) -->
          <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <div id="shiftsPaginationInfo" class="font-medium text-slate-500">
              عرض 1 - 4 من أصل 8 ورديات
            </div>

            <div class="flex items-center gap-1.5" id="shiftsPaginationControls">
              <!-- Buttons dynamically populated -->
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
