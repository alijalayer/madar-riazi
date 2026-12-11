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
    { id: 'geo', label: '📐 هندسه' },
    { id: 'math', label: '🧮 ریاضی و کسر' },
    { id: 'class', label: '⏱️ کلاس‌داری' },
  ];

  const TOOL_CATALOG = [
    // Tab 1: Geometry & Measurement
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

    // Tab 2: Math, Fractions & Probability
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

    // Tab 3: Classroom Management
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
  ];

  const TOOL_MAP = new Map(TOOL_CATALOG.map((t) => [t.type, t]));

  const state = {
    host: null,
    drawerOpen: false,
    activeTab: 'geo',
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
    const tabsHtml = TABS.map(
      (t) =>
        `<button type="button" class="wb-drawer-tab${state.activeTab === t.id ? ' active' : ''}" data-drawer-tab="${t.id}">${escapeHtml(t.label)}</button>`
    ).join('');

    const items = TOOL_CATALOG.filter((t) => t.tab === state.activeTab);
    const gridHtml = items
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
      .join('');

    const footerHtml =
      count > 0
        ? `<div class="wb-drawer-footer">
             <span class="wb-drawer-count">${fa(count)} ابزار فعال در این صفحه</span>
             <button type="button" class="wb-btn wb-btn-danger wb-drawer-clear-btn" data-drawer-clear="1">🗑️ پاک کردن ابزارهای صفحه</button>
           </div>`
        : `<div class="wb-drawer-footer wb-drawer-footer-hint">روی هر ابزار بزنید تا روی تخته قرار بگیرد (حداکثر ۳۰ ابزار در هر صفحه)</div>`;

    drawer.innerHTML = `
      <div class="wb-drawer-head">
        <strong>🧰 جعبه ابزار آموزشی</strong>
        <button type="button" class="wb-drawer-close" data-drawer-close="1" aria-label="بستن">✕</button>
      </div>
      <div class="wb-drawer-tabs" role="tablist">${tabsHtml}</div>
      <div class="wb-drawer-grid">${gridHtml}</div>
      ${footerHtml}
    `;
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
        const isTransparentCard = obj.type === 'ruler' || obj.type === 'protractor' || obj.type === 'compass';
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

      if (target.dataset.act === 'pro_set') {
        handleAction(obj, 'pro_set', target.value);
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
