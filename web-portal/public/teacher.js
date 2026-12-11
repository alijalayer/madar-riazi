(function () {
  const state = {
    sessions: [],
    currentSession: null,
    students: [],
    questions: [],
    selectedSessionId: null,
    refreshTimer: null,
    loadedLessonSessionId: null,
    previewLessonTab: 'overview',
  };

  const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

  const els = {
    introOverlay: document.getElementById('intro-overlay'),
    introLoaderFill: document.getElementById('intro-loader-fill'),
    introStatusText: document.getElementById('intro-status-text'),
    loginView: document.getElementById('teacher-login-view'),
    dashboardView: document.getElementById('teacher-dashboard-view'),
    loginForm: document.getElementById('teacher-login-form'),
    passcodeInput: document.getElementById('passcode-input'),
    loginError: document.getElementById('teacher-login-error'),
    logoutBtn: document.getElementById('logout-btn'),
    navHomeLink: document.getElementById('nav-home-link') || document.querySelector('a[href="/"]'),
    teacherClassTabs: document.getElementById('teacher-class-tabs'),
    sessionSelect: document.getElementById('session-select'),
    sessionModeSelect: document.getElementById('session-mode-select'),
    toggleActiveBtn: document.getElementById('toggle-active-btn'),
    newSessionBtn: document.getElementById('new-session-btn'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    statTotal: document.getElementById('stat-total'),
    statEntered: document.getElementById('stat-entered'),
    statSubmitted: document.getElementById('stat-submitted'),
    statQuestions: document.getElementById('stat-questions'),
    monitorSearch: document.getElementById('monitor-search'),
    monitorFilter: document.getElementById('monitor-filter'),
    monitorTbody: document.getElementById('monitor-tbody'),
    autoRefreshChk: document.getElementById('auto-refresh-chk'),
    refreshNowBtn: document.getElementById('refresh-now-btn'),
    bulkStudentsForm: document.getElementById('bulk-students-form'),
    bulkNamesInput: document.getElementById('bulk-names-input'),
    studentsManageList: document.getElementById('students-manage-list'),
    addQuestionForm: document.getElementById('add-question-form'),
    qType: document.getElementById('q-type'),
    qTarget: document.getElementById('q-target'),
    qPrompt: document.getElementById('q-prompt'),
    qHint: document.getElementById('q-hint'),
    qDiagramJson: document.getElementById('q-diagram-json'),
    mcqBuilder: document.getElementById('mcq-builder'),
    qCorrect: document.getElementById('q-correct'),
    qCorrectAnswer: document.getElementById('q-correct-answer'),
    questionsManageList: document.getElementById('questions-manage-list'),
    teacherAudioInput: document.getElementById('teacher-audio-input'),
    teacherAudioUploadBtn: document.getElementById('teacher-audio-upload-btn'),
    clearAudioBtn: document.getElementById('clear-audio-btn'),
    teacherAudioStatus: document.getElementById('teacher-audio-status'),
    teacherAudioPreview: document.getElementById('teacher-audio-preview'),
    lessonAudioUrlInput: document.getElementById('lesson-audio-url-input'),
    lessonNotesForm: document.getElementById('lesson-notes-form'),
    lessonNotesEditor: document.getElementById('lesson-notes-editor'),
    saveLessonBtn: document.getElementById('save-lesson-btn'),
    lessonSaveStatus: document.getElementById('lesson-save-status'),
    teacherLessonPreview: document.getElementById('teacher-lesson-preview'),
    newSessionModal: document.getElementById('new-session-modal'),
    newSessionForm: document.getElementById('new-session-form'),
    cancelNewSession: document.getElementById('cancel-new-session'),
    answersModal: document.getElementById('answers-modal'),
    answersModalTitle: document.getElementById('answers-modal-title'),
    answersModalBody: document.getElementById('answers-modal-body'),
    closeAnswersModal: document.getElementById('close-answers-modal'),
    imageZoomModal: document.getElementById('image-zoom-modal'),
    zoomModalTitle: document.getElementById('zoom-modal-title'),
    zoomModalImg: document.getElementById('zoom-modal-img'),
    zoomDownloadBtn: document.getElementById('zoom-download-btn'),
    zoomNewtabBtn: document.getElementById('zoom-newtab-btn'),
    closeZoomModal: document.getElementById('close-zoom-modal'),
  };

  let introTimer = null;
  let introRunId = 0;

  function hideIntro() {
    clearTimeout(introTimer);
    document.body.classList.remove('is-intro-active');
    if (els.introOverlay) els.introOverlay.classList.add('is-hidden');
  }

  function showIntro(durationMs = 950, statusMessage = 'در حال آماده‌سازی پنل مدیریت...') {
    document.body.classList.add('is-intro-active');
    if (!els.introOverlay) return Promise.resolve();
    const runId = ++introRunId;
    if (els.introStatusText) {
      els.introStatusText.textContent = statusMessage;
    }
    els.introOverlay.classList.remove('is-hidden');

    const introCard = els.introOverlay.querySelector('.intro-card');
    if (introCard) {
      introCard.style.animation = 'none';
      void introCard.offsetWidth;
      introCard.style.animation = 'introPop 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards';
    }

    if (els.introLoaderFill) {
      els.introLoaderFill.style.transition = 'none';
      els.introLoaderFill.style.width = '0%';
      void els.introLoaderFill.offsetWidth;
      requestAnimationFrame(() => {
        if (runId !== introRunId || !els.introLoaderFill) return;
        els.introLoaderFill.style.transition = `width ${durationMs}ms linear`;
        els.introLoaderFill.style.width = '100%';
      });
    }

    clearTimeout(introTimer);
    return new Promise((resolve) => {
      introTimer = setTimeout(() => {
        resolve();
      }, durationMs + 30);
    });
  }

  function normalizePersian(str) {
    return String(str || '')
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toPersianDigits(value) {
    return String(value ?? '').replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
  }

  function toAsciiDigits(value) {
    return String(value ?? '')
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  }

  function normalizeNumberString(value) {
    return toAsciiDigits(value).replace(/[٫,\/]/g, '.').trim();
  }

  function formatBytes(bytes) {
    if (!bytes) return '۰ کیلوبایت';
    if (bytes >= 1024 * 1024) return `${toPersianDigits((bytes / (1024 * 1024)).toFixed(2))} مگابایت`;
    return `${toPersianDigits(Math.max(1, Math.round(bytes / 1024)))} کیلوبایت`;
  }

  function toPersianError(err, res, fallback = 'خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.') {
    if (err && typeof err === 'string') {
      const trimmed = err.trim();
      if (trimmed && /[\u0600-\u06FF]/.test(trimmed)) return trimmed;
    }
    const rawMsg = err && typeof err === 'object' && err.message ? String(err.message) : '';
    if (rawMsg && /[\u0600-\u06FF]/.test(rawMsg)) return rawMsg;

    const lower = rawMsg.toLowerCase();
    if (
      lower.includes('failed to fetch') ||
      lower.includes('networkerror') ||
      lower.includes('network error') ||
      lower.includes('load failed') ||
      lower.includes('fetch') ||
      lower.includes('err_internet') ||
      lower.includes('timeout') ||
      lower.includes('abort')
    ) {
      return 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کرده و دوباره تلاش کنید.';
    }
    if (lower.includes('json') || lower.includes('unexpected token')) {
      return 'پاسخ دریافتی از سرور معتبر نبود. لطفاً صفحه را بازآوری کرده و دوباره تلاش کنید.';
    }

    if (res && typeof res.status === 'number') {
      if (res.status === 400) return 'اطلاعات واردشده معتبر نیست. لطفاً مقادیر را بررسی کنید.';
      if (res.status === 401) return 'نشست کاربری شما منقضی شده است. لطفاً دوباره وارد شوید.';
      if (res.status === 403) return 'شما دسترسی لازم برای انجام این عملیات را ندارید.';
      if (res.status === 404) return 'مورد درخواستی یافت نشد.';
      if (res.status === 408) return 'پاسخ‌گویی سرور بیش از حد طول کشید. لطفاً دوباره تلاش کنید.';
      if (res.status === 413) return 'حجم فایل ارسالی بیش از حد مجاز است.';
      if (res.status === 429) return 'تعداد درخواست‌ها زیاد است. لطفاً چند لحظه صبر کنید و دوباره تلاش کنید.';
      if (res.status >= 500) return 'خطای داخلی سرور رخ داد. لطفاً چند لحظه بعد دوباره تلاش کنید.';
    }
    return fallback;
  }

  window.__madarTeacherPersianError = toPersianError;

  function showDashboardError(message) {
    const banner = document.getElementById('teacher-dashboard-error');
    if (!banner) return;
    if (!message) {
      banner.classList.add('hidden');
      banner.textContent = '';
      return;
    }
    banner.textContent = message;
    banner.classList.remove('hidden');
  }

  window.__madarTeacherDashboardError = showDashboardError;

  // =========================================================================
  // Pure-Code SVG Geometry Diagram Renderer
  // =========================================================================
  function svgWrap(w, h, inner) {
    return `<div class="diagram-box" dir="ltr"><svg viewBox="0 0 ${w} ${h}" class="geometry-svg" role="img" aria-label="شکل هندسی">${inner}</svg></div>`;
  }

  function svgText(x, y, text, opts = {}) {
    const fill = opts.fill || '#f8fafc';
    const size = opts.size || 11.5;
    const weight = opts.weight || '700';
    const anchor = opts.anchor || 'middle';
    const baseline = opts.baseline || 'middle';
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="${baseline}" font-family="Vazirmatn, Tahoma, sans-serif">${escapeHtml(text)}</text>`;
  }

  function svgPolar(cx, cy, r, deg) {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
  }

  function svgArcPath(cx, cy, r, deg1, deg2) {
    const p1 = svgPolar(cx, cy, r, deg1);
    const p2 = svgPolar(cx, cy, r, deg2);
    const diff = ((deg2 - deg1) % 360 + 360) % 360;
    const largeArc = diff > 180 ? 1 : 0;
    return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${largeArc} 0 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  function svgTickMarks(x1, y1, x2, y2, count, color = '#34d399') {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    let out = '';
    const spacing = 4.2;
    const startOffset = -((count - 1) * spacing) / 2;
    for (let i = 0; i < count; i++) {
      const off = startOffset + i * spacing;
      const cx = mx + ux * off;
      const cy = my + uy * off;
      out += `<line x1="${(cx - nx * 5.5).toFixed(1)}" y1="${(cy - ny * 5.5).toFixed(1)}" x2="${(cx + nx * 5.5).toFixed(1)}" y2="${(cy + ny * 5.5).toFixed(1)}" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/>`;
    }
    return out;
  }

  function svgBrace(x1, x2, y, side, label, highlight = false) {
    const dir = side === 'top' ? -1 : 1;
    const color = highlight ? '#fbbf24' : '#38bdf8';
    const textFill = highlight ? '#fde047' : '#e0f2fe';
    const yTip = y;
    const yMid = y + dir * 7;
    const xm = (x1 + x2) / 2;
    const path = `M ${x1.toFixed(1)} ${yTip} L ${x1.toFixed(1)} ${yMid} L ${x2.toFixed(1)} ${yMid} L ${x2.toFixed(1)} ${yTip}`;
    return (
      `<path d="${path}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>` +
      svgText(xm, yMid + dir * 11, label, { fill: textFill, size: 11, weight: '800' })
    );
  }

  function svgSmallTriangle(points, stroke = '#fbbf24', fill = 'rgba(251,191,36,0.14)', dashed = false) {
    const pts = points.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    return `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"${dashed ? ' stroke-dasharray="4 3"' : ''}/>`;
  }

  function renderGeometryDiagram(spec) {
    if (!spec || typeof spec !== 'object' || !spec.kind) return '';
    const W = 320;
    const H = 166;
    let body = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="11" fill="#0f172a" stroke="rgba(79,70,229,0.28)"/>`;

    switch (spec.kind) {
      case 'segment': {
        const pts = Array.isArray(spec.points) && spec.points.length >= 2 ? spec.points : ['A', 'C', 'D', 'B'];
        const xStart = 36;
        const xEnd = 284;
        const y = 78;
        const pos = pts.length === 4 ? [0, 0.28, 0.72, 1] : pts.map((_, i) => i / (pts.length - 1));
        const pxMap = {};
        body += `<line x1="${xStart - 12}" y1="${y}" x2="${xEnd + 12}" y2="${y}" stroke="rgba(251,191,36,0.35)" stroke-width="1.5"/>`;
        body += `<line x1="${xStart}" y1="${y}" x2="${xEnd}" y2="${y}" stroke="#fbbf24" stroke-width="2.6"/>`;
        pts.forEach((name, i) => {
          const x = xStart + pos[i] * (xEnd - xStart);
          pxMap[name] = x;
          body += `<circle cx="${x.toFixed(1)}" cy="${y}" r="4.2" fill="#fbbf24" stroke="#090b12" stroke-width="1.5"/>`;
          body += svgText(x, y - 14, name, { fill: '#fef3c7', size: 12 });
        });
        if (spec.totalLabel) {
          body += svgBrace(xStart, xEnd, 48, 'top', spec.totalLabel, true);
        }
        (spec.segments || []).forEach((seg) => {
          const x1 = pxMap[seg.from];
          const x2 = pxMap[seg.to];
          if (x1 === undefined || x2 === undefined) return;
          const isAsk = String(seg.label).includes('؟');
          body += svgBrace(x1 + 3, x2 - 3, 92, 'bottom', seg.label, isAsk);
        });
        return svgWrap(W, H, body);
      }

      case 'midpoint': {
        const pts = Array.isArray(spec.points) ? spec.points : ['A', 'M', 'N', 'B'];
        const positions = Array.isArray(spec.positions) && spec.positions.length === pts.length
          ? spec.positions
          : pts.map((_, i) => i / Math.max(1, pts.length - 1));
        const xStart = 32;
        const xEnd = 288;
        const y = 84;
        const pxMap = {};
        const idxMap = {};
        body += `<line x1="${xStart}" y1="${y}" x2="${xEnd}" y2="${y}" stroke="#fbbf24" stroke-width="2.5"/>`;
        pts.forEach((name, i) => {
          const x = xStart + positions[i] * (xEnd - xStart);
          pxMap[name] = x;
          idxMap[name] = i;
          body += `<circle cx="${x.toFixed(1)}" cy="${y}" r="4" fill="#fbbf24" stroke="#090b12" stroke-width="1.4"/>`;
          body += svgText(x, y - 13, name, { fill: '#fef3c7', size: 11.5 });
        });
        (spec.ticks || []).forEach((t) => {
          const x1 = pxMap[t.from];
          const x2 = pxMap[t.to];
          if (x1 === undefined || x2 === undefined) return;
          if (Math.abs(idxMap[t.from] - idxMap[t.to]) === 1) {
            body += svgTickMarks(x1, y, x2, y, t.count || 1, '#34d399');
          }
        });
        const usedIntervals = { top: [], bottom: [] };
        (spec.braces || []).forEach((b) => {
          const x1 = pxMap[b.from];
          const x2 = pxMap[b.to];
          if (x1 === undefined || x2 === undefined) return;
          const side = b.side === 'top' ? 'top' : 'bottom';
          const lo = Math.min(x1, x2);
          const hi = Math.max(x1, x2);
          let tier = 0;
          while (
            usedIntervals[side].some(
              (iv) => iv.tier === tier && !(hi <= iv.lo + 4 || lo >= iv.hi - 4)
            )
          ) {
            tier++;
          }
          usedIntervals[side].push({ lo, hi, tier });
          const baseY = side === 'top' ? 54 - tier * 24 : 96 + tier * 24;
          body += svgBrace(lo + 2, hi - 2, baseY, side, b.label, Boolean(b.highlight));
        });
        return svgWrap(W, H, body);
      }

      case 'triangle_ineq': {
        const v = spec.vertices || ['A', 'B', 'C'];
        const s = spec.sides || {};
        const A = [138, 30];
        const B = [56, 130];
        const C = [264, 130];
        body += svgSmallTriangle([A, B, C]);
        body += svgText(A[0], A[1] - 13, v[0] || 'A', { fill: '#fef3c7', size: 12 });
        body += svgText(B[0] - 14, B[1] + 8, v[1] || 'B', { fill: '#fef3c7', size: 12 });
        body += svgText(C[0] + 14, C[1] + 8, v[2] || 'C', { fill: '#fef3c7', size: 12 });
        if (s.AB) body += svgText(84, 74, s.AB, { fill: '#34d399', size: 12 });
        if (s.BC) body += svgText(160, 146, s.BC, { fill: '#38bdf8', size: 12 });
        if (s.AC) body += svgText(214, 74, s.AC, { fill: String(s.AC).includes('؟') ? '#fbbf24' : '#34d399', size: 13 });
        return svgWrap(W, H, body);
      }

      case 'line_points': {
        const count = Number(spec.count || 4);
        const mode = spec.mode === 'rays' ? 'rays' : 'segments';
        const y = 84;
        body += `<line x1="22" y1="${y}" x2="298" y2="${y}" stroke="#fbbf24" stroke-width="2.2"/>`;
        body += `<polygon points="16,${y} 26,${y - 5} 26,${y + 5}" fill="#fbbf24"/>`;
        body += `<polygon points="304,${y} 294,${y - 5} 294,${y + 5}" fill="#fbbf24"/>`;
        const shown = count > 8 ? 6 : Math.max(2, count);
        const xs = [];
        for (let i = 0; i < shown; i++) {
          const x = 52 + (i / (shown - 1)) * 216;
          xs.push(x);
          if (count > 8 && i === 3) {
            body += svgText(x, y - 14, '...', { fill: '#fde68a', size: 13 });
          } else {
            body += `<circle cx="${x.toFixed(1)}" cy="${y}" r="4.3" fill="#fbbf24" stroke="#090b12" stroke-width="1.5"/>`;
          }
        }
        if (mode === 'rays') {
          const rx = xs[1] || 110;
          body += `<line x1="${rx}" y1="${y - 24}" x2="${rx - 52}" y2="${y - 24}" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3"/>`;
          body += `<polygon points="${rx - 56},${y - 24} ${rx - 47},${y - 28} ${rx - 47},${y - 20}" fill="#38bdf8"/>`;
          body += `<line x1="${rx}" y1="${y - 24}" x2="${rx + 52}" y2="${y - 24}" stroke="#34d399" stroke-width="2" stroke-dasharray="4 3"/>`;
          body += `<polygon points="${rx + 56},${y - 24} ${rx + 47},${y - 28} ${rx + 47},${y - 20}" fill="#34d399"/>`;
          body += `<circle cx="${rx}" cy="${y - 24}" r="3.5" fill="#fef3c7"/>`;
        } else {
          for (let i = 0; i < Math.min(3, xs.length - 1); i++) {
            const x1 = xs[0];
            const x2 = xs[i + 1];
            const r = (x2 - x1) / 2;
            body += `<path d="M ${x1.toFixed(1)} ${y - 6} A ${r.toFixed(1)} ${(16 + i * 9)} 0 0 1 ${x2.toFixed(1)} ${y - 6}" fill="none" stroke="#38bdf8" stroke-width="1.4" stroke-dasharray="4 3"/>`;
          }
        }
        body += svgText(160, 130, `${toPersianDigits(count)} نقطه متمایز روی خط`, { fill: '#e0f2fe', size: 11.5 });
        return svgWrap(W, H, body);
      }

      case 'clock': {
        const cx = 160;
        const cy = 83;
        const R = 60;
        const h = Number(spec.hour || 3) % 12;
        body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#111422" stroke="#fbbf24" stroke-width="2.4"/>`;
        for (let i = 0; i < 12; i++) {
          const deg = 90 - i * 30;
          const p1 = svgPolar(cx, cy, R - 7, deg);
          const p2 = svgPolar(cx, cy, R - 2, deg);
          body += `<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="#9ca3af" stroke-width="${i % 3 === 0 ? 2.2 : 1.2}"/>`;
        }
        body += svgText(cx, cy - R + 15, '۱۲', { fill: '#fde68a', size: 11 });
        body += svgText(cx + R - 14, cy + 1, '۳', { fill: '#fde68a', size: 11 });
        body += svgText(cx, cy + R - 13, '۶', { fill: '#fde68a', size: 11 });
        body += svgText(cx - R + 14, cy + 1, '۹', { fill: '#fde68a', size: 11 });
        const hDeg = 90 - h * 30;
        const mDeg = 90;
        if (spec.showArc !== false && h !== 0) {
          const arcR = 24;
          let d1 = hDeg;
          let d2 = mDeg;
          if (h > 6) {
            d1 = mDeg;
            d2 = hDeg < 0 ? hDeg + 360 : hDeg;
          }
          const normDiff = ((d2 - d1) % 360 + 360) % 360;
          const midDeg = d1 + normDiff / 2;
          const pMid = svgPolar(cx, cy, arcR + 12, midDeg);
          body += `<path d="${svgArcPath(cx, cy, arcR, d1, d2)}" fill="none" stroke="#34d399" stroke-width="2.4"/>`;
          body += svgText(pMid.x, pMid.y, '؟', { fill: '#34d399', size: 12 });
        }
        const mTip = svgPolar(cx, cy, 44, mDeg);
        const hTip = svgPolar(cx, cy, 31, hDeg);
        body += `<line x1="${cx}" y1="${cy}" x2="${mTip.x.toFixed(1)}" y2="${mTip.y.toFixed(1)}" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>`;
        body += `<line x1="${cx}" y1="${cy}" x2="${hTip.x.toFixed(1)}" y2="${hTip.y.toFixed(1)}" stroke="#fbbf24" stroke-width="3.4" stroke-linecap="round"/>`;
        body += `<circle cx="${cx}" cy="${cy}" r="3.6" fill="#fef3c7"/>`;
        return svgWrap(W, H, body);
      }

      case 'angles_rays': {
        const rays = Array.isArray(spec.rays) ? spec.rays : [0, 45, 90];
        const labels = Array.isArray(spec.labels) ? spec.labels : [];
        const maxDeg = Math.max(...rays);
        const ox = maxDeg <= 95 ? 92 : 160;
        const oy = 136;
        const rayLen = 96;
        if (spec.rightAngle) {
          body += `<polyline points="${ox + 14},${oy} ${ox + 14},${oy - 14} ${ox},${oy - 14}" fill="none" stroke="#38bdf8" stroke-width="1.6"/>`;
        }
        if (Array.isArray(spec.rightBrackets)) {
          spec.rightBrackets.forEach((pair, idx) => {
            const rB = 26 + idx * 14;
            const col = idx === 0 ? '#38bdf8' : '#f472b6';
            body += `<path d="${svgArcPath(ox, oy, rB, pair[0], pair[1])}" fill="none" stroke="${col}" stroke-width="1.8" stroke-dasharray="4 2"/>`;
            const mid = svgPolar(ox, oy, rB + 9, (pair[0] + pair[1]) / 2);
            body += svgText(mid.x, mid.y, '۹۰°', { fill: col, size: 10 });
          });
        }
        if (spec.givenArc) {
          const rG = 35;
          body += `<path d="${svgArcPath(ox, oy, rG, spec.givenArc.from, spec.givenArc.to)}" fill="none" stroke="#34d399" stroke-width="2.4"/>`;
          const mid = svgPolar(ox, oy, rG + 12, (spec.givenArc.from + spec.givenArc.to) / 2);
          body += svgText(mid.x, mid.y, spec.givenArc.label, { fill: '#34d399', size: 11 });
        }
        if (spec.askArc) {
          const rA = spec.givenArc ? 56 : 36;
          body += `<path d="${svgArcPath(ox, oy, rA, spec.askArc.from, spec.askArc.to)}" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-dasharray="4 3"/>`;
          const mid = svgPolar(ox, oy, rA + 12, (spec.askArc.from + spec.askArc.to) / 2);
          body += svgText(mid.x, mid.y, spec.askArc.label, { fill: '#fde047', size: 11.5 });
        }
        if (spec.bisector && rays.length >= 3) {
          [(rays[0] + rays[1]) / 2, (rays[1] + rays[2]) / 2].forEach((mDeg) => {
            const p1 = svgPolar(ox, oy, 46, mDeg);
            const p2 = svgPolar(ox, oy, 54, mDeg);
            body += `<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="#34d399" stroke-width="2"/>`;
          });
        }
        rays.forEach((deg, idx) => {
          const tip = svgPolar(ox, oy, rayLen, deg);
          const lblPos = svgPolar(ox, oy, rayLen + 14, deg);
          body += `<line x1="${ox}" y1="${oy}" x2="${tip.x.toFixed(1)}" y2="${tip.y.toFixed(1)}" stroke="#fbbf24" stroke-width="2.3" stroke-linecap="round"/>`;
          body += `<circle cx="${tip.x.toFixed(1)}" cy="${tip.y.toFixed(1)}" r="2.6" fill="#fbbf24"/>`;
          if (labels[idx]) {
            body += svgText(lblPos.x, lblPos.y, labels[idx], { fill: '#fef3c7', size: 12 });
          }
        });
        body += `<circle cx="${ox}" cy="${oy}" r="4" fill="#fbbf24" stroke="#090b12" stroke-width="1.4"/>`;
        body += svgText(ox, oy + 14, spec.vertex || 'O', { fill: '#fef3c7', size: 12 });
        return svgWrap(W, H, body);
      }

      case 'angles_crossing': {
        const cx = 160;
        const cy = 84;
        const ang = Math.max(28, Math.min(152, Number(spec.angle1 || 50)));
        const L = 98;
        const labels = spec.labels || ['O₁', 'O₂', 'O₃', 'O₄'];
        const p2a = svgPolar(cx, cy, L, ang);
        const p2b = svgPolar(cx, cy, L, ang + 180);
        body += `<line x1="${cx - L}" y1="${cy}" x2="${cx + L}" y2="${cy}" stroke="#fbbf24" stroke-width="2.3"/>`;
        body += `<line x1="${p2b.x.toFixed(1)}" y1="${p2b.y.toFixed(1)}" x2="${p2a.x.toFixed(1)}" y2="${p2a.y.toFixed(1)}" stroke="#fbbf24" stroke-width="2.3"/>`;
        body += `<path d="${svgArcPath(cx, cy, 28, 0, ang)}" fill="none" stroke="#34d399" stroke-width="2.4"/>`;
        const sectorMids = [ang / 2, (ang + 180) / 2, 180 + ang / 2, (180 + ang + 360) / 2];
        sectorMids.forEach((mDeg, idx) => {
          const p = svgPolar(cx, cy, idx === 0 ? 52 : 44, mDeg);
          const lbl = idx === 0 && spec.givenLabel ? `${labels[idx]} (${spec.givenLabel})` : labels[idx];
          body += svgText(p.x, p.y, lbl, { fill: idx === 0 ? '#34d399' : '#fde68a', size: idx === 0 ? 10.5 : 11.5 });
        });
        body += `<circle cx="${cx}" cy="${cy}" r="3.8" fill="#fbbf24" stroke="#090b12" stroke-width="1.4"/>`;
        body += svgText(cx + 12, cy + 12, spec.vertex || 'O', { fill: '#9ca3af', size: 10.5 });
        return svgWrap(W, H, body);
      }

      case 'triangle_ext': {
        const v = spec.vertices || ['A', 'B', 'C'];
        const a = spec.angles || {};
        const A = [118, 30];
        const B = [52, 130];
        const C = [212, 130];
        body += svgSmallTriangle([A, B, C]);
        if (spec.showExt) {
          body += `<line x1="${C[0]}" y1="${C[1]}" x2="294" y2="${C[1]}" stroke="#38bdf8" stroke-width="2.2"/>`;
          body += `<polygon points="298,${C[1]} 289,${C[1] - 4} 289,${C[1] + 4}" fill="#38bdf8"/>`;
          body += `<path d="${svgArcPath(C[0], C[1], 24, 0, 128)}" fill="none" stroke="#34d399" stroke-width="2.2"/>`;
          if (a.C_ext) body += svgText(254, 102, a.C_ext, { fill: '#34d399', size: 11.5 });
        }
        if (spec.bisectorTo) {
          const D = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
          body += `<line x1="${B[0]}" y1="${B[1]}" x2="${D[0].toFixed(1)}" y2="${D[1].toFixed(1)}" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="5 3"/>`;
          body += `<circle cx="${D[0].toFixed(1)}" cy="${D[1].toFixed(1)}" r="3.4" fill="#38bdf8"/>`;
          body += svgText(D[0] + 12, D[1] - 6, spec.bisectorTo, { fill: '#e0f2fe', size: 11.5 });
        }
        body += svgText(A[0], A[1] - 13, v[0] || 'A', { fill: '#fef3c7', size: 12 });
        body += svgText(B[0] - 14, B[1] + 7, v[1] || 'B', { fill: '#fef3c7', size: 12 });
        body += svgText(C[0] - 3, C[1] + 15, v[2] || 'C', { fill: '#fef3c7', size: 12 });
        if (a.A) body += svgText(A[0] + 2, A[1] + 24, a.A, { fill: '#fde68a', size: 11 });
        if (a.B) body += svgText(B[0] + 26, B[1] - 11, a.B, { fill: String(a.B).includes('؟') ? '#fbbf24' : '#fde68a', size: 11.5 });
        if (a.C) body += svgText(C[0] - 25, C[1] - 11, a.C, { fill: String(a.C).includes('؟') ? '#fbbf24' : '#fde68a', size: 11.5 });
        return svgWrap(W, H, body);
      }

      case 'polygon': {
        const shape = spec.shape || 'regular';
        if (shape === 'concave') {
          const pts = [[86, 36], [234, 36], [234, 130], [160, 88], [86, 130]];
          body += svgSmallTriangle(pts, '#fbbf24', 'rgba(251,191,36,0.12)');
          body += `<path d="${svgArcPath(160, 88, 20, 210, 330)}" fill="none" stroke="#f87171" stroke-width="2.2"/>`;
          body += svgText(160, 68, spec.reflexAngle || '> ۱۸۰°', { fill: '#fca5a5', size: 11 });
          if (spec.sides) body += svgText(160, 146, `${toPersianDigits(spec.sides)}ضلعی مقعر`, { fill: '#e5e7eb', size: 11 });
        } else if (shape === 'rectangle') {
          const x = 84;
          const y = 38;
          const rw = 152;
          const rh = 90;
          body += `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="rgba(251,191,36,0.12)" stroke="#fbbf24" stroke-width="2.2"/>`;
          body += `<polyline points="${x + 12},${y} ${x + 12},${y + 12} ${x},${y + 12}" fill="none" stroke="#38bdf8" stroke-width="1.6"/>`;
          body += `<polyline points="${x + rw - 12},${y + rh} ${x + rw - 12},${y + rh - 12} ${x + rw},${y + rh - 12}" fill="none" stroke="#38bdf8" stroke-width="1.6"/>`;
          body += svgTickMarks(x, y, x + rw, y, 2, '#34d399');
          body += svgTickMarks(x, y + rh, x + rw, y + rh, 2, '#34d399');
          body += svgTickMarks(x, y, x, y + rh, 1, '#f472b6');
          body += svgTickMarks(x + rw, y, x + rw, y + rh, 1, '#f472b6');
          body += svgText(160, 146, 'اضلاع مجاور نابرابر', { fill: '#e5e7eb', size: 11 });
        } else if (shape === 'rhombus') {
          const pts = [[160, 26], [240, 82], [160, 138], [80, 82]];
          body += svgSmallTriangle(pts);
          for (let i = 0; i < 4; i++) {
            const p1 = pts[i];
            const p2 = pts[(i + 1) % 4];
            body += svgTickMarks(p1[0], p1[1], p2[0], p2[1], 1, '#34d399');
          }
          body += `<path d="${svgArcPath(160, 26, 18, 215, 325)}" fill="none" stroke="#38bdf8" stroke-width="2"/>`;
          body += `<path d="${svgArcPath(80, 82, 18, 325, 35)}" fill="none" stroke="#f472b6" stroke-width="2"/>`;
          body += svgText(160, 152, 'زاویه‌های مجاور نابرابر', { fill: '#e5e7eb', size: 11 });
        } else if (shape === 'equilateral_triangle') {
          const pts = [[160, 26], [95, 134], [225, 134]];
          body += svgSmallTriangle(pts);
          body += svgTickMarks(pts[0][0], pts[0][1], pts[1][0], pts[1][1], 1, '#34d399');
          body += svgTickMarks(pts[1][0], pts[1][1], pts[2][0], pts[2][1], 1, '#34d399');
          body += svgTickMarks(pts[2][0], pts[2][1], pts[0][0], pts[0][1], 1, '#34d399');
          const lbl = spec.anglesLabel || '۶۰°';
          body += svgText(160, 56, lbl, { fill: '#fde68a', size: 11 });
          body += svgText(118, 121, lbl, { fill: '#fde68a', size: 11 });
          body += svgText(202, 121, lbl, { fill: '#fde68a', size: 11 });
        } else {
          const n = Math.max(3, Math.min(10, Number(spec.sides || 6)));
          const pts = [];
          for (let i = 0; i < n; i++) {
            const p = svgPolar(160, 82, 54, 90 + (i * 360) / n);
            pts.push([p.x, p.y]);
          }
          body += svgSmallTriangle(pts);
          for (let i = 0; i < n; i++) {
            const p1 = pts[i];
            const p2 = pts[(i + 1) % n];
            body += svgTickMarks(p1[0], p1[1], p2[0], p2[1], 1, '#34d399');
          }
          body += svgText(160, 150, `${toPersianDigits(n)}ضلعی منتظم`, { fill: '#fde68a', size: 11 });
        }
        return svgWrap(W, H, body);
      }

      case 'transform_grid': {
        for (let gx = 20; gx < W; gx += 24) {
          body += `<line x1="${gx}" y1="6" x2="${gx}" y2="${H - 6}" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>`;
        }
        for (let gy = 20; gy < H; gy += 24) {
          body += `<line x1="6" y1="${gy}" x2="${W - 6}" y2="${gy}" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>`;
        }
        const mode = spec.mode || 'translate_xy';
        if (mode === 'translate_reflect') {
          body += svgSmallTriangle([[34, 114], [76, 114], [48, 52]], '#fbbf24');
          body += svgText(52, 132, 'A', { fill: '#fde68a', size: 11 });
          body += `<line x1="84" y1="84" x2="122" y2="84" stroke="#38bdf8" stroke-width="2"/>`;
          body += `<polygon points="126,84 118,80 118,88" fill="#38bdf8"/>`;
          body += svgText(103, 70, `+${toPersianDigits(spec.units || 3)}`, { fill: '#38bdf8', size: 10.5 });
          body += svgSmallTriangle([[134, 114], [176, 114], [148, 52]], '#34d399', 'rgba(52,211,153,0.14)');
          body += svgText(152, 132, 'B', { fill: '#6ee7b7', size: 11 });
          body += `<line x1="198" y1="24" x2="198" y2="142" stroke="#f472b6" stroke-width="2" stroke-dasharray="5 4"/>`;
          body += svgText(198, 16, 'd', { fill: '#f472b6', size: 11 });
          body += svgSmallTriangle([[220, 114], [262, 114], [248, 52]], '#f472b6', 'rgba(244,114,182,0.14)');
          body += svgText(242, 132, 'C', { fill: '#f9a8d4', size: 11 });
        } else if (mode === 'rotate_multi') {
          const cx = 160;
          const cy = 86;
          body += `<circle cx="${cx}" cy="${cy}" r="4.2" fill="#fbbf24"/>`;
          body += svgText(cx, cy + 14, 'O', { fill: '#fef3c7', size: 11.5 });
          body += svgSmallTriangle([[cx + 34, cy - 10], [cx + 76, cy - 10], [cx + 50, cy - 48]], '#fbbf24');
          body += svgText(cx + 55, cy - 58, 'A', { fill: '#fde68a', size: 11 });
          const cw = spec.dir === 'cw';
          body += `<path d="${svgArcPath(cx, cy, 42, cw ? 140 : 40, cw ? 340 : 220)}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="4 3"/>`;
          body += svgText(cx, 24, `${toPersianDigits(spec.count || 2)} × ${toPersianDigits(spec.stepDeg || 90)}°`, { fill: '#38bdf8', size: 11.5 });
        } else if (mode === 'rotate_180_vs_angle') {
          const cx = 160;
          const cy = 84;
          body += `<circle cx="${cx}" cy="${cy}" r="4" fill="#fbbf24"/>`;
          body += svgText(cx, cy, 'O', { fill: '#fef3c7', size: 10.5 });
          body += svgSmallTriangle([[146, 26], [174, 26], [160, 46]], '#fbbf24');
          body += svgSmallTriangle([[146, 142], [174, 142], [160, 122]], '#34d399', 'rgba(52,211,153,0.14)', true);
          body += `<path d="${svgArcPath(cx, cy, 48, 95, 265)}" fill="none" stroke="#38bdf8" stroke-width="2"/>`;
          body += `<path d="${svgArcPath(cx, cy, 48, 275, 85)}" fill="none" stroke="#f472b6" stroke-width="2"/>`;
          body += svgText(78, 84, '۱۸۰°', { fill: '#38bdf8', size: 11.5 });
          body += svgText(242, 84, '۱۸۰°', { fill: '#f472b6', size: 11.5 });
        } else {
          body += svgSmallTriangle([[44, 126], [96, 126], [62, 86]], '#fbbf24');
          body += svgText(64, 142, 'A', { fill: '#fde68a', size: 11 });
          body += `<line x1="98" y1="108" x2="210" y2="108" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>`;
          body += svgText(154, 120, `→ ${toPersianDigits(spec.dx || 3)}`, { fill: '#38bdf8', size: 11 });
          body += `<line x1="210" y1="108" x2="210" y2="54" stroke="#34d399" stroke-width="1.8" stroke-dasharray="4 3"/>`;
          body += svgText(232, 82, `↑ ${toPersianDigits(spec.dy || 2)}`, { fill: '#34d399', size: 11 });
          body += svgSmallTriangle([[196, 62], [248, 62], [214, 22]], '#34d399', 'rgba(52,211,153,0.14)');
          body += svgText(262, 46, 'B', { fill: '#6ee7b7', size: 11 });
        }
        return svgWrap(W, H, body);
      }

      case 'transform_right_triangle': {
        const C = [155, 92];
        const B = [245, 92];
        const A = [155, 34];
        const Ap = [155, 148];
        body += svgSmallTriangle([A, B, C]);
        body += svgSmallTriangle([Ap, B, C], '#38bdf8', 'rgba(56,189,248,0.1)', true);
        body += `<polyline points="${C[0] + 12},${C[1]} ${C[0] + 12},${C[1] - 12} ${C[0]},${C[1] - 12}" fill="none" stroke="#34d399" stroke-width="1.6"/>`;
        body += `<path d="${svgArcPath(C[0], C[1], 32, 115, 210)}" fill="none" stroke="#f472b6" stroke-width="2"/>`;
        body += svgText(104, 72, '۹۰°', { fill: '#f472b6', size: 11 });
        body += svgText(A[0] - 12, A[1], 'A', { fill: '#fef3c7', size: 11.5 });
        body += svgText(Ap[0] - 14, Ap[1], "A'", { fill: '#7dd3fc', size: 11.5 });
        body += svgText(B[0] + 12, B[1], 'B', { fill: '#fef3c7', size: 11.5 });
        body += svgText(C[0] - 12, C[1] + 8, spec.rightAt || 'C', { fill: '#fef3c7', size: 11.5 });
        if (spec.height) body += svgText(138, 63, spec.height, { fill: '#34d399', size: 11 });
        if (spec.base) body += svgText(202, 81, spec.base, { fill: '#34d399', size: 11 });
        return svgWrap(W, H, body);
      }

      case 'congruent_triangles': {
        const t1 = spec.t1 || 'ABC';
        const t2 = spec.t2 || 'DEF';
        const ang = spec.angles1 || ['', '', ''];
        const s1 = spec.sides1 || {};
        const L1 = [[76, 32], [32, 126], [126, 126]];
        const R1 = [[240, 32], [196, 126], [290, 126]];
        body += svgSmallTriangle(L1);
        body += svgSmallTriangle(R1, '#38bdf8', 'rgba(56,189,248,0.12)');
        body += svgText(161, 82, '≅', { fill: '#fbbf24', size: 19, weight: '800' });
        body += svgText(L1[0][0], L1[0][1] - 12, t1[0], { fill: '#fef3c7', size: 11.5 });
        body += svgText(L1[1][0] - 12, L1[1][1] + 6, t1[1], { fill: '#fef3c7', size: 11.5 });
        body += svgText(L1[2][0] + 10, L1[2][1] + 6, t1[2], { fill: '#fef3c7', size: 11.5 });
        body += svgText(R1[0][0], R1[0][1] - 12, t2[0], { fill: '#e0f2fe', size: 11.5 });
        body += svgText(R1[1][0] - 10, R1[1][1] + 6, t2[1], { fill: '#e0f2fe', size: 11.5 });
        body += svgText(R1[2][0] + 12, R1[2][1] + 6, t2[2], { fill: '#e0f2fe', size: 11.5 });
        if (ang[0]) body += svgText(76, 56, ang[0], { fill: '#34d399', size: 10.5 });
        if (ang[1]) body += svgText(55, 114, ang[1], { fill: '#34d399', size: 10.5 });
        if (ang[2]) body += svgText(104, 114, ang[2], { fill: '#fde047', size: 10.5 });
        if (s1.ab) body += svgText(44, 74, s1.ab, { fill: '#fde68a', size: 10.5 });
        if (s1.bc) body += svgText(79, 142, s1.bc, { fill: '#fde68a', size: 10.5 });
        body += svgText(264, 114, '؟', { fill: '#fbbf24', size: 12 });
        body += svgText(243, 142, '؟', { fill: '#38bdf8', size: 11.5 });
        return svgWrap(W, H, body);
      }

      case 'triangle_altitude': {
        const v = spec.vertices || ['A', 'B', 'C'];
        const A = [115, 28];
        const B = [45, 132];
        const C = [275, 132];
        const ptH = [115, 132];
        body += svgSmallTriangle([A, B, C]);
        body += `<line x1="${A[0]}" y1="${A[1]}" x2="${ptH[0]}" y2="${ptH[1]}" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 3"/>`;
        body += `<polyline points="${ptH[0] + 12},${ptH[1]} ${ptH[0] + 12},${ptH[1] - 12} ${ptH[0]},${ptH[1] - 12}" fill="none" stroke="#38bdf8" stroke-width="1.6"/>`;
        body += `<path d="M 106 42 L 119 50 L 128 36" fill="none" stroke="#34d399" stroke-width="1.6"/>`;
        body += svgText(A[0], A[1] - 13, v[0] || 'A', { fill: '#fef3c7', size: 12 });
        body += svgText(B[0] - 13, B[1] + 6, v[1] || 'B', { fill: '#fef3c7', size: 12 });
        body += svgText(C[0] + 13, C[1] + 6, v[2] || 'C', { fill: '#fef3c7', size: 12 });
        body += svgText(ptH[0], ptH[1] + 14, spec.foot || 'H', { fill: '#7dd3fc', size: 11.5 });
        if (spec.angleB) body += svgText(B[0] + 28, B[1] - 11, spec.angleB, { fill: '#34d399', size: 11.5 });
        body += svgText(A[0] - 12, A[1] + 34, '؟', { fill: '#fde047', size: 11.5 });
        body += svgText(C[0] - 32, C[1] - 11, '؟', { fill: '#fde047', size: 11.5 });
        return svgWrap(W, H, body);
      }

      case 'overlap_rulers': {
        body += `<rect x="34" y="42" width="154" height="22" rx="4" fill="rgba(251,191,36,0.16)" stroke="#fbbf24" stroke-width="2"/>`;
        body += svgText(111, 53, spec.rulerLen || '', { fill: '#fef3c7', size: 11.5 });
        body += `<rect x="132" y="72" width="154" height="22" rx="4" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="2"/>`;
        body += svgText(209, 83, spec.rulerLen || '', { fill: '#e0f2fe', size: 11.5 });
        body += `<rect x="132" y="42" width="56" height="52" fill="rgba(16,185,129,0.16)" stroke="#34d399" stroke-width="1.5" stroke-dasharray="4 3"/>`;
        body += svgText(160, 26, `مشترک: ${spec.overlap || ''}`, { fill: '#34d399', size: 11 });
        body += svgBrace(34, 286, 108, 'bottom', spec.ask || '؟', true);
        return svgWrap(W, H, body);
      }

      case 'quad_non_congruent': {
        const s = spec.sides || ['a', 'b', 'c', 'd'];
        const q1 = [[40, 44], [116, 44], [116, 118], [40, 118]];
        const q2 = [[206, 52], [282, 52], [262, 118], [186, 118]];
        body += svgSmallTriangle(q1);
        body += svgSmallTriangle(q2, '#38bdf8', 'rgba(56,189,248,0.12)');
        body += svgText(154, 82, '≢', { fill: '#f87171', size: 20, weight: '800' });
        body += svgText(78, 33, s[0], { fill: '#fde68a', size: 10.5 });
        body += svgText(127, 81, s[1], { fill: '#fde68a', size: 10.5 });
        body += svgText(78, 130, s[2], { fill: '#fde68a', size: 10.5 });
        body += svgText(27, 81, s[3], { fill: '#fde68a', size: 10.5 });
        body += svgText(244, 41, s[0], { fill: '#7dd3fc', size: 10.5 });
        body += svgText(284, 85, s[1], { fill: '#7dd3fc', size: 10.5 });
        body += svgText(224, 130, s[2], { fill: '#7dd3fc', size: 10.5 });
        body += svgText(183, 85, s[3], { fill: '#7dd3fc', size: 10.5 });
        return svgWrap(W, H, body);
      }

      case 'isosceles_midpoints': {
        const v = spec.vertices || ['A', 'B', 'C'];
        const mp = spec.midpoints || ['M', 'N'];
        const A = [160, 26];
        const B = [80, 134];
        const C = [240, 134];
        const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        const N = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
        body += svgSmallTriangle([A, B, C]);
        body += svgTickMarks(A[0], A[1], M[0], M[1], 1, '#34d399');
        body += svgTickMarks(M[0], M[1], B[0], B[1], 1, '#34d399');
        body += svgTickMarks(A[0], A[1], N[0], N[1], 1, '#34d399');
        body += svgTickMarks(N[0], N[1], C[0], C[1], 1, '#34d399');
        body += `<circle cx="${M[0]}" cy="${M[1]}" r="3.6" fill="#38bdf8"/>`;
        body += `<circle cx="${N[0]}" cy="${N[1]}" r="3.6" fill="#38bdf8"/>`;
        body += svgText(A[0], A[1] - 13, v[0] || 'A', { fill: '#fef3c7', size: 12 });
        body += svgText(B[0] - 13, B[1] + 6, v[1] || 'B', { fill: '#fef3c7', size: 12 });
        body += svgText(C[0] + 13, C[1] + 6, v[2] || 'C', { fill: '#fef3c7', size: 12 });
        body += svgText(M[0] - 14, M[1], mp[0] || 'M', { fill: '#7dd3fc', size: 11.5 });
        body += svgText(N[0] + 14, N[1], mp[1] || 'N', { fill: '#7dd3fc', size: 11.5 });
        if (spec.sideLabel) {
          body += svgText(86, 56, spec.sideLabel, { fill: '#fde68a', size: 11 });
          body += svgText(234, 56, spec.sideLabel, { fill: '#fde68a', size: 11 });
        }
        return svgWrap(W, H, body);
      }

      default:
        return '';
    }
  }

  function renderTeacherComparisonTable(table) {
    if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows) || table.rows.length === 0) return '';
    return `
      <div>
        <div class="lesson-section-title">📊 جدول مقایسه و جمع‌بندی</div>
        <div class="lesson-table-wrap">
          <table class="lesson-compare-table">
            <thead><tr>${table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
            <tbody>${table.rows.map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderTeacherVideoCards(videos) {
    if (!Array.isArray(videos) || videos.length === 0) return '';
    return `
      <div class="lesson-videos-grid">
        ${videos
          .map((v) => {
            const uid = String(v.uid || '').trim();
            if (!uid) return '';
            const href = v.url || `https://www.aparat.com/v/${encodeURIComponent(uid)}`;
            return `
              <article class="lesson-video-card" data-video-uid="${escapeHtml(uid)}">
                <div class="lesson-video-meta">
                  ${v.lesson_tag ? `<span class="badge badge-primary">${escapeHtml(v.lesson_tag)}</span>` : ''}
                  ${v.duration ? `<span class="badge badge-neutral">⏱ ${escapeHtml(v.duration)}</span>` : ''}
                </div>
                <h5 class="lesson-video-title">${escapeHtml(v.title || 'ویدئوی آموزشی آپارات')}</h5>
                <div class="lesson-video-actions">
                  <button type="button" class="btn btn-primary btn-sm lesson-video-play-btn" data-video-uid="${escapeHtml(uid)}" data-video-title="${escapeHtml(v.title || 'ویدئوی آموزشی')}">▶ پخش ویدئو همین‌جا</button>
                  <a class="btn btn-outline btn-sm" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">↗ باز کردن در آپارات</a>
                </div>
                <div class="lesson-video-slot" data-video-slot="${escapeHtml(uid)}"></div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderTeacherLessonPreview() {
    if (!els.teacherLessonPreview || !state.currentSession) return;
    const notes = state.currentSession.lesson_notes;
    const audioUrl = state.currentSession.lesson_audio_url || '';

    const audioHtml = audioUrl
      ? `<div class="lesson-audio-box" style="margin-bottom:12px;">
           <strong style="color:#0369a1; font-size:0.88rem;">🎧 ویس فعال کلاس:</strong>
           <audio controls preload="metadata" src="${escapeHtml(audioUrl)}"></audio>
         </div>`
      : '';

    if (!notes || (typeof notes === 'string' && !notes.trim())) {
      els.teacherLessonPreview.innerHTML =
        audioHtml + '<div style="color:var(--muted);">هنوز درسنامه‌ای برای این کلاس ثبت نشده است.</div>';
      return;
    }

    if (typeof notes === 'string') {
      els.teacherLessonPreview.innerHTML =
        audioHtml +
        `<div class="card" style="background:var(--surface-2); margin:0;"><div style="white-space:pre-wrap;">${escapeHtml(notes)}</div></div>`;
      return;
    }

    const lessons = Array.isArray(notes.lessons) ? notes.lessons : [];
    const videos = Array.isArray(notes.videos) ? notes.videos : [];
    const publicPracticeCount = Array.isArray(notes.public_practice) ? notes.public_practice.length : 0;
    const hasOverview = Boolean(notes.overview || videos.length > 0);
    const navTabs = [];
    if (hasOverview) navTabs.push({ id: 'overview', label: 'نمای کلی و ویدئوها' });
    lessons.forEach((l, idx) => {
      navTabs.push({ id: `lesson-${idx}`, label: `درس ${escapeHtml(l.number || toPersianDigits(idx + 1))}` });
    });

    let activeTab = state.previewLessonTab || (hasOverview ? 'overview' : 'lesson-0');
    if (!navTabs.some((t) => t.id === activeTab)) {
      activeTab = navTabs[0] ? navTabs[0].id : 'overview';
    }

    const tabsHtml = navTabs
      .map(
        (t) =>
          `<button type="button" class="lesson-tab-pill ${t.id === activeTab ? 'active' : ''}" data-preview-tab="${t.id}">${t.label}</button>`
      )
      .join('');

    let bodyHtml = '';
    if (activeTab === 'overview') {
      const ov = notes.overview || {};
      const studyTips = Array.isArray(ov.study_tips) ? ov.study_tips : [];
      const glossary = Array.isArray(ov.glossary) ? ov.glossary : [];
      const roadmap = Array.isArray(ov.roadmap) ? ov.roadmap : [];
      const commonTraps = Array.isArray(ov.common_traps) ? ov.common_traps : [];
      const checklist = Array.isArray(ov.exam_checklist) ? ov.exam_checklist : [];
      bodyHtml = `
        <div class="lesson-body">
          ${
            studyTips.length
              ? `<div><div class="lesson-section-title">💡 پیشنهاد مطالعه قدم‌به‌قدم</div><div class="lesson-study-tip-box"><ol style="margin:0; padding-right:18px; display:grid; gap:6px;">${studyTips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ol></div></div>`
              : ''
          }
          ${
            roadmap.length
              ? `<div><div class="lesson-section-title">🗺️ نقشه راه فصل</div><div class="lesson-roadmap-grid">${roadmap.map((r, i) => `<div class="lesson-roadmap-item"><span class="lesson-roadmap-step">گام ${toPersianDigits(i + 1)}</span><div>${escapeHtml(r)}</div></div>`).join('')}</div></div>`
              : ''
          }
          ${
            glossary.length
              ? `<div><div class="lesson-section-title">📚 واژه‌نامه سریع فصل (${toPersianDigits(glossary.length)} اصطلاح)</div><div class="lesson-glossary-grid">${glossary.map((g) => `<div class="lesson-glossary-card"><div class="lesson-glossary-term">${escapeHtml(g.term || '')}</div><div class="lesson-glossary-meaning">${escapeHtml(g.meaning || '')}</div></div>`).join('')}</div></div>`
              : ''
          }
          ${
            commonTraps.length
              ? `<div><div class="lesson-section-title">⚠️ تله‌های رایج امتحانی</div><div class="lesson-traps-grid">${commonTraps.map((tr) => `<div class="lesson-trap-box"><div class="lesson-trap-title">⛔ ${escapeHtml(tr.title || '')}</div>${tr.mistake ? `<div class="lesson-trap-mistake"><strong>اشتباه رایج:</strong> ${escapeHtml(tr.mistake)}</div>` : ''}${tr.correction ? `<div class="lesson-trap-fix"><strong>راه درست:</strong> ${escapeHtml(tr.correction)}</div>` : ''}</div>`).join('')}</div></div>`
              : ''
          }
          ${
            checklist.length
              ? `<div><div class="lesson-section-title">✅ چک‌لیست مرور امتحان</div><ul class="lesson-concepts-list">${checklist.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul></div>`
              : ''
          }
          ${
            videos.length
              ? `<div><div class="lesson-section-title">🎬 ویدئوهای آپارات فصل</div>${renderTeacherVideoCards(videos)}</div>`
              : ''
          }
        </div>
      `;
    } else if (activeTab.startsWith('lesson-')) {
      const idx = Number(activeTab.slice('lesson-'.length));
      const current = lessons[idx] || null;
      if (current) {
        const examples = Array.isArray(current.examples) && current.examples.length > 0
          ? current.examples
          : current.example
          ? [current.example]
          : [];
        const traps = Array.isArray(current.traps) ? current.traps : [];
        const uidSet = new Set(Array.isArray(current.video_uids) ? current.video_uids : []);
        const matchedVideos = videos.filter((v) => uidSet.has(v.uid));
        const labLabels = {
          triangle_ineq: 'آزمایشگاه نامساوی مثلث (در صفحه دانش‌آموز فعال است)',
          angle_clock: 'آزمایشگاه ساعت و زاویه (در صفحه دانش‌آموز فعال است)',
          transforms: 'آزمایشگاه تبدیلات هندسی (در صفحه دانش‌آموز فعال است)',
        };

        bodyHtml = `
          <div class="lesson-body">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <strong style="color:var(--gold);">${escapeHtml(current.title || '')}</strong>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${current.pages ? `<span class="badge badge-neutral">${escapeHtml(current.pages)}</span>` : ''}
                ${current.lab && labLabels[current.lab] ? `<span class="badge badge-primary">🔬 ${labLabels[current.lab]}</span>` : ''}
              </div>
            </div>
            ${current.summary ? `<p class="lesson-summary-text">${escapeHtml(current.summary)}</p>` : ''}
            ${
              (current.concepts || []).length > 0
                ? `<ul class="lesson-concepts-list">${current.concepts.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}</ul>`
                : ''
            }
            ${
              (current.formulas || []).length > 0
                ? `<div class="lesson-formulas-grid">${current.formulas.map((f) => `<div class="lesson-formula-pill">${escapeHtml(f)}</div>`).join('')}</div>`
                : ''
            }
            ${renderTeacherComparisonTable(current.comparison_table)}
            ${
              traps.length > 0
                ? `<div><div class="lesson-section-title">⚠️ تله‌های درس</div><div class="lesson-traps-grid">${traps.map((t) => `<div class="lesson-trap-box">⛔ ${escapeHtml(t)}</div>`).join('')}</div></div>`
                : ''
            }
            ${
              examples.length > 0
                ? `<div class="lesson-examples-grid">${examples.map((ex, eIdx) => `<div class="lesson-example-card"><strong style="color:var(--emerald);">${escapeHtml(ex.title || `مثال حل‌شده ${toPersianDigits(eIdx + 1)}`)}</strong><div style="color:var(--text);">${escapeHtml(ex.problem || '')}</div>${ex.diagram ? renderGeometryDiagram(ex.diagram) : ''}<ol class="lesson-example-steps">${(ex.steps || []).map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ol>${ex.answer ? `<div><span class="badge badge-primary">پاسخ: ${escapeHtml(ex.answer)}</span></div>` : ''}</div>`).join('')}</div>`
                : ''
            }
            ${
              matchedVideos.length > 0
                ? `<div><div class="lesson-section-title">🎬 ویدئوهای مرتبط</div>${renderTeacherVideoCards(matchedVideos)}</div>`
                : ''
            }
          </div>
        `;
      }
    }

    els.teacherLessonPreview.innerHTML = `
      <div class="card lesson-module-card" style="margin:0;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <h4 style="margin:0; color:var(--gold);">${escapeHtml(notes.title || 'درسنامه')}</h4>
          ${publicPracticeCount > 0 ? `<span class="badge badge-success">${toPersianDigits(publicPracticeCount)} تمرین همگانی فعال</span>` : ''}
        </div>
        ${notes.subtitle ? `<p class="lesson-header-sub">${escapeHtml(notes.subtitle)}</p>` : ''}
        ${audioHtml}
        <div class="lesson-tabs-row">${tabsHtml}</div>
        ${bodyHtml}
      </div>
    `;
  }

  function renderTeacherAudioPanel(audioUrl) {
    if (els.teacherAudioPreview) {
      els.teacherAudioPreview.innerHTML = audioUrl
        ? `<audio controls preload="metadata" src="${escapeHtml(audioUrl)}" style="width:100%; height:38px;"></audio>`
        : '<span style="color:var(--muted); font-size:0.84rem;">هنوز ویس آموزشی برای این کلاس بارگذاری نشده است.</span>';
    }
    if (els.clearAudioBtn) {
      els.clearAudioBtn.classList.toggle('hidden', !audioUrl);
    }
  }

  function getQuestionCorrectParts(q) {
    let optionLabel = '';
    let optionText = '';
    if (q.type === 'mcq' && q.correct_option !== null && q.correct_option !== undefined) {
      optionLabel = `گزینه ${toPersianDigits(q.correct_option + 1)}`;
      const rawOpt = (q.options || [])[q.correct_option];
      if (rawOpt !== undefined) {
        optionText = String(rawOpt).trim();
      }
    }
    const solution = q.correct_answer ? String(q.correct_answer).trim() : '';
    return { optionLabel, optionText, solution };
  }

  function getQuestionCorrectSummary(q) {
    const { optionLabel, optionText, solution } = getQuestionCorrectParts(q);
    const parts = [];
    if (optionLabel) {
      parts.push(
        optionText ? `گزینه درست: ${optionLabel} — ${optionText}` : `گزینه درست: ${optionLabel}`
      );
    }
    if (solution) {
      parts.push(solution);
    }
    return parts.join('\n');
  }

  function renderTeacherAnswerKeyMini(q) {
    const { optionLabel, optionText, solution } = getQuestionCorrectParts(q);
    if (!optionLabel && !solution) return '';

    const optionHtml = optionLabel
      ? `<div class="teacher-key-correct-line">
           <span class="teacher-key-label">گزینه درست:</span>
           <span class="teacher-key-highlight">${escapeHtml(optionLabel)}${optionText ? ` — ${escapeHtml(optionText)}` : ''}</span>
         </div>`
      : '';

    const solutionHtml = solution
      ? `<div class="teacher-key-solution">
           <span class="teacher-key-sol-label">${q.type === 'mcq' ? 'راه‌حل:' : 'کلید معلم:'}</span>
           <span class="teacher-key-sol-text">${escapeHtml(solution)}</span>
         </div>`
      : '';

    return `<div class="teacher-answer-key-mini">${optionHtml}${solutionHtml}</div>`;
  }

  function openImageZoom(url, title) {
    if (!els.imageZoomModal) return;
    els.zoomModalTitle.textContent = title || 'پیش‌نمایش برگه پاسخ';
    els.zoomModalImg.src = url;
    els.zoomDownloadBtn.href = url;
    els.zoomNewtabBtn.href = url;
    els.imageZoomModal.classList.remove('hidden');
  }

  function closeImageZoom() {
    if (!els.imageZoomModal) return;
    els.imageZoomModal.classList.add('hidden');
    els.zoomModalImg.src = '';
  }

  async function checkAuth() {
    try {
      const res = await fetch('/api/teacher/me', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.authenticated) {
        els.loginView.classList.add('hidden');
        els.dashboardView.classList.remove('hidden');
        els.logoutBtn.classList.remove('hidden');
        showDashboardError('');
        if (typeof window.__madarTeacherOnAuthChange === 'function') {
          window.__madarTeacherOnAuthChange(true, data.teacher || null);
        }
        await loadOverview();
        startAutoRefresh();
      } else {
        els.loginView.classList.remove('hidden');
        els.dashboardView.classList.add('hidden');
        els.logoutBtn.classList.add('hidden');
        stopAutoRefresh();
        if (typeof window.__madarTeacherOnAuthChange === 'function') {
          window.__madarTeacherOnAuthChange(false, null);
        }
      }
    } catch (err) {
      els.loginView.classList.remove('hidden');
      els.dashboardView.classList.add('hidden');
      els.logoutBtn.classList.add('hidden');
      stopAutoRefresh();
      if (typeof window.__madarTeacherOnAuthChange === 'function') {
        window.__madarTeacherOnAuthChange(false, null);
      }
      if (els.loginError) {
        els.loginError.textContent = toPersianError(err, null, 'ارتباط با سرور برای بررسی ورود برقرار نشد.');
        els.loginError.classList.remove('hidden');
      }
    }
  }

  function startAutoRefresh() {
    stopAutoRefresh();
    state.refreshTimer = setInterval(() => {
      if (els.autoRefreshChk.checked && !els.dashboardView.classList.contains('hidden')) {
        loadOverview();
      }
    }, 10000);
  }

  function stopAutoRefresh() {
    clearInterval(state.refreshTimer);
  }

  async function loadOverview() {
    try {
      const q = state.selectedSessionId ? `?sessionId=${state.selectedSessionId}` : '';
      const res = await fetch(`/api/teacher/overview${q}`, { cache: 'no-store' });
      if (res.status === 401) {
        return checkAuth();
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showDashboardError(toPersianError(data.error, res, 'خطا در بارگذاری اطلاعات کلاس‌ها.'));
        return;
      }
      showDashboardError('');
      state.schools = data.schools || [];
      state.mySchoolSlugs = Array.isArray(data.my_school_slugs) ? data.my_school_slugs : [];
      state.isSuperAdmin = Boolean(data.is_super_admin);
      state.sessions = data.sessions || [];
      state.currentSession = data.currentSession || null;
      state.students = data.students || [];
      state.questions = data.questions || [];
      if (state.currentSession) {
        state.selectedSessionId = state.currentSession.id;
      }
      renderAll();
    } catch (err) {
      showDashboardError(toPersianError(err, null, 'ارتباط با سرور برای دریافت اطلاعات کلاس‌ها برقرار نشد.'));
    }
  }

  function syncLessonEditorFromSession() {
    if (!state.currentSession) return;
    if (state.loadedLessonSessionId === state.currentSession.id) return;
    state.loadedLessonSessionId = state.currentSession.id;
    state.previewLessonTab = 'overview';

    if (els.lessonNotesEditor) {
      const notes = state.currentSession.lesson_notes;
      if (notes && typeof notes === 'object') {
        els.lessonNotesEditor.value = JSON.stringify(notes, null, 2);
      } else {
        els.lessonNotesEditor.value = state.currentSession.lesson_notes_raw || '';
      }
    }
    if (els.lessonAudioUrlInput) {
      els.lessonAudioUrlInput.value = state.currentSession.lesson_audio_url || '';
    }
    renderTeacherAudioPanel(state.currentSession.lesson_audio_url || '');
    renderTeacherLessonPreview();
  }

  function formatClassLabel(classCode, grade) {
    if (classCode === 'YB-701') return 'پایه هفتم';
    if (classCode === 'YB-801') return 'پایه هشتم';
    if (classCode === 'YB-901') return 'پایه نهم';
    if (/^\d+$/.test(String(classCode || ''))) return `کلاس ${toPersianDigits(classCode)}`;
    return grade ? `پایه ${toPersianDigits(grade)} (${toPersianDigits(classCode)})` : `کلاس ${toPersianDigits(classCode || '')}`;
  }

  function formatShortChapterTitle(s) {
    const t = String(s.title || '');
    const m = t.match(/(فصل\s*[۰-۹0-9]+[^—–(]*)/);
    if (m) return m[1].trim();
    return t.split('—')[0].trim() || t;
  }

  function renderAll() {
    const schools = state.schools || [];
    const mySlugs = Array.isArray(state.mySchoolSlugs) ? state.mySchoolSlugs : [];
    const mySchools = state.isSuperAdmin && mySlugs.length
      ? schools.filter((s) => mySlugs.includes(s.slug))
      : schools;
    const otherSchools = state.isSuperAdmin && mySlugs.length
      ? schools.filter((s) => !mySlugs.includes(s.slug))
      : [];

    const activeSchoolId = state.currentSession?.school_id || mySchools[0]?.id || schools[0]?.id || 1;
    const activeSchoolObj = schools.find((s) => s.id === activeSchoolId) || null;
    const isViewingOtherSchool = Boolean(
      otherSchools.length && activeSchoolObj && otherSchools.some((s) => s.id === activeSchoolObj.id)
    );
    if (isViewingOtherSchool) state.showOtherSchools = true;

    const schoolSessions = state.sessions.filter((s) => (s.school_id || 1) === activeSchoolId);

    // Group sessions by unique class_code within active school
    const classMap = new Map();
    for (const s of schoolSessions) {
      if (!classMap.has(s.class_code)) classMap.set(s.class_code, []);
      classMap.get(s.class_code).push(s);
    }
    const activeClassCode =
      (state.currentSession && classMap.has(state.currentSession.class_code) && state.currentSession.class_code) ||
      Array.from(classMap.keys())[0] ||
      '';
    const classChapters = classMap.get(activeClassCode) || [];

    const renderSchoolBtn = (sc, extraCls = '') => {
      const firstOfSchool = state.sessions.find((s) => (s.school_id || 1) === sc.id);
      const isAct = sc.id === activeSchoolId;
      const disabledAttr = firstOfSchool ? '' : 'disabled title="هنوز کلاسی برای این مدرسه ثبت نشده است"';
      return `<button type="button" class="h-pill h-pill-school ${extraCls} ${isAct ? 'active' : ''}" data-session-id="${firstOfSchool ? firstOfSchool.id : ''}" ${disabledAttr}>${escapeHtml(sc.short_name || sc.name)}${firstOfSchool ? '' : ' <small style="opacity:0.7;">(بدون کلاس)</small>'}</button>`;
    };

    const firstMySession = mySchools.map((sc) => state.sessions.find((s) => (s.school_id || 1) === sc.id)).find(Boolean);

    const otherDrawerHtml = otherSchools.length && state.showOtherSchools
      ? `<div class="other-schools-drawer">
          <div class="other-schools-drawer-head">
            <span>🛠️ مدارس سایر همکاران (حالت پشتیبانی — فقط در صورت بروز مشکل تغییر دهید)</span>
            ${isViewingOtherSchool && firstMySession ? `<button type="button" class="btn btn-outline btn-sm" data-session-id="${firstMySession.id}">← بازگشت به مدارس من</button>` : ''}
          </div>
          <div class="hierarchy-pills">
            ${otherSchools.map((sc) => renderSchoolBtn(sc, 'h-pill-other')).join('')}
          </div>
        </div>`
      : '';

    const schoolRowHtml = schools.length > 1
      ? `<div class="hierarchy-row">
          <span class="hierarchy-label">۱. مدارس من:</span>
          <div class="hierarchy-pills" style="flex:1;">
            ${mySchools.map((sc) => renderSchoolBtn(sc)).join('')}
            ${otherSchools.length ? `<button type="button" class="h-pill h-pill-support-toggle ${state.showOtherSchools ? 'open' : ''}" data-toggle-other-schools="1">🛠️ مدارس سایر همکاران (${toPersianDigits(otherSchools.length)}) ${state.showOtherSchools ? '▴' : '▾'}</button>` : ''}
          </div>
        </div>${otherDrawerHtml}`
      : '';

    const classesRowHtml = `
      <div class="hierarchy-row">
        <span class="hierarchy-label">${schools.length > 1 ? '۲. انتخاب کلاس:' : '۱. انتخاب کلاس:'}</span>
        <div class="hierarchy-classes">
          ${Array.from(classMap.entries()).map(([code, list]) => {
            const isAct = code === activeClassCode;
            const latest = list[list.length - 1];
            return `<button type="button" class="h-class-card ${isAct ? 'active' : ''}" data-session-id="${latest.id}">
              <strong>${escapeHtml(formatClassLabel(code, latest.grade))}</strong>
              <span>${toPersianDigits(list.length)} فصل / تمرین</span>
            </button>`;
          }).join('')}
        </div>
      </div>
    `;

    const chaptersRowHtml = `
      <div class="hierarchy-row">
        <span class="hierarchy-label">${schools.length > 1 ? '۳. انتخاب فصل / تمرین:' : '۲. انتخاب فصل / تمرین:'}</span>
        <div class="hierarchy-pills">
          ${classChapters.map((s) => {
            const isAct = state.currentSession && s.id === state.currentSession.id;
            const modeTag = s.mode === 'exam' ? 'آزمون' : 'تمرین';
            return `<button type="button" class="h-pill h-pill-chapter ${isAct ? 'active' : ''}" data-session-id="${s.id}">
              <span>${escapeHtml(formatShortChapterTitle(s))}</span>
              <small style="opacity:0.8;">(${modeTag})</small>
            </button>`;
          }).join('')}
        </div>
      </div>
    `;

    els.teacherClassTabs.innerHTML = `<div class="teacher-hierarchy-box">${schoolRowHtml}${classesRowHtml}${chaptersRowHtml}</div>`;

    els.sessionSelect.innerHTML = classChapters
      .map(
        (s) =>
          `<option value="${s.id}" ${state.currentSession && s.id === state.currentSession.id ? 'selected' : ''}>${escapeHtml(formatClassLabel(s.class_code, s.grade))} — ${escapeHtml(formatShortChapterTitle(s))} ${s.is_active ? '(فعال)' : '(بسته)'}</option>`
      )
      .join('');

    if (!state.currentSession) {
      els.toggleActiveBtn.classList.add('hidden');
      els.exportCsvBtn.classList.add('hidden');
      if (els.sessionModeSelect) els.sessionModeSelect.classList.add('hidden');
      return;
    }

    els.toggleActiveBtn.classList.remove('hidden');
    els.exportCsvBtn.classList.remove('hidden');
    if (els.sessionModeSelect) {
      els.sessionModeSelect.classList.remove('hidden');
      els.sessionModeSelect.value = state.currentSession.mode === 'exam' ? 'exam' : 'practice';
    }

    els.toggleActiveBtn.textContent = state.currentSession.is_active
      ? 'بستن تمرین'
      : 'فعال‌سازی مجدد';
    els.exportCsvBtn.href = `/api/teacher/sessions/${state.currentSession.id}/export.csv`;

    const enteredCount = state.students.filter((s) => s.entered_at && !s.submitted_at).length;
    const submittedCount = state.students.filter((s) => s.submitted_at).length;
    const perStudentQ =
      state.currentSession.per_student_question_count !== undefined
        ? state.currentSession.per_student_question_count
        : state.questions.length;

    els.statTotal.textContent = toPersianDigits(state.students.length);
    els.statEntered.textContent = toPersianDigits(enteredCount);
    els.statSubmitted.textContent = toPersianDigits(submittedCount);
    els.statQuestions.textContent = toPersianDigits(perStudentQ);

    renderMonitorTable();
    renderStudentsManage();
    renderQuestionsManage();
    syncLessonEditorFromSession();
  }

  const faCollator = typeof Intl !== 'undefined' && Intl.Collator
    ? new Intl.Collator('fa', { sensitivity: 'base', numeric: true })
    : null;

  function sortByPersianText(items, getText, mode) {
    if (mode !== 'asc' && mode !== 'desc') return items;
    const copy = items.slice();
    copy.sort((a, b) => {
      const ta = String(getText(a) || '').replace(/ك/g, 'ک').replace(/ي/g, 'ی').trim();
      const tb = String(getText(b) || '').replace(/ك/g, 'ک').replace(/ي/g, 'ی').trim();
      const cmp = faCollator ? faCollator.compare(ta, tb) : ta.localeCompare(tb, 'fa');
      return mode === 'desc' ? -cmp : cmp;
    });
    return copy;
  }

  function renderMonitorTable() {
    const query = els.monitorSearch ? normalizePersian(els.monitorSearch.value) : '';
    const filterMode = els.monitorFilter ? els.monitorFilter.value : 'all';
    const sortMode = (document.getElementById('monitor-sort') || {}).value || 'default';

    const filtered = sortByPersianText(
      state.students.filter((st) => {
        if (query && !normalizePersian(st.full_name).includes(query)) return false;
        if (filterMode === 'submitted') return Boolean(st.submitted_at);
        if (filterMode === 'entered') return Boolean(st.entered_at && !st.submitted_at);
        if (filterMode === 'uploaded') return (st.uploads || []).length > 0;
        if (filterMode === 'pending') return !st.entered_at && !st.submitted_at;
        return true;
      }),
      (st) => st.full_name,
      sortMode
    );

    if (filtered.length === 0) {
      els.monitorTbody.innerHTML =
        '<tr><td colspan="8" style="text-align:center; color:var(--muted);">دانش‌آموزی با این مشخصات یافت نشد.</td></tr>';
      return;
    }

    els.monitorTbody.innerHTML = filtered
      .map((st) => {
        let statusBadge = '<span class="badge badge-neutral">وارد نشده</span>';
        if (st.submitted_at) {
          statusBadge = '<span class="badge badge-success">ثبت نهایی ✓</span>';
        } else if (st.entered_at) {
          statusBadge = '<span class="badge badge-warning">در حال حل</span>';
        }

        const scoreText =
          st.mcq_total > 0
            ? `<span class="badge ${st.mcq_correct === st.mcq_total ? 'badge-success' : 'badge-primary'}">${toPersianDigits(st.mcq_correct)} از ${toPersianDigits(st.mcq_total)}</span>`
            : '—';

        const descGradeHtml = (() => {
          const parts = [];
          if (st.descriptive_score !== null && st.descriptive_score !== undefined) {
            parts.push(
              `<span class="badge badge-success">${toPersianDigits(st.descriptive_score)} از ${toPersianDigits(st.descriptive_max || 20)}</span>`
            );
          } else {
            parts.push('<span style="color:var(--muted); font-size:0.8rem;">تصحیح نشده</span>');
          }
          if (st.neatness_badge) {
            parts.push('<span class="badge badge-primary">✨ خط خوش</span>');
          }
          return `<div style="display:flex; gap:4px; flex-wrap:wrap; align-items:center;">${parts.join('')}</div>`;
        })();

        const uploads = st.uploads || [];
        let uploadsCell = '<span style="color:var(--muted); font-size:0.82rem;">بدون برگه</span>';
        if (uploads.length > 0) {
          const thumbs = uploads
            .slice(0, 2)
            .map((u, idx) =>
              u.is_pdf
                ? `<a href="${escapeHtml(u.file_url)}" target="_blank" class="badge badge-primary" style="text-decoration:none;">PDF ${toPersianDigits(idx + 1)}</a>`
                : `<img src="${escapeHtml(u.file_url)}" data-zoom-src="${escapeHtml(u.file_url)}" data-zoom-title="برگه ${escapeHtml(st.full_name)} (${idx + 1})" alt="برگه" class="zoomable-thumb" style="width:36px; height:36px; object-fit:cover; border-radius:8px; border:1px solid var(--border-strong); cursor:zoom-in;" />`
            )
            .join('');
          uploadsCell = `
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              ${thumbs}
              <span class="badge badge-success">${toPersianDigits(uploads.length)} برگه</span>
            </div>
          `;
        }

        const mcqAnswered =
          st.mcq_answered !== undefined ? st.mcq_answered : (st.answers || []).length;

        const hasResettableState =
          st.phone ||
          st.submitted_at ||
          st.has_device_lock ||
          (st.answers && st.answers.length > 0) ||
          uploads.length > 0;

        const unlockButtons = hasResettableState
          ? `<div style="display:flex; gap:6px; flex-wrap:wrap;">
               ${!st.submitted_at && st.has_device_lock ? `<button class="btn btn-outline btn-sm unlock-btn" data-id="${st.id}" data-mode="device_only" title="اجازه ورود از گوشی دیگر">باز کردن قفل گوشی</button>` : ''}
               <button class="btn btn-danger btn-sm unlock-btn" data-id="${st.id}" data-mode="full_reset" title="پاک کردن پاسخ‌ها، برگه‌ها و باز کردن مجدد برای ورود با شماره">ریست کامل پاسخ‌ها</button>
             </div>`
          : '<span style="color:var(--muted); font-size:0.82rem;">—</span>';

        const codeSub = st.access_code
          ? `<div style="font-size:0.75rem; color:var(--muted);">کد کارنامه: <span dir="ltr">${escapeHtml(st.access_code)}</span></div>`
          : '';

        return `
          <tr>
            <td><strong>${escapeHtml(st.full_name)}</strong>${codeSub}</td>
            <td dir="ltr">${escapeHtml(st.phone || '—')}</td>
            <td>${statusBadge}</td>
            <td>${scoreText}</td>
            <td>${descGradeHtml}</td>
            <td>${uploadsCell}</td>
            <td>
              <button class="btn btn-outline btn-sm inspect-btn" data-id="${st.id}">
                مشاهده (${toPersianDigits(mcqAnswered)} تست • ${toPersianDigits(uploads.length)} برگه)
              </button>
            </td>
            <td>${unlockButtons}</td>
          </tr>
        `;
      })
      .join('');
  }

  function renderStudentsManage() {
    const sortMode = (document.getElementById('students-sort') || {}).value || 'default';
    const orderedStudents = sortByPersianText(state.students, (st) => st.full_name, sortMode);

    els.qTarget.innerHTML =
      '<option value="">همه دانش‌آموزان این کلاس</option>' +
      orderedStudents
        .map((st) => `<option value="${st.id}">${escapeHtml(st.full_name)}</option>`)
        .join('');

    els.studentsManageList.innerHTML = orderedStudents
      .map(
        (st) => `
          <span class="badge badge-neutral" style="padding:6px 10px; font-size:0.85rem;">
            ${escapeHtml(st.full_name)}
            <button type="button" class="del-student-btn" data-id="${st.id}" style="border:none; background:none; color:var(--danger); cursor:pointer; font-weight:800;">×</button>
          </span>
        `
      )
      .join('');
  }

  function renderQuestionsManage() {
    if (state.questions.length === 0) {
      els.questionsManageList.innerHTML = '<div style="color:var(--muted);">سوالی ثبت نشده است.</div>';
      return;
    }

    const studentNameMap = new Map(state.students.map((s) => [s.id, s.full_name]));
    const qSortMode = (document.getElementById('questions-sort') || {}).value || 'default';
    const sortedQuestions = sortByPersianText(
      state.questions,
      (q) => (q.target_student_id ? (studentNameMap.get(q.target_student_id) || '') + ' ' : '') + (q.prompt || q.text || ''),
      qSortMode
    );
    const visibleLimit = 60;
    const shownQuestions = sortedQuestions.slice(0, visibleLimit);
    const hiddenCount = Math.max(0, sortedQuestions.length - visibleLimit);

    const listHtml = shownQuestions
      .map((q, idx) => {
        const typeLabel =
          q.type === 'mcq' ? 'چهارگزینه‌ای' : q.type === 'upload' ? 'ارسال برگه' : 'تشریحی (حل روی برگه)';
        const targetLabel = q.target_student_id
          ? `فقط برای: ${studentNameMap.get(q.target_student_id) || 'دانش‌آموز'}`
          : 'همه دانش‌آموزان کلاس';

        const optsHtml =
          q.type === 'mcq'
            ? `<div style="font-size:0.95rem; color:var(--muted); margin-top:6px;" class="font-nazanin">
                گزینه‌ها: ${(q.options || [])
                  .map((o, i) =>
                    i === q.correct_option
                      ? `<strong style="color:var(--emerald);">[${escapeHtml(o)} ✓]</strong>`
                      : escapeHtml(o)
                  )
                  .join(' | ')}
               </div>`
            : '';

        const diagramHtml = q.diagram ? renderGeometryDiagram(q.diagram) : '';
        const hintHtml = q.hint
          ? `<div class="hint-box" style="margin-top:8px;"><strong>نکته آموزشی:</strong> ${escapeHtml(q.hint)}</div>`
          : '';
        const correctSummary = getQuestionCorrectSummary(q);
        const correctBox = correctSummary
          ? `<div class="correct-answer-box"><div class="correct-answer-title">پاسخ درست / کلید معلم:</div><div class="correct-answer-text">${escapeHtml(correctSummary)}</div></div>`
          : '';

        return `
          <div style="background:var(--surface-2); border:1px solid var(--border); border-radius:16px; padding:16px; display:flex; justify-content:space-between; gap:12px; align-items:flex-start; flex-wrap:wrap;">
            <div style="flex:1; min-width:0;">
              <div style="display:flex; gap:6px; margin-bottom:8px; flex-wrap:wrap;">
                <span class="badge badge-primary">سوال ${toPersianDigits(idx + 1)} • ${typeLabel}</span>
                <span class="badge ${q.target_student_id ? 'badge-warning' : 'badge-neutral'}">${escapeHtml(targetLabel)}</span>
              </div>
              <div class="font-nazanin" style="font-size:1.06rem; font-weight:700; color:var(--text);">${escapeHtml(q.prompt)}</div>
              ${diagramHtml}
              ${optsHtml}
              ${hintHtml}
              ${correctBox}
            </div>
            <button type="button" class="btn btn-danger btn-sm del-question-btn" data-id="${q.id}">حذف</button>
          </div>
        `;
      })
      .join('');

    const overflowNote =
      hiddenCount > 0
        ? `<div class="alert alert-success" style="margin-top:0;">نمایش ${toPersianDigits(visibleLimit)} سوال اول از مجموع ${toPersianDigits(state.questions.length)} سوال اختصاصی کلاس. برای دیدن سوالات و پاسخ‌های هر دانش‌آموز، از تب «پایش زنده» روی دکمه مشاهده آن دانش‌آموز کلیک کنید.</div>`
        : '';

    els.questionsManageList.innerHTML = overflowNote + listHtml;
  }

  function renderStudentModalContent(st) {
    els.answersModalTitle.textContent = `پاسخ‌ها و برگه‌های ${st.full_name} (${st.phone || 'بدون شماره'})`;

    const uploads = st.uploads || [];
    const assignedQuestions =
      st.assigned_questions ||
      state.questions
        .filter((q) => q.target_student_id === null || q.target_student_id === st.id)
        .map((q) => {
          const ans = (st.answers || []).find((a) => a.question_id === q.id) || null;
          return {
            ...q,
            is_personal: q.target_student_id !== null,
            answer: ans
              ? {
                  ...ans,
                  selected_option_text:
                    q.type === 'mcq' && ans.selected_option !== null
                      ? (q.options || [])[ans.selected_option] ?? null
                      : null,
                  is_correct:
                    q.type === 'mcq' && q.correct_option !== null && ans.selected_option !== null
                      ? ans.selected_option === q.correct_option
                      : null,
                  file_url: ans.file_path
                    ? `/api/teacher/uploads/${encodeURIComponent(ans.file_path)}`
                    : null,
                }
              : null,
          };
        });

    const inspectableQuestions = assignedQuestions.filter((q) => q.type !== 'upload');

    const statusBadge = st.submitted_at
      ? '<span class="badge badge-success">ثبت نهایی شده ✓</span>'
      : st.entered_at
        ? '<span class="badge badge-warning">در حال حل</span>'
        : '<span class="badge badge-neutral">هنوز وارد نشده</span>';

    const descScoreBadge =
      st.descriptive_score !== null && st.descriptive_score !== undefined
        ? `<span class="badge badge-success">نمره تشریحی: ${toPersianDigits(st.descriptive_score)} از ${toPersianDigits(st.descriptive_max || 20)}</span>`
        : '<span class="badge badge-neutral">تشریحی: ثبت نشده</span>';

    const neatBadge = st.neatness_badge
      ? '<span class="badge badge-primary">✨ نشان خط خوش و دقت حل</span>'
      : '';

    const canFullReset =
      st.phone ||
      st.submitted_at ||
      st.has_device_lock ||
      st.entered_at ||
      (st.answers && st.answers.length > 0) ||
      uploads.length > 0;

    const summaryHtml = `
      <div class="inspect-summary-bar">
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          ${statusBadge}
          <span class="badge badge-primary">نمره تستی: ${toPersianDigits(st.mcq_correct || 0)} از ${toPersianDigits(st.mcq_total || 0)}</span>
          ${descScoreBadge}
          ${neatBadge}
          <span class="badge badge-warning">برگه‌های ارسالی: ${toPersianDigits(uploads.length)}</span>
        </div>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <div style="font-size:0.82rem; color:var(--muted);">
            ${st.access_code ? `کد کارنامه: <strong dir="ltr" style="color:var(--gold);">${escapeHtml(st.access_code)}</strong> • ` : ''}تعداد سوالات: ${toPersianDigits(inspectableQuestions.length)}
          </div>
          ${
            canFullReset
              ? `<button type="button" class="btn btn-danger btn-sm modal-full-reset-btn" data-id="${st.id}">ریست کامل پاسخ‌ها و ورود مجدد</button>`
              : ''
          }
        </div>
      </div>
    `;

    const gradeFormHtml = `
      <form id="student-grade-form" class="teacher-grade-card" data-student-id="${st.id}" novalidate>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <h4 style="margin:0; color:var(--indigo); font-size:1.05rem;">نمره‌دهی تشریحی و بازخورد معلم</h4>
          <span style="font-size:0.8rem; color:var(--muted);">در کارنامه دانش‌آموز و تابلوی افتخار نمایش داده می‌شود</span>
        </div>
        <div class="form-row">
          <div>
            <label style="display:block; font-weight:700; font-size:0.86rem; margin-bottom:4px;">نمره تشریحی:</label>
            <input id="grade-score-input" type="number" step="0.25" min="0" class="input" dir="ltr" placeholder="نمره تشریحی را وارد کنید" value="${st.descriptive_score !== null && st.descriptive_score !== undefined ? escapeHtml(st.descriptive_score) : ''}" />
          </div>
          <div>
            <label style="display:block; font-weight:700; font-size:0.86rem; margin-bottom:4px;">سقف نمره:</label>
            <input id="grade-max-input" type="number" step="1" min="1" class="input" dir="ltr" value="${escapeHtml(st.descriptive_max ?? 20)}" />
          </div>
        </div>
        <div>
          <label style="display:block; font-weight:700; font-size:0.86rem; margin-bottom:4px;">بازخورد و نظر معلم:</label>
          <textarea id="grade-feedback-input" class="textarea" rows="2" placeholder="آفرین! راه‌حل‌ها بسیار منظم بود...">${escapeHtml(st.teacher_feedback || '')}</textarea>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <label class="neatness-checkbox-label">
            <input id="grade-neatness-chk" type="checkbox" ${st.neatness_badge ? 'checked' : ''} />
            <span>نشان خط خوش و دقت حل (افزودن به تابلوی افتخار)</span>
          </label>
          <button type="submit" id="save-grade-btn" class="btn btn-primary btn-sm">ثبت نمره و بازخورد</button>
        </div>
        <div id="grade-save-status" class="hidden"></div>
      </form>
    `;

    let uploadsHtml = `
      <div class="inspect-uploads-box">
        <h4 style="margin:0 0 10px; color:var(--gold);">برگه‌های پاسخ تشریحی ارسالی دانش‌آموز</h4>
    `;
    if (uploads.length === 0) {
      uploadsHtml +=
        '<div style="color:var(--muted); font-size:0.9rem;">هنوز تصویر یا فایل برگه‌ای توسط این دانش‌آموز بارگذاری نشده است.</div></div>';
    } else {
      uploadsHtml += `<div class="teacher-sheet-grid">
        ${uploads
          .map((u, idx) => {
            const fileUrl = u.file_url || `/api/teacher/uploads/${encodeURIComponent(u.file_path)}`;
            const isPdf = Boolean(
              u.is_pdf || String(u.file_path || '').toLowerCase().endsWith('.pdf')
            );
            const mediaHtml = isPdf
              ? `<div class="teacher-sheet-thumb" style="display:flex; align-items:center; justify-content:center; color:var(--gold); font-weight:800; cursor:default;">فایل PDF</div>`
              : `<img src="${escapeHtml(fileUrl)}" class="teacher-sheet-thumb zoomable-thumb" data-zoom-src="${escapeHtml(fileUrl)}" data-zoom-title="برگه ${idx + 1} — ${escapeHtml(st.full_name)}" alt="برگه ${idx + 1}" />`;
            return `
              <div class="teacher-sheet-card">
                ${mediaHtml}
                <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:var(--muted);">
                  <strong style="color:var(--gold);">برگه ${toPersianDigits(idx + 1)}</strong>
                  <span>${formatBytes(u.file_size_bytes)}</span>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${
                    isPdf
                      ? ''
                      : `<button type="button" class="btn btn-outline btn-sm zoom-open-btn" data-zoom-src="${escapeHtml(fileUrl)}" data-zoom-title="برگه ${idx + 1} — ${escapeHtml(st.full_name)}" style="flex:1;">بزرگ‌نمایی</button>`
                  }
                  <a href="${escapeHtml(fileUrl)}" download class="btn btn-primary btn-sm" style="flex:1;">دانلود</a>
                  <a href="${escapeHtml(fileUrl)}" target="_blank" class="btn btn-outline btn-sm">تب جدید</a>
                </div>
              </div>
            `;
          })
          .join('')}
      </div></div>`;
    }

    let questionsHtml = '';
    if (inspectableQuestions.length === 0) {
      questionsHtml = '<div style="color:var(--muted);">سوالی برای این دانش‌آموز وجود ندارد.</div>';
    } else {
      questionsHtml = inspectableQuestions
        .map((q, idx) => {
          const ans = q.answer;
          let studentBoxClass = 'student-answer-box';
          let studentStatusBadge = '<span class="badge badge-neutral">بی‌پاسخ</span>';
          let studentBodyHtml = '<span class="student-answer-empty">پاسخی ثبت نشده</span>';

          if (q.type === 'mcq') {
            if (ans && ans.selected_option !== null && ans.selected_option !== undefined) {
              const optNum = toPersianDigits(ans.selected_option + 1);
              const selectedText =
                ans.selected_option_text ?? (q.options || [])[ans.selected_option] ?? '—';
              const isCorrect =
                ans.is_correct !== undefined
                  ? ans.is_correct
                  : q.correct_option !== null && q.correct_option !== undefined
                    ? ans.selected_option === q.correct_option
                    : null;

              if (isCorrect === true) {
                studentBoxClass += ' is-correct';
                studentStatusBadge = '<span class="badge badge-success">صحیح ✓</span>';
              } else if (isCorrect === false) {
                studentBoxClass += ' is-wrong';
                studentStatusBadge = '<span class="badge badge-danger">غلط ✕</span>';
              } else {
                studentStatusBadge = '<span class="badge badge-primary">ثبت شده</span>';
              }

              studentBodyHtml = `
                <div class="student-answer-choice">
                  <span class="answer-option-pill">گزینه ${optNum}</span>
                  <span class="student-answer-text">${escapeHtml(selectedText)}</span>
                </div>
              `;
            } else {
              studentBoxClass += ' is-empty';
            }
          } else {
            if (ans && ans.file_url) {
              const isPdf = String(ans.file_path || '').toLowerCase().endsWith('.pdf');
              studentBoxClass += ' is-correct';
              studentStatusBadge = '<span class="badge badge-success">برگه پیوست شده ✓</span>';
              studentBodyHtml = `
                <div>
                  <div style="margin-bottom:8px;">
                    <a href="${escapeHtml(ans.file_url)}" download class="btn btn-outline btn-sm">دانلود برگه (${formatBytes(ans.file_size_bytes)})</a>
                  </div>
                  ${
                    isPdf
                      ? ''
                      : `<img src="${escapeHtml(ans.file_url)}" class="zoomable-thumb" data-zoom-src="${escapeHtml(ans.file_url)}" data-zoom-title="${escapeHtml(st.full_name)} — سوال ${idx + 1}" alt="برگه دانش‌آموز" style="max-width:100%; max-height:280px; border-radius:12px; border:1px solid var(--border); cursor:zoom-in;" />`
                  }
                </div>
              `;
            } else if (ans && ans.text_answer) {
              studentBoxClass += ' is-correct';
              studentStatusBadge = '<span class="badge badge-success">پاسخ ثبت شده ✓</span>';
              studentBodyHtml = `<div class="student-answer-text font-nazanin" style="white-space:pre-wrap;">${escapeHtml(ans.text_answer)}</div>`;
            } else if (uploads.length > 0) {
              studentBoxClass += ' is-correct';
              studentStatusBadge = '<span class="badge badge-success">برگه ارسال شده ✓</span>';
              studentBodyHtml = `<div class="student-answer-sheet-note">حل روی برگه کاغذ — ${toPersianDigits(uploads.length)} برگه در بخش بالا بارگذاری شده است.</div>`;
            } else {
              studentBoxClass += ' is-empty';
              studentStatusBadge = '<span class="badge badge-neutral">بدون برگه</span>';
              studentBodyHtml = '<span class="student-answer-empty">هنوز برگه‌ای ارسال نشده است</span>';
            }
          }

          const typeBadge =
            q.type === 'mcq'
              ? `<span class="badge badge-primary">سوال ${toPersianDigits(idx + 1)} • چهارگزینه‌ای</span>`
              : `<span class="badge badge-warning">سوال ${toPersianDigits(idx + 1)} • تشریحی (روی برگه)</span>`;
          const diagramHtml = q.diagram ? renderGeometryDiagram(q.diagram) : '';

          return `
            <div class="inspect-q-card">
              <div class="inspect-q-header">
                ${typeBadge}
                ${q.is_personal ? '<span class="badge badge-neutral">سوال اختصاصی</span>' : ''}
              </div>
              <div class="inspect-q-prompt font-nazanin">${escapeHtml(q.prompt)}</div>
              ${diagramHtml}
              <div class="${studentBoxClass}">
                <div class="student-answer-box-head">
                  <span class="student-answer-label">پاسخ دانش‌آموز</span>
                  ${studentStatusBadge}
                </div>
                <div class="student-answer-body">${studentBodyHtml}</div>
              </div>
              ${renderTeacherAnswerKeyMini(q)}
            </div>
          `;
        })
        .join('');
    }

    els.answersModalBody.innerHTML = summaryHtml + gradeFormHtml + uploadsHtml + questionsHtml;
  }

  async function openAnswersModal(studentId) {
    const st = state.students.find((s) => s.id === studentId);
    if (!st) return;
    renderStudentModalContent(st);
    els.answersModal.classList.remove('hidden');

    try {
      const res = await fetch(`/api/teacher/students/${studentId}`, { cache: 'no-store' });
      if (res.ok) {
        const fresh = await res.json().catch(() => null);
        if (fresh && fresh.student) {
          const mergedQuestions = fresh.assigned_questions || st.assigned_questions || [];
          const mcqTotal =
            fresh.student.mcq_total ??
            fresh.mcq_total ??
            st.mcq_total ??
            mergedQuestions.filter(
              (q) => q.type === 'mcq' && q.correct_option !== null && q.correct_option !== undefined
            ).length;
          const mcqCorrect =
            fresh.student.mcq_correct ??
            fresh.mcq_correct ??
            st.mcq_correct ??
            mergedQuestions.filter(
              (q) =>
                q.type === 'mcq' &&
                q.correct_option !== null &&
                q.correct_option !== undefined &&
                q.answer &&
                q.answer.selected_option === q.correct_option
            ).length;
          renderStudentModalContent({
            ...st,
            ...fresh.student,
            assigned_questions: mergedQuestions,
            answers: fresh.answers || st.answers || [],
            uploads: fresh.uploads || st.uploads || [],
            mcq_total: mcqTotal,
            mcq_correct: mcqCorrect,
          });
        }
      }
    } catch {
      // Keep already-rendered overview data on transient error
    }
  }

  // Event bindings
  els.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    els.loginError.classList.add('hidden');
    const nidInputEl = document.getElementById('teacher-nid-input');
    const national_id = toAsciiDigits(nidInputEl ? nidInputEl.value : '').replace(/\D/g, '');
    const passcode = els.passcodeInput.value.trim();
    if (!national_id || national_id.length !== 10) {
      els.loginError.textContent = 'لطفاً کد ملی ۱۰ رقمی معتبر خود را وارد کنید.';
      els.loginError.classList.remove('hidden');
      if (nidInputEl) nidInputEl.focus();
      return;
    }
    if (!passcode) {
      els.loginError.textContent = 'لطفاً رمز عبور اختصاصی خود را وارد کنید.';
      els.loginError.classList.remove('hidden');
      els.passcodeInput.focus();
      return;
    }
    const submitBtn = els.loginForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await fetch('/api/teacher/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ national_id, password: passcode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        els.loginError.textContent = toPersianError(
          data.error,
          res,
          'کد ملی یا رمز عبور واردشده نادرست است.'
        );
        els.loginError.classList.remove('hidden');
        return;
      }
      els.passcodeInput.value = '';
      try {
        await Promise.all([
          showIntro(250, 'در حال بارگذاری اطلاعات کلاس‌ها و برگه‌ها...'),
          checkAuth(),
        ]);
      } finally {
        hideIntro();
      }
    } catch (err) {
      els.loginError.textContent = toPersianError(
        err,
        null,
        'ارتباط با سرور برای ورود برقرار نشد. لطفاً دوباره تلاش کنید.'
      );
      els.loginError.classList.remove('hidden');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  els.logoutBtn.addEventListener('click', async () => {
    try {
      await Promise.all([
        showIntro(250, 'در حال خروج از پنل معلم...'),
        fetch('/api/teacher/logout', { method: 'POST' })
          .catch(() => null)
          .then(() => checkAuth()),
      ]);
    } finally {
      hideIntro();
    }
  });

  if (els.navHomeLink) {
    els.navHomeLink.addEventListener('click', async (e) => {
      e.preventDefault();
      await showIntro(250, 'در حال بازگشت به صفحه اصلی...');
      window.location.href = '/';
    });
  }

  els.teacherClassTabs.addEventListener('click', (e) => {
    const toggleOther = e.target.closest('[data-toggle-other-schools]');
    if (toggleOther) {
      state.showOtherSchools = !state.showOtherSchools;
      renderAll();
      return;
    }
    const pill = e.target.closest('[data-session-id]');
    if (!pill || !pill.dataset.sessionId) return;
    state.selectedSessionId = Number(pill.dataset.sessionId);
    state.loadedLessonSessionId = null;
    loadOverview();
  });

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tab;
      ['monitor', 'questions', 'lesson', 'students', 'materials', 'logins'].forEach((t) => {
        const panel = document.getElementById(`tab-${t}`);
        if (panel) panel.classList.toggle('hidden', t !== target);
      });
      if (target === 'materials' && typeof window.__madarLoadSchoolMaterials === 'function') {
        window.__madarLoadSchoolMaterials();
      }
      if (target === 'logins') {
        loadTeacherActivity();
      }
    });
  });

  els.sessionSelect.addEventListener('change', () => {
    state.selectedSessionId = Number(els.sessionSelect.value);
    state.loadedLessonSessionId = null;
    loadOverview();
  });

  if (els.sessionModeSelect) {
    els.sessionModeSelect.addEventListener('change', async () => {
      if (!state.currentSession) return;
      const mode = els.sessionModeSelect.value === 'exam' ? 'exam' : 'practice';
      try {
        const res = await fetch(`/api/teacher/sessions/${state.currentSession.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          alert(toPersianError(data.error, res, 'خطا در تغییر حالت جلسه.'));
        }
      } catch (err) {
        alert(toPersianError(err, null, 'ارتباط با سرور برای تغییر حالت جلسه برقرار نشد.'));
      }
      loadOverview();
    });
  }

  // ==================== STUDENT LOGINS & SITE ANALYTICS TAB ====================
  let teacherActivityCache = { stats: null, accounts: [] };

  function toFaDigits(v) {
    return String(v ?? '').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  }

  function fmtJalaliDateTime(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '—';
      return new Intl.DateTimeFormat('fa-IR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Tehran',
      }).format(d);
    } catch {
      return iso;
    }
  }

  function renderTeacherActivityTable() {
    const tbody = document.getElementById('activity-tbody');
    if (!tbody) return;
    const q = String((document.getElementById('activity-search') || {}).value || '').trim().toLowerCase();
    const flt = String((document.getElementById('activity-filter') || {}).value || 'all');
    const actSort = String((document.getElementById('activity-sort') || {}).value || 'default');
    const nowMs = Date.now();
    const list = sortByPersianText(
      (teacherActivityCache.accounts || []).filter((a) => {
        const lastIso = a.last_seen_at || a.last_login_at;
        const lastMs = lastIso ? new Date(lastIso).getTime() : 0;
        const is24h = lastMs > 0 && nowMs - lastMs <= 24 * 60 * 60 * 1000;
        if (flt === 'logged' && !lastIso) return false;
        if (flt === 'today' && !is24h) return false;
        if (flt === 'never' && lastIso) return false;
        if (q) {
          const hay = `${a.full_name || ''} ${a.class_code || ''} ${a.school_short_name || ''} ${a.school_name || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      }),
      (a) => a.full_name,
      actSort
    );

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:18px;">موردی با این فیلتر یافت نشد.</td></tr>';
      return;
    }

    tbody.innerHTML = list
      .map((a) => {
        const lastIso = a.last_seen_at || a.last_login_at;
        const lastMs = lastIso ? new Date(lastIso).getTime() : 0;
        const diffMin = lastMs > 0 ? Math.floor((nowMs - lastMs) / 60000) : Infinity;
        let badge = '<span class="badge badge-muted">هنوز وارد نشده</span>';
        if (diffMin <= 15) {
          badge = '<span class="badge badge-success">آنلاین اخیر</span>';
        } else if (diffMin <= 24 * 60) {
          badge = '<span class="badge badge-primary">فعال ۲۴ ساعت اخیر</span>';
        } else if (lastIso) {
          badge = '<span class="badge badge-warning">وارد شده</span>';
        }
        const schoolLabel = escapeHtml(a.school_short_name || a.school_name || '');
        return `<tr>
          <td><strong>${escapeHtml(a.full_name || '')}</strong></td>
          <td>${schoolLabel} • پایه ${toFaDigits(a.grade || '')} (${toFaDigits(a.class_code || '')})</td>
          <td dir="rtl">${fmtJalaliDateTime(a.last_login_at)}</td>
          <td dir="rtl">${fmtJalaliDateTime(a.last_seen_at || a.last_login_at)}</td>
          <td>${toFaDigits(a.login_count || 0)} بار</td>
          <td>${badge}</td>
        </tr>`;
      })
      .join('');
  }

  async function loadTeacherActivity() {
    try {
      const res = await fetch('/api/teacher/activity', { cache: 'no-store' });
      if (res.status === 401) return checkAuth();
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return;
      teacherActivityCache = { stats: data.stats || {}, accounts: data.accounts || [] };
      const s = teacherActivityCache.stats;
      const setV = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.textContent = toFaDigits(v);
      };
      setV('act-today-visits', s.today_visits || 0);
      setV('act-total-visits', s.total_visits || 0);
      setV('act-online-now', s.online_now || 1);
      setV('act-logged-in', `${s.students_logged_in || 0} / ${s.total_students || 0}`);
      renderTeacherActivityTable();
    } catch {}
  }

  const refreshActBtn = document.getElementById('refresh-activity-btn');
  if (refreshActBtn) refreshActBtn.addEventListener('click', loadTeacherActivity);
  const actSearchEl = document.getElementById('activity-search');
  if (actSearchEl) actSearchEl.addEventListener('input', renderTeacherActivityTable);
  const actFilterEl = document.getElementById('activity-filter');
  if (actFilterEl) actFilterEl.addEventListener('change', renderTeacherActivityTable);
  const actSortEl = document.getElementById('activity-sort');
  if (actSortEl) actSortEl.addEventListener('change', renderTeacherActivityTable);
  const monSortEl = document.getElementById('monitor-sort');
  if (monSortEl) monSortEl.addEventListener('change', renderMonitorTable);
  const stuSortEl = document.getElementById('students-sort');
  if (stuSortEl) stuSortEl.addEventListener('change', renderStudentsManage);
  const qSortEl = document.getElementById('questions-sort');
  if (qSortEl) qSortEl.addEventListener('change', renderQuestionsManage);

  if (els.monitorSearch) {
    els.monitorSearch.addEventListener('input', renderMonitorTable);
  }
  if (els.monitorFilter) {
    els.monitorFilter.addEventListener('change', renderMonitorTable);
  }

  els.refreshNowBtn.addEventListener('click', () => loadOverview());

  els.toggleActiveBtn.addEventListener('click', async () => {
    if (!state.currentSession) return;
    try {
      const res = await fetch(`/api/teacher/sessions/${state.currentSession.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !state.currentSession.is_active }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(toPersianError(data.error, res, 'خطا در تغییر وضعیت فعال‌بودن تمرین.'));
        return;
      }
      loadOverview();
    } catch (err) {
      alert(toPersianError(err, null, 'ارتباط با سرور برای تغییر وضعیت تمرین برقرار نشد.'));
    }
  });

  els.newSessionBtn.addEventListener('click', () => {
    const errEl = document.getElementById('new-session-error');
    if (errEl) errEl.classList.add('hidden');
    els.newSessionModal.classList.remove('hidden');
  });
  els.cancelNewSession.addEventListener('click', () => {
    els.newSessionModal.classList.add('hidden');
  });
  els.newSessionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('new-session-error');
    if (errEl) errEl.classList.add('hidden');
    const classCodeEl = document.getElementById('new-session-class');
    const titleEl = document.getElementById('new-session-title');
    const classCode = classCodeEl ? classCodeEl.value.trim() : '';
    const title = titleEl ? titleEl.value.trim() : '';
    const showNewSessionErr = (msg) => {
      if (errEl) {
        errEl.textContent = msg;
        errEl.classList.remove('hidden');
      } else {
        alert(msg);
      }
    };
    if (!classCode) {
      showNewSessionErr('لطفاً کد کلاس را وارد کنید.');
      if (classCodeEl) classCodeEl.focus();
      return;
    }
    if (!title) {
      showNewSessionErr('لطفاً عنوان کلاس یا تمرین را وارد کنید.');
      if (titleEl) titleEl.focus();
      return;
    }
    const modeEl = document.getElementById('new-session-mode');
    const submitBtn = els.newSessionForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const activeSchoolId = state.currentSession?.school_id || (state.schools && state.schools[0]?.id) || 1;
      const res = await fetch('/api/teacher/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          school_id: activeSchoolId,
          classCode,
          title,
          description: document.getElementById('new-session-desc').value,
          durationMinutes: document.getElementById('new-session-duration').value,
          mode: modeEl ? modeEl.value : 'practice',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        state.selectedSessionId = data.id;
        state.loadedLessonSessionId = null;
        els.newSessionModal.classList.add('hidden');
        els.newSessionForm.reset();
        loadOverview();
      } else {
        showNewSessionErr(toPersianError(data.error, res, 'خطا در ایجاد کلاس یا تمرین جدید.'));
      }
    } catch (err) {
      showNewSessionErr(toPersianError(err, null, 'ارتباط با سرور برای ایجاد کلاس جدید برقرار نشد.'));
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  els.bulkStudentsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.currentSession) return;
    if (!els.bulkNamesInput.value.trim()) {
      alert('لطفاً ابتدا نام دانش‌آموزان را وارد کنید.');
      els.bulkNamesInput.focus();
      return;
    }
    try {
      const res = await fetch('/api/teacher/students/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: state.currentSession.id,
          namesText: els.bulkNamesInput.value,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        els.bulkNamesInput.value = '';
        alert(`${toPersianDigits(data.added || 0)} دانش‌آموز جدید اضافه شد.`);
        loadOverview();
      } else {
        alert(toPersianError(data.error, res, 'خطا در افزودن دانش‌آموزان.'));
      }
    } catch (err) {
      alert(toPersianError(err, null, 'ارتباط با سرور برای افزودن دانش‌آموزان برقرار نشد.'));
    }
  });

  els.studentsManageList.addEventListener('click', async (e) => {
    const btn = e.target.closest('.del-student-btn');
    if (!btn) return;
    if (!confirm('این دانش‌آموز حذف شود؟')) return;
    try {
      const res = await fetch(`/api/teacher/students/${btn.dataset.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(toPersianError(data.error, res, 'خطا در حذف دانش‌آموز.'));
        return;
      }
      loadOverview();
    } catch (err) {
      alert(toPersianError(err, null, 'ارتباط با سرور برای حذف دانش‌آموز برقرار نشد.'));
    }
  });

  els.qType.addEventListener('change', () => {
    els.mcqBuilder.classList.toggle('hidden', els.qType.value !== 'mcq');
  });

  els.addQuestionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.currentSession) return;
    const promptText = els.qPrompt.value.trim();
    if (!promptText) {
      alert('لطفاً متن سوال را وارد کنید.');
      els.qPrompt.focus();
      return;
    }
    const diagramRaw = els.qDiagramJson ? els.qDiagramJson.value.trim() : '';
    if (diagramRaw) {
      try {
        JSON.parse(diagramRaw);
      } catch {
        alert('فرمت JSON نمودار هندسی معتبر نیست. لطفاً ساختار آن را بررسی کنید.');
        if (els.qDiagramJson) els.qDiagramJson.focus();
        return;
      }
    }
    const options = Array.from(document.querySelectorAll('.mcq-opt-input')).map((i) => i.value.trim());
    if (els.qType.value === 'mcq' && options.filter(Boolean).length < 2) {
      alert('برای سوال چهارگزینه‌ای، حداقل ۲ گزینه وارد کنید.');
      return;
    }
    const submitBtn = els.addQuestionForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const res = await fetch('/api/teacher/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: state.currentSession.id,
          type: els.qType.value,
          targetStudentId: els.qTarget.value || null,
          prompt: promptText,
          options,
          correctOption: els.qCorrect.value,
          correctAnswer: els.qCorrectAnswer.value,
          hint: els.qHint ? els.qHint.value : '',
          diagram_json: diagramRaw,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        els.qPrompt.value = '';
        els.qCorrectAnswer.value = '';
        if (els.qHint) els.qHint.value = '';
        if (els.qDiagramJson) els.qDiagramJson.value = '';
        document.querySelectorAll('.mcq-opt-input').forEach((i) => (i.value = ''));
        els.qCorrect.value = '';
        loadOverview();
      } else {
        alert(toPersianError(data.error, res, 'خطا در ثبت سوال.'));
      }
    } catch (err) {
      alert(toPersianError(err, null, 'ارتباط با سرور برای ثبت سوال برقرار نشد.'));
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  els.questionsManageList.addEventListener('click', async (e) => {
    const btn = e.target.closest('.del-question-btn');
    if (!btn) return;
    if (!confirm('این سوال حذف شود؟')) return;
    try {
      const res = await fetch(`/api/teacher/questions/${btn.dataset.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(toPersianError(data.error, res, 'خطا در حذف سوال.'));
        return;
      }
      loadOverview();
    } catch (err) {
      alert(toPersianError(err, null, 'ارتباط با سرور برای حذف سوال برقرار نشد.'));
    }
  });

  // Teacher Lesson Audio & Notes handlers
  if (els.teacherAudioUploadBtn) {
    els.teacherAudioUploadBtn.addEventListener('click', async () => {
      if (!state.currentSession) return;
      const file = els.teacherAudioInput && els.teacherAudioInput.files && els.teacherAudioInput.files[0];
      if (!file) {
        els.teacherAudioStatus.innerHTML = '<div class="alert alert-danger">لطفاً ابتدا یک فایل صوتی انتخاب کنید.</div>';
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        els.teacherAudioStatus.innerHTML = '<div class="alert alert-danger">حجم فایل صوتی نباید بیشتر از ۱۰ مگابایت باشد.</div>';
        return;
      }
      els.teacherAudioUploadBtn.disabled = true;
      els.teacherAudioStatus.innerHTML = '<span class="badge badge-warning">در حال آپلود ویس...</span>';
      try {
        const res = await fetch('/api/teacher/audio', {
          method: 'POST',
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
          },
          body: file,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          els.teacherAudioStatus.innerHTML = `<div class="alert alert-danger">${escapeHtml(toPersianError(data.error, res, 'خطا در آپلود ویس.'))}</div>`;
          return;
        }
        const audioUrl = data.audio_url || data.url;
        if (els.lessonAudioUrlInput) els.lessonAudioUrlInput.value = audioUrl;
        const patchRes = await fetch(`/api/teacher/sessions/${state.currentSession.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lesson_audio_url: audioUrl }),
        });
        if (patchRes.ok) {
          state.currentSession.lesson_audio_url = audioUrl;
          renderTeacherAudioPanel(audioUrl);
          renderTeacherLessonPreview();
          els.teacherAudioStatus.innerHTML = '<div class="alert alert-success">ویس آموزشی آپلود و به کلاس متصل شد ✓</div>';
          if (els.teacherAudioInput) els.teacherAudioInput.value = '';
        } else {
          const patchData = await patchRes.json().catch(() => ({}));
          els.teacherAudioStatus.innerHTML = `<div class="alert alert-danger">${escapeHtml(toPersianError(patchData.error, patchRes, 'فایل آپلود شد اما اتصال آن به کلاس ناموفق بود.'))}</div>`;
        }
      } catch (err) {
        els.teacherAudioStatus.innerHTML = `<div class="alert alert-danger">${escapeHtml(toPersianError(err, null, 'ارتباط با سرور برای آپلود ویس ناموفق بود.'))}</div>`;
      } finally {
        els.teacherAudioUploadBtn.disabled = false;
      }
    });
  }

  if (els.clearAudioBtn) {
    els.clearAudioBtn.addEventListener('click', async () => {
      if (!state.currentSession) return;
      try {
        const res = await fetch(`/api/teacher/sessions/${state.currentSession.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lesson_audio_url: '' }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          if (els.teacherAudioStatus) {
            els.teacherAudioStatus.innerHTML = `<div class="alert alert-danger">${escapeHtml(toPersianError(data.error, res, 'خطا در حذف ویس کلاس.'))}</div>`;
          }
          return;
        }
        if (els.lessonAudioUrlInput) els.lessonAudioUrlInput.value = '';
        state.currentSession.lesson_audio_url = '';
        renderTeacherAudioPanel('');
        renderTeacherLessonPreview();
        if (els.teacherAudioStatus) {
          els.teacherAudioStatus.innerHTML = '<div class="alert alert-success">ویس کلاس حذف شد.</div>';
        }
      } catch (err) {
        if (els.teacherAudioStatus) {
          els.teacherAudioStatus.innerHTML = `<div class="alert alert-danger">${escapeHtml(toPersianError(err, null, 'ارتباط با سرور برای حذف ویس برقرار نشد.'))}</div>`;
        }
      }
    });
  }

  if (els.lessonNotesForm) {
    els.lessonNotesForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.currentSession) return;
      const rawText = els.lessonNotesEditor ? els.lessonNotesEditor.value : '';
      const trimmed = rawText.trim();
      let notesPayload = rawText;
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          notesPayload = JSON.parse(trimmed);
        } catch {
          els.lessonSaveStatus.className = 'alert alert-danger';
          els.lessonSaveStatus.textContent = 'فرمت JSON درسنامه معتبر نیست. لطفاً آکولادها و کاماها را بررسی کنید.';
          els.lessonSaveStatus.classList.remove('hidden');
          return;
        }
      }
      const audioUrl = els.lessonAudioUrlInput ? els.lessonAudioUrlInput.value.trim() : '';
      els.saveLessonBtn.disabled = true;
      try {
        const res = await fetch(`/api/teacher/sessions/${state.currentSession.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lesson_notes: notesPayload, lesson_audio_url: audioUrl }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.session) {
          state.currentSession.lesson_notes = data.session.lesson_notes;
          state.currentSession.lesson_notes_raw = data.session.lesson_notes_raw;
          state.currentSession.lesson_audio_url = data.session.lesson_audio_url;
          renderTeacherAudioPanel(data.session.lesson_audio_url || '');
          renderTeacherLessonPreview();
          els.lessonSaveStatus.className = 'badge badge-success';
          els.lessonSaveStatus.textContent = 'درسنامه و صوت با موفقیت ذخیره شد ✓';
          els.lessonSaveStatus.classList.remove('hidden');
        } else {
          els.lessonSaveStatus.className = 'alert alert-danger';
          els.lessonSaveStatus.textContent = toPersianError(data.error, res, 'خطا در ذخیره درسنامه.');
          els.lessonSaveStatus.classList.remove('hidden');
        }
      } catch (err) {
        els.lessonSaveStatus.className = 'alert alert-danger';
        els.lessonSaveStatus.textContent = toPersianError(err, null, 'ارتباط با سرور برای ذخیره درسنامه برقرار نشد.');
        els.lessonSaveStatus.classList.remove('hidden');
      } finally {
        els.saveLessonBtn.disabled = false;
      }
    });
  }

  if (els.teacherLessonPreview) {
    els.teacherLessonPreview.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-preview-tab]');
      if (tab) {
        state.previewLessonTab = tab.dataset.previewTab || 'overview';
        renderTeacherLessonPreview();
        return;
      }
      const videoBtn = e.target.closest('.lesson-video-play-btn');
      if (videoBtn) {
        const cardEl = videoBtn.closest('.lesson-video-card');
        const uid = videoBtn.dataset.videoUid || '';
        const slot = cardEl && cardEl.querySelector('.lesson-video-slot');
        if (!slot || !uid) return;
        if (videoBtn.dataset.playing === '1') {
          slot.innerHTML = '';
          delete videoBtn.dataset.playing;
          videoBtn.textContent = '▶ پخش ویدئو همین‌جا';
          videoBtn.classList.remove('btn-danger');
          videoBtn.classList.add('btn-primary');
        } else {
          const title = videoBtn.dataset.videoTitle || 'ویدئوی آموزشی آپارات';
          slot.innerHTML = `<div class="aparat-embed-wrap"><iframe src="https://www.aparat.com/video/video/embed/videohash/${encodeURIComponent(uid)}/vt/frame" title="${escapeHtml(title)}" allow="autoplay; fullscreen" allowfullscreen></iframe></div>`;
          videoBtn.dataset.playing = '1';
          videoBtn.textContent = '✕ بستن ویدئو';
          videoBtn.classList.remove('btn-primary');
          videoBtn.classList.add('btn-danger');
        }
      }
    });
  }

  async function performStudentUnlock(studentId, mode) {
    const msg =
      mode === 'device_only'
        ? 'قفل گوشی این دانش‌آموز باز شود تا بتواند با همان شماره از دستگاه دیگری ادامه دهد؟'
        : 'آیا مطمئن هستید؟ با ریست کامل، تمام پاسخ‌های تستی، برگه‌های ارسالی، نمره و قفل ورود این دانش‌آموز پاک می‌شود تا بتواند مجدداً با شماره خودش وارد شود و تمرین را از ابتدا حل کند.';
    if (!confirm(msg)) return false;
    try {
      const res = await fetch(`/api/teacher/students/${studentId}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(toPersianError(data.error, res, 'خطا در ریست وضعیت دانش‌آموز.'));
        return false;
      }
      await loadOverview();
      return true;
    } catch (err) {
      alert(toPersianError(err, null, 'ارتباط با سرور برای تغییر وضعیت قفل دانش‌آموز برقرار نشد.'));
      return false;
    }
  }

  els.monitorTbody.addEventListener('click', async (e) => {
    const zoomImg = e.target.closest('.zoomable-thumb');
    if (zoomImg) {
      openImageZoom(zoomImg.dataset.zoomSrc, zoomImg.dataset.zoomTitle);
      return;
    }
    const inspectBtn = e.target.closest('.inspect-btn');
    if (inspectBtn) {
      openAnswersModal(Number(inspectBtn.dataset.id));
      return;
    }
    const unlockBtn = e.target.closest('.unlock-btn');
    if (unlockBtn) {
      await performStudentUnlock(Number(unlockBtn.dataset.id), unlockBtn.dataset.mode);
    }
  });

  els.answersModalBody.addEventListener('click', async (e) => {
    const resetBtn = e.target.closest('.modal-full-reset-btn');
    if (resetBtn) {
      resetBtn.disabled = true;
      const done = await performStudentUnlock(Number(resetBtn.dataset.id), 'full_reset');
      if (done) {
        els.answersModal.classList.add('hidden');
      } else {
        resetBtn.disabled = false;
      }
      return;
    }
    const target = e.target.closest('.zoomable-thumb, .zoom-open-btn');
    if (!target) return;
    openImageZoom(target.dataset.zoomSrc, target.dataset.zoomTitle);
  });

  els.answersModalBody.addEventListener('submit', async (e) => {
    const form = e.target.closest('#student-grade-form');
    if (!form) return;
    e.preventDefault();
    const studentId = Number(form.dataset.studentId);
    const saveBtn = form.querySelector('#save-grade-btn');
    const statusEl = form.querySelector('#grade-save-status');
    const scoreRaw = normalizeNumberString(form.querySelector('#grade-score-input').value);
    const maxRaw = normalizeNumberString(form.querySelector('#grade-max-input').value);
    const feedback = form.querySelector('#grade-feedback-input').value;
    const neatness = form.querySelector('#grade-neatness-chk').checked;

    const maxNum = maxRaw === '' ? 20 : Number(maxRaw);
    if (Number.isNaN(maxNum) || maxNum <= 0 || maxNum > 1000) {
      if (statusEl) {
        statusEl.className = 'alert alert-danger';
        statusEl.textContent = 'سقف نمره باید عددی معتبر و بزرگ‌تر از صفر باشد.';
        statusEl.classList.remove('hidden');
      }
      return;
    }
    if (scoreRaw !== '' && (Number.isNaN(Number(scoreRaw)) || Number(scoreRaw) < 0)) {
      if (statusEl) {
        statusEl.className = 'alert alert-danger';
        statusEl.textContent = 'لطفاً یک عدد معتبر و غیرمنفی برای نمره تشریحی وارد کنید.';
        statusEl.classList.remove('hidden');
      }
      return;
    }
    if (scoreRaw !== '' && Number(scoreRaw) > maxNum) {
      if (statusEl) {
        statusEl.className = 'alert alert-danger';
        statusEl.textContent = `نمره تشریحی نمی‌تواند بیشتر از سقف نمره (${toPersianDigits(maxNum)}) باشد.`;
        statusEl.classList.remove('hidden');
      }
      return;
    }

    if (saveBtn) saveBtn.disabled = true;
    try {
      const res = await fetch(`/api/teacher/students/${studentId}/grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          descriptiveScore: scoreRaw === '' ? null : scoreRaw,
          descriptiveMax: maxRaw === '' ? 20 : maxRaw,
          teacherFeedback: feedback,
          neatnessBadge: neatness,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (statusEl) {
          statusEl.className = 'alert alert-danger';
          statusEl.textContent = toPersianError(data.error, res, 'خطا در ثبت نمره.');
          statusEl.classList.remove('hidden');
        }
        return;
      }

      if (data.student) {
        const idx = state.students.findIndex((s) => s.id === studentId);
        if (idx !== -1) {
          state.students[idx] = { ...state.students[idx], ...data.student };
        }
        renderMonitorTable();
        renderStudentModalContent(data.student);
        const refreshedStatus = els.answersModalBody.querySelector('#grade-save-status');
        if (refreshedStatus) {
          refreshedStatus.className = 'alert alert-success';
          refreshedStatus.textContent = 'نمره تشریحی و بازخورد معلم با موفقیت ثبت شد ✓';
          refreshedStatus.classList.remove('hidden');
        }
      }
    } catch (err) {
      if (statusEl) {
        statusEl.className = 'alert alert-danger';
        statusEl.textContent = toPersianError(err, null, 'ارتباط با سرور برای ثبت نمره برقرار نشد.');
        statusEl.classList.remove('hidden');
      }
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  });

  els.closeAnswersModal.addEventListener('click', () => {
    els.answersModal.classList.add('hidden');
  });
  els.answersModal.addEventListener('click', (e) => {
    if (e.target === els.answersModal) els.answersModal.classList.add('hidden');
  });

  if (els.closeZoomModal) {
    els.closeZoomModal.addEventListener('click', closeImageZoom);
  }
  if (els.imageZoomModal) {
    els.imageZoomModal.addEventListener('click', (e) => {
      if (e.target === els.imageZoomModal) closeImageZoom();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (els.imageZoomModal && !els.imageZoomModal.classList.contains('hidden')) {
      closeImageZoom();
    } else if (els.answersModal && !els.answersModal.classList.contains('hidden')) {
      els.answersModal.classList.add('hidden');
    } else if (els.newSessionModal && !els.newSessionModal.classList.contains('hidden')) {
      els.newSessionModal.classList.add('hidden');
    }
  });

  async function init() {
    try {
      const initialIntro = showIntro(950, 'در حال آماده‌سازی پنل مدیریت معلم...');
      await Promise.all([checkAuth(), initialIntro]);
    } finally {
      hideIntro();
    }
  }

  init();
})();
