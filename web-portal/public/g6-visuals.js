/* ============================================================================
 * MADAR — Grade 6 Kid-Friendly Visual Illustrations & Visual Summary Cards
 * Exports window.MadarG6Visuals = { renderLessonVisual(chapter, lesson) }
 * Pure inline SVG + Vazirmatn Persian labels, responsive, zero external deps.
 * ============================================================================ */
(function () {
  'use strict';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function svgWrap(inner, bgA, bgB) {
    return `
      <svg viewBox="0 0 640 240" role="img" style="width:100%; max-width:640px; height:auto; display:block; margin:0 auto; border-radius:16px; font-family:'Vazirmatn',system-ui,sans-serif;">
        <defs>
          <linearGradient id="g6bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${bgA}"/>
            <stop offset="100%" stop-color="${bgB}"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="640" height="240" rx="16" fill="url(#g6bg)"/>
        ${inner}
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // MATH CHAPTERS (g6-math-ch1 .. g6-math-ch7)
  // --------------------------------------------------------------------------
  const VISUALS = {
    'g6-math-ch1': {
      theme: { bgA: '#eef2ff', bgB: '#e0f2fe', accent: '#4f46e5', badge: '🔢 ریاضی ششم • الگو و عدد' },
      title: 'الگوهای عددی، بخش‌پذیری و اعداد صحیح',
      chips: ['➕ در الگوی مثلثی هر مرحله ۲، ۳، ۴ تا اضافه می‌شود', '➗ بخش‌پذیری بر ۳: مجموع رقم‌ها بر ۳ بخش‌پذیر است', '🌡️ اعداد منفی سمت چپ صفر روی محور قرار دارند'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#1e1b4b" font-size="15" font-weight="800">الگوی عددی مثلثی + محور اعداد صحیح</text>
        <!-- Step 1: 1 -->
        <rect x="34" y="46" width="96" height="106" rx="14" fill="#fff" stroke="#c7d2fe" stroke-width="2"/>
        <circle cx="82" cy="96" r="10" fill="#6366f1"/>
        <text x="82" y="138" text-anchor="middle" fill="#312e81" font-size="14" font-weight="800">شکل ۱ = ۱</text>
        <!-- Arrow +2 -->
        <path d="M134 96 L160 96" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>
        <polygon points="164,96 155,90 155,102" fill="#f59e0b"/>
        <text x="148" y="84" text-anchor="middle" fill="#b45309" font-size="12" font-weight="800">+۲</text>
        <!-- Step 2: 3 -->
        <rect x="168" y="46" width="110" height="106" rx="14" fill="#fff" stroke="#a5f3fc" stroke-width="2"/>
        <circle cx="223" cy="80" r="9" fill="#0ea5e9"/>
        <circle cx="209" cy="104" r="9" fill="#0ea5e9"/>
        <circle cx="237" cy="104" r="9" fill="#0ea5e9"/>
        <text x="223" y="138" text-anchor="middle" fill="#0c4a6e" font-size="14" font-weight="800">شکل ۲ = ۳</text>
        <!-- Arrow +3 -->
        <path d="M282 96 L308 96" stroke="#10b981" stroke-width="3" stroke-linecap="round"/>
        <polygon points="312,96 303,90 303,102" fill="#10b981"/>
        <text x="296" y="84" text-anchor="middle" fill="#047857" font-size="12" font-weight="800">+۳</text>
        <!-- Step 3: 6 -->
        <rect x="316" y="46" width="122" height="106" rx="14" fill="#fff" stroke="#a7f3d0" stroke-width="2"/>
        <circle cx="377" cy="68" r="8" fill="#10b981"/>
        <circle cx="364" cy="90" r="8" fill="#10b981"/>
        <circle cx="390" cy="90" r="8" fill="#10b981"/>
        <circle cx="351" cy="112" r="8" fill="#10b981"/>
        <circle cx="377" cy="112" r="8" fill="#10b981"/>
        <circle cx="403" cy="112" r="8" fill="#10b981"/>
        <text x="377" y="138" text-anchor="middle" fill="#065f46" font-size="14" font-weight="800">شکل ۳ = ۶</text>
        <!-- Arrow +4 -->
        <path d="M442 96 L468 96" stroke="#ec4899" stroke-width="3" stroke-linecap="round"/>
        <polygon points="472,96 463,90 463,102" fill="#ec4899"/>
        <text x="456" y="84" text-anchor="middle" fill="#be185d" font-size="12" font-weight="800">+۴</text>
        <!-- Step 4: 10 -->
        <rect x="476" y="46" width="130" height="106" rx="14" fill="#fff" stroke="#fbcfe8" stroke-width="2"/>
        <circle cx="541" cy="62" r="6.5" fill="#ec4899"/>
        <circle cx="530" cy="79" r="6.5" fill="#ec4899"/>
        <circle cx="552" cy="79" r="6.5" fill="#ec4899"/>
        <circle cx="519" cy="96" r="6.5" fill="#ec4899"/>
        <circle cx="541" cy="96" r="6.5" fill="#ec4899"/>
        <circle cx="563" cy="96" r="6.5" fill="#ec4899"/>
        <circle cx="508" cy="113" r="6.5" fill="#ec4899"/>
        <circle cx="530" cy="113" r="6.5" fill="#ec4899"/>
        <circle cx="552" cy="113" r="6.5" fill="#ec4899"/>
        <circle cx="574" cy="113" r="6.5" fill="#ec4899"/>
        <text x="541" y="138" text-anchor="middle" fill="#831843" font-size="14" font-weight="800">شکل ۴ = ۱۰</text>
        <!-- Integer Number Line -->
        <rect x="34" y="168" width="572" height="54" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
        <line x1="76" y1="196" x2="564" y2="196" stroke="#334155" stroke-width="3" stroke-linecap="round"/>
        <circle cx="140" cy="196" r="6" fill="#ef4444"/><text x="140" y="216" text-anchor="middle" fill="#dc2626" font-size="12" font-weight="800">۳-</text>
        <circle cx="200" cy="196" r="6" fill="#ef4444"/><text x="200" y="216" text-anchor="middle" fill="#dc2626" font-size="12" font-weight="800">۲-</text>
        <circle cx="260" cy="196" r="6" fill="#ef4444"/><text x="260" y="216" text-anchor="middle" fill="#dc2626" font-size="12" font-weight="800">۱-</text>
        <circle cx="320" cy="196" r="7.5" fill="#4f46e5"/><text x="320" y="216" text-anchor="middle" fill="#4f46e5" font-size="13" font-weight="800">۰</text>
        <circle cx="380" cy="196" r="6" fill="#10b981"/><text x="380" y="216" text-anchor="middle" fill="#059669" font-size="12" font-weight="800">۱+</text>
        <circle cx="440" cy="196" r="6" fill="#10b981"/><text x="440" y="216" text-anchor="middle" fill="#059669" font-size="12" font-weight="800">۲+</text>
        <circle cx="500" cy="196" r="6" fill="#10b981"/><text x="500" y="216" text-anchor="middle" fill="#059669" font-size="12" font-weight="800">۳+</text>
        <text x="100" y="184" text-anchor="middle" fill="#dc2626" font-size="11" font-weight="800">اعداد منفی ❄️←</text>
        <text x="540" y="184" text-anchor="middle" fill="#059669" font-size="11" font-weight="800">→☀️ اعداد مثبت</text>
      `, '#eef2ff', '#e0f2fe'),
    },

    'g6-math-ch2': {
      theme: { bgA: '#fef3c7', bgB: '#ffedd5', accent: '#d97706', badge: '🍕 ریاضی ششم • کسرها' },
      title: 'دید بصری کسرها: پیتزای کسری و نوارهای هم‌مخرج',
      chips: ['🍕 کسر ۳/۴ یعنی ۳ قسمت از ۴ قسمت مساوی', '✖️ ضرب کسرها: صورت در صورت، مخرج در مخرج', '🔄 تقسیم کسرها: کسر اول × معکوس کسر دوم'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#78350f" font-size="15" font-weight="800">تجسم کسرها با پیتزا و نوار کسری</text>
        <!-- Pizza 3/4 -->
        <g transform="translate(135,126)">
          <circle cx="0" cy="0" r="68" fill="#fef08a" stroke="#d97706" stroke-width="4"/>
          <path d="M0,0 L0,-68 A68,68 0 1,1 -68,0 Z" fill="#f97316" opacity="0.88" stroke="#9a3412" stroke-width="2"/>
          <line x1="-68" y1="0" x2="68" y2="0" stroke="#78350f" stroke-width="2.5"/>
          <line x1="0" y1="-68" x2="0" y2="68" stroke="#78350f" stroke-width="2.5"/>
          <circle cx="24" cy="-24" r="6" fill="#dc2626"/>
          <circle cx="30" cy="22" r="6" fill="#dc2626"/>
          <circle cx="-24" cy="26" r="6" fill="#dc2626"/>
          <text x="0" y="92" text-anchor="middle" fill="#7c2d12" font-size="14" font-weight="800">پیتزای ۳/۴ (سه چهارم)</text>
        </g>
        <!-- Fraction Bar Addition 1/2 + 1/4 = 3/4 -->
        <rect x="260" y="54" width="346" height="156" rx="14" fill="#ffffff" stroke="#fed7aa" stroke-width="2"/>
        <text x="433" y="78" text-anchor="middle" fill="#9a3412" font-size="13" font-weight="800">جمع دو کسر با هم‌مخرج کردن: ۱/۲ + ۱/۴ = ۳/۴</text>
        <!-- Bar 1/2 -->
        <rect x="284" y="92" width="148" height="28" rx="6" fill="#38bdf8" stroke="#0284c7" stroke-width="2"/>
        <rect x="432" y="92" width="148" height="28" rx="6" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.5"/>
        <text x="358" y="111" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">۱/۲ = ۲/۴</text>
        <!-- Bar 1/4 -->
        <rect x="284" y="128" width="74" height="28" rx="6" fill="#10b981" stroke="#059669" stroke-width="2"/>
        <rect x="358" y="128" width="222" height="28" rx="6" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.5"/>
        <text x="321" y="147" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">۱/۴</text>
        <!-- Result 3/4 -->
        <rect x="284" y="166" width="74" height="30" rx="6" fill="#38bdf8" stroke="#0284c7" stroke-width="1.5"/>
        <rect x="358" y="166" width="74" height="30" rx="6" fill="#38bdf8" stroke="#0284c7" stroke-width="1.5"/>
        <rect x="432" y="166" width="74" height="30" rx="6" fill="#10b981" stroke="#059669" stroke-width="1.5"/>
        <rect x="506" y="166" width="74" height="30" rx="6" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.5"/>
        <text x="395" y="186" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">جمع = ۳/۴ ✓</text>
      `, '#fef3c7', '#ffedd5'),
    },

    'g6-math-ch3': {
      theme: { bgA: '#ecfdf5', bgB: '#cffafe', accent: '#059669', badge: '🧱 ریاضی ششم • اعشار' },
      title: 'جدول ارزش مکانی اعشاری و جهش ممیز',
      chips: ['🧱 هر خانه سمت راست ۱۰ برابر کوچک‌تر می‌شود', '➡️ ضرب در ۱۰: ممیز ۱ رقم به راست می‌پرد', '⬅️ تقسیم بر ۱۰: ممیز ۱ رقم به چپ می‌پرد'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#064e3b" font-size="15" font-weight="800">ارزش مکانی عدد اعشاری ۳٫۴۵ و ضرب در ۱۰</text>
        <!-- Place value boxes -->
        <rect x="54" y="50" width="118" height="92" rx="14" fill="#10b981"/>
        <text x="113" y="76" text-anchor="middle" fill="#ecfdf5" font-size="12" font-weight="800">یکان (۱)</text>
        <text x="113" y="122" text-anchor="middle" fill="#ffffff" font-size="34" font-weight="900">۳</text>

        <circle cx="194" cy="112" r="14" fill="#f59e0b"/>
        <text x="194" y="118" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="900">٫</text>
        <text x="194" y="88" text-anchor="middle" fill="#b45309" font-size="11" font-weight="800">ممیز</text>

        <rect x="218" y="50" width="118" height="92" rx="14" fill="#0ea5e9"/>
        <text x="277" y="76" text-anchor="middle" fill="#e0f2fe" font-size="12" font-weight="800">دهم (۰٫۱)</text>
        <text x="277" y="122" text-anchor="middle" fill="#ffffff" font-size="34" font-weight="900">۴</text>

        <rect x="352" y="50" width="118" height="92" rx="14" fill="#6366f1"/>
        <text x="411" y="76" text-anchor="middle" fill="#e0e7ff" font-size="12" font-weight="800">صدم (۰٫۰۱)</text>
        <text x="411" y="122" text-anchor="middle" fill="#ffffff" font-size="34" font-weight="900">۵</text>

        <rect x="486" y="50" width="104" height="92" rx="14" fill="#ec4899" opacity="0.88"/>
        <text x="538" y="76" text-anchor="middle" fill="#fce7f3" font-size="12" font-weight="800">هزارم (۰٫۰۰۱)</text>
        <text x="538" y="122" text-anchor="middle" fill="#ffffff" font-size="34" font-weight="900">۰</text>

        <!-- Jump arrow -->
        <rect x="54" y="160" width="536" height="60" rx="14" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
        <text x="322" y="186" text-anchor="middle" fill="#0f172a" font-size="14" font-weight="800">۳٫۴۵ × ۱۰ = ۳۴٫۵   (ممیز یک قدم به راست می‌پرد! 🚀)</text>
        <text x="322" y="208" text-anchor="middle" fill="#059669" font-size="12" font-weight="700">برای تقسیم بر عدد اعشاری، اول مقسوم‌علیه را با ضرب در ۱۰ یا ۱۰۰ به عدد طبیعی تبدیل می‌کنیم.</text>
      `, '#ecfdf5', '#cffafe'),
    },

    'g6-math-ch4': {
      theme: { bgA: '#f5f3ff', bgB: '#fce7f3', accent: '#7c3aed', badge: '🦋 ریاضی ششم • تقارن و مختصات' },
      title: 'صفحه مختصات، تقارن مرکزی و دوران',
      chips: ['🦋 تقارن محوری مثل تصویر شکل در آینه است', '🔄 تقارن مرکزی = دوران ۱۸۰ درجه حول یک نقطه', '📍 مختصات هر نقطه به صورت (طول، عرض) نوشته می‌شود'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#4c1d95" font-size="15" font-weight="800">تقارن و مختصات روی صفحه شطرنجی</text>
        <!-- Left: Coordinate grid -->
        <rect x="44" y="42" width="250" height="178" rx="14" fill="#ffffff" stroke="#ddd6fe" stroke-width="2"/>
        <g stroke="#e2e8f0" stroke-width="1">
          <line x1="94" y1="54" x2="94" y2="208"/><line x1="134" y1="54" x2="134" y2="208"/>
          <line x1="214" y1="54" x2="214" y2="208"/><line x1="254" y1="54" x2="254" y2="208"/>
          <line x1="60" y1="86" x2="282" y2="86"/><line x1="60" y1="176" x2="282" y2="176"/>
        </g>
        <!-- Axes -->
        <line x1="60" y1="131" x2="282" y2="131" stroke="#475569" stroke-width="2.5"/>
        <line x1="174" y1="54" x2="174" y2="208" stroke="#475569" stroke-width="2.5"/>
        <!-- Mirror triangles -->
        <polygon points="194,116 254,116 214,68" fill="rgba(124,58,237,0.28)" stroke="#7c3aed" stroke-width="2.5"/>
        <polygon points="154,146 94,146 134,194" fill="rgba(236,72,153,0.28)" stroke="#ec4899" stroke-width="2.5"/>
        <line x1="214" y1="68" x2="134" y2="194" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5 4"/>
        <circle cx="174" cy="131" r="5" fill="#f59e0b"/>
        <circle cx="214" cy="68" r="5" fill="#7c3aed"/>
        <circle cx="134" cy="194" r="5" fill="#ec4899"/>
        <text x="236" y="68" fill="#5b21b6" font-size="11" font-weight="800">(۲ ، ۳)</text>
        <text x="98" y="200" fill="#be185d" font-size="11" font-weight="800">(۲- ، ۳-)</text>
        <!-- Right: Butterfly Mirror Symmetry -->
        <rect x="326" y="42" width="270" height="178" rx="14" fill="#ffffff" stroke="#fbcfe8" stroke-width="2"/>
        <line x1="461" y1="56" x2="461" y2="206" stroke="#ec4899" stroke-width="2.5" stroke-dasharray="6 4"/>
        <path d="M461,95 C418,52 364,80 398,124 C368,148 408,194 461,154 Z" fill="rgba(99,102,241,0.3)" stroke="#4f46e5" stroke-width="2.5"/>
        <path d="M461,95 C504,52 558,80 524,124 C554,148 514,194 461,154 Z" fill="rgba(16,185,129,0.3)" stroke="#059669" stroke-width="2.5"/>
        <rect x="456" y="84" width="10" height="82" rx="5" fill="#1e293b"/>
        <text x="461" y="214" text-anchor="middle" fill="#9d174d" font-size="12" font-weight="800">خط تقارن (آینه شکل‌ها)</text>
      `, '#f5f3ff', '#fce7f3'),
    },

    'g6-math-ch5': {
      theme: { bgA: '#e0f2fe', bgB: '#eef2ff', accent: '#0284c7', badge: '📐 ریاضی ششم • اندازه‌گیری' },
      title: 'مساحت دایره، حجم منشور و زاویه‌ها',
      chips: ['⭕ مساحت دایره = شعاع × شعاع × ۳٫۱۴', '🧊 حجم مکعب‌مستطیل = طول × عرض × ارتفاع', '📐 مجموع زاویه‌های مثلث = ۱۸۰° و چهارضلعی = ۳۶۰°'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#0c4a6e" font-size="15" font-weight="800">فرمول‌های طلایی اندازه‌گیری (دایره، حجم و زاویه)</text>
        <!-- Circle -->
        <rect x="30" y="44" width="184" height="176" rx="14" fill="#ffffff" stroke="#bae6fd" stroke-width="2"/>
        <circle cx="122" cy="116" r="50" fill="rgba(14,165,233,0.2)" stroke="#0284c7" stroke-width="3"/>
        <line x1="122" y1="116" x2="172" y2="116" stroke="#ef4444" stroke-width="3"/>
        <circle cx="122" cy="116" r="4" fill="#0f172a"/>
        <text x="147" y="108" text-anchor="middle" fill="#dc2626" font-size="13" font-weight="800">شعاع (r)</text>
        <text x="122" y="190" text-anchor="middle" fill="#0369a1" font-size="12" font-weight="800">مساحت = r × r × ۳٫۱۴</text>
        <text x="122" y="208" text-anchor="middle" fill="#475569" font-size="11" font-weight="700">محیط = قطر × ۳٫۱۴</text>
        <!-- 3D Box -->
        <rect x="228" y="44" width="184" height="176" rx="14" fill="#ffffff" stroke="#c7d2fe" stroke-width="2"/>
        <polygon points="274,100 344,100 374,78 304,78" fill="#a5b4fc" stroke="#4f46e5" stroke-width="2"/>
        <rect x="274" y="100" width="70" height="62" fill="#818cf8" stroke="#4f46e5" stroke-width="2"/>
        <polygon points="344,100 374,78 374,140 344,162" fill="#6366f1" stroke="#4f46e5" stroke-width="2"/>
        <text x="320" y="190" text-anchor="middle" fill="#3730a3" font-size="12" font-weight="800">حجم = طول × عرض × ارتفاع</text>
        <text x="320" y="208" text-anchor="middle" fill="#475569" font-size="11" font-weight="700">۱ لیتر = ۱۰۰۰ سانتی‌مترمکعب</text>
        <!-- Angle -->
        <rect x="426" y="44" width="184" height="176" rx="14" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
        <path d="M460,152 L572,152" stroke="#059669" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M460,152 L542,84" stroke="#10b981" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M506,152 A46,46 0 0,0 495,122" fill="rgba(16,185,129,0.28)" stroke="#059669" stroke-width="2.5"/>
        <text x="524" y="138" fill="#065f46" font-size="13" font-weight="800">۴۰°</text>
        <text x="518" y="190" text-anchor="middle" fill="#065f46" font-size="12" font-weight="800">زاویه متمم: ۹۰° | مکمل: ۱۸۰°</text>
        <text x="518" y="208" text-anchor="middle" fill="#475569" font-size="11" font-weight="700">تنده &lt; ۹۰° &lt; باز</text>
      `, '#e0f2fe', '#eef2ff'),
    },

    'g6-math-ch6': {
      theme: { bgA: '#fdf2f8', bgB: '#eef2ff', accent: '#db2777', badge: '📊 ریاضی ششم • تناسب و درصد' },
      title: 'شبکه صدتایی درصد، نمودار دایره‌ای و تناسب',
      chips: ['💯 درصد یعنی کسری با مخرج ۱۰۰ (مثلاً ۷۵٪ = ۷۵/۱۰۰)', '🥧 ۲۵٪ = یک‌چهارم | ۵۰٪ = نصف | ۷۵٪ = سه‌چهارم', '⚖️ در تناسب، حاصل‌ضرب طرفین با وسطین برابر است'],
      svg: () => {
        let cells = '';
        for (let r = 0; r < 10; r++) {
          for (let c = 0; c < 10; c++) {
            const idx = r * 10 + c;
            const fill = idx < 75 ? '#ec4899' : '#f1f5f9';
            cells += `<rect x="${60 + c * 15}" y="${58 + r * 15}" width="13" height="13" rx="2.5" fill="${fill}"/>`;
          }
        }
        return svgWrap(`
          <text x="320" y="28" text-anchor="middle" fill="#831843" font-size="15" font-weight="800">درصد به زبان تصویری: ۷۵٪ = ۷۵ خانه از ۱۰۰ خانه = ۳/۴</text>
          <rect x="46" y="44" width="178" height="180" rx="14" fill="#ffffff" stroke="#fbcfe8" stroke-width="2"/>
          ${cells}
          <text x="135" y="218" text-anchor="middle" fill="#be185d" font-size="12" font-weight="800">۷۵٪ از ۱۰۰ خانه</text>
          <!-- Pie Chart -->
          <rect x="242" y="44" width="174" height="180" rx="14" fill="#ffffff" stroke="#c7d2fe" stroke-width="2"/>
          <circle cx="329" cy="122" r="56" fill="#e2e8f0"/>
          <path d="M329,122 L329,66 A56,56 0 1,1 273,122 Z" fill="#6366f1"/>
          <text x="348" y="144" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="900">۷۵٪</text>
          <text x="300" y="102" text-anchor="middle" fill="#334155" font-size="12" font-weight="800">۲۵٪</text>
          <text x="329" y="206" text-anchor="middle" fill="#3730a3" font-size="12" font-weight="800">نمودار دایره‌ای</text>
          <!-- Proportion Card -->
          <rect x="434" y="44" width="172" height="180" rx="14" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
          <text x="520" y="76" text-anchor="middle" fill="#065f46" font-size="13" font-weight="800">جدول تناسب</text>
          <rect x="454" y="90" width="132" height="72" rx="10" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/>
          <line x1="520" y1="90" x2="520" y2="162" stroke="#10b981" stroke-width="2"/>
          <line x1="454" y1="126" x2="586" y2="126" stroke="#10b981" stroke-width="2"/>
          <text x="487" y="114" text-anchor="middle" fill="#064e3b" font-size="14" font-weight="800">۳</text>
          <text x="553" y="114" text-anchor="middle" fill="#064e3b" font-size="14" font-weight="800">۷۵</text>
          <text x="487" y="150" text-anchor="middle" fill="#064e3b" font-size="14" font-weight="800">۴</text>
          <text x="553" y="150" text-anchor="middle" fill="#064e3b" font-size="14" font-weight="800">۱۰۰</text>
          <text x="520" y="196" text-anchor="middle" fill="#059669" font-size="12" font-weight="800">× ۲۵ در بالا و پایین ✓</text>
        `, '#fdf2f8', '#eef2ff');
      },
    },

    'g6-math-ch7': {
      theme: { bgA: '#fffbeb', bgB: '#ecfdf5', accent: '#d97706', badge: '🎯 ریاضی ششم • تقریب' },
      title: 'محور گرد کردن و قطع کردن اعداد',
      chips: ['✂️ قطع کردن: رقم‌های بعد از مرتبه را حذف می‌کنیم', '🎯 گرد کردن: رقم بعدی ۵ به بالا → یکی اضافه کن', '📏 تقریب در اندازه‌گیری و برآورد سریع خرید کاربرد دارد'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#78350f" font-size="15" font-weight="800">گرد کردن عدد ۳٫۷ روی محور اعداد</text>
        <rect x="34" y="48" width="572" height="110" rx="16" fill="#ffffff" stroke="#fde68a" stroke-width="2"/>
        <line x1="70" y1="112" x2="570" y2="112" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
        <!-- Ticks 3.0 to 4.0 -->
        <circle cx="70" cy="112" r="7" fill="#0ea5e9"/><text x="70" y="142" text-anchor="middle" fill="#0369a1" font-size="14" font-weight="900">۳</text>
        <line x1="320" y1="98" x2="320" y2="126" stroke="#f59e0b" stroke-width="3"/>
        <text x="320" y="144" text-anchor="middle" fill="#b45309" font-size="13" font-weight="800">۳٫۵ (میانه)</text>
        <circle cx="570" cy="112" r="8" fill="#10b981"/><text x="570" y="142" text-anchor="middle" fill="#047857" font-size="15" font-weight="900">۴ ✓</text>
        <!-- Pin at 3.7 -->
        <circle cx="420" cy="112" r="9" fill="#ef4444"/>
        <text x="420" y="92" text-anchor="middle" fill="#dc2626" font-size="14" font-weight="900">۳٫۷</text>
        <!-- Jump curve to 4 -->
        <path d="M428,98 Q495,54 562,98" fill="none" stroke="#10b981" stroke-width="3.5" stroke-dasharray="6 4"/>
        <polygon points="566,101 555,99 561,90" fill="#10b981"/>
        <text x="495" y="70" text-anchor="middle" fill="#059669" font-size="12" font-weight="800">نزدیک‌تر به ۴</text>
        <!-- Bottom rule strip -->
        <rect x="34" y="172" width="276" height="50" rx="12" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="1.5"/>
        <text x="172" y="202" text-anchor="middle" fill="#0c4a6e" font-size="13" font-weight="800">رقم بعدی ۰ تا ۴ ← به سمت پایین (۳)</text>
        <rect x="330" y="172" width="276" height="50" rx="12" fill="#d1fae5" stroke="#6ee7b7" stroke-width="1.5"/>
        <text x="468" y="202" text-anchor="middle" fill="#065f46" font-size="13" font-weight="800">رقم بعدی ۵ تا ۹ ← به سمت بالا (۴)</text>
      `, '#fffbeb', '#ecfdf5'),
    },

    // --------------------------------------------------------------------------
    // SCIENCE CHAPTERS (g6-sci-ch1 .. g6-sci-ch7)
    // --------------------------------------------------------------------------
    'g6-sci-ch1': {
      theme: { bgA: '#ecfdf5', bgB: '#fef3c7', accent: '#059669', badge: '🧪 علوم ششم • تغییرات مواد' },
      title: 'تغییر فیزیکی و شیمیایی + چرخه ساخت کاغذ',
      chips: ['✂️ تغییر فیزیکی: جنس ماده عوض نمی‌شود (تا زدن کاغذ)', '🔥 تغییر شیمیایی: ماده جدید ساخته می‌شود (سوختن یا زنگ زدن)', '♻️ بازیافت کاغذ از قطع درختان جلوگیری می‌کند'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#064e3b" font-size="15" font-weight="800">مقایسه تغییر فیزیکی و تغییر شیمیایی</text>
        <!-- Physical -->
        <rect x="32" y="42" width="278" height="114" rx="14" fill="#ffffff" stroke="#6ee7b7" stroke-width="2"/>
        <rect x="46" y="54" width="112" height="24" rx="12" fill="#d1fae5"/>
        <text x="102" y="70" text-anchor="middle" fill="#065f46" font-size="12" font-weight="800">تغییر فیزیکی ✂️</text>
        <rect x="66" y="90" width="54" height="44" rx="6" fill="#e0f2fe" stroke="#0284c7" stroke-width="2"/>
        <text x="148" y="116" text-anchor="middle" fill="#059669" font-size="18" font-weight="900">←</text>
        <polygon points="178,134 212,86 244,134" fill="#bae6fd" stroke="#0284c7" stroke-width="2"/>
        <text x="171" y="148" text-anchor="middle" fill="#334155" font-size="11" font-weight="700">شکل عوض شد، ولی هنوز کاغذ است!</text>
        <!-- Chemical -->
        <rect x="330" y="42" width="278" height="114" rx="14" fill="#ffffff" stroke="#fca5a5" stroke-width="2"/>
        <rect x="344" y="54" width="124" height="24" rx="12" fill="#fee2e2"/>
        <text x="406" y="70" text-anchor="middle" fill="#991b1b" font-size="12" font-weight="800">تغییر شیمیایی 🔥</text>
        <rect x="360" y="92" width="50" height="40" rx="6" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
        <text x="434" y="116" text-anchor="middle" fill="#dc2626" font-size="18" font-weight="900">←</text>
        <path d="M482,132 C464,114 476,88 492,78 C502,94 520,104 506,132 Z" fill="#f97316"/>
        <path d="M487,132 C478,120 484,104 493,98 C500,108 506,118 498,132 Z" fill="#facc15"/>
        <ellipse cx="554" cy="126" rx="28" ry="10" fill="#64748b"/>
        <text x="469" y="148" text-anchor="middle" fill="#334155" font-size="11" font-weight="700">ماده جدید (خاکستر و دود) ساخته شد!</text>
        <!-- Paper cycle -->
        <rect x="32" y="168" width="576" height="54" rx="12" fill="#ffffff" stroke="#fde68a" stroke-width="2"/>
        <text x="320" y="200" text-anchor="middle" fill="#78350f" font-size="13" font-weight="800">🌲 درخت  ←  🪵 خمیر چوب  ←  📄 کاغذ و دفتر  ←  ♻️ بازیافت برای حفظ جنگل</text>
      `, '#ecfdf5', '#fef3c7'),
    },

    'g6-sci-ch2': {
      theme: { bgA: '#fff7ed', bgB: '#fee2e2', accent: '#ea580c', badge: '🌋 علوم ششم • ساختار زمین' },
      title: 'لایه‌های درونی زمین، آتشفشان و زلزله',
      chips: ['🌍 لایه‌های زمین از بیرون: پوسته، گوشته، هسته بیرونی و درونی', '🌋 مواد مذاب (ماگما) از گوشته به سطح زمین می‌آیند', '⚠️ هنگام زلزله پناه‌گیری کنار دیوار داخلی یا زیر میز محکم'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#7c2d12" font-size="15" font-weight="800">برش لایه‌های درونی زمین و آتشفشان</text>
        <!-- Earth cross-section -->
        <g transform="translate(168,130)">
          <circle cx="0" cy="0" r="84" fill="#2563eb" stroke="#1e3a8a" stroke-width="3"/>
          <circle cx="0" cy="0" r="72" fill="#f97316"/>
          <circle cx="0" cy="0" r="46" fill="#facc15"/>
          <circle cx="0" cy="0" r="22" fill="#fef9c3" stroke="#ca8a04" stroke-width="2"/>
          <text x="0" y="5" text-anchor="middle" fill="#78350f" font-size="10" font-weight="800">هسته</text>
        </g>
        <!-- Labels for layers -->
        <rect x="272" y="54" width="128" height="28" rx="8" fill="#dbeafe"/><text x="336" y="73" text-anchor="middle" fill="#1e40af" font-size="12" font-weight="800">۱. پوسته (نازک و سنگی)</text>
        <rect x="272" y="92" width="128" height="28" rx="8" fill="#ffedd5"/><text x="336" y="111" text-anchor="middle" fill="#9a3412" font-size="12" font-weight="800">۲. گوشته (بخش خمیری)</text>
        <rect x="272" y="130" width="128" height="28" rx="8" fill="#fef9c3"/><text x="336" y="149" text-anchor="middle" fill="#854d0e" font-size="12" font-weight="800">۳. هسته بیرونی (مایع)</text>
        <rect x="272" y="168" width="128" height="28" rx="8" fill="#fef3c7"/><text x="336" y="187" text-anchor="middle" fill="#78350f" font-size="12" font-weight="800">۴. هسته درونی (جامد)</text>
        <!-- Volcano -->
        <rect x="424" y="46" width="184" height="172" rx="14" fill="#ffffff" stroke="#fdba74" stroke-width="2"/>
        <polygon points="448,200 502,94 530,94 584,200" fill="#78350f"/>
        <path d="M506,94 L526,94 L536,200 L496,200 Z" fill="#ef4444"/>
        <circle cx="516" cy="74" r="14" fill="#94a3b8" opacity="0.7"/>
        <circle cx="534" cy="64" r="11" fill="#cbd5e1" opacity="0.75"/>
        <path d="M502,94 Q516,74 530,94" fill="#f97316"/>
        <text x="516" y="213" text-anchor="middle" fill="#9a3412" font-size="12" font-weight="800">آتشفشان و خروج گدازه</text>
      `, '#fff7ed', '#fee2e2'),
    },

    'g6-sci-ch3': {
      theme: { bgA: '#e0f2fe', bgB: '#f0fdf4', accent: '#0284c7', badge: '⚽ علوم ششم • ورزش و نیرو' },
      title: 'نیروهای تماسی، اصطکاک و گرانش زمین',
      chips: ['➡️ نیرو می‌تواند جسم را به حرکت درآورد یا متوقف کند', '🛑 اصطکاک همیشه خلاف جهت حرکت است', '🍎 گرانش زمین یک نیروی غیرتماسی به سمت مرکز زمین است'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#0c4a6e" font-size="15" font-weight="800">نیروهای وارد بر یک جسم در حال حرکت</text>
        <rect x="34" y="44" width="572" height="176" rx="16" fill="#ffffff" stroke="#bae6fd" stroke-width="2"/>
        <!-- Ground -->
        <rect x="54" y="168" width="532" height="22" rx="6" fill="#cbd5e1"/>
        <!-- Box / Ball -->
        <rect x="268" y="106" width="104" height="62" rx="14" fill="#38bdf8" stroke="#0284c7" stroke-width="3"/>
        <text x="320" y="143" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="900">جسم ⚽</text>
        <!-- Push Force Right -->
        <line x1="382" y1="136" x2="508" y2="136" stroke="#10b981" stroke-width="5" stroke-linecap="round"/>
        <polygon points="518,136 500,126 500,146" fill="#10b981"/>
        <text x="450" y="120" text-anchor="middle" fill="#047857" font-size="13" font-weight="800">نیروی حرکت / هل دادن</text>
        <!-- Friction Left -->
        <line x1="258" y1="158" x2="132" y2="158" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/>
        <polygon points="122,158 140,148 140,168" fill="#ef4444"/>
        <text x="190" y="142" text-anchor="middle" fill="#dc2626" font-size="13" font-weight="800">نیروی اصطکاک (مخالف)</text>
        <!-- Gravity Down -->
        <line x1="320" y1="172" x2="320" y2="206" stroke="#6366f1" stroke-width="4" stroke-linecap="round"/>
        <polygon points="320,214 312,200 328,200" fill="#6366f1"/>
        <text x="404" y="206" text-anchor="middle" fill="#4338ca" font-size="12" font-weight="800">گرانش زمین (وزن ↓)</text>
        <!-- Normal Up -->
        <line x1="320" y1="100" x2="320" y2="66" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>
        <polygon points="320,56 312,70 328,70" fill="#f59e0b"/>
        <text x="320" y="54" text-anchor="middle" fill="#b45309" font-size="12" font-weight="800">نیروی تکیه‌گاه ↑</text>
      `, '#e0f2fe', '#f0fdf4'),
    },

    'g6-sci-ch4': {
      theme: { bgA: '#fefce8', bgB: '#ecfdf5', accent: '#ca8a04', badge: '⚡ علوم ششم • سفر انرژی' },
      title: 'زنجیره تبدیل انرژی (قانون پایستگی انرژی)',
      chips: ['☀️ انرژی هرگز از بین نمی‌رود، فقط از شکلی به شکل دیگر تبدیل می‌شود', '🌱 گیاهان انرژی نورانی خورشید را به انرژی شیمیایی تبدیل می‌کنند', '💡 در لامپ، انرژی الکتریکی به نورانی و گرمایی تبدیل می‌شود'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#713f12" font-size="15" font-weight="800">سفر شگفت‌انگیز انرژی در طبیعت</text>
        <!-- Node 1: Sun -->
        <rect x="26" y="56" width="124" height="128" rx="16" fill="#ffffff" stroke="#fde047" stroke-width="2.5"/>
        <circle cx="88" cy="104" r="24" fill="#facc15" stroke="#eab308" stroke-width="3"/>
        <text x="88" y="150" text-anchor="middle" fill="#854d0e" font-size="13" font-weight="800">☀️ خورشید</text>
        <text x="88" y="170" text-anchor="middle" fill="#64748b" font-size="11" font-weight="700">انرژی نورانی</text>
        <text x="166" y="124" text-anchor="middle" fill="#f59e0b" font-size="22" font-weight="900">→</text>
        <!-- Node 2: Plant -->
        <rect x="182" y="56" width="124" height="128" rx="16" fill="#ffffff" stroke="#86efac" stroke-width="2.5"/>
        <circle cx="244" cy="104" r="24" fill="#dcfce7"/>
        <text x="244" y="114" text-anchor="middle" font-size="26">🌱</text>
        <text x="244" y="150" text-anchor="middle" fill="#166534" font-size="13" font-weight="800">گیاه و غذا</text>
        <text x="244" y="170" text-anchor="middle" fill="#64748b" font-size="11" font-weight="700">انرژی شیمیایی</text>
        <text x="322" y="124" text-anchor="middle" fill="#10b981" font-size="22" font-weight="900">→</text>
        <!-- Node 3: Motion -->
        <rect x="338" y="56" width="124" height="128" rx="16" fill="#ffffff" stroke="#93c5fd" stroke-width="2.5"/>
        <circle cx="400" cy="104" r="24" fill="#dbeafe"/>
        <text x="400" y="114" text-anchor="middle" font-size="26">🚴</text>
        <text x="400" y="150" text-anchor="middle" fill="#1e40af" font-size="13" font-weight="800">حرکت و ورزش</text>
        <text x="400" y="170" text-anchor="middle" fill="#64748b" font-size="11" font-weight="700">انرژی جنبشی</text>
        <text x="478" y="124" text-anchor="middle" fill="#3b82f6" font-size="22" font-weight="900">→</text>
        <!-- Node 4: Bulb -->
        <rect x="494" y="56" width="124" height="128" rx="16" fill="#ffffff" stroke="#c4b5fd" stroke-width="2.5"/>
        <circle cx="556" cy="104" r="24" fill="#ede9fe"/>
        <text x="556" y="114" text-anchor="middle" font-size="26">💡</text>
        <text x="556" y="150" text-anchor="middle" fill="#5b21b6" font-size="13" font-weight="800">تولید برق و نور</text>
        <text x="556" y="170" text-anchor="middle" fill="#64748b" font-size="11" font-weight="700">الکتریکی و نورانی</text>
        <text x="320" y="216" text-anchor="middle" fill="#065f46" font-size="12" font-weight="800">♻️ اصل پایستگی: مقدار کل انرژی در جهان همیشه ثابت می‌ماند!</text>
      `, '#fefce8', '#ecfdf5'),
    },

    'g6-sci-ch5': {
      theme: { bgA: '#f0fdf4', bgB: '#dcfce7', accent: '#16a34a', badge: '🔬 علوم ششم • یاخته و برگ' },
      title: 'ساختار یاخته گیاهی و کارخانه غذاسازی برگ (فتوسنتز)',
      chips: ['🔬 یاخته کوچک‌ترین واحد ساختاری و کاری موجودات زنده است', '🌿 کلروپلاست (سبزدیسه) عامل رنگ سبز برگ و غذاسازی است', '☀️ نور خورشید + آب + کربن‌دی‌اکسید ← غذا + اکسیژن'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#14532d" font-size="15" font-weight="800">یاخته گیاهی و شگفتی‌های فتوسنتز در برگ</text>
        <!-- Plant Cell -->
        <rect x="34" y="42" width="268" height="178" rx="14" fill="#ffffff" stroke="#86efac" stroke-width="2"/>
        <rect x="78" y="64" width="180" height="114" rx="22" fill="#dcfce7" stroke="#15803d" stroke-width="5"/>
        <rect x="88" y="74" width="160" height="94" rx="16" fill="#f0fdf4" stroke="#4ade80" stroke-width="2" stroke-dasharray="4 3"/>
        <circle cx="140" cy="120" r="20" fill="#818cf8" stroke="#4338ca" stroke-width="2"/>
        <text x="140" y="124" text-anchor="middle" fill="#ffffff" font-size="10" font-weight="800">هسته</text>
        <ellipse cx="204" cy="100" rx="16" ry="9" fill="#22c55e"/>
        <ellipse cx="204" cy="138" rx="16" ry="9" fill="#22c55e"/>
        <text x="168" y="202" text-anchor="middle" fill="#166534" font-size="12" font-weight="800">یاخته گیاهی (دیواره + غشا + هسته + کلروپلاست)</text>
        <!-- Photosynthesis Leaf -->
        <rect x="322" y="42" width="286" height="178" rx="14" fill="#ffffff" stroke="#bbf7d0" stroke-width="2"/>
        <path d="M404,136 Q465,64 532,126 Q465,186 404,136 Z" fill="#22c55e" stroke="#15803d" stroke-width="2.5"/>
        <line x1="404" y1="136" x2="520" y2="127" stroke="#dcfce7" stroke-width="2"/>
        <text x="366" y="82" text-anchor="middle" fill="#ca8a04" font-size="12" font-weight="800">☀️ نور</text>
        <text x="362" y="168" text-anchor="middle" fill="#0284c7" font-size="12" font-weight="800">💧 آب</text>
        <text x="466" y="72" text-anchor="middle" fill="#64748b" font-size="11" font-weight="800">CO₂ هوا ↓</text>
        <text x="566" y="110" text-anchor="middle" fill="#059669" font-size="12" font-weight="800">اکسیژن O₂</text>
        <text x="566" y="148" text-anchor="middle" fill="#b45309" font-size="12" font-weight="800">قند و غذا</text>
        <text x="465" y="202" text-anchor="middle" fill="#166534" font-size="12" font-weight="800">کارخانه فتوسنتز در برگ سبز 🌿</text>
      `, '#f0fdf4', '#dcfce7'),
    },

    'g6-sci-ch6': {
      theme: { bgA: '#ecfdf5', bgB: '#e0f2fe', accent: '#047857', badge: '🌲 علوم ششم • زیست‌بوم جنگل' },
      title: 'زنجیره و شبکه غذایی در زیست‌بوم جنگل',
      chips: ['🌿 تولیدکنندگان (گیاهان) آغازگر هر زنجیره غذایی هستند', '🐇 مصرف‌کنندگان انرژی را از گیاهان یا جانوران دیگر می‌گیرند', '🍄 تجزیه‌کنندگان مواد را دوباره به خاک برمی‌گردانند'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#064e3b" font-size="15" font-weight="800">زنجیره غذایی جنگل (تولیدکننده ← مصرف‌کننده ← تجزیه‌کننده)</text>
        <rect x="26" y="54" width="128" height="122" rx="16" fill="#ffffff" stroke="#86efac" stroke-width="2.5"/>
        <text x="90" y="106" text-anchor="middle" font-size="34">🌲</text>
        <text x="90" y="142" text-anchor="middle" fill="#166534" font-size="13" font-weight="800">تولیدکننده</text>
        <text x="90" y="162" text-anchor="middle" fill="#64748b" font-size="11">درخت و علف</text>
        <text x="168" y="118" text-anchor="middle" fill="#10b981" font-size="22" font-weight="900">→</text>

        <rect x="182" y="54" width="128" height="122" rx="16" fill="#ffffff" stroke="#fde68a" stroke-width="2.5"/>
        <text x="246" y="106" text-anchor="middle" font-size="34">🐇</text>
        <text x="246" y="142" text-anchor="middle" fill="#92400e" font-size="13" font-weight="800">مصرف‌کننده ۱</text>
        <text x="246" y="162" text-anchor="middle" fill="#64748b" font-size="11">گیاه‌خوار (خرگوش)</text>
        <text x="324" y="118" text-anchor="middle" fill="#f59e0b" font-size="22" font-weight="900">→</text>

        <rect x="338" y="54" width="128" height="122" rx="16" fill="#ffffff" stroke="#fca5a5" stroke-width="2.5"/>
        <text x="402" y="106" text-anchor="middle" font-size="34">🦊</text>
        <text x="402" y="142" text-anchor="middle" fill="#991b1b" font-size="13" font-weight="800">مصرف‌کننده ۲</text>
        <text x="402" y="162" text-anchor="middle" fill="#64748b" font-size="11">گوشت‌خوار (روباه)</text>
        <text x="480" y="118" text-anchor="middle" fill="#ef4444" font-size="22" font-weight="900">→</text>

        <rect x="494" y="54" width="124" height="122" rx="16" fill="#ffffff" stroke="#c4b5fd" stroke-width="2.5"/>
        <text x="556" y="106" text-anchor="middle" font-size="34">🍄</text>
        <text x="556" y="142" text-anchor="middle" fill="#5b21b6" font-size="13" font-weight="800">تجزیه‌کننده</text>
        <text x="556" y="162" text-anchor="middle" fill="#64748b" font-size="11">قارچ و باکتری</text>
        <path d="M556,184 Q320,224 90,184" fill="none" stroke="#059669" stroke-width="2.5" stroke-dasharray="6 4"/>
        <text x="320" y="214" text-anchor="middle" fill="#065f46" font-size="12" font-weight="800">♻️ بازگشت مواد معدنی به خاک برای رشد دوباره گیاهان</text>
      `, '#ecfdf5', '#e0f2fe'),
    },

    'g6-sci-ch7': {
      theme: { bgA: '#eff6ff', bgB: '#fdf2f8', accent: '#2563eb', badge: '🚀 علوم ششم • سلامت و فناوری' },
      title: 'سلامت بدن، بازتاب نور و فناوری از گذشته تا آینده',
      chips: ['🥗 تغذیه سالم، ورزش منظم و خواب کافی ضامن سلامت ماست', '🪞 در بازتاب نور، زاویه تابش با زاویه بازتاب برابر است', '🚀 فناوری با الهام از علم زندگی انسان را آسان‌تر می‌کند'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#1e3a8a" font-size="15" font-weight="800">سلامت انسان، آزمایش نور و پیشرفت فناوری</text>
        <!-- Left: Light & Mirror -->
        <rect x="34" y="44" width="276" height="176" rx="14" fill="#ffffff" stroke="#bfdbfe" stroke-width="2"/>
        <text x="172" y="68" text-anchor="middle" fill="#1d4ed8" font-size="13" font-weight="800">قانون بازتاب نور در آینه 🪞</text>
        <line x1="74" y1="184" x2="270" y2="184" stroke="#0284c7" stroke-width="6" stroke-linecap="round"/>
        <line x1="172" y1="86" x2="172" y2="184" stroke="#94a3b8" stroke-width="2" stroke-dasharray="5 4"/>
        <line x1="94" y1="100" x2="172" y2="184" stroke="#f59e0b" stroke-width="3.5"/>
        <line x1="172" y1="184" x2="250" y2="100" stroke="#ef4444" stroke-width="3.5"/>
        <text x="122" y="128" fill="#b45309" font-size="11" font-weight="800">پرتو تابش</text>
        <text x="224" y="128" fill="#dc2626" font-size="11" font-weight="800">پرتو بازتاب</text>
        <text x="172" y="208" text-anchor="middle" fill="#334155" font-size="11" font-weight="800">زاویه تابش = زاویه بازتاب ✓</text>
        <!-- Right: Health & Tech -->
        <rect x="330" y="44" width="276" height="176" rx="14" fill="#ffffff" stroke="#fbcfe8" stroke-width="2"/>
        <text x="468" y="68" text-anchor="middle" fill="#9d174d" font-size="13" font-weight="800">سلامت و سفر فناوری 🚀</text>
        <rect x="350" y="84" width="236" height="48" rx="12" fill="#ecfdf5" stroke="#86efac"/>
        <text x="468" y="114" text-anchor="middle" fill="#065f46" font-size="13" font-weight="800">🥗 تغذیه سالم + 🏃 ورزش + 🪥 بهداشت</text>
        <rect x="350" y="144" width="236" height="58" rx="12" fill="#eef2ff" stroke="#c7d2fe"/>
        <text x="468" y="168" text-anchor="middle" fill="#3730a3" font-size="12" font-weight="800">سیر پیشرفت ابزارهای بشر:</text>
        <text x="468" y="190" text-anchor="middle" fill="#1e293b" font-size="13" font-weight="800">🎡 چرخ ← 📜 کاغذ ← 💻 رایانه ← 🛰️ فضا</text>
      `, '#eff6ff', '#fdf2f8'),
    },

    // --------------------------------------------------------------------------
    // FARSI CHAPTERS (g6-fa-ch1 .. g6-fa-ch6)
    // --------------------------------------------------------------------------
    'g6-fa-ch1': {
      theme: { bgA: '#eef2ff', bgB: '#fdf4ff', accent: '#4f46e5', badge: '📖 فارسی ششم • فصل ۱ آفرینش' },
      title: 'نقشه ذهنی انواع جمله و درخت هم‌خانواده',
      chips: ['💬 جمله‌ها ۴ نوع پیام دارند: خبری، پرسشی، عاطفی و امری', '🌳 واژه‌های هم‌خانواده هم‌ریشه و هم‌معنا هستند (علم، عالم، معلم)', '✨ ستایش خداوند آغازگر همه کارهای نیک است'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#312e81" font-size="15" font-weight="800">نقشه تصویری انواع جمله از نظر پیام</text>
        <circle cx="320" cy="130" r="46" fill="#4f46e5"/>
        <text x="320" y="126" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="900">انواع</text>
        <text x="320" y="146" text-anchor="middle" fill="#e0e7ff" font-size="14" font-weight="900">جمله</text>
        <!-- 4 branches -->
        <line x1="276" y1="108" x2="210" y2="82" stroke="#6366f1" stroke-width="3"/>
        <rect x="44" y="48" width="170" height="60" rx="14" fill="#ffffff" stroke="#818cf8" stroke-width="2"/>
        <text x="129" y="72" text-anchor="middle" fill="#3730a3" font-size="13" font-weight="800">۱. خبری (.)</text>
        <text x="129" y="94" text-anchor="middle" fill="#475569" font-size="11">آسمان آبی است.</text>

        <line x1="364" y1="108" x2="430" y2="82" stroke="#0ea5e9" stroke-width="3"/>
        <rect x="426" y="48" width="170" height="60" rx="14" fill="#ffffff" stroke="#38bdf8" stroke-width="2"/>
        <text x="511" y="72" text-anchor="middle" fill="#0369a1" font-size="13" font-weight="800">۲. پرسشی (؟)</text>
        <text x="511" y="94" text-anchor="middle" fill="#475569" font-size="11">آیا کتاب را خواندی؟</text>

        <line x1="276" y1="152" x2="210" y2="178" stroke="#ec4899" stroke-width="3"/>
        <rect x="44" y="152" width="170" height="60" rx="14" fill="#ffffff" stroke="#f472b6" stroke-width="2"/>
        <text x="129" y="176" text-anchor="middle" fill="#be185d" font-size="13" font-weight="800">۳. عاطفی (!)</text>
        <text x="129" y="198" text-anchor="middle" fill="#475569" font-size="11">چه گل زیبایی!</text>

        <line x1="364" y1="152" x2="430" y2="178" stroke="#10b981" stroke-width="3"/>
        <rect x="426" y="152" width="170" height="60" rx="14" fill="#ffffff" stroke="#34d399" stroke-width="2"/>
        <text x="511" y="176" text-anchor="middle" fill="#047857" font-size="13" font-weight="800">۴. امری (.)</text>
        <text x="511" y="198" text-anchor="middle" fill="#475569" font-size="11">با دقت گوش بده.</text>
      `, '#eef2ff', '#fdf4ff'),
    },

    'g6-fa-ch2': {
      theme: { bgA: '#fef3c7', bgB: '#ede9fe', accent: '#7c3aed', badge: '🦉 فارسی ششم • دانایی و هوشیاری' },
      title: 'بخش‌بندی (هجا)، نشانه جمع «ان» و کنایه',
      chips: ['🧩 هجا یعنی هر بخش از کلمه که با یک نفس ادا می‌شود', '✨ کنایه جمله‌ای است که معنای پنهان و زیباتری دارد', '🛡️ هفت خان رستم نماد شجاعت و هوشیاری در شاهنامه است'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#4c1d95" font-size="15" font-weight="800">هجابندی واژه + درک تصویری «کنایه»</text>
        <!-- Syllables -->
        <rect x="34" y="44" width="572" height="74" rx="14" fill="#ffffff" stroke="#ddd6fe" stroke-width="2"/>
        <text x="524" y="86" text-anchor="middle" fill="#5b21b6" font-size="13" font-weight="800">بخش‌بندی کلمه:</text>
        <rect x="372" y="60" width="84" height="42" rx="10" fill="#8b5cf6"/><text x="414" y="87" text-anchor="middle" fill="#fff" font-size="16" font-weight="900">هو</text>
        <rect x="272" y="60" width="84" height="42" rx="10" fill="#0ea5e9"/><text x="314" y="87" text-anchor="middle" fill="#fff" font-size="16" font-weight="900">ش</text>
        <rect x="172" y="60" width="84" height="42" rx="10" fill="#10b981"/><text x="214" y="87" text-anchor="middle" fill="#fff" font-size="16" font-weight="900">یا</text>
        <rect x="72" y="60" width="84" height="42" rx="10" fill="#f59e0b"/><text x="114" y="87" text-anchor="middle" fill="#fff" font-size="16" font-weight="900">ری</text>
        <!-- Kinayeh -->
        <rect x="34" y="132" width="572" height="88" rx="14" fill="#ffffff" stroke="#fde68a" stroke-width="2"/>
        <rect x="380" y="150" width="206" height="52" rx="12" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>
        <text x="483" y="182" text-anchor="middle" fill="#92400e" font-size="14" font-weight="800">«پشت دستش را داغ کرد»</text>
        <text x="344" y="182" text-anchor="middle" fill="#7c3aed" font-size="22" font-weight="900">←</text>
        <rect x="54" y="150" width="256" height="52" rx="12" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/>
        <text x="182" y="182" text-anchor="middle" fill="#065f46" font-size="14" font-weight="800">کنایه از: توبه کرد و دیگر تکرار نکرد ✓</text>
      `, '#fef3c7', '#ede9fe'),
    },

    'g6-fa-ch3': {
      theme: { bgA: '#ecfdf5', bgB: '#fff1f2', accent: '#059669', badge: '🇮🇷 فارسی ششم • ایرانِ من' },
      title: 'ندا و منادا + کارت راهنمای نشانه‌های نگارشی',
      chips: ['📣 در «ای وطن!»، «ای» حرف ندا و «وطن» منادا است', '✒️ نشانه‌های نگارشی خواندن متن را دقیق و زیبا می‌کنند', '🦁 دریاقُلی نماد فداکاری و دفاع از سرزمین ایران است'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#065f46" font-size="15" font-weight="800">کارت سریع نشانه‌های نگارشی و ندا و منادا</text>
        <!-- Neda -->
        <rect x="36" y="44" width="568" height="58" rx="14" fill="#ffffff" stroke="#86efac" stroke-width="2"/>
        <rect x="448" y="56" width="84" height="34" rx="10" fill="#10b981"/><text x="490" y="78" text-anchor="middle" fill="#fff" font-size="14" font-weight="900">ای</text>
        <text x="416" y="78" text-anchor="middle" fill="#64748b" font-size="16" font-weight="800">+</text>
        <rect x="292" y="56" width="106" height="34" rx="10" fill="#ef4444"/><text x="345" y="78" text-anchor="middle" fill="#fff" font-size="14" font-weight="900">وطن!</text>
        <text x="158" y="78" text-anchor="middle" fill="#0f172a" font-size="13" font-weight="800">«ای» = حرف ندا | «وطن» = منادا 🇮🇷</text>
        <!-- Punctuation cards -->
        <rect x="36" y="116" width="104" height="104" rx="14" fill="#ffffff" stroke="#c7d2fe" stroke-width="2"/>
        <text x="88" y="160" text-anchor="middle" fill="#4f46e5" font-size="34" font-weight="900">.</text>
        <text x="88" y="188" text-anchor="middle" fill="#1e1b4b" font-size="12" font-weight="800">نقطه</text>
        <text x="88" y="206" text-anchor="middle" fill="#64748b" font-size="10">پایان جمله خبری</text>

        <rect x="152" y="116" width="104" height="104" rx="14" fill="#ffffff" stroke="#bae6fd" stroke-width="2"/>
        <text x="204" y="162" text-anchor="middle" fill="#0284c7" font-size="34" font-weight="900">،</text>
        <text x="204" y="188" text-anchor="middle" fill="#0c4a6e" font-size="12" font-weight="800">ویرگول</text>
        <text x="204" y="206" text-anchor="middle" fill="#64748b" font-size="10">مکث کوتاه در جمله</text>

        <rect x="268" y="116" width="104" height="104" rx="14" fill="#ffffff" stroke="#fde68a" stroke-width="2"/>
        <text x="320" y="162" text-anchor="middle" fill="#d97706" font-size="32" font-weight="900">؟</text>
        <text x="320" y="188" text-anchor="middle" fill="#78350f" font-size="12" font-weight="800">پرسش</text>
        <text x="320" y="206" text-anchor="middle" fill="#64748b" font-size="10">پایان جمله سوالی</text>

        <rect x="384" y="116" width="104" height="104" rx="14" fill="#ffffff" stroke="#fbcfe8" stroke-width="2"/>
        <text x="436" y="162" text-anchor="middle" fill="#db2777" font-size="32" font-weight="900">!</text>
        <text x="436" y="188" text-anchor="middle" fill="#831843" font-size="12" font-weight="800">تعجب و ندا</text>
        <text x="436" y="206" text-anchor="middle" fill="#64748b" font-size="10">احساس و شگفتی</text>

        <rect x="500" y="116" width="104" height="104" rx="14" fill="#ffffff" stroke="#a7f3d0" stroke-width="2"/>
        <text x="552" y="162" text-anchor="middle" fill="#059669" font-size="28" font-weight="900">« »</text>
        <text x="552" y="188" text-anchor="middle" fill="#065f46" font-size="12" font-weight="800">گیومه</text>
        <text x="552" y="206" text-anchor="middle" fill="#64748b" font-size="10">نقل‌قول دقیق</text>
      `, '#ecfdf5', '#fff1f2'),
    },

    'g6-fa-ch4': {
      theme: { bgA: '#fffbeb', bgB: '#eef2ff', accent: '#d97706', badge: '🌟 فارسی ششم • نام‌آوران' },
      title: 'آرایه تشبیه، قالب مثنوی و نام‌آوران علم و ادب',
      chips: ['☀️ تشبیه: مانند کردن چیزی (مشبّه) به چیز دیگر (مشبّه‌به)', '📚 علامه دهخدا پدیدآورنده بزرگ‌ترین لغت‌نامه فارسی است', '📜 مثنوی قالبی شعری است که هر بیت قافیه جداگانه دارد'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#78350f" font-size="15" font-weight="800">ساختار تصویری آرایه «تشبیه»</text>
        <rect x="44" y="54" width="166" height="92" rx="16" fill="#ffffff" stroke="#6366f1" stroke-width="2.5"/>
        <text x="127" y="88" text-anchor="middle" fill="#4f46e5" font-size="12" font-weight="800">مشبّه (چه چیزی؟)</text>
        <text x="127" y="122" text-anchor="middle" fill="#1e1b4b" font-size="20" font-weight="900">شهدا / علم</text>

        <rect x="242" y="76" width="156" height="48" rx="24" fill="#f59e0b"/>
        <text x="320" y="106" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="900">مثلِ / مانندِ ✨</text>

        <rect x="430" y="54" width="166" height="92" rx="16" fill="#ffffff" stroke="#eab308" stroke-width="2.5"/>
        <text x="513" y="88" text-anchor="middle" fill="#b45309" font-size="12" font-weight="800">مشبّه‌به (به چه چیزی؟)</text>
        <text x="513" y="122" text-anchor="middle" fill="#78350f" font-size="20" font-weight="900">☀️ خورشید / درخت</text>

        <rect x="44" y="166" width="552" height="54" rx="14" fill="#ffffff" stroke="#c7d2fe" stroke-width="2"/>
        <text x="320" y="198" text-anchor="middle" fill="#312e81" font-size="13" font-weight="800">🏛️ نام‌آوران این فصل: دهخدا (لغت‌نامه) • عطار و مولوی (مثنوی) • ابن‌سینا (پزشکی و دانش)</text>
      `, '#fffbeb', '#eef2ff'),
    },

    'g6-fa-ch5': {
      theme: { bgA: '#f0fdfa', bgB: '#fdf2f8', accent: '#0d9488', badge: '🌿 فارسی ششم • راهِ زندگی' },
      title: 'شخصیت‌بخشی (تشخیص) و گفت‌وگوی ادبی (مناظره)',
      chips: ['🌳 شخصیت‌بخشی: دادن ویژگی انسان به طبیعت و اشیا', '💬 مناظره: گفت‌وگوی دو چیز یا دو نفر برای بیان یک نکته اخلاقی', '🤝 مشورت با دوستان دانا راه زندگی را روشن می‌کند'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#115e59" font-size="15" font-weight="800">آرایه شخصیت‌بخشی (جان‌بخشی) و مناظره</text>
        <!-- Left card: Smiling Tree -->
        <rect x="38" y="46" width="270" height="172" rx="16" fill="#ffffff" stroke="#5eead4" stroke-width="2"/>
        <circle cx="173" cy="108" r="38" fill="#4ade80"/>
        <rect x="163" y="142" width="20" height="34" rx="4" fill="#92400e"/>
        <circle cx="160" cy="102" r="4" fill="#0f172a"/><circle cx="186" cy="102" r="4" fill="#0f172a"/>
        <path d="M158,118 Q173,132 188,118" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
        <text x="173" y="200" text-anchor="middle" fill="#0f766e" font-size="12" font-weight="800">«درخت به نسیم لبخند زد!» (تشخیص)</text>
        <!-- Right card: Debate bubbles -->
        <rect x="332" y="46" width="270" height="172" rx="16" fill="#ffffff" stroke="#fbcfe8" stroke-width="2"/>
        <rect x="360" y="66" width="166" height="44" rx="14" fill="#eef2ff" stroke="#818cf8" stroke-width="2"/>
        <text x="443" y="93" text-anchor="middle" fill="#3730a3" font-size="12" font-weight="800">🐦 پرنده: آزادی از همه چیز بهتر است!</text>
        <rect x="406" y="122" width="174" height="44" rx="14" fill="#fce7f3" stroke="#f472b6" stroke-width="2"/>
        <text x="493" y="149" text-anchor="middle" fill="#9d174d" font-size="12" font-weight="800">🌊 رود: رفتن و بخشیدن رمز زندگی است!</text>
        <text x="467" y="200" text-anchor="middle" fill="#831843" font-size="12" font-weight="800">گفت‌وگوی دو نماد = مناظره 💬</text>
      `, '#f0fdfa', '#fdf2f8'),
    },

    'g6-fa-ch6': {
      theme: { bgA: '#eef2ff', bgB: '#ecfdf5', accent: '#4338ca', badge: '⚖️ فارسی ششم • علم و عمل' },
      title: 'آرایه تضاد، آداب مطالعه و پیوند علم و عمل',
      chips: ['⚖️ تضاد: آوردن دو کلمه با معنای مخالف کنار هم (شب و روز)', '📖 آداب مطالعه: مکان آرام، نور کافی و یادداشت‌برداری', '🌟 علم بدون عمل مانند درخت بدون میوه است'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#1e1b4b" font-size="15" font-weight="800">ترازوی آرایه «تضاد» و کلیدهای مطالعه مؤثر</text>
        <!-- Scale -->
        <rect x="36" y="44" width="290" height="176" rx="16" fill="#ffffff" stroke="#c7d2fe" stroke-width="2"/>
        <line x1="181" y1="84" x2="181" y2="174" stroke="#4f46e5" stroke-width="5"/>
        <line x1="94" y1="100" x2="268" y2="100" stroke="#4f46e5" stroke-width="4" stroke-linecap="round"/>
        <rect x="56" y="112" width="84" height="38" rx="10" fill="#fef08a" stroke="#eab308" stroke-width="2"/>
        <text x="98" y="136" text-anchor="middle" fill="#854d0e" font-size="13" font-weight="800">☀️ روشنی</text>
        <rect x="222" y="112" width="84" height="38" rx="10" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
        <text x="264" y="136" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">🌙 تاریکی</text>
        <text x="181" y="202" text-anchor="middle" fill="#3730a3" font-size="12" font-weight="800">آرایه تضاد (دانایی ≠ نادانی)</text>
        <!-- Study habits -->
        <rect x="346" y="44" width="258" height="176" rx="16" fill="#ffffff" stroke="#86efac" stroke-width="2"/>
        <text x="475" y="72" text-anchor="middle" fill="#065f46" font-size="13" font-weight="800">۳ کلید طلایی مطالعه 📚</text>
        <rect x="366" y="86" width="218" height="32" rx="10" fill="#ecfdf5"/><text x="475" y="107" text-anchor="middle" fill="#047857" font-size="12" font-weight="800">۱. نور مناسب و میز مرتب 💡</text>
        <rect x="366" y="126" width="218" height="32" rx="10" fill="#e0f2fe"/><text x="475" y="147" text-anchor="middle" fill="#0369a1" font-size="12" font-weight="800">۲. یادداشت‌برداری نکات کلیدی ✏️</text>
        <rect x="366" y="166" width="218" height="32" rx="10" fill="#fef3c7"/><text x="475" y="187" text-anchor="middle" fill="#92400e" font-size="12" font-weight="800">۳. به‌کاربستن علم در عمل 🌟</text>
      `, '#eef2ff', '#ecfdf5'),
    },

    // --------------------------------------------------------------------------
    // NEGARESH CHAPTERS (g6-neg-ch1 .. g6-neg-ch6)
    // --------------------------------------------------------------------------
    'g6-neg-ch1': {
      theme: { bgA: '#fff7ed', bgB: '#ecfdf5', accent: '#ea580c', badge: '✍️ نگارش ششم • درست‌نویسی' },
      title: 'زبان معیار (پرهیز از شکسته‌نویسی) و مترادف‌ها',
      chips: ['✅ در نوشتن از زبان معیار استفاده کن: «می‌خواهم» نه «می‌خوام»', '🔄 برای جلوگیری از تکرار، از واژه‌های هم‌معنی (مترادف) استفاده کن', '🧹 متن کوتاه و پاکیزه زیباتر خوانده می‌شود'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#9a3412" font-size="15" font-weight="800">کارت درست‌نویسی: زبان محاوره ❌ ← زبان معیار ✅</text>
        <rect x="44" y="48" width="256" height="168" rx="16" fill="#fff1f2" stroke="#fda4af" stroke-width="2"/>
        <text x="172" y="76" text-anchor="middle" fill="#be123c" font-size="13" font-weight="800">❌ شکسته‌نویسی (نادرست در انشا)</text>
        <text x="172" y="114" text-anchor="middle" fill="#881337" font-size="15" font-weight="800">می‌خوام برم خونه</text>
        <text x="172" y="150" text-anchor="middle" fill="#881337" font-size="15" font-weight="800">اون کتابو خوندم</text>
        <text x="172" y="186" text-anchor="middle" fill="#881337" font-size="15" font-weight="800">نون تازه خریدیم</text>

        <text x="320" y="138" text-anchor="middle" fill="#10b981" font-size="26" font-weight="900">←</text>

        <rect x="340" y="48" width="256" height="168" rx="16" fill="#ecfdf5" stroke="#6ee7b7" stroke-width="2"/>
        <text x="468" y="76" text-anchor="middle" fill="#047857" font-size="13" font-weight="800">✅ زبان معیار (درست و زیبا)</text>
        <text x="468" y="114" text-anchor="middle" fill="#064e3b" font-size="15" font-weight="800">می‌خواهم به خانه بروم</text>
        <text x="468" y="150" text-anchor="middle" fill="#064e3b" font-size="15" font-weight="800">آن کتاب را خواندم</text>
        <text x="468" y="186" text-anchor="middle" fill="#064e3b" font-size="15" font-weight="800">نان تازه خریدیم</text>
      `, '#fff7ed', '#ecfdf5'),
    },

    'g6-neg-ch2': {
      theme: { bgA: '#fefce8', bgB: '#e0f2fe', accent: '#0284c7', badge: '📝 نگارش ششم • شرح‌حال‌نویسی' },
      title: 'مسیر ۴ مرحله‌ای نوشتن شرح‌حال (زندگی‌نامه)',
      chips: ['📅 شرح‌حال را به ترتیب زمان زندگی می‌نویسیم', '✂️ جمله‌های کوتاه و ساده خواندن متن را لذت‌بخش می‌کند', '🎭 استفاده از واژه‌های متضاد به داستان هیجان می‌دهد'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#0c4a6e" font-size="15" font-weight="800">نقشه ۴ گام نوشتن زندگی‌نامه (شرح‌حال)</text>
        <line x1="88" y1="126" x2="552" y2="126" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
        <circle cx="540" cy="126" r="24" fill="#0ea5e9"/><text x="540" y="133" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">۱</text>
        <text x="540" y="84" text-anchor="middle" fill="#0369a1" font-size="13" font-weight="800">👶 تولد و کودکی</text>
        <text x="540" y="176" text-anchor="middle" fill="#475569" font-size="11">نام، سال و شهر تولد</text>

        <circle cx="394" cy="126" r="24" fill="#6366f1"/><text x="394" y="133" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">۲</text>
        <text x="394" y="84" text-anchor="middle" fill="#4338ca" font-size="13" font-weight="800">📚 تحصیل و آموزش</text>
        <text x="394" y="176" text-anchor="middle" fill="#475569" font-size="11">علاقه‌ها و استادان</text>

        <circle cx="248" cy="126" r="24" fill="#10b981"/><text x="248" y="133" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">۳</text>
        <text x="248" y="84" text-anchor="middle" fill="#047857" font-size="13" font-weight="800">🏆 تلاش و آثار</text>
        <text x="248" y="176" text-anchor="middle" fill="#475569" font-size="11">کتاب‌ها و افتخارات</text>

        <circle cx="102" cy="126" r="24" fill="#f59e0b"/><text x="102" y="133" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">۴</text>
        <text x="102" y="84" text-anchor="middle" fill="#b45309" font-size="13" font-weight="800">🌟 یاد و پیام</text>
        <text x="102" y="176" text-anchor="middle" fill="#475569" font-size="11">تأثیر ماندگار بر مردم</text>
      `, '#fefce8', '#e0f2fe'),
    },

    'g6-neg-ch3': {
      theme: { bgA: '#fdf2f8', bgB: '#ecfdf5', accent: '#db2777', badge: '🎨 نگارش ششم • توصیف با حواس' },
      title: 'ستاره حواس پنج‌گانه در توصیف‌نویسی',
      chips: ['👁️ با بیان رنگ‌ها، صداها و بوها، خواننده را به داخل متن ببر!', '✨ ترکیب تشبیه با حواس پنج‌گانه توصیف را جادویی می‌کند', '🇮🇷 توصیف زیبایی‌های ایران حس میهن‌دوستی را زنده می‌کند'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#831843" font-size="15" font-weight="800">توصیف زنده با کمک حواس پنج‌گانه</text>
        <circle cx="320" cy="134" r="42" fill="#ec4899"/>
        <text x="320" y="130" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="900">توصیف</text>
        <text x="320" y="148" text-anchor="middle" fill="#fce7f3" font-size="13" font-weight="900">زنده ✨</text>
        <!-- 5 senses -->
        <rect x="254" y="42" width="132" height="36" rx="18" fill="#ffffff" stroke="#38bdf8" stroke-width="2"/>
        <text x="320" y="65" text-anchor="middle" fill="#0369a1" font-size="12" font-weight="800">👁️ بینایی (رنگ و نور)</text>

        <rect x="448" y="84" width="154" height="38" rx="18" fill="#ffffff" stroke="#818cf8" stroke-width="2"/>
        <text x="525" y="108" text-anchor="middle" fill="#3730a3" font-size="12" font-weight="800">👂 شنوایی (صدای آب)</text>

        <rect x="434" y="168" width="160" height="38" rx="18" fill="#ffffff" stroke="#34d399" stroke-width="2"/>
        <text x="514" y="192" text-anchor="middle" fill="#047857" font-size="12" font-weight="800">👃 بویایی (عطر باران)</text>

        <rect x="46" y="168" width="160" height="38" rx="18" fill="#ffffff" stroke="#fbbf24" stroke-width="2"/>
        <text x="126" y="192" text-anchor="middle" fill="#92400e" font-size="12" font-weight="800">👅 چشایی (طعم میوه)</text>

        <rect x="38" y="84" width="154" height="38" rx="18" fill="#ffffff" stroke="#f472b6" stroke-width="2"/>
        <text x="115" y="108" text-anchor="middle" fill="#be185d" font-size="12" font-weight="800">✋ لامسه (نسیم خنک)</text>
      `, '#fdf2f8', '#ecfdf5'),
    },

    'g6-neg-ch4': {
      theme: { bgA: '#eef2ff', bgB: '#fef3c7', accent: '#4f46e5', badge: '🗞️ نگارش ششم • گزارش و روزنامه' },
      title: 'مرتب‌سازی الفبایی، روزنامه دیواری و گزارش‌نویسی',
      chips: ['🔤 برای یافتن واژه در لغت‌نامه، به ترتیب حروف الفبا دقت کن', '🗞️ روزنامه دیواری شامل سرمقاله، خبر، داستان، جدول و نقاشی است', '📋 گزارش خوب پاسخِ «کی، کجا، چه کسی و چطور» را می‌دهد'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#1e1b4b" font-size="15" font-weight="800">طراحی روزنامه دیواری و ترتیب الفبایی</text>
        <!-- Wall newspaper wireframe -->
        <rect x="40" y="44" width="320" height="176" rx="14" fill="#ffffff" stroke="#818cf8" stroke-width="2.5"/>
        <rect x="56" y="56" width="288" height="30" rx="8" fill="#4f46e5"/>
        <text x="200" y="76" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">🗞️ نام روزنامه دیواری (تیتر اصلی)</text>
        <rect x="210" y="96" width="134" height="52" rx="8" fill="#eef2ff" stroke="#c7d2fe"/>
        <text x="277" y="126" text-anchor="middle" fill="#3730a3" font-size="12" font-weight="800">سرمقاله و گزارش</text>
        <rect x="56" y="96" width="142" height="52" rx="8" fill="#fef3c7" stroke="#fde68a"/>
        <text x="127" y="126" text-anchor="middle" fill="#92400e" font-size="12" font-weight="800">🎨 نقاشی و کاریکاتور</text>
        <rect x="56" y="158" width="288" height="48" rx="8" fill="#ecfdf5" stroke="#a7f3d0"/>
        <text x="200" y="186" text-anchor="middle" fill="#065f46" font-size="12" font-weight="800">🧩 جدول، ضرب‌المثل و دانستنی‌های علمی</text>
        <!-- Alphabet cards -->
        <rect x="382" y="44" width="222" height="176" rx="14" fill="#ffffff" stroke="#fde68a" stroke-width="2"/>
        <text x="493" y="74" text-anchor="middle" fill="#92400e" font-size="13" font-weight="800">ترتیب الفبایی لغت‌نامه 🔤</text>
        <rect x="546" y="96" width="40" height="42" rx="10" fill="#ef4444"/><text x="566" y="123" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">آ</text>
        <rect x="496" y="96" width="40" height="42" rx="10" fill="#f59e0b"/><text x="516" y="123" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">ب</text>
        <rect x="446" y="96" width="40" height="42" rx="10" fill="#10b981"/><text x="466" y="123" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">پ</text>
        <rect x="396" y="96" width="40" height="42" rx="10" fill="#3b82f6"/><text x="416" y="123" text-anchor="middle" fill="#fff" font-size="18" font-weight="900">ت</text>
        <text x="493" y="170" text-anchor="middle" fill="#334155" font-size="12" font-weight="700">مثال: آب ← باران ← پرواز ← تابستان</text>
        <text x="493" y="196" text-anchor="middle" fill="#059669" font-size="11" font-weight="800">اگر حرف اول یکی بود، حرف دوم را ببین!</text>
      `, '#eef2ff', '#fef3c7'),
    },

    'g6-neg-ch5': {
      theme: { bgA: '#f0fdfa', bgB: '#eef2ff', accent: '#0d9488', badge: '📔 نگارش ششم • خلاصه و خاطره' },
      title: 'قیف خلاصه‌نویسی و خاطره‌نویسی با واژه‌های ربط',
      chips: ['📔 خاطره را با فعل اول‌شخص (رفتم، دیدم) و حس واقعی بنویس', '🔽 خلاصه‌نویسی: حفظ پیام اصلی و حذف جزئیات غیرضروری', '🔗 واژه‌های ربط (اما، زیرا، سپس) جمله‌ها را به هم پیوند می‌دهند'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#115e59" font-size="15" font-weight="800">قیف هوشمند خلاصه‌نویسی (از متن بلند به چکیده دقیق)</text>
        <polygon points="104,52 536,52 440,126 200,126" fill="#ccfbf1" stroke="#0d9488" stroke-width="2.5"/>
        <text x="320" y="84" text-anchor="middle" fill="#134e4a" font-size="14" font-weight="800">متن کامل درس (همه جمله‌ها + مثال‌ها و جزئیات)</text>
        <text x="320" y="110" text-anchor="middle" fill="#0f766e" font-size="12" font-weight="700">✂️ حذف تکرارها و جزئیات فرعی</text>

        <polygon points="200,130 440,130 392,172 248,172" fill="#99f6e4" stroke="#0d9488" stroke-width="2"/>
        <text x="320" y="156" text-anchor="middle" fill="#115e59" font-size="12" font-weight="800">🔗 پیوند پیام‌های اصلی با «سپس، زیرا، اما»</text>

        <rect x="190" y="180" width="260" height="44" rx="12" fill="#0d9488"/>
        <text x="320" y="207" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="900">✅ خلاصه کوتاه، دقیق و به زبان خودت!</text>
      `, '#f0fdfa', '#eef2ff'),
    },

    'g6-neg-ch6': {
      theme: { bgA: '#fdf4ff', bgB: '#fffbeb', accent: '#9333ea', badge: '🎭 نگارش ششم • شعر به نثر و مثل' },
      title: 'بازگردانی شعر به نثر و داستان‌نویسی از ضرب‌المثل',
      chips: ['📜 برای برگرداندن شعر به نثر، اول معنی واژه‌های سخت را پیدا کن', '🔄 جای کلمات را مرتب کن تا جمله ساده و روان فارسی شود', '💡 هر ضرب‌المثل یک پیام کوتاه است که می‌توانی برایش داستان بسازی'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#581c87" font-size="15" font-weight="800">فلوچارت ۳ مرحله‌ای بازگردانی شعر به نثر ساده</text>
        <rect x="424" y="60" width="176" height="114" rx="16" fill="#ffffff" stroke="#d8b4fe" stroke-width="2.5"/>
        <text x="512" y="92" text-anchor="middle" fill="#7e22ce" font-size="13" font-weight="800">گام ۱: خواندن بیت 📜</text>
        <text x="512" y="124" text-anchor="middle" fill="#334155" font-size="12" font-weight="700">یافتن معنی واژه‌های</text>
        <text x="512" y="146" text-anchor="middle" fill="#334155" font-size="12" font-weight="700">ناآشنا و پیام شعر</text>

        <text x="404" y="124" text-anchor="middle" fill="#9333ea" font-size="22" font-weight="900">←</text>

        <rect x="232" y="60" width="154" height="114" rx="16" fill="#ffffff" stroke="#fde68a" stroke-width="2.5"/>
        <text x="309" y="92" text-anchor="middle" fill="#b45309" font-size="13" font-weight="800">گام ۲: مرتب‌سازی 🧩</text>
        <text x="309" y="124" text-anchor="middle" fill="#334155" font-size="12" font-weight="700">نهاد در آغاز جمله</text>
        <text x="309" y="146" text-anchor="middle" fill="#334155" font-size="12" font-weight="700">و فعل در پایان جمله</text>

        <text x="212" y="124" text-anchor="middle" fill="#10b981" font-size="22" font-weight="900">←</text>

        <rect x="38" y="60" width="156" height="114" rx="16" fill="#ecfdf5" stroke="#6ee7b7" stroke-width="2.5"/>
        <text x="116" y="92" text-anchor="middle" fill="#047857" font-size="13" font-weight="800">گام ۳: نثر روان ✅</text>
        <text x="116" y="124" text-anchor="middle" fill="#065f46" font-size="12" font-weight="700">نوشتن جمله ساده</text>
        <text x="116" y="146" text-anchor="middle" fill="#065f46" font-size="12" font-weight="700">با حفظ پیام شاعر</text>

        <text x="320" y="210" text-anchor="middle" fill="#6b21a8" font-size="12" font-weight="800">💬 ضرب‌المثل نمونه: «کار نیکو کردن از پر کردن است» ← با تمرین مداوم ماهر می‌شویم!</text>
      `, '#fdf4ff', '#fffbeb'),
    },

    // --------------------------------------------------------------------------
    // SOCIAL STUDIES CHAPTERS (g6-soc-ch1 .. g6-soc-ch6)
    // --------------------------------------------------------------------------
    'g6-soc-ch1': {
      theme: { bgA: '#eff6ff', bgB: '#ecfdf5', accent: '#2563eb', badge: '🤝 مطالعات ششم • دوستی و تصمیم‌گیری' },
      title: 'نقشه ۴ گام تصمیم‌گیری هوشمندانه و آداب دوستی',
      chips: ['🤝 دوست خوب راستگو، مهربان و مشوق کارهای نیک است', '🧠 قبل از تصمیم مهم، همه راه‌ها و پیامدهایش را بسنج', '💬 مشورت با والدین و معلم احتمال اشتباه را کم می‌کند'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#1e3a8a" font-size="15" font-weight="800">چهار گام طلایی برای یک تصمیم‌گیری درست</text>
        <rect x="466" y="58" width="142" height="118" rx="16" fill="#ffffff" stroke="#93c5fd" stroke-width="2.5"/>
        <text x="537" y="94" text-anchor="middle" font-size="28">🔍</text>
        <text x="537" y="126" text-anchor="middle" fill="#1d4ed8" font-size="13" font-weight="800">۱. شناخت مسئله</text>
        <text x="537" y="150" text-anchor="middle" fill="#64748b" font-size="11">دقیقاً چه می‌خواهم؟</text>

        <rect x="316" y="58" width="136" height="118" rx="16" fill="#ffffff" stroke="#a5b4fc" stroke-width="2.5"/>
        <text x="384" y="94" text-anchor="middle" font-size="28">🛣️</text>
        <text x="384" y="126" text-anchor="middle" fill="#4338ca" font-size="13" font-weight="800">۲. یافتن راه‌ها</text>
        <text x="384" y="150" text-anchor="middle" fill="#64748b" font-size="11">سود و زیان هر راه</text>

        <rect x="166" y="58" width="136" height="118" rx="16" fill="#ffffff" stroke="#fde68a" stroke-width="2.5"/>
        <text x="234" y="94" text-anchor="middle" font-size="28">💬</text>
        <text x="234" y="126" text-anchor="middle" fill="#b45309" font-size="13" font-weight="800">۳. مشورت کردن</text>
        <text x="234" y="150" text-anchor="middle" fill="#64748b" font-size="11">پدر، مادر و معلم</text>

        <rect x="28" y="58" width="124" height="118" rx="16" fill="#ecfdf5" stroke="#34d399" stroke-width="2.5"/>
        <text x="90" y="94" text-anchor="middle" font-size="28">✅</text>
        <text x="90" y="126" text-anchor="middle" fill="#047857" font-size="13" font-weight="800">۴. بهترین انتخاب</text>
        <text x="90" y="150" text-anchor="middle" fill="#065f46" font-size="11">اجرا و مسئولیت‌پذیری</text>

        <text x="320" y="210" text-anchor="middle" fill="#1e40af" font-size="12" font-weight="800">🌟 دوست خوب آینه انسان است و در سختی‌ها کنار ما می‌ماند.</text>
      `, '#eff6ff', '#ecfdf5'),
    },

    'g6-soc-ch2': {
      theme: { bgA: '#f0fdf4', bgB: '#fffbeb', accent: '#15803d', badge: '🌾 مطالعات ششم • کشاورزی و انرژی' },
      title: 'کشاورزی در ایران و منابع انرژی (نفت و انرژی‌های پاک)',
      chips: ['🌾 عوامل کشاورزی: آب کافی، خاک حاصلخیز، نور خورشید و آب‌وهوا', '🛢️ نفت و گاز (طلای سیاه) سوخت‌های فسیلی و تجدیدناپذیرند', '☀️ انرژی خورشیدی و بادی پاک و تجدیدپذیر هستند'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#14532d" font-size="15" font-weight="800">کشاورزی و مقایسه انرژی‌های تجدیدناپذیر با انرژی پاک</text>
        <!-- Agriculture -->
        <rect x="34" y="44" width="276" height="176" rx="16" fill="#ffffff" stroke="#86efac" stroke-width="2"/>
        <text x="172" y="72" text-anchor="middle" fill="#166534" font-size="13" font-weight="800">🌾 عوامل مؤثر در کشاورزی</text>
        <rect x="52" y="88" width="112" height="50" rx="10" fill="#e0f2fe"/><text x="108" y="118" text-anchor="middle" fill="#0369a1" font-size="13" font-weight="800">💧 آب و باران</text>
        <rect x="178" y="88" width="112" height="50" rx="10" fill="#fef3c7"/><text x="234" y="118" text-anchor="middle" fill="#92400e" font-size="13" font-weight="800">🪴 خاک حاصلخیز</text>
        <rect x="52" y="150" width="238" height="48" rx="10" fill="#dcfce7"/><text x="171" y="180" text-anchor="middle" fill="#166534" font-size="12" font-weight="800">🚜 از مزرعه ← کارخانه ← سفره مردم</text>
        <!-- Energy -->
        <rect x="330" y="44" width="276" height="176" rx="16" fill="#ffffff" stroke="#fde68a" stroke-width="2"/>
        <text x="468" y="72" text-anchor="middle" fill="#92400e" font-size="13" font-weight="800">⚡ منابع انرژی ایران</text>
        <rect x="348" y="88" width="240" height="50" rx="10" fill="#fee2e2" stroke="#fca5a5"/>
        <text x="468" y="110" text-anchor="middle" fill="#991b1b" font-size="12" font-weight="800">🛢️ نفت و گاز (طلای سیاه)</text>
        <text x="468" y="128" text-anchor="middle" fill="#7f1d1d" font-size="10.5">تجدیدناپذیر • نیاز به صرفه‌جویی</text>
        <rect x="348" y="150" width="240" height="50" rx="10" fill="#ecfdf5" stroke="#6ee7b7"/>
        <text x="468" y="172" text-anchor="middle" fill="#065f46" font-size="12" font-weight="800">☀️ خورشید + 💨 باد + 💧 آب</text>
        <text x="468" y="190" text-anchor="middle" fill="#047857" font-size="10.5">پاک، بدون آلودگی و تجدیدپذیر ✓</text>
      `, '#f0fdf4', '#fffbeb'),
    },

    'g6-soc-ch3': {
      theme: { bgA: '#eff6ff', bgB: '#fdf4ff', accent: '#1d4ed8', badge: '🕌 مطالعات ششم • علم و اصفهان صفویه' },
      title: 'دانشمندان دوره اسلامی و شکوفایی اصفهان (نصف جهان)',
      chips: ['📚 ابن‌سینا، خوارزمی، رازی و بیرونی پیشگامان علم در جهان بودند', '🕌 میدان نقش‌جهان، سی‌وسه‌پل و مسجد امام از شاهکارهای دوره صفویه‌اند', '🎨 امنیت، حمایت از هنرمندان و تجارت باعث شکوفایی اصفهان شد'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#1e3a8a" font-size="15" font-weight="800">میراث علمی تمدن اسلامی و هنر معماری اصفهان</text>
        <!-- Dome silhouette -->
        <rect x="34" y="44" width="268" height="176" rx="16" fill="#ffffff" stroke="#93c5fd" stroke-width="2"/>
        <path d="M108,150 Q168,66 228,150 Z" fill="#0284c7" stroke="#1e3a8a" stroke-width="2.5"/>
        <rect x="108" y="150" width="120" height="40" fill="#bae6fd" stroke="#0284c7" stroke-width="2"/>
        <path d="M148,190 L148,164 Q168,148 188,164 L188,190 Z" fill="#1e3a8a"/>
        <rect x="74" y="96" width="16" height="94" rx="4" fill="#38bdf8"/>
        <rect x="246" y="96" width="16" height="94" rx="4" fill="#38bdf8"/>
        <text x="168" y="210" text-anchor="middle" fill="#1e40af" font-size="12" font-weight="800">اصفهان، نصف جهان (میدان نقش‌جهان)</text>
        <!-- Scholars -->
        <rect x="322" y="44" width="286" height="176" rx="16" fill="#ffffff" stroke="#d8b4fe" stroke-width="2"/>
        <text x="465" y="72" text-anchor="middle" fill="#6b21a8" font-size="13" font-weight="800">🌟 ستارگان علم و دانش اسلامی</text>
        <rect x="342" y="86" width="246" height="34" rx="10" fill="#eef2ff"/><text x="465" y="108" text-anchor="middle" fill="#3730a3" font-size="12" font-weight="800">🩺 ابن‌سینا و زکریای رازی (پزشکی و شیمی)</text>
        <rect x="342" y="128" width="246" height="34" rx="10" fill="#fef3c7"/><text x="465" y="150" text-anchor="middle" fill="#92400e" font-size="12" font-weight="800">🔢 خوارزمی (پدر علم جبر و الگوریتم)</text>
        <rect x="342" y="170" width="246" height="34" rx="10" fill="#ecfdf5"/><text x="465" y="192" text-anchor="middle" fill="#065f46" font-size="12" font-weight="800">🔭 ابوریحان بیرونی (نجوم و جغرافیا)</text>
      `, '#eff6ff', '#fdf4ff'),
    },

    'g6-soc-ch4': {
      theme: { bgA: '#fdf2f8', bgB: '#fffbeb', accent: '#db2777', badge: '⏰ مطالعات ششم • فراغت و پوشاک' },
      title: 'چرخ متعادل ۲۴ ساعته و زنجیره تولید پوشاک',
      chips: ['⏰ برنامه متعادل: خواب کافی + درس + ورزش + بازی + خانواده', '👕 لباس‌ها با توجه به فصل، شغل و فرهنگ منطقه انتخاب می‌شوند', '🧵 مراحل تولید پوشاک: پنبه/پشم ← نخ‌ریسی ← پارچه‌بافی ← دوخت'],
      svg: () => svgWrap(`
        <text x="320" y="26" text-anchor="middle" fill="#831843" font-size="15" font-weight="800">برنامه متعادل شبانه‌روز + سفر تولید لباس</text>
        <!-- Balanced Wheel -->
        <rect x="34" y="44" width="256" height="176" rx="16" fill="#ffffff" stroke="#fbcfe8" stroke-width="2"/>
        <circle cx="162" cy="126" r="58" fill="#38bdf8"/>
        <path d="M162,126 L162,68 A58,58 0 0,1 220,126 Z" fill="#6366f1"/>
        <path d="M162,126 L220,126 A58,58 0 0,1 162,184 Z" fill="#10b981"/>
        <path d="M162,126 L162,184 A58,58 0 0,1 104,126 Z" fill="#f59e0b"/>
        <text x="190" y="106" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">درس</text>
        <text x="190" y="154" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">ورزش</text>
        <text x="134" y="154" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">فراغت</text>
        <text x="134" y="106" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">خواب</text>
        <text x="162" y="206" text-anchor="middle" fill="#9d174d" font-size="12" font-weight="800">چرخ ۲۴ ساعت متعادل ⏰</text>
        <!-- Clothing chain -->
        <rect x="310" y="44" width="296" height="176" rx="16" fill="#ffffff" stroke="#fde68a" stroke-width="2"/>
        <text x="458" y="74" text-anchor="middle" fill="#92400e" font-size="13" font-weight="800">سفر تولید لباس از طبیعت تا کمد 👕</text>
        <rect x="330" y="92" width="256" height="44" rx="12" fill="#fef3c7"/>
        <text x="458" y="119" text-anchor="middle" fill="#78350f" font-size="14" font-weight="800">☁️ پنبه ← 🧵 نخ ← 🧣 پارچه ← 👕 لباس</text>
        <rect x="330" y="150" width="256" height="50" rx="12" fill="#ecfdf5"/>
        <text x="458" y="172" text-anchor="middle" fill="#065f46" font-size="12" font-weight="800">💡 حمایت از تولید ایرانی = رونق کار و اقتصاد</text>
        <text x="458" y="191" text-anchor="middle" fill="#047857" font-size="11">در زمستان لباس پشمی و در تابستان لباس نخی می‌پوشیم.</text>
      `, '#fdf2f8', '#fffbeb'),
    },

    'g6-soc-ch5': {
      theme: { bgA: '#e0f2fe', bgB: '#ecfdf5', accent: '#0284c7', badge: '🧭 مطالعات ششم • دریاها و همسایگان' },
      title: 'نقشه تصویری دریاهای ایران و کشورهای همسایه',
      chips: ['🌊 شمال ایران: دریای خزر (بزرگ‌ترین دریاچه جهان)', '⚓ جنوب ایران: خلیج فارس و دریای عمان (راه به اقیانوس)', '🗺️ همسایگان مهم: ترکیه و عراق (غرب)، افغانستان و پاکستان (شرق)'],
      svg: () => svgWrap(`
        <text x="320" y="24" text-anchor="middle" fill="#0c4a6e" font-size="15" font-weight="800">جغرافیای ایران: دریاها، جهت‌ها و همسایگان</text>
        <!-- Caspian Sea (North) -->
        <ellipse cx="320" cy="64" rx="76" ry="20" fill="#38bdf8" stroke="#0284c7" stroke-width="2"/>
        <text x="320" y="69" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="900">🌊 دریای خزر (شمال)</text>
        <!-- Stylized Iran Center -->
        <polygon points="248,92 392,92 426,144 380,178 266,174 226,132" fill="#86efac" stroke="#15803d" stroke-width="3"/>
        <text x="324" y="140" text-anchor="middle" fill="#14532d" font-size="18" font-weight="900">ایرانِ من 🇮🇷</text>
        <!-- Persian Gulf & Oman Sea (South) -->
        <path d="M236,196 Q320,218 424,196 Q370,232 236,196 Z" fill="#0ea5e9" stroke="#0369a1" stroke-width="2"/>
        <text x="328" y="218" text-anchor="middle" fill="#0c4a6e" font-size="12" font-weight="900">⚓ خلیج فارس و دریای عمان (جنوب)</text>
        <!-- West Neighbors -->
        <rect x="28" y="88" width="166" height="84" rx="14" fill="#ffffff" stroke="#c7d2fe" stroke-width="2"/>
        <text x="111" y="114" text-anchor="middle" fill="#3730a3" font-size="12" font-weight="800">⬅️ همسایگان غرب</text>
        <text x="111" y="138" text-anchor="middle" fill="#1e293b" font-size="12" font-weight="700">ترکیه • عراق</text>
        <text x="111" y="158" text-anchor="middle" fill="#64748b" font-size="11">شمال‌غرب: ارمنستان، آذربایجان</text>
        <!-- East Neighbors -->
        <rect x="448" y="88" width="166" height="84" rx="14" fill="#ffffff" stroke="#fde68a" stroke-width="2"/>
        <text x="531" y="114" text-anchor="middle" fill="#92400e" font-size="12" font-weight="800">همسایگان شرق ➡️</text>
        <text x="531" y="138" text-anchor="middle" fill="#1e293b" font-size="12" font-weight="700">افغانستان • پاکستان</text>
        <text x="531" y="158" text-anchor="middle" fill="#64748b" font-size="11">شمال‌شرق: ترکمنستان</text>
      `, '#e0f2fe', '#ecfdf5'),
    },

    'g6-soc-ch6': {
      theme: { bgA: '#fff1f2', bgB: '#ecfdf5', accent: '#be123c', badge: '🕊️ مطالعات ششم • تاریخ و آزادی خرمشهر' },
      title: 'خط زمان ایستادگی در برابر استعمار و آزادی خرمشهر',
      chips: ['🛡️ استعمار یعنی دخالت کشورهای زورگو برای غارت ثروت ملت‌ها', '📅 سوم خرداد ۱۳۶۱ سالروز آزادسازی خرمشهر (عملیات بیت‌المقدس)', '🤝 اتحاد و ایمان مردم رمز پیروزی در دفاع مقدس بود'],
      svg: () => svgWrap(`
        <text x="320" y="28" text-anchor="middle" fill="#881337" font-size="15" font-weight="800">خط زمان تاریخی: ایستادگی ملت ایران تا آزادی خرمشهر</text>
        <line x1="70" y1="126" x2="570" y2="126" stroke="#e11d48" stroke-width="5" stroke-linecap="round"/>

        <circle cx="538" cy="126" r="18" fill="#6366f1"/>
        <text x="538" y="92" text-anchor="middle" fill="#3730a3" font-size="13" font-weight="800">مبارزه با استعمار</text>
        <text x="538" y="168" text-anchor="middle" fill="#475569" font-size="11" font-weight="700">نهضت تنباکو و ملی شدن نفت</text>

        <circle cx="392" cy="126" r="18" fill="#0ea5e9"/>
        <text x="392" y="92" text-anchor="middle" fill="#0369a1" font-size="13" font-weight="800">۲۲ بهمن ۱۳۵۷</text>
        <text x="392" y="168" text-anchor="middle" fill="#475569" font-size="11" font-weight="700">پیروزی انقلاب اسلامی</text>

        <circle cx="246" cy="126" r="18" fill="#f59e0b"/>
        <text x="246" y="92" text-anchor="middle" fill="#b45309" font-size="13" font-weight="800">۳۱ شهریور ۱۳۵۹</text>
        <text x="246" y="168" text-anchor="middle" fill="#475569" font-size="11" font-weight="700">آغاز دفاع مقدس و مقاومت</text>

        <circle cx="100" cy="126" r="22" fill="#10b981" stroke="#047857" stroke-width="3"/>
        <text x="100" y="132" text-anchor="middle" fill="#fff" font-size="15" font-weight="900">✓</text>
        <text x="100" y="92" text-anchor="middle" fill="#047857" font-size="13" font-weight="900">۳ خرداد ۱۳۶۱</text>
        <text x="100" y="168" text-anchor="middle" fill="#065f46" font-size="11.5" font-weight="800">آزادی خرمشهر 🕊️</text>
        <text x="320" y="212" text-anchor="middle" fill="#0f172a" font-size="12" font-weight="800">🇮🇷 «خرمشهر را خدا آزاد کرد» — روز مقاومت، ایثار و پیروزی</text>
      `, '#fff1f2', '#ecfdf5'),
    },
  };

  function getFallbackVisual(chapter, lesson) {
    const title = (lesson && lesson.title) || (chapter && chapter.title) || 'درس پایه ششم';
    return {
      theme: { bgA: '#eef2ff', bgB: '#ecfdf5', accent: '#4f46e5', badge: '✨ نقشه تصویری پایه ششم' },
      title,
      chips: [
        '👁️ ابتدا تصویر و نکته طلایی را ببین',
        '🧪 در آزمایشگاه تعاملی با بازی تمرین کن',
        '⭐ بعد به سراغ آزمون کوتاه برو',
      ],
      svg: () => svgWrap(`
        <rect x="60" y="42" width="520" height="156" rx="18" fill="#ffffff" stroke="#c7d2fe" stroke-width="2.5"/>
        <text x="320" y="102" text-anchor="middle" fill="#1e1b4b" font-size="18" font-weight="900">🌟 ${esc(title)}</text>
        <text x="320" y="142" text-anchor="middle" fill="#475569" font-size="13" font-weight="700">نکات کلیدی این درس را با دقت مرور کن و در آزمایشگاه تمرین کن!</text>
      `, '#eef2ff', '#ecfdf5'),
    };
  }

  function renderLessonVisual(chapter, lesson) {
    const key = (chapter && (chapter.key || chapter.id)) || '';
    const isG6 = String(key).startsWith('g6-') || (chapter && Number(chapter.grade) === 6);
    if (!isG6) return '';

    const spec = VISUALS[key] || getFallbackVisual(chapter, lesson);
    const lessonHeading = lesson && lesson.title ? `${lesson.num ? lesson.num + ': ' : ''}${lesson.title}` : spec.title;
    const goldenRule = lesson && lesson.goldenRule ? String(lesson.goldenRule).trim() : '';

    const chipItems = spec.chips.slice(0, 3);
    return `
      <div class="g6-visual-card" dir="rtl" style="margin:0 0 16px; border-radius:18px; border:2px solid #e2e8f0; background:linear-gradient(135deg, ${spec.theme.bgA} 0%, #ffffff 55%, ${spec.theme.bgB} 100%); padding:14px 16px; box-shadow:0 8px 24px rgba(15,23,42,0.06); font-family:'Vazirmatn',system-ui,sans-serif;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; background:${spec.theme.accent}; color:#ffffff; font-size:0.78rem; font-weight:800;">${esc(spec.theme.badge)}</span>
            <strong style="color:#0f172a; font-size:0.98rem;">${esc(lessonHeading)}</strong>
          </div>
          <span style="font-size:0.76rem; font-weight:800; color:${spec.theme.accent}; background:rgba(255,255,255,0.85); padding:3px 10px; border-radius:999px; border:1px solid #cbd5e1;">🎨 نقشه تصویری درس</span>
        </div>
        <div style="background:#ffffff; border-radius:14px; padding:8px; border:1px solid #e2e8f0;">
          ${spec.svg()}
        </div>
        ${goldenRule ? `
          <div style="margin-top:10px; padding:9px 12px; border-radius:12px; background:#fffbeb; border:1px solid #fde68a; color:#78350f; font-size:0.86rem; font-weight:800; line-height:1.75;">
            ⭐ نکته طلایی این درس: ${esc(goldenRule)}
          </div>
        ` : ''}
        <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(175px,1fr)); gap:8px; margin-top:10px;">
          ${chipItems.map((c) => `
            <div style="background:rgba(255,255,255,0.92); border:1px solid #e2e8f0; border-right:4px solid ${spec.theme.accent}; border-radius:12px; padding:8px 10px; font-size:0.81rem; font-weight:700; color:#1e293b; line-height:1.65;">
              ${esc(c)}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  window.MadarG6Visuals = {
    renderLessonVisual,
  };
})();
