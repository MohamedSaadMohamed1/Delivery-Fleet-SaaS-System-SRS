// Pure Next.js 15 TypeScript Screen Module: CustodyInspectionsScreen (custody-inspections)
export const CustodyInspectionsScreenData = {
  slug: "custody-inspections",
  componentName: "CustodyInspectionsScreen",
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
        <a aria-current="page" class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-colors bg-primary-container text-surface-container font-semibold shadow-sm" data-path="custody-inspections" href="/custody-inspections">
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
      <input class="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-800 placeholder:text-slate-400 rounded-xl pr-10 pl-12 py-2 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-xs transition-all shadow-2xs" placeholder="بحث شامل: رقم المحضر، لوحة المركبة، السائق..." type="text"/>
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
            <span class="material-symbols-outlined text-base">fact_check</span>
          </div>
          <h1 class="text-base font-extrabold text-slate-900 tracking-tight truncate whitespace-nowrap">سجل فحص العهدة الميداني والتسليم (Custody Inspections)</h1>
        </div>

        <div class="h-4 w-px bg-slate-200"></div>

        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span id="custodyCountBadge">محاضر موثقة رقمياً • توقيع إلكتروني</span>
        </div>
      </div>

      <!-- Action Suite -->
      <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
        <button onclick="fetchCustodyFromBackend()" class="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-slate-500">refresh</span>
          <span>تحديث</span>
        </button>

        <button onclick="openSubmitCustodyModal()" class="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold transition-all shadow-xs cursor-pointer">
          <span class="material-symbols-outlined text-sm">add_photo_alternate</span>
          <span>تسجيل فحص عهدة جديد +</span>
        </button>
      </div>
    </div>

    <!-- Main Canvas Content -->
    <div class="px-6 py-4 flex flex-col gap-4">
      <!-- 4 Overview Metric Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">إجمالي محاضر الفحص المعتمدة</div>
            <div id="kpiTotalCustody" class="text-xl font-black text-slate-900 mt-1">2 <span class="text-xs font-normal text-slate-400">محاضر</span></div>
            <div class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">verified</span>
              <span>100% توقيع رقمي معتمد</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">task_alt</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">فحص الجوانب الأربعة (4-Sides)</div>
            <div class="text-xl font-black text-slate-900 mt-1">100% <span class="text-xs font-normal text-slate-400">مكتمل</span></div>
            <div class="text-[11px] text-blue-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">photo_camera</span>
              <span>صور عالية الدقة موثقة</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">photo_library</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">تجهيزات العهدة الميدانية</div>
            <div class="text-xl font-black text-slate-900 mt-1">100% <span class="text-xs font-normal text-emerald-600">سليمة</span></div>
            <div class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">check_circle</span>
              <span>حقيبة حرارية • جهاز POS • شاحن</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">inventory_2</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">مطابقة العداد ونقاوة المركبة</div>
            <div class="text-xl font-black text-slate-900 mt-1">99.8% <span class="text-xs font-normal text-slate-400">دقة</span></div>
            <div class="text-[11px] text-slate-500 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">speed</span>
              <span>معدل الوقود 85% • نظافة ممتازة</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">auto_fix_high</span>
          </div>
        </div>
      </div>

      <!-- Custody Table Section -->
      <div class="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">
        <!-- Section Bar -->
        <div class="px-5 py-3 border-b border-slate-200/80 flex flex-nowrap overflow-x-auto no-scrollbar items-center justify-between gap-3 bg-slate-50/50">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-blue-600 text-lg">fact_check</span>
            <span class="text-xs font-bold text-slate-900">سجل عمليات استلام وتسليم العهدة (Custody Inspection Logs)</span>
            <span id="custodyRowsBadge" class="text-[11px] px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 font-bold">2 محاضر</span>
          </div>
          <span class="text-[11px] text-slate-500 font-medium">موثق بالصور والتوقيع الرقمي للمشرف والسائق</span>
        </div>

        <!-- Table -->
        <div class="w-full overflow-x-auto">
          <table class="w-full text-right border-collapse">
            <thead>
              <tr class="bg-slate-50/80 text-slate-600 text-xs font-bold border-b border-slate-200">
                <th class="py-2.5 px-4 w-12 text-center">#</th>
                <th class="py-2.5 px-4">رقم المحضر والجلسة</th>
                <th class="py-2.5 px-4">المركبة واللوحة</th>
                <th class="py-2.5 px-4">السائق المعتمد والقناة</th>
                <th class="py-2.5 px-4 text-center">العداد ومستوى الوقود</th>
                <th class="py-2.5 px-4 text-center">الحقيبة وجهاز POS</th>
                <th class="py-2.5 px-4 text-center">الحالة والاعتماد</th>
                <th class="py-2.5 px-4 text-center w-28">الصور والمحضر</th>
              </tr>
            </thead>
            <tbody id="custodyTableTbody" class="divide-y divide-slate-100 text-xs"></tbody>
          </table>
        </div>
      </div>
    </div>
  </main>
</div>

<!-- Modal: New Custody Inspection -->
<div id="submitCustodyModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs">
  <div class="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg p-5 flex flex-col gap-4">
    <div class="flex items-center justify-between border-b border-slate-200 pb-3">
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-blue-600">fact_check</span>
        <h3 class="text-sm font-bold text-slate-900">تسجيل محضر فحص عهدة جديد</h3>
      </div>
      <button onclick="closeSubmitCustodyModal()" class="text-slate-400 hover:text-slate-600 cursor-pointer">
        <span class="material-symbols-outlined">close</span>
      </button>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
      <div>
        <label class="block text-slate-600 font-semibold mb-1">لوحة المركبة *</label>
        <input id="modalCustodyPlate" type="text" value="4102 ب د ل" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 font-bold"/>
      </div>
      <div>
        <label class="block text-slate-600 font-semibold mb-1">السائق المستلم / المسلم *</label>
        <input id="modalCustodyDriver" type="text" value="طارق بن سعد الزهراني" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 font-medium"/>
      </div>
      <div>
        <label class="block text-slate-600 font-semibold mb-1">نوع العملية</label>
        <select id="modalCustodyType" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100">
          <option value="CHECKOUT_SHIFT_START">تسليم بداية وردية (خروج للتشغيل)</option>
          <option value="CHECKIN_SHIFT_END">استلام نهاية وردية (عودة للساحة)</option>
        </select>
      </div>
      <div>
        <label class="block text-slate-600 font-semibold mb-1">قراءة العداد (كم)</label>
        <input id="modalCustodyOdo" type="number" value="64520" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"/>
      </div>
    </div>

    <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
      <button onclick="closeSubmitCustodyModal()" class="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer">إلغاء</button>
      <button onclick="submitNewCustodyLog()" class="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-xs cursor-pointer">توثيق واعتماد المحضر</button>
    </div>
  </div>
</div>

<!-- Modal: Custody Photos Viewer -->
<div id="custodyPhotosModal" class="hidden fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
  <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
    <div class="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <span class="material-symbols-outlined text-xl">photo_library</span>
        </div>
        <div>
          <h3 id="photoModalTitle" class="text-sm font-black text-slate-900">صور محضر الفحص الفني للعهدة</h3>
          <p id="photoModalSubtitle" class="text-xs text-slate-500 font-medium">اللوحة: --- | السائق: ---</p>
        </div>
      </div>
      <button onclick="closeCustodyPhotosModal()" class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer">
        <span class="material-symbols-outlined text-lg">close</span>
      </button>
    </div>

    <div class="p-6 overflow-y-auto">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4" id="photoModalGrid">
        <!-- 4 Photo Cards will be dynamically injected here -->
      </div>
    </div>

    <div class="flex items-center justify-between px-6 py-3 border-t border-slate-100 bg-slate-50 text-xs text-slate-500">
      <span id="photoModalOdo" class="font-mono font-bold text-slate-700">قراءة العداد: --- كم</span>
      <button onclick="closeCustodyPhotosModal()" class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold transition-colors cursor-pointer">إغلاق</button>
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
