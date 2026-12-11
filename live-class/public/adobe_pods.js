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
  };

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
    ['attendees', 'chat', 'poll', 'files'].forEach((p) => {
      const el = $(`pod-${p}`);
      if (el) el.classList.toggle('hidden', p !== podName);
    });
    $('ac-pod-tabs')?.querySelectorAll('.ac-pod-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.pod === podName);
    });
    if (podName === 'chat') {
      ac.lastChatCount = ac.currentChatCount;
      $('ac-chat-badge')?.classList.add('hidden');
      const chatBox = $('ac-chat-messages');
      if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
    }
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
          const renderPdfStage = (pdfSrc, extraDlHtml = '') => `
            <div style="display:flex; flex-direction:column; gap:8px;">
              <iframe src="${esc(pdfSrc)}" style="width:100%; height:62vh; border:0; border-radius:10px; background:#fff;"></iframe>
              <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap;">
                <a href="${esc(pdfSrc)}" target="_blank" rel="noopener" class="wb-btn wb-btn-primary" style="text-decoration:none;">↗️ باز کردن کامل (مناسب آیفون و موبایل)</a>
                ${extraDlHtml}
              </div>
            </div>
          `;
          if (meta.type === 'img') {
            docBody.innerHTML = `<img src="${esc(viewUrl)}" alt="${esc(activeFile.name)}" style="max-width:100%; max-height:65vh; border-radius:10px; display:block; margin:0 auto;" />`;
          } else if (meta.type === 'pdf' || meta.type === 'txt') {
            docBody.innerHTML = renderPdfStage(viewUrl);
          } else if (previewUrl) {
            docBody.innerHTML = renderPdfStage(
              previewUrl,
              `<a href="${esc(dlUrl)}" download="${esc(activeFile.name)}" class="wb-btn" style="text-decoration:none;">⬇️ دریافت فایل اصلی ${esc(meta.badge)}</a>`
            );
          } else if (meta.type === 'vid') {
            docBody.innerHTML = `<video src="${esc(viewUrl)}" controls playsinline style="width:100%; max-height:65vh; border-radius:10px; background:#000;"></video>`;
          } else if (meta.type === 'aud') {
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
            docBody.innerHTML = `
              <div class="ac-doc-card">
                <div class="ac-doc-card-ico">${meta.ico}</div>
                <span class="ac-doc-card-badge">${meta.badge}</span>
                <div class="ac-doc-card-name">${esc(activeFile.name)}</div>
                <div class="ac-doc-card-meta">${meta.label} • ${formatBytes(activeFile.size)}</div>
                <a href="${esc(dlUrl)}" download="${esc(activeFile.name)}" class="btn btn-gold btn-sm" style="text-decoration:none;">⬇️ دریافت و باز کردن فایل در دستگاه</a>
                <div class="ac-doc-card-tip">این فایل برای همه دانش‌آموزان کلاس ارسال و روی صحنه قرار گرفت. برای نمایش زنده ورق‌زدن اسلایدهای پاورپوینت یا اسکرول متن، می‌توانید از گزینه «اشتراک کل صفحه نمایش» نیز استفاده کنید.</div>
              </div>
            `;
          }
          if (window.StageAnnotator) window.StageAnnotator.refreshLayout('doc');
        }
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

    $('ac-poll-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = $('ac-poll-q').value.trim();
      const opts = $('ac-poll-opts').value.split(/[-،,]/).map((s) => s.trim()).filter(Boolean);
      if (!q || opts.length < 2) {
        if (ac.hooks?.notice) ac.hooks.notice('لطفاً متن سوال و حداقل ۲ گزینه (جداشده با خط تیره -) وارد کنید.');
        return;
      }
      try {
        const res = await postApi('/api/poll/create', { question: q, options: opts });
        $('ac-poll-q').value = '';
        $('ac-poll-opts').value = '';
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
    },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
