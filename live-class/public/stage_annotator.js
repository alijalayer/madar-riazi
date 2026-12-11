'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

  const COLORS = [
    { id: '#ef4444', label: 'قرمز' },
    { id: '#2563eb', label: 'آبی' },
    { id: '#059669', label: 'سبز' },
    { id: '#0f172a', label: 'مشکی' },
  ];

  const st = {
    session: null,
    hooks: null,
    surfaces: {},
    ro: null,
  };

  function isTeacher() {
    return Boolean(st.session && st.session.role === 'teacher');
  }

  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  function drawStroke(ctx, w, h, stroke) {
    const pts = Array.isArray(stroke?.points) ? stroke.points : [];
    if (!pts.length) return;
    const isHL = stroke.tool === 'highlighter';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke.color || '#ef4444';
    ctx.globalAlpha = isHL ? 0.36 : 0.96;
    const baseSize = Number(stroke.size) || (isHL ? 16 : 3.5);
    const scale = Math.max(0.75, Math.min(1.6, w / 900));
    ctx.lineWidth = (isHL ? Math.max(14, baseSize) : baseSize) * scale;
    ctx.beginPath();
    if (pts.length === 1) {
      const x = pts[0].x * w;
      const y = pts[0].y * h;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(pts[0].x * w, pts[0].y * h);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x * w, pts[i].y * h);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function publishPacket(payloadObj) {
    const room = st.hooks?.room;
    if (!room || !encoder) return;
    try {
      const bytes = encoder.encode(JSON.stringify(payloadObj));
      room.localParticipant.publishData(bytes, { reliable: payloadObj.type !== 'stage_annot_preview' }).catch(() => {});
    } catch {}
  }

  async function sendAnnotationOp(payload) {
    const token = st.session?.sessionToken;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch('/api/stage/annotation', {
      method: 'POST',
      headers,
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.state && st.hooks?.applyState) {
      st.hooks.applyState(data.state);
    }
    publishPacket({ type: 'stage_annot_sync', surface: payload.surface });
    if (st.hooks?.notifySync) st.hooks.notifySync();
    return data;
  }

  function createSurfaceController({ surface, wrapId, canvasId, toggleBtnId, barId, onLabel, offLabel }) {
    const ctrl = {
      surface,
      wrap: $(wrapId),
      canvas: $(canvasId),
      toggleBtn: $(toggleBtnId),
      bar: $(barId),
      onLabel,
      offLabel,
      drawActive: false,
      tool: 'pen',
      color: '#ef4444',
      strokes: [],
      remoteLiveStroke: null,
      drawing: false,
      activePointerId: null,
      currentStroke: null,
      lastPreviewAt: 0,
      lastKey: '',
    };

    function resizeAndRender() {
      if (!ctrl.wrap || !ctrl.canvas) return;
      const rect = ctrl.wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (ctrl.canvas.width !== targetW || ctrl.canvas.height !== targetH) {
        ctrl.canvas.width = targetW;
        ctrl.canvas.height = targetH;
      }
      render();
    }

    function render() {
      if (!ctrl.canvas) return;
      const ctx = ctrl.canvas.getContext('2d');
      if (!ctx) return;
      const w = ctrl.canvas.width;
      const h = ctrl.canvas.height;
      ctx.clearRect(0, 0, w, h);
      for (const s of ctrl.strokes) {
        drawStroke(ctx, w, h, s);
      }
      if (ctrl.remoteLiveStroke) {
        drawStroke(ctx, w, h, ctrl.remoteLiveStroke);
      }
      if (ctrl.currentStroke) {
        drawStroke(ctx, w, h, ctrl.currentStroke);
      }
    }

    function syncUi() {
      const teacher = isTeacher();
      if (ctrl.toggleBtn) {
        ctrl.toggleBtn.classList.toggle('hidden', !teacher);
        ctrl.toggleBtn.textContent = ctrl.drawActive ? ctrl.onLabel : ctrl.offLabel;
        ctrl.toggleBtn.classList.toggle('wb-btn-primary', ctrl.drawActive);
      }
      if (ctrl.bar) {
        ctrl.bar.classList.toggle('hidden', !(teacher && ctrl.drawActive));
      }
      if (ctrl.canvas) {
        ctrl.canvas.classList.toggle('is-drawing', teacher && ctrl.drawActive);
      }
    }

    function buildToolbar() {
      if (!ctrl.bar) return;
      ctrl.bar.innerHTML = `
        <button type="button" class="wb-btn wb-btn-primary ac-an-tool" data-tool="pen">✏️ قلم</button>
        <button type="button" class="wb-btn ac-an-tool" data-tool="highlighter">🖍️ ماژیک</button>
        <div class="ac-an-colors">
          ${COLORS.map((c, idx) => `
            <button type="button" class="ac-an-color ${idx === 0 ? 'active' : ''}" data-color="${c.id}" title="${c.label}" style="background:${c.id};"></button>
          `).join('')}
        </div>
        <button type="button" class="wb-btn ac-an-undo" title="برگشت آخرین خط">↩️ برگشت</button>
        <button type="button" class="wb-btn wb-btn-danger ac-an-clear" title="پاک‌کردن همه نوشته‌ها">🧹 پاک‌کردن</button>
        <button type="button" class="wb-btn ac-an-done" title="خروج از حالت نوشتن برای اسکرول صفحه">🖱️ اسکرول</button>
      `;

      ctrl.bar.querySelectorAll('.ac-an-tool').forEach((btn) => {
        btn.addEventListener('click', () => {
          ctrl.tool = btn.dataset.tool || 'pen';
          ctrl.bar.querySelectorAll('.ac-an-tool').forEach((b) => {
            b.classList.toggle('wb-btn-primary', b.dataset.tool === ctrl.tool);
          });
        });
      });

      ctrl.bar.querySelectorAll('.ac-an-color').forEach((btn) => {
        btn.addEventListener('click', () => {
          ctrl.color = btn.dataset.color || '#ef4444';
          ctrl.bar.querySelectorAll('.ac-an-color').forEach((b) => {
            b.classList.toggle('active', b.dataset.color === ctrl.color);
          });
        });
      });

      ctrl.bar.querySelector('.ac-an-undo')?.addEventListener('click', async () => {
        if (!ctrl.strokes.length) return;
        const popped = ctrl.strokes.pop();
        ctrl.lastKey = JSON.stringify(ctrl.strokes);
        render();
        await sendAnnotationOp({ surface, op: 'undo', strokeId: popped?.id }).catch(() => {});
      });

      ctrl.bar.querySelector('.ac-an-clear')?.addEventListener('click', async () => {
        ctrl.strokes = [];
        ctrl.remoteLiveStroke = null;
        ctrl.lastKey = '[]';
        render();
        await sendAnnotationOp({ surface, op: 'clear' }).catch(() => {});
      });

      ctrl.bar.querySelector('.ac-an-done')?.addEventListener('click', () => {
        ctrl.drawActive = false;
        syncUi();
      });
    }

    function getNormPt(e) {
      const rect = ctrl.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: Math.max(0, Math.min(1, Number(((e.clientX - rect.left) / rect.width).toFixed(4)))),
        y: Math.max(0, Math.min(1, Number(((e.clientY - rect.top) / rect.height).toFixed(4)))),
      };
    }

    if (ctrl.toggleBtn) {
      ctrl.toggleBtn.addEventListener('click', () => {
        if (!isTeacher()) return;
        ctrl.drawActive = !ctrl.drawActive;
        syncUi();
        resizeAndRender();
      });
    }

    if (ctrl.canvas) {
      ctrl.canvas.addEventListener('pointerdown', (e) => {
        if (!isTeacher() || !ctrl.drawActive || e.button > 0) return;
        const pt = getNormPt(e);
        if (!pt) return;
        e.preventDefault();
        ctrl.drawing = true;
        ctrl.activePointerId = e.pointerId;
        try { ctrl.canvas.setPointerCapture(e.pointerId); } catch {}
        resizeAndRender();
        ctrl.currentStroke = {
          id: uid(),
          tool: ctrl.tool,
          color: ctrl.color,
          size: ctrl.tool === 'highlighter' ? 16 : 3.5,
          points: [pt],
        };
        render();
      });

      ctrl.canvas.addEventListener('pointermove', (e) => {
        if (!ctrl.drawing || e.pointerId !== ctrl.activePointerId || !ctrl.currentStroke) return;
        const pt = getNormPt(e);
        if (!pt) return;
        const pts = ctrl.currentStroke.points;
        const prev = pts[pts.length - 1];
        if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 0.002) {
          pts.push(pt);
          render();
          const now = Date.now();
          if (now - ctrl.lastPreviewAt > 60) {
            ctrl.lastPreviewAt = now;
            publishPacket({ type: 'stage_annot_preview', surface, stroke: ctrl.currentStroke });
          }
        }
      });

      const finishStroke = async (e) => {
        if (!ctrl.drawing || e.pointerId !== ctrl.activePointerId || !ctrl.currentStroke) return;
        ctrl.drawing = false;
        ctrl.activePointerId = null;
        try { ctrl.canvas.releasePointerCapture(e.pointerId); } catch {}
        const finalStroke = ctrl.currentStroke;
        ctrl.currentStroke = null;
        ctrl.strokes.push(finalStroke);
        if (ctrl.strokes.length > 400) ctrl.strokes.shift();
        ctrl.lastKey = JSON.stringify(ctrl.strokes);
        render();
        await sendAnnotationOp({ surface, op: 'add', stroke: finalStroke }).catch(() => {});
      };

      ctrl.canvas.addEventListener('pointerup', finishStroke);
      ctrl.canvas.addEventListener('pointercancel', finishStroke);
    }

    buildToolbar();
    syncUi();

    return {
      ctrl,
      resizeAndRender,
      render,
      syncUi,
      applyServerStrokes(list) {
        const arr = Array.isArray(list) ? list : [];
        const key = JSON.stringify(arr);
        if (key === ctrl.lastKey) return;
        ctrl.lastKey = key;
        ctrl.strokes = arr;
        ctrl.remoteLiveStroke = null;
        resizeAndRender();
      },
      reset() {
        ctrl.drawActive = false;
        ctrl.strokes = [];
        ctrl.remoteLiveStroke = null;
        ctrl.currentStroke = null;
        ctrl.drawing = false;
        ctrl.lastKey = '';
        syncUi();
        render();
      },
    };
  }

  function ensureInit() {
    if (!st.surfaces.screen) {
      st.surfaces.screen = createSurfaceController({
        surface: 'screen',
        wrapId: 'ac-screen-annot-wrap',
        canvasId: 'ac-screen-annot-canvas',
        toggleBtnId: 'ac-screen-annot-btn',
        barId: 'ac-screen-annot-bar',
        offLabel: '✏️ نوشتن روی تصویر',
        onLabel: '🖱️ توقف نوشتن',
      });
    }
    if (!st.surfaces.doc) {
      st.surfaces.doc = createSurfaceController({
        surface: 'doc',
        wrapId: 'ac-doc-annot-wrap',
        canvasId: 'ac-doc-annot-canvas',
        toggleBtnId: 'ac-doc-annot-btn',
        barId: 'ac-doc-annot-bar',
        offLabel: '✏️ نوشتن روی فایل',
        onLabel: '🖱️ حالت اسکرول',
      });
    }
    if (!st.ro && typeof ResizeObserver !== 'undefined') {
      st.ro = new ResizeObserver(() => {
        st.surfaces.screen?.resizeAndRender();
        st.surfaces.doc?.resizeAndRender();
      });
      if ($('ac-screen-annot-wrap')) st.ro.observe($('ac-screen-annot-wrap'));
      if ($('ac-doc-annot-wrap')) st.ro.observe($('ac-doc-annot-wrap'));
    }
  }

  window.StageAnnotator = {
    onJoin(session, hooks) {
      ensureInit();
      st.session = session;
      st.hooks = hooks || null;
      st.surfaces.screen.syncUi();
      st.surfaces.doc.syncUi();
    },
    onLeave() {
      st.session = null;
      st.hooks = null;
      st.surfaces.screen?.reset();
      st.surfaces.doc?.reset();
    },
    onState(serverState) {
      ensureInit();
      const sa = serverState?.stageAnnotations;
      if (sa) {
        st.surfaces.screen?.applyServerStrokes(sa.screen);
        st.surfaces.doc?.applyServerStrokes(sa.doc);
      }
    },
    onData(msg) {
      if (!msg || !msg.surface) return;
      const target = st.surfaces[msg.surface];
      if (!target) return;
      if (msg.type === 'stage_annot_preview' && !isTeacher() && msg.stroke) {
        target.ctrl.remoteLiveStroke = msg.stroke;
        target.render();
      } else if (msg.type === 'stage_annot_sync' && st.hooks?.refreshState) {
        target.ctrl.remoteLiveStroke = null;
        st.hooks.refreshState();
      }
    },
    refreshLayout(surface) {
      ensureInit();
      if (surface && st.surfaces[surface]) {
        requestAnimationFrame(() => st.surfaces[surface].resizeAndRender());
      } else {
        requestAnimationFrame(() => {
          st.surfaces.screen?.resizeAndRender();
          st.surfaces.doc?.resizeAndRender();
        });
      }
    },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureInit);
  else ensureInit();
})();