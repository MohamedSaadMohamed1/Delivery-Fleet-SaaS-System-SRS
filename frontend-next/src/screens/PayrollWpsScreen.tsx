// Pure Next.js 15 TypeScript Screen Module: PayrollWpsScreen (payroll-wps)
export const PayrollWpsScreenData = {
  slug: "payroll-wps",
  componentName: "PayrollWpsScreen",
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
        <a aria-current="page" class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-colors bg-primary-container text-surface-container font-semibold shadow-sm" data-path="payroll-wps" href="/payroll-wps">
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
      <input class="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-800 placeholder:text-slate-400 rounded-xl pr-10 pl-12 py-2 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-xs transition-all shadow-2xs" placeholder="بحث شامل في مسيرات الرواتب: اسم السائق، الآيبان، البنك..." type="text"/>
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
          <div class="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <span class="material-symbols-outlined text-base">payments</span>
          </div>
          <h1 class="text-base font-extrabold text-slate-900 tracking-tight truncate whitespace-nowrap">مسيرات الرواتب ونظام حماية الأجور (WPS Compliance)</h1>
        </div>

        <div class="h-4 w-px bg-slate-200"></div>

        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>دورة مارس 2025 • جاهز لتوليد ملف SIF البنكي</span>
        </div>
      </div>

      <!-- Action Suite -->
      <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
        <button onclick="fetchPayrollFromBackend()" class="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-slate-500">refresh</span>
          <span>تحديث</span>
        </button>

        <button onclick="recalculatePayroll()" class="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-blue-600">calculate</span>
          <span>إعادة احتساب الحوافز والمخالفات</span>
        </button>

        <button onclick="generateWpsFile()" class="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold transition-all shadow-xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-emerald-400">download</span>
          <span>توليد ملف حماية الأجور (SIF File)</span>
        </button>
      </div>
    </div>

    <!-- Main Canvas Content -->
    <div class="px-6 py-4 flex flex-col gap-4">
      <!-- 4 Overview Metric Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">إجمالي صافي المسير المستحق</div>
            <div id="kpiNetPayroll" class="text-xl font-black text-slate-900 mt-1">19,420 <span class="text-xs font-normal text-slate-400">ر.س</span></div>
            <div class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">account_balance</span>
              <span>جاهز للصرف عبر مصرف الراجحي</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">payments</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">السائقون المشمولون بالمسير</div>
            <div id="kpiTotalDriversPayroll" class="text-xl font-black text-slate-900 mt-1">4 <span class="text-xs font-normal text-slate-400">سائقين</span></div>
            <div class="text-[11px] text-blue-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">badge</span>
              <span>100% حسابات بنكية موثقة IBAN</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">groups</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">اقتطاعات المخالفات والسلف</div>
            <div class="text-xl font-black text-slate-900 mt-1">500 <span class="text-xs font-normal text-rose-600">ر.س</span></div>
            <div class="text-[11px] text-rose-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">remove_circle</span>
              <span>مخالفة ساهر رقم VIO-982140521</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">price_check</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">نسبة الامتثال لنظام WPS</div>
            <div class="text-xl font-black text-slate-900 mt-1">100% <span class="text-xs font-normal text-emerald-600">موثق</span></div>
            <div class="text-[11px] text-slate-500 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">verified</span>
              <span>مطابق لضوابط وزارة الموارد البشرية</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">shield</span>
          </div>
        </div>
      </div>

      <!-- Payroll Table Section -->
      <div class="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
        <!-- Section Bar -->
        <div class="px-5 py-3 border-b border-slate-200/80 flex flex-nowrap overflow-x-auto no-scrollbar items-center justify-between gap-3 bg-slate-50/50">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-emerald-600 text-lg">receipt_long</span>
            <span class="text-xs font-bold text-slate-900">جدول استحقاقات مسير الرواتب والحوافز (Payroll Details)</span>
            <span id="payrollRowsBadge" class="text-[11px] px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 font-bold">4 قسائم</span>
          </div>
          <div class="flex items-center gap-2 text-xs text-slate-500">
            <span>الفترة: 01 مارس — 15 مارس 2025</span>
          </div>
        </div>

        <!-- Table -->
        <div class="w-full overflow-x-auto">
          <table class="w-full text-right border-collapse">
            <thead>
              <tr class="bg-slate-50/80 text-slate-600 text-xs font-bold border-b border-slate-200">
                <th class="py-2.5 px-4 w-12 text-center">#</th>
                <th class="py-2.5 px-4">السائق والحساب البنكي</th>
                <th class="py-2.5 px-4">النموذج التشغيلي</th>
                <th class="py-2.5 px-4 text-left">الأساسي (SAR)</th>
                <th class="py-2.5 px-4 text-left">العمولات والحوافز</th>
                <th class="py-2.5 px-4 text-left">الاستقطاعات</th>
                <th class="py-2.5 px-4 text-left">الصافي المستحق</th>
                <th class="py-2.5 px-4 text-center">حالة WPS</th>
                <th class="py-2.5 px-4 text-center w-24">إجراءات</th>
              </tr>
            </thead>
            <tbody id="payrollTableTbody" class="divide-y divide-slate-100 text-xs"></tbody>
          </table>
        </div>
      </div>
    </div>
  </main>
</div>

<!-- Modern Toast Notification -->
<div id="asateelToast" class="fixed bottom-5 left-5 z-50 hidden items-center gap-2.5 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-800 transition-all">
  <span id="toastIcon" class="material-symbols-outlined text-base text-emerald-400">check_circle</span>
  <span id="toastMsg">تمت العملية بنجاح</span>
</div>`,
  inlineScripts: [],
};
