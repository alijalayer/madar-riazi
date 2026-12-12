'use strict';

(() => {
  const LK = window.LivekitClient || {};
  const { Room, RoomEvent, Track, ConnectionState } = LK;

  const els = {
    roleView: document.getElementById('role-view'),
    roomView: document.getElementById('room-view'),
    headerRoomMeta: document.getElementById('header-room-meta'),
    roomTitlePill: document.getElementById('room-title-pill'),
    selfRolePill: document.getElementById('self-role-pill'),
    leaveBtn: document.getElementById('leave-btn'),

    joinError: document.getElementById('join-error'),
    teacherJoinForm: document.getElementById('teacher-join-form'),
    teacherNameInput: document.getElementById('teacher-name-input'),
    teacherCodeInput: document.getElementById('teacher-code-input'),
    teacherRoomField: document.getElementById('teacher-room-field'),
    teacherRoomSelect: document.getElementById('teacher-room-select'),
    teacherPasscodeInput: document.getElementById('teacher-passcode-input'),
    togglePasscodeBtn: document.getElementById('toggle-passcode-btn'),
    teacherJoinBtn: document.getElementById('teacher-join-btn'),

    studentJoinForm: document.getElementById('student-join-form'),
    studentNameInput: document.getElementById('student-name-input'),
    studentJoinBtn: document.getElementById('student-join-btn'),

    connectionDot: document.getElementById('connection-dot'),
    connectionBadge: document.getElementById('connection-badge'),
    speakerIndicator: document.getElementById('speaker-indicator'),
    speakerText: document.getElementById('speaker-text'),
    participantCount: document.getElementById('participant-count'),
    handCountPill: document.getElementById('hand-count-pill'),
    roomNotice: document.getElementById('room-notice'),

    audioPlaybackBar: document.getElementById('audio-playback-bar'),
    enableAudioBtn: document.getElementById('enable-audio-btn'),

    teacherControls: document.getElementById('teacher-controls'),
    teacherMicBtn: document.getElementById('teacher-mic-btn'),
    teacherMicLabel: document.getElementById('teacher-mic-label'),
    muteAllBtn: document.getElementById('mute-all-btn'),

    studentControls: document.getElementById('student-controls'),
    studentPermPill: document.getElementById('student-perm-pill'),
    studentPermBanner: document.getElementById('student-perm-banner'),
    raiseHandBtn: document.getElementById('raise-hand-btn'),
    studentMicBtn: document.getElementById('student-mic-btn'),
    studentMicLabel: document.getElementById('student-mic-label'),
    studentEnableAudioBtn: document.getElementById('student-enable-audio-btn'),

    handQueueCard: document.getElementById('hand-queue-card'),
    handQueueCount: document.getElementById('hand-queue-count'),
    handQueueList: document.getElementById('hand-queue-list'),
    participantsList: document.getElementById('participants-list'),
    multiMuteBar: document.getElementById('ac-multi-mute-bar'),
    multiMuteCount: document.getElementById('ac-multi-mute-count'),
    muteSelectedBtn: document.getElementById('ac-mute-selected-btn'),
    unmuteSelectedBtn: document.getElementById('ac-unmute-selected-btn'),
    clearSelectBtn: document.getElementById('ac-clear-select-btn'),
    rosterTotalBadge: document.getElementById('roster-total-badge'),
    remoteAudioContainer: document.getElementById('remote-audio-container'),
  };

  const state = {
    session: null,
    room: null,
    isJoining: false,
    pendingSsoToken: '',
    selectedStudentIds: new Set(),
    pendingStudentSso: '',
    micEnabled: false,
    micBusy: false,
    pollTimer: null,
    noticeTimer: null,
    activeSpeakerIdentities: new Set(),
    serverState: {
      participants: [],
      handQueue: [],
      counts: { total: 0, teachers: 0, students: 0, raisedHands: 0, speakingStudents: 0 },
    },
    attachedTracks: new Map(),
  };

  const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;

  function toFaDigits(value) {
    return String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  }

  function toPersianError(err, fallback = 'خطایی در ارتباط رخ داد. لطفاً دوباره تلاش کنید.') {
    const name = String(err?.name || '').toLowerCase();
    const raw = typeof err === 'string' ? err : String(err?.message || '');
    const lower = raw.toLowerCase();

    if (
      name === 'notallowederror' ||
      name === 'permissiondeniederror' ||
      lower.includes('notallowederror') ||
      lower.includes('permission denied') ||
      lower.includes('permission dismissed')
    ) {
      return 'اجازه دسترسی به میکروفون داده نشد. لطفاً دسترسی میکروفون را در مرورگر فعال کنید.';
    }
    if (
      name === 'notfounderror' ||
      name === 'devicesnotfounderror' ||
      lower.includes('notfounderror') ||
      lower.includes('requested device not found') ||
      lower.includes('no audio')
    ) {
      return 'میکروفونی روی دستگاه شما شناسایی نشد. لطفاً اتصال میکروفون را بررسی کنید.';
    }
    if (
      name === 'notreadableerror' ||
      name === 'trackstarterror' ||
      lower.includes('notreadableerror') ||
      lower.includes('could not start audio') ||
      lower.includes('device in use')
    ) {
      return 'میکروفون توسط برنامه دیگری در حال استفاده است یا در دسترس نیست.';
    }
    if (
      name === 'overconstrainederror' ||
      name === 'constraintnotsatisfiederror' ||
      lower.includes('overconstrained')
    ) {
      return 'تنظیمات صوتی میکروفون با این دستگاه سازگار نیست.';
    }
    if (
      name === 'notsupportederror' ||
      lower.includes('getusermedia') ||
      lower.includes('secure context') ||
      lower.includes('mediadevices')
    ) {
      return 'مرورگر شما در این نشانی از میکروفون پشتیبانی نمی‌کند (نیاز به اتصال امن HTTPS).';
    }
    if (name === 'aborterror' || lower.includes('aborted')) {
      return 'عملیات متوقف شد. لطفاً دوباره تلاش کنید.';
    }
    if (
      lower.includes('failed to fetch') ||
      lower.includes('networkerror') ||
      lower.includes('load failed') ||
      lower.includes('err_connection') ||
      lower.includes('err_internet') ||
      lower.includes('fetch')
    ) {
      return 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید و دوباره تلاش کنید.';
    }
    if (
      lower.includes('websocket') ||
      lower.includes('signal') ||
      lower.includes('webrtc') ||
      lower.includes('ice') ||
      lower.includes('peerconnection') ||
      lower.includes('pc connection') ||
      lower.includes('negotiation') ||
      lower.includes('could not establish') ||
      lower.includes('timed out') ||
      lower.includes('timeout') ||
      lower.includes('connect')
    ) {
      return 'اتصال به سرور صوتی برقرار نشد. لطفاً اتصال اینترنت را بررسی کرده و دوباره وارد شوید.';
    }
    if (
      lower.includes('unauthorized') ||
      lower.includes('invalid token') ||
      lower.includes('token') ||
      lower.includes('401') ||
      lower.includes('403')
    ) {
      return 'نشست شما معتبر نیست یا منقضی شده است. لطفاً دوباره وارد اتاق شوید.';
    }

    const hasPersian = /[\u0600-\u06FF]/.test(raw);
    const hasEnglishLeak = /\b(error|failed|exception|typeerror|syntaxerror|referenceerror|undefined|null|fetch|websocket)\b/i.test(raw);
    if (hasPersian && !hasEnglishLeak) {
      return raw;
    }
    return fallback;
  }

  function showJoinError(message) {
    if (!message) {
      els.joinError.textContent = '';
      els.joinError.classList.add('hidden');
      return;
    }
    els.joinError.textContent = message;
    els.joinError.classList.remove('hidden');
  }

  function showRoomNotice(message, durationMs = 5000) {
    if (state.noticeTimer) {
      clearTimeout(state.noticeTimer);
      state.noticeTimer = null;
    }
    if (!message) {
      els.roomNotice.textContent = '';
      els.roomNotice.classList.add('hidden');
      return;
    }
    els.roomNotice.textContent = message;
    els.roomNotice.classList.remove('hidden');
    if (durationMs > 0) {
      state.noticeTimer = setTimeout(() => {
        els.roomNotice.classList.add('hidden');
      }, durationMs);
    }
  }

  async function apiJson(url, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    if (state.session?.sessionToken) {
      headers.Authorization = `Bearer ${state.session.sessionToken}`;
    }
    let res;
    try {
      res = await fetch(url, {
        method: options.method || 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        cache: 'no-store',
      });
    } catch (err) {
      throw new Error(
        toPersianError(err, 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.')
      );
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      const err = new Error(
        toPersianError(data.error, `خطای ارتباط با سرور (کد ${toFaDigits(res.status)})`)
      );
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function setConnectionUi(connState) {
    els.connectionDot.classList.remove('dot-connecting', 'dot-connected', 'dot-disconnected');
    if (ConnectionState && connState === ConnectionState.Connected) {
      els.connectionDot.classList.add('dot-connected');
      els.connectionBadge.textContent = 'متصل به اتاق صوتی';
    } else if (ConnectionState && (connState === ConnectionState.Reconnecting || connState === ConnectionState.SignalReconnecting)) {
      els.connectionDot.classList.add('dot-connecting');
      els.connectionBadge.textContent = 'در حال اتصال مجدد...';
    } else if (ConnectionState && connState === ConnectionState.Disconnected) {
      els.connectionDot.classList.add('dot-disconnected');
      els.connectionBadge.textContent = 'اتصال قطع شد';
    } else {
      els.connectionDot.classList.add('dot-connecting');
      els.connectionBadge.textContent = 'در حال اتصال...';
    }
  }

  function updateAudioPlaybackBanner() {
    if (!state.room) {
      els.audioPlaybackBar.classList.add('hidden');
      return;
    }
    const blocked = state.room.canPlaybackAudio === false;
    els.audioPlaybackBar.classList.toggle('hidden', !blocked);
  }

  async function unlockAudioPlayback() {
    try {
      if (state.room && typeof state.room.startAudio === 'function') {
        await state.room.startAudio();
      }
      for (const mediaEl of state.attachedTracks.values()) {
        if (mediaEl && typeof mediaEl.play === 'function') {
          await mediaEl.play().catch(() => {});
        }
      }
      updateAudioPlaybackBanner();
      showRoomNotice('پخش صدا در مرورگر فعال شد.', 3000);
    } catch (err) {
      showRoomNotice(
        toPersianError(err, 'فعال‌سازی صدا انجام نشد. لطفاً دوباره روی دکمه پخش صدا بزنید.'),
        4500
      );
    }
  }

  const MIC_ON_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
  const MIC_OFF_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
  const MIC_LOCKED_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

  function updateMicButtons() {
    if (!state.session) return;

    if (state.session.role === 'teacher') {
      els.teacherMicBtn.disabled = state.micBusy;
      els.teacherMicBtn.classList.toggle('btn-mic-on', state.micEnabled);
      els.teacherMicBtn.classList.toggle('btn-mic-off', !state.micEnabled);
      els.teacherMicBtn.dataset.micState = state.micEnabled ? 'on' : 'off';
      els.teacherMicBtn.setAttribute('aria-pressed', state.micEnabled ? 'true' : 'false');
      els.teacherMicLabel.innerHTML = state.micEnabled
        ? `<span class="mic-live-dot" aria-hidden="true"></span>${MIC_ON_SVG}<span>میکروفون روشن (صدا وصل)</span>`
        : `${MIC_OFF_SVG}<span>میکروفون خاموش (صدا قطع)</span>`;
      els.teacherMicBtn.title = state.micEnabled
        ? 'صدا وصل است (برای قطع میکروفون کلیک کنید)'
        : 'صدا قطع است (برای وصل میکروفون کلیک کنید)';
      if (window.VoiceClassWB && typeof window.VoiceClassWB.syncMicState === 'function') {
        window.VoiceClassWB.syncMicState(state.micEnabled);
      }
      return;
    }

    const canPublish = Boolean(state.session.canPublish);
    const handRaised = Boolean(state.session.handRaised);

    els.raiseHandBtn.textContent = handRaised
      ? '✋ پایین آوردن دست و قطع صدا'
      : '✋ بلند کردن دست و صحبت';
    els.raiseHandBtn.title = handRaised
      ? 'پایین آوردن دست و قطع میکروفون'
      : 'بلند کردن دست و وصل همزمان میکروفون';
    els.raiseHandBtn.classList.toggle('btn-gold', !handRaised);
    els.raiseHandBtn.classList.toggle('btn-ghost', handRaised);

    els.studentPermPill.textContent = canPublish ? 'اجازه صحبت فعال' : 'شنونده';
    els.studentPermPill.classList.toggle('perm-granted', canPublish);
    els.studentPermPill.classList.toggle('perm-locked', !canPublish);

    els.studentPermBanner.textContent = canPublish
      ? 'اجازه صحبت فعال است — می‌توانید از دکمه میکروفون استفاده کنید.'
      : 'در حال حاضر در حالت سکوت هستید. با بلند کردن دست، میکروفون شما همزمان وصل می‌شود.';

    els.studentMicBtn.disabled = !canPublish || state.micBusy;
    els.studentMicBtn.classList.remove('btn-mic-on', 'btn-mic-off', 'btn-mic-locked');
    if (!canPublish) {
      els.studentMicBtn.classList.add('btn-mic-locked');
      els.studentMicBtn.dataset.micState = 'locked';
      els.studentMicBtn.setAttribute('aria-pressed', 'false');
      els.studentMicLabel.innerHTML = `${MIC_LOCKED_SVG}<span>میکروفون قفل (صدا قطع)</span>`;
      els.studentMicBtn.title = 'میکروفون قفل است (نیاز به اجازه معلم)';
    } else if (state.micEnabled) {
      els.studentMicBtn.classList.add('btn-mic-on');
      els.studentMicBtn.dataset.micState = 'on';
      els.studentMicBtn.setAttribute('aria-pressed', 'true');
      els.studentMicLabel.innerHTML = `<span class="mic-live-dot" aria-hidden="true"></span>${MIC_ON_SVG}<span>میکروفون روشن (صدا وصل)</span>`;
      els.studentMicBtn.title = 'صدا وصل است (برای قطع میکروفون کلیک کنید)';
    } else {
      els.studentMicBtn.classList.add('btn-mic-off');
      els.studentMicBtn.dataset.micState = 'off';
      els.studentMicBtn.setAttribute('aria-pressed', 'false');
      els.studentMicLabel.innerHTML = `${MIC_OFF_SVG}<span>میکروفون خاموش (صدا قطع)</span>`;
      els.studentMicBtn.title = 'صدا قطع است — برای شروع صحبت کلیک کنید';
    }
  }

  function updateSpeakerIndicator() {
    const list = state.serverState.participants || [];
    const byId = new Map(list.map((p) => [p.identity, p]));

    const activeNames = [];
    for (const id of state.activeSpeakerIdentities) {
      const found = byId.get(id);
      if (found) {
        activeNames.push(found.name);
      } else if (state.room) {
        if (state.room.localParticipant?.identity === id) {
          activeNames.push(state.session?.name || 'شما');
        } else {
          const remote = state.room.remoteParticipants?.get(id);
          if (remote) activeNames.push(remote.name || id);
        }
      }
    }

    if (activeNames.length > 0) {
      els.speakerIndicator.classList.add('speaking-active');
      els.speakerText.textContent = `در حال صحبت: ${activeNames.join('، ')}`;
      return;
    }

    if (state.session?.role === 'teacher' && state.micEnabled) {
      els.speakerIndicator.classList.add('speaking-active');
      els.speakerText.textContent = 'میکروفون معلم روشن است';
      return;
    }

    // Check if remote teacher has an unmuted audio track
    let remoteTeacherSpeakingReady = false;
    if (state.room?.remoteParticipants) {
      for (const rp of state.room.remoteParticipants.values()) {
        const isTeacher = rp.identity.startsWith('teacher-');
        if (!isTeacher) continue;
        for (const pub of rp.audioTrackPublications.values()) {
          if (!pub.isMuted) {
            remoteTeacherSpeakingReady = true;
            break;
          }
        }
      }
    }

    if (remoteTeacherSpeakingReady) {
      els.speakerIndicator.classList.add('speaking-active');
      els.speakerText.textContent = 'میکروفون معلم روشن است';
    } else {
      els.speakerIndicator.classList.remove('speaking-active');
      els.speakerText.textContent = 'اتاق آرام است (در انتظار صحبت)';
    }
  }

  function createParticipantRow(p, { showHandOnly = false } = {}) {
    const li = document.createElement('li');
    const isSelf = state.session && p.identity === state.session.identity;
    const isSpeaking = state.activeSpeakerIdentities.has(p.identity);
    const isSelectable = state.session?.role === 'teacher' && p.role !== 'teacher' && !showHandOnly;
    const isChecked = isSelectable && state.selectedStudentIds.has(p.identity);
    li.className = `participant-row${isSpeaking ? ' is-speaking' : ''}${isChecked ? ' is-selected' : ''}`;
    li.dataset.identity = p.identity;

    if (isSelectable) {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'ac-stu-check';
      cb.checked = isChecked;
      cb.title = `انتخاب ${p.name} برای میوت یا اجازه صحبت گروهی`;
      cb.setAttribute('aria-label', `انتخاب ${p.name}`);
      cb.addEventListener('change', () => {
        if (cb.checked) state.selectedStudentIds.add(p.identity);
        else state.selectedStudentIds.delete(p.identity);
        li.classList.toggle('is-selected', cb.checked);
        updateMultiMuteBar();
      });
      li.appendChild(cb);
    }

    const info = document.createElement('div');
    info.className = 'participant-info';

    const nameLine = document.createElement('div');
    nameLine.className = 'participant-name-line';
    nameLine.textContent = isSelf ? `${p.name} (شما)` : p.name;

    const tags = document.createElement('div');
    tags.className = 'participant-tags';

    const roleTag = document.createElement('span');
    roleTag.className = `tag ${p.role === 'teacher' ? 'tag-teacher' : 'tag-student'}`;
    roleTag.textContent = p.role === 'teacher' ? 'معلم' : 'دانش‌آموز';
    tags.appendChild(roleTag);

    if (p.role !== 'teacher') {
      if (p.canPublish) {
        const speakTag = document.createElement('span');
        speakTag.className = 'tag tag-can-speak';
        speakTag.textContent = 'اجازه صحبت دارد';
        tags.appendChild(speakTag);
      }
      if (p.handRaised) {
        const handTag = document.createElement('span');
        handTag.className = 'tag tag-hand';
        handTag.textContent = '✋ دست بالا';
        tags.appendChild(handTag);
      }
    }

    if (isSpeaking) {
      const liveTag = document.createElement('span');
      liveTag.className = 'tag tag-speaking';
      liveTag.textContent = 'در حال صحبت';
      tags.appendChild(liveTag);
    }

    li.dataset.identity = p.identity;
    info.appendChild(nameLine);
    info.appendChild(tags);
    li.appendChild(info);

    if (state.session?.role === 'teacher' && p.role !== 'teacher') {
      const actions = document.createElement('div');
      actions.className = 'participant-actions';

      const permBtn = document.createElement('button');
      permBtn.type = 'button';
      if (p.canPublish && !showHandOnly) {
        permBtn.className = 'btn btn-danger-outline btn-sm';
        permBtn.textContent = 'قطع میکروفون';
        permBtn.addEventListener('click', () => setStudentPermission(p.identity, false, p.name));
      } else if (!p.canPublish) {
        permBtn.className = 'btn btn-emerald btn-sm';
        permBtn.textContent = 'اجازه صحبت';
        permBtn.addEventListener('click', () => setStudentPermission(p.identity, true, p.name));
      } else {
        permBtn.className = 'btn btn-danger-outline btn-sm';
        permBtn.textContent = 'قطع میکروفون';
        permBtn.addEventListener('click', () => setStudentPermission(p.identity, false, p.name));
      }
      actions.appendChild(permBtn);
      li.appendChild(actions);
    }

    return li;
  }

  function renderRoster() {
    const participants = state.serverState.participants || [];
    const handQueue = state.serverState.handQueue || [];
    const counts = state.serverState.counts || { total: participants.length, raisedHands: handQueue.length };

    els.participantCount.textContent = `${toFaDigits(counts.total)} نفر در اتاق`;
    els.rosterTotalBadge.textContent = toFaDigits(counts.total);

    if (counts.raisedHands > 0) {
      els.handCountPill.textContent = `✋ ${toFaDigits(counts.raisedHands)} درخواست صحبت`;
      els.handCountPill.classList.remove('hidden');
      els.handQueueCard.classList.remove('hidden');
      els.handQueueCount.textContent = toFaDigits(counts.raisedHands);
      els.handQueueList.replaceChildren(
        ...handQueue.map((p) => createParticipantRow(p, { showHandOnly: true }))
      );
    } else {
      els.handCountPill.classList.add('hidden');
      els.handQueueCard.classList.add('hidden');
      els.handQueueList.replaceChildren();
    }

    if (participants.length === 0) {
      state.selectedStudentIds.clear();
      const empty = document.createElement('li');
      empty.className = 'empty-roster';
      empty.textContent = 'هنوز شرکت‌کننده‌ای در اتاق ثبت نشده است.';
      els.participantsList.replaceChildren(empty);
    } else {
      const activeIds = new Set(participants.filter((p) => p.role !== 'teacher').map((p) => p.identity));
      for (const sid of Array.from(state.selectedStudentIds)) {
        if (!activeIds.has(sid)) state.selectedStudentIds.delete(sid);
      }
      els.participantsList.replaceChildren(
        ...participants.map((p) => createParticipantRow(p))
      );
    }
    updateMultiMuteBar();
    if (window.AdobePods) window.AdobePods.onState(state.serverState);
    if (window.StageAnnotator) window.StageAnnotator.onState(state.serverState);

    updateSpeakerIndicator();
  }

  function broadcastStateSync() {
    try {
      if (!state.room || !encoder || state.room.state !== ConnectionState.Connected) return;
      const canData = state.room.localParticipant?.permissions?.canPublishData;
      if (!canData) return;
      const payload = encoder.encode(JSON.stringify({ type: 'state_sync' }));
      state.room.localParticipant.publishData(payload, { reliable: true }).catch(() => {});
    } catch {
      // fallback polling handles sync
    }
  }

  async function refreshServerState() {
    if (!state.session) return;
    try {
      const snapshot = await apiJson('/api/state');
      state.serverState = snapshot;

      const me = (snapshot.participants || []).find((p) => p.identity === state.session.identity);
      if (me && state.session.role === 'student') {
        state.session.handRaised = Boolean(me.handRaised);
        if (Boolean(me.canPublish) !== Boolean(state.session.canPublish)) {
          state.session.canPublish = Boolean(me.canPublish);
          if (state.session.canPublish && !state.micEnabled) {
            await setMicEnabled(true, { silent: true });
            showRoomNotice('معلم اجازه صحبت داد و میکروفون شما روشن شد!', 4500);
          } else if (!state.session.canPublish && state.micEnabled) {
            await setMicEnabled(false, { silent: true });
          }
        }
        updateMicButtons();
      }
      renderRoster();
    } catch (err) {
      if (err && (err.status === 401 || err.status === 403)) {
        await leaveRoom({ notifyServer: false });
        showJoinError(err.message || 'نشست شما در کلاس پایان یافته یا منقضی شده است.');
      }
    }
  }

  async function setMicEnabled(enable, { silent = false } = {}) {
    if (!state.room || !state.session) return;
    if (enable && state.session.role === 'student' && !state.session.canPublish) {
      showRoomNotice('ابتدا باید معلم به شما اجازه صحبت بدهد.', 4000);
      return;
    }

    state.micBusy = true;
    updateMicButtons();
    try {
      await state.room.localParticipant.setMicrophoneEnabled(Boolean(enable));
      state.micEnabled = Boolean(state.room.localParticipant.isMicrophoneEnabled);
      if (!silent) {
        showRoomNotice(
          state.micEnabled ? 'میکروفون روشن شد.' : 'میکروفون خاموش شد.',
          2500
        );
      }
    } catch (err) {
      state.micEnabled = Boolean(state.room.localParticipant?.isMicrophoneEnabled);
      if (!silent) {
        showRoomNotice(
          toPersianError(err, 'دسترسی به میکروفون برقرار نشد. لطفاً تنظیمات مرورگر را بررسی کنید.'),
          5000
        );
      }
    } finally {
      state.micBusy = false;
      updateMicButtons();
      updateSpeakerIndicator();
    }
  }

  async function setStudentPermission(targetIdentity, canPublish, studentName) {
    try {
      const result = await apiJson('/api/teacher/permission', {
        method: 'POST',
        body: { identity: targetIdentity, canPublish },
      });
      state.serverState = result.state;
      renderRoster();
      broadcastStateSync();
      showRoomNotice(
        canPublish
          ? `اجازه صحبت برای «${studentName}» فعال شد.`
          : `میکروفون «${studentName}» قطع شد.`,
        3500
      );
    } catch (err) {
      showRoomNotice(toPersianError(err, 'تغییر وضعیت میکروفون دانش‌آموز انجام نشد.'), 4500);
    }
  }

  function updateMultiMuteBar() {
    if (!els.multiMuteBar) return;
    const isTeacher = state.session?.role === 'teacher';
    const count = isTeacher ? state.selectedStudentIds.size : 0;
    els.multiMuteBar.classList.toggle('hidden', count === 0);
    if (els.multiMuteCount) {
      els.multiMuteCount.textContent = `${toFaDigits(count)} نفر انتخاب‌شده`;
    }
  }

  async function applySelectedStudentsPermission(canPublish) {
    const identities = Array.from(state.selectedStudentIds);
    if (!identities.length) return;
    if (els.muteSelectedBtn) els.muteSelectedBtn.disabled = true;
    if (els.unmuteSelectedBtn) els.unmuteSelectedBtn.disabled = true;
    try {
      const result = await apiJson('/api/teacher/mute-selected', {
        method: 'POST',
        body: { identities, canPublish },
      });
      state.selectedStudentIds.clear();
      state.serverState = result.state;
      renderRoster();
      broadcastStateSync();
      const n = toFaDigits(result.updatedCount || identities.length);
      showRoomNotice(
        canPublish
          ? `اجازه صحبت برای ${n} دانش‌آموز انتخاب‌شده فعال شد.`
          : `میکروفون ${n} دانش‌آموز انتخاب‌شده قطع شد.`,
        3500
      );
    } catch (err) {
      showRoomNotice(toPersianError(err, 'تغییر وضعیت میکروفون افراد انتخاب‌شده انجام نشد.'), 4500);
    } finally {
      if (els.muteSelectedBtn) els.muteSelectedBtn.disabled = false;
      if (els.unmuteSelectedBtn) els.unmuteSelectedBtn.disabled = false;
    }
  }

  async function muteAllStudents() {
    els.muteAllBtn.disabled = true;
    try {
      const result = await apiJson('/api/teacher/mute-all', { method: 'POST', body: {} });
      state.serverState = result.state;
      renderRoster();
      broadcastStateSync();
      showRoomNotice('میکروفون همه دانش‌آموزان بی‌صدا شد.', 3500);
    } catch (err) {
      showRoomNotice(toPersianError(err, 'بی‌صدا کردن دانش‌آموزان انجام نشد.'), 4500);
    } finally {
      els.muteAllBtn.disabled = false;
    }
  }

  async function toggleRaiseHand() {
    if (!state.session) return;
    els.raiseHandBtn.disabled = true;
    try {
      const nextRaised = !state.session.handRaised;
      const result = await apiJson('/api/hand', {
        method: 'POST',
        body: { identity: state.session.identity, raised: nextRaised },
      });
      state.session.handRaised = Boolean(result.handRaised);
      if (typeof result.canPublish === 'boolean') {
        state.session.canPublish = result.canPublish;
      }
      state.serverState = result.state;
      updateMicButtons();
      renderRoster();
      broadcastStateSync();
      showRoomNotice(
        state.session.handRaised
          ? 'دست شما بالا رفت؛ منتظر اجازه معلم بمانید.'
          : 'درخواست صحبت شما لغو شد.',
        3500
      );
    } catch (err) {
      showRoomNotice(toPersianError(err, 'ثبت درخواست صحبت انجام نشد. لطفاً دوباره تلاش کنید.'), 4500);
    } finally {
      els.raiseHandBtn.disabled = false;
    }
  }

  function cleanupRemoteAudio() {
    for (const el of state.attachedTracks.values()) {
      try {
        el.remove();
      } catch {
        // ignore
      }
    }
    state.attachedTracks.clear();
    els.remoteAudioContainer.replaceChildren();
  }

  async function leaveRoom({ notifyServer = true } = {}) {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }

    const prevSession = state.session;
    const prevRoom = state.room;
    state.session = null;
    state.room = null;
    if (window.VoiceClassWB) window.VoiceClassWB.onLeave();
    if (window.StageAnnotator) window.StageAnnotator.onLeave();
    if (window.AdobePods) window.AdobePods.onLeave();
    state.micEnabled = false;
    state.micBusy = false;
    state.activeSpeakerIdentities.clear();
    state.selectedStudentIds.clear();
    updateMultiMuteBar();

    if (prevRoom) {
      try {
        await prevRoom.disconnect(true);
      } catch {
        // ignore disconnect errors
      }
    }
    cleanupRemoteAudio();

    if (notifyServer && prevSession?.sessionToken) {
      fetch('/api/leave', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${prevSession.sessionToken}`,
        },
        body: JSON.stringify({ token: prevSession.sessionToken }),
        keepalive: true,
      }).catch(() => {});
    }

    els.roomView.classList.add('hidden');
    els.headerRoomMeta.classList.add('hidden');
    els.roomTitlePill?.classList.add('hidden');
    els.teacherControls.classList.add('hidden');
    els.studentControls.classList.add('hidden');
    els.roleView.classList.remove('hidden');
    showRoomNotice('');
  }

  async function connectRoom(joinData) {
    if (!Room || !RoomEvent) {
      throw new Error('کتابخانه محلی LiveKit بارگذاری نشده است.');
    }

    state.session = {
      role: joinData.role,
      identity: joinData.identity,
      name: joinData.name,
      roomId: joinData.roomId,
      roomTitle: joinData.roomTitle || joinData.roomName,
      wsUrl: joinData.wsUrl,
      token: joinData.token,
      sessionToken: joinData.sessionToken,
      canPublish: Boolean(joinData.canPublish),
      handRaised: false,
    };

    els.roleView.classList.add('hidden');
    els.roomView.classList.remove('hidden');
    els.headerRoomMeta.classList.remove('hidden');
    if (els.roomTitlePill) {
      els.roomTitlePill.textContent = state.session.roomTitle || '';
      els.roomTitlePill.classList.toggle('hidden', !state.session.roomTitle);
    }
    els.selfRolePill.textContent = joinData.role === 'teacher'
      ? `معلم: ${joinData.name}`
      : `دانش‌آموز: ${joinData.name}`;

    els.teacherControls.classList.toggle('hidden', joinData.role !== 'teacher');
    els.studentControls.classList.toggle('hidden', joinData.role !== 'student');

    setConnectionUi(ConnectionState.Connecting);
    updateMicButtons();
    await refreshServerState();

    const room = new Room({
      adaptiveStream: false,
      dynacast: false,
      audioCaptureDefaults: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    state.room = room;

    room.on(RoomEvent.ConnectionStateChanged, (connState) => {
      setConnectionUi(connState);
    });

    room.on(RoomEvent.TrackSubscribed, (track, publication) => {
      if (track.kind === Track.Kind.Video) {
        if (window.AdobePods && window.AdobePods.onVideoTrack) {
          window.AdobePods.onVideoTrack(track, true);
        }
        return;
      }
      if (track.kind !== Track.Kind.Audio) return;
      const key = publication?.trackSid || track.sid || `${Date.now()}-${Math.random()}`;
      const el = track.attach();
      el.autoplay = true;
      el.playsInline = true;
      els.remoteAudioContainer.appendChild(el);
      state.attachedTracks.set(key, el);

      el.play().catch(() => {
        els.audioPlaybackBar.classList.remove('hidden');
      });
      updateAudioPlaybackBanner();
      updateSpeakerIndicator();
    });

    room.on(RoomEvent.TrackUnsubscribed, (track, publication) => {
      if (track.kind === Track.Kind.Video) {
        if (window.AdobePods && window.AdobePods.onVideoTrack) {
          window.AdobePods.onVideoTrack(track, false);
        }
        return;
      }
      const key = publication?.trackSid || track.sid;
      if (key && state.attachedTracks.has(key)) {
        state.attachedTracks.delete(key);
      }
      track.detach().forEach((el) => el.remove());
      updateSpeakerIndicator();
    });

    room.on(RoomEvent.AudioPlaybackStatusChanged, () => {
      updateAudioPlaybackBanner();
    });

    room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      state.activeSpeakerIdentities = new Set((speakers || []).map((s) => s.identity));
      renderRoster();
    });

    const syncLocalMic = () => {
      state.micEnabled = Boolean(room.localParticipant?.isMicrophoneEnabled);
      updateMicButtons();
      updateSpeakerIndicator();
    };
    room.on(RoomEvent.LocalTrackPublished, syncLocalMic);
    room.on(RoomEvent.LocalTrackUnpublished, syncLocalMic);
    room.on(RoomEvent.TrackMuted, syncLocalMic);
    room.on(RoomEvent.TrackUnmuted, syncLocalMic);

    room.on(RoomEvent.ParticipantConnected, () => refreshServerState());
    room.on(RoomEvent.ParticipantDisconnected, () => refreshServerState());

    room.on(RoomEvent.ParticipantPermissionsChanged, async (prevPerms, participant) => {
      const isLocal = participant?.isLocal || participant?.identity === state.session?.identity;
      if (!isLocal || !state.session) return;

      const allowed = Boolean(participant?.permissions?.canPublish);
      const changed = allowed !== Boolean(state.session.canPublish);
      state.session.canPublish = allowed;

      if (allowed && state.session.role === 'student' && !state.micEnabled) {
        await setMicEnabled(true, { silent: true });
      } else if (!allowed && state.micEnabled) {
        await setMicEnabled(false, { silent: true });
      }
      updateMicButtons();

      if (changed && state.session.role === 'student') {
        showRoomNotice(
          allowed
            ? 'معلم اجازه صحبت داد و میکروفون شما روشن شد!'
            : 'دسترسی میکروفون شما توسط معلم بسته شد.',
          4500
        );
      }
      refreshServerState();
    });

    room.on(RoomEvent.DataReceived, (payload) => {
      if (!decoder) return;
      try {
        const msg = JSON.parse(decoder.decode(payload));
        if (msg && msg.type === 'state_sync') {
          refreshServerState();
        } else if (msg && msg.type === 'wb' && window.VoiceClassWB) {
          window.VoiceClassWB.onData(msg);
        } else if (msg && typeof msg.type === 'string' && msg.type.startsWith('stage_annot_') && window.StageAnnotator) {
          window.StageAnnotator.onData(msg);
        } else if (msg && msg.type === 'doc_view' && window.AdobePods?.onDocView) {
          window.AdobePods.onDocView(msg);
        }
      } catch {
        // ignore non-json packets
      }
    });

    room.on(RoomEvent.Disconnected, () => {
      setConnectionUi(ConnectionState.Disconnected);
    });

    try {
      await room.connect(joinData.wsUrl, joinData.token);
    } catch (err) {
      throw new Error(
        toPersianError(err, 'اتصال به سرور صوتی برقرار نشد. لطفاً اتصال اینترنت را بررسی کرده و دوباره تلاش کنید.')
      );
    }
    setConnectionUi(room.state);
    updateAudioPlaybackBanner();

    if (joinData.role === 'teacher') {
      state.micEnabled = false;
      updateMicButtons();
      showRoomNotice('اتصال به اتاق برقرار شد (ابتدای کلاس در حالت سکوت). برای صحبت دکمه میکروفون را بزنید.', 4500);
    }

    if (window.VoiceClassWB) {
      window.VoiceClassWB.onJoin(room, state.session, {
        toggleMic: () => setMicEnabled(!state.micEnabled),
        isMicOn: () => state.micEnabled,
      });
    }
    if (window.AdobePods) {
      window.AdobePods.onJoin(state.session, {
        room: state.room,
        notifySync: () => broadcastStateSync(),
        notice: (msg) => showRoomNotice(msg, 4500),
        formatError: (err, fallback) => toPersianError(err, fallback),
        applyState: (st) => { state.serverState = st; renderRoster(); },
        forceLeave: async (reason) => {
          await leaveRoom();
          if (reason) showJoinError(reason);
        },
      });
    }
    if (window.StageAnnotator) {
      window.StageAnnotator.onJoin(state.session, {
        room: state.room,
        notifySync: () => broadcastStateSync(),
        refreshState: () => refreshServerState(),
        applyState: (st) => {
          state.serverState = st;
          renderRoster();
        },
      });
    }
    state.pollTimer = setInterval(refreshServerState, 2000);
    await refreshServerState();
    if (window.AdobePods && state.serverState) {
      window.AdobePods.onState(state.serverState);
    }
    if (window.StageAnnotator && state.serverState) {
      window.StageAnnotator.onState(state.serverState);
    }
  }

  async function handleJoinSubmit(role) {
    if (state.isJoining) return;
    state.isJoining = true;
    showJoinError('');
    const isTeacher = role === 'teacher';
    const btn = isTeacher ? els.teacherJoinBtn : els.studentJoinBtn;
    const origText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'در حال ورود...';
    }

    try {
      const payload = isTeacher
        ? {
            role: 'teacher',
            name: state.pendingSsoToken ? '' : (els.teacherNameInput.value.trim() || ''),
            ssoToken: state.pendingSsoToken || '',
            code: els.teacherCodeInput ? els.teacherCodeInput.value.trim() : '',
            passcode: els.teacherPasscodeInput.value,
            roomId: els.teacherRoomSelect && !els.teacherRoomField?.classList.contains('hidden')
              ? els.teacherRoomSelect.value
              : '',
          }
        : {
            role: 'student',
            studentSso: state.pendingStudentSso || '',
          };

      if (!isTeacher && !payload.studentSso) {
        throw new Error('ورود دانش‌آموزان فقط از طریق پروفایل رسمی در سامانه مدار ریاضی امکان‌پذیر است.');
      }
      if (isTeacher && !payload.ssoToken && (!payload.code || !payload.passcode)) {
        if (!payload.code && els.teacherCodeInput) els.teacherCodeInput.focus();
        else if (els.teacherPasscodeInput) els.teacherPasscodeInput.focus();
        throw new Error('لطفاً کد ملی ۱۰ رقمی و رمز عبور معلم را وارد کنید.');
      }

      const joinData = await apiJson('/api/join', { method: 'POST', body: payload });
      if (els.teacherRoomField) els.teacherRoomField.classList.add('hidden');
      await connectRoom(joinData);
    } catch (err) {
      if (err && err.data && err.data.needRoomSelection && Array.isArray(err.data.rooms) && els.teacherRoomSelect && els.teacherRoomField) {
        els.teacherRoomSelect.replaceChildren(
          ...err.data.rooms.map((rm) => {
            const opt = document.createElement('option');
            opt.value = rm.roomId;
            opt.textContent = rm.roomTitle;
            return opt;
          })
        );
        els.teacherRoomField.classList.remove('hidden');
      }
      await leaveRoom({ notifyServer: false });
      showJoinError(toPersianError(err, 'ورود به اتاق انجام نشد. لطفاً دوباره تلاش کنید.'));
    } finally {
      state.isJoining = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }
  }

  // Event bindings
  els.togglePasscodeBtn.addEventListener('click', () => {
    const isPwd = els.teacherPasscodeInput.type === 'password';
    els.teacherPasscodeInput.type = isPwd ? 'text' : 'password';
    els.togglePasscodeBtn.textContent = isPwd ? 'مخفی' : 'نمایش';
  });

  els.teacherJoinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleJoinSubmit('teacher');
  });

  els.leaveBtn.addEventListener('click', () => {
    leaveRoom({ notifyServer: true });
  });

  els.enableAudioBtn.addEventListener('click', unlockAudioPlayback);
  els.studentEnableAudioBtn.addEventListener('click', unlockAudioPlayback);

  els.teacherMicBtn.addEventListener('click', () => {
    setMicEnabled(!state.micEnabled);
  });

  els.muteAllBtn.addEventListener('click', muteAllStudents);
  els.muteSelectedBtn?.addEventListener('click', () => applySelectedStudentsPermission(false));
  els.unmuteSelectedBtn?.addEventListener('click', () => applySelectedStudentsPermission(true));
  els.clearSelectBtn?.addEventListener('click', () => {
    state.selectedStudentIds.clear();
    renderRoster();
  });

  els.raiseHandBtn.addEventListener('click', toggleRaiseHand);

  els.studentMicBtn.addEventListener('click', () => {
    setMicEnabled(!state.micEnabled);
  });

  async function resumeRoomSession() {
    if (state.session || state.isJoining) return;
    state.isJoining = true;
    try {
      const res = await fetch('/api/resume', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.ok && data.token) {
        await connectRoom(data);
      } else if (data && data.ended) {
        showRoomNotice('جلسه کلاس قبلی به پایان رسیده است.', 4500);
      }
    } catch {
      await leaveRoom({ notifyServer: false }).catch(() => {});
    } finally {
      state.isJoining = false;
    }
  }

  // Auto-join via single-use SSO token from hash fragment (preferred) or query string, or resume active session on refresh
  try {
    const hashRaw = window.location.hash ? window.location.hash.replace(/^#/, '') : '';
    const hp = new URLSearchParams(hashRaw);
    const qp = new URLSearchParams(window.location.search);
    const ssoToken = (hp.get('sso') || qp.get('sso') || '').trim();
    const studentSso = (hp.get('studentSso') || qp.get('studentSso') || '').trim();
    if (ssoToken) {
      state.pendingSsoToken = ssoToken;
      try { window.history.replaceState({}, '', window.location.pathname); } catch {}
      setTimeout(() => {
        if (!state.session && !state.isJoining) {
          handleJoinSubmit('teacher').finally(() => { state.pendingSsoToken = ''; });
        }
      }, 100);
    } else if (studentSso) {
      state.pendingStudentSso = studentSso;
      try { window.history.replaceState({}, '', window.location.pathname); } catch {}
      setTimeout(() => {
        if (!state.session && !state.isJoining) {
          handleJoinSubmit('student').finally(() => { state.pendingStudentSso = ''; });
        }
      }, 100);
    } else {
      resumeRoomSession();
    }
  } catch {}
})();
