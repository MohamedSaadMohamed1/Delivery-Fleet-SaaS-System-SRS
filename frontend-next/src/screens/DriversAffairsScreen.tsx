// Pure Next.js 15 TypeScript Screen Module: DriversAffairsScreen (drivers-affairs)
export const DriversAffairsScreenData = {
  slug: "drivers-affairs",
  componentName: "DriversAffairsScreen",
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
        <a aria-current="page" class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-colors bg-primary-container text-surface-container font-semibold shadow-sm" data-path="drivers-affairs" href="/drivers-affairs">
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
      <input class="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-800 placeholder:text-slate-400 rounded-xl pr-10 pl-12 py-2 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-xs transition-all shadow-2xs" placeholder="بحث شامل: اسم السائق، رقم الهوية، لوحة المركبة، رقم الجوال..." type="text"/>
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

  <main class="w-full min-h-screen bg-surface-canvas pt-14">
    <!-- Sub-Header & Action Command Bar -->
    <div class="px-6 py-2.5 bg-white border-b border-slate-200/80 flex flex-nowrap overflow-x-auto no-scrollbar items-center justify-between gap-3 relative shadow-2xs">
      <!-- Title & Live Badge -->
      <div class="flex items-center gap-3 shrink min-w-0 flex-nowrap">
        <div class="flex items-center gap-2 shrink min-w-0">
          <div class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <span class="material-symbols-outlined text-base">badge</span>
          </div>
          <h1 class="text-base font-extrabold text-slate-900 tracking-tight truncate whitespace-nowrap">شؤون السائقين والامتثال الميداني (TGA Licensing)</h1>
        </div>

        <div class="h-4 w-px bg-slate-200"></div>

        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span id="driversCountBadge">7 كفاءات ميدانية • امتثال TGA معتمد</span>
        </div>
      </div>

      <!-- Action Suite -->
      <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
        <!-- Search -->
        <div class="relative w-64">
          <span class="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
          <input id="driverTableSearch" onkeyup="filterDriversTable()" type="text" placeholder="بحث بالاسم، الهوية، الجوال..." class="w-full bg-slate-50 border border-slate-200 rounded-xl pr-8 pl-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"/>
        </div>

        <button onclick="fetchDriversFromBackend()" class="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-slate-500">refresh</span>
          <span>تحديث</span>
        </button>

        <button onclick="openBulkDriversModal()" class="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold transition-all shadow-xs cursor-pointer shrink-0 whitespace-nowrap">
          <span class="material-symbols-outlined text-sm">upload_file</span>
          <span>إضافة جماعية (Excel / CSV)</span>
        </button>

        <button onclick="openAddDriverModal()" class="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold transition-all shadow-xs cursor-pointer shrink-0 whitespace-nowrap">
          <span class="material-symbols-outlined text-sm">person_add</span>
          <span>تسجيل سائق جديد +</span>
        </button>
      </div>
    </div>

    <!-- Main Canvas Content -->
    <div class="px-6 py-4 flex flex-col gap-4">
      <!-- 4 Overview Metric Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">سائقون متوافقون 100%</div>
            <div id="kpiCompliantDrivers" class="text-xl font-black text-slate-900 mt-1">6 <span class="text-xs font-normal text-slate-400">سائقين</span></div>
            <div class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">verified</span>
              <span>بطاقات تشغيل TGA سارية</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">task_alt</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">تنتهي وثائقهم قريباً (&lt;30 يوم)</div>
            <div id="kpiExpiringSoon" class="text-xl font-black text-slate-900 mt-1">1 <span class="text-xs font-normal text-amber-600">سائق</span></div>
            <div class="text-[11px] text-amber-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">timelapse</span>
              <span>تنبيه آلي مسبق للتجديد</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">warning</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">إيقاف احترازي / وثائق منتهية</div>
            <div id="kpiSuspendedDrivers" class="text-xl font-black text-slate-900 mt-1">1 <span class="text-xs font-normal text-rose-600">محظور</span></div>
            <div class="text-[11px] text-rose-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">gpp_bad</span>
              <span>رخصة منتهية / مسحوبة للساحة</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">block</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">نسبة الامتثال النظامي الإجمالي</div>
            <div class="text-xl font-black text-slate-900 mt-1">98.2% <span class="text-xs font-normal text-emerald-600">ممتاز</span></div>
            <div class="text-[11px] text-slate-500 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">gavel</span>
              <span>فحص الهيئة ولائحة النقل</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">verified_user</span>
          </div>
        </div>
      </div>

      <!-- Drivers Table Section -->
      <div class="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
        <!-- Section Bar -->
        <div class="px-5 py-3 border-b border-slate-200/80 flex flex-nowrap overflow-x-auto no-scrollbar items-center justify-between gap-3 bg-slate-50/50">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-blue-600 text-lg">badge</span>
            <span class="text-xs font-bold text-slate-900">سجل الكوادر والمناديب المعتمدين (Live Drivers Registry)</span>
            <span id="driversRowsBadge" class="text-[11px] px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 font-bold">7 سائقين</span>
          </div>
          <div class="flex items-center gap-2">
            <a href="/driver-profiles" class="flex items-center gap-1 text-xs text-blue-700 font-bold hover:underline">
              <span>ملفات السائقين ونماذج التشغيل</span>
              <span class="material-symbols-outlined text-sm">arrow_back</span>
            </a>
          </div>
        </div>

        <!-- Table -->
        <div class="w-full overflow-x-auto">
          <table class="w-full text-right border-collapse">
            <thead>
              <tr class="bg-slate-50/80 text-slate-600 text-xs font-bold border-b border-slate-200">
                <th class="py-2.5 px-4 w-12 text-center">#</th>
                <th class="py-2.5 px-4">معلومات السائق</th>
                <th class="py-2.5 px-4">رقم الهوية والجنسية</th>
                <th class="py-2.5 px-4">المنصة المسندة</th>
                <th class="py-2.5 px-4">المركبة واللوحة</th>
                <th class="py-2.5 px-4">كرت تشغيل TGA</th>
                <th class="py-2.5 px-4 text-center">حالة الامتثال</th>
                <th class="py-2.5 px-4 text-center w-28">إجراءات</th>
              </tr>
            </thead>
            <tbody id="driversTableTbody" class="divide-y divide-slate-100 text-xs">
              <!-- Driver 1 -->
              <tr class="hover:bg-slate-50/80 transition-colors cursor-pointer" onclick="window.location.href='/driver-profiles?id=DRV-842'">
                <td class="py-3.5 px-4 text-center font-mono text-slate-500 font-bold">1</td>
                <td class="py-3.5 px-4">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">ط.ز</div>
                    <div>
                      <div class="font-bold text-slate-900 hover:text-blue-600 hover:underline">طارق بن سعد الزهراني</div>
                      <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[11px] text-slate-500">
                        <span class="text-blue-600 font-bold">#DRV-842</span>
                        <span>•</span>
                        <span class="text-emerald-700 font-semibold">أسطول خاص مباشر</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-800">1089472619</div>
                  <div class="text-[11px] text-slate-500">سعودي • +966551239841</div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">جاهز (Jahez)</span>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-900">4102 ب د ل</div>
                  <div class="text-[11px] text-slate-500">تويوتا يارس 2023</div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-emerald-700">TGA-2024-RYD-882</div>
                  <div class="text-[11px] text-slate-500">ساري (متبقي 280 يوم)</div>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">متوافق 100%</span>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <a href="/driver-profiles?id=DRV-842" class="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-bold text-xs inline-flex items-center gap-1 shadow-2xs">
                    <span class="material-symbols-outlined text-sm">visibility</span>
                    <span>عرض</span>
                  </a>
                </td>
              </tr>

              <!-- Driver 2 -->
              <tr class="hover:bg-slate-50/80 transition-colors cursor-pointer" onclick="window.location.href='/driver-profiles?id=DRV-512'">
                <td class="py-3.5 px-4 text-center font-mono text-slate-500 font-bold">2</td>
                <td class="py-3.5 px-4">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-amber-100 text-amber-700 font-bold flex items-center justify-center text-xs">ش.خ</div>
                    <div>
                      <div class="font-bold text-slate-900 hover:text-blue-600 hover:underline">محمد شمس الدين خان</div>
                      <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[11px] text-slate-500">
                        <span class="text-blue-600 font-bold">#DRV-512</span>
                        <span>•</span>
                        <span class="text-amber-700 font-semibold">مورد سمسار 3PL</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-800">2491029381</div>
                  <div class="text-[11px] text-slate-500">باكستاني • +966508827162</div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">هنقرستيشن (HungerStation)</span>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-900">7819 ح ر ق</div>
                  <div class="text-[11px] text-slate-500">هيونداي أكسنت 2023</div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-emerald-700">TGA-2024-RYD-512</div>
                  <div class="text-[11px] text-slate-500">ساري (متبقي 310 أيام)</div>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">متوافق 100%</span>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <a href="/driver-profiles?id=DRV-512" class="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-bold text-xs inline-flex items-center gap-1 shadow-2xs">
                    <span class="material-symbols-outlined text-sm">visibility</span>
                    <span>عرض</span>
                  </a>
                </td>
              </tr>

              <!-- Driver 3 -->
              <tr class="hover:bg-slate-50/80 transition-colors cursor-pointer" onclick="window.location.href='/driver-profiles?id=DRV-904'">
                <td class="py-3.5 px-4 text-center font-mono text-slate-500 font-bold">3</td>
                <td class="py-3.5 px-4">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">ف.ح</div>
                    <div>
                      <div class="font-bold text-slate-900 hover:text-blue-600 hover:underline">فيصل كمال الحربي</div>
                      <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[11px] text-slate-500">
                        <span class="text-blue-600 font-bold">#DRV-904</span>
                        <span>•</span>
                        <span class="text-indigo-700 font-semibold">أسطول خاص مباشر</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-800">1102938472</div>
                  <div class="text-[11px] text-slate-500">سعودي • +966543329019</div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">نون مينتس (Noon Minutes 15M)</span>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-900">5502 س ص ق</div>
                  <div class="text-[11px] text-slate-500">كيا بيجاس سيدان (2024)</div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-emerald-700">TGA-2024-REQ-33</div>
                  <div class="text-[11px] text-slate-500">ساري (متبقي 410 أيام)</div>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">متوافق 100%</span>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <a href="/driver-profiles?id=DRV-904" class="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-bold text-xs inline-flex items-center gap-1 shadow-2xs">
                    <span class="material-symbols-outlined text-sm">visibility</span>
                    <span>عرض</span>
                  </a>
                </td>
              </tr>

              <!-- Driver 4 -->
              <tr class="hover:bg-slate-50/80 transition-colors cursor-pointer" onclick="window.location.href='/driver-profiles?id=DRV-8821'">
                <td class="py-3.5 px-4 text-center font-mono text-slate-500 font-bold">4</td>
                <td class="py-3.5 px-4">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-xs">ع.ش</div>
                    <div>
                      <div class="font-bold text-slate-900 hover:text-blue-600 hover:underline">عبدالله محمد الشهري</div>
                      <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[11px] text-slate-500">
                        <span class="text-blue-600 font-bold">#DRV-8821</span>
                        <span>•</span>
                        <span class="text-emerald-700 font-semibold">أسطول خاص مباشر</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-800">1102938475</div>
                  <div class="text-[11px] text-slate-500">سعودي • +966554192831</div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">جاهز (Jahez)</span>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-900">5920 أ ح د</div>
                  <div class="text-[11px] text-slate-500">تويوتا يارس 2024</div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-emerald-700">TGA-2024-RYD-8821</div>
                  <div class="text-[11px] text-slate-500">ساري (متبقي 350 يوم)</div>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">متوافق 100%</span>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <a href="/driver-profiles?id=DRV-8821" class="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-bold text-xs inline-flex items-center gap-1 shadow-2xs">
                    <span class="material-symbols-outlined text-sm">visibility</span>
                    <span>عرض</span>
                  </a>
                </td>
              </tr>

              <!-- Driver 5 -->
              <tr class="hover:bg-slate-50/80 transition-colors cursor-pointer" onclick="window.location.href='/driver-profiles?id=DRV-771'">
                <td class="py-3.5 px-4 text-center font-mono text-slate-500 font-bold">5</td>
                <td class="py-3.5 px-4">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-teal-100 text-teal-700 font-bold flex items-center justify-center text-xs">ع.أ</div>
                    <div>
                      <div class="font-bold text-slate-900 hover:text-blue-600 hover:underline">عارف شاهين أكبر</div>
                      <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[11px] text-slate-500">
                        <span class="text-blue-600 font-bold">#DRV-771</span>
                        <span>•</span>
                        <span class="text-teal-700 font-semibold">مورد سمسار 3PL</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-800">2290481729</div>
                  <div class="text-[11px] text-slate-500">باكستاني • +966581120934</div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold">جاهز (Jahez Core Logistics)</span>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-900">1922 ع ط هـ</div>
                  <div class="text-[11px] text-slate-500">نيسان صني كلاسيك 2023</div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-emerald-700">TGA-2024-RYD-771</div>
                  <div class="text-[11px] text-slate-500">ساري (متبقي 290 يوم)</div>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">متوافق 100%</span>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <a href="/driver-profiles?id=DRV-771" class="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-bold text-xs inline-flex items-center gap-1 shadow-2xs">
                    <span class="material-symbols-outlined text-sm">visibility</span>
                    <span>عرض</span>
                  </a>
                </td>
              </tr>

              <!-- Driver 6 -->
              <tr class="hover:bg-slate-50/80 transition-colors cursor-pointer" onclick="window.location.href='/driver-profiles?id=DRV-109'">
                <td class="py-3.5 px-4 text-center font-mono text-slate-500 font-bold">6</td>
                <td class="py-3.5 px-4">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center justify-center text-xs">ع.م</div>
                    <div>
                      <div class="font-bold text-slate-900 hover:text-blue-600 hover:underline">عصام عبد القادر محمود</div>
                      <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[11px] text-slate-500">
                        <span class="text-blue-600 font-bold">#DRV-109</span>
                        <span>•</span>
                        <span class="text-rose-700 font-semibold">موقوف مؤقتاً</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-800">2319048821</div>
                  <div class="text-[11px] text-slate-500">مصري • +966504789012</div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold">نون فود (Noon Food)</span>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-900">6019 ح س ك</div>
                  <div class="text-[11px] text-slate-500">تويوتا يارس (مسحوبة)</div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-rose-700">TGA-2024-EXP-109</div>
                  <div class="text-[11px] text-rose-600 font-semibold">منتهية (موقوف احترازياً)</div>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">موقوف احترازياً</span>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <a href="/driver-profiles?id=DRV-109" class="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-bold text-xs inline-flex items-center gap-1 shadow-2xs">
                    <span class="material-symbols-outlined text-sm">visibility</span>
                    <span>عرض</span>
                  </a>
                </td>
              </tr>

              <!-- Driver 7 -->
              <tr class="hover:bg-slate-50/80 transition-colors cursor-pointer" onclick="window.location.href='/driver-profiles?id=DRV-309'">
                <td class="py-3.5 px-4 text-center font-mono text-slate-500 font-bold">7</td>
                <td class="py-3.5 px-4">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-rose-100 text-rose-700 font-bold flex items-center justify-center text-xs">ع.س</div>
                    <div>
                      <div class="font-bold text-slate-900 hover:text-blue-600 hover:underline">عادل محمود السيد</div>
                      <div class="flex items-center gap-1.5 mt-0.5 font-mono text-[11px] text-slate-500">
                        <span class="text-blue-600 font-bold">#DRV-309</span>
                        <span>•</span>
                        <span class="text-rose-700 font-semibold">موقوف مؤقتاً</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-800">2388192011</div>
                  <div class="text-[11px] text-slate-500">مصري • +966567718290</div>
                </td>
                <td class="py-3.5 px-4">
                  <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold">نون مينتس (Noon Minutes)</span>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-slate-900">9103 س ص ع</div>
                  <div class="text-[11px] text-slate-500">سوزوكي ديزاير 2022</div>
                </td>
                <td class="py-3.5 px-4">
                  <div class="font-mono font-bold text-rose-700">TGA-2024-EXP-309</div>
                  <div class="text-[11px] text-rose-600 font-semibold">منتهية (تجديد رخصة)</div>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <span class="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">موقوف مؤقتاً</span>
                </td>
                <td class="py-3.5 px-4 text-center">
                  <a href="/driver-profiles?id=DRV-309" class="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg font-bold text-xs inline-flex items-center gap-1 shadow-2xs">
                    <span class="material-symbols-outlined text-sm">visibility</span>
                    <span>عرض</span>
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </main>
</div>

<!-- Modal: Add New Driver -->
<div id="addDriverModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
  <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
    <div class="px-6 py-4 flex items-center justify-between border-b border-slate-200 bg-slate-50/70">
      <div class="flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
          <span class="material-symbols-outlined">person_add</span>
        </div>
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">تسجيل سائق جديد ورفع الوثائق الرسمية (FR-2.3)</h3>
          <p class="text-[11px] text-slate-500">يتم تفعيل تنبيهات انتهاء الإقامة ورخصة القيادة تلقائياً قبل 60 / 30 / 7 أيام</p>
        </div>
      </div>
      <button onclick="closeAddDriverModal()" class="text-slate-400 hover:text-slate-600 cursor-pointer p-1">
        <span class="material-symbols-outlined">close</span>
      </button>
    </div>

    <div class="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
      <div class="md:col-span-2">
        <label class="block text-slate-700 font-bold mb-1">الاسم الرباعي للسائق *</label>
        <input id="driverModalFullName" type="text" placeholder="مثال: صالح بن محمد الدوسري" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 font-medium"/>
      </div>
      <div>
        <label class="block text-slate-700 font-bold mb-1">رقم الهوية الوطنية / الإقامة *</label>
        <input id="driverModalIqama" type="text" placeholder="1089472619" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      </div>
      <div>
        <label class="block text-slate-700 font-bold mb-1">رقم الجوال *</label>
        <input id="driverModalPhone" type="text" placeholder="0551239841" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      </div>
      <div>
        <label class="block text-slate-700 font-bold mb-1">تاريخ انتهاء الهوية / الإقامة *</label>
        <input id="driverModalIqamaExpiry" type="date" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      </div>
      <div>
        <label class="block text-slate-700 font-bold mb-1">تاريخ انتهاء رخصة القيادة *</label>
        <input id="driverModalLicenseExpiry" type="date" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      </div>

      <!-- Photo Upload: Iqama -->
      <div class="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 space-y-2">
        <label class="block text-slate-700 font-bold flex items-center gap-1.5">
          <span class="material-symbols-outlined text-base text-blue-600">badge</span>
          <span>صورة الهوية / الإقامة</span>
        </label>
        <input id="driverModalIqamaFile" type="file" accept="image/*" onchange="previewDriverDocInput(this, 'driverModalIqamaPreview')" class="block w-full text-[11px] text-slate-600 file:ml-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"/>
        <img id="driverModalIqamaPreview" class="hidden w-full h-24 object-cover rounded-lg border border-slate-200 mt-1" alt="معاينة الإقامة"/>
      </div>

      <!-- Photo Upload: Driving License -->
      <div class="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 space-y-2">
        <label class="block text-slate-700 font-bold flex items-center gap-1.5">
          <span class="material-symbols-outlined text-base text-emerald-600">directions_car</span>
          <span>صورة رخصة القيادة</span>
        </label>
        <input id="driverModalLicenseFile" type="file" accept="image/*" onchange="previewDriverDocInput(this, 'driverModalLicensePreview')" class="block w-full text-[11px] text-slate-600 file:ml-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"/>
        <img id="driverModalLicensePreview" class="hidden w-full h-24 object-cover rounded-lg border border-slate-200 mt-1" alt="معاينة رخصة القيادة"/>
      </div>

      <div>
        <label class="block text-slate-700 font-bold mb-1">نوع الكفالة والتعاقد</label>
        <select id="driverModalSponsorship" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100">
          <option value="كفالة الشركة المباشرة">كفالة الشركة المباشرة</option>
          <option value="إعارة أجير (سمسار 3PL)">إعارة أجير (سمسار 3PL)</option>
          <option value="وثيقة عمل حر (عمولة)">وثيقة عمل حر (عمولة)</option>
        </select>
      </div>
      <div>
        <label class="block text-slate-700 font-bold mb-1">القناة / القطاع المشغّل</label>
        <select id="driverModalPartner" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100">
          <option value="أسطول خاص — قطاع الرياض">أسطول خاص — قطاع الرياض</option>
          <option value="أسطول خاص — قطاع جدة">أسطول خاص — قطاع جدة</option>
          <option value="أسطول خاص — قطاع الدمام">أسطول خاص — قطاع الدمام</option>
          <option value="جاهز الدولية (Jahez)">جاهز الدولية (Jahez)</option>
          <option value="هنقرستيشن (HungerStation)">هنقرستيشن (HungerStation)</option>
        </select>
      </div>
    </div>

    <div class="px-6 py-3.5 flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/70">
      <button onclick="closeAddDriverModal()" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer">إلغاء</button>
      <button onclick="submitNewDriver()" class="px-5 py-2 text-xs font-extrabold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-xs cursor-pointer">حفظ واعتماد السائق والوثائق</button>
    </div>
  </div>
</div>

<!-- Modal: View / Upload Driver Documents (Iqama & Driving License) -->
<div id="driverDocsModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
  <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
    <div class="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
      <div class="flex items-center gap-2.5">
        <div class="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
          <span class="material-symbols-outlined">folder_shared</span>
        </div>
        <div>
          <h3 id="docsModalDriverTitle" class="text-sm font-extrabold text-slate-900">وثائق السائق وتواريخ الصلاحية</h3>
          <p class="text-[11px] text-slate-500">رفع ومعاينة صورة الإقامة ورخصة القيادة مع متابعة التنبيهات الاستباقية</p>
        </div>
      </div>
      <button onclick="closeDriverDocsModal()" class="text-slate-400 hover:text-slate-600 cursor-pointer p-1">
        <span class="material-symbols-outlined">close</span>
      </button>
    </div>

    <input type="hidden" id="docsModalDriverId" value=""/>
    <div class="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
      <!-- Iqama Card -->
      <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
        <div class="flex items-center justify-between">
          <span class="font-extrabold text-slate-900 flex items-center gap-1.5">
            <span class="material-symbols-outlined text-base text-blue-600">badge</span>
            <span>الهوية الوطنية / الإقامة</span>
          </span>
          <span id="docsModalIqamaBadge" class="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-600">—</span>
        </div>
        <div>
          <label class="block text-slate-600 font-bold mb-1">تاريخ الانتهاء</label>
          <input id="docsModalIqamaExpiry" type="date" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono text-slate-800"/>
        </div>
        <div id="docsModalIqamaPreviewWrap" class="rounded-xl border border-dashed border-slate-300 bg-white p-2 text-center">
          <img id="docsModalIqamaImg" class="hidden w-full h-36 object-cover rounded-lg" alt="صورة الإقامة"/>
          <div id="docsModalIqamaEmpty" class="py-6 text-slate-400 text-[11px]">لم يتم رفع صورة الإقامة بعد</div>
        </div>
        <input id="docsModalIqamaFile" type="file" accept="image/*" onchange="previewDriverDocInput(this, 'docsModalIqamaImg', 'docsModalIqamaEmpty')" class="block w-full text-[11px] text-slate-600 file:ml-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"/>
      </div>

      <!-- Driving License Card -->
      <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
        <div class="flex items-center justify-between">
          <span class="font-extrabold text-slate-900 flex items-center gap-1.5">
            <span class="material-symbols-outlined text-base text-emerald-600">directions_car</span>
            <span>رخصة القيادة</span>
          </span>
          <span id="docsModalLicenseBadge" class="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 text-slate-600">—</span>
        </div>
        <div>
          <label class="block text-slate-600 font-bold mb-1">تاريخ الانتهاء</label>
          <input id="docsModalLicenseExpiry" type="date" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-mono text-slate-800"/>
        </div>
        <div id="docsModalLicensePreviewWrap" class="rounded-xl border border-dashed border-slate-300 bg-white p-2 text-center">
          <img id="docsModalLicenseImg" class="hidden w-full h-36 object-cover rounded-lg" alt="صورة رخصة القيادة"/>
          <div id="docsModalLicenseEmpty" class="py-6 text-slate-400 text-[11px]">لم يتم رفع صورة الرخصة بعد</div>
        </div>
        <input id="docsModalLicenseFile" type="file" accept="image/*" onchange="previewDriverDocInput(this, 'docsModalLicenseImg', 'docsModalLicenseEmpty')" class="block w-full text-[11px] text-slate-600 file:ml-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"/>
      </div>
    </div>

    <div class="px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-end gap-2">
      <button onclick="closeDriverDocsModal()" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer">إغلاق</button>
      <button onclick="submitDriverDocsUpdate()" class="px-5 py-2 text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs cursor-pointer">حفظ الوثائق وتحديث الصلاحية</button>
    </div>
  </div>
</div>

<!-- Modal: Bulk Add Drivers (Excel / CSV / Quick Paste) -->
<div id="bulkDriversModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
  <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
    <!-- Modal Header -->
    <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined text-2xl">group_add</span>
        </div>
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">الإضافة الجماعية للسائقين (Bulk Drivers Import)</h3>
          <p class="text-[11px] text-slate-500 mt-0.5">ارفع ملف Excel (.xlsx / .xls) أو CSV، أو الصق جدول السائقين مباشرة مع فحص تلقائي ومنع التكرار</p>
        </div>
      </div>
      <button onclick="closeBulkDriversModal()" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer">
        <span class="material-symbols-outlined">close</span>
      </button>
    </div>

    <!-- Modal Body -->
    <div class="p-6 overflow-y-auto flex-1 space-y-4">
      <!-- Mode Tabs + Template Downloads -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button id="bulkTabFileBtn" onclick="switchBulkDriversTab('file')" type="button" class="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-white text-emerald-700 shadow-xs cursor-pointer flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm">upload_file</span>
            <span>رفع ملف Excel / CSV</span>
          </button>
          <button id="bulkTabPasteBtn" onclick="switchBulkDriversTab('paste')" type="button" class="px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm">content_paste</span>
            <span>لصق مباشر من Excel</span>
          </button>
        </div>

        <div class="flex items-center gap-2">
          <button onclick="downloadDriversExcelTemplate()" type="button" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
            <span class="material-symbols-outlined text-sm">download</span>
            <span>تحميل قالب Excel (.xlsx)</span>
          </button>
          <button onclick="downloadDriversCsvTemplate()" type="button" class="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
            <span class="material-symbols-outlined text-sm">description</span>
            <span>قالب CSV</span>
          </button>
        </div>
      </div>

      <!-- Panel 1: File Upload -->
      <div id="bulkFilePanel" class="border-2 border-dashed border-slate-300 hover:border-emerald-400 rounded-2xl p-6 text-center bg-slate-50/70 transition-colors">
        <input id="bulkDriversFileInput" type="file" accept=".xlsx,.xls,.csv" onchange="handleBulkDriversFileSelect(this)" class="hidden"/>
        <div class="w-12 h-12 mx-auto rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-3">
          <span class="material-symbols-outlined text-2xl">cloud_upload</span>
        </div>
        <div class="text-sm font-extrabold text-slate-900">اختر ملف Excel أو CSV يحتوي على قائمة السائقين</div>
        <p class="text-xs text-slate-500 mt-1">الأعمدة المدعومة: الاسم الكامل* • رقم الهوية/الإقامة* • تاريخ انتهاء الإقامة • تاريخ انتهاء الرخصة • رقم الجوال* • الجنسية • الكفالة • القناة • الراتب • الآيبان</p>
        <div class="mt-4 flex items-center justify-center gap-3">
          <button onclick="document.getElementById('bulkDriversFileInput').click()" type="button" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer inline-flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm">folder_open</span>
            <span>اختيار ملف من جهازك</span>
          </button>
          <span id="bulkSelectedFileName" class="text-xs font-mono text-slate-500">لم يتم اختيار ملف بعد</span>
        </div>
      </div>

      <!-- Panel 2: Quick Paste -->
      <div id="bulkPastePanel" class="hidden space-y-2.5">
        <div class="flex items-center justify-between">
          <label class="text-xs font-bold text-slate-700">انسخ الصفوف من Excel أو Google Sheets والصقها هنا (يدعم Tab أو الفاصلة ,):</label>
          <button onclick="fillSampleBulkPaste()" type="button" class="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer">إدراج مثال جاهز للتجربة</button>
        </div>
        <textarea id="bulkDriversPasteInput" rows="5" placeholder="الاسم الكامل, رقم الهوية/الإقامة, رقم الجوال, الجنسية, نوع الكفالة, القناة, الراتب الأساسي&#10;أحمد محمد العتيبي, 1088412901, 0551234561, سعودي, كفالة الشركة المباشرة, أسطول خاص — قطاع الرياض, 3500" class="w-full rounded-xl border border-slate-300 bg-slate-50 focus:bg-white p-3 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-200"></textarea>
        <div class="flex justify-end">
          <button onclick="parseBulkDriversPaste()" type="button" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm">fact_check</span>
            <span>فحص ومعاينة الصفوف</span>
          </button>
        </div>
      </div>

      <!-- Result Feedback Banner -->
      <div id="bulkImportResultBanner" class="hidden rounded-xl p-3.5 text-xs font-bold border"></div>

      <!-- Live Validation Preview Table -->
      <div id="bulkPreviewSection" class="hidden space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="text-xs font-extrabold text-slate-900 flex items-center gap-2">
            <span class="material-symbols-outlined text-base text-blue-600">table_view</span>
            <span>معاينة وفحص السائقين قبل الاعتماد</span>
          </div>
          <div id="bulkPreviewStats" class="flex items-center gap-2 text-[11px] font-bold"></div>
        </div>
        <div class="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
          <table class="w-full text-right border-collapse text-xs">
            <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 sticky top-0">
              <tr>
                <th class="py-2 px-3">#</th>
                <th class="py-2 px-3">الاسم الكامل</th>
                <th class="py-2 px-3">الهوية / الإقامة</th>
                <th class="py-2 px-3">الجوال</th>
                <th class="py-2 px-3">الكفالة / القناة</th>
                <th class="py-2 px-3">الراتب</th>
                <th class="py-2 px-3 text-center">الحالة</th>
                <th class="py-2 px-3 text-center">حذف</th>
              </tr>
            </thead>
            <tbody id="bulkPreviewTableBody" class="divide-y divide-slate-100"></tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Modal Footer -->
    <div class="px-6 py-3.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
      <div class="text-[11px] text-slate-500">يتم فحص التكرار تلقائياً برقم الهوية أو الجوال وتسجيل العملية في سجل التدقيق SHA-256</div>
      <div class="flex items-center gap-2">
        <button onclick="closeBulkDriversModal()" type="button" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer">إغلاق</button>
        <button id="submitBulkDriversBtn" onclick="submitBulkDrivers()" disabled type="button" class="px-5 py-2 text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5 transition-all">
          <span class="material-symbols-outlined text-sm">check_circle</span>
          <span>اعتماد واستيراد السائقين</span>
        </button>
      </div>
    </div>
  </div>
</div>

<!-- Modern Toast Notification -->
<div id="asateelToast" class="fixed bottom-5 left-5 z-50 hidden items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-800 transition-all">
  <span id="toastIcon" class="material-symbols-outlined text-base text-emerald-400">check_circle</span>
  <span id="toastMsg">تمت العملية بنجاح</span>
</div>`,
  inlineScripts: [],
};
