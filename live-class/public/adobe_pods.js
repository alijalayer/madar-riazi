'use strict';

(function () {
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  const fa = (v) => String(v ?? '').replace(/\d/g, (d) => FA[Number(d)]);
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const $ = (id) => document.getElementById(id);

  const ac = {
    session: null,
    hooks: null,
    activePod: 'attendees',
    roomStatus: 'open',
    chatLocked: false,
    lastChatCount: 0,
    currentChatCount: 0,
    lastChatKey: '',
    lastPollKey: '',
    endConfirmPending: false,
    endConfirmTimer: null,
    screenSharing: false,
    hasRemoteScreen: false,
    screenStageHidden: false,
    recording: false,
    recorder: null,
    recordChunks: [],
    recordTimer: null,
    recordSeconds: 0,
    recordAudioCtx: null,
    recordMicStream: null,
    recordCanvas: null,
    recordCanvasTimer: null,
    lastRecUrl: null,
    lastRecBlob: null,
    lastRecName: '',
    lastRecMime: '',
    lastFilesKey: '',
    lastStageFileId: null,
    autoStageNextUpload: false,
    docSync: {
      fileId: null,
      pdfDoc: null,
      page: 1,
      totalPages: 1,
      zoom: 1,
      scrollRatio: 0,
      isPdf: false,
      isSlides: false,
      isHtml: false,
      rendering: false,
      pendingRender: false,
      lastDcAt: 0,
      lastServerAt: 0,
      scrollSendTimer: null,
      persistTimer: null,
      applyingRemoteScroll: false,
    },
  };

  function resetDocSync() {
    const ds = ac.docSync;
    clearTimeout(ds.scrollSendTimer);
    clearTimeout(ds.persistTimer);
    if (ds.pdfDoc) {
      try { ds.pdfDoc.destroy(); } catch {}
    }
    ds.fileId = null;
    ds.pdfDoc = null;
    ds.page = 1;
    ds.totalPages = 1;
    ds.zoom = 1;
    ds.scrollRatio = 0;
    ds.isPdf = false;
    ds.isSlides = false;
    ds.isHtml = false;
    ds.rendering = false;
    ds.pendingRender = false;
    ds.lastDcAt = 0;
    ds.lastServerAt = 0;
    ds.scrollSendTimer = null;
    ds.persistTimer = null;
    ds.applyingRemoteScroll = false;
  }

  function publishDocView({ persist = true, immediatePersist = false } = {}) {
    if (!isTeacher()) return;
    const ds = ac.docSync;
    if (!ds.fileId) return;
    const payloadObj = {
      type: 'doc_view',
      fileId: ds.fileId,
      page: ds.page,
      totalPages: ds.totalPages,
      zoom: ds.zoom,
      scrollRatio: ds.scrollRatio,
      dcAt: Date.now(),
    };
    try {
      const room = ac.hooks?.room;
      if (room?.localParticipant) {
        const bytes = new TextEncoder().encode(JSON.stringify(payloadObj));
        room.localParticipant.publishData(bytes, { reliable: true }).catch(() => {});
      }
    } catch {}
    if (!persist) return;
    const sendPersist = () => {
      postApi('/api/files/doc-view', {
        fileId: ds.fileId,
        page: ds.page,
        totalPages: ds.totalPages,
        zoom: ds.zoom,
        scrollRatio: ds.scrollRatio,
      }).catch(() => {});
    };
    clearTimeout(ds.persistTimer);
    if (immediatePersist) {
      sendPersist();
    } else {
      ds.persistTimer = setTimeout(sendPersist, 260);
    }
  }

  function updatePdfToolbarUi() {
    const ds = ac.docSync;
    const ind = $('ac-pdf-page-ind');
    if (ind) {
      ind.textContent = isTeacher()
        ? `صفحه ${fa(ds.page)} از ${fa(ds.totalPages)}`
        : `📄 صفحه ${fa(ds.page)} از ${fa(ds.totalPages)} • همگام زنده با معلم`;
    }
    const prevBtn = $('ac-pdf-prev');
    const nextBtn = $('ac-pdf-next');
    if (prevBtn) prevBtn.disabled = ds.page <= 1;
    if (nextBtn) nextBtn.disabled = ds.page >= ds.totalPages;
    const zoomEl = $('ac-pdf-zoom-lbl');
    if (zoomEl) zoomEl.textContent = `${fa(Math.round(ds.zoom * 100))}٪`;
  }

  function applyScrollRatioToViewport(ratio) {
    const ds = ac.docSync;
    const safeRatio = Math.max(0, Math.min(1, Number(ratio) || 0));
    ds.applyingRemoteScroll = true;
    try {
      if (ds.isPdf || ds.isSlides) {
        const vp = $('ac-pdf-viewport');
        if (vp) {
          const maxScroll = Math.max(0, vp.scrollHeight - vp.clientHeight);
          vp.scrollTop = Math.round(safeRatio * maxScroll);
        }
      } else if (ds.isHtml) {
        const ifr = $('ac-doc-html-iframe');
        const doc = ifr?.contentDocument;
        const win = ifr?.contentWindow;
        if (doc && win) {
          const el = doc.scrollingElement || doc.documentElement || doc.body;
          const maxScroll = Math.max(0, (el?.scrollHeight || 0) - win.innerHeight);
          win.scrollTo({ top: Math.round(safeRatio * maxScroll), behavior: 'auto' });
        }
      }
    } catch {}
    setTimeout(() => { ds.applyingRemoteScroll = false; }, 60);
  }

  async function renderCurrentPdfPage() {
    const ds = ac.docSync;
    if (!ds.pdfDoc || !ds.isPdf) return;
    if (ds.rendering) {
      ds.pendingRender = true;
      return;
    }
    ds.rendering = true;
    ds.pendingRender = false;
    try {
      const pageNum = Math.max(1, Math.min(ds.totalPages, ds.page));
      ds.page = pageNum;
      updatePdfToolbarUi();
      const page = await ds.pdfDoc.getPage(pageNum);
      const canvas = $('ac-pdf-canvas');
      const vpWrap = $('ac-pdf-viewport');
      if (!canvas || !vpWrap) return;

      const baseVp = page.getViewport({ scale: 1 });
      const availW = Math.max(260, vpWrap.clientWidth - 20);
      const fitScale = Math.min(2.2, availW / baseVp.width);
      const scale = Math.max(0.45, fitScale * ds.zoom);
      const viewport = page.getViewport({ scale });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(viewport.width * dpr);
      canvas.height = Math.round(viewport.height * dpr);
      canvas.style.width = `${Math.round(viewport.width)}px`;
      canvas.style.height = `${Math.round(viewport.height)}px`;

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      await page.render({ canvasContext: ctx, viewport }).promise;

      const status = $('ac-pdf-loading');
      if (status) status.classList.add('hidden');
      applyScrollRatioToViewport(ds.scrollRatio);
      if (window.StageAnnotator) window.StageAnnotator.refreshLayout('doc');
    } catch {
      const status = $('ac-pdf-loading');
      if (status) {
        status.textContent = 'خطا در نمایش صفحه؛ می‌توانید فایل را دانلود کنید.';
        status.classList.remove('hidden');
      }
    } finally {
      ds.rendering = false;
      if (ds.pendingRender) {
        renderCurrentPdfPage();
      }
    }
  }

  async function mountSyncedPdfViewer(docBody, fileId, pdfSrc, initialDocView, extraDlHtml = '') {
    resetDocSync();
    const ds = ac.docSync;
    ds.fileId = fileId;
    ds.isPdf = true;
    if (initialDocView && initialDocView.fileId === fileId) {
      ds.page = Math.max(1, Number(initialDocView.page) || 1);
      ds.totalPages = Math.max(ds.page, Number(initialDocView.totalPages) || 1);
      ds.zoom = Math.max(0.5, Math.min(2.5, Number(initialDocView.zoom) || 1));
      ds.scrollRatio = Math.max(0, Math.min(1, Number(initialDocView.scrollRatio) || 0));
      ds.lastServerAt = Number(initialDocView.updatedAt) || 0;
    }

    const teacherControls = isTeacher()
      ? `
        <div class="ac-pdf-nav-group">
          <button type="button" id="ac-pdf-prev" class="wb-btn" title="صفحه قبل">▶ قبلی</button>
          <span id="ac-pdf-page-ind" class="ac-pdf-page-pill">صفحه ${fa(ds.page)}</span>
          <button type="button" id="ac-pdf-next" class="wb-btn wb-btn-primary" title="صفحه بعد">بعدی ◀</button>
        </div>
        <div class="ac-pdf-zoom-group">
          <button type="button" id="ac-pdf-zoom-out" class="wb-btn" title="کوچک‌نمایی">−</button>
          <span id="ac-pdf-zoom-lbl" class="ac-pdf-zoom-lbl">${fa(Math.round(ds.zoom * 100))}٪</span>
          <button type="button" id="ac-pdf-zoom-in" class="wb-btn" title="بزرگ‌نمایی">+</button>
          ${extraDlHtml}
        </div>
      `
      : `
        <span id="ac-pdf-page-ind" class="ac-pdf-page-pill ac-pdf-sync-pill">📄 صفحه ${fa(ds.page)} • همگام زنده با معلم</span>
        ${extraDlHtml}
      `;

    docBody.innerHTML = `
      <div class="ac-pdf-viewer">
        <div id="ac-pdf-bar" class="ac-pdf-bar">${teacherControls}</div>
        <div id="ac-pdf-viewport" class="ac-pdf-viewport${isTeacher() ? '' : ' is-student'}">
          <div id="ac-pdf-loading" class="ac-pdf-loading">در حال بارگذاری سند همگام‌سازی‌شده...</div>
          <canvas id="ac-pdf-canvas" class="ac-pdf-canvas"></canvas>
        </div>
      </div>
    `;

    if (isTeacher()) {
      $('ac-pdf-prev')?.addEventListener('click', () => {
        if (ds.page > 1) {
          ds.page -= 1;
          ds.scrollRatio = 0;
          renderCurrentPdfPage();
          publishDocView({ persist: true, immediatePersist: true });
        }
      });
      $('ac-pdf-next')?.addEventListener('click', () => {
        if (ds.page < ds.totalPages) {
          ds.page += 1;
          ds.scrollRatio = 0;
          renderCurrentPdfPage();
          publishDocView({ persist: true, immediatePersist: true });
        }
      });
      $('ac-pdf-zoom-in')?.addEventListener('click', () => {
        ds.zoom = Number(Math.min(2.2, ds.zoom + 0.15).toFixed(2));
        renderCurrentPdfPage();
        publishDocView({ persist: true, immediatePersist: true });
      });
      $('ac-pdf-zoom-out')?.addEventListener('click', () => {
        ds.zoom = Number(Math.max(0.6, ds.zoom - 0.15).toFixed(2));
        renderCurrentPdfPage();
        publishDocView({ persist: true, immediatePersist: true });
      });
      const vp = $('ac-pdf-viewport');
      vp?.addEventListener('scroll', () => {
        if (ds.applyingRemoteScroll) return;
        const maxScroll = Math.max(1, vp.scrollHeight - vp.clientHeight);
        ds.scrollRatio = Number(Math.max(0, Math.min(1, vp.scrollTop / maxScroll)).toFixed(4));
        clearTimeout(ds.scrollSendTimer);
        ds.scrollSendTimer = setTimeout(() => {
          publishDocView({ persist: true, immediatePersist: false });
        }, 70);
      }, { passive: true });
    }

    if (!window.pdfjsLib) {
      const loading = $('ac-pdf-loading');
      if (loading) loading.textContent = 'نمایشگر PDF بارگذاری نشد؛ لطفاً صفحه را رفرش کنید.';
      return;
    }

    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.js';
      const loadingTask = window.pdfjsLib.getDocument({ url: pdfSrc, withCredentials: true });
      const pdf = await loadingTask.promise;
      if (ds.fileId !== fileId) {
        try { pdf.destroy(); } catch {}
        return;
      }
      ds.pdfDoc = pdf;
      ds.totalPages = Math.max(1, pdf.numPages || 1);
      if (ds.page > ds.totalPages) ds.page = ds.totalPages;
      updatePdfToolbarUi();
      await renderCurrentPdfPage();
      if (isTeacher()) {
        publishDocView({ persist: true, immediatePersist: true });
      }
    } catch {
      const loading = $('ac-pdf-loading');
      if (loading) loading.textContent = 'بارگذاری پیش‌نمایش سند با خطا مواجه شد؛ از دکمه دانلود استفاده کنید.';
    }
  }

  function mountSyncedHtmlViewer(docBody, fileId, htmlSrc, initialDocView, extraDlHtml = '') {
    resetDocSync();
    const ds = ac.docSync;
    ds.fileId = fileId;
    ds.isHtml = true;
    if (initialDocView && initialDocView.fileId === fileId) {
      ds.scrollRatio = Math.max(0, Math.min(1, Number(initialDocView.scrollRatio) || 0));
      ds.lastServerAt = Number(initialDocView.updatedAt) || 0;
    }

    docBody.innerHTML = `
      <div class="ac-pdf-viewer">
        <div class="ac-pdf-bar">
          <span class="ac-pdf-page-pill ac-pdf-sync-pill">${isTeacher() ? '📊 اسکرول این جدول به‌صورت زنده برای دانش‌آموزان همگام می‌شود' : '📊 نمایش همگام زنده با معلم'}</span>
          ${extraDlHtml}
        </div>
        <iframe id="ac-doc-html-iframe" src="${esc(htmlSrc)}" class="ac-doc-html-iframe${isTeacher() ? '' : ' is-student'}"></iframe>
      </div>
    `;

    const ifr = $('ac-doc-html-iframe');
    if (ifr) {
      ifr.addEventListener('load', () => {
        if (ds.scrollRatio > 0) applyScrollRatioToViewport(ds.scrollRatio);
        if (isTeacher()) {
          try {
            const win = ifr.contentWindow;
            const doc = ifr.contentDocument;
            win?.addEventListener('scroll', () => {
              if (ds.applyingRemoteScroll) return;
              const el = doc?.scrollingElement || doc?.documentElement || doc?.body;
              const maxScroll = Math.max(1, (el?.scrollHeight || 0) - win.innerHeight);
              ds.scrollRatio = Number(Math.max(0, Math.min(1, win.scrollY / maxScroll)).toFixed(4));
              clearTimeout(ds.scrollSendTimer);
              ds.scrollSendTimer = setTimeout(() => {
                publishDocView({ persist: true, immediatePersist: false });
              }, 70);
            }, { passive: true });
          } catch {}
        }
        if (window.StageAnnotator) window.StageAnnotator.refreshLayout('doc');
      });
    }
  }

  function applySlidesZoom() {
    const ds = ac.docSync;
    const stack = $('ac-slides-stack');
    if (stack) {
      stack.style.width = `${Math.round(Math.max(50, Math.min(220, ds.zoom * 100)))}%`;
    }
    updatePdfToolbarUi();
  }

  function scrollToSlidePage(pageNum) {
    const vp = $('ac-pdf-viewport');
    const img = vp?.querySelector(`.ac-slide-page[data-page="${pageNum}"]`);
    if (vp && img) {
      vp.scrollTop = Math.max(0, img.offsetTop - 8);
      const maxScroll = Math.max(1, vp.scrollHeight - vp.clientHeight);
      ac.docSync.scrollRatio = Number(Math.max(0, Math.min(1, vp.scrollTop / maxScroll)).toFixed(4));
    }
  }

  function mountSyncedSlidesViewer(docBody, fileId, slideUrls, initialDocView, extraDlHtml = '') {
    resetDocSync();
    const ds = ac.docSync;
    ds.fileId = fileId;
    ds.isSlides = true;
    ds.totalPages = Math.max(1, slideUrls.length);
    if (initialDocView && initialDocView.fileId === fileId) {
      ds.page = Math.max(1, Math.min(ds.totalPages, Number(initialDocView.page) || 1));
      ds.zoom = Math.max(0.5, Math.min(2.2, Number(initialDocView.zoom) || 1));
      ds.scrollRatio = Math.max(0, Math.min(1, Number(initialDocView.scrollRatio) || 0));
      ds.lastServerAt = Number(initialDocView.updatedAt) || 0;
    }

    const teacherControls = isTeacher()
      ? `
        <div class="ac-pdf-nav-group">
          <button type="button" id="ac-pdf-prev" class="wb-btn" title="صفحه قبل">▲ قبلی</button>
          <span id="ac-pdf-page-ind" class="ac-pdf-page-pill">صفحه ${fa(ds.page)} از ${fa(ds.totalPages)}</span>
          <button type="button" id="ac-pdf-next" class="wb-btn wb-btn-primary" title="صفحه بعد">بعدی ▼</button>
        </div>
        <div class="ac-pdf-zoom-group">
          <button type="button" id="ac-pdf-zoom-out" class="wb-btn" title="کوچک‌نمایی">−</button>
          <span id="ac-pdf-zoom-lbl" class="ac-pdf-zoom-lbl">${fa(Math.round(ds.zoom * 100))}٪</span>
          <button type="button" id="ac-pdf-zoom-in" class="wb-btn" title="بزرگ‌نمایی">+</button>
          ${extraDlHtml}
        </div>
      `
      : `
        <span id="ac-pdf-page-ind" class="ac-pdf-page-pill ac-pdf-sync-pill">📄 صفحه ${fa(ds.page)} از ${fa(ds.totalPages)} • همگام زنده با معلم</span>
        ${extraDlHtml}
      `;

    const slidesHtml = slideUrls
      .map(
        (u, idx) => `
          <div class="ac-slide-page" data-page="${idx + 1}">
            <img src="${esc(authedFileUrl(u, false))}" alt="صفحه ${fa(idx + 1)}" class="ac-slide-img" loading="${idx < 3 ? 'eager' : 'lazy'}" />
            <span class="ac-slide-num">${fa(idx + 1)} / ${fa(slideUrls.length)}</span>
          </div>`
      )
      .join('');

    docBody.innerHTML = `
      <div class="ac-pdf-viewer">
        <div id="ac-pdf-bar" class="ac-pdf-bar">${teacherControls}</div>
        <div id="ac-pdf-viewport" class="ac-pdf-viewport${isTeacher() ? '' : ' is-student'}">
          <div id="ac-slides-stack" class="ac-slides-stack" style="width:${Math.round(ds.zoom * 100)}%;">${slidesHtml}</div>
        </div>
      </div>
    `;

    updatePdfToolbarUi();
    const vp = $('ac-pdf-viewport');

    if (isTeacher()) {
      $('ac-pdf-prev')?.addEventListener('click', () => {
        if (ds.page > 1) {
          ds.page -= 1;
          scrollToSlidePage(ds.page);
          updatePdfToolbarUi();
          publishDocView({ persist: true, immediatePersist: true });
        }
      });
      $('ac-pdf-next')?.addEventListener('click', () => {
        if (ds.page < ds.totalPages) {
          ds.page += 1;
          scrollToSlidePage(ds.page);
          updatePdfToolbarUi();
          publishDocView({ persist: true, immediatePersist: true });
        }
      });
      $('ac-pdf-zoom-in')?.addEventListener('click', () => {
        ds.zoom = Number(Math.min(2.2, ds.zoom + 0.15).toFixed(2));
        applySlidesZoom();
        publishDocView({ persist: true, immediatePersist: true });
      });
      $('ac-pdf-zoom-out')?.addEventListener('click', () => {
        ds.zoom = Number(Math.max(0.6, ds.zoom - 0.15).toFixed(2));
        applySlidesZoom();
        publishDocView({ persist: true, immediatePersist: true });
      });
      vp?.addEventListener('scroll', () => {
        if (ds.applyingRemoteScroll) return;
        const maxScroll = Math.max(1, vp.scrollHeight - vp.clientHeight);
        ds.scrollRatio = Number(Math.max(0, Math.min(1, vp.scrollTop / maxScroll)).toFixed(4));
        // Auto-detect visible page number during continuous scroll
        const pages = vp.querySelectorAll('.ac-slide-page');
        const mid = vp.scrollTop + vp.clientHeight * 0.35;
        let curP = ds.page;
        for (const pEl of pages) {
          if (pEl.offsetTop <= mid) curP = Number(pEl.dataset.page) || curP;
        }
        if (curP !== ds.page) {
          ds.page = curP;
          updatePdfToolbarUi();
        }
        clearTimeout(ds.scrollSendTimer);
        ds.scrollSendTimer = setTimeout(() => {
          publishDocView({ persist: true, immediatePersist: false });
        }, 65);
      }, { passive: true });
      publishDocView({ persist: true, immediatePersist: true });
    } else if (ds.scrollRatio > 0) {
      setTimeout(() => applyScrollRatioToViewport(ds.scrollRatio), 250);
    }

    if (window.StageAnnotator) window.StageAnnotator.refreshLayout('doc');
  }

  function applyRemoteDocView(dv, source = 'server') {
    if (!dv || isTeacher()) return;
    const ds = ac.docSync;
    if (!ds.fileId || dv.fileId !== ds.fileId) return;
    if (source === 'dc') {
      const ts = Number(dv.dcAt) || 0;
      if (ts && ts < ds.lastDcAt) return;
      if (ts) ds.lastDcAt = ts;
    } else {
      const ts = Number(dv.updatedAt) || 0;
      if (ts && ts <= ds.lastServerAt) return;
      if (ts) ds.lastServerAt = ts;
    }

    const maxPages = ds.pdfDoc || ds.isSlides ? ds.totalPages : Math.max(ds.totalPages || 1, Number(dv.totalPages) || 1);
    const nextPage = Math.max(1, Math.min(maxPages, Number(dv.page) || 1));
    const nextZoom = Number(dv.zoom) || ds.zoom || 1;
    const nextScroll = Number(dv.scrollRatio ?? ds.scrollRatio) || 0;
    const zoomChanged = Math.abs(nextZoom - ds.zoom) > 0.01;
    const needsRender = ds.isPdf && ds.pdfDoc && (nextPage !== ds.page || zoomChanged);

    ds.page = nextPage;
    if (!ds.pdfDoc && !ds.isSlides && Number(dv.totalPages) > ds.totalPages) ds.totalPages = Number(dv.totalPages);
    ds.zoom = nextZoom;
    ds.scrollRatio = nextScroll;

    if (ds.isSlides) {
      if (zoomChanged) applySlidesZoom();
      else updatePdfToolbarUi();
      applyScrollRatioToViewport(ds.scrollRatio);
    } else if (needsRender) {
      renderCurrentPdfPage();
    } else {
      updatePdfToolbarUi();
      applyScrollRatioToViewport(ds.scrollRatio);
    }
  }

  function classifySharedFile(f) {
    const name = String(f?.name || '');
    const mime = String(f?.mime || '');
    if (f?.kind === 'recording' || /^video\//i.test(mime) || /\.(webm|mp4|mov)$/i.test(name)) {
      return { type: 'vid', ico: '🎬', label: f?.kind === 'recording' ? 'ضبط کلاس' : 'ویدئوی آموزشی', badge: 'ویدئو' };
    }
    if (/^image\//i.test(mime) || /\.(png|jpe?g|webp|gif|svg)$/i.test(name)) {
      return { type: 'img', ico: '🖼️', label: 'تصویر آموزشی', badge: 'تصویر' };
    }
    if (/pdf/i.test(mime) || /\.pdf$/i.test(name)) {
      return { type: 'pdf', ico: '📕', label: 'فایل PDF', badge: 'PDF' };
    }
    if (/^audio\//i.test(mime) || /\.(mp3|m4a|ogg|wav)$/i.test(name)) {
      return { type: 'aud', ico: '🎵', label: 'فایل صوتی', badge: 'صوت' };
    }
    if (/word|officedocument\.wordprocessingml/i.test(mime) || /\.(doc|docx)$/i.test(name)) {
      return { type: 'word', ico: '📘', label: 'سند Word', badge: 'Word' };
    }
    if (/powerpoint|presentationml/i.test(mime) || /\.(ppt|pptx)$/i.test(name)) {
      return { type: 'ppt', ico: '📙', label: 'اسلاید PowerPoint', badge: 'PowerPoint' };
    }
    if (/excel|spreadsheetml/i.test(mime) || /\.(xls|xlsx|csv)$/i.test(name)) {
      return { type: 'excel', ico: '📗', label: 'جدول Excel', badge: 'Excel' };
    }
    if (/^text\/plain/i.test(mime) || /\.txt$/i.test(name)) {
      return { type: 'txt', ico: '📝', label: 'فایل متنی', badge: 'متن' };
    }
    return { type: 'other', ico: '📎', label: 'فایل آموزشی', badge: 'فایل' };
  }

  function isTeacher() {
    return Boolean(ac.session && ac.session.role === 'teacher');
  }

  function toPersianErr(err, fallback = 'عملیات انجام نشد. لطفاً دوباره تلاش کنید.') {
    if (ac.hooks && typeof ac.hooks.formatError === 'function') {
      return ac.hooks.formatError(err, fallback);
    }
    const raw = typeof err === 'string' ? err : String(err?.message || '');
    const hasPersian = /[\u0600-\u06FF]/.test(raw);
    const hasEnglishLeak = /\b(error|failed|exception|typeerror|syntaxerror|referenceerror|undefined|null|fetch|websocket|network)\b/i.test(raw);
    if (hasPersian && !hasEnglishLeak) return raw;
    return fallback;
  }

  function syncScreenStageUi() {
    const stage = $('ac-screen-stage');
    const restoreBtn = $('ac-screen-restore-btn');
    const active = ac.screenSharing || ac.hasRemoteScreen;
    if (!active) {
      ac.screenStageHidden = false;
      stage?.classList.add('hidden');
      restoreBtn?.classList.add('hidden');
      return;
    }
    stage?.classList.toggle('hidden', ac.screenStageHidden);
    restoreBtn?.classList.toggle('hidden', !ac.screenStageHidden);
    if (!ac.screenStageHidden && window.StageAnnotator) {
      window.StageAnnotator.refreshLayout('screen');
    }
  }

  async function postApi(url, body = {}, explicitSession = null) {
    const sess = explicitSession || ac.session;
    const headers = { 'Content-Type': 'application/json' };
    if (sess?.sessionToken) headers.Authorization = `Bearer ${sess.sessionToken}`;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body || {}),
      });
    } catch (err) {
      throw new Error(toPersianErr(err, 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.'));
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(toPersianErr(data.error, 'عملیات انجام نشد.'));
    if (ac.hooks && ac.hooks.notifySync) ac.hooks.notifySync();
    return data;
  }

  function showPod(podName) {
    ac.activePod = podName;
    ['attendees', 'attendance', 'chat', 'poll', 'files'].forEach((p) => {
      const el = $(`pod-${p}`);
      if (el) el.classList.toggle('hidden', p !== podName);
    });
    $('ac-pod-tabs')?.querySelectorAll('.ac-pod-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.pod === podName);
    });
    if (podName === 'attendance' && isTeacher()) {
      loadAttendancePod();
    }
    if (podName === 'chat') {
      ac.lastChatCount = ac.currentChatCount;
      $('ac-chat-badge')?.classList.add('hidden');
      const chatBox = $('ac-chat-messages');
      if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
    }
  }

  // ==================== LIVE CLASS ATTENDANCE POD (TEACHER ONLY) ====================
  let attFilterMode = 'all';
  let attCache = { entries: [], counts: { total: 0, present: 0, absent: 0, late: 0, excused: 0 } };

  async function loadAttendancePod() {
    if (!isTeacher() || !ac.session) return;
    const expBtn = $('ac-att-export-btn');
    if (expBtn) expBtn.href = authedFileUrl('/api/teacher/attendance/export', false);
    try {
      const headers = {};
      if (ac.session?.sessionToken) headers.Authorization = `Bearer ${ac.session.sessionToken}`;
      const r = await fetch('/api/teacher/attendance', { headers });
      const d = await r.json().catch(() => ({}));
      if (r.ok && Array.isArray(d.entries)) {
        attCache = { entries: d.entries, counts: d.counts || attCache.counts };
        renderAttendancePod();
      }
    } catch {}
  }

  function renderAttendancePod() {
    const sumEl = $('ac-att-summary');
    const listEl = $('ac-att-list');
    if (!listEl) return;
    const c = attCache.counts || { total: 0, present: 0, absent: 0, late: 0, excused: 0 };
    if (sumEl) {
      sumEl.innerHTML = `<span class="ac-att-pill is-present">حاضر: ${fa(c.present)}</span> <span class="ac-att-pill is-absent">غایب: ${fa(c.absent)}</span>${c.late ? ` <span class="ac-att-pill is-late">تأخیر: ${fa(c.late)}</span>` : ''}${c.excused ? ` <span class="ac-att-pill is-excused">موجه: ${fa(c.excused)}</span>` : ''}`;
    }
    const items = attFilterMode === 'absent'
      ? attCache.entries.filter((e) => e.status === 'absent')
      : attCache.entries;
    if (!items.length) {
      listEl.innerHTML = `<div class="ac-empty-msg">${attFilterMode === 'absent' ? '🎉 هیچ غایبی ندارید!' : 'لیست دانش‌آموزان این کلاس خالی است.'}</div>`;
      return;
    }
    listEl.innerHTML = items.map((e) => {
      const joinTime = e.firstJoinedAt ? new Date(e.firstJoinedAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '';
      return `
        <div class="ac-att-row is-${esc(e.status)}">
          <div class="ac-att-top">
            <span class="ac-att-name">${e.onlineNow ? '<span class="ac-att-dot" title="هم‌اکنون آنلاین"></span>' : ''}${esc(e.name)}</span>
            ${joinTime ? `<span class="ac-att-time">ورود ${joinTime}</span>` : ''}
          </div>
          <div class="ac-att-btns">
            <button type="button" class="ac-att-btn${e.status === 'present' ? ' is-active is-present' : ''}" data-att-key="${esc(e.key)}" data-att-st="present">✅ حاضر</button>
            <button type="button" class="ac-att-btn${e.status === 'absent' ? ' is-active is-absent' : ''}" data-att-key="${esc(e.key)}" data-att-st="absent">❌ غایب</button>
            <button type="button" class="ac-att-btn${e.status === 'late' ? ' is-active is-late' : ''}" data-att-key="${esc(e.key)}" data-att-st="late">⏰ تأخیر</button>
            <button type="button" class="ac-att-btn${e.status === 'excused' ? ' is-active is-excused' : ''}" data-att-key="${esc(e.key)}" data-att-st="excused">📝 موجه</button>
          </div>
        </div>`;
    }).join('');

    listEl.querySelectorAll('[data-att-key]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.attKey;
        const status = btn.dataset.attSt;
        try {
          const d = await postApi('/api/teacher/attendance', { key, status });
          if (Array.isArray(d.entries)) {
            attCache = { entries: d.entries, counts: d.counts || attCache.counts };
            renderAttendancePod();
          }
        } catch {}
      });
    });
  }

  function formatBytes(b) {
    if (!b || b < 1024) return `${fa(b || 0)} بایت`;
    if (b < 1024 * 1024) return `${fa((b / 1024).toFixed(1))} کیلوبایت`;
    return `${fa((b / (1024 * 1024)).toFixed(1))} مگابایت`;
  }

  function formatRecTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${fa(m)}:${fa(s)}`;
  }

  function authedFileUrl(rawUrl, download = false) {
    const tok = ac.session?.sessionToken ? `t=${encodeURIComponent(ac.session.sessionToken)}` : '';
    const params = [];
    if (download) params.push('download=1');
    if (tok) params.push(tok);
    return params.length ? `${rawUrl}?${params.join('&')}` : rawUrl;
  }

  function renderFilesAndStage(serverState) {
    const files = Array.isArray(serverState.sharedFiles) ? serverState.sharedFiles : [];
    const stageId = serverState.stageFileId || null;

    const recPill = $('ac-rec-pill');
    if (recPill) {
      if (serverState.isRecording || ac.recording) {
        recPill.classList.remove('hidden');
        recPill.textContent = ac.recording ? `🔴 در حال ضبط ${formatRecTime(ac.recordSeconds)}` : '🔴 کلاس در حال ضبط است';
      } else {
        recPill.classList.add('hidden');
      }
    }

    $('ac-files-teacher-bar')?.classList.toggle('hidden', !isTeacher());

    const fBadge = $('ac-files-badge');
    if (fBadge) {
      fBadge.textContent = fa(files.length);
      fBadge.classList.toggle('hidden', files.length === 0);
    }

    const filesKey = JSON.stringify({ files: files.map((f) => f.id), stageId, t: isTeacher() });
    if (filesKey !== ac.lastFilesKey) {
      ac.lastFilesKey = filesKey;
      const listEl = $('ac-files-list');
      if (listEl) {
        if (!files.length) {
          listEl.innerHTML = '<div class="ac-empty-msg">هنوز فایلی یا ویدئوی ضبط‌شده‌ای به اشتراک گذاشته نشده است.</div>';
        } else {
          listEl.innerHTML = files.slice().reverse().map((f) => {
            const meta = classifySharedFile(f);
            const onStage = stageId === f.id;
            return `
              <div class="ac-file-item ${onStage ? 'ac-file-active' : ''}">
                <div class="ac-file-meta">
                  <span class="ac-file-ico">${meta.ico}</span>
                  <div class="ac-file-info">
                    <div class="ac-file-name" title="${esc(f.name)}">${esc(f.name)}</div>
                    <div class="ac-file-sub">${meta.label} • ${formatBytes(f.size)}</div>
                  </div>
                </div>
                <div class="ac-file-actions">
                  <a href="${esc(authedFileUrl(f.url, true))}" download="${esc(f.name)}" class="wb-btn">⬇️ دانلود</a>
                  ${isTeacher() ? `<button type="button" class="wb-btn ${onStage ? 'wb-btn-primary' : ''} ac-file-stage-btn" data-fid="${esc(f.id)}">${onStage ? '👁️ روی صحنه' : '👁️ نمایش'}</button>` : ''}
                  ${isTeacher() ? `<button type="button" class="wb-btn wb-btn-danger ac-file-del-btn" data-fid="${esc(f.id)}" title="حذف فایل">🗑️</button>` : ''}
                </div>
              </div>
            `;
          }).join('');

          listEl.querySelectorAll('.ac-file-stage-btn').forEach((b) => {
            b.addEventListener('click', async () => {
              const fid = b.dataset.fid;
              const nextId = stageId === fid ? null : fid;
              const res = await postApi('/api/files/stage', { id: nextId }).catch(() => null);
              if (res?.state) renderState(res.state);
            });
          });
          listEl.querySelectorAll('.ac-file-del-btn').forEach((b) => {
            b.addEventListener('click', async () => {
              const res = await postApi('/api/files/delete', { id: b.dataset.fid }).catch(() => null);
              if (res?.state) renderState(res.state);
            });
          });
        }
      }
    }

    if (stageId !== ac.lastStageFileId) {
      ac.lastStageFileId = stageId;
      const docStage = $('ac-doc-stage');
      const docBody = $('ac-doc-stage-body');
      const docTitle = $('ac-doc-stage-title');
      const docDl = $('ac-doc-stage-dl');
      const docClose = $('ac-doc-stage-close');
      const activeFile = stageId ? files.find((f) => f.id === stageId) : null;
      if (docStage && docBody) {
        if (!activeFile) {
          resetDocSync();
          docStage.classList.add('hidden');
          docBody.innerHTML = '';
        } else {
          docStage.classList.remove('hidden');
          if (docTitle) docTitle.textContent = `📄 ${activeFile.name}`;
          if (docDl) {
            docDl.href = authedFileUrl(activeFile.url, true);
            docDl.setAttribute('download', activeFile.name);
          }
          if (docClose) docClose.classList.toggle('hidden', !isTeacher());
          const meta = classifySharedFile(activeFile);
          const viewUrl = authedFileUrl(activeFile.url, false);
          const dlUrl = authedFileUrl(activeFile.url, true);
          const previewUrl = activeFile.previewUrl ? authedFileUrl(activeFile.previewUrl, false) : '';
          const isPreviewPdf = Boolean(previewUrl && /\.pdf(\?|$)/i.test(activeFile.previewUrl || ''));
          const isPreviewHtml = Boolean(previewUrl && /\.html?(\?|$)/i.test(activeFile.previewUrl || ''));
          const origDlBtn = `<a href="${esc(dlUrl)}" download="${esc(activeFile.name)}" class="wb-btn" style="text-decoration:none;">⬇️ فایل اصلی ${esc(meta.badge)}</a>`;

          const slideUrls = Array.isArray(activeFile.slideUrls) ? activeFile.slideUrls : [];
          if (meta.type === 'img') {
            resetDocSync();
            docBody.innerHTML = `<img src="${esc(viewUrl)}" alt="${esc(activeFile.name)}" style="max-width:100%; max-height:65vh; border-radius:10px; display:block; margin:0 auto;" />`;
          } else if (slideUrls.length > 0) {
            mountSyncedSlidesViewer(docBody, activeFile.id, slideUrls, serverState.docView, meta.type === 'pdf' ? '' : origDlBtn);
          } else if (meta.type === 'pdf') {
            mountSyncedPdfViewer(docBody, activeFile.id, viewUrl, serverState.docView);
          } else if (isPreviewPdf) {
            mountSyncedPdfViewer(docBody, activeFile.id, previewUrl, serverState.docView, origDlBtn);
          } else if (isPreviewHtml || meta.type === 'txt') {
            mountSyncedHtmlViewer(docBody, activeFile.id, isPreviewHtml ? previewUrl : viewUrl, serverState.docView, isPreviewHtml ? origDlBtn : '');
          } else if (meta.type === 'vid') {
            resetDocSync();
            docBody.innerHTML = `<video src="${esc(viewUrl)}" controls playsinline style="width:100%; max-height:65vh; border-radius:10px; background:#000;"></video>`;
          } else if (meta.type === 'aud') {
            resetDocSync();
            docBody.innerHTML = `
              <div class="ac-doc-card">
                <div class="ac-doc-card-ico">${meta.ico}</div>
                <span class="ac-doc-card-badge">${meta.badge}</span>
                <div class="ac-doc-card-name">${esc(activeFile.name)}</div>
                <div class="ac-doc-card-meta">${meta.label} • ${formatBytes(activeFile.size)}</div>
                <audio src="${esc(viewUrl)}" controls style="width:100%; max-width:440px;"></audio>
              </div>
            `;
          } else {
            resetDocSync();
            docBody.innerHTML = `
              <div class="ac-doc-card">
                <div class="ac-doc-card-ico">${meta.ico}</div>
                <span class="ac-doc-card-badge">${meta.badge}</span>
                <div class="ac-doc-card-name">${esc(activeFile.name)}</div>
                <div class="ac-doc-card-meta">${meta.label} • ${formatBytes(activeFile.size)}</div>
                <a href="${esc(dlUrl)}" download="${esc(activeFile.name)}" class="btn btn-gold btn-sm" style="text-decoration:none;">⬇️ دریافت و باز کردن فایل در دستگاه</a>
                <div class="ac-doc-card-tip">این فایل برای همه دانش‌آموزان کلاس ارسال و روی صحنه قرار گرفت.</div>
              </div>
            `;
          }
          if (window.StageAnnotator) window.StageAnnotator.refreshLayout('doc');
        }
      }
    } else if (stageId) {
      const activeFile = files.find((f) => f.id === stageId);
      const slideUrls = Array.isArray(activeFile?.slideUrls) ? activeFile.slideUrls : [];
      if (ac.docSync.isSlides && slideUrls.length > ac.docSync.totalPages) {
        const stack = $('ac-slides-stack');
        if (stack) {
          const prevCount = ac.docSync.totalPages;
          const total = slideUrls.length;
          for (let idx = prevCount; idx < total; idx++) {
            const pageDiv = document.createElement('div');
            pageDiv.className = 'ac-slide-page';
            pageDiv.dataset.page = String(idx + 1);
            pageDiv.innerHTML = `<img src="${esc(authedFileUrl(slideUrls[idx], false))}" alt="صفحه ${fa(idx + 1)}" class="ac-slide-img" loading="lazy" /><span class="ac-slide-num">${fa(idx + 1)} / ${fa(total)}</span>`;
            stack.appendChild(pageDiv);
          }
          stack.querySelectorAll('.ac-slide-num').forEach((sp, i) => {
            sp.textContent = `${fa(i + 1)} / ${fa(total)}`;
          });
          ac.docSync.totalPages = total;
          updatePdfToolbarUi();
        }
      }
      if (serverState.docView) {
        applyRemoteDocView(serverState.docView);
      }
    }
  }

  async function uploadBinaryFile(fileOrBlob, fileName, kind = 'file', explicitSession = null) {
    const sess = explicitSession || ac.session;
    const statusEl = $('ac-files-upload-status');
    if (statusEl) {
      statusEl.textContent = kind === 'recording' ? 'در حال ذخیره ویدئوی ضبط‌شده در لیست فایل‌های کلاس...' : `در حال آپلود ${fileName}...`;
      statusEl.classList.remove('hidden');
    }
    try {
      const headers = {
        'Content-Type': fileOrBlob.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(fileName),
        'X-File-Kind': kind,
      };
      if (sess?.sessionToken) headers.Authorization = `Bearer ${sess.sessionToken}`;

      const res = await fetch('/api/files/upload', {
        method: 'POST',
        headers,
        body: fileOrBlob,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(toPersianErr(data.error, 'آپلود فایل ناموفق بود.'));
      if (ac.hooks?.notifySync) ac.hooks.notifySync();
      if (data.state) renderState(data.state);
      if (ac.hooks?.notice) {
        ac.hooks.notice(kind === 'recording' ? 'فیلم ضبط‌شده کلاس ذخیره شد و در پاد «فایل‌ها» در دسترس است.' : `فایل «${fileName}» برای همه دانش‌آموزان به اشتراک گذاشته شد.`);
      }
      return data.file || null;
    } catch (err) {
      if (ac.hooks?.notice) ac.hooks.notice(toPersianErr(err, 'خطا در آپلود فایل.'));
      return null;
    } finally {
      if (statusEl) statusEl.classList.add('hidden');
    }
  }

  function openShareModal() {
    if (!isTeacher()) return;
    const modal = $('ac-share-modal');
    if (!modal) return;
    const canDisplayMedia = Boolean(navigator?.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function');
    $('ac-share-opt-entire')?.toggleAttribute('disabled', !canDisplayMedia);
    $('ac-share-opt-tab')?.toggleAttribute('disabled', !canDisplayMedia);
    $('ac-share-mobile-note')?.classList.toggle('hidden', canDisplayMedia);
    modal.classList.remove('hidden');
  }

  function closeShareModal() {
    $('ac-share-modal')?.classList.add('hidden');
  }

  async function toggleScreenShare(mode = 'entire') {
    const room = ac.hooks?.room;
    const btn = $('ac-screen-btn');
    if (!room || !isTeacher()) return;
    try {
      const next = !ac.screenSharing;
      if (next) {
        const displaySurface = mode === 'tab' ? 'browser' : 'monitor';
        const baseOpts = {
          audio: true,
          preferCurrentTab: false,
          selfBrowserSurface: 'include',
          surfaceSwitching: 'include',
          systemAudio: 'include',
        };
        try {
          await room.localParticipant.setScreenShareEnabled(true, {
            ...baseOpts,
            video: { displaySurface },
          });
        } catch (surfaceErr) {
          if (surfaceErr && (surfaceErr.name === 'NotAllowedError' || surfaceErr.name === 'AbortError')) {
            throw surfaceErr;
          }
          await room.localParticipant.setScreenShareEnabled(true, baseOpts);
        }
      } else {
        await room.localParticipant.setScreenShareEnabled(false, { audio: true });
      }
      ac.screenSharing = Boolean(room.localParticipant.isScreenShareEnabled);
      if (btn) {
        btn.textContent = ac.screenSharing ? '⏹️ توقف اشتراک‌گذاری' : '🖥️ اشتراک‌گذاری';
        btn.classList.toggle('btn-gold', ac.screenSharing);
        btn.classList.toggle('btn-ghost', !ac.screenSharing);
      }
      const wrap = $('ac-screen-video-wrap');
      if (ac.screenSharing) {
        const pub = room.localParticipant.getTrackPublication(window.LivekitClient.Track.Source.ScreenShare);
        if (pub?.track && wrap) {
          wrap.innerHTML = '';
          const v = pub.track.attach();
          v.muted = true;
          v.playsInline = true;
          v.autoplay = true;
          wrap.appendChild(v);
          ac.screenStageHidden = false;
          syncScreenStageUi();
          pub.track.mediaStreamTrack?.addEventListener('ended', () => {
            ac.screenSharing = false;
            room.localParticipant.setScreenShareEnabled(false).catch(() => {});
            if (btn) {
              btn.textContent = '🖥️ اشتراک‌گذاری';
              btn.classList.remove('btn-gold');
              btn.classList.add('btn-ghost');
            }
            if (wrap) wrap.innerHTML = '';
            syncScreenStageUi();
            if (ac.hooks?.notice) ac.hooks.notice('اشتراک‌گذاری صفحه نمایش متوقف شد.');
          }, { once: true });
        }
        if (ac.hooks?.notice) {
          ac.hooks.notice(
            mode === 'tab'
              ? 'پنجره یا تب انتخاب‌شده به صورت زنده برای همه دانش‌آموزان پخش می‌شود.'
              : 'تصویر انتخاب‌شده به صورت زنده برای همه دانش‌آموزان پخش می‌شود. تا زمان توقف اشتراک، تصویر برقرار می‌ماند.'
          );
        }
      } else {
        if (wrap) wrap.innerHTML = '';
        syncScreenStageUi();
        if (ac.hooks?.notice) ac.hooks.notice('اشتراک‌گذاری صفحه نمایش متوقف شد.');
      }
    } catch {
      ac.screenSharing = false;
      if (btn) {
        btn.textContent = '🖥️ اشتراک‌گذاری';
        btn.classList.remove('btn-gold');
        btn.classList.add('btn-ghost');
      }
      syncScreenStageUi();
      if (ac.hooks?.notice) ac.hooks.notice('اشتراک‌گذاری صفحه لغو شد یا مرورگر شما از آن پشتیبانی نمی‌کند.');
    }
  }

  function cleanupRecordingResources() {
    if (ac.recordTimer) {
      clearInterval(ac.recordTimer);
      ac.recordTimer = null;
    }
    if (ac.recordCanvasTimer) {
      clearInterval(ac.recordCanvasTimer);
      ac.recordCanvasTimer = null;
    }
    ac.recordCanvas = null;
    if (ac.recordMicStream) {
      ac.recordMicStream.getTracks().forEach((t) => t.stop());
      ac.recordMicStream = null;
    }
    if (ac.recordAudioCtx) {
      try { ac.recordAudioCtx.close(); } catch {}
      ac.recordAudioCtx = null;
    }
  }

  function showRecordingReadyBar({ url, fileName, size, isVideo }) {
    const bar = $('ac-rec-ready-bar');
    const titleEl = $('ac-rec-ready-title');
    const metaEl = $('ac-rec-ready-meta');
    const dlLink = $('ac-rec-dl-link');
    const shareBtn = $('ac-rec-share-btn');
    const srvLink = $('ac-rec-server-link');
    if (!bar) return;
    if (titleEl) {
      titleEl.textContent = isVideo
        ? '🎬 ویدئوی ضبط کلاس آماده دانلود است'
        : '🎙️ فایل صوتی ضبط کلاس آماده دانلود است';
    }
    if (metaEl) {
      metaEl.textContent = `${fileName} • ${formatBytes(size)}`;
    }
    if (dlLink) {
      dlLink.href = url;
      dlLink.setAttribute('download', fileName);
    }
    if (srvLink) {
      srvLink.classList.add('hidden');
      srvLink.href = '#';
    }
    if (shareBtn) {
      const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
      shareBtn.classList.toggle('hidden', !canShare);
    }
    bar.classList.remove('hidden');
  }

  async function toggleRecording() {
    const btn = $('ac-record-btn');
    if (!isTeacher()) return;

    if (ac.recording && ac.recorder) {
      try { ac.recorder.stop(); } catch {}
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      if (ac.hooks?.notice) ac.hooks.notice('مرورگر شما از قابلیت ضبط کلاس پشتیبانی نمی‌کند.');
      return;
    }

    const savedSession = ac.session ? { ...ac.session } : null;

    try {
      const tracks = [];
      const screenVideo = $('ac-screen-video-wrap')?.querySelector('video');
      const wbCanvas = $('wb-canvas');

      if (screenVideo && screenVideo.srcObject && screenVideo.srcObject.getVideoTracks().length) {
        tracks.push(screenVideo.srcObject.getVideoTracks()[0]);
      } else if (wbCanvas && wbCanvas.width > 0 && wbCanvas.height > 0 && typeof wbCanvas.captureStream === 'function') {
        try {
          // Offscreen mirror canvas painted on an interval so MediaRecorder always receives live frames
          const mirror = document.createElement('canvas');
          const scale = Math.min(1, 1280 / wbCanvas.width, 720 / wbCanvas.height);
          mirror.width = Math.max(320, Math.round(wbCanvas.width * scale));
          mirror.height = Math.max(180, Math.round(wbCanvas.height * scale));
          const mctx = mirror.getContext('2d');
          const paintMirror = () => {
            if (!mctx || !wbCanvas.width || !wbCanvas.height) return;
            mctx.fillStyle = '#ffffff';
            mctx.fillRect(0, 0, mirror.width, mirror.height);
            mctx.drawImage(wbCanvas, 0, 0, mirror.width, mirror.height);
          };
          paintMirror();
          ac.recordCanvas = mirror;
          ac.recordCanvasTimer = setInterval(paintMirror, 125);
          const cStream = mirror.captureStream(10);
          if (cStream && cStream.getVideoTracks().length) {
            tracks.push(cStream.getVideoTracks()[0]);
          }
        } catch {
          if (ac.recordCanvasTimer) {
            clearInterval(ac.recordCanvasTimer);
            ac.recordCanvasTimer = null;
          }
          ac.recordCanvas = null;
        }
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        await ctx.resume().catch(() => {});
        const dest = ctx.createMediaStreamDestination();
        ac.recordAudioCtx = ctx;

        // Reuse active LiveKit mic track when available (prevents mobile double-mic lock)
        let micAttached = false;
        let hasAudioInput = false;
        try {
          const lkPub = ac.hooks?.room?.localParticipant?.getTrackPublication?.(window.LivekitClient?.Track?.Source?.Microphone);
          const lkTrack = lkPub?.track?.mediaStreamTrack;
          if (lkTrack && lkTrack.readyState === 'live') {
            ctx.createMediaStreamSource(new MediaStream([lkTrack])).connect(dest);
            micAttached = true;
            hasAudioInput = true;
          }
        } catch {}

        if (!micAttached && navigator.mediaDevices?.getUserMedia) {
          try {
            const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            ac.recordMicStream = micStream;
            ctx.createMediaStreamSource(micStream).connect(dest);
            hasAudioInput = true;
          } catch {}
        }

        document.querySelectorAll('#remote-audio-container audio').forEach((el) => {
          try {
            if (el.srcObject) {
              ctx.createMediaStreamSource(el.srcObject).connect(dest);
              hasAudioInput = true;
            }
          } catch {}
        });
        if (hasAudioInput && dest.stream.getAudioTracks().length) {
          tracks.push(dest.stream.getAudioTracks()[0]);
        }
      }

      if (!tracks.length) {
        cleanupRecordingResources();
        if (ac.hooks?.notice) ac.hooks.notice('منبع تصویر یا صدا برای ضبط یافت نشد.');
        return;
      }

      const hasVideo = tracks.some((t) => t.kind === 'video');
      const mimeCandidates = hasVideo
        ? [
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm',
            'video/mp4;codecs=avc1,mp4a.40.2',
            'video/mp4',
          ]
        : [
            'audio/webm;codecs=opus',
            'audio/webm',
            'audio/mp4',
          ];

      let chosenMime = '';
      for (const m of mimeCandidates) {
        try {
          if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) {
            chosenMime = m;
            break;
          }
        } catch {}
      }

      const combined = new MediaStream(tracks);
      const recOpts = {};
      if (chosenMime) recOpts.mimeType = chosenMime;
      if (hasVideo) recOpts.videoBitsPerSecond = 1100000;
      const recorder = Object.keys(recOpts).length ? new MediaRecorder(combined, recOpts) : new MediaRecorder(combined);
      ac.recorder = recorder;
      ac.recordChunks = [];
      ac.recording = true;
      ac.recordSeconds = 0;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) ac.recordChunks.push(e.data);
      };

      recorder.onstop = async () => {
        ac.recording = false;
        ac.recorder = null;
        cleanupRecordingResources();
        if (btn) {
          btn.textContent = '🔴 ضبط کلاس';
          btn.classList.remove('btn-danger-outline');
          btn.classList.add('btn-ghost');
        }
        $('ac-rec-pill')?.classList.add('hidden');

        const actualMime = recorder.mimeType || chosenMime || (hasVideo ? 'video/webm' : 'audio/webm');
        const ext = actualMime.includes('mp4') ? '.mp4' : '.webm';
        const blob = new Blob(ac.recordChunks, { type: actualMime });
        ac.recordChunks = [];

        let fname = '';
        if (blob.size > 0) {
          const now = new Date();
          const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
          fname = `class-recording-${stamp}${ext}`;

          if (ac.lastRecUrl) {
            try { URL.revokeObjectURL(ac.lastRecUrl); } catch {}
          }
          const objUrl = URL.createObjectURL(blob);
          ac.lastRecUrl = objUrl;
          ac.lastRecBlob = blob;
          ac.lastRecName = fname;
          ac.lastRecMime = actualMime;

          // Trigger direct download synchronously BEFORE any await (preserves user gesture)
          try {
            const a = document.createElement('a');
            a.href = objUrl;
            a.download = fname;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            a.remove();
          } catch {}

          // Always render persistent download & mobile share bar (never auto-revoked on a timer)
          showRecordingReadyBar({
            url: objUrl,
            fileName: fname,
            size: blob.size,
            isVideo: hasVideo && !actualMime.startsWith('audio/'),
          });
        } else if (ac.hooks?.notice) {
          ac.hooks.notice('فایل ضبط‌شده خالی بود؛ لطفاً دوباره تلاش کنید.');
        }

        await postApi('/api/recording/status', { isRecording: false }, savedSession).catch(() => null);

        if (blob.size > 0 && blob.size <= 38 * 1024 * 1024) {
          const uploaded = await uploadBinaryFile(blob, fname, 'recording', savedSession);
          if (uploaded && uploaded.url) {
            const srvLink = $('ac-rec-server-link');
            const metaEl = $('ac-rec-ready-meta');
            if (srvLink) {
              srvLink.href = authedFileUrl(uploaded.url, true);
              srvLink.setAttribute('download', fname);
              srvLink.classList.remove('hidden');
            }
            if (metaEl) {
              metaEl.textContent = `${fname} • ${formatBytes(blob.size)} • در لیست فایل‌های کلاس هم ذخیره شد ✓`;
            }
          }
        }
      };

      recorder.start(1000);
      await postApi('/api/recording/status', { isRecording: true }, savedSession).catch(() => null);
      if (btn) {
        btn.textContent = '⏹️ توقف ضبط (۰۰:۰۰)';
        btn.classList.remove('btn-ghost');
        btn.classList.add('btn-danger-outline');
      }
      const recPill = $('ac-rec-pill');
      if (recPill) {
        recPill.classList.remove('hidden');
        recPill.textContent = '🔴 در حال ضبط ۰۰:۰۰';
      }
      ac.recordTimer = setInterval(() => {
        ac.recordSeconds += 1;
        const t = formatRecTime(ac.recordSeconds);
        if (btn) btn.textContent = `⏹️ توقف ضبط (${t})`;
        const pill = $('ac-rec-pill');
        if (pill) {
          pill.classList.remove('hidden');
          pill.textContent = `🔴 در حال ضبط ${t}`;
        }
      }, 1000);
      if (ac.hooks?.notice) {
        ac.hooks.notice(hasVideo ? 'ضبط آنلاین کلاس (تخته/صفحه + صدا) شروع شد.' : 'ضبط صوتی کلاس شروع شد.');
      }
    } catch {
      ac.recording = false;
      ac.recorder = null;
      cleanupRecordingResources();
      if (ac.hooks?.notice) ac.hooks.notice('شروع ضبط کلاس با خطا مواجه شد.');
    }
  }

  function renderState(serverState) {
    if (!serverState || !ac.session) return;

    // 1. Handle Kicked or Class Ended for Students!
    if (!isTeacher()) {
      if (serverState.kicked) {
        if (ac.hooks?.forceLeave) ac.hooks.forceLeave('شما توسط معلم از کلاس خارج شدید.');
        return;
      }
      if (serverState.roomStatus === 'ended') {
        if (ac.hooks?.forceLeave) ac.hooks.forceLeave('کلاس توسط معلم پایان یافت. خسته نباشید!');
        return;
      }
    }

    ac.roomStatus = serverState.roomStatus || 'open';
    ac.chatLocked = Boolean(serverState.chatLocked);

    // Room status badge & Lock button
    const statusPill = $('ac-room-status-pill');
    if (statusPill) {
      if (ac.roomStatus === 'locked') {
        statusPill.textContent = '🔒 ورود قفل';
        statusPill.style.display = 'inline-flex';
      } else {
        statusPill.style.display = 'none';
      }
    }
    const lockBtn = $('lock-room-btn');
    if (lockBtn) {
      const locked = ac.roomStatus === 'locked';
      lockBtn.textContent = locked ? '🔒 ورود قفل است' : '🔓 ورود باز';
      lockBtn.classList.toggle('btn-danger-outline', locked);
      lockBtn.classList.toggle('btn-ghost', !locked);
    }

    // 2. Add Kick button to student rows in Attendees pod (Teacher only)
    if (isTeacher()) {
      const list = $('participants-list');
      if (list) {
        list.querySelectorAll('li').forEach((li) => {
          const id = li.dataset.identity;
          if (!id || id.startsWith('teacher-') || li.querySelector('.ac-kick-btn')) return;
          const actions = li.querySelector('.participant-actions') || li;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn btn-danger-outline btn-xs ac-kick-btn';
          btn.textContent = 'اخراج';
          btn.title = 'خارج کردن دانش‌آموز از کلاس';
          btn.addEventListener('click', async () => {
            btn.disabled = true;
            try {
              const res = await postApi('/api/room/kick', { identity: id });
              if (ac.hooks?.applyState && res.state) ac.hooks.applyState(res.state);
            } catch (err) {
              btn.disabled = false;
              if (ac.hooks?.notice) ac.hooks.notice(toPersianErr(err, 'اخراج دانش‌آموز انجام نشد.'));
            }
          });
          actions.appendChild(btn);
        });
      }
    }

    // 3. Render Chat Pod
    $('ac-chat-teacher-bar')?.classList.toggle('hidden', !isTeacher());
    const chatLockBtn = $('ac-chat-lock-btn');
    if (chatLockBtn) {
      chatLockBtn.textContent = ac.chatLocked ? '🔒 چت بسته است' : '🔓 چت باز است';
      chatLockBtn.classList.toggle('wb-btn-danger', ac.chatLocked);
    }
    const chatInput = $('ac-chat-input');
    const chatSend = $('ac-chat-send-btn');
    if (chatInput && chatSend) {
      const disabled = !isTeacher() && ac.chatLocked;
      chatInput.disabled = disabled;
      chatSend.disabled = disabled;
      chatInput.placeholder = disabled ? 'چت کلاس توسط معلم بسته شده است' : 'پیام خود را بنویسید...';
    }

    const msgs = Array.isArray(serverState.chatMessages) ? serverState.chatMessages : [];
    ac.currentChatCount = msgs.length;
    const chatKey = `${msgs.length}:${msgs[msgs.length - 1]?.id || ''}`;
    const chatBox = $('ac-chat-messages');
    if (chatBox && chatKey !== ac.lastChatKey) {
      ac.lastChatKey = chatKey;
      if (!msgs.length) {
        chatBox.innerHTML = '<div class="ac-empty-msg">هنوز پیامی در چت کلاس ارسال نشده است.</div>';
      } else {
        const atBottom = chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < 60;
        chatBox.innerHTML = msgs.map((m) => `
          <div class="ac-chat-msg ${m.role === 'teacher' ? 'is-teacher' : ''}">
            <div class="ac-chat-meta">
              <span>${esc(m.senderName)} ${m.role === 'teacher' ? '⭐ معلم' : ''}</span>
              <span>${esc(m.time || '')}</span>
            </div>
            <div>${esc(m.text)}</div>
          </div>
        `).join('');
        if (atBottom) chatBox.scrollTop = chatBox.scrollHeight;
      }
    }
    if (msgs.length < ac.lastChatCount) {
      ac.lastChatCount = msgs.length;
      $('ac-chat-badge')?.classList.add('hidden');
    } else if (msgs.length > ac.lastChatCount && ac.activePod !== 'chat') {
      const badge = $('ac-chat-badge');
      if (badge) {
        badge.textContent = fa(msgs.length - ac.lastChatCount);
        badge.classList.remove('hidden');
      }
    }
    if (ac.activePod === 'chat') ac.lastChatCount = msgs.length;

    // 4. Render Poll Pod
    $('ac-poll-creator')?.classList.toggle('hidden', !isTeacher());
    const poll = serverState.activePoll;
    $('ac-poll-dot')?.classList.toggle('hidden', !(poll && poll.isOpen));
    const pollBox = $('ac-poll-active-box');
    const pollKey = JSON.stringify({ poll, t: isTeacher() });
    if (pollBox && pollKey !== ac.lastPollKey) {
      ac.lastPollKey = pollKey;
      if (!poll) {
        pollBox.innerHTML = '<div class="ac-empty-msg">در حال حاضر نظرسنجی فعالی وجود ندارد.</div>';
      } else {
        pollBox.innerHTML = `
          <div class="ac-poll-card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <strong style="font-size:0.9rem;">${esc(poll.question)}</strong>
              <span class="count-pill">${fa(poll.totalVotes)} رأی</span>
            </div>
            ${poll.options.map((o, idx) => {
              const pct = poll.totalVotes ? Math.round((o.count / poll.totalVotes) * 100) : 0;
              return `
                <button type="button" class="ac-poll-opt ${poll.myVote === idx ? 'voted' : ''}" data-opt="${idx}" ${!poll.isOpen ? 'disabled' : ''}>
                  <span class="ac-poll-bar" style="width:${pct}%"></span>
                  <span style="position:relative;">${esc(o.text)}</span>
                  <span style="position:relative; font-size:0.76rem;">${fa(pct)}٪ (${fa(o.count)})</span>
                </button>
              `;
            }).join('')}
            ${isTeacher() ? `
              <div style="display:flex; gap:6px; margin-top:4px;">
                ${poll.isOpen ? '<button type="button" id="ac-poll-stop-btn" class="wb-btn">بستن رأی‌گیری</button>' : ''}
                <button type="button" id="ac-poll-clear-btn" class="wb-btn wb-btn-danger">حذف نظرسنجی</button>
              </div>
            ` : ''}
          </div>
        `;
        pollBox.querySelectorAll('.ac-poll-opt').forEach((b) => {
          b.addEventListener('click', async () => {
            try {
              const res = await postApi('/api/poll/vote', { optionIndex: Number(b.dataset.opt) });
              if (res.state) renderState(res.state);
            } catch (err) {
              if (ac.hooks?.notice) ac.hooks.notice(toPersianErr(err, 'ثبت رأی انجام نشد.'));
            }
          });
        });
        $('ac-poll-stop-btn')?.addEventListener('click', async () => {
          const res = await postApi('/api/poll/close', { clear: false }).catch(() => null);
          if (res?.state) renderState(res.state);
        });
        $('ac-poll-clear-btn')?.addEventListener('click', async () => {
          const res = await postApi('/api/poll/close', { clear: true }).catch(() => null);
          if (res?.state) renderState(res.state);
        });
      }
    }

    // 5. Render Shared Files, Recordings & Stage Document
    renderFilesAndStage(serverState);
  }

  function wire() {
    $('ac-pod-tabs')?.querySelectorAll('.ac-pod-tab').forEach((btn) => {
      btn.addEventListener('click', () => showPod(btn.dataset.pod));
    });

    $('ac-screen-btn')?.addEventListener('click', () => {
      if (ac.screenSharing) {
        toggleScreenShare('entire');
      } else {
        openShareModal();
      }
    });
    $('ac-share-modal-close')?.addEventListener('click', closeShareModal);
    $('ac-share-modal')?.addEventListener('click', (e) => {
      if (e.target === $('ac-share-modal')) closeShareModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('ac-share-modal')?.classList.contains('hidden')) {
        closeShareModal();
      }
    });
    $('ac-share-opt-entire')?.addEventListener('click', () => {
      closeShareModal();
      toggleScreenShare('entire');
    });
    $('ac-share-opt-tab')?.addEventListener('click', () => {
      closeShareModal();
      toggleScreenShare('tab');
    });
    $('ac-share-opt-file')?.addEventListener('click', () => {
      closeShareModal();
      ac.autoStageNextUpload = true;
      showPod('files');
      $('ac-file-input')?.click();
    });
    $('ac-record-btn')?.addEventListener('click', toggleRecording);
    $('ac-rec-ready-close')?.addEventListener('click', () => {
      $('ac-rec-ready-bar')?.classList.add('hidden');
    });
    $('ac-rec-share-btn')?.addEventListener('click', async () => {
      if (!ac.lastRecBlob || typeof navigator?.share !== 'function') return;
      try {
        const file = new File([ac.lastRecBlob], ac.lastRecName || 'class-recording.webm', {
          type: ac.lastRecMime || ac.lastRecBlob.type || 'video/webm',
        });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'ضبط کلاس زنده مدار ریاضی' });
        } else {
          await navigator.share({ title: 'ضبط کلاس زنده مدار ریاضی', text: ac.lastRecName });
        }
      } catch {
        // user cancelled share sheet
      }
    });

    $('ac-screen-fs-btn')?.addEventListener('click', () => {
      const el = $('ac-screen-stage');
      if (!el) return;
      const vid = $('ac-screen-video-wrap')?.querySelector('video');
      if (document.fullscreenElement === el) {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      } else if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {
          if (vid && typeof vid.webkitEnterFullscreen === 'function') {
            try { vid.webkitEnterFullscreen(); } catch {}
          }
        });
      } else if (el.webkitRequestFullscreen) {
        try { el.webkitRequestFullscreen(); } catch {}
      } else if (vid && typeof vid.webkitEnterFullscreen === 'function') {
        try { vid.webkitEnterFullscreen(); } catch {}
      } else if (ac.hooks?.notice) {
        ac.hooks.notice('تمام‌صفحه خودکار در این مرورگر پشتیبانی نمی‌شود.');
      }
    });
    document.addEventListener('fullscreenchange', () => {
      const fsBtn = $('ac-screen-fs-btn');
      const el = $('ac-screen-stage');
      if (fsBtn && el) {
        fsBtn.textContent = document.fullscreenElement === el ? '✕ خروج از تمام‌صفحه' : '⛶ تمام‌صفحه';
      }
    });
    $('ac-screen-hide-btn')?.addEventListener('click', () => {
      if (document.fullscreenElement === $('ac-screen-stage') && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      ac.screenStageHidden = true;
      syncScreenStageUi();
    });
    $('ac-screen-restore-btn')?.addEventListener('click', () => {
      ac.screenStageHidden = false;
      syncScreenStageUi();
    });
    $('ac-att-filter-btn')?.addEventListener('click', () => {
      attFilterMode = attFilterMode === 'all' ? 'absent' : 'all';
      const btn = $('ac-att-filter-btn');
      if (btn) btn.textContent = attFilterMode === 'absent' ? 'نمایش همه' : 'فقط غایبین';
      renderAttendancePod();
    });
    $('ac-att-refresh-btn')?.addEventListener('click', () => loadAttendancePod());

    $('ac-doc-stage-close')?.addEventListener('click', async () => {
      const res = await postApi('/api/files/stage', { id: null }).catch(() => null);
      if (res?.state) renderState(res.state);
    });

    $('ac-file-upload-btn')?.addEventListener('click', () => {
      $('ac-file-input')?.click();
    });
    $('ac-file-input')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) {
        ac.autoStageNextUpload = false;
        return;
      }
      if (file.size > 40 * 1024 * 1024) {
        ac.autoStageNextUpload = false;
        if (ac.hooks?.notice) ac.hooks.notice('حجم فایل انتخاب‌شده بیش از حد مجاز (۴۰ مگابایت) است.');
        return;
      }
      const shouldStage = ac.autoStageNextUpload;
      ac.autoStageNextUpload = false;
      const uploaded = await uploadBinaryFile(file, file.name, 'file');
      if (shouldStage && uploaded?.id) {
        const res = await postApi('/api/files/stage', { id: uploaded.id }).catch(() => null);
        if (res?.state) renderState(res.state);
      }
    });

    $('lock-room-btn')?.addEventListener('click', async () => {
      try {
        const res = await postApi('/api/room/lock', { locked: ac.roomStatus !== 'locked' });
        if (res.state) renderState(res.state);
        if (ac.hooks?.notice) ac.hooks.notice(res.state.roomStatus === 'locked' ? 'درِ کلاس قفل شد؛ دانش‌آموز جدید نمی‌تواند وارد شود.' : 'درِ کلاس باز شد.');
      } catch (err) {
        if (ac.hooks?.notice) ac.hooks.notice(toPersianErr(err, 'تغییر وضعیت قفل کلاس انجام نشد.'));
      }
    });

    $('end-class-btn')?.addEventListener('click', async () => {
      const btn = $('end-class-btn');
      if (!ac.endConfirmPending) {
        ac.endConfirmPending = true;
        btn.textContent = '⚠️ مطمئنید؟ دوباره بزنید';
        clearTimeout(ac.endConfirmTimer);
        ac.endConfirmTimer = setTimeout(() => {
          ac.endConfirmPending = false;
          if (btn) btn.textContent = '⛔ پایان کلاس';
        }, 4000);
        return;
      }
      clearTimeout(ac.endConfirmTimer);
      ac.endConfirmTimer = null;
      ac.endConfirmPending = false;
      btn.textContent = '⛔ پایان کلاس';
      try {
        await postApi('/api/room/end', {});
        if (ac.hooks?.forceLeave) ac.hooks.forceLeave('کلاس با موفقیت برای همه دانش‌آموزان بسته شد.');
      } catch (err) {
        if (ac.hooks?.notice) ac.hooks.notice(toPersianErr(err, 'بستن کلاس انجام نشد.'));
      }
    });

    $('ac-chat-lock-btn')?.addEventListener('click', async () => {
      const res = await postApi('/api/chat/lock', { locked: !ac.chatLocked }).catch(() => null);
      if (res?.state) renderState(res.state);
    });

    $('ac-chat-clear-btn')?.addEventListener('click', async () => {
      const res = await postApi('/api/chat/clear', {}).catch(() => null);
      if (res?.state) renderState(res.state);
    });

    $('ac-chat-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = $('ac-chat-input');
      const text = inp.value.trim();
      if (!text) return;
      inp.value = '';
      try {
        const res = await postApi('/api/chat/send', { text });
        if (res.state) renderState(res.state);
      } catch (err) {
        if (ac.hooks?.notice) ac.hooks.notice(toPersianErr(err, 'ارسال پیام انجام نشد.'));
      }
    });

    $('ac-poll-quick-btn')?.addEventListener('click', async () => {
      const res = await postApi('/api/poll/create', {
        question: 'آیا این مبحث را کامل متوجه شدید؟',
        options: ['بله، کاملاً متوجه شدم', 'کمی ابهام دارم', 'لطفاً دوباره توضیح دهید'],
      }).catch(() => null);
      if (res?.state) renderState(res.state);
    });

    $('ac-poll-add-opt-btn')?.addEventListener('click', () => {
      const list = $('ac-poll-opts-list');
      if (!list) return;
      const curCount = list.querySelectorAll('.ac-poll-opt-inp').length;
      if (curCount >= 6) {
        if (ac.hooks?.notice) ac.hooks.notice('حداکثر ۶ گزینه برای هر نظرسنجی قابل تعریف است.');
        return;
      }
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'ac-poll-opt-inp';
      inp.maxLength = 80;
      inp.placeholder = `گزینه ${fa(curCount + 1)} (اختیاری)`;
      list.appendChild(inp);
      inp.focus();
    });

    $('ac-poll-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = $('ac-poll-q').value.trim();
      const inputs = Array.from(document.querySelectorAll('#ac-poll-opts-list .ac-poll-opt-inp'));
      const opts = inputs.map((el) => el.value.trim()).filter(Boolean);
      if (!q || opts.length < 2) {
        if (ac.hooks?.notice) ac.hooks.notice('لطفاً متن سوال و حداقل ۲ گزینه در کادرهای زیر وارد کنید.');
        return;
      }
      try {
        const res = await postApi('/api/poll/create', { question: q, options: opts });
        $('ac-poll-q').value = '';
        inputs.forEach((el) => { el.value = ''; });
        if (res.state) renderState(res.state);
      } catch (err) {
        if (ac.hooks?.notice) ac.hooks.notice(toPersianErr(err, 'ایجاد نظرسنجی انجام نشد.'));
      }
    });
  }

  window.AdobePods = {
    onJoin(session, hooks) {
      ac.session = session;
      ac.hooks = hooks || null;
      ac.lastChatCount = 0;
      ac.currentChatCount = 0;
      ac.lastChatKey = '';
      ac.lastPollKey = '';
      ac.lastFilesKey = '';
      ac.lastStageFileId = null;
      $('ac-attendance-tab-btn')?.classList.toggle('hidden', !isTeacher());
      showPod('attendees');
    },
    onLeave() {
      clearTimeout(ac.endConfirmTimer);
      ac.endConfirmTimer = null;
      ac.endConfirmPending = false;
      if ($('end-class-btn')) $('end-class-btn').textContent = '⛔ پایان کلاس';
      if (ac.recording && ac.recorder) {
        try { ac.recorder.stop(); } catch {}
      }
      if (ac.lastRecUrl) {
        try { URL.revokeObjectURL(ac.lastRecUrl); } catch {}
        ac.lastRecUrl = null;
      }
      ac.lastRecBlob = null;
      ac.lastRecName = '';
      ac.lastRecMime = '';
      $('ac-rec-ready-bar')?.classList.add('hidden');
      const screenBtn = $('ac-screen-btn');
      if (screenBtn) {
        screenBtn.textContent = '🖥️ اشتراک‌گذاری';
        screenBtn.classList.remove('btn-gold');
        screenBtn.classList.add('btn-ghost');
      }
      const recBtn = $('ac-record-btn');
      if (recBtn) {
        recBtn.textContent = '🔴 ضبط کلاس';
        recBtn.classList.remove('btn-danger-outline');
        recBtn.classList.add('btn-ghost');
      }
      $('ac-rec-pill')?.classList.add('hidden');
      ac.screenSharing = false;
      ac.hasRemoteScreen = false;
      ac.screenStageHidden = false;
      ac.lastChatKey = '';
      ac.lastPollKey = '';
      ac.lastFilesKey = '';
      ac.lastStageFileId = null;
      resetDocSync();
      syncScreenStageUi();
      if ($('ac-screen-video-wrap')) $('ac-screen-video-wrap').innerHTML = '';
      $('ac-doc-stage')?.classList.add('hidden');
      if ($('ac-doc-stage-body')) $('ac-doc-stage-body').innerHTML = '';
      ac.session = null;
      ac.hooks = null;
    },
    onVideoTrack(track, added) {
      const wrap = $('ac-screen-video-wrap');
      if (!wrap) return;
      if (added) {
        ac.hasRemoteScreen = true;
        ac.screenStageHidden = false;
        wrap.innerHTML = '';
        const v = track.attach();
        v.autoplay = true;
        v.playsInline = true;
        wrap.appendChild(v);
        syncScreenStageUi();
        if (ac.hooks?.notice) ac.hooks.notice('استاد اشتراک‌گذاری صفحه نمایش را شروع کرد.');
      } else {
        ac.hasRemoteScreen = false;
        track.detach().forEach((el) => el.remove());
        syncScreenStageUi();
      }
    },
    onState(serverState) {
      renderState(serverState);
      if (ac.activePod === 'attendance' && isTeacher()) {
        loadAttendancePod();
      }
    },
    onDocView(msg) {
      applyRemoteDocView(msg, 'dc');
    },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
