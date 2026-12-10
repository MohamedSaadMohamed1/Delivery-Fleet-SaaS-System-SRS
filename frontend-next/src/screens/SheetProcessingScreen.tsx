// Pure Next.js 15 TypeScript Screen Module: SheetProcessingScreen (sheet-processing)
export const SheetProcessingScreenData = {
  slug: "sheet-processing",
  componentName: "SheetProcessingScreen",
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
        <a aria-current="page" class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-colors bg-primary-container text-surface-container font-semibold shadow-sm" data-path="sheet-processing" href="/sheet-processing">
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
      <input class="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-800 placeholder:text-slate-400 rounded-xl pr-10 pl-12 py-2 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-xs transition-all shadow-2xs" placeholder="بحث شامل: رقم الدفعة، اسم الشريك، اسم الملف..." type="text"/>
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
      <!-- Title & Live Engine Badge -->
      <div class="flex items-center gap-3 shrink min-w-0 flex-nowrap">
        <div class="flex items-center gap-2 shrink min-w-0">
          <div class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <span class="material-symbols-outlined text-base">receipt_long</span>
          </div>
          <h1 class="text-base font-extrabold text-slate-900 tracking-tight truncate whitespace-nowrap">طوابير معالجة وتدقيق الشيتات (Async Queues)</h1>
        </div>

        <div class="h-4 w-px bg-slate-200"></div>

        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>محرك المعالجة نشط (BullMQ) • 1,420 سجل/ثانية</span>
        </div>
      </div>

      <!-- Action Suite -->
      <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
        <button onclick="fetchQueuesFromBackend()" class="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-slate-500">refresh</span>
          <span>تحديث الطابور</span>
        </button>

        <a href="/sheet-mapping" class="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs">
          <span class="material-symbols-outlined text-sm text-blue-600">sync_alt</span>
          <span>محرك مطابقة القوالب</span>
        </a>

        <button onclick="openUploadSheetModal()" class="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold transition-all shadow-xs cursor-pointer">
          <span class="material-symbols-outlined text-sm">cloud_upload</span>
          <span>رفع شيت إنجاز جديد +</span>
        </button>
      </div>
    </div>

    <!-- Main Canvas Content -->
    <div class="px-6 py-4 flex flex-col gap-4">
      <!-- 4 Overview Metric Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">إجمالي الدفعات المعالجة اليوم</div>
            <div id="kpiTotalBatches" class="text-xl font-black text-slate-900 mt-1">3 <span class="text-xs font-normal text-slate-400">دفعات</span></div>
            <div class="text-[11px] text-blue-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">folder_zip</span>
              <span>جاهز • هنقرستيشن • نون</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">layers</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">إجمالي الرحلات المدققة</div>
            <div id="kpiTotalAuditedOrders" class="text-xl font-black text-slate-900 mt-1">46,280 <span class="text-xs font-normal text-slate-400">رحلة</span></div>
            <div class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">verified</span>
              <span>45,632 رحلة مطابقة 100%</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">task_alt</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">نسبة السجلات المطابقة بنجاح</div>
            <div id="kpiMatchSuccessRate" class="text-xl font-black text-slate-900 mt-1">98.6% <span class="text-xs font-normal text-emerald-600">جاهز للصرف</span></div>
            <div class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">payments</span>
              <span>مرحلة لقيود الـ GL ومسيرات WPS</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">account_balance_wallet</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">سجلات تحتاج مراجعة أو تصحيح</div>
            <div id="kpiConflictRows" class="text-xl font-black text-slate-900 mt-1">648 <span class="text-xs font-normal text-amber-600">تعارض</span></div>
            <div class="text-[11px] text-amber-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">warning</span>
              <span>1.4% فقط من إجمالي السجلات</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">troubleshoot</span>
          </div>
        </div>
      </div>

      <!-- Main Layout: Active Queues Table (8 cols) + Instant Resolver (4 cols) -->
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <!-- Queues Table -->
        <div class="xl:col-span-8 bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
          <div class="px-5 py-3 border-b border-slate-200/80 flex flex-nowrap overflow-x-auto no-scrollbar items-center justify-between gap-3 bg-slate-50/50">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-blue-600 text-lg">view_list</span>
              <span class="text-xs font-bold text-slate-900">طوابير معالجة شيتات المنصات (Live Queue Monitor)</span>
              <span id="queueItemsCountBadge" class="text-[11px] px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 font-bold">3 دفعات</span>
            </div>
          </div>

          <div class="w-full overflow-x-auto">
            <table class="w-full text-right border-collapse">
              <thead>
                <tr class="bg-slate-50/80 text-slate-600 text-xs font-bold border-b border-slate-200">
                  <th class="py-2.5 px-4">رقم الدفعة والمنصة</th>
                  <th class="py-2.5 px-4">اسم الملف والحجم</th>
                  <th class="py-2.5 px-4 text-center">إجمالي السجلات</th>
                  <th class="py-2.5 px-4 text-center">المقبولة / المعزولة</th>
                  <th class="py-2.5 px-4 text-center">السرعة والمدة</th>
                  <th class="py-2.5 px-4 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody id="sheetQueuesTbody" class="divide-y divide-slate-100 text-xs"></tbody>
            </table>
          </div>
        </div>

        <!-- Side Panel: Conflict Resolver -->
        <div class="xl:col-span-4 bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col gap-3">
          <div class="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-amber-600 text-base">troubleshoot</span>
              <h3 class="text-xs font-bold text-slate-900">حل التعارضات اللحظي (Conflict Resolver)</h3>
            </div>
            <span class="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">عاجل</span>
          </div>

          <!-- Conflict Sample 1 -->
          <div class="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-bold text-slate-800">سجل #ORD-99120 • نون مينتس</span>
              <span class="text-[10px] text-rose-600 font-bold bg-rose-50 px-1.5 py-0.5 rounded">فارق زمني غير منطقي</span>
            </div>
            <p class="text-[11px] text-slate-600 leading-relaxed">
              فارق توقيت استلام وتسليم الطلب في الشيت <span class="font-bold text-slate-900">دقيقتان لمسافة 8.4 كم</span> بحسب إحداثيات التتبع الفعلي.
            </p>
            <div class="flex items-center gap-2 pt-1">
              <button onclick="resolveConflict('APPROVE')" class="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer">
                اعتماد استثنائي
              </button>
              <button onclick="resolveConflict('ISOLATE')" class="flex-1 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold transition-all cursor-pointer">
                عزل للتدقيق
              </button>
            </div>
          </div>

          <!-- Compliance Note -->
          <div class="p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-[11px] text-blue-900 flex items-start gap-2">
            <span class="material-symbols-outlined text-sm text-blue-600 shrink-0 mt-0.5">verified_user</span>
            <div>
              <span class="font-bold block">التوافق مع نظام حماية الأجور (WPS):</span>
              <span>السجلات المعتمدة 100% فقط هي التي ترحل آلياً إلى مسير الرواتب نصف الشهري.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</div>

<!-- Modal: Upload New Sheet -->
<div id="uploadSheetModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs">
  <div class="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg p-5 flex flex-col gap-4">
    <div class="flex items-center justify-between border-b border-slate-200 pb-3">
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-blue-600">cloud_upload</span>
        <h3 class="text-sm font-bold text-slate-900">رفع وإدراج شيت إنجاز في طابور المعالجة</h3>
      </div>
      <button onclick="closeUploadSheetModal()" class="text-slate-400 hover:text-slate-600 cursor-pointer">
        <span class="material-symbols-outlined">close</span>
      </button>
    </div>

    <div class="flex flex-col gap-3 text-xs">
      <div>
        <label class="block text-slate-600 font-semibold mb-1">الشريك / المنصة المصدر *</label>
        <select id="modalUploadPartner" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100">
          <option value="PRT-JAHEZ">شركة جاهز الدولية (Jahez)</option>
          <option value="PRT-HUNGER">هنقرستيشن (HungerStation)</option>
          <option value="PRT-NOON">نون مينتس (Noon Minutes)</option>
          <option value="PRT-RKZ">شركة ركائز اللوجستية 3PL</option>
        </select>
      </div>
      <div>
        <label class="block text-slate-600 font-semibold mb-1">اسم ملف الإنجاز *</label>
        <input id="modalUploadFileName" type="text" placeholder="مثال: jahez_settlement_march_wk3.xlsx" value="partner_settlement_batch_2025.xlsx" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      </div>
      <div>
        <label class="block text-slate-600 font-semibold mb-1">تقدير عدد السجلات (الرحلات)</label>
        <input id="modalUploadRows" type="number" value="12500" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      </div>
      <div class="p-4 bg-slate-50 border-2 border-dashed border-slate-300 rounded-xl text-center flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:bg-slate-100/70 transition-colors">
        <span class="material-symbols-outlined text-2xl text-blue-600">upload_file</span>
        <span class="font-bold text-slate-800">اسحب وأفلت ملف الشيت (.XLSX / .CSV) هنا</span>
        <span class="text-[10px] text-slate-400">الحد الأقصى للملف: 150 ميجابايت</span>
      </div>
    </div>

    <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
      <button onclick="closeUploadSheetModal()" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer">إلغاء</button>
      <button onclick="submitEnqueueBatch()" class="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-xs cursor-pointer">بدء الجدولة والمعالجة</button>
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
