'use strict';

(function () {
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function gcd(a, b) {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }

  const TABS = [
    { id: 'elem', label: '🧸 ابتدایی' },
    { id: 'math', label: '🧮 ریاضی' },
    { id: 'geo', label: '📐 هندسه' },
    { id: 'class', label: '⏱️ کلاس‌داری' },
  ];

  const TOOL_CATALOG = [
    // Tab 1: Elementary & Visual Counting (11 tools)
    {
      type: 'clock',
      tab: 'elem',
      icon: '🕐',
      name: 'ساعت آموزشی',
      desc: 'ساعت عقربه‌ای و دیجیتال با تغییر زمان',
      rotatable: false,
      defaults: { w: 0.27, h: 0.40, rot: 0, data: { hour: 9, minute: 15, showDigital: true } },
    },
    {
      type: 'abacus',
      tab: 'elem',
      icon: '🧮',
      name: 'چرتکه آموزشی',
      desc: '۴ میله هزار، صد، ده و یک با مهره رنگی',
      rotatable: false,
      defaults: { w: 0.36, h: 0.36, rot: 0, data: { rods: [0, 2, 3, 5] } },
    },
    {
      type: 'place',
      tab: 'elem',
      icon: '🏛️',
      name: 'جدول ارزش مکانی',
      desc: 'یکان تا هزارگان + حالت اعشاری (دهم/صدم)',
      rotatable: false,
      defaults: { w: 0.42, h: 0.36, rot: 0, data: { mode: 'int', cols: [1, 2, 3, 4] } },
    },
    {
      type: 'tenframe',
      tab: 'elem',
      icon: '🔟',
      name: 'قاب ده‌تایی',
      desc: 'جمع و شمارش دو رنگ تا ۱۰ (اول تا سوم)',
      rotatable: false,
      defaults: { w: 0.34, h: 0.25, rot: 0, data: { cells: [1, 1, 1, 1, 1, 1, 2, 2, 0, 0] } },
    },
    {
      type: 'base10',
      tab: 'elem',
      icon: '🧊',
      name: 'مکعب‌های ده‌تایی',
      desc: 'صدتایی، ده‌تایی و یکی تعاملی تا ۹۹۹',
      rotatable: false,
      defaults: { w: 0.42, h: 0.34, rot: 0, data: { hundreds: 1, tens: 3, ones: 4 } },
    },
    {
      type: 'timeschart',
      tab: 'elem',
      icon: '✖️',
      name: 'جدول ضرب ۱۰×۱۰',
      desc: 'هایلایت سطر و ستون + حالت آزمون مخفی',
      rotatable: false,
      defaults: { w: 0.40, h: 0.48, rot: 0, data: { selR: 4, selC: 6, hideValues: false } },
    },
    {
      type: 'money',
      tab: 'elem',
      icon: '💵',
      name: 'پول آموزشی (تومان)',
      desc: 'اسکناس‌های ۱۰۰۰ تا ۱۰۰٬۰۰۰ تومانی',
      rotatable: false,
      defaults: { w: 0.42, h: 0.36, rot: 0, data: { counts: { '1000': 0, '2000': 0, '5000': 1, '10000': 1, '50000': 0, '100000': 0 } } },
    },
    {
      type: 'jug',
      tab: 'elem',
      icon: '🥛',
      name: 'پارچ مدرج حجم',
      desc: 'اندازه‌گیری میلی‌لیتر و لیتر (۰ تا ۱۰۰۰)',
      rotatable: false,
      defaults: { w: 0.24, h: 0.42, rot: 0, data: { ml: 400 } },
    },
    {
      type: 'pizza',
      tab: 'elem',
      icon: '🍕',
      name: 'پیتزای کسری',
      desc: 'تقسیم پیتزا و آموزش تصویری کسرها',
      rotatable: false,
      defaults: { w: 0.28, h: 0.37, rot: 0, data: { slices: 8, eaten: [0, 1, 2] } },
    },
    {
      type: 'chocolate',
      tab: 'elem',
      icon: '🍫',
      name: 'شکلات کسری / ضرب',
      desc: 'آرایه شکلات برای ضرب و کسر ابتدایی',
      rotatable: false,
      defaults: { w: 0.34, h: 0.30, rot: 0, data: { rows: 3, cols: 4, filled: [0, 1, 2, 3, 4] } },
    },
    {
      type: 'basket',
      tab: 'elem',
      icon: '🧺',
      name: 'سبد شمارش فانتزی',
      desc: 'شمارش با سیب، بیسکویت، ستاره و بادکنک',
      rotatable: false,
      defaults: { w: 0.34, h: 0.30, rot: 0, data: { item: 'apple', count: 6 } },
    },

    // Tab 2: Geometry & Measurement (7 tools)
    {
      type: 'ruler',
      tab: 'geo',
      icon: '📏',
      name: 'خط‌کش',
      desc: 'سانتی‌متر/میلی‌متر چرخشی و قفل‌پذیر',
      rotatable: true,
      defaults: { w: 0.44, h: 0.14, rot: 0, data: { lengthCm: 15 } },
    },
    {
      type: 'protractor',
      tab: 'geo',
      icon: '📐',
      name: 'نقاله',
      desc: 'اندازه‌گیری زاویه ۰ تا ۱۸۰ درجه',
      rotatable: true,
      defaults: { w: 0.34, h: 0.30, rot: 0, data: { angle: 45 } },
    },
    {
      type: 'compass',
      tab: 'geo',
      icon: '⭕',
      name: 'پرگار',
      desc: 'تنظیم شعاع و رسم دایره دقیق روی تخته',
      rotatable: false,
      defaults: { w: 0.28, h: 0.34, rot: 0, data: { r: 0.14 } },
    },
    {
      type: 'axis',
      tab: 'geo',
      icon: '↔️',
      name: 'محور اعداد',
      desc: 'اعداد صحیح و علامت‌گذاری نقاط',
      rotatable: true,
      defaults: { w: 0.56, h: 0.20, rot: 0, data: { min: -5, max: 5, step: 1, marks: [] } },
    },
    {
      type: 'angle',
      tab: 'geo',
      icon: '∠',
      name: 'بادبزن زاویه',
      desc: 'نمایش تند، راست، باز و نیم‌صفحه زنده',
      rotatable: false,
      defaults: { w: 0.30, h: 0.34, rot: 0, data: { deg: 60 } },
    },
    {
      type: 'geoboard',
      tab: 'geo',
      icon: '📌',
      name: 'تخته میخی ۵×۵',
      desc: 'ساخت چندضلعی و بررسی محیط و مساحت',
      rotatable: false,
      defaults: { w: 0.30, h: 0.38, rot: 0, data: { points: [6, 8, 18, 16] } },
    },
    {
      type: 'symmetry',
      tab: 'geo',
      icon: '🦋',
      name: 'آینه تقارن محوری',
      desc: 'قرینه‌سازی خودکار روی شبکه ۶×۶',
      rotatable: false,
      defaults: { w: 0.32, h: 0.38, rot: 0, data: { cells: [1, 4, 7, 10, 14], showMirror: true } },
    },

    // Tab 3: Math, Fractions & Stats (10 tools)
    {
      type: 'fraction_bar',
      tab: 'math',
      icon: '🧱',
      name: 'نوار کسر',
      desc: 'کسر تعاملی، ساده‌سازی و درصد',
      rotatable: false,
      defaults: { w: 0.38, h: 0.21, rot: 0, data: { parts: 4, filled: [0, 1] } },
    },
    {
      type: 'fraction_circle',
      tab: 'math',
      icon: '🥧',
      name: 'دایره کسر',
      desc: 'نمودار دایره‌ای کسرها و درصد',
      rotatable: false,
      defaults: { w: 0.26, h: 0.34, rot: 0, data: { parts: 4, filled: [0, 1] } },
    },
    {
      type: 'hundred_grid',
      tab: 'math',
      icon: '💯',
      name: 'شبکه صدتایی',
      desc: 'آموزش درصد و اعشار روی شبکه ۱۰×۱۰',
      rotatable: false,
      defaults: { w: 0.28, h: 0.42, rot: 0, data: { filled: [] } },
    },
    {
      type: 'balance',
      tab: 'math',
      icon: '⚖️',
      name: 'ترازو معادله',
      desc: 'مدل‌سازی معادله و نامعادله جبری',
      rotatable: false,
      defaults: { w: 0.40, h: 0.36, rot: 0, data: { leftX: 1, leftC: 2, rightX: 0, rightC: 5 } },
    },
    {
      type: 'thermo',
      tab: 'math',
      icon: '🌡️',
      name: 'دماسنج',
      desc: 'اعداد صحیح منفی و مثبت (−۲۰ تا +۵۰)',
      rotatable: false,
      defaults: { w: 0.20, h: 0.44, rot: 0, data: { value: 12 } },
    },
    {
      type: 'dice',
      tab: 'math',
      icon: '🎲',
      name: 'تاس احتمال',
      desc: 'پرتاب تصادفی ۱ تا ۶ با شمارنده',
      rotatable: false,
      defaults: { w: 0.19, h: 0.26, rot: 0, data: { value: 4, rolls: 1 } },
    },
    {
      type: 'coin',
      tab: 'math',
      icon: '🪙',
      name: 'سکه احتمال',
      desc: 'پرتاب شیر و خط با آمار زنده',
      rotatable: false,
      defaults: { w: 0.22, h: 0.27, rot: 0, data: { side: 'heads', heads: 1, tails: 0 } },
    },
    {
      type: 'fraction_grid',
      tab: 'math',
      icon: '▦',
      name: 'شبکه کسر m×n',
      desc: 'جدول کسری با سطر و ستون دلخواه',
      rotatable: false,
      defaults: { w: 0.32, h: 0.34, rot: 0, data: { rows: 3, cols: 4, filled: [0, 1, 2, 3, 4] } },
    },
    {
      type: 'number_line',
      tab: 'math',
      icon: '⌒',
      name: 'پرش روی محور',
      desc: 'جمع و تفریق با کمان پرش روی محور اعداد',
      rotatable: false,
      defaults: { w: 0.54, h: 0.28, rot: 0, data: { min: 0, max: 10, start: 2, jumps: [3, 2] } },
    },
    {
      type: 'bargraph',
      tab: 'math',
      icon: '📊',
      name: 'نمودار ستونی',
      desc: 'نمودار آماری ۴ ستونه قابل تنظیم',
      rotatable: false,
      defaults: { w: 0.36, h: 0.36, rot: 0, data: { bars: [4, 7, 5, 8], labels: ['الف', 'ب', 'پ', 'ت'] } },
    },

    // Tab 4: Classroom Management (5 tools)
    {
      type: 'sticky',
      tab: 'class',
      icon: '📝',
      name: 'یادداشت چسبان',
      desc: 'نکته کلاسی رنگی روی تخته',
      rotatable: false,
      defaults: { w: 0.26, h: 0.27, rot: 0, data: { text: '', theme: 'amber' } },
    },
    {
      type: 'timer',
      tab: 'class',
      icon: '⏱️',
      name: 'زمان‌سنج کلاس',
      desc: 'شمارش معکوس هماهنگ برای تمرین',
      rotatable: false,
      defaults: { w: 0.27, h: 0.25, rot: 0, data: { durationSec: 180, remainingSec: 180, running: false, startedAt: null } },
    },
    {
      type: 'cover',
      tab: 'class',
      icon: '🙈',
      name: 'پوشاننده پاسخ',
      desc: 'پرده مخفی‌سازی جواب و نمایش با ۱ کلیک',
      rotatable: false,
      defaults: { w: 0.34, h: 0.22, rot: 0, data: { revealed: false, label: 'پاسخ مخفی' } },
    },
    {
      type: 'table',
      tab: 'class',
      icon: '▤',
      name: 'جدول تناسب و داده',
      desc: 'جدول قابل ویرایش برای تناسب و دسته‌بندی',
      rotatable: false,
      defaults: { w: 0.38, h: 0.32, rot: 0, data: { rows: 3, cols: 3, cells: ['مورد', 'مقدار ۱', 'مقدار ۲', 'سیب', '۲', '۴', 'پرتقال', '۳', '۶'] } },
    },
    {
      type: 'spotlight',
      tab: 'class',
      icon: '🔦',
      name: 'نورافکن تمرکز',
      desc: 'متمرکز کردن نگاه دانش‌آموزان روی یک بخش',
      rotatable: false,
      defaults: { w: 0.28, h: 0.32, rot: 0, data: { shape: 'circle', dim: true } },
    },
  ];

  const TOOL_MAP = new Map(TOOL_CATALOG.map((t) => [t.type, t]));

  const state = {
    host: null,
    drawerOpen: false,
    activeTab: 'elem',
    searchQuery: '',
    timerInterval: null,
    activeInteraction: null, // { id, mode: 'drag'|'resize'|'rotate'|'protractor' }
    stickyTimers: new Map(),
    animatingIds: new Set(),
    initialized: false,
  };

  function fa(v) {
    if (state.host && typeof state.host.fa === 'function') return state.host.fa(v);
    const FA = '۰۱۲۳۴۵۶۷۸۹';
    return String(v).replace(/\d/g, (d) => FA[Number(d)]);
  }

  function isTeacher() {
    return Boolean(state.host && state.host.isTeacher && state.host.isTeacher());
  }

  function getObjects() {
    const page = state.host?.getPage?.();
    if (!page) return [];
    if (!Array.isArray(page.objects)) page.objects = [];
    return page.objects;
  }

  function getPageIndex() {
    return state.host?.getPageIndex ? state.host.getPageIndex() : 0;
  }

  function getStageRect() {
    const stage = $('wb-stage');
    return stage ? stage.getBoundingClientRect() : { left: 0, top: 0, width: 800, height: 450 };
  }

  function maxZ() {
    let m = 1;
    for (const o of getObjects()) {
      if ((o.z || 1) > m) m = o.z || 1;
    }
    return m;
  }

  function formatSignedFa(n) {
    if (n > 0) return `+${fa(n)}`;
    if (n < 0) return `−${fa(Math.abs(n))}`;
    return fa(0);
  }

  function computeTimerRemaining(data) {
    if (!data) return 0;
    const base = Math.max(0, Number(data.remainingSec ?? data.durationSec ?? 0));
    if (data.running && data.startedAt) {
      const elapsed = Math.floor((Date.now() - Number(data.startedAt)) / 1000);
      return Math.max(0, base - Math.max(0, elapsed));
    }
    return Math.round(base);
  }

  function formatMmSs(sec) {
    const s = Math.max(0, Math.round(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return fa(`${mm}:${ss}`);
  }

  // ==================== DRAWER UI ====================
  function updateCountBadge() {
    const badge = $('wb-tools-count-badge');
    if (!badge) return;
    const count = getObjects().length;
    badge.textContent = fa(count);
    badge.classList.toggle('hidden', count === 0);
  }

  function renderDrawer() {
    const drawer = $('wb-tools-drawer');
    if (!drawer) return;
    if (!state.drawerOpen || !isTeacher()) {
      drawer.classList.add('hidden');
      $('wb-tools-drawer-btn')?.setAttribute('aria-expanded', 'false');
      return;
    }
    drawer.classList.remove('hidden');
    $('wb-tools-drawer-btn')?.setAttribute('aria-expanded', 'true');

    const count = getObjects().length;
    const q = String(state.searchQuery || '').trim().toLowerCase();
    const tabsHtml = TABS.map(
      (t) =>
        `<button type="button" class="wb-drawer-tab${!q && state.activeTab === t.id ? ' active' : ''}" data-drawer-tab="${t.id}">${escapeHtml(t.label)}</button>`
    ).join('');

    const items = q
      ? TOOL_CATALOG.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.desc.toLowerCase().includes(q) ||
            t.type.toLowerCase().includes(q)
        )
      : TOOL_CATALOG.filter((t) => t.tab === state.activeTab);
    const gridHtml = items.length
      ? items
          .map(
            (t) => `
        <button type="button" class="wb-drawer-tile" data-spawn-tool="${t.type}">
          <span class="wb-drawer-tile-ico" aria-hidden="true">${t.icon}</span>
          <span class="wb-drawer-tile-text">
            <strong>${escapeHtml(t.name)}</strong>
            <small>${escapeHtml(t.desc)}</small>
          </span>
        </button>`
          )
          .join('')
      : `<div class="wb-drawer-empty">ابزاری با این عنوان پیدا نشد.</div>`;

    const footerHtml =
      count > 0
        ? `<div class="wb-drawer-footer">
             <span class="wb-drawer-count">${fa(count)} ابزار فعال در این صفحه</span>
             <button type="button" class="wb-btn wb-btn-danger wb-drawer-clear-btn" data-drawer-clear="1">🗑️ پاک کردن ابزارهای صفحه</button>
           </div>`
        : `<div class="wb-drawer-footer wb-drawer-footer-hint">${fa(TOOL_CATALOG.length)} ابزار آموزشی آماده • روی هر ابزار بزنید تا روی تخته قرار بگیرد</div>`;

    const hadSearchFocus = document.activeElement?.id === 'wb-drawer-search';
    const searchSel = hadSearchFocus && typeof document.activeElement.selectionStart === 'number' ? document.activeElement.selectionStart : null;

    drawer.innerHTML = `
      <div class="wb-drawer-head">
        <strong>🧰 جعبه ابزار آموزشی (${fa(TOOL_CATALOG.length)})</strong>
        <button type="button" class="wb-drawer-close" data-drawer-close="1" aria-label="بستن">✕</button>
      </div>
      <div class="wb-drawer-search-wrap">
        <input type="search" id="wb-drawer-search" class="wb-drawer-search" placeholder="جستجوی سریع ابزار (مثلاً ساعت، چرتکه، کسر، پیتزا...)" value="${escapeHtml(state.searchQuery || '')}" />
      </div>
      <div class="wb-drawer-tabs" role="tablist">${tabsHtml}</div>
      <div class="wb-drawer-grid">${gridHtml}</div>
      ${footerHtml}
    `;

    if (hadSearchFocus) {
      const inp = $('wb-drawer-search');
      if (inp) {
        inp.focus();
        if (searchSel !== null) inp.setSelectionRange(searchSel, searchSel);
      }
    }
  }

  function openDrawer() {
    if (!isTeacher()) return;
    state.drawerOpen = true;
    renderDrawer();
  }

  function closeDrawer() {
    if (!state.drawerOpen) return;
    state.drawerOpen = false;
    renderDrawer();
  }

  function toggleDrawer() {
    if (state.drawerOpen) closeDrawer();
    else openDrawer();
  }

  // ==================== OBJECT MUTATIONS & SYNC ====================
  function spawnTool(type) {
    if (!isTeacher()) return;
    const spec = TOOL_MAP.get(type);
    if (!spec) return;
    const objs = getObjects();
    const cascade = (objs.length % 5) * 0.025;
    const w = spec.defaults.w;
    const h = spec.defaults.h;
    const x = Number(Math.max(0.04, Math.min(0.96 - w, 0.5 - w / 2 + cascade - 0.05)).toFixed(4));
    const y = Number(Math.max(0.06, Math.min(0.94 - h, 0.5 - h / 2 + cascade - 0.05)).toFixed(4));

    const obj = {
      id: 'obj_' + (state.host?.uid ? state.host.uid() : Math.random().toString(36).slice(2, 10)),
      type,
      x,
      y,
      w,
      h,
      rot: spec.defaults.rot || 0,
      locked: false,
      z: maxZ() + 1,
      data: JSON.parse(JSON.stringify(spec.defaults.data || {})),
    };

    if (objs.length >= 30) objs.shift();
    objs.push(obj);
    closeDrawer();
    render();
    state.host.broadcastOp({ type: 'obj_add', pageIndex: getPageIndex(), obj }, { persist: true, reliable: true });
  }

  function updateObject(id, patch, { persist = true, reliable = true, rerender = true } = {}) {
    const objs = getObjects();
    const target = objs.find((o) => o.id === id);
    if (!target) return;
    if (typeof patch.x === 'number') target.x = Number(patch.x.toFixed(4));
    if (typeof patch.y === 'number') target.y = Number(patch.y.toFixed(4));
    if (typeof patch.w === 'number') target.w = Number(patch.w.toFixed(4));
    if (typeof patch.h === 'number') target.h = Number(patch.h.toFixed(4));
    if (typeof patch.rot === 'number') target.rot = Math.round(((patch.rot % 360) + 360) % 360);
    if (typeof patch.locked === 'boolean') target.locked = patch.locked;
    if (typeof patch.z === 'number') target.z = patch.z;
    if (patch.data && typeof patch.data === 'object') {
      target.data = { ...(target.data || {}), ...patch.data };
    }
    if (rerender) render();
    state.host.broadcastOp(
      { type: 'obj_update', pageIndex: getPageIndex(), id, patch },
      { persist, reliable }
    );
  }

  function removeObject(id) {
    if (!isTeacher()) return;
    const page = state.host?.getPage?.();
    if (!page || !Array.isArray(page.objects)) return;
    page.objects = page.objects.filter((o) => o.id !== id);
    render();
    state.host.broadcastOp({ type: 'obj_remove', pageIndex: getPageIndex(), id }, { persist: true, reliable: true });
  }

  function clearObjects() {
    if (!isTeacher()) return;
    const page = state.host?.getPage?.();
    if (!page) return;
    page.objects = [];
    closeDrawer();
    render();
    state.host.broadcastOp({ type: 'obj_clear', pageIndex: getPageIndex() }, { persist: true, reliable: true });
  }

  function bringToFront(obj) {
    if (!isTeacher() || !obj) return;
    const topZ = maxZ();
    if ((obj.z || 1) < topZ) {
      obj.z = topZ + 1;
      const el = document.querySelector(`.wb-obj[data-obj-id="${CSS.escape(obj.id)}"]`);
      if (el) el.style.zIndex = String(obj.z);
    }
  }

  // ==================== WIDGET BODY RENDERERS ====================
  function renderRulerBody(obj, teacher) {
    const cm = Math.max(5, Math.min(30, Number(obj.data?.lengthCm) || 15));
    const totalMm = cm * 10;
    const svgW = 600;
    const svgH = 92;
    const padX = 16;
    const usableW = svgW - padX * 2;
    let ticks = '';
    for (let i = 0; i <= totalMm; i++) {
      const x = padX + (i / totalMm) * usableW;
      const isCm = i % 10 === 0;
      const isHalf = !isCm && i % 5 === 0;
      const h = isCm ? 32 : isHalf ? 22 : 13;
      ticks += `<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="${h}" stroke="${isCm ? '#1e293b' : '#475569'}" stroke-width="${isCm ? 1.8 : 1}" />`;
      if (isCm) {
        const label = fa(i / 10);
        ticks += `<text x="${x.toFixed(1)}" y="50" text-anchor="middle" font-size="14" font-weight="700" fill="#1e293b" font-family="Vazirmatn, sans-serif">${label}</text>`;
      }
    }
    const ctrl = teacher && !obj.locked
      ? `<div class="wb-w-mini-bar">
           <button type="button" class="wb-w-chip" data-act="rot" data-val="0">۰°</button>
           <button type="button" class="wb-w-chip" data-act="rot" data-val="45">۴۵°</button>
           <button type="button" class="wb-w-chip" data-act="rot" data-val="90">۹۰°</button>
           <button type="button" class="wb-w-chip" data-act="ruler_cm" data-val="${cm === 15 ? 20 : 15}">${fa(cm === 15 ? 20 : 15)} cm</button>
         </div>`
      : '';
    return `
      <div class="wb-w-ruler">
        <svg viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none" class="wb-ruler-svg">
          <rect x="1" y="1" width="${svgW - 2}" height="${svgH - 2}" rx="8" fill="rgba(254, 243, 199, 0.78)" stroke="#d97706" stroke-width="2" />
          ${ticks}
          <text x="${svgW - 14}" y="${svgH - 10}" text-anchor="end" font-size="11" font-weight="700" fill="#92400e">cm</text>
        </svg>
        ${ctrl}
      </div>`;
  }

  function renderProtractorBody(obj, teacher) {
    const angle = Math.max(0, Math.min(180, Number(obj.data?.angle ?? 45)));
    const cx = 160;
    const cy = 152;
    const r = 134;
    const rad = (angle * Math.PI) / 180;
    const rayX = cx + Math.cos(rad) * r;
    const rayY = cy - Math.sin(rad) * r;

    let ticks = '';
    for (let deg = 0; deg <= 180; deg += 5) {
      const a = (deg * Math.PI) / 180;
      const isMajor = deg % 30 === 0;
      const isTen = deg % 10 === 0;
      const innerR = isMajor ? r - 18 : isTen ? r - 13 : r - 8;
      const x1 = cx + Math.cos(a) * r;
      const y1 = cy - Math.sin(a) * r;
      const x2 = cx + Math.cos(a) * innerR;
      const y2 = cy - Math.sin(a) * innerR;
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${isMajor ? '#1e293b' : '#64748b'}" stroke-width="${isMajor ? 1.8 : 1}" />`;
      if (isMajor) {
        const tx = cx + Math.cos(a) * (r - 30);
        const ty = cy - Math.sin(a) * (r - 30) + 4;
        ticks += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b" font-family="Vazirmatn, sans-serif">${fa(deg)}°</text>`;
      }
    }

    // Wedge arc from 0° (right) to angle
    const startX = cx + r * 0.62;
    const startY = cy;
    const arcX = cx + Math.cos(rad) * (r * 0.62);
    const arcY = cy - Math.sin(rad) * (r * 0.62);
    const wedgePath = angle > 0
      ? `<path d="M ${cx} ${cy} L ${startX} ${startY} A ${r * 0.62} ${r * 0.62} 0 0 0 ${arcX.toFixed(1)} ${arcY.toFixed(1)} Z" fill="rgba(79, 70, 229, 0.2)" />`
      : '';

    const ctrl = teacher && !obj.locked
      ? `<div class="wb-w-mini-bar">
           <button type="button" class="wb-w-chip" data-act="pro_delta" data-val="-5">−۵°</button>
           <input type="range" class="wb-w-slider" min="0" max="180" step="1" value="${angle}" data-act="pro_set" />
           <button type="button" class="wb-w-chip" data-act="pro_delta" data-val="5">+۵°</button>
         </div>`
      : '';

    return `
      <div class="wb-w-protractor">
        <svg viewBox="0 0 320 172" class="wb-protractor-svg" data-protractor-svg="1">
          <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z" fill="rgba(224, 231, 255, 0.72)" stroke="#4f46e5" stroke-width="2" />
          <path d="M ${cx - 46} ${cy} A 46 46 0 0 1 ${cx + 46} ${cy}" fill="none" stroke="rgba(79,70,229,0.28)" stroke-width="1.2" />
          ${wedgePath}
          ${ticks}
          <line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#334155" stroke-width="1.8" />
          <line x1="${cx}" y1="${cy}" x2="${rayX.toFixed(1)}" y2="${rayY.toFixed(1)}" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round" />
          <circle cx="${cx}" cy="${cy}" r="4.5" fill="#4f46e5" />
          <circle cx="${rayX.toFixed(1)}" cy="${rayY.toFixed(1)}" r="7" fill="#dc2626" stroke="#ffffff" stroke-width="2" class="wb-pro-knob" data-pro-drag="1" />
          <rect x="${cx - 28}" y="${cy - 34}" width="56" height="22" rx="8" fill="#4f46e5" />
          <text x="${cx}" y="${cy - 19}" text-anchor="middle" font-size="13" font-weight="800" fill="#ffffff" font-family="Vazirmatn, sans-serif">${fa(angle)}°</text>
        </svg>
        ${ctrl}
      </div>`;
  }

  function renderCompassBody(obj, teacher) {
    const r = Math.max(0.04, Math.min(0.45, Number(obj.data?.r ?? 0.14)));
    const pct = Math.round(r * 100);
    const ctrl = teacher && !obj.locked
      ? `<div class="wb-w-mini-bar">
           <button type="button" class="wb-w-chip" data-act="compass_r" data-val="-0.02">− شعاع</button>
           <span class="wb-w-pill">r = ${fa(pct)}</span>
           <button type="button" class="wb-w-chip" data-act="compass_r" data-val="0.02">+ شعاع</button>
           <button type="button" class="wb-w-chip wb-w-chip-primary" data-act="compass_draw">⭕ رسم دایره</button>
         </div>`
      : `<div class="wb-w-mini-bar"><span class="wb-w-pill">شعاع: ${fa(pct)}</span></div>`;

    return `
      <div class="wb-w-compass">
        <svg viewBox="0 0 200 200" class="wb-compass-svg">
          <circle cx="100" cy="100" r="82" fill="rgba(79, 70, 229, 0.06)" stroke="#4f46e5" stroke-width="2.2" stroke-dasharray="6 4" />
          <line x1="100" y1="100" x2="182" y2="100" stroke="#dc2626" stroke-width="2.2" />
          <line x1="92" y1="100" x2="108" y2="100" stroke="#0f172a" stroke-width="2" />
          <line x1="100" y1="92" x2="100" y2="108" stroke="#0f172a" stroke-width="2" />
          <circle cx="100" cy="100" r="4" fill="#4f46e5" />
          <circle cx="182" cy="100" r="4.5" fill="#dc2626" />
          <text x="142" y="92" text-anchor="middle" font-size="13" font-weight="800" fill="#dc2626" font-family="Vazirmatn, sans-serif">r</text>
        </svg>
        ${ctrl}
      </div>`;
  }

  function renderAxisBody(obj, teacher) {
    const min = Number(obj.data?.min ?? -5);
    const max = Number(obj.data?.max ?? 5);
    const step = Math.max(0.5, Number(obj.data?.step ?? 1));
    const marks = Array.isArray(obj.data?.marks) ? obj.data.marks : [];
    const span = Math.max(1, max - min);
    const svgW = 560;
    const svgH = 88;
    const padX = 32;
    const usableW = svgW - padX * 2;
    const yLine = 44;

    let ticksHtml = '';
    const count = Math.min(40, Math.floor(span / step));
    for (let i = 0; i <= count; i++) {
      const val = Number((min + i * step).toFixed(2));
      const x = padX + ((val - min) / span) * usableW;
      const isZero = Math.abs(val) < 0.001;
      const marked = marks.some((m) => Math.abs(m - val) < 0.001);
      ticksHtml += `
        <g class="wb-axis-tick${marked ? ' is-marked' : ''}" data-act="axis_mark" data-val="${val}">
          <rect x="${(x - 10).toFixed(1)}" y="14" width="20" height="62" fill="transparent" />
          <line x1="${x.toFixed(1)}" y1="${yLine - (isZero ? 11 : 7)}" x2="${x.toFixed(1)}" y2="${yLine + (isZero ? 11 : 7)}" stroke="${isZero ? '#4f46e5' : '#334155'}" stroke-width="${isZero ? 2.6 : 1.6}" />
          ${marked ? `<circle cx="${x.toFixed(1)}" cy="${yLine}" r="6.5" fill="#059669" stroke="#ffffff" stroke-width="2" />` : ''}
          <text x="${x.toFixed(1)}" y="${yLine + 27}" text-anchor="middle" font-size="${isZero ? 13 : 11.5}" font-weight="${isZero || marked ? 800 : 600}" fill="${marked ? '#059669' : isZero ? '#4f46e5' : '#334155'}" font-family="Vazirmatn, sans-serif">${formatSignedFa(val)}</text>
        </g>`;
    }

    const ctrl = teacher && !obj.locked
      ? `<div class="wb-w-mini-bar">
           <button type="button" class="wb-w-chip" data-act="axis_range" data-val="-5,5">−۵ تا +۵</button>
           <button type="button" class="wb-w-chip" data-act="axis_range" data-val="-10,10">−۱۰ تا +۱۰</button>
           <button type="button" class="wb-w-chip" data-act="axis_range" data-val="0,10">۰ تا ۱۰</button>
           ${marks.length ? `<button type="button" class="wb-w-chip" data-act="axis_clear">پاک نقاط</button>` : ''}
         </div>`
      : '';

    return `
      <div class="wb-w-axis">
        <svg viewBox="0 0 ${svgW} ${svgH}" class="wb-axis-svg">
          <line x1="12" y1="${yLine}" x2="${svgW - 12}" y2="${yLine}" stroke="#1e293b" stroke-width="2.4" />
          <polyline points="22,${yLine - 6} 10,${yLine} 22,${yLine + 6}" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          <polyline points="${svgW - 22},${yLine - 6} ${svgW - 10},${yLine} ${svgW - 22},${yLine + 6}" fill="none" stroke="#1e293b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          ${ticksHtml}
        </svg>
        ${ctrl}
      </div>`;
  }

  function formatFractionLabel(num, den) {
    const pct = Math.round((num / den) * 100);
    const g = gcd(num, den);
    let label = `${fa(num)}/${fa(den)}`;
    if (g > 1 && num > 0 && num < den) {
      label += ` = ${fa(num / g)}/${fa(den / g)}`;
    }
    return `${label} (${fa(pct)}٪)`;
  }

  function renderFractionBarBody(obj, teacher) {
    const parts = Math.max(2, Math.min(12, Number(obj.data?.parts) || 4));
    const filledSet = new Set(Array.isArray(obj.data?.filled) ? obj.data.filled : []);
    const num = Array.from(filledSet).filter((i) => i >= 0 && i < parts).length;
    let segs = '';
    for (let i = 0; i < parts; i++) {
      const on = filledSet.has(i);
      segs += `<button type="button" class="wb-fbar-seg${on ? ' is-on' : ''}" data-act="frac_toggle" data-val="${i}">${fa(i + 1)}</button>`;
    }
    const ctrl = teacher && !obj.locked
      ? `<div class="wb-w-mini-bar">
           <button type="button" class="wb-w-chip" data-act="frac_parts" data-val="-1">− بخش</button>
           <span class="wb-w-pill wb-w-pill-indigo">${formatFractionLabel(num, parts)}</span>
           <button type="button" class="wb-w-chip" data-act="frac_parts" data-val="1">+ بخش</button>
         </div>`
      : `<div class="wb-w-mini-bar"><span class="wb-w-pill wb-w-pill-indigo">${formatFractionLabel(num, parts)}</span></div>`;

    return `
      <div class="wb-w-fbar">
        <div class="wb-fbar-track">${segs}</div>
        ${ctrl}
      </div>`;
  }

  function renderFractionCircleBody(obj, teacher) {
    const parts = Math.max(2, Math.min(12, Number(obj.data?.parts) || 4));
    const filledSet = new Set(Array.isArray(obj.data?.filled) ? obj.data.filled : []);
    const num = Array.from(filledSet).filter((i) => i >= 0 && i < parts).length;
    const cx = 90;
    const cy = 90;
    const r = 78;
    let slices = '';
    for (let i = 0; i < parts; i++) {
      const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / parts;
      const a1 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / parts;
      const x0 = cx + r * Math.cos(a0);
      const y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1);
      const y1 = cy + r * Math.sin(a1);
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const on = filledSet.has(i);
      slices += `<path d="M ${cx} ${cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z"
        fill="${on ? '#4f46e5' : '#f1f5f9'}" stroke="#ffffff" stroke-width="2.2" class="wb-fpie-slice" data-act="frac_toggle" data-val="${i}" />`;
    }
    const ctrl = teacher && !obj.locked
      ? `<div class="wb-w-mini-bar">
           <button type="button" class="wb-w-chip" data-act="frac_parts" data-val="-1">−</button>
           <span class="wb-w-pill wb-w-pill-indigo">${formatFractionLabel(num, parts)}</span>
           <button type="button" class="wb-w-chip" data-act="frac_parts" data-val="1">+</button>
         </div>`
      : `<div class="wb-w-mini-bar"><span class="wb-w-pill wb-w-pill-indigo">${formatFractionLabel(num, parts)}</span></div>`;

    return `
      <div class="wb-w-fcircle">
        <svg viewBox="0 0 180 180" class="wb-fcircle-svg">
          <circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="none" stroke="#cbd5e1" stroke-width="1.5" />
          ${slices}
        </svg>
        ${ctrl}
      </div>`;
  }

  function renderHundredGridBody(obj, teacher) {
    const filledSet = new Set(Array.isArray(obj.data?.filled) ? obj.data.filled : []);
    const count = filledSet.size;
    const dec = count === 100 ? '۱٫۰۰' : fa(`0.${String(count).padStart(2, '0')}`).replace('.', '٫');
    let cells = '';
    for (let i = 0; i < 100; i++) {
      cells += `<button type="button" class="wb-hgrid-cell${filledSet.has(i) ? ' is-on' : ''}" data-act="hgrid_toggle" data-val="${i}" aria-label="${i + 1}"></button>`;
    }
    const ctrl = teacher && !obj.locked
      ? `<div class="wb-w-mini-bar">
           <span class="wb-w-pill wb-w-pill-indigo">${fa(count)}٪ = ${dec}</span>
           <button type="button" class="wb-w-chip" data-act="hgrid_clear">پاک</button>
         </div>`
      : `<div class="wb-w-mini-bar"><span class="wb-w-pill wb-w-pill-indigo">${fa(count)}٪ = ${dec}</span></div>`;

    return `
      <div class="wb-w-hgrid">
        <div class="wb-hgrid-cells">${cells}</div>
        ${ctrl}
      </div>`;
  }

  function formatSideExpr(xCount, cCount) {
    const parts = [];
    if (xCount > 0) parts.push(xCount === 1 ? 'x' : `${fa(xCount)}x`);
    if (cCount > 0) parts.push(fa(cCount));
    return parts.length ? parts.join(' + ') : fa(0);
  }

  function renderBalanceBody(obj, teacher) {
    const lx = Number(obj.data?.leftX ?? 1);
    const lc = Number(obj.data?.leftC ?? 2);
    const rx = Number(obj.data?.rightX ?? 0);
    const rc = Number(obj.data?.rightC ?? 5);
    // Visual balance uses x = 3 so 1x + 2 == 5 is balanced by default
    const lw = lx * 3 + lc;
    const rw = rx * 3 + rc;
    const diff = rw - lw;
    const tiltDeg = Math.max(-13, Math.min(13, diff * 3.5));
    const rel = lw === rw ? '=' : lw > rw ? '>' : '<';

    const makeBlocks = (xN, cN) => {
      let html = '';
      for (let i = 0; i < Math.min(xN, 6); i++) html += '<span class="wb-bal-blk wb-bal-x">x</span>';
      if (xN > 6) html += `<span class="wb-bal-blk wb-bal-x">+${fa(xN - 6)}</span>`;
      for (let i = 0; i < Math.min(cN, 8); i++) html += '<span class="wb-bal-blk wb-bal-1">۱</span>';
      if (cN > 8) html += `<span class="wb-bal-blk wb-bal-1">+${fa(cN - 8)}</span>`;
      return html || '<span class="wb-bal-empty">خالی</span>';
    };

    const ctrl = teacher && !obj.locked
      ? `<div class="wb-bal-ctrls" dir="ltr">
           <div class="wb-bal-side-ctrl">
             <button type="button" class="wb-w-chip" data-act="bal" data-val="leftX,1">+x</button>
             <button type="button" class="wb-w-chip" data-act="bal" data-val="leftX,-1">−x</button>
             <button type="button" class="wb-w-chip" data-act="bal" data-val="leftC,1">+۱</button>
             <button type="button" class="wb-w-chip" data-act="bal" data-val="leftC,-1">−۱</button>
           </div>
           <div class="wb-bal-side-ctrl">
             <button type="button" class="wb-w-chip" data-act="bal" data-val="rightX,1">+x</button>
             <button type="button" class="wb-w-chip" data-act="bal" data-val="rightX,-1">−x</button>
             <button type="button" class="wb-w-chip" data-act="bal" data-val="rightC,1">+۱</button>
             <button type="button" class="wb-w-chip" data-act="bal" data-val="rightC,-1">−۱</button>
           </div>
         </div>`
      : '';

    return `
      <div class="wb-w-balance">
        <div class="wb-bal-eq" dir="ltr">
          <span>${formatSideExpr(lx, lc)}</span>
          <span class="wb-bal-rel${rel === '=' ? ' is-eq' : ''}">${rel}</span>
          <span>${formatSideExpr(rx, rc)}</span>
        </div>
        <div class="wb-bal-stage" dir="ltr">
          <div class="wb-bal-beam" style="transform: rotate(${tiltDeg}deg);">
            <div class="wb-bal-pan wb-bal-pan-l">${makeBlocks(lx, lc)}</div>
            <div class="wb-bal-bar"></div>
            <div class="wb-bal-pan wb-bal-pan-r">${makeBlocks(rx, rc)}</div>
          </div>
          <div class="wb-bal-fulcrum"></div>
        </div>
        ${ctrl}
      </div>`;
  }

  function renderThermoBody(obj, teacher) {
    const val = Math.max(-20, Math.min(50, Number(obj.data?.value ?? 12)));
    const ratio = (val + 20) / 70; // 0..1
    const colTop = 24;
    const colBot = 166;
    const colH = colBot - colTop;
    const fillY = colBot - ratio * colH;
    const color = val <= 0 ? '#2563eb' : '#e11d48';

    let ticks = '';
    for (let t = -20; t <= 50; t += 10) {
      const y = colBot - ((t + 20) / 70) * colH;
      ticks += `<line x1="56" y1="${y.toFixed(1)}" x2="66" y2="${y.toFixed(1)}" stroke="${t === 0 ? '#4f46e5' : '#64748b'}" stroke-width="${t === 0 ? 2 : 1.2}" />`;
      ticks += `<text x="70" y="${(y + 4).toFixed(1)}" font-size="11" font-weight="${t === 0 ? 800 : 600}" fill="${t === 0 ? '#4f46e5' : '#334155'}" font-family="Vazirmatn, sans-serif">${formatSignedFa(t)}°</text>`;
    }

    const ctrl = teacher && !obj.locked
      ? `<div class="wb-w-mini-bar wb-thermo-ctrls">
           <button type="button" class="wb-w-chip" data-act="thermo_d" data-val="-5">−۵</button>
           <button type="button" class="wb-w-chip" data-act="thermo_d" data-val="-1">−۱</button>
           <button type="button" class="wb-w-chip" data-act="thermo_d" data-val="1">+۱</button>
           <button type="button" class="wb-w-chip" data-act="thermo_d" data-val="5">+۵</button>
         </div>`
      : '';

    return `
      <div class="wb-w-thermo">
        <span class="wb-thermo-readout" style="color:${color};" dir="ltr">${formatSignedFa(val)}°C</span>
        <svg viewBox="0 0 110 212" class="wb-thermo-svg">
          <rect x="34" y="14" width="20" height="162" rx="10" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2" />
          <rect x="38" y="${fillY.toFixed(1)}" width="12" height="${(colBot - fillY + 12).toFixed(1)}" rx="6" fill="${color}" />
          <circle cx="44" cy="184" r="18" fill="${color}" stroke="#94a3b8" stroke-width="2" />
          <circle cx="39" cy="179" r="5" fill="rgba(255,255,255,0.35)" />
          ${ticks}
        </svg>
        ${ctrl}
      </div>`;
  }

  function renderDiceBody(obj, teacher) {
    const val = Math.max(1, Math.min(6, Number(obj.data?.value ?? 4)));
    const rolls = Math.max(0, Number(obj.data?.rolls ?? 1));
    const pipsMap = {
      1: [[50, 50]],
      2: [[28, 28], [72, 72]],
      3: [[28, 28], [50, 50], [72, 72]],
      4: [[28, 28], [72, 28], [28, 72], [72, 72]],
      5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
      6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
    };
    const pips = (pipsMap[val] || pipsMap[1])
      .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="8.5" fill="#1e293b" />`)
      .join('');
    const anim = state.animatingIds.has(obj.id) ? ' is-anim' : '';
    return `
      <div class="wb-w-dice">
        <button type="button" class="wb-dice-face${anim}" data-act="dice_roll" ${teacher && !obj.locked ? '' : 'disabled'} title="پرتاب تاس">
          <svg viewBox="0 0 100 100" class="wb-dice-svg">
            <rect x="6" y="6" width="88" height="88" rx="18" fill="#ffffff" stroke="#4f46e5" stroke-width="4" />
            ${pips}
          </svg>
        </button>
        <div class="wb-w-mini-bar">
          <span class="wb-w-pill">عدد: ${fa(val)} • پرتاب: ${fa(rolls)}</span>
          ${teacher && !obj.locked ? `<button type="button" class="wb-w-chip" data-act="dice_roll">🎲 پرتاب</button>` : ''}
        </div>
      </div>`;
  }

  function renderCoinBody(obj, teacher) {
    const side = obj.data?.side === 'tails' ? 'tails' : 'heads';
    const heads = Math.max(0, Number(obj.data?.heads ?? 0));
    const tails = Math.max(0, Number(obj.data?.tails ?? 0));
    const anim = state.animatingIds.has(obj.id) ? ' is-anim' : '';
    return `
      <div class="wb-w-coin">
        <button type="button" class="wb-coin-disc wb-coin-${side}${anim}" data-act="coin_flip" ${teacher && !obj.locked ? '' : 'disabled'} title="پرتاب سکه">
          <span>${side === 'heads' ? '🦁 شیر' : '✏️ خط'}</span>
        </button>
        <div class="wb-w-mini-bar">
          <span class="wb-w-pill">شیر: ${fa(heads)} | خط: ${fa(tails)}</span>
          ${teacher && !obj.locked ? `<button type="button" class="wb-w-chip" data-act="coin_reset">↺</button>` : ''}
        </div>
      </div>`;
  }

  function renderStickyBody(obj, teacher) {
    const theme = ['amber', 'indigo', 'emerald', 'rose'].includes(obj.data?.theme) ? obj.data.theme : 'amber';
    const text = String(obj.data?.text ?? '');
    const themesBar = teacher && !obj.locked
      ? `<div class="wb-sticky-themes">
           ${['amber', 'indigo', 'emerald', 'rose']
             .map(
               (th) =>
                 `<button type="button" class="wb-sticky-dot wb-sd-${th}${th === theme ? ' active' : ''}" data-act="sticky_theme" data-val="${th}" aria-label="${th}"></button>`
             )
             .join('')}
         </div>`
      : '';
    const contentHtml = teacher && !obj.locked
      ? `<textarea class="wb-sticky-input" maxlength="280" dir="rtl" placeholder="نکته یا یادداشت کلاسی بنویسید..." data-sticky-id="${escapeHtml(obj.id)}">${escapeHtml(text)}</textarea>`
      : `<div class="wb-sticky-readonly" dir="rtl">${escapeHtml(text || 'یادداشت کلاسی')}</div>`;
    return `
      <div class="wb-w-sticky wb-sticky-${theme}">
        ${themesBar}
        ${contentHtml}
      </div>`;
  }

  function renderTimerBody(obj, teacher) {
    const data = obj.data || {};
    const rem = computeTimerRemaining(data);
    const dur = Math.max(1, Number(data.durationSec || 180));
    const pct = Math.max(0, Math.min(100, (rem / dur) * 100));
    const done = rem === 0;
    const ctrl = teacher && !obj.locked
      ? `<div class="wb-timer-presets">
           <button type="button" class="wb-w-chip" data-act="timer_preset" data-val="60">۱د</button>
           <button type="button" class="wb-w-chip" data-act="timer_preset" data-val="180">۳د</button>
           <button type="button" class="wb-w-chip" data-act="timer_preset" data-val="300">۵د</button>
           <button type="button" class="wb-w-chip" data-act="timer_preset" data-val="600">۱۰د</button>
         </div>
         <div class="wb-w-mini-bar">
           <button type="button" class="wb-w-chip wb-w-chip-primary" data-act="timer_toggle">${data.running ? '⏸ توقف' : '▶ شروع'}</button>
           <button type="button" class="wb-w-chip" data-act="timer_reset">↺ شروع مجدد</button>
         </div>`
      : '';
    return `
      <div class="wb-w-timer${done ? ' is-done' : ''}">
        <div class="wb-timer-digits" data-timer-digits="${escapeHtml(obj.id)}" dir="ltr">${formatMmSs(rem)}</div>
        <div class="wb-timer-bar"><div class="wb-timer-bar-fill" data-timer-fill="${escapeHtml(obj.id)}" style="width:${pct.toFixed(1)}%;"></div></div>
        ${ctrl}
      </div>`;
  }

  function renderCoverBody(obj, teacher) {
    const revealed = Boolean(obj.data?.revealed);
    const label = String(obj.data?.label ?? 'پاسخ مخفی');
    if (revealed && !teacher) {
      return `<div class="wb-w-cover wb-cover-student-revealed"></div>`;
    }
    return `
      <div class="wb-w-cover${revealed ? ' is-revealed' : ''}">
        <div class="wb-cover-inner">
          <span class="wb-cover-icon">${revealed ? '👁️' : '🙈'}</span>
          ${
            teacher && !obj.locked
              ? `<input type="text" class="wb-cover-label-input" maxlength="80" dir="rtl" value="${escapeHtml(label)}" data-cover-label-id="${escapeHtml(obj.id)}" />`
              : `<strong class="wb-cover-label">${escapeHtml(label)}</strong>`
          }
          ${
            teacher && !obj.locked
              ? `<button type="button" class="wb-w-chip wb-w-chip-primary" data-act="cover_toggle">${revealed ? '🙈 پوشاندن دوباره' : '👁️ نمایش پاسخ'}</button>`
              : ''
          }
        </div>
      </div>`;
  }

  // ==================== 19 NEW ELEMENTARY, MATH, GEO & CLASSROOM WIDGETS ====================
  function renderClockBody(obj, teacher) {
    const h = Math.max(0, Math.min(23, Math.trunc(Number(obj.data?.hour ?? 9))));
    const m = Math.max(0, Math.min(59, Math.trunc(Number(obj.data?.minute ?? 15))));
    const showDigital = obj.data?.showDigital !== false;
    const minAng = m * 6 - 90;
    const hrAng = ((h % 12) + m / 60) * 30 - 90;
    const hrX = 60 + Math.cos((hrAng * Math.PI) / 180) * 28;
    const hrY = 60 + Math.sin((hrAng * Math.PI) / 180) * 28;
    const mnX = 60 + Math.cos((minAng * Math.PI) / 180) * 41;
    const mnY = 60 + Math.sin((minAng * Math.PI) / 180) * 41;

    let nums = '';
    for (let i = 1; i <= 12; i++) {
      const a = ((i * 30 - 90) * Math.PI) / 180;
      const nx = 60 + Math.cos(a) * 44;
      const ny = 60 + Math.sin(a) * 44 + 3.5;
      nums += `<text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#1e293b">${fa(i)}</text>`;
    }
    let ticks = '';
    for (let i = 0; i < 60; i += 5) {
      const a = ((i * 6 - 90) * Math.PI) / 180;
      const r1 = i % 15 === 0 ? 50 : 52;
      ticks += `<line x1="${(60 + Math.cos(a) * r1).toFixed(1)}" y1="${(60 + Math.sin(a) * r1).toFixed(1)}" x2="${(60 + Math.cos(a) * 55).toFixed(1)}" y2="${(60 + Math.sin(a) * 55).toFixed(1)}" stroke="${i % 15 === 0 ? '#4f46e5' : '#94a3b8'}" stroke-width="${i % 15 === 0 ? '2' : '1.2'}"/>`;
    }
    const hh = String(h).padStart(2, '0');
    const mm = String(m).padStart(2, '0');

    return `
      <div class="wb-w-card wb-w-clock">
        <svg viewBox="0 0 120 120" class="wb-clock-svg">
          <circle cx="60" cy="60" r="56" fill="#ffffff" stroke="#4f46e5" stroke-width="3.2"/>
          ${ticks}${nums}
          <line x1="60" y1="60" x2="${hrX.toFixed(1)}" y2="${hrY.toFixed(1)}" stroke="#0f172a" stroke-width="4.2" stroke-linecap="round"/>
          <line x1="60" y1="60" x2="${mnX.toFixed(1)}" y2="${mnY.toFixed(1)}" stroke="#4f46e5" stroke-width="2.8" stroke-linecap="round"/>
          <circle cx="60" cy="60" r="4" fill="#ef4444"/>
        </svg>
        <div class="wb-clock-digital" dir="ltr">${showDigital ? `${fa(hh)}:${fa(mm)}` : '؟؟:؟؟'}</div>
        ${teacher && !obj.locked ? `
          <div class="wb-w-controls wb-w-controls-wrap">
            <button type="button" class="wb-w-mini-btn" data-act="clock_add" data-val="60">+۱ ساعت</button>
            <button type="button" class="wb-w-mini-btn" data-act="clock_add" data-val="15">+۱۵ د</button>
            <button type="button" class="wb-w-mini-btn" data-act="clock_add" data-val="5">+۵ د</button>
            <button type="button" class="wb-w-mini-btn" data-act="clock_add" data-val="-5">−۵ د</button>
            <button type="button" class="wb-w-mini-btn" data-act="clock_toggle_dig">${showDigital ? '🙈 مخفی' : '👁️ نمایش'}</button>
          </div>` : ''}
      </div>
    `;
  }

  function renderAbacusBody(obj, teacher) {
    const rods = Array.isArray(obj.data?.rods) ? obj.data.rods : [0, 2, 3, 5];
    const labels = ['هزار', 'صد', 'ده', 'یک'];
    const colors = ['#7c3aed', '#2563eb', '#059669', '#d97706'];
    const total = rods[0] * 1000 + rods[1] * 100 + rods[2] * 10 + rods[3];
    const rodsHtml = rods
      .map((val, idx) => {
        const beads = Array.from({ length: 9 }, (_, b) => {
          const active = b < val;
          return `<span class="wb-abacus-bead${active ? ' is-on' : ''}" style="${active ? `background:${colors[idx]};border-color:${colors[idx]};` : ''}" ${teacher && !obj.locked ? `data-act="abacus_set" data-val="${idx}:${active && b === val - 1 ? b : b + 1}"` : ''}></span>`;
        }).join('');
        return `
          <div class="wb-abacus-col">
            <div class="wb-abacus-rod">${beads}</div>
            <div class="wb-abacus-val" style="color:${colors[idx]}">${fa(val)}</div>
            <div class="wb-abacus-lbl">${labels[idx]}</div>
            ${teacher && !obj.locked ? `
              <div class="wb-abacus-btns">
                <button type="button" class="wb-w-mini-btn" data-act="abacus_step" data-val="${idx}:1">+</button>
                <button type="button" class="wb-w-mini-btn" data-act="abacus_step" data-val="${idx}:-1">−</button>
              </div>` : ''}
          </div>`;
      })
      .join('');

    return `
      <div class="wb-w-card wb-w-abacus">
        <div class="wb-w-readout" dir="ltr"><strong>${fa(total.toLocaleString('en-US'))}</strong></div>
        <div class="wb-abacus-frame" dir="ltr">${rodsHtml}</div>
      </div>
    `;
  }

  function renderPlaceBody(obj, teacher) {
    const mode = obj.data?.mode === 'dec' ? 'dec' : 'int';
    const cols = Array.isArray(obj.data?.cols) ? obj.data.cols : [1, 2, 3, 4];
    const headers = mode === 'dec' ? ['دهگان', 'یکان', 'دهم', 'صدم'] : ['هزارگان', 'صدگان', 'دهگان', 'یکان'];
    const colors = ['#7c3aed', '#2563eb', '#059669', '#ea580c'];
    const formatted =
      mode === 'dec'
        ? `${fa(cols[0] * 10 + cols[1])}/${fa(cols[2])}${fa(cols[3])}`
        : fa((cols[0] * 1000 + cols[1] * 100 + cols[2] * 10 + cols[3]).toLocaleString('en-US'));

    const colsHtml = cols
      .map((val, i) => {
        const dots = Array.from({ length: val }, () => `<span class="wb-place-dot" style="background:${colors[i]}"></span>`).join('');
        const sep = mode === 'dec' && i === 1 ? '<span class="wb-place-comma">/</span>' : '';
        return `
          <div class="wb-place-col${mode === 'dec' && i >= 2 ? ' is-dec' : ''}">
            <div class="wb-place-hdr" style="color:${colors[i]}">${headers[i]}</div>
            <div class="wb-place-dots">${dots || '<span class="wb-place-zero">۰</span>'}</div>
            <div class="wb-place-num">${fa(val)}</div>
            ${teacher && !obj.locked ? `
              <div class="wb-abacus-btns">
                <button type="button" class="wb-w-mini-btn" data-act="place_step" data-val="${i}:1">+</button>
                <button type="button" class="wb-w-mini-btn" data-act="place_step" data-val="${i}:-1">−</button>
              </div>` : ''}
          </div>${sep}`;
      })
      .join('');

    return `
      <div class="wb-w-card wb-w-place">
        <div class="wb-w-top-row">
          <span class="wb-w-readout" dir="ltr"><strong>${formatted}</strong></span>
          ${teacher && !obj.locked ? `<button type="button" class="wb-w-mini-btn" data-act="place_mode">${mode === 'dec' ? 'حالت عدد صحیح' : 'حالت اعشاری'}</button>` : ''}
        </div>
        <div class="wb-place-grid" dir="ltr">${colsHtml}</div>
      </div>
    `;
  }

  function renderTenFrameBody(obj, teacher) {
    const cells = Array.isArray(obj.data?.cells) ? obj.data.cells : [1, 1, 1, 1, 1, 1, 2, 2, 0, 0];
    const c1 = cells.filter((v) => v === 1).length;
    const c2 = cells.filter((v) => v === 2).length;
    const total = c1 + c2;
    const grid = cells
      .map((v, i) => {
        const dot = v === 1 ? '<span class="wb-tf-dot is-indigo"></span>' : v === 2 ? '<span class="wb-tf-dot is-amber"></span>' : '';
        return `<button type="button" class="wb-tf-cell" ${teacher && !obj.locked ? `data-act="tf_cycle" data-val="${i}"` : 'disabled'}>${dot}</button>`;
      })
      .join('');

    return `
      <div class="wb-w-card wb-w-tenframe">
        <div class="wb-w-top-row">
          <span class="wb-w-readout"><strong>${fa(c1)} + ${fa(c2)} = ${fa(total)}</strong> <small>(باقی تا ۱۰: ${fa(10 - total)})</small></span>
          ${teacher && !obj.locked ? `<button type="button" class="wb-w-mini-btn" data-act="tf_clear">پاک</button>` : ''}
        </div>
        <div class="wb-tf-grid" dir="ltr">${grid}</div>
      </div>
    `;
  }

  function renderBase10Body(obj, teacher) {
    const h = Math.max(0, Math.min(9, Math.trunc(Number(obj.data?.hundreds ?? 1))));
    const t = Math.max(0, Math.min(9, Math.trunc(Number(obj.data?.tens ?? 3))));
    const o = Math.max(0, Math.min(9, Math.trunc(Number(obj.data?.ones ?? 4))));
    const total = h * 100 + t * 10 + o;

    const hBlocks = Array.from({ length: h }, () => '<span class="wb-b10-flat" title="۱۰۰"></span>').join('');
    const tBlocks = Array.from({ length: t }, () => '<span class="wb-b10-rod" title="۱۰"></span>').join('');
    const oBlocks = Array.from({ length: o }, () => '<span class="wb-b10-unit" title="۱"></span>').join('');

    return `
      <div class="wb-w-card wb-w-base10">
        <div class="wb-w-readout" dir="ltr"><strong>${fa(total)}</strong> = ${fa(h * 100)} + ${fa(t * 10)} + ${fa(o)}</div>
        <div class="wb-b10-cols" dir="ltr">
          <div class="wb-b10-col">
            <div class="wb-b10-lbl">صدتایی (${fa(h)})</div>
            <div class="wb-b10-tray">${hBlocks}</div>
            ${teacher && !obj.locked ? `<div class="wb-abacus-btns"><button type="button" class="wb-w-mini-btn" data-act="b10_step" data-val="hundreds:1">+</button><button type="button" class="wb-w-mini-btn" data-act="b10_step" data-val="hundreds:-1">−</button></div>` : ''}
          </div>
          <div class="wb-b10-col">
            <div class="wb-b10-lbl">ده‌تایی (${fa(t)})</div>
            <div class="wb-b10-tray">${tBlocks}</div>
            ${teacher && !obj.locked ? `<div class="wb-abacus-btns"><button type="button" class="wb-w-mini-btn" data-act="b10_step" data-val="tens:1">+</button><button type="button" class="wb-w-mini-btn" data-act="b10_step" data-val="tens:-1">−</button></div>` : ''}
          </div>
          <div class="wb-b10-col">
            <div class="wb-b10-lbl">یکی (${fa(o)})</div>
            <div class="wb-b10-tray">${oBlocks}</div>
            ${teacher && !obj.locked ? `<div class="wb-abacus-btns"><button type="button" class="wb-w-mini-btn" data-act="b10_step" data-val="ones:1">+</button><button type="button" class="wb-w-mini-btn" data-act="b10_step" data-val="ones:-1">−</button></div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function renderTimesChartBody(obj, teacher) {
    const selR = Math.max(0, Math.min(10, Math.trunc(Number(obj.data?.selR ?? 4))));
    const selC = Math.max(0, Math.min(10, Math.trunc(Number(obj.data?.selC ?? 6))));
    const hideValues = Boolean(obj.data?.hideValues);

    let cellsHtml = '<span class="wb-tc-hdr">×</span>';
    for (let c = 1; c <= 10; c++) cellsHtml += `<span class="wb-tc-hdr${c === selC ? ' is-hi' : ''}">${fa(c)}</span>`;
    for (let r = 1; r <= 10; r++) {
      cellsHtml += `<span class="wb-tc-hdr${r === selR ? ' is-hi' : ''}">${fa(r)}</span>`;
      for (let c = 1; c <= 10; c++) {
        const isSel = r === selR && c === selC;
        const isLine = r === selR || c === selC;
        const val = hideValues && !isSel ? '؟' : fa(r * c);
        cellsHtml += `<button type="button" class="wb-tc-cell${isSel ? ' is-sel' : isLine ? ' is-line' : ''}" ${teacher && !obj.locked ? `data-act="tc_sel" data-val="${r}:${c}"` : 'disabled'}>${val}</button>`;
      }
    }

    return `
      <div class="wb-w-card wb-w-timeschart">
        <div class="wb-w-top-row">
          <span class="wb-w-readout" dir="ltr">${selR && selC ? `<strong>${fa(selR)} × ${fa(selC)} = ${fa(selR * selC)}</strong>` : 'روی یک خانه بزنید'}</span>
          ${teacher && !obj.locked ? `<button type="button" class="wb-w-mini-btn" data-act="tc_hide">${hideValues ? '👁️ نمایش اعداد' : '❓ حالت آزمون'}</button>` : ''}
        </div>
        <div class="wb-tc-grid" dir="ltr">${cellsHtml}</div>
      </div>
    `;
  }

  function renderMoneyBody(obj, teacher) {
    const counts = obj.data?.counts && typeof obj.data.counts === 'object' ? obj.data.counts : {};
    const denoms = [
      { key: '1000', label: '۱٬۰۰۰', cls: 'is-1k' },
      { key: '2000', label: '۲٬۰۰۰', cls: 'is-2k' },
      { key: '5000', label: '۵٬۰۰۰', cls: 'is-5k' },
      { key: '10000', label: '۱۰٬۰۰۰', cls: 'is-10k' },
      { key: '50000', label: '۵۰٬۰۰۰', cls: 'is-50k' },
      { key: '100000', label: '۱۰۰٬۰۰۰', cls: 'is-100k' },
    ];
    let total = 0;
    const billsHtml = denoms
      .map((d) => {
        const c = Math.max(0, Math.min(20, Math.trunc(Number(counts[d.key] ?? 0))));
        total += c * Number(d.key);
        return `
          <div class="wb-money-row ${d.cls}">
            <span class="wb-money-bill">${d.label} تومان</span>
            <span class="wb-money-cnt">× ${fa(c)}</span>
            ${teacher && !obj.locked ? `
              <div class="wb-abacus-btns">
                <button type="button" class="wb-w-mini-btn" data-act="money_step" data-val="${d.key}:1">+</button>
                <button type="button" class="wb-w-mini-btn" data-act="money_step" data-val="${d.key}:-1">−</button>
              </div>` : ''}
          </div>`;
      })
      .join('');

    return `
      <div class="wb-w-card wb-w-money">
        <div class="wb-w-top-row">
          <span class="wb-w-readout">جمع: <strong>${fa(total.toLocaleString('en-US'))}</strong> تومان</span>
          ${teacher && !obj.locked ? `<button type="button" class="wb-w-mini-btn" data-act="money_clear">صفر</button>` : ''}
        </div>
        <div class="wb-money-list">${billsHtml}</div>
      </div>
    `;
  }

  function renderJugBody(obj, teacher) {
    const ml = Math.max(0, Math.min(1000, Math.trunc(Number(obj.data?.ml ?? 400))));
    const fillH = (ml / 1000) * 116;
    const fillY = 136 - fillH;
    let ticks = '';
    for (let v = 100; v <= 1000; v += 100) {
      const y = 136 - (v / 1000) * 116;
      const major = v % 200 === 0;
      ticks += `<line x1="28" y1="${y.toFixed(1)}" x2="${major ? 44 : 37}" y2="${y.toFixed(1)}" stroke="#334155" stroke-width="${major ? 1.5 : 1}"/>`;
      if (major) ticks += `<text x="48" y="${(y + 3).toFixed(1)}" font-size="8.5" font-weight="700" fill="#334155">${fa(v)}</text>`;
    }
    const liters = (ml / 1000).toFixed(2).replace(/\.?0+$/, '');

    return `
      <div class="wb-w-card wb-w-jug">
        <div class="wb-w-readout"><strong>${fa(ml)}</strong> میلی‌لیتر <small>(${fa(liters)} لیتر)</small></div>
        <svg viewBox="0 0 110 148" class="wb-jug-svg">
          <defs><clipPath id="jug-clip-${escapeHtml(obj.id)}"><rect x="24" y="18" width="56" height="120" rx="8"/></clipPath></defs>
          <rect x="24" y="18" width="56" height="120" rx="8" fill="#f8fafc" stroke="#475569" stroke-width="2.4"/>
          <path d="M80 34 C96 34 96 92 80 92" fill="none" stroke="#475569" stroke-width="4" stroke-linecap="round"/>
          <rect x="24" y="${fillY.toFixed(1)}" width="56" height="${fillH.toFixed(1)}" fill="rgba(59,130,246,0.52)" clip-path="url(#jug-clip-${escapeHtml(obj.id)})"/>
          <line x1="24" y1="${fillY.toFixed(1)}" x2="80" y2="${fillY.toFixed(1)}" stroke="#2563eb" stroke-width="2" clip-path="url(#jug-clip-${escapeHtml(obj.id)})"/>
          ${ticks}
        </svg>
        ${teacher && !obj.locked ? `
          <div class="wb-w-controls">
            <button type="button" class="wb-w-mini-btn" data-act="jug_step" data-val="-100">−۱۰۰</button>
            <input type="range" class="wb-w-range" min="0" max="1000" step="50" value="${ml}" data-act="jug_set" />
            <button type="button" class="wb-w-mini-btn" data-act="jug_step" data-val="100">+۱۰۰</button>
          </div>` : ''}
      </div>
    `;
  }

  function renderPizzaBody(obj, teacher) {
    const slices = Math.max(2, Math.min(12, Math.trunc(Number(obj.data?.slices ?? 8))));
    const eaten = new Set(Array.isArray(obj.data?.eaten) ? obj.data.eaten : []);
    const eatenCnt = Array.from(eaten).filter((i) => i >= 0 && i < slices).length;
    const cx = 64;
    const cy = 64;
    const r = 52;
    let paths = '';
    for (let i = 0; i < slices; i++) {
      const a1 = (i / slices) * Math.PI * 2 - Math.PI / 2;
      const a2 = ((i + 1) / slices) * Math.PI * 2 - Math.PI / 2;
      const x1 = cx + Math.cos(a1) * r;
      const y1 = cy + Math.sin(a1) * r;
      const x2 = cx + Math.cos(a2) * r;
      const y2 = cy + Math.sin(a2) * r;
      const large = 1 / slices > 0.5 ? 1 : 0;
      const isEaten = eaten.has(i);
      const midA = (a1 + a2) / 2;
      const px = cx + Math.cos(midA) * (r * 0.55);
      const py = cy + Math.sin(midA) * (r * 0.55);
      paths += `
        <path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z"
          fill="${isEaten ? '#f1f5f9' : '#fde047'}" stroke="${isEaten ? '#cbd5e1' : '#d97706'}" stroke-width="2"
          class="${teacher && !obj.locked ? 'wb-clickable' : ''}" ${teacher && !obj.locked ? `data-act="pizza_toggle" data-val="${i}"` : ''}/>
        ${!isEaten ? `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.5" fill="#dc2626" pointer-events="none"/>` : ''}
      `;
    }
    const rem = slices - eatenCnt;

    return `
      <div class="wb-w-card wb-w-pizza">
        <div class="wb-w-top-row">
          <span class="wb-w-readout">باقیمانده: <strong>${fa(rem)}/${fa(slices)}</strong> • خورده‌شده: ${fa(eatenCnt)}/${fa(slices)}</span>
        </div>
        <svg viewBox="0 0 128 128" class="wb-pizza-svg">
          <circle cx="64" cy="64" r="56" fill="#d97706" opacity="0.28"/>
          ${paths}
        </svg>
        ${teacher && !obj.locked ? `
          <div class="wb-w-controls">
            <button type="button" class="wb-w-mini-btn" data-act="pizza_slices" data-val="-1">−برش</button>
            <span class="wb-w-badge">${fa(slices)} برش</span>
            <button type="button" class="wb-w-mini-btn" data-act="pizza_slices" data-val="1">+برش</button>
          </div>` : ''}
      </div>
    `;
  }

  function renderChocolateBody(obj, teacher) {
    const rows = Math.max(2, Math.min(5, Math.trunc(Number(obj.data?.rows ?? 3))));
    const cols = Math.max(2, Math.min(6, Math.trunc(Number(obj.data?.cols ?? 4))));
    const total = rows * cols;
    const filled = new Set(Array.isArray(obj.data?.filled) ? obj.data.filled : []);
    const cnt = Array.from(filled).filter((i) => i >= 0 && i < total).length;
    const cells = Array.from({ length: total }, (_, i) => {
      const on = filled.has(i);
      return `<button type="button" class="wb-choc-cell${on ? ' is-on' : ''}" ${teacher && !obj.locked ? `data-act="choc_toggle" data-val="${i}"` : 'disabled'}></button>`;
    }).join('');

    return `
      <div class="wb-w-card wb-w-choc">
        <div class="wb-w-readout"><strong>${fa(rows)} × ${fa(cols)} = ${fa(total)}</strong> • انتخاب: <strong>${fa(cnt)}/${fa(total)}</strong></div>
        <div class="wb-choc-grid" style="grid-template-columns:repeat(${cols},1fr)" dir="ltr">${cells}</div>
        ${teacher && !obj.locked ? `
          <div class="wb-w-controls">
            <button type="button" class="wb-w-mini-btn" data-act="choc_dim" data-val="r:-1">−سطر</button>
            <button type="button" class="wb-w-mini-btn" data-act="choc_dim" data-val="r:1">+سطر</button>
            <button type="button" class="wb-w-mini-btn" data-act="choc_dim" data-val="c:-1">−ستون</button>
            <button type="button" class="wb-w-mini-btn" data-act="choc_dim" data-val="c:1">+ستون</button>
          </div>` : ''}
      </div>
    `;
  }

  function renderBasketBody(obj, teacher) {
    const icons = { apple: '🍎', cookie: '🍪', star: '⭐', balloon: '🎈' };
    const item = icons[obj.data?.item] ? obj.data.item : 'apple';
    const count = Math.max(0, Math.min(24, Math.trunc(Number(obj.data?.count ?? 6))));
    const itemsHtml = Array.from({ length: count }, () => `<span class="wb-basket-item">${icons[item]}</span>`).join('');

    return `
      <div class="wb-w-card wb-w-basket">
        <div class="wb-w-top-row">
          <span class="wb-w-readout">تعداد: <strong>${fa(count)}</strong></span>
          ${teacher && !obj.locked ? `
            <div class="wb-abacus-btns">
              ${Object.entries(icons).map(([k, ic]) => `<button type="button" class="wb-w-mini-btn${k === item ? ' is-active' : ''}" data-act="basket_item" data-val="${k}">${ic}</button>`).join('')}
            </div>` : ''}
        </div>
        <div class="wb-basket-tray">${itemsHtml || '<span class="wb-basket-empty">سبد خالی است</span>'}</div>
        ${teacher && !obj.locked ? `
          <div class="wb-w-controls">
            <button type="button" class="wb-w-mini-btn" data-act="basket_step" data-val="-1">−۱</button>
            <button type="button" class="wb-w-mini-btn" data-act="basket_step" data-val="1">+۱</button>
            <button type="button" class="wb-w-mini-btn" data-act="basket_step" data-val="5">+۵</button>
            <button type="button" class="wb-w-mini-btn" data-act="basket_clear">خالی</button>
          </div>` : ''}
      </div>
    `;
  }

  function renderFractionGridBody(obj, teacher) {
    const rows = Math.max(2, Math.min(6, Math.trunc(Number(obj.data?.rows ?? 3))));
    const cols = Math.max(2, Math.min(6, Math.trunc(Number(obj.data?.cols ?? 4))));
    const total = rows * cols;
    const filled = new Set(Array.isArray(obj.data?.filled) ? obj.data.filled : []);
    const cnt = Array.from(filled).filter((i) => i >= 0 && i < total).length;
    const g = gcd(cnt, total);
    const pct = Math.round((cnt / total) * 100);
    const cells = Array.from({ length: total }, (_, i) => {
      const on = filled.has(i);
      return `<button type="button" class="wb-fg-cell${on ? ' is-on' : ''}" ${teacher && !obj.locked ? `data-act="fg_toggle" data-val="${i}"` : 'disabled'}></button>`;
    }).join('');

    return `
      <div class="wb-w-card wb-w-fgrid">
        <div class="wb-w-readout"><strong>${fa(cnt)}/${fa(total)}</strong>${g > 1 && cnt > 0 ? ` = ${fa(cnt / g)}/${fa(total / g)}` : ''} <small>(${fa(pct)}٪)</small></div>
        <div class="wb-fg-grid" style="grid-template-columns:repeat(${cols},1fr)" dir="ltr">${cells}</div>
        ${teacher && !obj.locked ? `
          <div class="wb-w-controls">
            <button type="button" class="wb-w-mini-btn" data-act="fg_dim" data-val="r:-1">−سطر</button>
            <button type="button" class="wb-w-mini-btn" data-act="fg_dim" data-val="r:1">+سطر</button>
            <button type="button" class="wb-w-mini-btn" data-act="fg_dim" data-val="c:-1">−ستون</button>
            <button type="button" class="wb-w-mini-btn" data-act="fg_dim" data-val="c:1">+ستون</button>
          </div>` : ''}
      </div>
    `;
  }

  function renderNumberLineBody(obj, teacher) {
    const min = Math.trunc(Number(obj.data?.min ?? 0));
    const max = Math.max(min + 5, Math.trunc(Number(obj.data?.max ?? 10)));
    const start = Math.max(min, Math.min(max, Math.trunc(Number(obj.data?.start ?? 2))));
    const jumps = Array.isArray(obj.data?.jumps) ? obj.data.jumps : [3, 2];
    const span = max - min;
    const toX = (v) => 22 + ((v - min) / span) * 296;

    let ticks = '';
    for (let v = min; v <= max; v++) {
      const x = toX(v);
      ticks += `<line x1="${x.toFixed(1)}" y1="68" x2="${x.toFixed(1)}" y2="78" stroke="#334155" stroke-width="1.6"/>
        <text x="${x.toFixed(1)}" y="92" text-anchor="middle" font-size="9.5" font-weight="700" fill="#1e293b">${fa(v)}</text>`;
    }

    let cur = start;
    let arcs = `<circle cx="${toX(start).toFixed(1)}" cy="73" r="4.5" fill="#4f46e5"/>`;
    let expr = fa(start);
    for (const j of jumps) {
      const next = Math.max(min, Math.min(max, cur + j));
      const x1 = toX(cur);
      const x2 = toX(next);
      const midX = (x1 + x2) / 2;
      const peakY = Math.max(16, 62 - Math.abs(x2 - x1) * 0.45);
      const clr = j > 0 ? '#059669' : '#dc2626';
      arcs += `<path d="M ${x1.toFixed(1)} 70 Q ${midX.toFixed(1)} ${peakY.toFixed(1)} ${x2.toFixed(1)} 70" fill="none" stroke="${clr}" stroke-width="2.4"/>
        <text x="${midX.toFixed(1)}" y="${(peakY + 8).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${clr}">${j > 0 ? '+' : '−'}${fa(Math.abs(j))}</text>`;
      expr += ` ${j > 0 ? '+' : '−'} ${fa(Math.abs(j))}`;
      cur = next;
    }
    arcs += `<circle cx="${toX(cur).toFixed(1)}" cy="73" r="5" fill="#059669" stroke="#ffffff" stroke-width="1.5"/>`;

    return `
      <div class="wb-w-card wb-w-nline">
        <div class="wb-w-readout" dir="ltr"><strong>${expr} = ${fa(cur)}</strong></div>
        <svg viewBox="0 0 340 100" class="wb-nline-svg">
          <line x1="12" y1="73" x2="328" y2="73" stroke="#334155" stroke-width="2.2"/>
          ${ticks}${arcs}
        </svg>
        ${teacher && !obj.locked ? `
          <div class="wb-w-controls wb-w-controls-wrap">
            <button type="button" class="wb-w-mini-btn" data-act="nl_jump" data-val="1">+۱</button>
            <button type="button" class="wb-w-mini-btn" data-act="nl_jump" data-val="2">+۲</button>
            <button type="button" class="wb-w-mini-btn" data-act="nl_jump" data-val="3">+۳</button>
            <button type="button" class="wb-w-mini-btn" data-act="nl_jump" data-val="-1">−۱</button>
            <button type="button" class="wb-w-mini-btn" data-act="nl_jump" data-val="-2">−۲</button>
            <button type="button" class="wb-w-mini-btn" data-act="nl_undo">↩️</button>
            <button type="button" class="wb-w-mini-btn" data-act="nl_clear">پاک</button>
          </div>` : ''}
      </div>
    `;
  }

  function renderBarGraphBody(obj, teacher) {
    const bars = Array.isArray(obj.data?.bars) ? obj.data.bars : [4, 7, 5, 8];
    const labels = Array.isArray(obj.data?.labels) ? obj.data.labels : ['الف', 'ب', 'پ', 'ت'];
    const colors = ['#4f46e5', '#059669', '#d97706', '#e11d48'];
    const colsHtml = bars
      .map((val, i) => {
        const pct = Math.max(4, Math.min(100, (val / 10) * 100));
        return `
          <div class="wb-bar-col">
            <div class="wb-bar-track">
              <div class="wb-bar-fill" style="height:${pct}%;background:${colors[i]}"><span>${fa(val)}</span></div>
            </div>
            <div class="wb-bar-lbl">${escapeHtml(labels[i] || fa(i + 1))}</div>
            ${teacher && !obj.locked ? `
              <div class="wb-abacus-btns">
                <button type="button" class="wb-w-mini-btn" data-act="bar_step" data-val="${i}:1">+</button>
                <button type="button" class="wb-w-mini-btn" data-act="bar_step" data-val="${i}:-1">−</button>
              </div>` : ''}
          </div>`;
      })
      .join('');

    return `
      <div class="wb-w-card wb-w-bargraph">
        <div class="wb-bar-wrap">${colsHtml}</div>
      </div>
    `;
  }

  function renderAngleBody(obj, teacher) {
    const deg = Math.max(5, Math.min(355, Math.trunc(Number(obj.data?.deg ?? 60))));
    const kind = deg < 90 ? 'زاویه تند (حاده)' : deg === 90 ? 'زاویه راست (قائمه)' : deg < 180 ? 'زاویه باز (منفرجه)' : deg === 180 ? 'زاویه نیم‌صفحه' : 'زاویه مقعر';
    const rad = (-deg * Math.PI) / 180;
    const cx = 75;
    const cy = 75;
    const r = 54;
    const x2 = cx + Math.cos(rad) * r;
    const y2 = cy + Math.sin(rad) * r;
    const ar = 28;
    const ax = cx + Math.cos(rad) * ar;
    const ay = cy + Math.sin(rad) * ar;
    const large = deg > 180 ? 1 : 0;

    return `
      <div class="wb-w-card wb-w-angle">
        <div class="wb-w-readout"><strong>${fa(deg)}°</strong> — ${kind}</div>
        <svg viewBox="0 0 150 140" class="wb-angle-svg">
          <path d="M ${cx} ${cy} L ${cx + ar} ${cy} A ${ar} ${ar} 0 ${large} 0 ${ax.toFixed(1)} ${ay.toFixed(1)} Z" fill="rgba(79,70,229,0.22)" stroke="#4f46e5" stroke-width="1.6"/>
          <line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
          <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#4f46e5" stroke-width="3" stroke-linecap="round"/>
          <circle cx="${cx}" cy="${cy}" r="4" fill="#ef4444"/>
        </svg>
        ${teacher && !obj.locked ? `
          <div class="wb-w-controls">
            <button type="button" class="wb-w-mini-btn" data-act="angle_set" data-val="45">۴۵°</button>
            <button type="button" class="wb-w-mini-btn" data-act="angle_set" data-val="90">۹۰°</button>
            <button type="button" class="wb-w-mini-btn" data-act="angle_set" data-val="135">۱۳۵°</button>
            <input type="range" class="wb-w-range" min="5" max="355" step="5" value="${deg}" data-act="angle_set" />
          </div>` : ''}
      </div>
    `;
  }

  function renderGeoboardBody(obj, teacher) {
    const pts = Array.isArray(obj.data?.points) ? obj.data.points : [6, 8, 18, 16];
    const coords = pts.map((idx) => {
      const r = Math.floor(idx / 5);
      const c = idx % 5;
      return `${20 + c * 30},${20 + r * 30}`;
    });
    const poly = pts.length >= 2 ? `<polygon points="${coords.join(' ')}" fill="rgba(79,70,229,0.20)" stroke="#4f46e5" stroke-width="2.6" stroke-linejoin="round"/>` : '';
    let pegs = '';
    for (let i = 0; i < 25; i++) {
      const r = Math.floor(i / 5);
      const c = i % 5;
      const x = 20 + c * 30;
      const y = 20 + r * 30;
      const active = pts.includes(i);
      pegs += `<circle cx="${x}" cy="${y}" r="${active ? 6.5 : 4.5}" fill="${active ? '#4f46e5' : '#94a3b8'}" stroke="#ffffff" stroke-width="1.5" class="${teacher && !obj.locked ? 'wb-clickable' : ''}" ${teacher && !obj.locked ? `data-act="geo_peg" data-val="${i}"` : ''}/>`;
    }

    return `
      <div class="wb-w-card wb-w-geoboard">
        <div class="wb-w-top-row">
          <span class="wb-w-readout">تعداد رئوس: <strong>${fa(pts.length)}</strong></span>
          ${teacher && !obj.locked ? `<button type="button" class="wb-w-mini-btn" data-act="geo_clear">پاک</button>` : ''}
        </div>
        <svg viewBox="0 0 160 160" class="wb-geo-svg">${poly}${pegs}</svg>
      </div>
    `;
  }

  function renderSymmetryBody(obj, teacher) {
    const cells = new Set(Array.isArray(obj.data?.cells) ? obj.data.cells : []);
    const showMirror = obj.data?.showMirror !== false;
    let gridHtml = '';
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (c < 3) {
          const mirrorIdx = r * 3 + (2 - c);
          const on = showMirror && cells.has(mirrorIdx);
          gridHtml += `<span class="wb-sym-cell is-mirror${on ? ' is-on-mirror' : ''}"></span>`;
        } else {
          const idx = r * 3 + (c - 3);
          const on = cells.has(idx);
          gridHtml += `<button type="button" class="wb-sym-cell${on ? ' is-on' : ''}${c === 3 ? ' is-axis-edge' : ''}" ${teacher && !obj.locked ? `data-act="sym_toggle" data-val="${idx}"` : 'disabled'}></button>`;
        }
      }
    }

    return `
      <div class="wb-w-card wb-w-sym">
        <div class="wb-w-top-row">
          <span class="wb-w-readout">محور تقارن</span>
          ${teacher && !obj.locked ? `
            <div class="wb-abacus-btns">
              <button type="button" class="wb-w-mini-btn" data-act="sym_mirror">${showMirror ? '🙈 مخفی قرینه' : '👁️ نمایش قرینه'}</button>
              <button type="button" class="wb-w-mini-btn" data-act="sym_clear">پاک</button>
            </div>` : ''}
        </div>
        <div class="wb-sym-grid" dir="ltr">${gridHtml}</div>
      </div>
    `;
  }

  function renderTableBody(obj, teacher) {
    const rows = Math.max(2, Math.min(5, Math.trunc(Number(obj.data?.rows ?? 3))));
    const cols = Math.max(2, Math.min(5, Math.trunc(Number(obj.data?.cols ?? 3))));
    const total = rows * cols;
    const cells = Array.isArray(obj.data?.cells) ? obj.data.cells : [];
    const cellsHtml = Array.from({ length: total }, (_, i) => {
      const val = escapeHtml(cells[i] ?? '');
      const isHdr = i < cols;
      if (teacher && !obj.locked) {
        return `<input type="text" class="wb-tbl-inp${isHdr ? ' is-hdr' : ''}" value="${val}" data-table-id="${escapeHtml(obj.id)}" data-table-cell="${i}" maxlength="32" />`;
      }
      return `<div class="wb-tbl-cell${isHdr ? ' is-hdr' : ''}">${val || '—'}</div>`;
    }).join('');

    return `
      <div class="wb-w-card wb-w-table">
        <div class="wb-tbl-grid" style="grid-template-columns:repeat(${cols},1fr)">${cellsHtml}</div>
        ${teacher && !obj.locked ? `
          <div class="wb-w-controls">
            <button type="button" class="wb-w-mini-btn" data-act="tbl_dim" data-val="r:-1">−سطر</button>
            <button type="button" class="wb-w-mini-btn" data-act="tbl_dim" data-val="r:1">+سطر</button>
            <button type="button" class="wb-w-mini-btn" data-act="tbl_dim" data-val="c:-1">−ستون</button>
            <button type="button" class="wb-w-mini-btn" data-act="tbl_dim" data-val="c:1">+ستون</button>
          </div>` : ''}
      </div>
    `;
  }

  function renderSpotlightBody(obj, teacher) {
    const shape = obj.data?.shape === 'rect' ? 'rect' : 'circle';
    const dim = obj.data?.dim !== false;
    return `
      <div class="wb-w-spotlight ${shape === 'rect' ? 'is-rect' : 'is-circle'}${dim ? ' is-dim' : ''}">
        <div class="wb-spot-ring"></div>
        ${teacher && !obj.locked ? `
          <div class="wb-spot-bar">
            <button type="button" class="wb-w-mini-btn" data-act="spot_shape">${shape === 'rect' ? '⭕ دایره' : '▭ مستطیل'}</button>
            <button type="button" class="wb-w-mini-btn" data-act="spot_dim">${dim ? '☀️ روشن' : '🌙 تاریک'}</button>
          </div>` : ''}
      </div>
    `;
  }

  function renderWidgetBody(obj, teacher) {
    switch (obj.type) {
      case 'ruler': return renderRulerBody(obj, teacher);
      case 'protractor': return renderProtractorBody(obj, teacher);
      case 'compass': return renderCompassBody(obj, teacher);
      case 'axis': return renderAxisBody(obj, teacher);
      case 'fraction_bar': return renderFractionBarBody(obj, teacher);
      case 'fraction_circle': return renderFractionCircleBody(obj, teacher);
      case 'hundred_grid': return renderHundredGridBody(obj, teacher);
      case 'balance': return renderBalanceBody(obj, teacher);
      case 'thermo': return renderThermoBody(obj, teacher);
      case 'dice': return renderDiceBody(obj, teacher);
      case 'coin': return renderCoinBody(obj, teacher);
      case 'sticky': return renderStickyBody(obj, teacher);
      case 'timer': return renderTimerBody(obj, teacher);
      case 'cover': return renderCoverBody(obj, teacher);
      case 'clock': return renderClockBody(obj, teacher);
      case 'abacus': return renderAbacusBody(obj, teacher);
      case 'place': return renderPlaceBody(obj, teacher);
      case 'tenframe': return renderTenFrameBody(obj, teacher);
      case 'base10': return renderBase10Body(obj, teacher);
      case 'timeschart': return renderTimesChartBody(obj, teacher);
      case 'money': return renderMoneyBody(obj, teacher);
      case 'jug': return renderJugBody(obj, teacher);
      case 'pizza': return renderPizzaBody(obj, teacher);
      case 'chocolate': return renderChocolateBody(obj, teacher);
      case 'basket': return renderBasketBody(obj, teacher);
      case 'fraction_grid': return renderFractionGridBody(obj, teacher);
      case 'number_line': return renderNumberLineBody(obj, teacher);
      case 'bargraph': return renderBarGraphBody(obj, teacher);
      case 'angle': return renderAngleBody(obj, teacher);
      case 'geoboard': return renderGeoboardBody(obj, teacher);
      case 'symmetry': return renderSymmetryBody(obj, teacher);
      case 'table': return renderTableBody(obj, teacher);
      case 'spotlight': return renderSpotlightBody(obj, teacher);
      default: return '';
    }
  }

  // ==================== MAIN RENDER ====================
  function render() {
    const layer = $('wb-objects-layer');
    if (!layer) return;
    const teacher = isTeacher();
    const objs = getObjects();

    layer.classList.toggle('wb-readonly', !teacher);
    updateCountBadge();
    if (state.drawerOpen) renderDrawer();

    // Preserve focus if teacher is currently typing inside a sticky textarea or cover label
    const activeEl = document.activeElement;
    const activeStickyId = activeEl?.dataset?.stickyId || null;
    const activeCoverId = activeEl?.dataset?.coverLabelId || null;
    const activeTableId = activeEl?.dataset?.tableId || null;
    const activeTableCell = activeEl?.dataset?.tableCell ?? null;
    const selStart = activeEl && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;

    if (!objs.length) {
      layer.innerHTML = '';
      ensureTimerLoop();
      return;
    }

    const html = objs
      .map((obj) => {
        const spec = TOOL_MAP.get(obj.type) || { icon: '🧰', name: obj.type, rotatable: false };
        const locked = Boolean(obj.locked);
        const isTransparentCard = obj.type === 'ruler' || obj.type === 'protractor' || obj.type === 'compass' || obj.type === 'spotlight';
        const classes = [
          'wb-obj',
          `wb-obj-${obj.type}`,
          isTransparentCard ? 'wb-obj-translucent' : '',
          locked ? 'is-locked' : '',
          obj.type === 'cover' && obj.data?.revealed && !teacher ? 'is-hidden-student' : '',
        ]
          .filter(Boolean)
          .join(' ');

        const style = `left:${(obj.x * 100).toFixed(3)}%;top:${(obj.y * 100).toFixed(3)}%;width:${(obj.w * 100).toFixed(3)}%;height:${(obj.h * 100).toFixed(3)}%;z-index:${obj.z || 1};transform:rotate(${obj.rot || 0}deg);`;

        let chrome = '';
        if (teacher) {
          if (locked) {
            chrome = `<button type="button" class="wb-obj-unlock-pill" data-act="toggle_lock" title="باز کردن قفل برای جابه‌جایی">🔓 باز کردن قفل</button>`;
          } else {
            chrome = `
              <div class="wb-obj-bar" data-drag-handle="1">
                <span class="wb-obj-title">${spec.icon} ${escapeHtml(spec.name)}</span>
                <div class="wb-obj-bar-actions">
                  <button type="button" class="wb-obj-icon-btn" data-act="toggle_lock" title="قفل برای نوشتن روی ابزار">🔒</button>
                  <button type="button" class="wb-obj-icon-btn wb-obj-del" data-act="delete" title="حذف ابزار">✕</button>
                </div>
              </div>`;
          }
        }

        const handles =
          teacher && !locked
            ? `<button type="button" class="wb-obj-resize-handle" data-resize-handle="1" title="تغییر اندازه" aria-label="تغییر اندازه">⤡</button>
               ${spec.rotatable ? `<button type="button" class="wb-obj-rot-handle" data-rotate-handle="1" title="چرخش" aria-label="چرخش">↻</button>` : ''}`
            : '';

        return `
          <div class="${classes}" data-obj-id="${escapeHtml(obj.id)}" data-obj-type="${escapeHtml(obj.type)}" style="${style}">
            ${chrome}
            <div class="wb-obj-body">${renderWidgetBody(obj, teacher)}</div>
            ${handles}
          </div>`;
      })
      .join('');

    layer.innerHTML = html;

    // Restore focus if typing
    if (activeStickyId) {
      const ta = layer.querySelector(`textarea[data-sticky-id="${CSS.escape(activeStickyId)}"]`);
      if (ta) {
        ta.focus();
        if (selStart !== null) ta.setSelectionRange(selStart, selStart);
      }
    } else if (activeCoverId) {
      const inp = layer.querySelector(`input[data-cover-label-id="${CSS.escape(activeCoverId)}"]`);
      if (inp) {
        inp.focus();
        if (selStart !== null) inp.setSelectionRange(selStart, selStart);
      }
    } else if (activeTableId && activeTableCell !== null) {
      const inp = layer.querySelector(`input[data-table-id="${CSS.escape(activeTableId)}"][data-table-cell="${CSS.escape(activeTableCell)}"]`);
      if (inp) {
        inp.focus();
        if (selStart !== null) inp.setSelectionRange(selStart, selStart);
      }
    }

    ensureTimerLoop();
  }

  // ==================== LIVE TIMER TICKER ====================
  function tickTimers() {
    const objs = getObjects();
    let hasRunning = false;
    for (const obj of objs) {
      if (obj.type !== 'timer') continue;
      if (obj.data?.running) hasRunning = true;
      const rem = computeTimerRemaining(obj.data);
      const dur = Math.max(1, Number(obj.data?.durationSec || 180));
      const pct = Math.max(0, Math.min(100, (rem / dur) * 100));
      const digEl = document.querySelector(`[data-timer-digits="${CSS.escape(obj.id)}"]`);
      const fillEl = document.querySelector(`[data-timer-fill="${CSS.escape(obj.id)}"]`);
      if (digEl) digEl.textContent = formatMmSs(rem);
      if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;
      if (rem === 0 && obj.data?.running) {
        digEl?.closest('.wb-w-timer')?.classList.add('is-done');
        if (isTeacher()) {
          updateObject(obj.id, { data: { running: false, remainingSec: 0, startedAt: null } }, { persist: true, reliable: true, rerender: true });
        }
      }
    }
    if (!hasRunning && state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  function ensureTimerLoop() {
    const hasRunning = getObjects().some((o) => o.type === 'timer' && o.data?.running);
    if (hasRunning && !state.timerInterval) {
      state.timerInterval = setInterval(tickTimers, 500);
    } else if (!hasRunning && state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  // ==================== WIDGET ACTIONS ====================
  function handleAction(obj, act, rawVal) {
    if (!isTeacher() || !obj) return;
    if (act === 'delete') {
      removeObject(obj.id);
      return;
    }
    if (act === 'toggle_lock') {
      updateObject(obj.id, { locked: !obj.locked });
      return;
    }
    if (obj.locked) return;

    switch (act) {
      case 'rot':
        updateObject(obj.id, { rot: Number(rawVal) || 0 });
        break;
      case 'ruler_cm':
        updateObject(obj.id, { data: { lengthCm: Number(rawVal) === 20 ? 20 : 15 } });
        break;
      case 'pro_delta': {
        const cur = Number(obj.data?.angle ?? 45);
        const next = Math.max(0, Math.min(180, cur + Number(rawVal)));
        updateObject(obj.id, { data: { angle: next } });
        break;
      }
      case 'pro_set': {
        const next = Math.max(0, Math.min(180, Number(rawVal)));
        updateObject(obj.id, { data: { angle: next } });
        break;
      }
      case 'compass_r': {
        const cur = Number(obj.data?.r ?? 0.14);
        const next = Number(Math.max(0.04, Math.min(0.45, cur + Number(rawVal))).toFixed(4));
        updateObject(obj.id, { data: { r: next } });
        break;
      }
      case 'compass_draw': {
        const rect = getStageRect();
        const rNorm = Number(obj.data?.r ?? 0.14);
        const cx = obj.x + obj.w / 2;
        const cy = obj.y + obj.h / 2;
        const rPx = rNorm * Math.min(rect.width || 800, rect.height || 450);
        const rx = rPx / (rect.width || 800);
        const ry = rPx / (rect.height || 450);
        const p0 = [Number(Math.max(0, cx - rx).toFixed(4)), Number(Math.max(0, cy - ry).toFixed(4)), 0.5];
        const p1 = [Number(Math.min(1, cx + rx).toFixed(4)), Number(Math.min(1, cy + ry).toFixed(4)), 0.5];
        state.host?.commitStroke?.({
          tool: 'circle',
          color: state.host.getColor ? state.host.getColor() : '#4f46e5',
          size: state.host.getSize ? state.host.getSize() : 3.5,
          points: [p0, p1],
        });
        break;
      }
      case 'axis_mark': {
        const v = Number(rawVal);
        const cur = Array.isArray(obj.data?.marks) ? [...obj.data.marks] : [];
        const idx = cur.findIndex((m) => Math.abs(m - v) < 0.001);
        if (idx >= 0) cur.splice(idx, 1);
        else cur.push(v);
        updateObject(obj.id, { data: { marks: cur } });
        break;
      }
      case 'axis_range': {
        const [mn, mx] = String(rawVal).split(',').map(Number);
        const step = mx - mn > 12 ? 2 : 1;
        updateObject(obj.id, { data: { min: mn, max: mx, step, marks: [] } });
        break;
      }
      case 'axis_clear':
        updateObject(obj.id, { data: { marks: [] } });
        break;
      case 'frac_toggle': {
        const idx = Number(rawVal);
        const cur = new Set(Array.isArray(obj.data?.filled) ? obj.data.filled : []);
        if (cur.has(idx)) cur.delete(idx);
        else cur.add(idx);
        updateObject(obj.id, { data: { filled: Array.from(cur).sort((a, b) => a - b) } });
        break;
      }
      case 'frac_parts': {
        const curParts = Number(obj.data?.parts) || 4;
        const nextParts = Math.max(2, Math.min(12, curParts + Number(rawVal)));
        const nextFilled = (Array.isArray(obj.data?.filled) ? obj.data.filled : []).filter((i) => i < nextParts);
        updateObject(obj.id, { data: { parts: nextParts, filled: nextFilled } });
        break;
      }
      case 'hgrid_toggle': {
        const idx = Number(rawVal);
        const cur = new Set(Array.isArray(obj.data?.filled) ? obj.data.filled : []);
        if (cur.has(idx)) cur.delete(idx);
        else cur.add(idx);
        updateObject(obj.id, { data: { filled: Array.from(cur).sort((a, b) => a - b) } });
        break;
      }
      case 'hgrid_clear':
        updateObject(obj.id, { data: { filled: [] } });
        break;
      case 'bal': {
        const [key, deltaStr] = String(rawVal).split(',');
        const delta = Number(deltaStr);
        const maxVal = key.endsWith('X') ? 9 : 15;
        const next = Math.max(0, Math.min(maxVal, Number(obj.data?.[key] ?? 0) + delta));
        updateObject(obj.id, { data: { [key]: next } });
        break;
      }
      case 'thermo_d': {
        const next = Math.max(-20, Math.min(50, Number(obj.data?.value ?? 12) + Number(rawVal)));
        updateObject(obj.id, { data: { value: next } });
        break;
      }
      case 'dice_roll': {
        const nextVal = Math.floor(Math.random() * 6) + 1;
        const rolls = Number(obj.data?.rolls ?? 0) + 1;
        state.animatingIds.add(obj.id);
        setTimeout(() => {
          state.animatingIds.delete(obj.id);
          document.querySelector(`.wb-obj[data-obj-id="${CSS.escape(obj.id)}"] .wb-dice-face`)?.classList.remove('is-anim');
        }, 320);
        updateObject(obj.id, { data: { value: nextVal, rolls } });
        break;
      }
      case 'coin_flip': {
        const side = Math.random() < 0.5 ? 'heads' : 'tails';
        const heads = Number(obj.data?.heads ?? 0) + (side === 'heads' ? 1 : 0);
        const tails = Number(obj.data?.tails ?? 0) + (side === 'tails' ? 1 : 0);
        state.animatingIds.add(obj.id);
        setTimeout(() => {
          state.animatingIds.delete(obj.id);
          document.querySelector(`.wb-obj[data-obj-id="${CSS.escape(obj.id)}"] .wb-coin-disc`)?.classList.remove('is-anim');
        }, 340);
        updateObject(obj.id, { data: { side, heads, tails } });
        break;
      }
      case 'coin_reset':
        updateObject(obj.id, { data: { heads: 0, tails: 0 } });
        break;
      case 'sticky_theme':
        updateObject(obj.id, { data: { theme: String(rawVal) } });
        break;
      case 'timer_preset': {
        const sec = Math.max(10, Math.min(3600, Number(rawVal) || 180));
        updateObject(obj.id, { data: { durationSec: sec, remainingSec: sec, running: false, startedAt: null } });
        break;
      }
      case 'timer_toggle': {
        const data = obj.data || {};
        if (data.running) {
          const rem = computeTimerRemaining(data);
          updateObject(obj.id, { data: { running: false, remainingSec: rem, startedAt: null } });
        } else {
          const base = Number(data.remainingSec ?? data.durationSec ?? 180);
          const rem = base <= 0 ? Number(data.durationSec || 180) : base;
          updateObject(obj.id, { data: { running: true, remainingSec: rem, startedAt: Date.now() } });
        }
        break;
      }
      case 'timer_reset': {
        const dur = Number(obj.data?.durationSec || 180);
        updateObject(obj.id, { data: { remainingSec: dur, running: false, startedAt: null } });
        break;
      }
      case 'cover_toggle':
        updateObject(obj.id, { data: { revealed: !obj.data?.revealed } });
        break;
      case 'clock_add': {
        const delta = Number(rawVal) || 0;
        const curMin = Number(obj.data?.hour ?? 9) * 60 + Number(obj.data?.minute ?? 15);
        const total = ((curMin + delta) % (24 * 60) + 24 * 60) % (24 * 60);
        updateObject(obj.id, { data: { hour: Math.floor(total / 60), minute: total % 60 } });
        break;
      }
      case 'clock_toggle_dig':
        updateObject(obj.id, { data: { showDigital: obj.data?.showDigital === false } });
        break;
      case 'abacus_step': {
        const [idxStr, dStr] = String(rawVal || '').split(':');
        const idx = Number(idxStr);
        const d = Number(dStr) || 0;
        const rods = Array.isArray(obj.data?.rods) ? [...obj.data.rods] : [0, 2, 3, 5];
        if (idx >= 0 && idx < 4) {
          rods[idx] = Math.max(0, Math.min(9, (Number(rods[idx]) || 0) + d));
          updateObject(obj.id, { data: { rods } });
        }
        break;
      }
      case 'abacus_set': {
        const [idxStr, vStr] = String(rawVal || '').split(':');
        const idx = Number(idxStr);
        const v = Math.max(0, Math.min(9, Number(vStr) || 0));
        const rods = Array.isArray(obj.data?.rods) ? [...obj.data.rods] : [0, 2, 3, 5];
        if (idx >= 0 && idx < 4) {
          rods[idx] = v;
          updateObject(obj.id, { data: { rods } });
        }
        break;
      }
      case 'place_step': {
        const [idxStr, dStr] = String(rawVal || '').split(':');
        const idx = Number(idxStr);
        const d = Number(dStr) || 0;
        const cols = Array.isArray(obj.data?.cols) ? [...obj.data.cols] : [1, 2, 3, 4];
        if (idx >= 0 && idx < 4) {
          cols[idx] = Math.max(0, Math.min(9, (Number(cols[idx]) || 0) + d));
          updateObject(obj.id, { data: { cols } });
        }
        break;
      }
      case 'place_mode':
        updateObject(obj.id, { data: { mode: obj.data?.mode === 'dec' ? 'int' : 'dec' } });
        break;
      case 'tf_cycle': {
        const idx = Number(rawVal);
        const cells = Array.isArray(obj.data?.cells) ? [...obj.data.cells] : Array(10).fill(0);
        if (idx >= 0 && idx < 10) {
          cells[idx] = ((Number(cells[idx]) || 0) + 1) % 3;
          updateObject(obj.id, { data: { cells } });
        }
        break;
      }
      case 'tf_clear':
        updateObject(obj.id, { data: { cells: Array(10).fill(0) } });
        break;
      case 'b10_step': {
        const [key, dStr] = String(rawVal || '').split(':');
        if (key === 'hundreds' || key === 'tens' || key === 'ones') {
          const cur = Number(obj.data?.[key] ?? 0);
          const next = Math.max(0, Math.min(9, cur + (Number(dStr) || 0)));
          updateObject(obj.id, { data: { [key]: next } });
        }
        break;
      }
      case 'tc_sel': {
        const [rStr, cStr] = String(rawVal || '').split(':');
        updateObject(obj.id, { data: { selR: Number(rStr) || 1, selC: Number(cStr) || 1 } });
        break;
      }
      case 'tc_hide':
        updateObject(obj.id, { data: { hideValues: !obj.data?.hideValues } });
        break;
      case 'money_step': {
        const [denom, dStr] = String(rawVal || '').split(':');
        const counts = { ...(obj.data?.counts || {}) };
        counts[denom] = Math.max(0, Math.min(20, (Number(counts[denom]) || 0) + (Number(dStr) || 0)));
        updateObject(obj.id, { data: { counts } });
        break;
      }
      case 'money_clear':
        updateObject(obj.id, { data: { counts: { '1000': 0, '2000': 0, '5000': 0, '10000': 0, '50000': 0, '100000': 0 } } });
        break;
      case 'jug_step': {
        const next = Math.max(0, Math.min(1000, (Number(obj.data?.ml ?? 400)) + (Number(rawVal) || 0)));
        updateObject(obj.id, { data: { ml: next } });
        break;
      }
      case 'jug_set': {
        const next = Math.max(0, Math.min(1000, Math.round(Number(rawVal) || 0)));
        updateObject(obj.id, { data: { ml: next } });
        break;
      }
      case 'pizza_toggle': {
        const idx = Number(rawVal);
        const cur = new Set(Array.isArray(obj.data?.eaten) ? obj.data.eaten : []);
        if (cur.has(idx)) cur.delete(idx); else cur.add(idx);
        updateObject(obj.id, { data: { eaten: Array.from(cur).sort((a, b) => a - b) } });
        break;
      }
      case 'pizza_slices': {
        const next = Math.max(2, Math.min(12, Number(obj.data?.slices ?? 8) + (Number(rawVal) || 0)));
        const eaten = (Array.isArray(obj.data?.eaten) ? obj.data.eaten : []).filter((i) => i < next);
        updateObject(obj.id, { data: { slices: next, eaten } });
        break;
      }
      case 'choc_toggle': {
        const idx = Number(rawVal);
        const cur = new Set(Array.isArray(obj.data?.filled) ? obj.data.filled : []);
        if (cur.has(idx)) cur.delete(idx); else cur.add(idx);
        updateObject(obj.id, { data: { filled: Array.from(cur).sort((a, b) => a - b) } });
        break;
      }
      case 'choc_dim': {
        const [axis, dStr] = String(rawVal || '').split(':');
        const rows = axis === 'r' ? Math.max(2, Math.min(5, Number(obj.data?.rows ?? 3) + (Number(dStr) || 0))) : Number(obj.data?.rows ?? 3);
        const cols = axis === 'c' ? Math.max(2, Math.min(6, Number(obj.data?.cols ?? 4) + (Number(dStr) || 0))) : Number(obj.data?.cols ?? 4);
        const filled = (Array.isArray(obj.data?.filled) ? obj.data.filled : []).filter((i) => i < rows * cols);
        updateObject(obj.id, { data: { rows, cols, filled } });
        break;
      }
      case 'basket_item':
        updateObject(obj.id, { data: { item: String(rawVal) } });
        break;
      case 'basket_step': {
        const next = Math.max(0, Math.min(24, Number(obj.data?.count ?? 6) + (Number(rawVal) || 0)));
        updateObject(obj.id, { data: { count: next } });
        break;
      }
      case 'basket_clear':
        updateObject(obj.id, { data: { count: 0 } });
        break;
      case 'fg_toggle': {
        const idx = Number(rawVal);
        const cur = new Set(Array.isArray(obj.data?.filled) ? obj.data.filled : []);
        if (cur.has(idx)) cur.delete(idx); else cur.add(idx);
        updateObject(obj.id, { data: { filled: Array.from(cur).sort((a, b) => a - b) } });
        break;
      }
      case 'fg_dim': {
        const [axis, dStr] = String(rawVal || '').split(':');
        const rows = axis === 'r' ? Math.max(2, Math.min(6, Number(obj.data?.rows ?? 3) + (Number(dStr) || 0))) : Number(obj.data?.rows ?? 3);
        const cols = axis === 'c' ? Math.max(2, Math.min(6, Number(obj.data?.cols ?? 4) + (Number(dStr) || 0))) : Number(obj.data?.cols ?? 4);
        const filled = (Array.isArray(obj.data?.filled) ? obj.data.filled : []).filter((i) => i < rows * cols);
        updateObject(obj.id, { data: { rows, cols, filled } });
        break;
      }
      case 'nl_jump': {
        const j = Number(rawVal) || 0;
        const jumps = Array.isArray(obj.data?.jumps) ? [...obj.data.jumps] : [];
        if (j !== 0 && jumps.length < 8) {
          jumps.push(j);
          updateObject(obj.id, { data: { jumps } });
        }
        break;
      }
      case 'nl_undo': {
        const jumps = Array.isArray(obj.data?.jumps) ? obj.data.jumps.slice(0, -1) : [];
        updateObject(obj.id, { data: { jumps } });
        break;
      }
      case 'nl_clear':
        updateObject(obj.id, { data: { jumps: [] } });
        break;
      case 'bar_step': {
        const [idxStr, dStr] = String(rawVal || '').split(':');
        const idx = Number(idxStr);
        const bars = Array.isArray(obj.data?.bars) ? [...obj.data.bars] : [4, 7, 5, 8];
        if (idx >= 0 && idx < 4) {
          bars[idx] = Math.max(0, Math.min(10, (Number(bars[idx]) || 0) + (Number(dStr) || 0)));
          updateObject(obj.id, { data: { bars } });
        }
        break;
      }
      case 'angle_set':
        updateObject(obj.id, { data: { deg: Math.max(5, Math.min(355, Math.round(Number(rawVal) || 60))) } });
        break;
      case 'geo_peg': {
        const idx = Number(rawVal);
        const pts = Array.isArray(obj.data?.points) ? [...obj.data.points] : [];
        const pos = pts.indexOf(idx);
        if (pos >= 0) pts.splice(pos, 1);
        else if (pts.length < 16) pts.push(idx);
        updateObject(obj.id, { data: { points: pts } });
        break;
      }
      case 'geo_clear':
        updateObject(obj.id, { data: { points: [] } });
        break;
      case 'sym_toggle': {
        const idx = Number(rawVal);
        const cur = new Set(Array.isArray(obj.data?.cells) ? obj.data.cells : []);
        if (cur.has(idx)) cur.delete(idx); else cur.add(idx);
        updateObject(obj.id, { data: { cells: Array.from(cur).sort((a, b) => a - b) } });
        break;
      }
      case 'sym_mirror':
        updateObject(obj.id, { data: { showMirror: obj.data?.showMirror === false } });
        break;
      case 'sym_clear':
        updateObject(obj.id, { data: { cells: [] } });
        break;
      case 'tbl_dim': {
        const [axis, dStr] = String(rawVal || '').split(':');
        const rows = axis === 'r' ? Math.max(2, Math.min(5, Number(obj.data?.rows ?? 3) + (Number(dStr) || 0))) : Number(obj.data?.rows ?? 3);
        const cols = axis === 'c' ? Math.max(2, Math.min(5, Number(obj.data?.cols ?? 3) + (Number(dStr) || 0))) : Number(obj.data?.cols ?? 3);
        const old = Array.isArray(obj.data?.cells) ? obj.data.cells : [];
        const cells = Array.from({ length: rows * cols }, (_, i) => String(old[i] ?? ''));
        updateObject(obj.id, { data: { rows, cols, cells } });
        break;
      }
      case 'spot_shape':
        updateObject(obj.id, { data: { shape: obj.data?.shape === 'rect' ? 'circle' : 'rect' } });
        break;
      case 'spot_dim':
        updateObject(obj.id, { data: { dim: obj.data?.dim === false } });
        break;
      default:
        break;
    }
  }

  // ==================== POINTER DRAG / RESIZE / ROTATE ====================
  function startPointerInteraction(e, obj, mode) {
    if (!isTeacher() || !obj || obj.locked) return;
    e.preventDefault();
    e.stopPropagation();
    bringToFront(obj);

    const handleEl = e.currentTarget || e.target;
    const objEl = document.querySelector(`.wb-obj[data-obj-id="${CSS.escape(obj.id)}"]`);
    if (!objEl) return;

    const stageRect = getStageRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { x: obj.x, y: obj.y, w: obj.w, h: obj.h, rot: obj.rot || 0, angle: Number(obj.data?.angle ?? 45) };

    const centerX = stageRect.left + (obj.x + obj.w / 2) * stageRect.width;
    const centerY = stageRect.top + (obj.y + obj.h / 2) * stageRect.height;
    const startAngleRad = Math.atan2(startY - centerY, startX - centerX);

    let lastSent = 0;
    let latestPatch = null;

    if (handleEl.setPointerCapture) {
      try { handleEl.setPointerCapture(e.pointerId); } catch {}
    }

    const onMove = (ev) => {
      ev.preventDefault();
      const now = Date.now();
      if (mode === 'drag') {
        const dx = (ev.clientX - startX) / (stageRect.width || 1);
        const dy = (ev.clientY - startY) / (stageRect.height || 1);
        const nx = Math.max(-0.15, Math.min(0.95, orig.x + dx));
        const ny = Math.max(-0.05, Math.min(0.92, orig.y + dy));
        obj.x = Number(nx.toFixed(4));
        obj.y = Number(ny.toFixed(4));
        objEl.style.left = `${(obj.x * 100).toFixed(3)}%`;
        objEl.style.top = `${(obj.y * 100).toFixed(3)}%`;
        latestPatch = { x: obj.x, y: obj.y, z: obj.z };
      } else if (mode === 'resize') {
        const dx = (ev.clientX - startX) / (stageRect.width || 1);
        const dy = (ev.clientY - startY) / (stageRect.height || 1);
        // Handle sits on bottom-left in RTL (or bottom-right in LTR) — use sign relative to center
        const signX = startX < centerX ? -1 : 1;
        const nw = Math.max(0.14, Math.min(0.92, orig.w + signX * dx));
        const nh = Math.max(0.11, Math.min(0.88, orig.h + dy));
        obj.w = Number(nw.toFixed(4));
        obj.h = Number(nh.toFixed(4));
        if (signX < 0) {
          obj.x = Number((orig.x + (orig.w - obj.w)).toFixed(4));
          objEl.style.left = `${(obj.x * 100).toFixed(3)}%`;
        }
        objEl.style.width = `${(obj.w * 100).toFixed(3)}%`;
        objEl.style.height = `${(obj.h * 100).toFixed(3)}%`;
        latestPatch = { x: obj.x, w: obj.w, h: obj.h };
      } else if (mode === 'rotate') {
        const curRad = Math.atan2(ev.clientY - centerY, ev.clientX - centerX);
        const deltaDeg = ((curRad - startAngleRad) * 180) / Math.PI;
        let deg = Math.round(((orig.rot + deltaDeg) % 360 + 360) % 360);
        // Gentle snap near 0, 45, 90, 135, 180, 270
        for (const snap of [0, 45, 90, 135, 180, 225, 270, 315]) {
          if (Math.abs(deg - snap) <= 3) { deg = snap; break; }
        }
        obj.rot = deg;
        objEl.style.transform = `rotate(${deg}deg)`;
        latestPatch = { rot: deg };
      } else if (mode === 'protractor') {
        const svg = objEl.querySelector('[data-protractor-svg]');
        if (svg) {
          const sr = svg.getBoundingClientRect();
          const ox = sr.left + sr.width * 0.5;
          const oy = sr.top + sr.height * (152 / 172);
          const a = Math.atan2(oy - ev.clientY, ev.clientX - ox) * (180 / Math.PI);
          const deg = Math.max(0, Math.min(180, Math.round(a)));
          obj.data.angle = deg;
          latestPatch = { data: { angle: deg } };
          render();
        }
      }

      if (latestPatch && now - lastSent >= 50) {
        lastSent = now;
        state.host.broadcastOp(
          { type: 'obj_update', pageIndex: getPageIndex(), id: obj.id, patch: latestPatch },
          { persist: false, reliable: false }
        );
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (latestPatch) {
        state.host.broadcastOp(
          { type: 'obj_update', pageIndex: getPageIndex(), id: obj.id, patch: latestPatch },
          { persist: true, reliable: true }
        );
      }
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  // ==================== EVENT WIRING ====================
  function wireEvents() {
    const btn = $('wb-tools-drawer-btn');
    const drawer = $('wb-tools-drawer');
    const layer = $('wb-objects-layer');

    btn?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleDrawer();
    });

    drawer?.addEventListener('click', (e) => {
      e.stopPropagation();
      const tabBtn = e.target.closest('[data-drawer-tab]');
      if (tabBtn) {
        state.activeTab = tabBtn.dataset.drawerTab;
        state.searchQuery = '';
        renderDrawer();
        return;
      }
      const spawnBtn = e.target.closest('[data-spawn-tool]');
      if (spawnBtn) {
        spawnTool(spawnBtn.dataset.spawnTool);
        return;
      }
      if (e.target.closest('[data-drawer-close]')) {
        closeDrawer();
        return;
      }
      if (e.target.closest('[data-drawer-clear]')) {
        clearObjects();
      }
    });

    drawer?.addEventListener('input', (e) => {
      if (e.target?.id === 'wb-drawer-search') {
        state.searchQuery = String(e.target.value || '');
        renderDrawer();
      }
    });

    document.addEventListener('pointerdown', (e) => {
      if (!state.drawerOpen) return;
      if (drawer?.contains(e.target) || btn?.contains(e.target)) return;
      closeDrawer();
    });

    // Delegated pointerdown for drag/resize/rotate/protractor knob
    layer?.addEventListener('pointerdown', (e) => {
      if (!isTeacher()) return;
      const objEl = e.target.closest('.wb-obj');
      if (!objEl) return;
      const obj = getObjects().find((o) => o.id === objEl.dataset.objId);
      if (!obj) return;

      if (e.target.closest('[data-act]') || e.target.closest('input') || e.target.closest('textarea')) {
        bringToFront(obj);
        return;
      }
      if (e.target.closest('[data-resize-handle]')) {
        startPointerInteraction(e, obj, 'resize');
        return;
      }
      if (e.target.closest('[data-rotate-handle]')) {
        startPointerInteraction(e, obj, 'rotate');
        return;
      }
      if (e.target.closest('[data-pro-drag]')) {
        startPointerInteraction(e, obj, 'protractor');
        return;
      }
      if (e.target.closest('[data-drag-handle]')) {
        startPointerInteraction(e, obj, 'drag');
      }
    });

    // Delegated click for widget buttons & SVG interactive elements
    layer?.addEventListener('click', (e) => {
      if (!isTeacher()) return;
      const actEl = e.target.closest('[data-act]');
      if (!actEl) return;
      const objEl = actEl.closest('.wb-obj');
      if (!objEl) return;
      const obj = getObjects().find((o) => o.id === objEl.dataset.objId);
      if (!obj) return;
      e.stopPropagation();
      bringToFront(obj);
      handleAction(obj, actEl.dataset.act, actEl.dataset.val);
    });

    // Delegated input for sliders, sticky notes, cover label
    layer?.addEventListener('input', (e) => {
      if (!isTeacher()) return;
      const target = e.target;
      const objEl = target.closest('.wb-obj');
      if (!objEl) return;
      const obj = getObjects().find((o) => o.id === objEl.dataset.objId);
      if (!obj || obj.locked) return;

      if (target.dataset.act === 'pro_set' || target.dataset.act === 'jug_set' || target.dataset.act === 'angle_set') {
        handleAction(obj, target.dataset.act, target.value);
        return;
      }
      if (target.dataset.tableId && target.dataset.tableCell !== undefined) {
        const cellIdx = Number(target.dataset.tableCell);
        const rows = Number(obj.data?.rows ?? 3);
        const cols = Number(obj.data?.cols ?? 3);
        const cells = Array.from({ length: rows * cols }, (_, i) => String(obj.data?.cells?.[i] ?? ''));
        cells[cellIdx] = String(target.value || '').slice(0, 32);
        obj.data.cells = cells;
        clearTimeout(state.stickyTimers.get(obj.id));
        state.stickyTimers.set(
          obj.id,
          setTimeout(() => {
            updateObject(obj.id, { data: { cells } }, { persist: true, reliable: true, rerender: false });
          }, 260)
        );
        return;
      }
      if (target.dataset.stickyId) {
        const text = String(target.value || '').slice(0, 280);
        obj.data.text = text;
        clearTimeout(state.stickyTimers.get(obj.id));
        state.stickyTimers.set(
          obj.id,
          setTimeout(() => {
            updateObject(obj.id, { data: { text } }, { persist: true, reliable: true, rerender: false });
          }, 260)
        );
        return;
      }
      if (target.dataset.coverLabelId) {
        const label = String(target.value || '').slice(0, 80);
        obj.data.label = label;
        clearTimeout(state.stickyTimers.get(obj.id));
        state.stickyTimers.set(
          obj.id,
          setTimeout(() => {
            updateObject(obj.id, { data: { label } }, { persist: true, reliable: true, rerender: false });
          }, 260)
        );
      }
    });
  }

  // ==================== PUBLIC API ====================
  window.VoiceClassWBTools = {
    init(host) {
      state.host = host;
      if (!state.initialized) {
        state.initialized = true;
        wireEvents();
      }
      render();
    },
    render,
    onRoleChange() {
      if (!isTeacher()) closeDrawer();
      render();
    },
    closeDrawer,
    destroy() {
      if (state.timerInterval) {
        clearInterval(state.timerInterval);
        state.timerInterval = null;
      }
      for (const t of state.stickyTimers.values()) clearTimeout(t);
      state.stickyTimers.clear();
      closeDrawer();
    },
  };
})();
