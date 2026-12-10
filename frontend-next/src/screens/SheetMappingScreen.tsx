// Pure Next.js 15 TypeScript Screen Module: SheetMappingScreen (sheet-mapping)
export const SheetMappingScreenData = {
  slug: "sheet-mapping",
  componentName: "SheetMappingScreen",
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
        <a aria-current="page" class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-colors bg-primary-container text-surface-container font-semibold shadow-sm" data-path="sheet-mapping" href="/sheet-mapping">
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
      <input class="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-800 placeholder:text-slate-400 rounded-xl pr-10 pl-12 py-2 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-xs transition-all shadow-2xs" placeholder="بحث شامل في مطابقة الشيتات: اسم العمود، كود القالب، دالة التحويل..." type="text"/>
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
      <!-- Title & Template Selector -->
      <div class="flex items-center gap-3 shrink min-w-0 flex-nowrap">
        <div class="flex items-center gap-2 shrink min-w-0">
          <div class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <span class="material-symbols-outlined text-base">sync_alt</span>
          </div>
          <h1 class="text-base font-extrabold text-slate-900 tracking-tight truncate whitespace-nowrap">مطابقة شيتات الأسطول والسماسرة (Schema Mapping & ETL)</h1>
        </div>

        <div class="h-4 w-px bg-slate-200"></div>

        <!-- Template Selector Dropdown connected to Backend -->
        <div class="flex items-center gap-2">
          <span class="text-xs text-slate-500 font-medium">قالب المطابقة:</span>
          <select id="sheetTemplateSelector" class="text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200/90 rounded-xl px-3 py-1.5 font-bold text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all">
            <option value="TPL-JAHEZ-V2">جاهز الدولية (Jahez Logistics Schema v2)</option>
            <option value="TPL-HUNGER-STD">هنقرستيشن (HungerStation Courier Settlements)</option>
            <option value="TPL-RKZ-3PL">شركة ركائز اللوجستية (Rkz 3PL Reconciliation)</option>
          </select>
        </div>

        <div id="templateStatusBadge" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span id="templateStatusText">قالب معتمد • تطابق 99.8%</span>
        </div>
      </div>

      <!-- Action Suite -->
      <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
        <button id="addRuleBtn" onclick="openAddRuleModal()" class="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-blue-600">add</span>
          <span>إضافة قاعدة حقل جديدة +</span>
        </button>
        <button id="dryRunTriggerBtn" onclick="runDryRun(true)" class="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer">
          <span class="material-symbols-outlined text-sm" id="dryRunIcon">science</span>
          <span id="dryRunBtnLabel">تشغيل محاكاة المطابقة (Dry-run)</span>
        </button>
        <button id="saveTemplateBtn" onclick="saveTemplateToBackend()" class="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold transition-all shadow-xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-emerald-400">cloud_upload</span>
          <span>حفظ وتحديث القالب بالباك اند</span>
        </button>
      </div>
    </div>

    <!-- Main Canvas Content -->
    <div class="px-6 py-4 flex flex-col gap-4">
      <!-- 4 Overview Metric Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">إجمالي الحقول المربوطة</div>
            <div id="kpiMappedFields" class="text-xl font-black text-slate-900 mt-1">7 / 8 <span class="text-xs font-normal text-slate-400">حقول</span></div>
            <div class="text-[11px] text-blue-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">check_circle</span>
              <span>95% اكتمال المخطط المعياري</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">database</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">قواعد التحويل النشطة</div>
            <div id="kpiActiveRules" class="text-xl font-black text-slate-900 mt-1">3 <span class="text-xs font-normal text-slate-400">دوال</span></div>
            <div class="text-[11px] text-amber-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">auto_fix_high</span>
              <span>Regex Clean • ISO Date • ÷100</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">functions</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">دقة الفحص الأخير (Match Rate)</div>
            <div id="kpiAccuracyRate" class="text-xl font-black text-slate-900 mt-1">99.8% <span class="text-xs font-normal text-emerald-600">مطابقة</span></div>
            <div class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">verified</span>
              <span id="kpiAccuracySub">1,480 صفا تمت محاكاتها بنجاح</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">task_alt</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">سرعة محرك التحويل (Throughput)</div>
            <div id="kpiThroughput" class="text-xl font-black text-slate-900 mt-1">1,640 <span class="text-xs font-normal text-slate-400">صف/ثانية</span></div>
            <div class="text-[11px] text-slate-500 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">speed</span>
              <span id="kpiLatency">زمن المعالجة: 118ms</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">bolt</span>
          </div>
        </div>
      </div>

      <!-- Main Visual Mapping Matrix Section -->
      <div class="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
        <!-- Section Bar -->
        <div class="px-5 py-3 border-b border-slate-200/80 flex flex-nowrap overflow-x-auto no-scrollbar items-center justify-between gap-3 bg-slate-50/50">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-blue-600 text-lg">schema</span>
            <span class="text-xs font-bold text-slate-900">مصفوفة ربط الأعمدة وقواعد التحويل (ETL Mapping Matrix)</span>
            <span id="matrixRulesCountBadge" class="text-[11px] px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 font-bold">7 قواعد نشطة</span>
          </div>
          <div class="flex items-center gap-2 text-xs text-slate-500">
            <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> مطابقة مباشرة 1:1</span>
            <span class="inline-flex items-center gap-1 mr-3"><span class="w-2 h-2 rounded-full bg-amber-500"></span> تحويل برمجي</span>
            <span class="inline-flex items-center gap-1 mr-3"><span class="w-2 h-2 rounded-full bg-slate-400"></span> حقل اختياري غير متوفر</span>
          </div>
        </div>

        <!-- Matrix Table -->
        <div class="w-full overflow-x-auto">
          <table class="w-full text-right border-collapse">
            <thead>
              <tr class="bg-slate-50/80 text-slate-600 text-xs font-bold border-b border-slate-200">
                <th class="py-2.5 px-4 w-12 text-center">#</th>
                <th class="py-2.5 px-4 w-1/3">العمود المصدر في شيت الشريك (Source Column & Sample)</th>
                <th class="py-2.5 px-4 w-1/3">دالة التحويل والمعالجة (ETL Transformer)</th>
                <th class="py-2.5 px-4 w-1/4">الحقل المستهدف في نظام أساطيل (Canonical Target)</th>
                <th class="py-2.5 px-4 text-center w-24">الحالة</th>
              </tr>
            </thead>
            <tbody id="mappingMatrixTbody" class="divide-y divide-slate-100 text-xs"></tbody>
          </table>
        </div>
      </div>

      <!-- Live Transformed Sample Preview Section -->
      <div class="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
        <!-- Section Bar -->
        <div class="px-5 py-3 border-b border-slate-200/80 flex flex-nowrap overflow-x-auto no-scrollbar items-center justify-between gap-3 bg-slate-50/50">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-emerald-600 text-lg">preview</span>
            <span class="text-xs font-bold text-slate-900">جدول المعاينة الفورية بعد التحويل (Live Transformation Preview)</span>
            <span class="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">بيانات حية من NestJS</span>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="runDryRun(true)" class="flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer shadow-2xs">
              <span class="material-symbols-outlined text-sm">refresh</span>
              <span>إعادة التشغيل</span>
            </button>
            <button onclick="exportSampleCsv()" class="flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer">
              <span class="material-symbols-outlined text-sm">download</span>
              <span>تصدير عينة النتائج (CSV)</span>
            </button>
          </div>
        </div>

        <!-- Preview Table -->
        <div class="w-full overflow-x-auto">
          <table class="w-full text-right border-collapse">
            <thead>
              <tr class="bg-slate-50/80 text-slate-600 text-xs font-bold border-b border-slate-200">
                <th class="py-2.5 px-4 text-center w-12">#</th>
                <th class="py-2.5 px-4">رقم الطلب المعياري</th>
                <th class="py-2.5 px-4">هوية السائق (نظيفة)</th>
                <th class="py-2.5 px-4">توقيت الاستلام (ISO-8601)</th>
                <th class="py-2.5 px-4 text-center">المسافة</th>
                <th class="py-2.5 px-4 text-left">رسوم التوصيل</th>
                <th class="py-2.5 px-4 text-left">غرامة التأخير</th>
                <th class="py-2.5 px-4 text-left">التحصيل (COD)</th>
                <th class="py-2.5 px-4 text-center">حالة السجل</th>
              </tr>
            </thead>
            <tbody id="dryRunPreviewTbody" class="divide-y divide-slate-100 text-xs"></tbody>
          </table>
        </div>
        <div class="px-5 py-2.5 bg-slate-50/60 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <div id="previewFooterInfo">عرض أول 4 سجلات معالجة لحظياً عبر محرك المطابقة في NestJS (جاهزية الترحيل لطوابير الاستيراد: 100%)</div>
          <div class="flex items-center gap-1 text-emerald-700 font-bold">
            <span class="material-symbols-outlined text-xs">verified</span>
            <span>تم التحقق من مطابقة الحقول الإلزامية</span>
          </div>
        </div>
      </div>
    </div>
  </main>
</div>

<!-- Modal: Add New Field Mapping Rule -->
<div id="addRuleModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs">
  <div class="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg p-5 flex flex-col gap-4">
    <div class="flex items-center justify-between border-b border-slate-200 pb-3">
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-blue-600">add_link</span>
        <h3 class="text-sm font-bold text-slate-900">إضافة قاعدة ربط حقل جديد لقالب المطابقة</h3>
      </div>
      <button onclick="closeAddRuleModal()" class="text-slate-400 hover:text-slate-600 cursor-pointer">
        <span class="material-symbols-outlined">close</span>
      </button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
      <div>
        <label class="block text-slate-600 font-semibold mb-1">اسم العمود بالشيت (Source Column)</label>
        <input id="modalSourceCol" type="text" placeholder="مثال: client_order_id" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      </div>
      <div>
        <label class="block text-slate-600 font-semibold mb-1">نوع البيانات (Data Type)</label>
        <select id="modalSourceType" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100">
          <option value="String">نص (String / Alphanumeric)</option>
          <option value="DateTime">تاريخ ووقت (DateTime)</option>
          <option value="Integer (Halalas)">رقم صحيح (هللات / Halalas)</option>
          <option value="Float">رقم عشري (Float / KM)</option>
          <option value="Decimal">مبلغ مالي (Decimal SAR)</option>
        </select>
      </div>
      <div>
        <label class="block text-slate-600 font-semibold mb-1">عينة قيمة من الشيت (Sample Value)</label>
        <input id="modalSampleValue" type="text" placeholder="مثال: ORD-88910" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      </div>
      <div>
        <label class="block text-slate-600 font-semibold mb-1">الحقل المستهدف بنظام أساطيل (Canonical)</label>
        <select id="modalTargetField" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100">
          <option value="std_order_id">رقم الطلب المعياري (std_order_id) *</option>
          <option value="driver_national_id">هوية السائق الوطنية (driver_national_id) *</option>
          <option value="pickup_datetime">توقيت الاستلام (pickup_datetime) *</option>
          <option value="computed_distance_km">المسافة الفعلية بالكيلومتر (computed_distance_km)</option>
          <option value="net_delivery_fee">رسوم التوصيل الصافية (net_delivery_fee) *</option>
          <option value="delay_penalty_deduction">غرامة التأخير (delay_penalty_deduction)</option>
          <option value="cod_collected_amount">مبلغ التحصيل النقدي (cod_collected_amount)</option>
          <option value="dropoff_datetime">توقيت التسليم النهائي (dropoff_datetime)</option>
          <option value="notes_memo">ملاحظات إضافية (notes_memo)</option>
        </select>
      </div>
      <div class="md:col-span-2">
        <label class="block text-slate-600 font-semibold mb-1">دالة التحويل والمعالجة البرمجية (ETL Transformer)</label>
        <select id="modalTransformRule" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100">
          <option value="DIRECT_1_TO_1">مطابقة مباشرة 1:1 بدون أي تحويل (Direct Pass)</option>
          <option value="REGEX_STRIP_PREFIX">إزالة بادئة الدولة والهاتف (+966 / 0) عبر Regex Clean</option>
          <option value="PARSE_ISO8601_AST">تحويل صيغة التاريخ والوقت إلى ISO-8601 بتوقيت الرياض</option>
          <option value="DIVIDE_100_HALALA_TO_SAR">تحويل الهللات إلى ريال سعودي عبر القسمة على 100</option>
          <option value="DIRECT_FLOAT">استخراج الأرقام العشرية للمسافة وتجاهل رمز KM</option>
          <option value="DIRECT_DECIMAL">تحويل الأرقام العشرية للمبالغ المالية (Decimal)</option>
        </select>
      </div>
    </div>

    <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
      <button onclick="closeAddRuleModal()" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer">إلغاء</button>
      <button onclick="submitNewRule()" class="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-xs cursor-pointer">إضافة القاعدة للقالب</button>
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
