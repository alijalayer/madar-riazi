(function () {
  const DEVICE_TOKEN_STORAGE_KEY = 'cep_device_token';
  const STUDENT_SESSION_TOKEN_STORAGE_KEY = 'cep_student_session_token';

  function safeStorageGet(key) {
    try {
      return localStorage.getItem(key) || '';
    } catch {
      return '';
    }
  }

  function safeStorageSet(key, value) {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {}
  }

  const state = {
    sessions: [],
    activeSession: null,
    students: [],
    honorRoll: [],
    selectedStudent: null,
    deviceToken: safeStorageGet(DEVICE_TOKEN_STORAGE_KEY),
    studentSessionToken: safeStorageGet(STUDENT_SESSION_TOKEN_STORAGE_KEY),
    workspaceSession: null,
    studentInfo: null,
    questions: [],
    answersMap: new Map(),
    uploads: [],
    lastSubmissionResult: null,
    alreadySubmitted: false,
    timerInterval: null,
    remainingSeconds: null,
    deadlineMs: null,
    publicTab: 'lesson',
    publicLessonTab: 'overview',
    publicPracticeCategory: 'all',
    publicPracticeAnswers: {},
    publicPracticeHints: new Set(),
    profileTab: 'exercise',
    workspaceTab: 'all',
    workspaceLessonTab: 'overview',
    lessonAccordions: {},
    checklistDone: new Set(),
    labs: {
      pub: {
        tri: { a: 6, b: 8, c: 10 },
        clock: { hour: 3, customAngle: 60, activeAngle: 90, source: 'hour' },
        transform: 'translate',
      },
      dir: {
        tri: { a: 6, b: 8, c: 10 },
        clock: { hour: 3, customAngle: 60, activeAngle: 90, source: 'hour' },
        transform: 'translate',
      },
      ws: {
        tri: { a: 6, b: 8, c: 10 },
        clock: { hour: 3, customAngle: 60, activeAngle: 90, source: 'hour' },
        transform: 'translate',
      },
    },
  };

  const PUBLIC_PRACTICE_STORAGE_KEY = 'cep_public_practice_v1';

  function loadPublicPracticeFromStorage() {
    try {
      const raw = localStorage.getItem(PUBLIC_PRACTICE_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function savePublicPracticeToStorage() {
    try {
      localStorage.setItem(PUBLIC_PRACTICE_STORAGE_KEY, JSON.stringify(state.publicPracticeAnswers));
    } catch {}
  }

  state.publicPracticeAnswers = loadPublicPracticeFromStorage();

  const STUDENT_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.8 3.6-6.5 8-6.5s8 2.7 8 6.5"/></svg>`;
  const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const BLOCKED_TEACHER_PHONES = new Set(['09000000000', '09000000001']);

  const els = {
    introOverlay: document.getElementById('intro-overlay'),
    introLoaderFill: document.getElementById('intro-loader-fill'),
    introStatusText: document.getElementById('intro-status-text'),
    roleGateView: document.getElementById('role-gate-view'),
    choosePublicHubBtn: document.getElementById('choose-public-hub-btn'),
    chooseStudentRole: document.getElementById('choose-student-role'),
    chooseTeacherRole: document.getElementById('choose-teacher-role'),
    navTeacherLink: document.getElementById('nav-teacher-link'),
    publicHubView: document.getElementById('public-hub-view'),
    publicBackHomeBtn: document.getElementById('public-back-home-btn'),
    publicGoProfileBtn: document.getElementById('public-go-profile-btn'),
    publicReturnProfileBtn: document.getElementById('public-return-profile-btn'),
    publicHubTabs: document.getElementById('public-hub-tabs'),
    publicLessonPanel: document.getElementById('public-lesson-panel'),
    publicLessonContainer: document.getElementById('public-lesson-container'),
    publicPracticePanel: document.getElementById('public-practice-panel'),
    publicScoreCounter: document.getElementById('public-score-counter'),
    publicAnsweredCounter: document.getElementById('public-answered-counter'),
    publicPracticeResetBtn: document.getElementById('public-practice-reset-btn'),
    publicCatPills: document.getElementById('public-cat-pills'),
    publicPracticeList: document.getElementById('public-practice-list'),
    backToRolesBtn: document.getElementById('back-to-roles-btn'),
    directoryGoPublicBtn: document.getElementById('directory-go-public-btn'),
    directoryView: document.getElementById('directory-view'),
    profileView: document.getElementById('profile-view'),
    profileBackHomeBtn: document.getElementById('profile-back-home-btn'),
    profileStudentName: document.getElementById('profile-student-name'),
    profileClassBadge: document.getElementById('profile-class-badge'),
    profilePhoneText: document.getElementById('profile-phone-text'),
    profileAccessCode: document.getElementById('profile-access-code'),
    profileStatusBadge: document.getElementById('profile-status-badge'),
    profileNeatnessBadge: document.getElementById('profile-neatness-badge'),
    profileTabs: document.getElementById('profile-tabs'),
    profileTabExercise: document.getElementById('profile-tab-exercise'),
    profileExerciseLocked: document.getElementById('profile-exercise-locked'),
    profileLockedMsg: document.getElementById('profile-locked-msg'),
    jumpToGradesBtn: document.getElementById('jump-to-grades-btn'),
    profileExerciseActive: document.getElementById('profile-exercise-active'),
    profileTabGrades: document.getElementById('profile-tab-grades'),
    profileGradesStatusBox: document.getElementById('profile-grades-status-box'),
    sessionTitle: document.getElementById('session-title'),
    sessionDesc: document.getElementById('session-desc'),
    heroClassBadge: document.getElementById('hero-class-badge'),
    heroModeBadge: document.getElementById('hero-mode-badge'),
    classTabs: document.getElementById('class-tabs'),
    honorRollBox: document.getElementById('honor-roll-box'),
    noSessionBox: document.getElementById('no-session-box'),
    studentsBox: document.getElementById('students-box'),
    studentSearch: document.getElementById('student-search'),
    studentCountBadge: document.getElementById('student-count-badge'),
    studentsGrid: document.getElementById('students-grid'),
    loginModal: document.getElementById('login-modal'),
    modalStudentName: document.getElementById('modal-student-name'),
    loginModalNote: document.getElementById('login-modal-note'),
    loginForm: document.getElementById('login-form'),
    phoneInput: document.getElementById('phone-input'),
    loginAccessCodeGroup: document.getElementById('login-access-code-group'),
    loginAccessCodeInput: document.getElementById('login-access-code-input'),
    loginError: document.getElementById('login-error'),
    cancelLoginBtn: document.getElementById('cancel-login-btn'),
    confirmLoginBtn: document.getElementById('confirm-login-btn'),
    loginConfirmStep: document.getElementById('login-confirm-step'),
    loginConfirmPhoneDisplay: document.getElementById('login-confirm-phone-display'),
    editPhoneBtn: document.getElementById('edit-phone-btn'),
    confirmPhoneFinalBtn: document.getElementById('confirm-phone-final-btn'),
    workspaceSessionTitle: document.getElementById('workspace-session-title'),
    workspaceModeBadge: document.getElementById('workspace-mode-badge'),
    workspaceAccessCode: document.getElementById('workspace-access-code'),
    progressText: document.getElementById('progress-text'),
    progressFill: document.getElementById('progress-fill'),
    workspaceSectionTabs: document.getElementById('workspace-section-tabs'),
    questionNavStrip: document.getElementById('question-nav-strip'),
    workspaceLessonPanel: document.getElementById('workspace-lesson-panel'),
    workspaceAuthAlert: document.getElementById('workspace-auth-alert'),
    questionsContainer: document.getElementById('questions-container'),
    finalSubmitSeparator: document.getElementById('final-submit-separator'),
    finalSubmitCard: document.getElementById('final-submit-card'),
    finalSubmitBtn: document.getElementById('final-submit-btn'),
    saveStatus: document.getElementById('save-status'),
    timerBadge: document.getElementById('timer-badge'),
    submittedResultBox: document.getElementById('submitted-result-box'),
    submittedScoreSummary: document.getElementById('submitted-score-summary'),
    submittedDescriptiveNotice: document.getElementById('submitted-descriptive-notice'),
    toggleAnswerKeyBtn: document.getElementById('toggle-answer-key-btn'),
    studentAnswerKey: document.getElementById('student-answer-key'),
    progressModal: document.getElementById('progress-modal'),
    closeProgressModal: document.getElementById('close-progress-modal'),
    progressForm: document.getElementById('progress-form'),
    progressPhoneInput: document.getElementById('progress-phone-input'),
    progressCodeInput: document.getElementById('progress-code-input'),
    progressError: document.getElementById('progress-error'),
    progressSubmitBtn: document.getElementById('progress-submit-btn'),
    progressResults: document.getElementById('progress-results'),
  };

  let introTimer = null;
  let introRunId = 0;

  function toPersianDigits(value) {
    return String(value ?? '').replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
  }

  function toAsciiDigits(str) {
    return String(str || '')
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  }

  function normalizeIranPhone(raw) {
    let digits = toAsciiDigits(raw).replace(/[^\d+]/g, '');
    if (digits.startsWith('+98')) digits = '0' + digits.slice(3);
    else if (digits.startsWith('0098')) digits = '0' + digits.slice(4);
    else if (digits.startsWith('98') && digits.length === 12) digits = '0' + digits.slice(2);
    else if (digits.startsWith('9') && digits.length === 10) digits = '0' + digits;
    if (!/^09\d{9}$/.test(digits)) return null;
    return digits;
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

  function formatBytes(bytes) {
    if (!bytes) return '0 KB';
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} مگابایت`;
    return `${Math.max(1, Math.round(bytes / 1024))} کیلوبایت`;
  }

  function hideIntro() {
    clearTimeout(introTimer);
    document.body.classList.remove('is-intro-active');
    if (els.introOverlay) els.introOverlay.classList.add('is-hidden');
  }

  function showIntro(durationMs = 1100, statusMessage = 'در حال آماده‌سازی سامانه...') {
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

  function showSaveIndicator(text = 'ذخیره شد ✓') {
    els.saveStatus.textContent = text;
    els.saveStatus.classList.remove('hidden');
    clearTimeout(showSaveIndicator._t);
    showSaveIndicator._t = setTimeout(() => {
      els.saveStatus.classList.add('hidden');
    }, 2000);
  }

  // =========================================================================
  // Pure-Code SVG Geometry Diagram Renderer (All 16 Chapter 4 Diagram Kinds)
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
    let body = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="11" fill="#090b12" stroke="rgba(251,191,36,0.2)"/>`;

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
          const adj = Math.abs(idxMap[t.from] - idxMap[t.to]) === 1;
          if (adj) {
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
          [
            (rays[0] + rays[1]) / 2,
            (rays[1] + rays[2]) / 2,
          ].forEach((mDeg) => {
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
        const rawAng = Number(spec.angle1 || 50);
        const ang = Math.max(28, Math.min(152, rawAng));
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
          const pts = [
            [86, 36],
            [234, 36],
            [234, 130],
            [160, 88],
            [86, 130],
          ];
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
          const pts = [
            [160, 26],
            [240, 82],
            [160, 138],
            [80, 82],
          ];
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
          const pts = [
            [160, 26],
            [95, 134],
            [225, 134],
          ];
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

  // =========================================================================
  // Pure-Code Interactive SVG Geometry Labs + Lazy Aparat Videos + Lesson UI
  // =========================================================================
  function getLabState(scope) {
    const key = scope === 'ws' ? 'ws' : scope === 'pub' ? 'pub' : 'dir';
    return state.labs[key];
  }

  function computeTriangleIneqView(tri) {
    const a = Math.max(2, Math.min(15, Number(tri.a || 6)));
    const b = Math.max(2, Math.min(15, Number(tri.b || 8)));
    const c = Math.max(2, Math.min(15, Number(tri.c || 10)));
    const diff = Math.abs(a - b);
    const sum = a + b;
    const valid = a + b > c && a + c > b && b + c > a;

    const W = 320;
    const H = 186;
    let body = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="#070910" stroke="rgba(56,189,248,0.2)"/>`;

    if (valid) {
      const cosB = Math.max(-0.9999, Math.min(0.9999, (c * c + a * a - b * b) / (2 * c * a)));
      const sinB = Math.sqrt(Math.max(0, 1 - cosB * cosB));
      const B0 = [0, 0];
      const C0 = [c, 0];
      const A0 = [a * cosB, -a * sinB];
      const minX = Math.min(B0[0], C0[0], A0[0]);
      const maxX = Math.max(B0[0], C0[0], A0[0]);
      const minY = A0[1];
      const maxY = 0;
      const spanX = Math.max(1, maxX - minX);
      const spanY = Math.max(1, maxY - minY);
      const scale = Math.min(198 / spanX, 96 / spanY);
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      const mapP = (p) => [160 + (p[0] - midX) * scale, 98 + (p[1] - midY) * scale];
      const A = mapP(A0);
      const B = mapP(B0);
      const C = mapP(C0);
      const gx = (A[0] + B[0] + C[0]) / 3;
      const gy = (A[1] + B[1] + C[1]) / 3;

      const pushOut = (p, dist) => {
        const dx = p[0] - gx;
        const dy = p[1] - gy;
        const len = Math.hypot(dx, dy) || 1;
        return [p[0] + (dx / len) * dist, p[1] + (dy / len) * dist];
      };
      const midPush = (p1, p2, dist) => pushOut([(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2], dist);

      body += svgSmallTriangle([A, B, C], '#34d399', 'rgba(52,211,153,0.16)');
      [
        [A, 'A'],
        [B, 'B'],
        [C, 'C'],
      ].forEach(([pt, lbl]) => {
        const lp = pushOut(pt, 14);
        body += `<circle cx="${pt[0].toFixed(1)}" cy="${pt[1].toFixed(1)}" r="4" fill="#fbbf24" stroke="#070910" stroke-width="1.4"/>`;
        body += svgText(lp[0], lp[1], lbl, { fill: '#fef3c7', size: 11.5 });
      });

      const labA = midPush(A, B, 14);
      const labB = midPush(A, C, 14);
      const labC = midPush(B, C, 14);
      body += svgText(labA[0], labA[1], `a=${toPersianDigits(a)}`, { fill: '#34d399', size: 11 });
      body += svgText(labB[0], labB[1], `b=${toPersianDigits(b)}`, { fill: '#fbbf24', size: 11 });
      body += svgText(labC[0], labC[1], `c=${toPersianDigits(c)}`, { fill: '#38bdf8', size: 11 });
    } else {
      const totalSpan = Math.max(a + b, c, 10);
      const unitPx = 210 / totalSpan;
      let B, C, A1, A2;
      if (c >= a + b) {
        B = [160 - (c * unitPx) / 2, 134];
        C = [160 + (c * unitPx) / 2, 134];
        const rad = ((c === a + b ? 4 : 18) * Math.PI) / 180;
        A1 = [B[0] + a * unitPx * Math.cos(rad), B[1] - a * unitPx * Math.sin(rad)];
        A2 = [C[0] - b * unitPx * Math.cos(rad), C[1] - b * unitPx * Math.sin(rad)];
      } else {
        const maxArm = Math.max(a, b);
        const sideUnit = Math.min(unitPx, 105 / Math.max(1, maxArm));
        B = [160 - (c * sideUnit) / 2, 138];
        C = [160 + (c * sideUnit) / 2, 138];
        if (a >= b) {
          A1 = [B[0] + a * sideUnit * Math.cos((46 * Math.PI) / 180), B[1] - a * sideUnit * Math.sin((46 * Math.PI) / 180)];
          A2 = [C[0] + b * sideUnit * Math.cos((118 * Math.PI) / 180), C[1] - b * sideUnit * Math.sin((118 * Math.PI) / 180)];
        } else {
          A2 = [C[0] - b * sideUnit * Math.cos((46 * Math.PI) / 180), C[1] - b * sideUnit * Math.sin((46 * Math.PI) / 180)];
          A1 = [B[0] - a * sideUnit * Math.cos((118 * Math.PI) / 180), B[1] - a * sideUnit * Math.sin((118 * Math.PI) / 180)];
        }
      }
      body += `<line x1="${B[0].toFixed(1)}" y1="${B[1].toFixed(1)}" x2="${C[0].toFixed(1)}" y2="${C[1].toFixed(1)}" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>`;
      body += `<line x1="${B[0].toFixed(1)}" y1="${B[1].toFixed(1)}" x2="${A1[0].toFixed(1)}" y2="${A1[1].toFixed(1)}" stroke="#f87171" stroke-width="2.6" stroke-linecap="round"/>`;
      body += `<line x1="${C[0].toFixed(1)}" y1="${C[1].toFixed(1)}" x2="${A2[0].toFixed(1)}" y2="${A2[1].toFixed(1)}" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round"/>`;
      body += `<line x1="${A1[0].toFixed(1)}" y1="${A1[1].toFixed(1)}" x2="${A2[0].toFixed(1)}" y2="${A2[1].toFixed(1)}" stroke="#f87171" stroke-width="1.8" stroke-dasharray="4 3"/>`;
      body += `<circle cx="${B[0].toFixed(1)}" cy="${B[1].toFixed(1)}" r="3.8" fill="#38bdf8"/>`;
      body += `<circle cx="${C[0].toFixed(1)}" cy="${C[1].toFixed(1)}" r="3.8" fill="#38bdf8"/>`;
      body += `<circle cx="${A1[0].toFixed(1)}" cy="${A1[1].toFixed(1)}" r="3.8" fill="#f87171"/>`;
      body += `<circle cx="${A2[0].toFixed(1)}" cy="${A2[1].toFixed(1)}" r="3.8" fill="#fbbf24"/>`;
      body += svgText((B[0] + C[0]) / 2, B[1] + 15, `c=${toPersianDigits(c)}`, { fill: '#38bdf8', size: 11 });
      body += svgText((B[0] + A1[0]) / 2 - 8, (B[1] + A1[1]) / 2 - 12, `a=${toPersianDigits(a)}`, { fill: '#fca5a5', size: 11 });
      body += svgText((C[0] + A2[0]) / 2 + 8, (C[1] + A2[1]) / 2 - 12, `b=${toPersianDigits(b)}`, { fill: '#fde68a', size: 11 });
      body += svgText(160, 22, c === sum || c === diff ? 'سه نقطه هم‌خط شدند (شکل بسته نشد)' : 'اضلاع به هم نمی‌رسند!', { fill: '#fca5a5', size: 11 });
    }

    const svg = `<svg viewBox="0 0 ${W} ${H}" class="lesson-lab-svg" dir="ltr" role="img" aria-label="آزمایشگاه نامساوی مثلث">${body}</svg>`;
    const readout = `
      <span class="badge badge-neutral">|a - b| = ${toPersianDigits(diff)}</span>
      <span class="badge badge-primary">c = ${toPersianDigits(c)}</span>
      <span class="badge badge-neutral">a + b = ${toPersianDigits(sum)}</span>
      <span class="badge ${valid ? 'badge-success' : 'badge-danger'}">${toPersianDigits(diff)} ${diff < c ? '<' : '≮'} ${toPersianDigits(c)} ${c < sum ? '<' : '≮'} ${toPersianDigits(sum)}</span>
    `;
    let verdictText = '';
    if (valid) {
      verdictText = `✅ مثلث ساخته می‌شود! شرط |a - b| < c < a + b برقرار است: ${toPersianDigits(diff)} < ${toPersianDigits(c)} < ${toPersianDigits(sum)}`;
    } else if (c === sum || c === diff) {
      verdictText = `❌ مثلث ساخته نمی‌شود! مساوی شده است (${toPersianDigits(c)} برابر با ${c === sum ? 'مجموع' : 'تفاضل'} است)؛ سه نقطه روی یک خط راست می‌افتند.`;
    } else {
      verdictText = `❌ مثلث ساخته نمی‌شود! ضلع‌ها به هم نمی‌رسند؛ شرط |a - b| < c < a + b برقرار نیست.`;
    }
    return { svg, readout, verdictText, valid };
  }

  function computeAngleClockView(clockState) {
    const hour = Math.max(1, Math.min(12, Number(clockState.hour || 3)));
    const customAngle = Math.max(15, Math.min(165, Number(clockState.customAngle || 60)));
    const hMod = hour % 12;
    const clockDiff = Math.min(hMod, 12 - hMod);
    const clockAngle = clockDiff * 30;
    const activeAngle = clockState.source === 'hour' ? clockAngle : customAngle;

    const W = 320;
    const H = 186;
    let body = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="#070910" stroke="rgba(56,189,248,0.2)"/>`;

    // Left: Live Analog Clock
    const cx = 82;
    const cy = 94;
    const R = 56;
    body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#111422" stroke="#fbbf24" stroke-width="2.2"/>`;
    for (let i = 0; i < 12; i++) {
      const deg = 90 - i * 30;
      const p1 = svgPolar(cx, cy, R - 7, deg);
      const p2 = svgPolar(cx, cy, R - 2, deg);
      body += `<line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" stroke="#9ca3af" stroke-width="${i % 3 === 0 ? 2 : 1.1}"/>`;
    }
    body += svgText(cx, cy - R + 14, '۱۲', { fill: '#fde68a', size: 10 });
    body += svgText(cx + R - 13, cy + 1, '۳', { fill: '#fde68a', size: 10 });
    body += svgText(cx, cy + R - 12, '۶', { fill: '#fde68a', size: 10 });
    body += svgText(cx - R + 13, cy + 1, '۹', { fill: '#fde68a', size: 10 });

    const hDeg = 90 - hMod * 30;
    const mDeg = 90;
    if (clockAngle > 0) {
      let d1 = hDeg;
      let d2 = mDeg;
      if (hMod > 6) {
        d1 = mDeg;
        d2 = hDeg < 0 ? hDeg + 360 : hDeg;
      }
      body += `<path d="${svgArcPath(cx, cy, 22, d1, d2)}" fill="none" stroke="#34d399" stroke-width="2.4"/>`;
    }
    const mTip = svgPolar(cx, cy, 42, mDeg);
    const hTip = svgPolar(cx, cy, 29, hDeg);
    body += `<line x1="${cx}" y1="${cy}" x2="${mTip.x.toFixed(1)}" y2="${mTip.y.toFixed(1)}" stroke="#38bdf8" stroke-width="2.3" stroke-linecap="round"/>`;
    body += `<line x1="${cx}" y1="${cy}" x2="${hTip.x.toFixed(1)}" y2="${hTip.y.toFixed(1)}" stroke="#fbbf24" stroke-width="3.2" stroke-linecap="round"/>`;
    body += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#fef3c7"/>`;
    body += svgText(cx, 170, `ساعت ${toPersianDigits(hour)}:۰۰ (${toPersianDigits(clockAngle)}°)`, { fill: '#7dd3fc', size: 10.5 });

    // Divider
    body += `<line x1="158" y1="16" x2="158" y2="170" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>`;

    // Right: Protractor & Complementary/Supplementary Arc
    const ox = 238;
    const oy = 132;
    const rayL = 62;
    body += `<path d="${svgArcPath(ox, oy, 54, 0, 180)}" fill="rgba(56,189,248,0.05)" stroke="rgba(148,163,184,0.35)" stroke-width="1.3"/>`;
    [30, 60, 90, 120, 150].forEach((tDeg) => {
      const tp1 = svgPolar(ox, oy, 50, tDeg);
      const tp2 = svgPolar(ox, oy, 54, tDeg);
      body += `<line x1="${tp1.x.toFixed(1)}" y1="${tp1.y.toFixed(1)}" x2="${tp2.x.toFixed(1)}" y2="${tp2.y.toFixed(1)}" stroke="rgba(148,163,184,0.5)" stroke-width="1"/>`;
    });
    // 180° reference extension
    body += `<line x1="${ox}" y1="${oy}" x2="${ox - 64}" y2="${oy}" stroke="rgba(244,114,182,0.45)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    // 90° reference vertical
    body += `<line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - 62}" stroke="rgba(56,189,248,0.45)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    body += svgText(ox, oy - 68, '۹۰°', { fill: '#7dd3fc', size: 9.5 });

    // Complementary arc
    if (activeAngle > 0 && activeAngle < 90) {
      body += `<path d="${svgArcPath(ox, oy, 38, activeAngle, 90)}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="3 2"/>`;
    }
    // Supplementary arc
    if (activeAngle > 0 && activeAngle < 180) {
      body += `<path d="${svgArcPath(ox, oy, 46, activeAngle, 180)}" fill="none" stroke="#f472b6" stroke-width="1.8" stroke-dasharray="3 2"/>`;
    }
    // Active angle arc & rays
    if (activeAngle > 0 && activeAngle < 360) {
      body += `<path d="${svgArcPath(ox, oy, 24, 0, activeAngle)}" fill="none" stroke="#34d399" stroke-width="2.6"/>`;
    }
    const rTip = svgPolar(ox, oy, rayL, activeAngle);
    body += `<line x1="${ox}" y1="${oy}" x2="${ox + rayL}" y2="${oy}" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>`;
    body += `<line x1="${ox}" y1="${oy}" x2="${rTip.x.toFixed(1)}" y2="${rTip.y.toFixed(1)}" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>`;
    body += `<circle cx="${ox}" cy="${oy}" r="3.6" fill="#fef3c7"/>`;
    body += svgText(ox, 170, `θ = ${toPersianDigits(activeAngle)}°`, { fill: '#34d399', size: 11.5 });

    let angleType = 'صفر درجه';
    if (activeAngle > 0 && activeAngle < 90) angleType = 'تند (حاده)';
    else if (activeAngle === 90) angleType = 'راست (قائمه)';
    else if (activeAngle > 90 && activeAngle < 180) angleType = 'باز (منفرجه)';
    else if (activeAngle === 180) angleType = 'نیم‌صفحه';

    const compText = activeAngle <= 90 ? `${toPersianDigits(90 - activeAngle)}°` : 'ندارد (θ > ۹۰°)';
    const suppText = `${toPersianDigits(180 - activeAngle)}°`;

    const svg = `<svg viewBox="0 0 ${W} ${H}" class="lesson-lab-svg" dir="ltr" role="img" aria-label="آزمایشگاه ساعت و زاویه‌سنج">${body}</svg>`;
    const readout = `
      <span class="badge badge-primary">زاویه فعال: ${toPersianDigits(activeAngle)}°</span>
      <span class="badge badge-success">نوع: ${angleType}</span>
      <span class="badge badge-neutral">متمم (۹۰ - θ): ${compText}</span>
      <span class="badge badge-warning">مکمل (۱۸۰ - θ): ${suppText}</span>
    `;
    const verdictText = `زاویه ساعت ${toPersianDigits(hour)}:۰۰ برابر ${toPersianDigits(clockAngle)}° است. برای زاویه فعال θ = ${toPersianDigits(activeAngle)}° (${angleType}): متمم = ${compText} و مکمل = ${suppText}.`;

    return { svg, readout, verdictText, activeAngle };
  }

  function computeTransformsView(mode) {
    const W = 320;
    const H = 204;
    const ox = 160;
    const oy = 102;
    const step = 18;
    const mapPt = ([x, y]) => [ox + x * step, oy - y * step];
    const orig = [
      [1, 1],
      [4, 1],
      [1, 3],
    ];
    let img = orig;
    let title = '';
    let isReversed = false;
    let extraSvg = '';

    switch (mode) {
      case 'reflect':
        img = orig.map(([x, y]) => [-x, y]);
        title = 'تقارن محوری نسبت به محور عمودی (محور y)';
        isReversed = true;
        extraSvg += `<line x1="${ox}" y1="12" x2="${ox}" y2="${H - 12}" stroke="#f472b6" stroke-width="2.4" stroke-dasharray="5 3"/>`;
        orig.forEach((p, idx) => {
          const mp = mapPt(p);
          const mi = mapPt(img[idx]);
          extraSvg += `<line x1="${mp[0].toFixed(1)}" y1="${mp[1].toFixed(1)}" x2="${mi[0].toFixed(1)}" y2="${mi[1].toFixed(1)}" stroke="rgba(244,114,182,0.45)" stroke-width="1.3" stroke-dasharray="3 3"/>`;
        });
        break;
      case 'rot90cw':
        img = orig.map(([x, y]) => [y, -x]);
        title = 'دوران ۹۰° ساعت‌گرد حول مبدأ O';
        isReversed = false;
        extraSvg += `<path d="${svgArcPath(ox, oy, 38, 300, 35)}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3"/>`;
        break;
      case 'rot90ccw':
        img = orig.map(([x, y]) => [-y, x]);
        title = 'دوران ۹۰° پادساعت‌گرد حول مبدأ O';
        isReversed = false;
        extraSvg += `<path d="${svgArcPath(ox, oy, 38, 35, 130)}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3"/>`;
        break;
      case 'rot180':
        img = orig.map(([x, y]) => [-x, -y]);
        title = 'دوران ۱۸۰° حول مبدأ O (ساعت‌گرد = پادساعت‌گرد)';
        isReversed = false;
        extraSvg += `<path d="${svgArcPath(ox, oy, 38, 35, 215)}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3"/>`;
        break;
      case 'translate':
      default:
        img = orig.map(([x, y]) => [x + 3, y + 1]);
        title = 'انتقال (۳ واحد به راست، ۱ واحد به بالا)';
        isReversed = false;
        {
          const p1 = mapPt([2, 2]);
          const p2 = mapPt([5, 3]);
          extraSvg += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="4 3"/>`;
          extraSvg += `<circle cx="${p2[0]}" cy="${p2[1]}" r="3.4" fill="#38bdf8"/>`;
        }
        break;
    }

    let body = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="#070910" stroke="rgba(56,189,248,0.2)"/>`;
    for (let gx = -8; gx <= 8; gx++) {
      const px = ox + gx * step;
      body += `<line x1="${px}" y1="10" x2="${px}" y2="${H - 10}" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>`;
    }
    for (let gy = -5; gy <= 5; gy++) {
      const py = oy - gy * step;
      body += `<line x1="10" y1="${py}" x2="${W - 10}" y2="${py}" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>`;
    }
    body += `<line x1="10" y1="${oy}" x2="${W - 10}" y2="${oy}" stroke="rgba(148,163,184,0.5)" stroke-width="1.5"/>`;
    body += `<line x1="${ox}" y1="10" x2="${ox}" y2="${H - 10}" stroke="rgba(148,163,184,0.5)" stroke-width="1.5"/>`;
    body += `<circle cx="${ox}" cy="${oy}" r="3.2" fill="#e2e8f0"/>`;
    body += svgText(ox - 9, oy + 11, 'O', { fill: '#cbd5e1', size: 10 });

    body += extraSvg;

    const origPx = orig.map(mapPt);
    const imgPx = img.map(mapPt);
    const drawLabeledTri = (pts, names, stroke, fill, textCol) => {
      let out = svgSmallTriangle(pts, stroke, fill);
      const gx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3;
      const gy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
      pts.forEach((p, idx) => {
        const dx = p[0] - gx;
        const dy = p[1] - gy;
        const len = Math.hypot(dx, dy) || 1;
        const lx = p[0] + (dx / len) * 12;
        const ly = p[1] + (dy / len) * 12;
        out += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" fill="${stroke}"/>`;
        out += svgText(lx, ly, names[idx], { fill: textCol, size: 10.5 });
      });
      return out;
    };

    body += drawLabeledTri(origPx, ['A', 'B', 'C'], '#fbbf24', 'rgba(251,191,36,0.16)', '#fde68a');
    const imgColor = isReversed ? '#f472b6' : '#34d399';
    const imgFill = isReversed ? 'rgba(244,114,182,0.18)' : 'rgba(52,211,153,0.18)';
    const imgTxt = isReversed ? '#fbcfe8' : '#a7f3d0';
    body += drawLabeledTri(imgPx, ["A'", "B'", "C'"], imgColor, imgFill, imgTxt);

    const svg = `<svg viewBox="0 0 ${W} ${H}" class="lesson-lab-svg" dir="ltr" role="img" aria-label="آزمایشگاه تبدیلات هندسی">${body}</svg>`;
    const readout = `
      <span class="badge badge-primary">${title}</span>
      <span class="badge badge-success">هم‌نهشتی (اندازه و شکل): حفظ می‌شود ✓</span>
      <span class="badge ${isReversed ? 'badge-warning' : 'badge-success'}">جهت شکل: ${isReversed ? 'معکوس می‌شود ↺' : 'حفظ می‌شود ✓'}</span>
    `;
    const verdictText = isReversed
      ? `در تقارن محوری، طول ضلع‌ها و زاویه‌ها ثابت می‌ماند (مثلث A'B'C' با ABC هم‌نهشت است)، اما ترتیب رأس‌ها برعکس (معکوس / آینه‌ای) می‌شود.`
      : `در ${title}، هم اندازه شکل حفظ می‌شود (هم‌نهشتی برقرار است) و هم جهت شکل (ترتیب چرخش رأس‌ها) بدون تغییر باقی می‌ماند.`;

    return { svg, readout, verdictText, isReversed };
  }

  function renderLabCardHtml(labType, scope) {
    const ls = getLabState(scope);
    if (labType === 'triangle_ineq') {
      const view = computeTriangleIneqView(ls.tri);
      return `
        <div class="lesson-lab-card" data-lab-card="triangle_ineq" data-scope="${scope}">
          <div class="lesson-lab-header">
            <h4 class="lesson-lab-title">🔬 آزمایشگاه ۱: نامساوی مثلث (بازه ضلع سوم)</h4>
            <span class="badge badge-primary">تعاملی • زنده</span>
          </div>
          <p class="lesson-lab-sub">طول سه ضلع a، b و c را تغییر دهید و ببینید چه زمانی مثلث بسته می‌شود و چه زمانی نامساوی مثلث نقض می‌گردد.</p>
          <div class="lesson-lab-controls">
            <div class="lesson-lab-slider-row">
              <span class="lesson-lab-slider-label">ضلع اول (a):</span>
              <input type="range" class="lesson-lab-range" min="2" max="15" step="1" value="${ls.tri.a}" data-scope="${scope}" data-lab="triangle_ineq" data-param="a" aria-label="طول ضلع اول" />
              <span class="lesson-lab-val" data-lab-val="a">${toPersianDigits(ls.tri.a)}</span>
            </div>
            <div class="lesson-lab-slider-row">
              <span class="lesson-lab-slider-label">ضلع دوم (b):</span>
              <input type="range" class="lesson-lab-range" min="2" max="15" step="1" value="${ls.tri.b}" data-scope="${scope}" data-lab="triangle_ineq" data-param="b" aria-label="طول ضلع دوم" />
              <span class="lesson-lab-val" data-lab-val="b">${toPersianDigits(ls.tri.b)}</span>
            </div>
            <div class="lesson-lab-slider-row">
              <span class="lesson-lab-slider-label">ضلع سوم (c):</span>
              <input type="range" class="lesson-lab-range" min="2" max="15" step="1" value="${ls.tri.c}" data-scope="${scope}" data-lab="triangle_ineq" data-param="c" aria-label="طول ضلع سوم" />
              <span class="lesson-lab-val" data-lab-val="c">${toPersianDigits(ls.tri.c)}</span>
            </div>
          </div>
          <div class="lesson-lab-stage" data-lab-stage="triangle_ineq">${view.svg}</div>
          <div class="lesson-lab-readout" data-lab-readout="triangle_ineq">${view.readout}</div>
          <div class="lesson-lab-verdict ${view.valid ? 'is-ok' : 'is-bad'}" data-lab-verdict="triangle_ineq">${escapeHtml(view.verdictText)}</div>
        </div>
      `;
    }
    if (labType === 'angle_clock') {
      const view = computeAngleClockView(ls.clock);
      return `
        <div class="lesson-lab-card" data-lab-card="angle_clock" data-scope="${scope}">
          <div class="lesson-lab-header">
            <h4 class="lesson-lab-title">🕒 آزمایشگاه ۲: ساعت عقربه‌ای و متمم/مکمل زاویه</h4>
            <span class="badge badge-primary">تعاملی • زنده</span>
          </div>
          <p class="lesson-lab-sub">ساعت را روی ۱ تا ۱۲ جابه‌جا کنید یا زاویه دلخواه را روی نقاله تغییر دهید تا نوع زاویه، متمم و مکمل آن فوراً محاسبه شود.</p>
          <div class="lesson-lab-controls">
            <div class="lesson-lab-slider-row">
              <span class="lesson-lab-slider-label">ساعت عقربه‌ای (۱ تا ۱۲):</span>
              <input type="range" class="lesson-lab-range" min="1" max="12" step="1" value="${ls.clock.hour}" data-scope="${scope}" data-lab="angle_clock" data-param="hour" aria-label="ساعت عقربه‌ای" />
              <span class="lesson-lab-val" data-lab-val="hour">${toPersianDigits(ls.clock.hour)}:۰۰</span>
            </div>
            <div class="lesson-lab-slider-row">
              <span class="lesson-lab-slider-label">زاویه دلخواه (۱۵° تا ۱۶۵°):</span>
              <input type="range" class="lesson-lab-range" min="15" max="165" step="5" value="${ls.clock.customAngle}" data-scope="${scope}" data-lab="angle_clock" data-param="angle" aria-label="زاویه دلخواه" />
              <span class="lesson-lab-val" data-lab-val="angle">${toPersianDigits(ls.clock.customAngle)}°</span>
            </div>
          </div>
          <div class="lesson-lab-stage" data-lab-stage="angle_clock">${view.svg}</div>
          <div class="lesson-lab-readout" data-lab-readout="angle_clock">${view.readout}</div>
          <div class="lesson-lab-verdict is-info" data-lab-verdict="angle_clock">${escapeHtml(view.verdictText)}</div>
        </div>
      `;
    }
    if (labType === 'transforms') {
      const activeMode = ls.transform || 'translate';
      const view = computeTransformsView(activeMode);
      const buttons = [
        { id: 'translate', label: 'انتقال' },
        { id: 'reflect', label: 'تقارن محوری' },
        { id: 'rot90cw', label: 'دوران ۹۰° ساعتگرد' },
        { id: 'rot90ccw', label: 'دوران ۹۰° پادساعتگرد' },
        { id: 'rot180', label: 'دوران ۱۸۰°' },
      ];
      return `
        <div class="lesson-lab-card" data-lab-card="transforms" data-scope="${scope}">
          <div class="lesson-lab-header">
            <h4 class="lesson-lab-title">🧭 آزمایشگاه ۳: تبدیلات هندسی و بررسی جهت شکل</h4>
            <span class="badge badge-primary">تعاملی • زنده</span>
          </div>
          <p class="lesson-lab-sub">روی هر تبدیل کلیک کنید تا اثر آن روی مثلث ABC، هم‌نهشتی و جهت شکل (حفظ یا معکوس شدن) را روی صفحه مختصات ببینید.</p>
          <div class="lesson-lab-btn-row">
            ${buttons
              .map(
                (b) =>
                  `<button type="button" class="lesson-lab-btn ${activeMode === b.id ? 'active' : ''}" data-scope="${scope}" data-lab="transforms" data-transform="${b.id}">${b.label}</button>`
              )
              .join('')}
          </div>
          <div class="lesson-lab-stage" data-lab-stage="transforms">${view.svg}</div>
          <div class="lesson-lab-readout" data-lab-readout="transforms">${view.readout}</div>
          <div class="lesson-lab-verdict ${view.isReversed ? 'is-bad' : 'is-ok'}" data-lab-verdict="transforms">${escapeHtml(view.verdictText)}</div>
        </div>
      `;
    }
    return '';
  }

  function updateLabCardInPlace(cardEl, labType, scope) {
    if (!cardEl) return;
    const ls = getLabState(scope);
    const stage = cardEl.querySelector(`[data-lab-stage="${labType}"]`);
    const readout = cardEl.querySelector(`[data-lab-readout="${labType}"]`);
    const verdict = cardEl.querySelector(`[data-lab-verdict="${labType}"]`);

    if (labType === 'triangle_ineq') {
      const view = computeTriangleIneqView(ls.tri);
      if (stage) stage.innerHTML = view.svg;
      if (readout) readout.innerHTML = view.readout;
      if (verdict) {
        verdict.textContent = view.verdictText;
        verdict.className = `lesson-lab-verdict ${view.valid ? 'is-ok' : 'is-bad'}`;
      }
      ['a', 'b', 'c'].forEach((p) => {
        const valEl = cardEl.querySelector(`[data-lab-val="${p}"]`);
        if (valEl) valEl.textContent = toPersianDigits(ls.tri[p]);
      });
    } else if (labType === 'angle_clock') {
      const view = computeAngleClockView(ls.clock);
      if (stage) stage.innerHTML = view.svg;
      if (readout) readout.innerHTML = view.readout;
      if (verdict) verdict.textContent = view.verdictText;
      const hourVal = cardEl.querySelector('[data-lab-val="hour"]');
      if (hourVal) hourVal.textContent = `${toPersianDigits(ls.clock.hour)}:۰۰`;
      const angVal = cardEl.querySelector('[data-lab-val="angle"]');
      if (angVal) angVal.textContent = `${toPersianDigits(ls.clock.customAngle)}°`;
      const angSlider = cardEl.querySelector('input[data-param="angle"]');
      if (angSlider && ls.clock.source === 'hour' && view.activeAngle >= 15 && view.activeAngle <= 165) {
        angSlider.value = String(view.activeAngle);
        ls.clock.customAngle = view.activeAngle;
        if (angVal) angVal.textContent = `${toPersianDigits(view.activeAngle)}°`;
      }
    } else if (labType === 'transforms') {
      const view = computeTransformsView(ls.transform);
      if (stage) stage.innerHTML = view.svg;
      if (readout) readout.innerHTML = view.readout;
      if (verdict) {
        verdict.textContent = view.verdictText;
        verdict.className = `lesson-lab-verdict ${view.isReversed ? 'is-bad' : 'is-ok'}`;
      }
      cardEl.querySelectorAll('.lesson-lab-btn[data-transform]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.transform === ls.transform);
      });
    }
  }

  function renderAparatVideoCards(videos, scope) {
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
                  <button
                    type="button"
                    class="btn btn-primary btn-sm lesson-video-play-btn"
                    data-scope="${scope}"
                    data-video-uid="${escapeHtml(uid)}"
                    data-video-title="${escapeHtml(v.title || 'ویدئوی آموزشی')}"
                  >▶ پخش ویدئو همین‌جا</button>
                  <a
                    class="btn btn-outline btn-sm"
                    href="${escapeHtml(href)}"
                    target="_blank"
                    rel="noopener noreferrer"
                  >↗ باز کردن در آپارات</a>
                </div>
                <div class="lesson-video-slot" data-video-slot="${escapeHtml(uid)}"></div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderComparisonTableHtml(table) {
    if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows) || table.rows.length === 0) return '';
    return `
      <div>
        <div class="lesson-section-title">📊 جدول مقایسه و جمع‌بندی</div>
        <div class="lesson-table-wrap">
          <table class="lesson-compare-table">
            <thead>
              <tr>${table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${table.rows
                .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderLessonExamplesHtml(current) {
    const examples = Array.isArray(current.examples) && current.examples.length > 0
      ? current.examples
      : current.example
      ? [current.example]
      : [];
    if (examples.length === 0) return '';
    return `
      <div>
        <div class="lesson-section-title">✏️ مثال‌های حل‌شده گام‌به‌گام (${toPersianDigits(examples.length)} مثال)</div>
        <div class="lesson-examples-grid">
          ${examples
            .map(
              (ex, idx) => `
                <div class="lesson-example-card">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                    <strong style="color:#6ee7b7; font-size:0.98rem;">✏️ ${escapeHtml(ex.title || `مثال حل‌شده ${toPersianDigits(idx + 1)}`)}</strong>
                    <span class="badge badge-success">مثال کتاب درسی</span>
                  </div>
                  <div style="color:#fffbeb; font-weight:700; font-size:0.95rem; line-height:1.8;">${escapeHtml(ex.problem || '')}</div>
                  ${ex.diagram ? renderGeometryDiagram(ex.diagram) : ''}
                  <ol class="lesson-example-steps">
                    ${(ex.steps || []).map((st) => `<li>${escapeHtml(st)}</li>`).join('')}
                  </ol>
                  ${ex.answer ? `<div><span class="badge badge-primary">پاسخ نهایی: ${escapeHtml(ex.answer)}</span></div>` : ''}
                </div>
              `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function getLessonAccordionState(scope, lessonKey) {
    const k = `${scope}:${lessonKey}`;
    if (!state.lessonAccordions[k]) {
      state.lessonAccordions[k] = {
        concepts: true,
        formulas: false,
        examples: false,
        traps_videos: false,
      };
    }
    return state.lessonAccordions[k];
  }

  function renderAccordionPanelHtml({ scope, lessonKey, panelKey, icon, title, countLabel, bodyHtml, isOpen }) {
    return `
      <div class="lesson-accordion ${isOpen ? 'is-open' : ''}" data-acc-panel="${escapeHtml(panelKey)}">
        <button
          type="button"
          class="lesson-accordion-header"
          data-scope="${escapeHtml(scope)}"
          data-lesson-key="${escapeHtml(lessonKey)}"
          data-acc-key="${escapeHtml(panelKey)}"
          aria-expanded="${isOpen}"
        >
          <span class="lesson-accordion-title-wrap">
            <span>${icon}</span>
            <span class="lesson-accordion-title">${escapeHtml(title)}</span>
            ${countLabel ? `<span class="badge badge-primary">${escapeHtml(countLabel)}</span>` : ''}
          </span>
          <span class="lesson-accordion-chevron" aria-hidden="true">▼</span>
        </button>
        <div class="lesson-accordion-body ${isOpen ? '' : 'hidden'}">
          ${bodyHtml}
        </div>
      </div>
    `;
  }

  function renderOverviewBodyHtml(lessonNotes, scope) {
    const ov = (lessonNotes && lessonNotes.overview) || {};
    const videos = (lessonNotes && Array.isArray(lessonNotes.videos)) ? lessonNotes.videos : [];
    const studyTips = Array.isArray(ov.study_tips) ? ov.study_tips : [];
    const glossary = Array.isArray(ov.glossary) ? ov.glossary : [];
    const roadmap = Array.isArray(ov.roadmap) ? ov.roadmap : [];
    const commonTraps = Array.isArray(ov.common_traps) ? ov.common_traps : [];
    const checklist = Array.isArray(ov.exam_checklist) ? ov.exam_checklist : [];

    const studyTipsHtml = studyTips.length
      ? `
        <div>
          <div class="lesson-section-title">💡 پیشنهاد مطالعه قدم‌به‌قدم</div>
          <div class="lesson-study-tip-box">
            <ol style="margin:0; padding-right:18px; display:grid; gap:6px;">
              ${studyTips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}
            </ol>
          </div>
        </div>
      `
      : '';

    const glossaryHtml = glossary.length
      ? `
        <div>
          <div class="lesson-section-title">📚 واژه‌نامه سریع فصل ۴ (${toPersianDigits(glossary.length)} اصطلاح)</div>
          <div class="lesson-glossary-grid">
            ${glossary
              .map(
                (item) => `
                  <div class="lesson-glossary-card">
                    <div class="lesson-glossary-term">${escapeHtml(item.term || '')}</div>
                    <div class="lesson-glossary-meaning">${escapeHtml(item.meaning || '')}</div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
      `
      : '';

    const roadmapHtml = roadmap.length
      ? `
        <div>
          <div class="lesson-section-title">🗺️ نقشه راه فصل ۴</div>
          <div class="lesson-roadmap-grid">
            ${roadmap
              .map(
                (item, idx) => `
                  <div class="lesson-roadmap-item">
                    <span class="lesson-roadmap-step">گام ${toPersianDigits(idx + 1)}</span>
                    <div>${escapeHtml(item)}</div>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
      `
      : '';

    const trapsHtml = commonTraps.length
      ? `
        <div>
          <div class="lesson-section-title">⚠️ تله‌های رایج امتحانی فصل ۴</div>
          <div class="lesson-traps-grid">
            ${commonTraps
              .map(
                (tr) => `
                  <div class="lesson-trap-box">
                    <div class="lesson-trap-title">⛔ ${escapeHtml(tr.title || '')}</div>
                    ${tr.mistake ? `<div class="lesson-trap-mistake"><strong>اشتباه رایج:</strong> ${escapeHtml(tr.mistake)}</div>` : ''}
                    ${tr.correction ? `<div class="lesson-trap-fix"><strong>راه درست:</strong> ${escapeHtml(tr.correction)}</div>` : ''}
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
      `
      : '';

    const checklistHtml = checklist.length
      ? `
        <div>
          <div class="lesson-section-title">✅ چک‌لیست مرور پیش از امتحان</div>
          <div class="lesson-checklist-list">
            ${checklist
              .map((item, idx) => {
                const checked = state.checklistDone.has(idx);
                return `
                  <label class="lesson-checklist-item ${checked ? 'is-checked' : ''}">
                    <input type="checkbox" class="lesson-checklist-chk" data-check-idx="${idx}" ${checked ? 'checked' : ''} />
                    <span>${escapeHtml(item)}</span>
                  </label>
                `;
              })
              .join('')}
          </div>
        </div>
      `
      : '';

    const videosHtml = videos.length
      ? `
        <div>
          <div class="lesson-section-title">🎬 ویدئوهای آموزشی فصل ۴ (آپارات — کانال آموزش‌آباد)</div>
          ${renderAparatVideoCards(videos, scope)}
        </div>
      `
      : '';

    return `<div class="lesson-body">${studyTipsHtml}${roadmapHtml}${glossaryHtml}${trapsHtml}${checklistHtml}${videosHtml}</div>`;
  }

  function renderLessonModuleInto(container, lessonNotes, audioUrl, opts = {}) {
    if (!container) return;
    const hasNotes = Boolean(
      lessonNotes &&
        ((typeof lessonNotes === 'string' && lessonNotes.trim()) ||
          (typeof lessonNotes === 'object' &&
            ((Array.isArray(lessonNotes.lessons) && lessonNotes.lessons.length > 0) ||
              lessonNotes.overview ||
              (Array.isArray(lessonNotes.videos) && lessonNotes.videos.length > 0))))
    );
    const rawAudioUrl = String(audioUrl || '').trim();
    const normalizedAudioUrl =
      rawAudioUrl && !rawAudioUrl.startsWith('/') && !/^(https?:|data:|blob:)/i.test(rawAudioUrl)
        ? `/${rawAudioUrl}`
        : rawAudioUrl;
    const hasAudio = Boolean(normalizedAudioUrl);
    if (!hasNotes && !hasAudio) {
      container.classList.add('hidden');
      container.innerHTML = '';
      return;
    }

    container.classList.remove('hidden');
    const collapsible = Boolean(opts.collapsible);
    const isOpen = collapsible ? Boolean(opts.isOpen) : true;
    const scope = opts.scope || 'dir';

    const audioHtml = hasAudio
      ? `<div class="lesson-audio-box">
           <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
             <strong style="color:#7dd3fc; font-size:0.9rem;">🎧 توضیح صوتی معلم</strong>
             <span class="badge badge-primary">فایل صوتی آموزشی</span>
           </div>
           <audio controls preload="metadata" src="${escapeHtml(normalizedAudioUrl)}"></audio>
         </div>`
      : '';

    if (typeof lessonNotes === 'string') {
      const titleText = 'درسنامه و نکات کلیدی';
      container.innerHTML = `
        <div class="lesson-header-bar">
          <div>
            <h3 class="lesson-header-title">${titleText}</h3>
            <p class="lesson-header-sub">مرور مفاهیم و نکات مهم قبل از شروع تمرین</p>
          </div>
          ${
            collapsible
              ? `<button type="button" class="btn btn-primary btn-sm lesson-toggle-btn" data-scope="${scope}" aria-expanded="${isOpen}">${isOpen ? 'بستن درسنامه ▲' : 'مشاهده درسنامه ▼'}</button>`
              : ''
          }
        </div>
        ${audioHtml}
        <div class="lesson-body ${isOpen ? '' : 'hidden'}" style="margin-top:14px;">
          <div class="lesson-summary-text" style="white-space:pre-wrap;">${escapeHtml(lessonNotes)}</div>
        </div>
      `;
      return;
    }

    const lessons = lessonNotes && Array.isArray(lessonNotes.lessons) ? lessonNotes.lessons : [];
    const videos = lessonNotes && Array.isArray(lessonNotes.videos) ? lessonNotes.videos : [];
    const hasOverview = Boolean((lessonNotes && lessonNotes.overview) || videos.length > 0);

    const navTabs = [];
    if (hasOverview) {
      navTabs.push({ id: 'overview', label: 'نمای کلی و ویدئوها' });
    }
    lessons.forEach((l, idx) => {
      navTabs.push({ id: `lesson-${idx}`, label: `درس ${escapeHtml(l.number || toPersianDigits(idx + 1))}` });
    });
    navTabs.push({ id: 'labs', label: 'آزمایشگاه تعاملی' });

    let activeTab = opts.activeTab || (hasOverview ? 'overview' : 'lesson-0');
    if (!navTabs.some((t) => t.id === activeTab)) {
      activeTab = navTabs[0] ? navTabs[0].id : 'labs';
    }

    const tabsHtml = navTabs
      .map(
        (t) =>
          `<button type="button" class="lesson-tab-pill ${isOpen && t.id === activeTab ? 'active' : ''}" data-scope="${scope}" data-lesson-tab="${t.id}">${t.label}</button>`
      )
      .join('');

    let bodyHtml = '';
    if (isOpen) {
      if (activeTab === 'overview') {
        bodyHtml = renderOverviewBodyHtml(lessonNotes, scope);
      } else if (activeTab === 'labs') {
        bodyHtml = `
          <div class="lesson-body">
            <div class="lesson-section-title">🔬 آزمایشگاه تعاملی هندسه فصل ۴</div>
            <div class="lesson-labs-stack">
              ${renderLabCardHtml('triangle_ineq', scope)}
              ${renderLabCardHtml('angle_clock', scope)}
              ${renderLabCardHtml('transforms', scope)}
            </div>
          </div>
        `;
      } else if (activeTab.startsWith('lesson-')) {
        const idx = Number(activeTab.slice('lesson-'.length));
        const current = lessons[idx] || null;
        if (current) {
          const lessonKey = current.id || `lesson-${idx}`;
          const accState = getLessonAccordionState(scope, lessonKey);
          const conceptsList = Array.isArray(current.concepts) ? current.concepts : [];
          const formulasList = Array.isArray(current.formulas) ? current.formulas : [];
          const conceptsHtml = conceptsList.map((c) => `<li>${escapeHtml(c)}</li>`).join('');
          const formulasHtml = formulasList
            .map((f) => `<div class="lesson-formula-pill">${escapeHtml(f)}</div>`)
            .join('');
          const tableHtml = renderComparisonTableHtml(current.comparison_table);
          const trapsList = Array.isArray(current.traps) ? current.traps : [];
          const trapsHtml = trapsList.length
            ? `<div>
                 <div class="lesson-section-title">⚠️ تله‌ها و نکات هشدار درس</div>
                 <div class="lesson-traps-grid">
                   ${trapsList.map((t) => `<div class="lesson-trap-box">⛔ ${escapeHtml(t)}</div>`).join('')}
                 </div>
               </div>`
            : '';
          const examplesList = Array.isArray(current.examples) && current.examples.length > 0
            ? current.examples
            : current.example
            ? [current.example]
            : [];
          const examplesHtml = renderLessonExamplesHtml(current);
          const labHtml =
            current.lab && current.lab !== 'none'
              ? `<div><div class="lesson-section-title">🔬 آزمایشگاه تعاملی مرتبط</div>${renderLabCardHtml(current.lab, scope)}</div>`
              : '';
          const uidSet = new Set(Array.isArray(current.video_uids) ? current.video_uids : []);
          const matchedVideos = videos.filter((v) => uidSet.has(v.uid));
          const lessonVideosHtml = matchedVideos.length
            ? `<div><div class="lesson-section-title">🎬 ویدئوهای مرتبط با این درس</div>${renderAparatVideoCards(matchedVideos, scope)}</div>`
            : '';

          const panels = [];
          if (conceptsHtml) {
            panels.push(
              renderAccordionPanelHtml({
                scope,
                lessonKey,
                panelKey: 'concepts',
                icon: '📖',
                title: 'آموزش قدم‌به‌قدم و نکات کلیدی',
                countLabel: `${toPersianDigits(conceptsList.length)} نکته`,
                bodyHtml: `<ul class="lesson-concepts-list" style="margin-top:10px;">${conceptsHtml}</ul>`,
                isOpen: Boolean(accState.concepts),
              })
            );
          }

          if (formulasHtml || tableHtml) {
            const panel2Body =
              (formulasHtml
                ? `<div style="margin-top:10px;"><div class="lesson-section-title">📐 رابطه‌ها و فرمول‌ها</div><div class="lesson-formulas-grid">${formulasHtml}</div></div>`
                : '') +
              tableHtml;
            const p2Count = formulasList.length + (current.comparison_table ? 1 : 0);
            panels.push(
              renderAccordionPanelHtml({
                scope,
                lessonKey,
                panelKey: 'formulas',
                icon: '📐',
                title: 'فرمول‌ها، واژه‌نامه و جدول مقایسه',
                countLabel: `${toPersianDigits(p2Count)} مورد`,
                bodyHtml: panel2Body,
                isOpen: Boolean(accState.formulas),
              })
            );
          }

          if (examplesHtml) {
            panels.push(
              renderAccordionPanelHtml({
                scope,
                lessonKey,
                panelKey: 'examples',
                icon: '✍️',
                title: 'مثال‌های حل‌شده گام‌به‌گام (همراه با شکل)',
                countLabel: `${toPersianDigits(examplesList.length)} مثال`,
                bodyHtml: `<div style="margin-top:10px;">${examplesHtml}</div>`,
                isOpen: Boolean(accState.examples),
              })
            );
          }

          if (trapsHtml || lessonVideosHtml) {
            const p4Count = trapsList.length + matchedVideos.length;
            panels.push(
              renderAccordionPanelHtml({
                scope,
                lessonKey,
                panelKey: 'traps_videos',
                icon: '⚠️',
                title: 'تله‌های امتحانی + ویدئوهای آپارات درس',
                countLabel: `${toPersianDigits(p4Count)} مورد`,
                bodyHtml: `<div style="margin-top:10px; display:grid; gap:12px;">${trapsHtml}${lessonVideosHtml}</div>`,
                isOpen: Boolean(accState.traps_videos),
              })
            );
          }

          const openKeys = ['concepts', 'formulas', 'examples', 'traps_videos'].filter((k) => accState[k]);
          const allOpen = openKeys.length >= 4;

          bodyHtml = `
            <div class="lesson-body" data-lesson-body="${escapeHtml(lessonKey)}">
              <div class="lesson-accordion-controls">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <strong style="color:var(--gold); font-size:1.08rem;">${escapeHtml(current.title || '')}</strong>
                  ${current.pages ? `<span class="badge badge-neutral">${escapeHtml(current.pages)}</span>` : ''}
                </div>
                <button
                  type="button"
                  class="btn btn-outline btn-sm lesson-acc-toggle-all"
                  data-scope="${escapeHtml(scope)}"
                  data-lesson-key="${escapeHtml(lessonKey)}"
                >${allOpen ? 'بستن همه بخش‌ها ▲' : 'باز کردن همه بخش‌ها ▼'}</button>
              </div>
              ${current.summary ? `<p class="lesson-summary-text">${escapeHtml(current.summary)}</p>` : ''}
              <div class="lesson-accordion-list">${panels.join('')}</div>
              ${labHtml}
            </div>
          `;
        }
      }
    }

    container.innerHTML = `
      <div class="lesson-header-bar">
        <div>
          <h3 class="lesson-header-title">📘 ${(lessonNotes && lessonNotes.title) ? escapeHtml(lessonNotes.title) : 'درسنامه و نکات کلیدی فصل ۴'}</h3>
          ${(lessonNotes && lessonNotes.subtitle) ? `<p class="lesson-header-sub">${escapeHtml(lessonNotes.subtitle)}</p>` : ''}
        </div>
        ${
          collapsible
            ? `<button type="button" class="btn btn-primary btn-sm lesson-toggle-btn" data-scope="${scope}" aria-expanded="${isOpen}">${isOpen ? 'بستن درسنامه ▲' : 'باز کردن درسنامه ▼'}</button>`
            : ''
        }
      </div>
      ${audioHtml}
      ${tabsHtml ? `<div class="lesson-tabs-row">${tabsHtml}</div>` : ''}
      ${bodyHtml}
    `;
  }

  function getPublicSourceSession() {
    if (state.activeSession && state.activeSession.lesson_notes) return state.activeSession;
    return (state.sessions || []).find((s) => s.lesson_notes) || state.activeSession || null;
  }

  function getPublicPracticeItems() {
    const src = getPublicSourceSession();
    const notes = src && src.lesson_notes;
    if (notes && typeof notes === 'object' && Array.isArray(notes.public_practice)) {
      return notes.public_practice;
    }
    return [];
  }

  function renderPublicLesson() {
    if (!els.publicLessonContainer) return;
    const src = getPublicSourceSession();
    if (!src) {
      els.publicLessonContainer.innerHTML =
        '<div style="text-align:center; color:var(--muted); padding:20px;">در حال بارگذاری درسنامه فصل ۴...</div>';
      return;
    }
    renderLessonModuleInto(
      els.publicLessonContainer,
      src.lesson_notes,
      src.lesson_audio_url,
      {
        collapsible: false,
        isOpen: true,
        activeTab: state.publicLessonTab,
        scope: 'pub',
      }
    );
  }

  function updatePublicPracticeScoreUI(items) {
    const allItems = items || getPublicPracticeItems();
    const totalCount = allItems.length;
    let answeredCount = 0;
    let correctCount = 0;
    for (const item of allItems) {
      const chosen = state.publicPracticeAnswers[item.id];
      if (chosen !== undefined && chosen !== null) {
        answeredCount++;
        if (Number(chosen) === Number(item.correct_option)) {
          correctCount++;
        }
      }
    }
    if (els.publicScoreCounter) {
      els.publicScoreCounter.textContent = `درست: ${toPersianDigits(correctCount)} از ${toPersianDigits(totalCount)}`;
    }
    if (els.publicAnsweredCounter) {
      els.publicAnsweredCounter.textContent = `پاسخ‌داده‌شده: ${toPersianDigits(answeredCount)} از ${toPersianDigits(totalCount)}`;
    }
  }

  function renderPublicPracticeCardHtml(item, globalIndex) {
    const chosen = state.publicPracticeAnswers[item.id];
    const isAnswered = chosen !== undefined && chosen !== null;
    const chosenIdx = isAnswered ? Number(chosen) : null;
    const correctIdx = Number(item.correct_option);
    const isCorrect = isAnswered && chosenIdx === correctIdx;
    const isHintOpen = state.publicPracticeHints.has(item.id);

    const diffBadgeClass =
      item.difficulty === 'ساده'
        ? 'badge-success'
        : item.difficulty === 'چالشی'
        ? 'badge-danger'
        : 'badge-warning';

    const statusBadgeHtml = isAnswered
      ? isCorrect
        ? '<span class="badge badge-success">پاسخ صحیح ✓</span>'
        : '<span class="badge badge-danger">پاسخ اشتباه ✕</span>'
      : '<span class="badge badge-neutral">انتخاب نشده</span>';

    const optionsHtml = (item.options || [])
      .map((opt, idx) => {
        let cls = 'public-opt-btn';
        let tag = '';
        if (isAnswered) {
          if (idx === correctIdx) {
            cls += ' is-correct';
            tag = idx === chosenIdx
              ? '<span class="badge badge-success">انتخاب شما • صحیح ✓</span>'
              : '<span class="badge badge-success">گزینه صحیح ✓</span>';
          } else if (idx === chosenIdx) {
            cls += ' is-wrong';
            tag = '<span class="badge badge-danger">انتخاب شما ✕</span>';
          } else {
            cls += ' is-dimmed';
          }
        }
        return `
          <button
            type="button"
            class="${cls}"
            data-pub-id="${escapeHtml(item.id)}"
            data-opt-idx="${idx}"
            ${isAnswered ? 'disabled' : ''}
          >
            <span>${toPersianDigits(idx + 1)}) ${escapeHtml(opt)}</span>
            ${tag}
          </button>
        `;
      })
      .join('');

    const diagramHtml = item.diagram ? renderGeometryDiagram(item.diagram) : '';
    const hintHtml = item.hint
      ? `<div class="hint-box ${isHintOpen ? '' : 'hidden'}" data-pub-hint-box="${escapeHtml(item.id)}">💡 ${escapeHtml(item.hint)}</div>`
      : '';

    const solutionHtml = isAnswered
      ? `
        <div class="public-solution-box ${isCorrect ? '' : 'is-wrong-feedback'}">
          <div class="public-solution-title">${isCorrect ? '✅ آفرین! راه‌حل گام‌به‌گام:' : '📘 بررسی و راه‌حل کامل گام‌به‌گام:'}</div>
          <div style="white-space:pre-wrap;">${escapeHtml(item.solution || '')}</div>
        </div>
      `
      : '';

    const cardStateClass = isAnswered ? (isCorrect ? 'is-answered-ok' : 'is-answered-bad') : '';

    return `
      <article class="public-practice-card ${cardStateClass}" data-pub-card="${escapeHtml(item.id)}" data-pub-idx="${globalIndex}">
        <div class="question-header">
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <span class="badge badge-primary">تمرین ${toPersianDigits(globalIndex + 1)}</span>
            <span class="badge badge-neutral">${escapeHtml(item.category_title || '')}</span>
            <span class="badge ${diffBadgeClass}">${escapeHtml(item.difficulty || 'متوسط')}</span>
          </div>
          ${statusBadgeHtml}
        </div>
        <p class="question-prompt" style="margin-bottom:6px;">${escapeHtml(item.prompt)}</p>
        ${diagramHtml}
        <div class="public-options-grid">${optionsHtml}</div>
        <div class="public-card-actions">
          ${
            item.hint
              ? `<button type="button" class="btn btn-hint btn-sm public-hint-btn" data-pub-id="${escapeHtml(item.id)}" aria-expanded="${isHintOpen}">💡 راهنمایی</button>`
              : '<span></span>'
          }
          ${isAnswered ? `<span style="font-size:0.82rem; color:var(--muted);">گزینه صحیح: گزینه ${toPersianDigits(correctIdx + 1)}</span>` : ''}
        </div>
        ${hintHtml}
        ${solutionHtml}
      </article>
    `;
  }

  function renderPublicPractice() {
    const items = getPublicPracticeItems();
    updatePublicPracticeScoreUI(items);

    const categories = [
      { id: 'all', label: `همه (${toPersianDigits(items.length)})` },
      { id: 'lesson-1', label: 'درس ۱' },
      { id: 'lesson-2', label: 'درس ۲' },
      { id: 'lesson-3', label: 'درس ۳' },
      { id: 'lesson-4', label: 'درس ۴' },
      { id: 'review', label: 'مرور چالشی' },
    ];

    if (els.publicCatPills) {
      els.publicCatPills.innerHTML = categories
        .map(
          (cat) =>
            `<button type="button" class="public-cat-pill ${state.publicPracticeCategory === cat.id ? 'active' : ''}" data-pub-cat="${cat.id}">${cat.label}</button>`
        )
        .join('');
    }

    if (!els.publicPracticeList) return;
    if (items.length === 0) {
      els.publicPracticeList.innerHTML =
        '<div class="card" style="text-align:center; color:var(--muted);">بانک تمرین‌های همگانی در حال بارگذاری است...</div>';
      return;
    }

    const filtered = items
      .map((item, idx) => ({ item, globalIndex: idx }))
      .filter(({ item }) => state.publicPracticeCategory === 'all' || item.category === state.publicPracticeCategory);

    if (filtered.length === 0) {
      els.publicPracticeList.innerHTML =
        '<div class="card" style="text-align:center; color:var(--muted);">تمرینی در این بخش یافت نشد.</div>';
      return;
    }

    els.publicPracticeList.innerHTML = filtered
      .map(({ item, globalIndex }) => renderPublicPracticeCardHtml(item, globalIndex))
      .join('');
  }

  function applyPublicTab(tab) {
    state.publicTab = tab === 'practice' ? 'practice' : 'lesson';
    if (els.publicHubTabs) {
      els.publicHubTabs.querySelectorAll('[data-public-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.publicTab === state.publicTab);
      });
    }
    const isPractice = state.publicTab === 'practice';
    if (els.publicLessonPanel) els.publicLessonPanel.classList.toggle('hidden', isPractice);
    if (els.publicPracticePanel) els.publicPracticePanel.classList.toggle('hidden', !isPractice);

    if (isPractice) {
      renderPublicPractice();
    } else {
      renderPublicLesson();
    }
  }

  function renderWorkspaceLesson() {
    const sess = state.workspaceSession || getPublicSourceSession();
    if (!sess) return;
    renderLessonModuleInto(
      els.workspaceLessonPanel,
      sess.lesson_notes,
      sess.lesson_audio_url,
      {
        collapsible: false,
        isOpen: true,
        activeTab: state.workspaceLessonTab,
        scope: 'ws',
      }
    );
  }

  function renderHonorRoll() {
    if (!els.honorRollBox) return;
    if (!state.honorRoll || state.honorRoll.length === 0) {
      els.honorRollBox.classList.add('hidden');
      els.honorRollBox.innerHTML = '';
      return;
    }
    els.honorRollBox.classList.remove('hidden');
    els.honorRollBox.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <h3 style="margin:0; color:var(--gold); font-size:1.18rem;">🏆 تابلوی افتخار کلاس</h3>
        <span class="badge badge-primary">${toPersianDigits(state.honorRoll.length)} دانش‌آموز برتر</span>
      </div>
      <div class="honor-roll-list">
        ${state.honorRoll
          .map((item) => {
            const descBadge =
              item.descriptive_score !== null && item.descriptive_score !== undefined
                ? `<span class="badge badge-success">تشریحی: ${toPersianDigits(item.descriptive_score)} از ${toPersianDigits(item.descriptive_max || 20)}</span>`
                : '';
            const neatBadge = item.neatness_badge
              ? `<span class="badge badge-primary">✨ خط خوش و دقت حل</span>`
              : '';
            const mcqBadge =
              item.mcq_total > 0
                ? `<span class="badge badge-neutral">تستی: ${toPersianDigits(item.mcq_correct)}/${toPersianDigits(item.mcq_total)}</span>`
                : '';
            return `
              <div class="honor-roll-item">
                <strong style="color:#fffbeb; font-size:0.96rem;">${escapeHtml(item.full_name)}</strong>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${neatBadge}${descBadge}${mcqBadge}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // =========================================================================
  // Workspace Navigation & Progress
  // =========================================================================
  function isDescriptiveQuestion(q) {
    return q && (q.type === 'text' || q.type === 'upload');
  }

  function hasDescriptiveQuestions() {
    return state.questions.some(isDescriptiveQuestion);
  }

  function isQuestionAnswered(q) {
    const a = state.answersMap.get(q.id);
    if (q.type === 'mcq') {
      return Boolean(a && a.selected_option !== null && a.selected_option !== undefined);
    }
    return state.uploads.length > 0 || Boolean(a && a.file_path);
  }

  function renderQuestionNavStrip() {
    if (!els.questionNavStrip) return;
    if (!state.questions || state.questions.length === 0) {
      els.questionNavStrip.innerHTML = '';
      return;
    }
    els.questionNavStrip.innerHTML = state.questions
      .map((q, idx) => {
        const answered = isQuestionAnswered(q);
        const isDesc = isDescriptiveQuestion(q);
        const cls = `q-nav-pill ${answered ? 'is-answered' : ''} ${isDesc ? 'is-descriptive' : ''}`;
        return `<button type="button" class="${cls}" data-qid="${q.id}" data-qtype="${q.type}" title="سوال ${toPersianDigits(idx + 1)}">${toPersianDigits(idx + 1)}</button>`;
      })
      .join('');
  }

  function updateProgressBar() {
    const total = state.questions.length;
    if (total === 0) {
      els.progressText.textContent = '۰ از ۰ تمرین پاسخ داده شده';
      els.progressFill.style.width = '0%';
      renderQuestionNavStrip();
      return;
    }

    let answered = 0;
    for (const q of state.questions) {
      if (isQuestionAnswered(q)) answered++;
    }

    const pct = Math.round((answered / total) * 100);
    els.progressText.textContent = `${toPersianDigits(answered)} از ${toPersianDigits(total)} تمرین تکمیل شده`;
    els.progressFill.style.width = `${pct}%`;
    renderQuestionNavStrip();
  }

  function applyWorkspaceTab(tab) {
    state.workspaceTab = tab;
    if (els.workspaceSectionTabs) {
      els.workspaceSectionTabs.querySelectorAll('[data-ws-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.wsTab === tab);
      });
    }

    const isLessonTab = tab === 'lesson';
    if (els.workspaceLessonPanel) {
      if (isLessonTab) {
        renderWorkspaceLesson();
      } else {
        els.workspaceLessonPanel.classList.add('hidden');
      }
    }
    if (els.questionsContainer) {
      els.questionsContainer.classList.toggle('hidden', isLessonTab);
    }
    if (els.finalSubmitSeparator) {
      els.finalSubmitSeparator.classList.toggle('hidden', isLessonTab || tab === 'mcq');
    }
    if (els.finalSubmitCard) {
      els.finalSubmitCard.classList.toggle('hidden', isLessonTab || tab === 'mcq');
    }

    const mcqGroup = document.getElementById('mcq-questions-group');
    const descBox = document.getElementById('descriptive-box');
    const mcqNextHint = document.getElementById('mcq-next-step-box');
    if (mcqGroup) {
      mcqGroup.classList.toggle('hidden', tab === 'descriptive');
    }
    if (descBox) {
      descBox.classList.toggle('hidden', tab === 'mcq');
    }
    if (mcqNextHint) {
      mcqNextHint.classList.toggle('hidden', tab !== 'mcq');
    }
  }

  function showView(viewName) {
    if (els.roleGateView) els.roleGateView.classList.toggle('hidden', viewName !== 'role');
    if (els.publicHubView) els.publicHubView.classList.toggle('hidden', viewName !== 'public');
    if (els.directoryView) els.directoryView.classList.toggle('hidden', viewName !== 'directory');
    if (els.profileView) els.profileView.classList.toggle('hidden', viewName !== 'profile');

    const signedIn = Boolean(state.studentInfo);
    if (els.publicGoProfileBtn) els.publicGoProfileBtn.classList.toggle('hidden', signedIn);
    if (els.publicReturnProfileBtn) els.publicReturnProfileBtn.classList.toggle('hidden', !signedIn);
  }

  async function loadPublicSession(sessionId) {
    try {
      const url = sessionId ? `/api/public/session?sessionId=${sessionId}` : '/api/public/session';
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      state.sessions = data.sessions || [];
      state.activeSession = data.activeSession || null;
      state.students = data.students || [];
      state.honorRoll = data.honor_roll || [];

      if (els.publicHubView && !els.publicHubView.classList.contains('hidden')) {
        if (state.publicTab === 'practice') renderPublicPractice();
        else renderPublicLesson();
      }

      if (!state.activeSession) {
        els.sessionTitle.textContent = 'سامانه تمرین کلاسی';
        els.sessionDesc.textContent = '';
        els.heroClassBadge.classList.add('hidden');
        if (els.heroModeBadge) els.heroModeBadge.classList.add('hidden');
        els.classTabs.innerHTML = '';
        els.noSessionBox.classList.remove('hidden');
        els.studentsBox.classList.add('hidden');
        els.honorRollBox.classList.add('hidden');
        return;
      }

      els.noSessionBox.classList.add('hidden');
      els.studentsBox.classList.remove('hidden');
      els.sessionTitle.textContent = state.activeSession.title;
      els.sessionDesc.textContent = state.activeSession.description || '';
      els.heroClassBadge.textContent = `کلاس ${toPersianDigits(state.activeSession.class_code)} • ${toPersianDigits(state.activeSession.question_count)} تمرین`;
      els.heroClassBadge.classList.remove('hidden');
      if (els.heroModeBadge) {
        const isExam = state.activeSession.mode === 'exam';
        els.heroModeBadge.textContent = isExam ? 'حالت: آزمون' : 'حالت: تمرین آموزشی';
        els.heroModeBadge.className = `badge ${isExam ? 'badge-warning' : 'badge-success'}`;
      }

      renderClassTabs();
      renderHonorRoll();
      renderStudents();
    } catch {
      els.sessionTitle.textContent = 'خطا در دریافت اطلاعات از سرور';
      els.sessionDesc.textContent = 'لطفاً اتصال را بررسی کرده و صفحه را مجدداً بارگذاری کنید.';
    }
  }

  function renderClassTabs() {
    els.classTabs.innerHTML = state.sessions
      .map((s) => {
        const isActive = state.activeSession && s.id === state.activeSession.id;
        return `
          <button type="button" class="class-pill ${isActive ? 'active' : ''}" data-session-id="${s.id}" data-class-code="${escapeHtml(s.class_code)}">
            <div>
              <div class="class-pill-title">کلاس ${escapeHtml(toPersianDigits(s.class_code))}</div>
              <div class="class-pill-sub">${toPersianDigits(s.student_count)} دانش‌آموز • ${toPersianDigits(s.question_count)} تمرین</div>
            </div>
            <span class="badge ${isActive ? 'badge-primary' : 'badge-neutral'}">${isActive ? 'انتخاب‌شده' : 'مشاهده'}</span>
          </button>
        `;
      })
      .join('');
  }

  function renderStudents() {
    const query = normalizePersian(els.studentSearch.value);
    const filtered = state.students.filter((st) =>
      normalizePersian(st.full_name).includes(query)
    );
    els.studentCountBadge.textContent = `${toPersianDigits(filtered.length)} دانش‌آموز`;

    if (filtered.length === 0) {
      els.studentsGrid.innerHTML =
        '<div style="grid-column:1/-1; text-align:center; color:var(--muted); padding:20px;">دانش‌آموزی با این نام در این کلاس یافت نشد.</div>';
      return;
    }

    els.studentsGrid.innerHTML = filtered
      .map((st) => {
        let statusClass = '';
        let badgeHtml = '<span class="badge badge-neutral">آماده شروع</span>';
        if (st.submitted) {
          statusClass = 'is-submitted';
          badgeHtml = '<span class="badge badge-success">ثبت‌شده ✓</span>';
        } else if (st.entered) {
          statusClass = 'is-entered';
          badgeHtml = '<span class="badge badge-warning">در حال حل</span>';
        }
        return `
          <button type="button" class="student-card ${statusClass}" data-id="${st.id}">
            <div class="avatar">${STUDENT_ICON_SVG}</div>
            <div class="student-meta">
              <div class="student-name">${escapeHtml(st.full_name)}</div>
              <div style="margin-top:4px;">${badgeHtml}</div>
            </div>
          </button>
        `;
      })
      .join('');
  }

  function resetLoginConfirmStep() {
    if (els.loginConfirmStep) els.loginConfirmStep.classList.add('hidden');
    if (els.loginForm) els.loginForm.classList.remove('hidden');
    if (els.loginConfirmPhoneDisplay) els.loginConfirmPhoneDisplay.textContent = '';
    if (els.confirmPhoneFinalBtn) els.confirmPhoneFinalBtn.disabled = false;
    if (els.confirmLoginBtn) els.confirmLoginBtn.disabled = false;
  }

  function showLoginConfirmStep(normalizedPhone) {
    if (els.loginError) {
      els.loginError.classList.add('hidden');
      els.loginError.textContent = '';
    }
    if (els.loginConfirmPhoneDisplay) {
      els.loginConfirmPhoneDisplay.textContent = normalizedPhone;
    }
    if (els.loginForm) els.loginForm.classList.add('hidden');
    if (els.loginConfirmStep) els.loginConfirmStep.classList.remove('hidden');
    if (els.confirmPhoneFinalBtn) {
      els.confirmPhoneFinalBtn.disabled = false;
      setTimeout(() => els.confirmPhoneFinalBtn.focus(), 50);
    }
  }

  function openLoginModal(studentId) {
    const student = state.students.find((s) => s.id === studentId);
    if (!student) return;
    state.selectedStudent = student;
    resetLoginConfirmStep();
    els.modalStudentName.textContent = `${student.full_name} (کلاس ${toPersianDigits(state.activeSession.class_code)})`;
    els.phoneInput.value = '';
    if (els.loginAccessCodeInput) els.loginAccessCodeInput.value = '';
    if (els.loginAccessCodeGroup) els.loginAccessCodeGroup.classList.add('hidden');
    if (els.loginModalNote) {
      if (student.submitted) {
        els.loginModalNote.textContent =
          'این تمرین قبلاً ثبت نهایی شده است. برای ورود به پروفایل شخصی و مشاهده کارنامه، شماره همراه خود را وارد کنید.';
        els.loginModalNote.classList.remove('hidden');
      } else {
        els.loginModalNote.classList.add('hidden');
        els.loginModalNote.textContent = '';
      }
    }
    els.loginError.classList.add('hidden');
    els.loginError.textContent = '';
    els.loginModal.classList.remove('hidden');
    setTimeout(() => els.phoneInput.focus(), 50);
  }

  function closeLoginModal() {
    els.loginModal.classList.add('hidden');
    resetLoginConfirmStep();
    if (els.loginAccessCodeGroup) els.loginAccessCodeGroup.classList.add('hidden');
    if (els.loginAccessCodeInput) els.loginAccessCodeInput.value = '';
    state.selectedStudent = null;
  }

  function resetSubmittedView() {
    if (els.submittedResultBox) els.submittedResultBox.classList.add('hidden');
    if (els.submittedScoreSummary) els.submittedScoreSummary.innerHTML = '';
    if (els.toggleAnswerKeyBtn) {
      els.toggleAnswerKeyBtn.classList.add('hidden');
      els.toggleAnswerKeyBtn.setAttribute('aria-expanded', 'false');
      els.toggleAnswerKeyBtn.textContent = 'مشاهده پاسخ‌ها و پاسخنامه اختصاصی';
    }
    if (els.studentAnswerKey) {
      els.studentAnswerKey.classList.add('hidden');
      els.studentAnswerKey.innerHTML = '';
    }
  }

  function renderSubmissionResult(result) {
    resetSubmittedView();
    if (!result || !els.submittedResultBox || !els.submittedScoreSummary) return;
    state.lastSubmissionResult = result;

    const mcqTotal = Number(result.mcq_total || 0);
    const mcqCorrect = Number(result.mcq_correct || 0);
    const mcqAnswered = Number(result.mcq_answered || 0);
    const percentage = Number(result.percentage || 0);
    const score20 = result.mcq_score_20 !== undefined ? result.mcq_score_20 : 0;

    const scoreBodyHtml =
      mcqTotal > 0
        ? `
          <div class="submission-score-main">نمره بخش تستی: ${toPersianDigits(mcqCorrect)} از ${toPersianDigits(mcqTotal)}</div>
          <div class="submission-score-grid">
            <div class="submission-stat">
              <div class="submission-stat-val">${toPersianDigits(percentage)}٪</div>
              <div class="submission-stat-lbl">درصد پاسخ صحیح</div>
            </div>
            <div class="submission-stat">
              <div class="submission-stat-val">${toPersianDigits(score20)} از ۲۰</div>
              <div class="submission-stat-lbl">نمره تستی از ۲۰</div>
            </div>
            <div class="submission-stat">
              <div class="submission-stat-val">${toPersianDigits(mcqAnswered)} از ${toPersianDigits(mcqTotal)}</div>
              <div class="submission-stat-lbl">تست‌های پاسخ‌داده‌شده</div>
            </div>
          </div>
        `
        : '<div class="submission-score-main">بخش تستی بدون نمره‌دهی خودکار است</div>';

    const accessCodeBanner = result.access_code
      ? `<div class="access-code-banner">
           کد پیگیری ۴ رقمی کارنامه شما:
           <span class="access-code-pill" dir="ltr">${escapeHtml(result.access_code)}</span>
           <div style="font-size:0.82rem; color:#bae6fd; margin-top:4px;">
             این کد را همراه با شماره موبایل خود نگه دارید تا هر زمان از بخش «کارنامه و سوابق من» نمره تشریحی و بازخورد معلم را مشاهده کنید.
           </div>
         </div>`
      : '';

    const hasTeacherGrade =
      (result.descriptive_score !== null && result.descriptive_score !== undefined) ||
      Boolean(result.teacher_feedback) ||
      Boolean(result.neatness_badge);

    const teacherGradeHtml = hasTeacherGrade
      ? `<div class="progress-record-card" style="margin-bottom:14px; text-align:right;">
           <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
             <strong style="color:var(--gold);">ارزیابی بخش تشریحی توسط معلم</strong>
             <div style="display:flex; gap:6px; flex-wrap:wrap;">
               ${result.neatness_badge ? '<span class="badge badge-primary">✨ نشان خط خوش و دقت حل</span>' : ''}
               ${
                 result.descriptive_score !== null && result.descriptive_score !== undefined
                   ? `<span class="badge badge-success">نمره تشریحی: ${toPersianDigits(result.descriptive_score)} از ${toPersianDigits(result.descriptive_max || 20)}</span>`
                   : '<span class="badge badge-warning">در انتظار ثبت نمره عددی</span>'
               }
             </div>
           </div>
           ${
             result.teacher_feedback
               ? `<div class="feedback-box"><strong>بازخورد معلم:</strong> ${escapeHtml(result.teacher_feedback)}</div>`
               : ''
           }
         </div>`
      : `<div class="progress-record-card" style="margin-bottom:14px; text-align:right;">
           <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
             <strong style="color:var(--gold);">ارزیابی بخش تشریحی توسط معلم</strong>
             <span class="badge badge-warning">در انتظار تصحیح معلم</span>
           </div>
           <div style="color:var(--muted); font-size:0.88rem;">
             برگه پاسخ تشریحی شما برای معلم ارسال شده است. پس از تصحیح، نمره تشریحی و بازخورد معلم همین‌جا نمایش داده می‌شود.
           </div>
         </div>`;

    els.submittedScoreSummary.innerHTML = `
      <div class="submitted-student-meta">
        ${result.student_name ? `<span class="badge badge-primary">${escapeHtml(result.student_name)}</span>` : ''}
        ${result.class_code ? `<span class="badge badge-neutral">کلاس ${escapeHtml(toPersianDigits(result.class_code))}</span>` : ''}
      </div>
      <div class="submission-score-card">${scoreBodyHtml}</div>
      ${accessCodeBanner}
      ${teacherGradeHtml}
    `;

    els.submittedResultBox.classList.remove('hidden');

    const review = Array.isArray(result.review) ? result.review : [];
    const uploads = Array.isArray(result.uploads) ? result.uploads : [];
    const mcqItems = review.filter((q) => q.type === 'mcq');
    const descItems = review.filter((q) => q.type === 'text');

    if (review.length > 0 || uploads.length > 0) {
      const mcqReviewHtml =
        mcqItems.length > 0
          ? `
            <div class="answer-key-section-title">پاسخنامه سوالات تستی (${toPersianDigits(mcqItems.length)} سوال)</div>
            ${mcqItems
              .map((q, idx) => {
                let statusBadge = '<span class="badge badge-neutral">بدون پاسخ</span>';
                if (q.is_correct === true) {
                  statusBadge = '<span class="badge badge-success">پاسخ صحیح ✓</span>';
                } else if (q.is_correct === false) {
                  statusBadge = '<span class="badge badge-danger">پاسخ اشتباه ✕</span>';
                }

                const optionsHtml = (q.options || [])
                  .map((opt, optIdx) => {
                    const isCorrectOpt = q.correct_option === optIdx;
                    const isSelectedOpt = q.selected_option === optIdx;
                    let cls = 'answer-key-opt';
                    let tag = '';
                    if (isCorrectOpt) {
                      cls += ' is-correct';
                      tag = isSelectedOpt
                        ? '<span class="badge badge-success">انتخاب شما • گزینه صحیح ✓</span>'
                        : '<span class="badge badge-success">گزینه صحیح ✓</span>';
                    } else if (isSelectedOpt) {
                      cls += ' is-wrong';
                      tag = '<span class="badge badge-danger">انتخاب شما ✕</span>';
                    }
                    return `<div class="${cls}"><span>${escapeHtml(opt)}</span>${tag}</div>`;
                  })
                  .join('');

                const diagramHtml = q.diagram ? renderGeometryDiagram(q.diagram) : '';
                const explainHtml =
                  q.correct_answer && String(q.correct_answer).trim()
                    ? `<div class="correct-answer-box"><div class="correct-answer-title">توضیح و راه‌حل:</div><div class="correct-answer-text">${escapeHtml(q.correct_answer)}</div></div>`
                    : '';

                return `
                  <div class="answer-key-item">
                    <div class="question-header">
                      <span class="badge badge-primary">سوال تستی ${toPersianDigits(idx + 1)}</span>
                      ${statusBadge}
                    </div>
                    <p class="question-prompt" style="margin-bottom:8px;">${escapeHtml(q.prompt)}</p>
                    ${diagramHtml}
                    <div class="answer-key-options">${optionsHtml}</div>
                    ${explainHtml}
                  </div>
                `;
              })
              .join('')}
          `
          : '';

      const descReviewHtml =
        descItems.length > 0
          ? `
            <div class="answer-key-section-title">پاسخنامه سوالات تشریحی (${toPersianDigits(descItems.length)} سوال)</div>
            ${descItems
              .map((q, idx) => {
                const diagramHtml = q.diagram ? renderGeometryDiagram(q.diagram) : '';
                const solutionText =
                  q.correct_answer && String(q.correct_answer).trim()
                    ? escapeHtml(q.correct_answer)
                    : 'پاسخ تشریحی توسط معلم ثبت نشده است.';
                return `
                  <div class="answer-key-item">
                    <div class="question-header">
                      <span class="badge badge-warning">سوال تشریحی ${toPersianDigits(idx + 1)} از ${toPersianDigits(descItems.length)}</span>
                    </div>
                    <p class="question-prompt" style="margin-bottom:8px;">${escapeHtml(q.prompt)}</p>
                    ${diagramHtml}
                    <div class="correct-answer-box">
                      <div class="correct-answer-title">پاسخ تشریحی و راه‌حل کامل:</div>
                      <div class="correct-answer-text">${solutionText}</div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          `
          : '';

      const uploadsHtml =
        uploads.length > 0
          ? `
            <div class="answer-key-section-title">برگه‌های ارسالی شما (${toPersianDigits(uploads.length)} برگه)</div>
            <div class="answer-key-item">
              <div class="uploaded-sheets-grid" style="margin-top:0;">
                ${uploads
                  .map((u, idx) => {
                    const fileUrl = buildStudentUploadUrl(u);
                    const isPdf = Boolean(
                      u.is_pdf || String(u.file_path || '').toLowerCase().endsWith('.pdf')
                    );
                    const previewHtml = isPdf
                      ? '<div class="uploaded-sheet-thumb" style="display:flex; align-items:center; justify-content:center; color:var(--gold); font-weight:800;">PDF</div>'
                      : `<img class="uploaded-sheet-thumb" src="${escapeHtml(fileUrl)}" alt="برگه ${idx + 1}" />`;
                    return `
                      <div class="uploaded-sheet-item">
                        ${previewHtml}
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:0.78rem;">
                          <strong style="color:var(--gold);">برگه ${toPersianDigits(idx + 1)}</strong>
                          <span style="color:var(--muted);">${formatBytes(u.file_size_bytes)}</span>
                        </div>
                        <a href="${escapeHtml(fileUrl)}" target="_blank" class="btn btn-outline btn-sm" style="padding:4px 8px; font-size:0.75rem;">مشاهده فایل</a>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `
          : '';

      els.studentAnswerKey.innerHTML = mcqReviewHtml + descReviewHtml + uploadsHtml;
      if (els.toggleAnswerKeyBtn) {
        els.toggleAnswerKeyBtn.classList.remove('hidden');
      }
    }
  }

  function updateProfileHeaderCard() {
    const st = state.studentInfo || {};
    const sess = state.workspaceSession || {};
    const res = state.lastSubmissionResult || {};
    const fullName = st.full_name || res.student_name || 'دانش‌آموز';
    const classCode = st.class_code || sess.class_code || res.class_code || '';
    const phone = st.phone || '';
    const accessCode = st.access_code || res.access_code || '';
    const neatness = Boolean(st.neatness_badge || res.neatness_badge);

    if (els.profileStudentName) els.profileStudentName.textContent = fullName;
    if (els.profileClassBadge) {
      els.profileClassBadge.textContent = classCode ? `کلاس ${toPersianDigits(classCode)}` : 'کلاس —';
    }
    if (els.profilePhoneText) els.profilePhoneText.textContent = phone || 'ثبت‌شده';
    if (els.profileAccessCode) els.profileAccessCode.textContent = accessCode || '----';
    if (els.profileStatusBadge) {
      if (state.alreadySubmitted) {
        els.profileStatusBadge.textContent = 'ثبت نهایی شده ✓';
        els.profileStatusBadge.className = 'badge badge-success';
      } else {
        els.profileStatusBadge.textContent = 'در حال انجام';
        els.profileStatusBadge.className = 'badge badge-warning';
      }
    }
    if (els.profileNeatnessBadge) {
      els.profileNeatnessBadge.classList.toggle('hidden', !neatness);
    }
  }

  function renderProfileGradesTab() {
    if (!els.profileGradesStatusBox) return;
    if (!state.alreadySubmitted) {
      resetSubmittedView();
      const total = state.questions.length;
      let answered = 0;
      for (const q of state.questions) {
        if (isQuestionAnswered(q)) answered++;
      }
      const code = (state.studentInfo && state.studentInfo.access_code) || '----';
      els.profileGradesStatusBox.innerHTML = `
        <div style="font-size:2.4rem; margin-bottom:8px;">📋</div>
        <h3 style="margin:0 0 8px; color:var(--gold); font-size:1.38rem;">کارنامه و وضعیت فعلی شما</h3>
        <div class="grades-pending-box">
          تمرین اختصاصی شما هنوز در حال انجام است (${toPersianDigits(answered)} از ${toPersianDigits(total)} سوال تکمیل شده).
          <br />
          پس از زدن دکمه «ثبت نهایی و ارسال تمرین» در تب اول، نمره بخش تستی، وضعیت تصحیح تشریحی و پاسخنامه اختصاصی بلافاصله در این صفحه باز می‌شود.
        </div>
        <div class="access-code-banner" style="max-width:520px; margin:0 auto;">
          کد ۴ رقمی پروفایل شما:
          <span class="access-code-pill" dir="ltr">${escapeHtml(code)}</span>
        </div>
      `;
      return;
    }

    els.profileGradesStatusBox.innerHTML = `
      <div style="font-size:2.6rem; margin-bottom:8px;">🏆</div>
      <h2 style="margin:0 0 6px; color:var(--gold); font-size:1.5rem;">کارنامه، نمره و پاسخنامه اختصاصی شما</h2>
      <p class="font-nazanin" style="color:#d1d5db; font-size:1.15rem; margin:0 0 14px;">
        تمرین شما با موفقیت ثبت نهایی شده است. نتیجه بخش تستی، ارزیابی معلم و پاسخنامه کامل در زیر قرار دارد.
      </p>
    `;
    renderSubmissionResult(state.lastSubmissionResult);
  }

  function applyProfileTab(tab) {
    if (tab === 'public') {
      showView('public');
      applyPublicTab('lesson');
      return;
    }
    state.profileTab = tab === 'grades' ? 'grades' : 'exercise';
    if (els.profileTabs) {
      els.profileTabs.querySelectorAll('[data-profile-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.profileTab === state.profileTab);
      });
    }

    const isGrades = state.profileTab === 'grades';
    if (els.profileTabExercise) els.profileTabExercise.classList.toggle('hidden', isGrades);
    if (els.profileTabGrades) els.profileTabGrades.classList.toggle('hidden', !isGrades);

    if (!isGrades) {
      if (els.profileExerciseLocked) {
        els.profileExerciseLocked.classList.toggle('hidden', !state.alreadySubmitted);
      }
      if (els.profileExerciseActive) {
        els.profileExerciseActive.classList.toggle('hidden', state.alreadySubmitted);
      }
    } else {
      renderProfileGradesTab();
    }
  }

  function startTimer(seconds, deadlineAt) {
    clearInterval(state.timerInterval);
    if (seconds === null || seconds === undefined) {
      els.timerBadge.classList.add('hidden');
      state.deadlineMs = null;
      return;
    }

    const parsedDeadline = deadlineAt ? Date.parse(deadlineAt) : NaN;
    state.deadlineMs = Number.isFinite(parsedDeadline) ? parsedDeadline : Date.now() + seconds * 1000;
    state.remainingSeconds = seconds;

    const render = () => {
      const s = state.deadlineMs
        ? Math.max(0, Math.floor((state.deadlineMs - Date.now()) / 1000))
        : Math.max(0, state.remainingSeconds);

      const hrs = Math.floor(s / 3600);
      const mins = Math.floor((s % 3600) / 60);
      const secs = s % 60;
      const formatted =
        hrs > 0
          ? `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
          : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

      els.timerBadge.textContent = `زمان باقیمانده: ${formatted}`;
      els.timerBadge.classList.remove('hidden');

      if (s <= 0) {
        clearInterval(state.timerInterval);
        const isExam = state.workspaceSession && state.workspaceSession.mode === 'exam';
        els.timerBadge.textContent = isExam
          ? 'زمان آزمون تمام شد'
          : 'زمان پیشنهادی تمام شد (ارسال همچنان باز است)';
      }
    };

    render();
    state.timerInterval = setInterval(() => {
      state.remainingSeconds = Math.max(0, (state.remainingSeconds || 0) - 1);
      render();
    }, 1000);
  }

  function setStudentSessionToken(token) {
    state.studentSessionToken = token ? String(token) : '';
    safeStorageSet(STUDENT_SESSION_TOKEN_STORAGE_KEY, state.studentSessionToken);
  }

  function getStudentAuthHeaders() {
    return {
      ...(state.studentSessionToken ? { 'X-Student-Token': state.studentSessionToken } : {}),
      ...(state.deviceToken ? { 'X-Device-Token': state.deviceToken } : {}),
    };
  }

  function buildStudentUploadUrl(upload) {
    const rawUrl =
      (upload && upload.file_url) ||
      `/api/student/uploads/${encodeURIComponent((upload && upload.file_path) || '')}`;
    if (!state.studentSessionToken) return rawUrl;
    const sep = rawUrl.includes('?') ? '&' : '?';
    return `${rawUrl}${sep}token=${encodeURIComponent(state.studentSessionToken)}`;
  }

  function clearWorkspaceAuthAlert() {
    if (els.workspaceAuthAlert) {
      els.workspaceAuthAlert.classList.add('hidden');
      els.workspaceAuthAlert.innerHTML = '';
    }
  }

  function buildSessionAuthErrorHtml(message) {
    return `
      <div class="auth-alert-row">
        <span>${escapeHtml(message || 'نشست کاربری شما معتبر نیست. لطفاً دوباره وارد پروفایل خود شوید.')}</span>
        <button type="button" class="btn btn-primary btn-sm reenter-classes-btn">ورود مجدد به کلاس</button>
      </div>
    `;
  }

  function showSessionAuthError(message, targetEl) {
    const html = buildSessionAuthErrorHtml(message);
    if (targetEl) {
      targetEl.innerHTML = `<div class="alert alert-danger">${html}</div>`;
    }
    if (els.workspaceAuthAlert) {
      els.workspaceAuthAlert.innerHTML = html;
      els.workspaceAuthAlert.classList.remove('hidden');
      if (!targetEl) {
        els.workspaceAuthAlert.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else if (!targetEl) {
      alert(message || 'نشست کاربری شما معتبر نیست. لطفاً دوباره وارد پروفایل خود شوید.');
    }
  }

  async function fetchStudentMe() {
    try {
      const res = await fetch('/api/student/me', {
        cache: 'no-store',
        headers: getStudentAuthHeaders(),
      });
      if (!res.ok) {
        if (res.status === 401) setStudentSessionToken('');
        return null;
      }
      const me = await res.json().catch(() => null);
      if (!me || !me.authenticated) {
        setStudentSessionToken('');
        return me;
      }
      if (state.studentInfo && me.student && state.studentInfo.id !== me.student.id) {
        setStudentSessionToken('');
      }
      return me;
    } catch {
      return null;
    }
  }

  async function handleStudentAlreadySubmitted() {
    const me = await fetchStudentMe();
    if (me && me.authenticated && (me.already_submitted || me.submitted)) {
      hydrateSubmittedProfilePayload(me);
    } else {
      hydrateSubmittedProfilePayload({
        session: state.workspaceSession,
        student: state.studentInfo,
        result: state.lastSubmissionResult,
      });
    }
    await navigateTo('/profile/grades', { skipIntro: true });
  }

  function hydrateWorkspacePayload(data) {
    clearWorkspaceAuthAlert();
    state.alreadySubmitted = false;
    state.lastSubmissionResult = null;
    state.workspaceSession = data.session || null;
    state.studentInfo = data.student || null;
    state.questions = data.questions || [];
    state.answersMap = new Map();
    for (const a of data.answers || []) {
      state.answersMap.set(a.question_id, a);
    }
    state.uploads = data.uploads || [];
    state.workspaceTab = 'all';
    state.workspaceLessonTab = 'overview';
    if (els.finalSubmitBtn) els.finalSubmitBtn.disabled = false;
    resetSubmittedView();

    updateProfileHeaderCard();

    if (els.workspaceSessionTitle && data.session) {
      els.workspaceSessionTitle.textContent = `کلاس ${toPersianDigits(data.session.class_code)}`;
    }

    if (els.workspaceModeBadge && data.session) {
      const isExam = data.session.mode === 'exam';
      els.workspaceModeBadge.textContent = isExam ? 'حالت: آزمون' : 'حالت: تمرین آموزشی';
      els.workspaceModeBadge.className = `badge ${isExam ? 'badge-warning' : 'badge-success'}`;
      els.workspaceModeBadge.classList.remove('hidden');
    }

    startTimer(data.session.remaining_seconds, data.session.deadline_at);
    renderQuestions();
    updateProgressBar();
    applyWorkspaceTab('all');
  }

  function hydrateSubmittedProfilePayload(data) {
    clearInterval(state.timerInterval);
    if (els.timerBadge) els.timerBadge.classList.add('hidden');

    state.alreadySubmitted = true;
    state.workspaceSession = data.session || state.workspaceSession;
    state.studentInfo = data.student || state.studentInfo;
    state.lastSubmissionResult = data.result || null;

    updateProfileHeaderCard();
  }

  function validateLoginPhoneInput() {
    const phone = normalizeIranPhone(els.phoneInput.value);
    if (!phone) {
      els.loginError.textContent =
        'شماره همراه معتبر نیست. لطفاً شماره ۱۱ رقمی با ۰۹ را وارد کنید (مثلاً 09123456789).';
      els.loginError.classList.remove('hidden');
      setTimeout(() => els.phoneInput && els.phoneInput.focus(), 30);
      return null;
    }
    if (BLOCKED_TEACHER_PHONES.has(phone)) {
      els.loginError.textContent =
        'این شماره متعلق به معلم است و امکان ثبت آن برای دانش‌آموز وجود ندارد. لطفاً شماره همراه واقعی خودتان را وارد کنید.';
      els.loginError.classList.remove('hidden');
      setTimeout(() => els.phoneInput && els.phoneInput.focus(), 30);
      return null;
    }
    els.phoneInput.value = phone;
    return phone;
  }

  async function submitStudentEnter(normalizedPhone) {
    if (!state.selectedStudent || !state.activeSession) return;
    if (els.confirmLoginBtn) els.confirmLoginBtn.disabled = true;
    if (els.confirmPhoneFinalBtn) els.confirmPhoneFinalBtn.disabled = true;
    els.loginError.classList.add('hidden');

    try {
      const needsCodeVisible =
        els.loginAccessCodeGroup && !els.loginAccessCodeGroup.classList.contains('hidden');
      const accessCodeVal =
        needsCodeVisible && els.loginAccessCodeInput ? els.loginAccessCodeInput.value.trim() : '';

      const res = await fetch('/api/student/enter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getStudentAuthHeaders(),
        },
        body: JSON.stringify({
          sessionId: state.activeSession.id,
          studentId: state.selectedStudent.id,
          phone: normalizedPhone,
          deviceToken: state.deviceToken,
          ...(accessCodeVal ? { accessCode: accessCodeVal } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        resetLoginConfirmStep();
        if (data.code === 'ALREADY_SUBMITTED_NEEDS_CODE') {
          if (els.loginAccessCodeGroup) els.loginAccessCodeGroup.classList.remove('hidden');
          els.loginError.textContent = data.error || 'کد ۴ رقمی پیگیری را وارد کنید.';
          els.loginError.classList.remove('hidden');
          if (els.loginAccessCodeInput) setTimeout(() => els.loginAccessCodeInput.focus(), 50);
          return;
        }
        els.loginError.textContent = data.error || 'خطا در ورود';
        els.loginError.classList.remove('hidden');
        setTimeout(() => els.phoneInput && els.phoneInput.focus(), 30);
        return;
      }

      if (data.deviceToken) {
        state.deviceToken = data.deviceToken;
        safeStorageSet(DEVICE_TOKEN_STORAGE_KEY, data.deviceToken);
      }
      setStudentSessionToken(data.studentSessionToken || '');
      closeLoginModal();

      if (data.already_submitted) {
        try {
          await showIntro(250, 'در حال باز کردن پروفایل و کارنامه شما...');
          hydrateSubmittedProfilePayload(data);
          await navigateTo('/profile/grades', { skipIntro: true });
        } finally {
          hideIntro();
        }
        return;
      }

      try {
        await showIntro(250, 'در حال آماده‌سازی تمرین‌های اختصاصی شما...');
        hydrateWorkspacePayload(data);
        await navigateTo('/profile', { skipIntro: true });
      } finally {
        hideIntro();
      }
    } catch {
      resetLoginConfirmStep();
      els.loginError.textContent = 'ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.';
      els.loginError.classList.remove('hidden');
    } finally {
      if (els.confirmLoginBtn) els.confirmLoginBtn.disabled = false;
      if (els.confirmPhoneFinalBtn) els.confirmPhoneFinalBtn.disabled = false;
    }
  }

  async function enterExercise(e) {
    e.preventDefault();
    if (!state.selectedStudent || !state.activeSession) return;
    els.loginError.classList.add('hidden');
    els.loginError.textContent = '';

    const phone = validateLoginPhoneInput();
    if (!phone) return;

    if (!state.selectedStudent.entered) {
      showLoginConfirmStep(phone);
      return;
    }

    await submitStudentEnter(phone);
  }

  async function saveAnswer(questionId, payload) {
    const existing = state.answersMap.get(questionId) || { question_id: questionId };
    if ('selectedOption' in payload) existing.selected_option = payload.selectedOption;
    state.answersMap.set(questionId, existing);
    updateProgressBar();

    try {
      const res = await fetch('/api/student/answer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getStudentAuthHeaders(),
        },
        body: JSON.stringify({ questionId, ...payload }),
      });
      if (res.ok) {
        clearWorkspaceAuthAlert();
        showSaveIndicator();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.status === 403 && data.code === 'ALREADY_SUBMITTED') {
        await handleStudentAlreadySubmitted();
        return;
      }
      if (res.status === 401) {
        setStudentSessionToken('');
        showSessionAuthError(
          data.error || 'نشست کاربری شما معتبر نیست. لطفاً دوباره وارد پروفایل خود شوید.'
        );
        return;
      }
      alert(data.error || 'خطا در ذخیره پاسخ');
    } catch {
      alert('خطا در ارتباط با سرور هنگام ذخیره پاسخ. لطفاً اتصال اینترنت را بررسی کنید.');
    }
  }

  const IMAGE_FILE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i;
  const HEIC_FILE_EXT_RE = /\.(heic|heif)$/i;
  const DIRECT_UPLOAD_IMAGE_EXT_RE = /\.(jpe?g|png|webp)$/i;
  const PDF_FILE_EXT_RE = /\.pdf$/i;
  const MAX_DIRECT_IMAGE_BYTES = 9.5 * 1024 * 1024;
  const MAX_CLIENT_UPLOAD_BYTES = 10 * 1024 * 1024;

  function isHeicFile(file) {
    const type = String((file && file.type) || '').toLowerCase();
    const name = String((file && file.name) || '');
    return type === 'image/heic' || type === 'image/heif' || HEIC_FILE_EXT_RE.test(name);
  }

  function isImageFile(file) {
    const type = String((file && file.type) || '').toLowerCase();
    const name = String((file && file.name) || '');
    return type.startsWith('image/') || IMAGE_FILE_EXT_RE.test(name);
  }

  function isDirectFallbackImage(file) {
    if (isHeicFile(file)) return false;
    const type = String((file && file.type) || '').toLowerCase();
    const name = String((file && file.name) || '');
    return (
      type === 'image/jpeg' ||
      type === 'image/jpg' ||
      type === 'image/png' ||
      type === 'image/webp' ||
      DIRECT_UPLOAD_IMAGE_EXT_RE.test(name)
    );
  }

  function isPdfFile(file) {
    const type = String((file && file.type) || '').toLowerCase();
    const name = String((file && file.name) || '');
    return type === 'application/pdf' || PDF_FILE_EXT_RE.test(name);
  }

  async function compressImage(file) {
    let objectUrl = '';
    let bitmap = null;
    let canvas = null;
    let smaller = null;

    try {
      objectUrl = URL.createObjectURL(file);
      let source = null;
      let srcWidth = 0;
      let srcHeight = 0;

      if (typeof createImageBitmap === 'function') {
        try {
          bitmap = await createImageBitmap(file);
          source = bitmap;
          srcWidth = bitmap.width;
          srcHeight = bitmap.height;
        } catch {
          bitmap = null;
        }
      }

      if (!source) {
        const img = await new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
          image.src = objectUrl;
        });
        source = img;
        srcWidth = img.naturalWidth || img.width;
        srcHeight = img.naturalHeight || img.height;
      }

      if (!srcWidth || !srcHeight) {
        throw new Error('IMAGE_EMPTY_DIMENSIONS');
      }

      const maxDim = 1400;
      let width = srcWidth;
      let height = srcHeight;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('CANVAS_CONTEXT_UNAVAILABLE');
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(source, 0, 0, width, height);

      const qualities = [0.78, 0.66, 0.54, 0.42];
      let blob = null;
      for (const q of qualities) {
        blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', q));
        if (blob && blob.size <= 220 * 1024) break;
      }

      if (blob && blob.size > 350 * 1024) {
        smaller = document.createElement('canvas');
        smaller.width = Math.max(1, Math.round(width * 0.75));
        smaller.height = Math.max(1, Math.round(height * 0.75));
        const sctx = smaller.getContext('2d');
        if (sctx) {
          sctx.fillStyle = '#ffffff';
          sctx.fillRect(0, 0, smaller.width, smaller.height);
          sctx.drawImage(canvas, 0, 0, smaller.width, smaller.height);
          const smallerBlob = await new Promise((resolve) =>
            smaller.toBlob(resolve, 'image/jpeg', 0.65)
          );
          if (smallerBlob) blob = smallerBlob;
        }
      }

      if (!blob) {
        throw new Error('CANVAS_TO_BLOB_NULL');
      }

      return { blob };
    } finally {
      if (bitmap && typeof bitmap.close === 'function') {
        try {
          bitmap.close();
        } catch {}
      }
      if (objectUrl) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {}
      }
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (smaller) {
        smaller.width = 0;
        smaller.height = 0;
      }
    }
  }

  async function uploadSheetWithRetry(uploadBlob) {
    const sendOnce = () =>
      fetch('/api/student/upload?append=1', {
        method: 'POST',
        headers: {
          'Content-Type': uploadBlob.type || 'application/octet-stream',
          ...getStudentAuthHeaders(),
        },
        body: uploadBlob,
      });

    let res;
    try {
      res = await sendOnce();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 600));
      return sendOnce();
    }

    if (res.status === 502 || res.status === 503 || res.status === 504) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      res = await sendOnce();
    }
    return res;
  }

  function renderUploadedSheetsList() {
    const listEl = document.getElementById('uploaded-sheets-list');
    const summaryEl = document.getElementById('descriptive-upload-summary');
    if (!listEl) return;

    if (summaryEl) {
      summaryEl.innerHTML =
        state.uploads.length > 0
          ? `<div class="alert alert-success">${toPersianDigits(state.uploads.length)} برگه پاسخ با موفقیت بارگذاری شده است ✓</div>`
          : '<div style="color:var(--muted); font-size:0.86rem;">هنوز برگه‌ای ارسال نشده است. می‌توانید یک یا چند تصویر (یا PDF) بارگذاری کنید.</div>';
    }

    if (state.uploads.length === 0) {
      listEl.innerHTML = '';
      return;
    }

    listEl.innerHTML = state.uploads
      .map((u, idx) => {
        const fileUrl = buildStudentUploadUrl(u);
        const isPdf = Boolean(u.is_pdf || String(u.file_path || '').toLowerCase().endsWith('.pdf'));
        const previewHtml = isPdf
          ? `<div class="uploaded-sheet-thumb" style="display:flex; align-items:center; justify-content:center; color:var(--gold); font-weight:800;">PDF</div>`
          : `<img class="uploaded-sheet-thumb" src="${escapeHtml(fileUrl)}" alt="برگه ${idx + 1}" />`;

        return `
          <div class="uploaded-sheet-item">
            ${previewHtml}
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:0.78rem;">
              <strong style="color:var(--gold);">برگه ${toPersianDigits(idx + 1)}</strong>
              <span style="color:var(--muted);">${formatBytes(u.file_size_bytes)}</span>
            </div>
            <div style="display:flex; gap:6px; justify-content:space-between;">
              <a href="${escapeHtml(fileUrl)}" target="_blank" class="btn btn-outline btn-sm" style="flex:1; padding:4px 8px; font-size:0.75rem;">مشاهده</a>
              ${
                u.id
                  ? `<button type="button" class="btn btn-danger btn-sm del-upload-btn" data-upload-id="${u.id}" style="padding:4px 8px; font-size:0.75rem;">حذف</button>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderHintToggleHtml(q, isPractice) {
    if (!isPractice || !q.hint || !String(q.hint).trim()) return '';
    return `
      <div style="margin-top:12px;">
        <button type="button" class="btn btn-hint btn-sm hint-toggle-btn" data-qid="${q.id}" aria-expanded="false">💡 راهنمایی / نکته</button>
        <div id="hint-box-${q.id}" class="hint-box hidden">${escapeHtml(q.hint)}</div>
      </div>
    `;
  }

  function renderQuestions() {
    if (state.questions.length === 0) {
      els.questionsContainer.innerHTML =
        '<div class="card">هنوز سوالی برای این کلاس تعریف نشده است.</div>';
      return;
    }

    const isPractice = !state.workspaceSession || state.workspaceSession.mode !== 'exam';
    const mcqQuestions = [];
    const descriptiveTextQuestions = [];
    const uploadQuestions = [];
    state.questions.forEach((q, idx) => {
      if (q.type === 'text') {
        descriptiveTextQuestions.push({ q, globalIndex: idx });
      } else if (q.type === 'upload') {
        uploadQuestions.push({ q, globalIndex: idx });
      } else {
        mcqQuestions.push({ q, globalIndex: idx });
      }
    });

    const mcqCardsHtml = mcqQuestions
      .map(({ q, globalIndex }, mIdx) => {
        const ans = state.answersMap.get(q.id) || {};
        const personalBadge = q.is_personal
          ? '<span class="badge badge-warning">تمرین ویژه شما</span>'
          : '';
        const optionsHtml = (q.options || [])
          .map((opt, optIdx) => {
            const selected = ans.selected_option === optIdx ? 'selected' : '';
            return `
              <label class="mcq-option ${selected}" data-qid="${q.id}" data-opt="${optIdx}">
                <input type="radio" name="q_${q.id}" value="${optIdx}" ${selected ? 'checked' : ''} />
                <span>${escapeHtml(opt)}</span>
              </label>
            `;
          })
          .join('');
        const diagramHtml = q.diagram ? renderGeometryDiagram(q.diagram) : '';
        const hintHtml = renderHintToggleHtml(q, isPractice);

        return `
          <div id="q-card-${q.id}" class="question-card">
            <div class="question-header">
              <span class="badge badge-primary">سوال تستی ${toPersianDigits(mIdx + 1)} (تمرین ${toPersianDigits(globalIndex + 1)} از ${toPersianDigits(state.questions.length)})</span>
              ${personalBadge}
            </div>
            <p class="question-prompt">${escapeHtml(q.prompt)}</p>
            ${diagramHtml}
            <div class="mcq-list">${optionsHtml}</div>
            ${hintHtml}
          </div>
        `;
      })
      .join('');

    const mcqGroupHtml = mcqQuestions.length > 0
      ? `<div id="mcq-questions-group">
           ${mcqCardsHtml}
           <div id="mcq-next-step-box" class="card hidden" style="text-align:center;">
             <button type="button" id="go-descriptive-tab-btn" class="btn btn-primary">ادامه به بخش تشریحی و ارسال برگه ←</button>
           </div>
         </div>`
      : '';

    let descriptiveHtml = '';
    if (descriptiveTextQuestions.length > 0 || uploadQuestions.length > 0) {
      const boxQuestions =
        descriptiveTextQuestions.length > 0 ? descriptiveTextQuestions : uploadQuestions;
      const itemsHtml = boxQuestions
        .map(({ q }, dIdx) => {
          const personalBadge = q.is_personal
            ? '<span class="badge badge-warning">اختصاصی شما</span>'
            : '';
          const diagramHtml = q.diagram ? renderGeometryDiagram(q.diagram) : '';
          const hintHtml = renderHintToggleHtml(q, isPractice);
          return `
            <div id="desc-q-${q.id}" class="descriptive-q-item">
              <div class="descriptive-q-meta">
                <span class="badge badge-primary">سوال تشریحی ${toPersianDigits(dIdx + 1)} از ${toPersianDigits(boxQuestions.length)}</span>
                ${personalBadge}
              </div>
              <p class="descriptive-q-text">${escapeHtml(q.prompt)}</p>
              ${diagramHtml}
              ${hintHtml}
            </div>
          `;
        })
        .join('');

      const uploadGuidance =
        descriptiveTextQuestions.length > 0 && uploadQuestions.length > 0
          ? `<p style="margin:0 0 10px; color:#fde68a; font-size:0.9rem;">${escapeHtml(uploadQuestions[0].q.prompt)}</p>`
          : '';

      descriptiveHtml = `
        <section id="descriptive-box" class="descriptive-box">
          <div class="descriptive-box-header">
            <h3 class="descriptive-box-title">بخش سوالات تشریحی (حل روی برگه کاغذ)</h3>
            <span class="badge badge-warning">${toPersianDigits(boxQuestions.length)} سوال تشریحی</span>
          </div>
          <div class="handwriting-notice">
            جواب این سوالات را با <strong><u>خط خوش و خوانا</u></strong> روی برگه بنویسید و از بخش زیر تصویر برگه را ارسال کنید.
          </div>
          <div class="descriptive-questions-list">${itemsHtml}</div>
          <div id="descriptive-upload-zone" class="descriptive-upload-section">
            <div class="upload-zone">
              ${uploadGuidance}
              <p style="margin:0 0 12px; color:var(--text); font-size:0.92rem;">
                می‌توانید مستقیم با دوربین گوشی از برگه عکس بگیرید یا تصویر / فایل PDF را انتخاب کنید (امکان افزودن چند صفحه وجود دارد). عکس‌ها قبل از ارسال به‌صورت خودکار کم‌حجم می‌شوند.
              </p>
              <div class="upload-actions-row">
                <label id="camera-upload-label" class="btn btn-upload btn-upload-camera" for="descriptive-camera-input" style="cursor:pointer;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                    <circle cx="12" cy="13" r="4"/>
                  </svg>
                  <span>گرفتن عکس با دوربین</span>
                  <input
                    id="descriptive-camera-input"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    class="hidden"
                  />
                </label>
                <label id="gallery-upload-label" class="btn btn-upload btn-upload-gallery" for="descriptive-file-input" style="cursor:pointer;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <polyline points="21 15 16 10 5 21"/>
                  </svg>
                  <span>انتخاب از گالری یا فایل PDF</span>
                  <input
                    id="descriptive-file-input"
                    type="file"
                    accept="image/*,.heic,.heif,application/pdf"
                    multiple
                    class="hidden"
                  />
                </label>
              </div>
              <div id="descriptive-upload-status" style="margin-top:10px; font-size:0.88rem;"></div>
              <div id="descriptive-upload-summary" style="margin-top:10px;"></div>
              <div id="uploaded-sheets-list" class="uploaded-sheets-grid"></div>
            </div>
          </div>
        </section>
      `;
    }

    els.questionsContainer.innerHTML = mcqGroupHtml + descriptiveHtml;
    renderUploadedSheetsList();

    const goDescBtn = document.getElementById('go-descriptive-tab-btn');
    if (goDescBtn) {
      goDescBtn.addEventListener('click', () => {
        applyWorkspaceTab('descriptive');
        const box = document.getElementById('descriptive-box');
        if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    els.questionsContainer.querySelectorAll('.mcq-option').forEach((label) => {
      label.addEventListener('click', () => {
        const qid = Number(label.dataset.qid);
        const opt = Number(label.dataset.opt);
        els.questionsContainer
          .querySelectorAll(`.mcq-option[data-qid="${qid}"]`)
          .forEach((el) => el.classList.remove('selected'));
        label.classList.add('selected');
        saveAnswer(qid, { selectedOption: opt });
      });
    });

    els.questionsContainer.querySelectorAll('.hint-toggle-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qid = btn.dataset.qid;
        const box = document.getElementById(`hint-box-${qid}`);
        if (!box) return;
        const isHidden = box.classList.toggle('hidden');
        btn.setAttribute('aria-expanded', String(!isHidden));
      });
    });

    async function handleSelectedFiles(files, triggerInput) {
      if (!files || files.length === 0) return;
      const statusEl = document.getElementById('descriptive-upload-status');
      const isCameraTrigger = Boolean(triggerInput && triggerInput.id === 'descriptive-camera-input');

      try {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          try {
            let uploadBlob = file;
            let compressionNote = '';

            if (isImageFile(file) || (isCameraTrigger && !file.type && !isPdfFile(file))) {
              if (statusEl) {
                statusEl.innerHTML = `<span class="badge badge-warning">در حال کم‌حجم‌سازی و ارسال برگه ${toPersianDigits(i + 1)} از ${toPersianDigits(files.length)}...</span>`;
              }
              try {
                const { blob } = await compressImage(file);
                if (!blob) throw new Error('CANVAS_TO_BLOB_NULL');
                uploadBlob = blob;
                compressionNote = `حجم اصلی: ${formatBytes(file.size)} ← فشرده‌شده: ${formatBytes(blob.size)}`;
              } catch {
                if (isHeicFile(file)) {
                  if (statusEl) {
                    statusEl.innerHTML =
                      '<div class="alert alert-danger">فرمت عکس انتخاب‌شده (HEIC/HEIF) قابل تبدیل نیست. لطفاً عکس با فرمت JPG انتخاب کنید یا از دکمه «گرفتن عکس با دوربین» استفاده نمایید.</div>';
                  }
                  continue;
                }
                if (isDirectFallbackImage(file) && file.size <= MAX_DIRECT_IMAGE_BYTES) {
                  uploadBlob = file;
                  compressionNote = `ارسال مستقیم (${formatBytes(file.size)})`;
                } else if (isDirectFallbackImage(file) && file.size > MAX_DIRECT_IMAGE_BYTES) {
                  if (statusEl) {
                    statusEl.innerHTML =
                      '<div class="alert alert-danger">حجم تصویر نباید بیشتر از ۹٫۵ مگابایت باشد. لطفاً از دکمه دوربین استفاده کنید یا تصویر کم‌حجم‌تر انتخاب کنید.</div>';
                  }
                  continue;
                } else {
                  if (statusEl) {
                    statusEl.innerHTML =
                      '<div class="alert alert-danger">پردازش این تصویر ممکن نشد. لطفاً تصویر با فرمت JPG/PNG انتخاب کنید یا از دکمه «گرفتن عکس با دوربین» استفاده نمایید.</div>';
                  }
                  continue;
                }
              }
            } else if (isPdfFile(file)) {
              if (file.size > MAX_CLIENT_UPLOAD_BYTES) {
                if (statusEl) {
                  statusEl.innerHTML =
                    '<div class="alert alert-danger">حجم فایل PDF نباید بیشتر از ۱۰ مگابایت باشد.</div>';
                }
                continue;
              }
              if (statusEl) {
                statusEl.innerHTML = `<span class="badge badge-warning">در حال ارسال فایل ${toPersianDigits(i + 1)} از ${toPersianDigits(files.length)}...</span>`;
              }
            } else {
              if (statusEl) {
                statusEl.innerHTML =
                  '<div class="alert alert-danger">فرمت فایل پشتیبانی نمی‌شود. فقط تصویر (JPG, PNG, WebP) یا فایل PDF مجاز است.</div>';
              }
              continue;
            }

            if (uploadBlob.size > MAX_CLIENT_UPLOAD_BYTES) {
              if (statusEl) {
                statusEl.innerHTML =
                  '<div class="alert alert-danger">حجم فایل نباید بیشتر از ۱۰ مگابایت باشد.</div>';
              }
              continue;
            }

            const res = await uploadSheetWithRetry(uploadBlob);
            const data = await res.json().catch(() => ({}));
            if (res.status === 403 && data.code === 'ALREADY_SUBMITTED') {
              await handleStudentAlreadySubmitted();
              return;
            }
            if (res.status === 401) {
              setStudentSessionToken('');
              showSessionAuthError(
                data.error || 'نشست کاربری شما معتبر نیست. لطفاً دوباره وارد پروفایل خود شوید.',
                statusEl
              );
              return;
            }
            if (!res.ok) {
              if (statusEl) {
                statusEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(data.error || 'خطا در ارسال فایل')}</div>`;
              }
              break;
            }

            clearWorkspaceAuthAlert();
            state.uploads = data.uploads || state.uploads;
            renderUploadedSheetsList();
            updateProgressBar();

            if (statusEl) {
              statusEl.innerHTML = `<div class="alert alert-success">برگه با موفقیت ارسال شد ✓ ${compressionNote ? `(${compressionNote})` : ''}</div>`;
            }
            showSaveIndicator('برگه ارسال شد ✓');
          } catch {
            if (statusEl) {
              statusEl.innerHTML =
                '<div class="alert alert-danger">پردازش یا ارسال فایل ناموفق بود. لطفاً دوباره تلاش کنید.</div>';
            }
          }
        }
      } finally {
        if (triggerInput) triggerInput.value = '';
      }
    }

    const cameraInput = document.getElementById('descriptive-camera-input');
    const fileInput = document.getElementById('descriptive-file-input');
    [cameraInput, fileInput].forEach((inputEl) => {
      if (!inputEl) return;
      inputEl.addEventListener('change', () => {
        const files = Array.from(inputEl.files || []);
        handleSelectedFiles(files, inputEl);
      });
    });

    const sheetsList = document.getElementById('uploaded-sheets-list');
    if (sheetsList) {
      sheetsList.addEventListener('click', async (e) => {
        const delBtn = e.target.closest('.del-upload-btn');
        if (!delBtn) return;
        const uploadId = Number(delBtn.dataset.uploadId);
        if (!uploadId) return;
        delBtn.disabled = true;
        try {
          const res = await fetch(`/api/student/uploads/${uploadId}`, {
            method: 'DELETE',
            headers: {
              ...getStudentAuthHeaders(),
            },
          });
          const data = await res.json().catch(() => ({}));
          if (res.status === 403 && data.code === 'ALREADY_SUBMITTED') {
            await handleStudentAlreadySubmitted();
            return;
          }
          if (res.status === 401) {
            setStudentSessionToken('');
            showSessionAuthError(
              data.error || 'نشست کاربری شما معتبر نیست. لطفاً دوباره وارد پروفایل خود شوید.'
            );
            delBtn.disabled = false;
            return;
          }
          if (res.ok) {
            state.uploads = data.uploads || [];
            renderUploadedSheetsList();
            updateProgressBar();
            showSaveIndicator('برگه حذف شد');
          } else {
            alert(data.error || 'خطا در حذف فایل');
            delBtn.disabled = false;
          }
        } catch {
          alert('خطا در ارتباط با سرور');
          delBtn.disabled = false;
        }
      });
    }
  }

  // =========================================================================
  // Progress Lookup Modal («کارنامه و سوابق من»)
  // =========================================================================
  function openProgressModal() {
    if (!els.progressModal) return;
    els.progressError.classList.add('hidden');
    els.progressError.textContent = '';
    els.progressModal.classList.remove('hidden');
    setTimeout(() => els.progressPhoneInput && els.progressPhoneInput.focus(), 50);
  }

  function closeProgressModalFn() {
    if (!els.progressModal) return;
    els.progressModal.classList.add('hidden');
  }

  async function submitProgressLookup(e) {
    e.preventDefault();
    els.progressError.classList.add('hidden');
    els.progressResults.innerHTML = '';
    els.progressSubmitBtn.disabled = true;
    try {
      const res = await fetch('/api/student/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: els.progressPhoneInput.value,
          accessCode: els.progressCodeInput.value,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        els.progressError.textContent = data.error || 'خطا در دریافت کارنامه';
        els.progressError.classList.remove('hidden');
        return;
      }

      const records = data.records || [];
      els.progressResults.innerHTML =
        `<div class="alert alert-success" style="margin-top:0;">سوابق تحصیلی <strong>${escapeHtml(data.student_name || '')}</strong></div>` +
        records
          .map((rec) => {
            const statusBadge = rec.submitted_at
              ? '<span class="badge badge-success">ثبت نهایی شده ✓</span>'
              : '<span class="badge badge-warning">در حال حل</span>';
            const modeBadge =
              rec.mode === 'exam'
                ? '<span class="badge badge-warning">آزمون</span>'
                : '<span class="badge badge-primary">تمرین آموزشی</span>';
            const descScoreText =
              rec.descriptive_score !== null && rec.descriptive_score !== undefined
                ? `<span class="badge badge-success">نمره تشریحی: ${toPersianDigits(rec.descriptive_score)} از ${toPersianDigits(rec.descriptive_max || 20)}</span>`
                : '<span class="badge badge-neutral">نمره تشریحی: در انتظار تصحیح</span>';
            const neatBadge = rec.neatness_badge
              ? '<span class="badge badge-primary">✨ نشان خط خوش و دقت حل</span>'
              : '';
            const feedbackHtml = rec.teacher_feedback
              ? `<div class="feedback-box"><strong>بازخورد معلم:</strong> ${escapeHtml(rec.teacher_feedback)}</div>`
              : '';

            return `
              <div class="progress-record-card">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                  <strong style="color:var(--gold); font-size:1rem;">${escapeHtml(rec.session_title || `کلاس ${rec.class_code}`)}</strong>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">${modeBadge}${statusBadge}</div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <span class="badge badge-primary">نمره تستی: ${toPersianDigits(rec.mcq_correct)} از ${toPersianDigits(rec.mcq_total)} (${toPersianDigits(rec.mcq_score_20)} از ۲۰)</span>
                  ${descScoreText}
                  ${neatBadge}
                </div>
                ${feedbackHtml}
              </div>
            `;
          })
          .join('');
    } catch {
      els.progressError.textContent = 'ارتباط با سرور برقرار نشد.';
      els.progressError.classList.remove('hidden');
    } finally {
      els.progressSubmitBtn.disabled = false;
    }
  }

  // =========================================================================
  // Event Bindings
  // =========================================================================
  document.addEventListener('click', (e) => {
    const reenterBtn = e.target.closest('.reenter-classes-btn');
    if (reenterBtn) {
      setStudentSessionToken('');
      clearWorkspaceAuthAlert();
      navigateTo('/classes');
      return;
    }
    const progressTrigger = e.target.closest('.open-progress-trigger');
    if (progressTrigger) {
      openProgressModal();
      return;
    }
    const lessonTab = e.target.closest('.lesson-tab-pill');
    if (lessonTab) {
      const tabId = lessonTab.dataset.lessonTab || 'overview';
      if (lessonTab.dataset.scope === 'pub') {
        state.publicLessonTab = tabId;
        renderPublicLesson();
      } else if (lessonTab.dataset.scope === 'ws') {
        state.workspaceLessonTab = tabId;
        renderWorkspaceLesson();
      }
      return;
    }
    const accHeader = e.target.closest('.lesson-accordion-header');
    if (accHeader) {
      const scope = accHeader.dataset.scope || 'pub';
      const lessonKey = accHeader.dataset.lessonKey || 'lesson-0';
      const accKey = accHeader.dataset.accKey;
      if (!accKey) return;
      const accState = getLessonAccordionState(scope, lessonKey);
      const nextOpen = !accState[accKey];
      accState[accKey] = nextOpen;
      const panelEl = accHeader.closest('.lesson-accordion');
      if (panelEl) {
        panelEl.classList.toggle('is-open', nextOpen);
        const bodyEl = panelEl.querySelector('.lesson-accordion-body');
        if (bodyEl) bodyEl.classList.toggle('hidden', !nextOpen);
      }
      accHeader.setAttribute('aria-expanded', String(nextOpen));
      const lessonBody = accHeader.closest('.lesson-body');
      const toggleAllBtn = lessonBody && lessonBody.querySelector('.lesson-acc-toggle-all');
      if (toggleAllBtn) {
        const allOpen = ['concepts', 'formulas', 'examples', 'traps_videos'].every((k) => accState[k]);
        toggleAllBtn.textContent = allOpen ? 'بستن همه بخش‌ها ▲' : 'باز کردن همه بخش‌ها ▼';
      }
      return;
    }
    const toggleAllBtn = e.target.closest('.lesson-acc-toggle-all');
    if (toggleAllBtn) {
      const scope = toggleAllBtn.dataset.scope || 'pub';
      const lessonKey = toggleAllBtn.dataset.lessonKey || 'lesson-0';
      const accState = getLessonAccordionState(scope, lessonKey);
      const allOpen = ['concepts', 'formulas', 'examples', 'traps_videos'].every((k) => accState[k]);
      const targetOpen = !allOpen;
      ['concepts', 'formulas', 'examples', 'traps_videos'].forEach((k) => {
        accState[k] = targetOpen;
      });
      const lessonBody = toggleAllBtn.closest('.lesson-body');
      if (lessonBody) {
        lessonBody.querySelectorAll('.lesson-accordion').forEach((panelEl) => {
          panelEl.classList.toggle('is-open', targetOpen);
          const hdr = panelEl.querySelector('.lesson-accordion-header');
          if (hdr) hdr.setAttribute('aria-expanded', String(targetOpen));
          const b = panelEl.querySelector('.lesson-accordion-body');
          if (b) b.classList.toggle('hidden', !targetOpen);
        });
      }
      toggleAllBtn.textContent = targetOpen ? 'بستن همه بخش‌ها ▲' : 'باز کردن همه بخش‌ها ▼';
      return;
    }
    const pubCatBtn = e.target.closest('.public-cat-pill');
    if (pubCatBtn) {
      state.publicPracticeCategory = pubCatBtn.dataset.pubCat || 'all';
      renderPublicPractice();
      return;
    }
    const pubOptBtn = e.target.closest('.public-opt-btn');
    if (pubOptBtn) {
      const pubId = pubOptBtn.dataset.pubId;
      const optIdx = Number(pubOptBtn.dataset.optIdx);
      if (!pubId || Number.isNaN(optIdx)) return;
      if (state.publicPracticeAnswers[pubId] !== undefined) return;
      state.publicPracticeAnswers[pubId] = optIdx;
      savePublicPracticeToStorage();
      const items = getPublicPracticeItems();
      updatePublicPracticeScoreUI(items);
      const cardEl = pubOptBtn.closest('.public-practice-card');
      const itemIndex = items.findIndex((it) => it.id === pubId);
      if (cardEl && itemIndex !== -1) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = renderPublicPracticeCardHtml(items[itemIndex], itemIndex);
        if (wrapper.firstElementChild) {
          cardEl.replaceWith(wrapper.firstElementChild);
        }
      } else {
        renderPublicPractice();
      }
      return;
    }
    const pubHintBtn = e.target.closest('.public-hint-btn');
    if (pubHintBtn) {
      const pubId = pubHintBtn.dataset.pubId;
      if (!pubId) return;
      if (state.publicPracticeHints.has(pubId)) state.publicPracticeHints.delete(pubId);
      else state.publicPracticeHints.add(pubId);
      const isOpen = state.publicPracticeHints.has(pubId);
      pubHintBtn.setAttribute('aria-expanded', String(isOpen));
      const box = document.querySelector(`[data-pub-hint-box="${CSS.escape(pubId)}"]`);
      if (box) box.classList.toggle('hidden', !isOpen);
      return;
    }
    const labTransformBtn = e.target.closest('.lesson-lab-btn[data-lab="transforms"]');
    if (labTransformBtn) {
      const cardEl = labTransformBtn.closest('.lesson-lab-card');
      const scope = labTransformBtn.dataset.scope || (cardEl && cardEl.dataset.scope) || 'pub';
      getLabState(scope).transform = labTransformBtn.dataset.transform || 'translate';
      updateLabCardInPlace(cardEl, 'transforms', scope);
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

  function handleLabRangeUpdate(rangeEl) {
    const cardEl = rangeEl.closest('.lesson-lab-card');
    const labType = rangeEl.dataset.lab;
    const param = rangeEl.dataset.param;
    const scope = rangeEl.dataset.scope || (cardEl && cardEl.dataset.scope) || 'dir';
    const val = Number(rangeEl.value);
    if (!cardEl || !labType || !param || Number.isNaN(val)) return;

    const ls = getLabState(scope);
    if (labType === 'triangle_ineq' && (param === 'a' || param === 'b' || param === 'c')) {
      ls.tri[param] = val;
      updateLabCardInPlace(cardEl, 'triangle_ineq', scope);
    } else if (labType === 'angle_clock') {
      if (param === 'hour') {
        ls.clock.hour = val;
        ls.clock.source = 'hour';
      } else if (param === 'angle') {
        ls.clock.customAngle = val;
        ls.clock.source = 'angle';
      }
      updateLabCardInPlace(cardEl, 'angle_clock', scope);
    }
  }

  document.addEventListener('input', (e) => {
    const rangeEl = e.target.closest('.lesson-lab-range');
    if (rangeEl) handleLabRangeUpdate(rangeEl);
  });

  document.addEventListener('change', (e) => {
    const rangeEl = e.target.closest('.lesson-lab-range');
    if (rangeEl) {
      handleLabRangeUpdate(rangeEl);
      return;
    }
    const chk = e.target.closest('.lesson-checklist-chk');
    if (chk) {
      const idx = Number(chk.dataset.checkIdx);
      if (chk.checked) state.checklistDone.add(idx);
      else state.checklistDone.delete(idx);
      const item = chk.closest('.lesson-checklist-item');
      if (item) item.classList.toggle('is-checked', chk.checked);
    }
  });

  if (els.workspaceSectionTabs) {
    els.workspaceSectionTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ws-tab]');
      if (!btn) return;
      applyWorkspaceTab(btn.dataset.wsTab);
    });
  }

  if (els.questionNavStrip) {
    els.questionNavStrip.addEventListener('click', (e) => {
      const pill = e.target.closest('.q-nav-pill');
      if (!pill) return;
      const qid = Number(pill.dataset.qid);
      const qtype = pill.dataset.qtype;
      if (qtype === 'mcq') {
        if (state.workspaceTab === 'lesson' || state.workspaceTab === 'descriptive') {
          applyWorkspaceTab('all');
        }
        const target = document.getElementById(`q-card-${qid}`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (qtype === 'text') {
        if (state.workspaceTab === 'lesson' || state.workspaceTab === 'mcq') {
          applyWorkspaceTab('descriptive');
        }
        const target = document.getElementById(`desc-q-${qid}`);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        if (state.workspaceTab === 'lesson' || state.workspaceTab === 'mcq') {
          applyWorkspaceTab('descriptive');
        }
        const target = document.getElementById('descriptive-upload-zone');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  els.classTabs.addEventListener('click', (e) => {
    const pill = e.target.closest('.class-pill');
    if (!pill) return;
    els.studentSearch.value = '';
    const classCode = pill.dataset.classCode;
    if (classCode) {
      navigateTo(`/classes/${encodeURIComponent(classCode)}`);
    } else {
      loadPublicSession(Number(pill.dataset.sessionId));
    }
  });
  els.studentSearch.addEventListener('input', renderStudents);
  els.studentsGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.student-card');
    if (!card) return;
    openLoginModal(Number(card.dataset.id));
  });
  els.cancelLoginBtn.addEventListener('click', closeLoginModal);
  els.loginModal.addEventListener('click', (e) => {
    if (e.target === els.loginModal) closeLoginModal();
  });
  els.loginForm.addEventListener('submit', enterExercise);
  if (els.editPhoneBtn) {
    els.editPhoneBtn.addEventListener('click', () => {
      resetLoginConfirmStep();
      if (els.loginError) {
        els.loginError.classList.add('hidden');
        els.loginError.textContent = '';
      }
      if (els.phoneInput) {
        setTimeout(() => {
          els.phoneInput.focus();
          els.phoneInput.select();
        }, 30);
      }
    });
  }
  if (els.confirmPhoneFinalBtn) {
    els.confirmPhoneFinalBtn.addEventListener('click', async () => {
      const phone = validateLoginPhoneInput();
      if (!phone) {
        resetLoginConfirmStep();
        return;
      }
      await submitStudentEnter(phone);
    });
  }

  if (els.closeProgressModal) {
    els.closeProgressModal.addEventListener('click', closeProgressModalFn);
  }
  if (els.progressModal) {
    els.progressModal.addEventListener('click', (e) => {
      if (e.target === els.progressModal) closeProgressModalFn();
    });
  }
  if (els.progressForm) {
    els.progressForm.addEventListener('submit', submitProgressLookup);
  }

  els.finalSubmitBtn.addEventListener('click', async () => {
    if (hasDescriptiveQuestions() && state.uploads.length === 0) {
      applyWorkspaceTab('descriptive');
      const box = document.getElementById('descriptive-box');
      const statusEl = document.getElementById('descriptive-upload-status');
      if (statusEl) {
        statusEl.innerHTML =
          '<div class="alert alert-danger">لطفاً ابتدا تصویر یا فایل PDF برگه پاسخ سوالات تشریحی خود را ارسال کنید.</div>';
      }
      if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!confirm('آیا از ثبت نهایی تمرین مطمئن هستید؟ بعد از ثبت امکان تغییر یا ویرایش پاسخ‌ها وجود ندارد.')) {
      return;
    }
    els.finalSubmitBtn.disabled = true;
    try {
      const res = await fetch('/api/student/submit', {
        method: 'POST',
        headers: {
          ...getStudentAuthHeaders(),
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 403 && data.code === 'ALREADY_SUBMITTED') {
          await handleStudentAlreadySubmitted();
          return;
        }
        if (res.status === 401) {
          setStudentSessionToken('');
          showSessionAuthError(
            data.error || 'نشست کاربری شما معتبر نیست. لطفاً دوباره وارد پروفایل خود شوید.'
          );
          els.finalSubmitBtn.disabled = false;
          return;
        }
        if (data.code === 'UPLOAD_REQUIRED') {
          applyWorkspaceTab('descriptive');
          const box = document.getElementById('descriptive-box');
          const statusEl = document.getElementById('descriptive-upload-status');
          if (statusEl) {
            statusEl.innerHTML = `<div class="alert alert-danger">${escapeHtml(data.error)}</div>`;
          }
          if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          alert(data.error || 'خطا در ثبت نهایی');
        }
        els.finalSubmitBtn.disabled = false;
        return;
      }
      try {
        await showIntro(250, 'در حال ثبت نهایی و آماده‌سازی کارنامه...');
        hydrateSubmittedProfilePayload(data);
        await navigateTo('/profile/grades', { skipIntro: true });
      } finally {
        hideIntro();
      }
    } catch {
      alert('خطا در ارتباط با سرور');
      els.finalSubmitBtn.disabled = false;
    }
  });

  if (els.toggleAnswerKeyBtn) {
    els.toggleAnswerKeyBtn.addEventListener('click', () => {
      if (!els.studentAnswerKey) return;
      const isHidden = els.studentAnswerKey.classList.toggle('hidden');
      els.toggleAnswerKeyBtn.setAttribute('aria-expanded', String(!isHidden));
      els.toggleAnswerKeyBtn.textContent = isHidden
        ? 'مشاهده پاسخ‌ها و پاسخنامه اختصاصی'
        : 'بستن پاسخ‌ها و پاسخنامه اختصاصی';
    });
  }

  let currentNavSeq = 0;

  function normalizeRoutePath(rawPath) {
    let p = String(rawPath || '/').split('?')[0].split('#')[0].trim();
    if (!p.startsWith('/')) p = `/${p}`;
    if (p.length > 1) p = p.replace(/\/+$/, '');
    if (p === '/index.html') p = '/';
    return p || '/';
  }

  function parseRoute(rawPath) {
    const clean = normalizeRoutePath(rawPath);
    if (clean === '/') {
      return { view: 'role', path: '/' };
    }
    if (clean === '/learn' || clean === '/learn/lessons') {
      return { view: 'public', publicTab: 'lesson', path: clean };
    }
    if (clean === '/learn/practice') {
      return { view: 'public', publicTab: 'practice', path: '/learn/practice' };
    }
    if (clean === '/classes') {
      return { view: 'directory', classCode: null, path: '/classes' };
    }
    const classMatch = clean.match(/^\/classes\/([^/]+)$/);
    if (classMatch) {
      const code = decodeURIComponent(classMatch[1]);
      return {
        view: 'directory',
        classCode: code,
        path: `/classes/${encodeURIComponent(code)}`,
      };
    }
    if (clean === '/profile' || clean === '/profile/exercise') {
      return { view: 'profile', profileTab: 'exercise', path: clean };
    }
    if (clean === '/profile/grades') {
      return { view: 'profile', profileTab: 'grades', path: '/profile/grades' };
    }
    return { view: 'role', path: '/' };
  }

  function syncHistoryPath(targetPath, replace = false) {
    const cleanTarget = normalizeRoutePath(targetPath);
    const current = normalizeRoutePath(window.location.pathname);
    if (current === cleanTarget) {
      if (replace) {
        try {
          window.history.replaceState({ path: cleanTarget }, '', cleanTarget);
        } catch {}
      }
      return;
    }
    try {
      if (replace) {
        window.history.replaceState({ path: cleanTarget }, '', cleanTarget);
      } else {
        window.history.pushState({ path: cleanTarget }, '', cleanTarget);
      }
    } catch {}
  }

  async function navigateTo(path, { replace = false, fromPopstate = false, skipIntro = false } = {}) {
    const navId = ++currentNavSeq;
    const route = parseRoute(path);

    if (route.view === 'profile' && !state.studentInfo) {
      return navigateTo('/classes', { replace: true, fromPopstate: false, skipIntro });
    }

    if (!fromPopstate) {
      syncHistoryPath(route.path, replace);
    }

    if (els.loginModal && !els.loginModal.classList.contains('hidden')) {
      closeLoginModal();
    }
    if (els.progressModal && !els.progressModal.classList.contains('hidden')) {
      closeProgressModalFn();
    }

    if (route.view === 'role') {
      if (!skipIntro) {
        try {
          await showIntro(250, 'در حال بازگشت به صفحه اصلی...');
          if (navId !== currentNavSeq) return;
          showView('role');
        } finally {
          if (navId === currentNavSeq) hideIntro();
        }
      } else {
        showView('role');
      }
      return;
    }

    if (route.view === 'public') {
      const alreadyInPublic = els.publicHubView && !els.publicHubView.classList.contains('hidden');
      const shouldIntro = !skipIntro && !alreadyInPublic;
      try {
        if (shouldIntro) {
          await showIntro(250, 'در حال بارگذاری آموزشگاه عمومی فصل ۴...');
          if (navId !== currentNavSeq) return;
        }
        if (!getPublicSourceSession()) {
          await loadPublicSession();
          if (navId !== currentNavSeq) return;
        }
        showView('public');
        applyPublicTab(route.publicTab);
      } finally {
        if (shouldIntro && navId === currentNavSeq) hideIntro();
      }
      return;
    }

    if (route.view === 'directory') {
      const alreadyInDir = els.directoryView && !els.directoryView.classList.contains('hidden');
      const shouldIntro = !skipIntro && !alreadyInDir;

      let targetSessionId = state.activeSession && state.activeSession.id;
      if (route.classCode) {
        const matched = (state.sessions || []).find(
          (s) => String(s.class_code).toLowerCase() === String(route.classCode).toLowerCase()
        );
        if (matched) targetSessionId = matched.id;
      }

      try {
        const needSessionReload =
          !state.sessions.length ||
          !state.activeSession ||
          (targetSessionId && state.activeSession.id !== targetSessionId) ||
          !alreadyInDir;

        const tasks = [];
        if (shouldIntro) {
          tasks.push(showIntro(250, 'در حال بارگذاری لیست کلاس‌ها و دانش‌آموزان...'));
        }
        if (needSessionReload) {
          tasks.push(loadPublicSession(targetSessionId));
        }
        if (tasks.length) {
          await Promise.all(tasks);
          if (navId !== currentNavSeq) return;
        }

        if (
          route.classCode &&
          state.activeSession &&
          String(state.activeSession.class_code).toLowerCase() !== String(route.classCode).toLowerCase()
        ) {
          const matchedAfter = (state.sessions || []).find(
            (s) => String(s.class_code).toLowerCase() === String(route.classCode).toLowerCase()
          );
          if (matchedAfter && matchedAfter.id !== state.activeSession.id) {
            await loadPublicSession(matchedAfter.id);
            if (navId !== currentNavSeq) return;
          }
        }

        showView('directory');
      } finally {
        if (shouldIntro && navId === currentNavSeq) hideIntro();
      }
      return;
    }

    if (route.view === 'profile') {
      const alreadyInProfile = els.profileView && !els.profileView.classList.contains('hidden');
      const shouldIntro = !skipIntro && !alreadyInProfile;
      try {
        if (shouldIntro) {
          await showIntro(250, 'در حال باز کردن پروفایل شخصی شما...');
          if (navId !== currentNavSeq) return;
        }
        updateProfileHeaderCard();
        showView('profile');
        applyProfileTab(route.profileTab);
      } finally {
        if (shouldIntro && navId === currentNavSeq) hideIntro();
      }
    }
  }

  if (els.publicHubTabs) {
    els.publicHubTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-public-tab]');
      if (!btn) return;
      const tab = btn.dataset.publicTab === 'practice' ? 'practice' : 'lesson';
      navigateTo(tab === 'practice' ? '/learn/practice' : '/learn');
    });
  }

  if (els.publicPracticeResetBtn) {
    els.publicPracticeResetBtn.addEventListener('click', () => {
      state.publicPracticeAnswers = {};
      state.publicPracticeHints.clear();
      savePublicPracticeToStorage();
      renderPublicPractice();
    });
  }

  if (els.profileTabs) {
    els.profileTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-profile-tab]');
      if (!btn) return;
      const tab = btn.dataset.profileTab;
      if (tab === 'public') {
        navigateTo('/learn');
      } else if (tab === 'grades') {
        navigateTo('/profile/grades');
      } else {
        if (normalizeRoutePath(window.location.pathname) === '/profile' && state.profileTab === 'exercise') {
          return;
        }
        navigateTo('/profile/exercise');
      }
    });
  }

  if (els.jumpToGradesBtn) {
    els.jumpToGradesBtn.addEventListener('click', () => {
      navigateTo('/profile/grades');
    });
  }

  if (els.choosePublicHubBtn) {
    els.choosePublicHubBtn.addEventListener('click', () => navigateTo('/learn'));
  }

  if (els.directoryGoPublicBtn) {
    els.directoryGoPublicBtn.addEventListener('click', () => navigateTo('/learn'));
  }

  if (els.chooseStudentRole) {
    els.chooseStudentRole.addEventListener('click', () => navigateTo('/classes'));
  }

  if (els.publicGoProfileBtn) {
    els.publicGoProfileBtn.addEventListener('click', () => navigateTo('/classes'));
  }

  if (els.publicReturnProfileBtn) {
    els.publicReturnProfileBtn.addEventListener('click', () => {
      if (!state.studentInfo) {
        return navigateTo('/classes');
      }
      navigateTo(state.alreadySubmitted ? '/profile/grades' : '/profile');
    });
  }

  function handleTeacherNav(el) {
    if (!el) return;
    el.addEventListener('click', async (e) => {
      e.preventDefault();
      await showIntro(250, 'در حال انتقال به پنل مدیریت معلم...');
      window.location.href = '/teacher';
    });
  }
  handleTeacherNav(els.chooseTeacherRole);
  handleTeacherNav(els.navTeacherLink);

  if (els.backToRolesBtn) els.backToRolesBtn.addEventListener('click', () => navigateTo('/'));
  if (els.publicBackHomeBtn) els.publicBackHomeBtn.addEventListener('click', () => navigateTo('/'));
  if (els.profileBackHomeBtn) els.profileBackHomeBtn.addEventListener('click', () => navigateTo('/'));

  window.addEventListener('popstate', () => {
    navigateTo(window.location.pathname, { fromPopstate: true, skipIntro: true });
  });

  async function init() {
    try {
      const initialIntro = showIntro(1100, 'در حال آماده‌سازی سامانه هوشمند تمرین کلاسی...');
      const mePromise = fetchStudentMe();

      const [me] = await Promise.all([mePromise, loadPublicSession(), initialIntro]);
      if (me && me.authenticated) {
        if (me.already_submitted || me.submitted) {
          hydrateSubmittedProfilePayload(me);
        } else {
          hydrateWorkspacePayload(me);
        }
      }

      const initialPath = normalizeRoutePath(window.location.pathname);
      if (initialPath === '/' && me && me.authenticated) {
        const target = me.already_submitted || me.submitted ? '/profile/grades' : '/profile';
        await navigateTo(target, { replace: true, skipIntro: true });
      } else {
        await navigateTo(initialPath, { replace: true, skipIntro: true });
      }
    } finally {
      hideIntro();
    }
  }

  init();
})();
