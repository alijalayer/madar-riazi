'use strict';

(function () {
  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const fa = (v) => String(v).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
  const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

  const $ = (id) => document.getElementById(id);

  const wb = {
    room: null,
    session: null,
    micHooks: null,
    pages: [{ id: 1, bg: 'grid', strokes: [], objects: [] }],
    currentPage: 0,
    redoStack: [],
    allowStudentDraw: false,

    // Active tool state
    tool: 'pen', // pen | highlighter | eraser | laser | line | arrow | rect | circle | text
    color: '#0f172a',
    size: 3.5,
    palmRejection: false, // true => ONLY pointerType === 'pen' (or mouse) draws!
    autoPenDetected: false,

    // Live drawing state
    drawing: false,
    activePointerId: null,
    activeToolOverride: null, // e.g. stylus side button eraser
    currentStroke: null,
    pendingTextPoint: null,
    laserPoints: [], // { x, y, ts }
    laserRaf: null,
  };

  function isTeacher() {
    return Boolean(wb.session && wb.session.role === 'teacher');
  }

  function canDraw() {
    return isTeacher() || wb.allowStudentDraw;
  }

  function currentPageObj() {
    const p = wb.pages[wb.currentPage] || wb.pages[0];
    if (p && !Array.isArray(p.objects)) p.objects = [];
    return p;
  }

  function commitStroke(stroke) {
    if (!stroke || !canDraw()) return;
    const s = { id: uid(), ...stroke };
    currentPageObj().strokes.push(s);
    wb.redoStack = [];
    renderMain();
    broadcastOp({ type: 'stroke', pageIndex: wb.currentPage, stroke: s });
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  // ==================== CANVAS SIZING & RENDERING ====================
  function resizeCanvases() {
    const stage = $('wb-stage');
    const c = $('wb-canvas');
    const ov = $('wb-overlay');
    if (!stage || !c || !ov) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    c.width = Math.round(rect.width * dpr);
    c.height = Math.round(rect.height * dpr);
    ov.width = Math.round(rect.width * dpr);
    ov.height = Math.round(rect.height * dpr);
    renderMain();
  }

  function drawBackground(ctx, w, h, bgType) {
    ctx.save();
    if (bgType === 'dark') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }

    if (bgType === 'grid' || bgType === 'axes') {
      const step = Math.max(24, Math.round(w / 32));
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x, 0); ctx.lineTo(x, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y); ctx.lineTo(w, y);
      }
      ctx.stroke();
    }

    if (bgType === 'axes') {
      const cx = Math.round(w / 2);
      const cy = Math.round(h / 2);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      // X-axis
      ctx.moveTo(16, cy); ctx.lineTo(w - 16, cy);
      // Y-axis
      ctx.moveTo(cx, 16); ctx.lineTo(cx, h - 16);
      // Arrowheads
      ctx.moveTo(w - 26, cy - 6); ctx.lineTo(w - 14, cy); ctx.lineTo(w - 26, cy + 6);
      ctx.moveTo(cx - 6, 26); ctx.lineTo(cx, 14); ctx.lineTo(cx + 6, 26);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.font = `bold ${Math.max(14, Math.round(w * 0.015))}px sans-serif`;
      ctx.fillText('x', w - 26, cy - 12);
      ctx.fillText('y', cx + 12, 28);
      ctx.fillText('O', cx + 8, cy + 18);
    }

    if (bgType === 'lined') {
      const step = Math.max(28, Math.round(h / 16));
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y); ctx.lineTo(w, y);
      }
      ctx.stroke();
      // Right margin line for Persian notebook
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.beginPath();
      ctx.moveTo(w - Math.round(w * 0.08), 0);
      ctx.lineTo(w - Math.round(w * 0.08), h);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStroke(ctx, w, h, s, bgType) {
    if (!s) return;
    ctx.save();
    const scale = w / 1000;
    const baseWidth = Math.max(1.2, (s.size || 3.5) * scale);

    if (s.tool === 'eraser') {
      ctx.strokeStyle = bgType === 'dark' ? '#0f172a' : '#ffffff';
      ctx.lineWidth = baseWidth * 4.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    } else if (s.tool === 'highlighter') {
      ctx.strokeStyle = s.color || '#f59e0b';
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = baseWidth * 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    } else {
      ctx.strokeStyle = s.color || '#0f172a';
      ctx.fillStyle = s.color || '#0f172a';
      ctx.lineWidth = baseWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }

    const pts = s.points || [];
    if (s.tool === 'text' && s.text && pts.length > 0) {
      const fontSize = Math.max(16, Math.round((s.size || 4) * 5.2 * scale));
      ctx.font = `700 ${fontSize}px Vazirmatn, Tahoma, sans-serif`;
      ctx.direction = 'rtl';
      ctx.fillText(s.text, pts[0][0] * w, pts[0][1] * h);
      ctx.restore();
      return;
    }

    if (pts.length === 0) { ctx.restore(); return; }

    if (s.tool === 'line' || s.tool === 'arrow') {
      const p0 = pts[0];
      const p1 = pts[pts.length - 1];
      const x0 = p0[0] * w, y0 = p0[1] * h;
      const x1 = p1[0] * w, y1 = p1[1] * h;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      if (s.tool === 'arrow') {
        const angle = Math.atan2(y1 - y0, x1 - x0);
        const head = Math.max(12, baseWidth * 4);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - head * Math.cos(angle - Math.PI / 6), y1 - head * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - head * Math.cos(angle + Math.PI / 6), y1 - head * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
      }
    } else if (s.tool === 'rect') {
      const p0 = pts[0];
      const p1 = pts[pts.length - 1];
      ctx.strokeRect(p0[0] * w, p0[1] * h, (p1[0] - p0[0]) * w, (p1[1] - p0[1]) * h);
    } else if (s.tool === 'circle') {
      const p0 = pts[0];
      const p1 = pts[pts.length - 1];
      const cx = ((p0[0] + p1[0]) / 2) * w;
      const cy = ((p0[1] + p1[1]) / 2) * h;
      const rx = Math.abs(p1[0] - p0[0]) * w / 2;
      const ry = Math.abs(p1[1] - p0[1]) * h / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Smooth quadratic Bezier freehand with stylus pressure modulation
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0][0] * w, pts[0][1] * h, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.tool === 'pen' && pts.some((p) => p[2] && p[2] !== 0.5)) {
        // Variable width quadratic pressure segments for smooth stylus ink
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const curr = pts[i];
          const next = pts[i + 1];
          const pressure = curr[2] || 0.5;
          ctx.lineWidth = baseWidth * (0.45 + pressure * 1.15);
          ctx.beginPath();
          if (i === 1) {
            ctx.moveTo(prev[0] * w, prev[1] * h);
          } else {
            const prev2 = pts[i - 2];
            ctx.moveTo(((prev2[0] + prev[0]) / 2) * w, ((prev2[1] + prev[1]) / 2) * h);
          }
          if (next) {
            ctx.quadraticCurveTo(
              curr[0] * w,
              curr[1] * h,
              ((curr[0] + next[0]) / 2) * w,
              ((curr[1] + next[1]) / 2) * h
            );
          } else {
            ctx.lineTo(curr[0] * w, curr[1] * h);
          }
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0][0] * w, pts[0][1] * h);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = ((pts[i][0] + pts[i + 1][0]) / 2) * w;
          const my = ((pts[i][1] + pts[i + 1][1]) / 2) * h;
          ctx.quadraticCurveTo(pts[i][0] * w, pts[i][1] * h, mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last[0] * w, last[1] * h);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function renderMain() {
    const c = $('wb-canvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const page = currentPageObj();
    drawBackground(ctx, c.width, c.height, page.bg || 'grid');
    for (const s of page.strokes) {
      drawStroke(ctx, c.width, c.height, s, page.bg || 'grid');
    }
    if (wb.currentStroke) {
      drawStroke(ctx, c.width, c.height, wb.currentStroke, page.bg || 'grid');
    }
  }

  function renderLaserOverlay() {
    const ov = $('wb-overlay');
    if (!ov) return;
    const ctx = ov.getContext('2d');
    ctx.clearRect(0, 0, ov.width, ov.height);
    const now = Date.now();
    wb.laserPoints = wb.laserPoints.filter((p) => now - p.ts < 900);
    if (!wb.laserPoints.length) {
      wb.laserRaf = null;
      return;
    }
    for (let i = 0; i < wb.laserPoints.length; i++) {
      const p = wb.laserPoints[i];
      const age = (now - p.ts) / 900;
      const alpha = Math.max(0, 1 - age);
      const x = p.x * ov.width;
      const y = p.y * ov.height;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 7 * (1 - age * 0.4), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(239, 68, 68, ${alpha * 0.85})`;
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.restore();
    }
    wb.laserRaf = requestAnimationFrame(renderLaserOverlay);
  }

  function pushLaserPoint(x, y) {
    wb.laserPoints.push({ x, y, ts: Date.now() });
    if (!wb.laserRaf) wb.laserRaf = requestAnimationFrame(renderLaserOverlay);
  }

  // ==================== NETWORK SYNC (LiveKit DataChannel + Server Persist) ====================
  let opPersistQueue = Promise.resolve();

  function enqueuePersistOp(op) {
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (wb.session?.sessionToken) {
        headers.Authorization = `Bearer ${wb.session.sessionToken}`;
      }
      const body = JSON.stringify({ op });
      opPersistQueue = opPersistQueue
        .then(() =>
          fetch('/api/whiteboard/op', {
            method: 'POST',
            headers,
            body,
            cache: 'no-store',
            keepalive: body.length < 32000,
          })
        )
        .catch(() => {});
    } catch {
      // ignore transient network errors
    }
  }

  function broadcastOp(op, { persist = true, reliable = true } = {}) {
    if (wb.room && encoder && wb.room.localParticipant?.permissions?.canPublishData) {
      try {
        const packet = encoder.encode(JSON.stringify({ type: 'wb', op }));
        wb.room.localParticipant.publishData(packet, { reliable }).catch(() => {});
      } catch {
        // ignore transient data channel errors
      }
    }
    if (persist) {
      enqueuePersistOp(op);
    }
  }

  function applyRemoteOp(op) {
    if (!op || typeof op !== 'object') return;
    if (op.type === 'laser') {
      pushLaserPoint(op.x, op.y);
      return;
    }
    const pageIdx = Math.max(0, Math.min(wb.pages.length - 1, Number(op.pageIndex ?? wb.currentPage)));
    const page = wb.pages[pageIdx];
    if (page && !Array.isArray(page.objects)) page.objects = [];

    if (op.type === 'stroke' && op.stroke) {
      if (!page.strokes.some((s) => s.id === op.stroke.id)) {
        page.strokes.push(op.stroke);
      }
    } else if (op.type === 'undo') {
      if (op.strokeId) {
        const idx = page.strokes.findIndex((s) => s.id === op.strokeId);
        if (idx !== -1) page.strokes.splice(idx, 1);
      } else {
        page.strokes.pop();
      }
    } else if (op.type === 'clear') {
      page.strokes = [];
      page.objects = [];
    } else if (op.type === 'bg_change' && op.bg) {
      page.bg = op.bg;
    } else if (op.type === 'page_add') {
      wb.pages.push({ id: wb.pages.length + 1, bg: page.bg || 'grid', strokes: [], objects: [] });
      wb.currentPage = wb.pages.length - 1;
    } else if (op.type === 'page_switch') {
      wb.currentPage = pageIdx;
    } else if (op.type === 'lock_toggle') {
      wb.allowStudentDraw = Boolean(op.allowStudentDraw);
    } else if (op.type === 'obj_add' && op.obj && op.obj.id) {
      if (!page.objects.some((o) => o.id === op.obj.id)) {
        if (page.objects.length >= 30) page.objects.shift();
        page.objects.push(op.obj);
      }
    } else if (op.type === 'obj_update' && op.id && op.patch && typeof op.patch === 'object') {
      const target = page.objects.find((o) => o.id === op.id);
      if (target) {
        const p = op.patch;
        if (typeof p.x === 'number') target.x = p.x;
        if (typeof p.y === 'number') target.y = p.y;
        if (typeof p.w === 'number') target.w = p.w;
        if (typeof p.h === 'number') target.h = p.h;
        if (typeof p.rot === 'number') target.rot = p.rot;
        if (typeof p.locked === 'boolean') target.locked = p.locked;
        if (typeof p.z === 'number') target.z = p.z;
        if (p.data && typeof p.data === 'object') {
          target.data = { ...(target.data || {}), ...p.data };
        }
      }
    } else if (op.type === 'obj_remove' && op.id) {
      page.objects = page.objects.filter((o) => o.id !== op.id);
    } else if (op.type === 'obj_clear') {
      page.objects = [];
    }
    updateUiControls();
    renderMain();
    window.VoiceClassWBTools?.render();
  }

  async function fetchInitialState() {
    try {
      const headers = {};
      if (wb.session?.sessionToken) {
        headers.Authorization = `Bearer ${wb.session.sessionToken}`;
      }
      const res = await fetch('/api/whiteboard/state', { headers, cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data && data.ok && data.whiteboard) {
        wb.pages = data.whiteboard.pages && data.whiteboard.pages.length ? data.whiteboard.pages : wb.pages;
        wb.pages.forEach((p) => {
          if (!Array.isArray(p.strokes)) p.strokes = [];
          if (!Array.isArray(p.objects)) p.objects = [];
        });
        wb.currentPage = Math.min(data.whiteboard.currentPage || 0, wb.pages.length - 1);
        wb.allowStudentDraw = Boolean(data.whiteboard.allowStudentDraw);
        updateUiControls();
        renderMain();
        window.VoiceClassWBTools?.render();
      }
    } catch {
      // Keep local board usable even on transient network hiccup
    }
  }

  // ==================== IN-APP PERSIAN TEXT EDITOR & CLEAR CONFIRMATION ====================
  function openTextEditor(pt) {
    const stage = $('wb-stage');
    const editor = $('wb-text-editor');
    const input = $('wb-text-input');
    if (!stage || !editor || !input) return;

    wb.pendingTextPoint = pt;
    editor.classList.remove('hidden');

    const stageRect = stage.getBoundingClientRect();
    const editorW = Math.min(280, Math.max(210, stageRect.width - 24));
    const editorH = 92;
    const rawX = pt[0] * stageRect.width;
    const rawY = pt[1] * stageRect.height;
    const left = Math.max(12, Math.min(stageRect.width - editorW - 12, rawX - editorW / 2));
    const top = Math.max(12, Math.min(stageRect.height - editorH - 12, rawY - 20));

    editor.style.width = `${editorW}px`;
    editor.style.left = `${Math.round(left)}px`;
    editor.style.top = `${Math.round(top)}px`;
    input.value = '';
    requestAnimationFrame(() => input.focus());
  }

  function closeTextEditor() {
    const editor = $('wb-text-editor');
    const input = $('wb-text-input');
    wb.pendingTextPoint = null;
    if (editor) editor.classList.add('hidden');
    if (input) input.value = '';
  }

  function commitTextEditor() {
    const input = $('wb-text-input');
    if (!input || !wb.pendingTextPoint) {
      closeTextEditor();
      return;
    }
    const txt = input.value.trim();
    const pt = wb.pendingTextPoint;
    closeTextEditor();
    if (!txt) return;

    const stroke = {
      id: uid(),
      tool: 'text',
      color: wb.color,
      size: wb.size,
      text: txt,
      points: [pt],
    };
    currentPageObj().strokes.push(stroke);
    wb.redoStack = [];
    renderMain();
    broadcastOp({ type: 'stroke', pageIndex: wb.currentPage, stroke });
  }

  function openClearConfirm() {
    const modal = $('wb-confirm-modal');
    if (modal) modal.classList.remove('hidden');
  }

  function closeClearConfirm() {
    const modal = $('wb-confirm-modal');
    if (modal) modal.classList.add('hidden');
  }

  function syncFsMicBtn(explicitState) {
    const btn = $('wb-fs-mic-btn');
    if (!btn) return;
    const on = typeof explicitState === 'boolean'
      ? explicitState
      : Boolean(wb.micHooks && wb.micHooks.isMicOn && wb.micHooks.isMicOn());
    btn.classList.toggle('mic-on', on);
    btn.dataset.micState = on ? 'on' : 'off';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.innerHTML = on
      ? '<span class="mic-live-dot" aria-hidden="true"></span><span>🔴 صدا وصل</span>'
      : '<span>🔇 صدا قطع</span>';
    btn.title = on ? 'صدا وصل است (برای قطع میکروفون کلیک کنید)' : 'صدا قطع است (برای وصل میکروفون کلیک کنید)';
  }

  // ==================== POINTER & STYLUS INPUT HANDLERS ====================
  function getNormPoint(e, rect) {
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const p = e.pointerType === 'pen' && typeof e.pressure === 'number' && e.pressure > 0 ? e.pressure : 0.5;
    return [Number(x.toFixed(4)), Number(y.toFixed(4)), Number(p.toFixed(2))];
  }

  function onPointerDown(e) {
    if (!canDraw()) return;

    // Auto-detect stylus pen input
    if (e.pointerType === 'pen' && !wb.autoPenDetected) {
      wb.autoPenDetected = true;
      wb.palmRejection = true;
      updateUiControls();
    }

    // Palm Rejection: ignore finger/palm touch when stylus mode is active
    if (wb.palmRejection && e.pointerType === 'touch') {
      return;
    }

    e.preventDefault();
    const c = $('wb-canvas');
    const rect = c.getBoundingClientRect();
    const pt = getNormPoint(e, rect);

    // Stylus Side Button (barrel button bitmask 32) -> instant Eraser!
    const isStylusEraserBtn = e.pointerType === 'pen' && ((e.buttons & 32) !== 0 || e.button === 5 || e.button === 2);
    const activeTool = isStylusEraserBtn ? 'eraser' : wb.tool;

    if (activeTool === 'text') {
      openTextEditor(pt);
      return;
    }

    closeTextEditor();

    c.setPointerCapture(e.pointerId);
    wb.drawing = true;
    wb.activePointerId = e.pointerId;
    wb.activeToolOverride = activeTool;

    if (activeTool === 'laser') {
      pushLaserPoint(pt[0], pt[1]);
      broadcastOp({ type: 'laser', x: pt[0], y: pt[1] }, { persist: false, reliable: false });
      return;
    }

    wb.currentStroke = {
      id: uid(),
      tool: activeTool,
      color: wb.color,
      size: wb.size,
      points: [pt],
    };
    renderMain();
  }

  let lastLaserSent = 0;
  function onPointerMove(e) {
    if (!wb.drawing || e.pointerId !== wb.activePointerId) return;
    if (wb.palmRejection && e.pointerType === 'touch') return;
    e.preventDefault();

    const c = $('wb-canvas');
    const rect = c.getBoundingClientRect();

    if (wb.activeToolOverride === 'laser') {
      const pt = getNormPoint(e, rect);
      pushLaserPoint(pt[0], pt[1]);
      const now = Date.now();
      if (now - lastLaserSent > 35) {
        lastLaserSent = now;
        broadcastOp({ type: 'laser', x: pt[0], y: pt[1] }, { persist: false, reliable: false });
      }
      return;
    }

    if (!wb.currentStroke) return;
    const isShape = ['line', 'arrow', 'rect', 'circle'].includes(wb.currentStroke.tool);

    if (isShape) {
      const pt = getNormPoint(e, rect);
      wb.currentStroke.points = [wb.currentStroke.points[0], pt];
    } else {
      // Use getCoalescedEvents for high-frequency smooth stylus ink
      const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      for (const ev of events) {
        const pt = getNormPoint(ev, rect);
        const last = wb.currentStroke.points[wb.currentStroke.points.length - 1];
        const dist = Math.hypot(pt[0] - last[0], pt[1] - last[1]);
        if (dist > 0.0022) {
          wb.currentStroke.points.push(pt);
        }
      }
    }
    renderMain();
  }

  function finishStroke(e) {
    if (!wb.drawing || (e && e.pointerId !== wb.activePointerId)) return;
    wb.drawing = false;
    wb.activePointerId = null;

    if (wb.currentStroke) {
      const stroke = wb.currentStroke;
      wb.currentStroke = null;
      currentPageObj().strokes.push(stroke);
      wb.redoStack = [];
      renderMain();
      broadcastOp({ type: 'stroke', pageIndex: wb.currentPage, stroke });
    }
  }

  // ==================== UI CONTROLS ====================
  function updateUiControls() {
    const teacher = isTeacher();
    const drawable = canDraw();
    const page = currentPageObj();

    $('wb-page-indicator').textContent = `صفحه ${fa(wb.currentPage + 1)} / ${fa(wb.pages.length)}`;
    $('wb-bg-select').value = page.bg || 'grid';
    $('wb-toolbar').classList.toggle('hidden', !drawable);
    $('wb-lock-btn').classList.toggle('hidden', !teacher);
    $('wb-lock-btn').textContent = wb.allowStudentDraw ? '🔓 دانش‌آموزان هم می‌نویسند' : '🔒 فقط معلم';
    $('wb-palm-btn').textContent = wb.palmRejection ? '✋ حالت قلم: روشن' : '✋ حالت قلم: خاموش';
    $('wb-palm-btn').classList.toggle('active', wb.palmRejection);
    $('wb-palm-btn').classList.toggle('hidden', !drawable);
    $('wb-status-pill').textContent = teacher
      ? (wb.palmRejection ? 'حالت قلم فعال ✓' : 'آماده تدریس')
      : (wb.allowStudentDraw ? 'اجازه نوشتن دارید ✓' : 'نمایش زنده تخته معلم');

    // Disable teacher-only buttons for students
    ['wb-bg-select', 'wb-clear-btn', 'wb-add-page', 'wb-prev-page', 'wb-next-page'].forEach((id) => {
      const el = $(id);
      if (el) el.disabled = !teacher;
    });
    $('wb-tools-drawer-btn')?.classList.toggle('hidden', !teacher);
    window.VoiceClassWBTools?.onRoleChange();
  }

  function wireWhiteboard() {
    const c = $('wb-canvas');
    if (!c) return;

    c.addEventListener('pointerdown', onPointerDown);
    c.addEventListener('pointermove', onPointerMove);
    c.addEventListener('pointerup', finishStroke);
    c.addEventListener('pointercancel', finishStroke);
    c.addEventListener('contextmenu', (e) => e.preventDefault());

    $('wb-tools').querySelectorAll('.wb-tool').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeTextEditor();
        wb.tool = btn.dataset.tool;
        $('wb-tools').querySelectorAll('.wb-tool').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    $('wb-colors').querySelectorAll('.wb-color').forEach((btn) => {
      btn.addEventListener('click', () => {
        wb.color = btn.dataset.color;
        $('wb-colors').querySelectorAll('.wb-color').forEach((b) => b.classList.toggle('active', b === btn));
        if (wb.tool === 'eraser') {
          wb.tool = 'pen';
          $('wb-tools').querySelectorAll('.wb-tool').forEach((b) => b.classList.toggle('active', b.dataset.tool === 'pen'));
        }
      });
    });

    $('wb-size-range').addEventListener('input', (e) => {
      wb.size = Number(e.target.value) || 3.5;
    });

    $('wb-palm-btn').addEventListener('click', () => {
      wb.palmRejection = !wb.palmRejection;
      updateUiControls();
    });

    $('wb-lock-btn').addEventListener('click', () => {
      if (!isTeacher()) return;
      wb.allowStudentDraw = !wb.allowStudentDraw;
      updateUiControls();
      broadcastOp({ type: 'lock_toggle', allowStudentDraw: wb.allowStudentDraw });
    });

    $('wb-bg-select').addEventListener('change', (e) => {
      if (!isTeacher()) return;
      currentPageObj().bg = e.target.value;
      renderMain();
      broadcastOp({ type: 'bg_change', pageIndex: wb.currentPage, bg: e.target.value });
    });

    $('wb-undo-btn').addEventListener('click', () => {
      if (!canDraw()) return;
      const page = currentPageObj();
      if (!page.strokes.length) return;
      const removed = page.strokes.pop();
      wb.redoStack.push(removed);
      renderMain();
      broadcastOp({ type: 'undo', pageIndex: wb.currentPage, strokeId: removed.id });
    });

    $('wb-redo-btn').addEventListener('click', () => {
      if (!canDraw() || !wb.redoStack.length) return;
      const stroke = wb.redoStack.pop();
      currentPageObj().strokes.push(stroke);
      renderMain();
      broadcastOp({ type: 'stroke', pageIndex: wb.currentPage, stroke });
    });

    $('wb-clear-btn').addEventListener('click', () => {
      if (!isTeacher()) return;
      closeTextEditor();
      openClearConfirm();
    });

    $('wb-confirm-clear-yes')?.addEventListener('click', () => {
      if (!isTeacher()) {
        closeClearConfirm();
        return;
      }
      currentPageObj().strokes = [];
      currentPageObj().objects = [];
      wb.redoStack = [];
      closeClearConfirm();
      renderMain();
      window.VoiceClassWBTools?.render();
      broadcastOp({ type: 'clear', pageIndex: wb.currentPage });
    });

    $('wb-confirm-clear-no')?.addEventListener('click', closeClearConfirm);

    $('wb-confirm-modal')?.addEventListener('click', (e) => {
      if (e.target === $('wb-confirm-modal')) closeClearConfirm();
    });

    $('wb-text-confirm')?.addEventListener('click', commitTextEditor);
    $('wb-text-cancel')?.addEventListener('click', closeTextEditor);
    $('wb-text-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitTextEditor();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeTextEditor();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeTextEditor();
        closeClearConfirm();
        window.VoiceClassWBTools?.closeDrawer();
      }
    });

    $('wb-add-page').addEventListener('click', () => {
      if (!isTeacher() || wb.pages.length >= 20) return;
      wb.pages.push({ id: wb.pages.length + 1, bg: currentPageObj().bg || 'grid', strokes: [], objects: [] });
      wb.currentPage = wb.pages.length - 1;
      wb.redoStack = [];
      updateUiControls();
      renderMain();
      window.VoiceClassWBTools?.render();
      broadcastOp({ type: 'page_add', pageIndex: wb.currentPage });
    });

    $('wb-prev-page').addEventListener('click', () => {
      if (!isTeacher() || wb.currentPage <= 0) return;
      wb.currentPage--;
      updateUiControls();
      renderMain();
      window.VoiceClassWBTools?.render();
      broadcastOp({ type: 'page_switch', pageIndex: wb.currentPage });
    });

    $('wb-next-page').addEventListener('click', () => {
      if (!isTeacher() || wb.currentPage >= wb.pages.length - 1) return;
      wb.currentPage++;
      updateUiControls();
      renderMain();
      window.VoiceClassWBTools?.render();
      broadcastOp({ type: 'page_switch', pageIndex: wb.currentPage });
    });

    $('wb-export-btn').addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = `madar-whiteboard-p${wb.currentPage + 1}.png`;
      link.href = c.toDataURL('image/png');
      link.click();
    });

    $('wb-fullscreen-btn').addEventListener('click', () => {
      const shell = $('wb-shell');
      const isFs = shell.classList.toggle('wb-fullscreen');
      document.body.classList.toggle('wb-fs-active', isFs);
      $('wb-fullscreen-btn').textContent = isFs ? '✕ خروج از تمام‌صفحه' : '⛶ تمام‌صفحه';
      $('wb-fs-mic-btn').classList.toggle('hidden', !isFs || !isTeacher());
      if (isFs && isTeacher()) syncFsMicBtn();
      closeTextEditor();
      setTimeout(resizeCanvases, 60);
    });

    $('wb-fs-mic-btn').addEventListener('click', async () => {
      if (wb.micHooks && wb.micHooks.toggleMic) {
        await wb.micHooks.toggleMic();
        syncFsMicBtn();
      }
    });

    if (typeof ResizeObserver !== 'undefined' && $('wb-stage')) {
      const ro = new ResizeObserver(() => resizeCanvases());
      ro.observe($('wb-stage'));
    }
    window.addEventListener('resize', resizeCanvases);
    setTimeout(resizeCanvases, 150);

    window.VoiceClassWBTools?.init({
      getPage: currentPageObj,
      getPageIndex: () => wb.currentPage,
      isTeacher,
      broadcastOp,
      commitStroke,
      getColor: () => wb.color,
      getSize: () => wb.size,
      fa,
      uid,
    });
  }

  window.VoiceClassWB = {
    onJoin(room, session, micHooks) {
      wb.room = room;
      wb.session = session;
      wb.micHooks = micHooks || null;
      updateUiControls();
      syncFsMicBtn();
      setTimeout(resizeCanvases, 100);
      fetchInitialState();
    },
    onLeave() {
      wb.room = null;
      wb.session = null;
      wb.micHooks = null;
      wb.pages = [{ id: 1, bg: 'grid', strokes: [], objects: [] }];
      wb.currentPage = 0;
      wb.redoStack = [];
      wb.allowStudentDraw = false;
      closeTextEditor();
      closeClearConfirm();
      window.VoiceClassWBTools?.closeDrawer();
      window.VoiceClassWBTools?.render();
      renderMain();
      document.body.classList.remove('wb-fs-active');
      $('wb-shell')?.classList.remove('wb-fullscreen');
      if ($('wb-fullscreen-btn')) $('wb-fullscreen-btn').textContent = '⛶ تمام‌صفحه';
      $('wb-fs-mic-btn')?.classList.add('hidden');
    },
    onData(msg) {
      if (msg && msg.op) applyRemoteOp(msg.op);
    },
    syncMicState(isOn) {
      syncFsMicBtn(Boolean(isOn));
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireWhiteboard);
  } else {
    wireWhiteboard();
  }
})();
