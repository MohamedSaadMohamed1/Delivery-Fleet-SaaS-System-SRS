// Pure Next.js 15 TypeScript Screen Module: ContractsPricingScreen (contracts-pricing)
export const ContractsPricingScreenData = {
  slug: "contracts-pricing",
  componentName: "ContractsPricingScreen",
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
        <a aria-current="page" class="flex items-center gap-space-sm px-space-sm py-2 rounded-lg transition-colors bg-primary-container text-surface-container font-semibold shadow-sm" data-path="contracts-pricing" href="/contracts-pricing">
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
      <input class="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white text-slate-800 placeholder:text-slate-400 rounded-xl pr-10 pl-12 py-2 border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-xs transition-all shadow-2xs" placeholder="بحث شامل في العقود والتسعير: اسم السمسار، رقم العقد، السجل التجاري..." type="text"/>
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
    <!-- Sub-Header & Action Command Bar -->
    <div class="px-6 py-2.5 bg-white border-b border-slate-200/80 flex flex-nowrap overflow-x-auto no-scrollbar items-center justify-between gap-3 relative shadow-2xs">
      <!-- Title & Partner Selector -->
      <div class="flex items-center gap-3 shrink min-w-0 flex-nowrap">
        <div class="flex items-center gap-2 shrink min-w-0">
          <div class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <span class="material-symbols-outlined text-base">request_quote</span>
          </div>
          <h1 class="text-base font-extrabold text-slate-900 tracking-tight truncate whitespace-nowrap">عقود السماسرة ولوائح التسعير الديناميكي</h1>
        </div>

        <div class="h-4 w-px bg-slate-200"></div>

        <!-- Broker Selector Dropdown connected to Backend -->
        <div class="flex items-center gap-2">
          <span class="text-xs text-slate-500 font-medium">السمسار / الشريك:</span>
          <select id="partnerContractSelector" class="text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200/90 rounded-xl px-3 py-1.5 font-bold text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-100">
            <option value="PRT-RKZ">شركة ركائز اللوجستية (3PL-RKZ-01)</option>
            <option value="PRT-JAHEZ">شركة جاهز الدولية (JHZ-KSA-9941)</option>
            <option value="PRT-MASAR">مؤسسة المسار السريع (3PL-MSR-02)</option>
            <option value="PRT-NAJD">شركة أساطيل نجد (3PL-NJD-03)</option>
            <option value="PRT-BAYRAQ">مجموعة البيرق لتوريد الأساطيل (3PL-BYR-04)</option>
            <option value="PRT-KEETA">كيتا السعودية (KTA-2025-01)</option>
          </select>
        </div>

        <div id="contractActiveBadge" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>عقد نشط • سارٍ لعام 2026</span>
        </div>
      </div>

      <!-- Action Suite -->
      <div class="flex items-center gap-2 shrink-0 flex-nowrap whitespace-nowrap">
        <button onclick="openAddTierModal()" class="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer shrink-0 whitespace-nowrap">
          <span class="material-symbols-outlined text-sm">add</span>
          <span>إضافة شريحة جديدة +</span>
        </button>
        <button onclick="window.asateelExportContractPDF()" class="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-rose-600">picture_as_pdf</span>
          <span>تصدير العقد (PDF)</span>
        </button>
        <button onclick="saveContractToBackend()" class="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold transition-all shadow-xs cursor-pointer">
          <span class="material-symbols-outlined text-sm text-emerald-400">cloud_upload</span>
          <span>حفظ التعديلات في الباك اند</span>
        </button>
      </div>
    </div>

    <!-- Main Canvas Content -->
    <div class="px-6 py-4 flex flex-col gap-4">
      <!-- 4 Overview Metric Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">النموذج التعاقدي المعتمد</div>
            <div id="kpiPricingModel" class="text-base font-black text-slate-900 mt-1">Per-Drop + Peak Surge</div>
            <div class="text-[11px] text-blue-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">tune</span>
              <span>تسعير مسافات + ذروة</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">payments</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">الضمان البنكي والاعتماد</div>
            <div id="kpiBankGuarantee" class="text-xl font-black text-slate-900 mt-1">500,000 <span class="text-xs font-normal text-slate-400">ر.س</span></div>
            <div id="kpiBankName" class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">verified_user</span>
              <span>بنك الرياض • موثق TGA</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">account_balance</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">مستهدف الالتزام بـ SLA</div>
            <div id="kpiSlaTarget" class="text-xl font-black text-slate-900 mt-1">98.8% <span class="text-xs font-normal text-slate-400">حد أدنى</span></div>
            <div class="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">timer</span>
              <span>ضمن 35 دقيقة للطلب</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">verified</span>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <div class="text-xs font-semibold text-slate-500">دورة الفوترة والمطابقة</div>
            <div id="kpiBillingCycle" class="text-base font-black text-slate-900 mt-1">نصف شهرية (15 يوم)</div>
            <div class="text-[11px] text-slate-500 font-medium mt-1 flex items-center gap-1">
              <span class="material-symbols-outlined text-xs">calendar_month</span>
              <span>المطابقة القادمة: 30 أكتوبر</span>
            </div>
          </div>
          <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <span class="material-symbols-outlined text-xl">event_repeat</span>
          </div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="bg-white p-1 rounded-xl border border-slate-200/90 shadow-2xs flex items-center gap-1.5 flex-wrap">
        <button id="tabBtnTiers" onclick="switchContractTab('tiers')" class="px-4 py-2 rounded-lg bg-blue-600 text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer">
          شرائح تسعير المسافات (Distance Tiers)
        </button>
        <button id="tabBtnSurge" onclick="switchContractTab('surge')" class="px-4 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors cursor-pointer">
          علاوات الذروة والمواسم (Surge & Peak)
        </button>
        <button id="tabBtnPenalties" onclick="switchContractTab('penalties')" class="px-4 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors cursor-pointer">
          غرامات واقتطاعات SLA
        </button>
        <button id="tabBtnFuel" onclick="switchContractTab('fuel')" class="px-4 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors cursor-pointer">
          معادلة الوقود أرامكو (Fuel Surcharge)
        </button>
        <button id="tabBtnSim" onclick="switchContractTab('sim')" class="px-4 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors cursor-pointer flex items-center gap-1">
          <span class="material-symbols-outlined text-sm text-blue-600">calculate</span>
          <span>حاسبة التسعير التفاعلية المباشرة</span>
        </button>
      </div>

      <!-- TAB 1: Distance Tiers Table View -->
      <div id="tabContentTiers" class="space-y-4">
        <div class="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div class="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200/90 flex items-center justify-between flex-wrap gap-2">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-blue-600 text-lg">schema</span>
              <h3 class="text-xs font-bold text-slate-900">مصفوفة شرائح التوصيل المعتمدة بالعقد (Rate Card Matrix)</h3>
              <span id="tiersCountBadge" class="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-mono text-[11px] font-bold border border-blue-200">4 شرائح</span>
            </div>
            <div class="flex items-center gap-2 text-xs text-slate-500">
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>مرتبط مباشرة مع محرك التسعير في NestJS</span>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-right" id="pricingTiersTable">
              <thead>
                <tr>
                  <th>رقم الشريحة واسم النطاق</th>
                  <th>نطاق المسافة (KM)</th>
                  <th>الرسوم الأساسية (Base Fee)</th>
                  <th>سعر الكيلو الإضافي</th>
                  <th>معيار وقت التوصيل (SLA)</th>
                  <th>رسوم المعالجة والمنصة</th>
                  <th>الحالة</th>
                  <th class="text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody id="pricingTiersTableBody"></tbody>
            </table>
          </div>

          <div class="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs text-slate-600">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-slate-400 text-base">info</span>
              <span>تُحسب المسافة وفقاً لخرائط الطرق الفعلية (Driving Distance) وليس الخط المستقيم (Euclidean Distance).</span>
            </div>
            <button onclick="openAddTierModal()" class="text-blue-600 hover:text-blue-800 font-bold hover:underline flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap">
              <span>+ إضافة شريحة جديدة للعقد</span>
            </button>
          </div>
        </div>
      </div>

      <!-- TAB 2: Surge Rules View -->
      <div id="tabContentSurge" class="hidden space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col justify-between gap-3">
            <div>
              <div class="flex items-center justify-between">
                <span class="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">ذروة مسائية</span>
                <span class="material-symbols-outlined text-amber-600">routine</span>
              </div>
              <h3 class="text-sm font-bold text-slate-900 mt-2">علاوة ساعات الذروة المسائية (Peak Evening)</h3>
              <p class="text-xs text-slate-600 mt-1 leading-relaxed">
                تُضاف تلقائياً للطلبات المسلمة بين الساعة 7:00 م حتى 11:30 م لتحفيز السائقين ورفع نسبة القبول.
              </p>
            </div>
            <div class="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span class="text-xs text-slate-500 font-medium">قيمة العلاوة:</span>
              <div class="flex items-center gap-1.5">
                <input id="surgePeakInput" type="number" step="0.5" value="3.50" class="w-20 px-2 py-1 text-center font-bold text-sm bg-slate-50 border border-slate-200 rounded-lg"/>
                <span class="text-xs font-bold text-slate-700">ر.س / طلب</span>
              </div>
            </div>
          </div>

          <div class="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col justify-between gap-3">
            <div>
              <div class="flex items-center justify-between">
                <span class="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold">طقس قاسي</span>
                <span class="material-symbols-outlined text-blue-600">rainy</span>
              </div>
              <h3 class="text-sm font-bold text-slate-900 mt-2">علاوة الطقس القاسي والأمطار (Severe Weather)</h3>
              <p class="text-xs text-slate-600 mt-1 leading-relaxed">
                تُفعل تلقائياً بناءً على إشعارات المركز الوطني للأرصاد في حالات الأمطار الشديدة أو العواصف الرملية.
              </p>
            </div>
            <div class="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span class="text-xs text-slate-500 font-medium">قيمة العلاوة:</span>
              <div class="flex items-center gap-1.5">
                <input id="surgeWeatherInput" type="number" step="0.5" value="5.00" class="w-20 px-2 py-1 text-center font-bold text-sm bg-slate-50 border border-slate-200 rounded-lg"/>
                <span class="text-xs font-bold text-slate-700">ر.س / طلب</span>
              </div>
            </div>
          </div>

          <div class="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs flex flex-col justify-between gap-3">
            <div>
              <div class="flex items-center justify-between">
                <span class="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">موسم رمضان</span>
                <span class="material-symbols-outlined text-emerald-600">nights_stay</span>
              </div>
              <h3 class="text-sm font-bold text-slate-900 mt-2">علاوة موسم الإفطار والسحور (Ramadan Peak)</h3>
              <p class="text-xs text-slate-600 mt-1 leading-relaxed">
                تُصرف للطلبات في ساعات ما قبل الإفطار (4:30 م إلى 6:30 م) وساعات السحور (1:30 ص إلى 3:30 ص).
              </p>
            </div>
            <div class="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span class="text-xs text-slate-500 font-medium">قيمة العلاوة:</span>
              <div class="flex items-center gap-1.5">
                <input id="surgeRamadanInput" type="number" step="0.5" value="4.00" class="w-20 px-2 py-1 text-center font-bold text-sm bg-slate-50 border border-slate-200 rounded-lg"/>
                <span class="text-xs font-bold text-slate-700">ر.س / طلب</span>
              </div>
            </div>
          </div>
        </div>

        <div class="flex justify-end">
          <button onclick="saveSurgeToBackend()" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer">
            حفظ وتحديث علاوات الذروة بالعقد
          </button>
        </div>
      </div>

      <!-- TAB 3: SLA Penalties View -->
      <div id="tabContentPenalties" class="hidden space-y-4">
        <div class="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div class="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200/90 flex items-center justify-between">
            <h3 class="text-xs font-bold text-slate-900">لائحة غرامات الإخلال بمعايير الجودة والـ SLA المعتمدة</h3>
            <span class="text-xs text-slate-500">تُخصم آلياً من المطابقة المالية الأسبوعية</span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-right">
              <thead>
                <tr>
                  <th>رمز المخالفة</th>
                  <th>وصف حالة الإخلال بالمعيار</th>
                  <th>الحد الزمني المسموح</th>
                  <th>قيمة الخصم التعاقدي</th>
                  <th>آلية الإثبات والاعتراض</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody></tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 4: Fuel Surcharge View -->
      <div id="tabContentFuel" class="hidden space-y-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200/90 shadow-2xs space-y-4">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 class="text-sm font-bold text-slate-900">معادلة ربط أسعار الوقود (Saudi Aramco Fuel Index Clause)</h3>
              <p class="text-xs text-slate-500 mt-0.5">بند تعاقدي إلزامي لحماية هوامش التشغيل ضد تقلبات أسعار الديزل الرسمية من أرامكو السعودية</p>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">بند تعاقدي نشط</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <span class="text-slate-500 block">سعر الأساس التعاقدي (ديزل):</span>
              <span class="text-xl font-bold font-mono text-slate-900 mt-1 block">1.15 ر.س / لتر</span>
              <span class="text-[11px] text-slate-400 mt-1 block">تاريخ التثبيت: 01 يناير 2025</span>
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <span class="text-slate-500 block">السعر الحالي المعتمد (أرامكو):</span>
              <span class="text-xl font-bold font-mono text-blue-600 mt-1 block">1.15 ر.س / لتر</span>
              <span class="text-[11px] text-emerald-600 font-semibold mt-1 block">مستقر (فارق 0.00 ر.س)</span>
            </div>
            <div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <span class="text-slate-500 block">معادلة التعديل التعاقدية:</span>
              <span class="text-xs font-bold text-slate-800 mt-1 block">لكل 0.10 ر.س زيادة باللتر:</span>
              <span class="text-sm font-black text-emerald-700 mt-1 block">+1.5% علاوة وقود على الطلب</span>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 5: Interactive Pricing Simulator (Direct Backend Connected) -->
      <div id="tabContentSim" class="hidden space-y-4">
        <div class="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-5">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-blue-600">calculate</span>
              <h3 class="text-sm font-bold text-slate-900">محاكي وحاسبة تسعير الطلبات المباشرة (Pricing Sandbox)</h3>
            </div>
            <span class="text-xs text-slate-500">حساب فوري متصل مع NestJS API</span>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
            <!-- Controls Column (Span 6) -->
            <div class="lg:col-span-6 space-y-4 text-xs">
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="font-bold text-slate-700">مسافة التوصيل المقدرة بالخريطة (KM):</label>
                  <span id="simKmValueDisplay" class="font-mono text-sm font-black text-blue-600">7.5 كم</span>
                </div>
                <input id="simKmSlider" type="range" min="1" max="30" step="0.5" value="7.5" oninput="runLivePriceSimulation()" class="w-full accent-blue-600 cursor-pointer"/>
              </div>

              <div class="space-y-2 pt-2 border-t border-slate-100">
                <span class="font-bold text-slate-700 block">علاوات وشروط التشغيل الاستثنائية:</span>
                <label class="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <input id="simCheckPeak" type="checkbox" onchange="runLivePriceSimulation()" class="rounded text-blue-600 focus:ring-blue-500"/>
                  <span class="font-semibold text-slate-800">تفعيل وقت الذروة المسائية (+3.50 ر.س)</span>
                </label>
                <label class="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <input id="simCheckWeather" type="checkbox" onchange="runLivePriceSimulation()" class="rounded text-blue-600 focus:ring-blue-500"/>
                  <span class="font-semibold text-slate-800">تفعيل طقس ممطر / عاصف (+5.00 ر.س)</span>
                </label>
                <label class="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <input id="simCheckRamadan" type="checkbox" onchange="runLivePriceSimulation()" class="rounded text-blue-600 focus:ring-blue-500"/>
                  <span class="font-semibold text-slate-800">تفعيل ذروة إفطار رمضان (+4.00 ر.س)</span>
                </label>
                <label class="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <input id="simCheckDelay" type="checkbox" onchange="runLivePriceSimulation()" class="rounded text-rose-600 focus:ring-rose-500"/>
                  <span class="font-semibold text-rose-700">تأخير SLA لأكثر من 45 دقيقة (خصم -5.00 ر.س)</span>
                </label>
              </div>
            </div>

            <!-- Receipt Breakdown Column (Span 6) -->
            <div class="lg:col-span-6 bg-slate-50 p-5 rounded-xl border border-slate-200 flex flex-col justify-between">
              <div class="space-y-2.5 text-xs">
                <div class="flex items-center justify-between pb-2 border-b border-slate-200 font-bold text-slate-800">
                  <span>تفاصيل الفاتورة وحساب الاستحقاق</span>
                  <span id="simMatchedTierBadge" class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-mono text-[11px]">الشريحة 2</span>
                </div>

                <div class="flex items-center justify-between text-slate-600">
                  <span>الرسوم الأساسية للشريحة:</span>
                  <span id="simBaseFee" class="font-mono font-bold text-slate-900">16.50 ر.س</span>
                </div>

                <div class="flex items-center justify-between text-slate-600">
                  <span>رسوم الكيلومترات الإضافية:</span>
                  <span id="simExtraKmFee" class="font-mono font-bold text-slate-900">3.13 ر.س</span>
                </div>

                <div class="flex items-center justify-between text-emerald-700 font-semibold">
                  <span>علاوات الذروة والطقس:</span>
                  <span id="simSurgeFee" class="font-mono font-bold">+0.00 ر.س</span>
                </div>

                <div class="flex items-center justify-between text-rose-600 font-semibold">
                  <span>خصومات وتجاوزات الـ SLA:</span>
                  <span id="simPenaltyFee" class="font-mono font-bold">0.00 ر.س</span>
                </div>
              </div>

              <div class="pt-4 border-t-2 border-slate-300 mt-4 flex items-baseline justify-between">
                <div>
                  <span class="text-xs text-slate-500 block">إجمالي المستحق للطلب:</span>
                  <span class="text-[10px] text-slate-400">شامل الضرائب وفقاً لشروط العقد</span>
                </div>
                <div class="text-right">
                  <span id="simTotalPayout" class="text-3xl font-black font-mono text-blue-600">19.63</span>
                  <span class="text-sm font-bold text-slate-700 mr-1">ر.س</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</div>

<!-- Modal: Add New Pricing Tier -->
<div id="addTierModal" class="hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
  <div class="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 text-right space-y-4">
    <div class="flex items-center justify-between pb-3 border-b border-slate-100">
      <h3 class="text-sm font-bold text-slate-900">إضافة شريحة تسعير جديدة للعقد</h3>
      <button onclick="document.getElementById('addTierModal').classList.add('hidden')" class="text-slate-400 hover:text-slate-600">
        <span class="material-symbols-outlined text-lg">close</span>
      </button>
    </div>

    <div class="space-y-3 text-xs">
      <div>
        <label class="font-bold text-slate-700 block mb-1">اسم الشريحة ونطاقها:</label>
        <input id="newTierName" type="text" placeholder="مثال: الشريحة الخامسة (ضواحي بعيدة)" class="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-semibold"/>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="font-bold text-slate-700 block mb-1">من مسافة (KM):</label>
          <input id="newTierMinKm" type="number" step="0.5" value="25" class="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-mono font-bold"/>
        </div>
        <div>
          <label class="font-bold text-slate-700 block mb-1">إلى مسافة (KM):</label>
          <input id="newTierMaxKm" type="number" step="0.5" value="45" class="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-mono font-bold"/>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="font-bold text-slate-700 block mb-1">الرسوم الأساسية (SAR):</label>
          <input id="newTierBaseFee" type="number" step="0.5" value="28.00" class="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-mono font-bold"/>
        </div>
        <div>
          <label class="font-bold text-slate-700 block mb-1">سعر الكيلو الإضافي (SAR):</label>
          <input id="newTierExtraKm" type="number" step="0.25" value="2.00" class="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-mono font-bold"/>
        </div>
      </div>
      <div>
        <label class="font-bold text-slate-700 block mb-1">معيار وقت التوصيل (SLA بالدقائق):</label>
        <input id="newTierSla" type="number" value="65" class="w-full p-2 rounded-lg border border-slate-200 bg-slate-50 font-mono font-bold"/>
      </div>
    </div>

    <div class="flex items-center gap-2 pt-2">
      <button onclick="submitNewTierToBackend()" class="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer">
        حفظ الشريحة في الباك اند
      </button>
      <button onclick="document.getElementById('addTierModal').classList.add('hidden')" class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer">
        إلغاء
      </button>
    </div>
  </div>
</div>
`,
  inlineScripts: [],
};
