'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 3567);
const ROOM_NAME = process.env.ROOM_NAME || 'bahonar-voice-test';
const TEACHER_PASSCODE = process.env.TEACHER_PASSCODE || 'demo-teacher-passcode';

function toAsciiDigits(str) {
  return String(str ?? '')
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

function getPersianHttpError(status) {
  switch (status) {
    case 400:
      return 'درخواست ارسالی نامعتبر است؛ لطفاً اطلاعات را بررسی کنید.';
    case 401:
      return 'نشست شما منقضی شده است؛ لطفاً دوباره وارد شوید.';
    case 403:
      return 'دسترسی مجاز نیست.';
    case 404:
      return 'صفحه یا مسیر درخواستی یافت نشد.';
    case 405:
      return 'روش ارسال درخواست مجاز نیست.';
    case 413:
      return 'حجم فایل یا داده ارسالی بیش از حد مجاز است.';
    default:
      return 'خطای داخلی سرور رخ داد؛ لطفاً دوباره تلاش کنید.';
  }
}

function isValidTeacherCredential(raw) {
  const s = String(raw || '').trim();
  return s.length > 0 && safeEqualText(s, TEACHER_PASSCODE);
}
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY || 'devkey';
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET || 'secret';

function normalizeWsUrl(rawUrl) {
  const cleaned = String(rawUrl || '').trim();
  if (!cleaned) return 'ws://127.0.0.1:7880';
  // livekit-client v2 automatically appends /rtc (and /rtc/v1 or /rtc/validate).
  return cleaned.replace(/\/rtc\/?$/i, '').replace(/\/+$/, '');
}

function deriveHttpUrl(rawUrl) {
  if (process.env.LIVEKIT_HTTP_URL) {
    return String(process.env.LIVEKIT_HTTP_URL).trim().replace(/\/rtc\/?$/i, '').replace(/\/+$/, '');
  }
  const base = normalizeWsUrl(rawUrl);
  if (base.startsWith('wss://')) return 'https://' + base.slice(6);
  if (base.startsWith('ws://')) return 'http://' + base.slice(5);
  if (base.startsWith('http://') || base.startsWith('https://')) return base;
  return 'http://127.0.0.1:7880';
}

const RAW_LIVEKIT_URL = process.env.LIVEKIT_WS_URL || process.env.LIVEKIT_URL || 'ws://127.0.0.1:7880';
const LIVEKIT_WS_URL = normalizeWsUrl(RAW_LIVEKIT_URL);
const LIVEKIT_HTTP_URL = deriveHttpUrl(RAW_LIVEKIT_URL);

const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_BODY_BYTES = 512 * 1024;
const STALE_PARTICIPANT_MS = 90 * 1000;

// In-memory live whiteboard state (multi-page, synced for late joiners + real-time via LiveKit DataChannel)
const whiteboardState = {
  pages: [{ id: 1, bg: 'grid', strokes: [] }],
  currentPage: 0,
  allowStudentDraw: false,
  version: 1,
};

// Adobe Connect-style live classroom control state
const UPLOADS_DIR = path.join(__dirname, 'uploads');
try { fs.mkdirSync(UPLOADS_DIR, { recursive: true }); } catch {}
const MAX_UPLOAD_BYTES = 40 * 1024 * 1024; // 40MB for class recordings & slides

const roomControl = {
  status: 'open', // 'open' | 'locked' | 'ended'
  chatLocked: false,
  chatMessages: [],
  activePoll: null,
  kickedIdentities: new Set(),
  isRecording: false,
  sharedFiles: [],
  stageFileId: null,
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.pdf': 'application/pdf',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.zip': 'application/zip',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

// In-memory room state (isolated prototype)
const participants = new Map();

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function signHs256Jwt(payload, secret) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const sig = crypto.createHmac('sha256', secret).update(signingInput).digest();
  return `${signingInput}.${base64UrlEncode(sig)}`;
}

function verifyHs256Jwt(token, secret) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [encodedHeader, encodedPayload, encodedSig] = parts;
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const expectedSig = base64UrlEncode(crypto.createHmac('sha256', secret).update(signingInput).digest());
  const a = Buffer.from(encodedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payloadJson = Buffer.from(encodedPayload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const payload = JSON.parse(payloadJson);
    if (typeof payload.exp === 'number' && Math.floor(Date.now() / 1000) > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function createLiveKitToken({
  identity,
  name,
  metadata = '',
  canPublish = false,
  canSubscribe = true,
  canPublishData = true,
  roomAdmin = false,
  ttlSeconds = 6 * 3600,
}) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: LIVEKIT_API_KEY,
    sub: identity,
    name: name || identity,
    nbf: now - 10,
    exp: now + ttlSeconds,
    jti: `${identity}-${crypto.randomBytes(4).toString('hex')}`,
    video: {
      roomJoin: true,
      room: ROOM_NAME,
      canPublish: Boolean(canPublish),
      canSubscribe: Boolean(canSubscribe),
      canPublishData: Boolean(canPublishData),
      roomAdmin: Boolean(roomAdmin),
    },
  };
  if (metadata) {
    payload.metadata = metadata;
  }
  return signHs256Jwt(payload, LIVEKIT_API_SECRET);
}

function createServiceAdminToken() {
  const now = Math.floor(Date.now() / 1000);
  return signHs256Jwt(
    {
      iss: LIVEKIT_API_KEY,
      sub: 'voice-class-server',
      nbf: now - 10,
      exp: now + 120,
      video: {
        roomAdmin: true,
        room: ROOM_NAME,
      },
    },
    LIVEKIT_API_SECRET
  );
}

async function callLiveKitTwirp(method, body) {
  const url = `${LIVEKIT_HTTP_URL}/twirp/livekit.RoomService/${method}`;
  const token = createServiceAdminToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body || {}),
    signal: AbortSignal.timeout(4000),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    const err = new Error(json?.msg || json?.message || `LiveKit Twirp ${method} HTTP ${res.status}`);
    err.status = res.status;
    err.code = json?.code;
    err.details = json;
    throw err;
  }
  return json;
}

function safeEqualText(a, b) {
  const ha = crypto.createHash('sha256').update(String(a || '')).digest();
  const hb = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function makeParticipantIdentity(role, displayName) {
  const prefix = role === 'teacher' ? 'teacher' : 'student';
  const asciiSlug = String(displayName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 14);
  const rand = crypto.randomBytes(4).toString('hex');
  return asciiSlug ? `${prefix}-${asciiSlug}-${rand}` : `${prefix}-${rand}`;
}

function pruneStaleParticipants() {
  const cutoff = Date.now() - STALE_PARTICIPANT_MS;
  for (const [identity, p] of participants.entries()) {
    if (p.lastSeenAt < cutoff) {
      participants.delete(identity);
    }
  }
}

function getRoomStateSnapshot(forIdentity = '') {
  pruneStaleParticipants();
  const list = Array.from(participants.values())
    .map((p) => ({
      identity: p.identity,
      name: p.name,
      role: p.role,
      canPublish: p.canPublish,
      handRaised: p.handRaised,
      handRaisedAt: p.handRaisedAt,
      joinedAt: p.joinedAt,
    }))
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'teacher' ? -1 : 1;
      if (a.handRaised !== b.handRaised) return a.handRaised ? -1 : 1;
      return a.joinedAt - b.joinedAt;
    });

  const handQueue = list
    .filter((p) => p.role !== 'teacher' && p.handRaised)
    .sort((a, b) => (a.handRaisedAt || 0) - (b.handRaisedAt || 0));

  const teachers = list.filter((p) => p.role === 'teacher').length;
  const students = list.length - teachers;
  const speakingStudents = list.filter((p) => p.role !== 'teacher' && p.canPublish).length;

  let pollSnapshot = null;
  if (roomControl.activePoll) {
    const p = roomControl.activePoll;
    let totalVotes = 0;
    let myVote = -1;
    const opts = p.options.map((o, idx) => {
      totalVotes += o.voters.length;
      if (forIdentity && o.voters.includes(forIdentity)) myVote = idx;
      return { text: o.text, count: o.voters.length };
    });
    pollSnapshot = {
      id: p.id,
      question: p.question,
      isOpen: p.isOpen,
      totalVotes,
      myVote,
      options: opts,
    };
  }

  return {
    ok: true,
    roomName: ROOM_NAME,
    roomStatus: roomControl.status,
    chatLocked: roomControl.chatLocked,
    chatMessages: roomControl.chatMessages.slice(-60),
    activePoll: pollSnapshot,
    isRecording: Boolean(roomControl.isRecording),
    sharedFiles: roomControl.sharedFiles.slice(-50),
    stageFileId: roomControl.stageFileId,
    kicked: Boolean(forIdentity && roomControl.kickedIdentities.has(forIdentity)),
    participants: list,
    handQueue,
    teacherPresent: teachers > 0,
    counts: {
      total: list.length,
      teachers,
      students,
      raisedHands: handQueue.length,
      speakingStudents,
    },
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Access-Control-Allow-Origin': '*',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        const err = new Error('حجم فایل یا داده ارسالی بیش از حد مجاز است.');
        err.statusCode = 413;
        err.publicError = true;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          const err = new Error('قالب اطلاعات ارسالی نامعتبر است.');
          err.statusCode = 400;
          err.publicError = true;
          reject(err);
          return;
        }
        resolve(parsed);
      } catch {
        const err = new Error('قالب اطلاعات ارسالی نامعتبر است؛ لطفاً دوباره تلاش کنید.');
        err.statusCode = 400;
        err.publicError = true;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function isTeacherAuthorized(req, body) {
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifyHs256Jwt(token, LIVEKIT_API_SECRET);
    if (verified && verified.role === 'teacher') {
      return true;
    }
  }
  const headerPasscode = req.headers['x-teacher-passcode'];
  const bodyPasscode = body && (body.passcode || body.national_id);
  const candidate = typeof headerPasscode === 'string' && headerPasscode.trim() ? headerPasscode : bodyPasscode;
  if (typeof candidate === 'string' && candidate.trim().length > 0 && isValidTeacherCredential(candidate)) {
    return true;
  }
  return false;
}

function isTeacherLiveKitParticipant(p) {
  if (!p) return false;
  if (String(p.identity || '').startsWith('teacher-')) return true;
  if (p.metadata) {
    try {
      const meta = JSON.parse(p.metadata);
      if (meta && meta.role === 'teacher') return true;
    } catch {
      // ignore invalid metadata
    }
  }
  const local = participants.get(p.identity);
  return Boolean(local && local.role === 'teacher');
}

async function syncParticipantPermissionWithLiveKit(targetIdentity, canPublish) {
  try {
    await callLiveKitTwirp('UpdateParticipant', {
      room: ROOM_NAME,
      identity: targetIdentity,
      permission: {
        canSubscribe: true,
        canPublish: Boolean(canPublish),
        canPublishData: true,
      },
    });

    if (!canPublish) {
      const listed = await callLiveKitTwirp('ListParticipants', { room: ROOM_NAME });
      const target = (listed.participants || []).find((p) => p.identity === targetIdentity);
      if (target && Array.isArray(target.tracks)) {
        for (const tr of target.tracks) {
          const isAudio = tr.type === 'AUDIO' || tr.type === 0;
          if (isAudio && tr.sid && !tr.muted) {
            await callLiveKitTwirp('MutePublishedTrack', {
              room: ROOM_NAME,
              identity: targetIdentity,
              trackSid: tr.sid,
              muted: true,
            });
          }
        }
      }
    }
    return { synced: true, warning: null };
  } catch (err) {
    console.error('LiveKit sync permission error:', err);
    return {
      synced: false,
      warning: 'همگام‌سازی دسترسی با سرور صوتی انجام نشد؛ لطفاً دوباره تلاش کنید.',
    };
  }
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      roomName: ROOM_NAME,
      wsUrl: LIVEKIT_WS_URL,
      uptimeSec: Math.floor(process.uptime()),
    });
  }

  if (req.method === 'GET' && pathname === '/api/state') {
    const identity = String(urlObj.searchParams.get('identity') || '').trim();
    if (identity && participants.has(identity)) {
      participants.get(identity).lastSeenAt = Date.now();
    }
    return sendJson(res, 200, getRoomStateSnapshot(identity));
  }

  if (req.method === 'POST' && pathname === '/api/join') {
    const body = await readJsonBody(req);
    const role = body.role === 'teacher' ? 'teacher' : body.role === 'student' ? 'student' : null;
    if (!role) {
      return sendJson(res, 400, { ok: false, error: 'نقش کاربری معتبر نیست.' });
    }

    const rawName = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 48);
    if (role === 'teacher') {
      const passcode = String(body.passcode || '');
      if (!isValidTeacherCredential(passcode)) {
        return sendJson(res, 403, { ok: false, error: 'رمز ورود معلم نادرست است.' });
      }
      // Teacher joining automatically reopens an ended class
      if (roomControl.status === 'ended') {
        roomControl.status = 'open';
        roomControl.kickedIdentities.clear();
      }
    } else {
      if (!rawName) {
        return sendJson(res, 400, { ok: false, error: 'لطفاً نام و نام خانوادگی خود را وارد کنید.' });
      }
      if (roomControl.status === 'ended') {
        return sendJson(res, 403, { ok: false, error: 'کلاس در حال حاضر بسته است. لطفاً منتظر باز شدن کلاس توسط معلم بمانید.' });
      }
      if (roomControl.status === 'locked') {
        return sendJson(res, 403, { ok: false, error: 'ورود به کلاس توسط معلم قفل شده است.' });
      }
    }

    const displayName = rawName || 'معلم کلاس';
    const identity = makeParticipantIdentity(role, displayName);
    const canPublish = role === 'teacher';

    participants.set(identity, {
      identity,
      name: displayName,
      role,
      canPublish,
      handRaised: false,
      handRaisedAt: null,
      joinedAt: Date.now(),
      lastSeenAt: Date.now(),
    });

    const token = createLiveKitToken({
      identity,
      name: displayName,
      metadata: JSON.stringify({ role, name: displayName }),
      canPublish,
      canSubscribe: true,
      canPublishData: true,
      roomAdmin: role === 'teacher',
    });

    const response = {
      ok: true,
      token,
      wsUrl: LIVEKIT_WS_URL,
      roomName: ROOM_NAME,
      role,
      identity,
      name: displayName,
      canPublish,
    };

    if (role === 'teacher') {
      response.teacherToken = signHs256Jwt(
        {
          role: 'teacher',
          identity,
          exp: Math.floor(Date.now() / 1000) + 12 * 3600,
        },
        LIVEKIT_API_SECRET
      );
    }

    return sendJson(res, 200, response);
  }

  if (req.method === 'POST' && pathname === '/api/hand') {
    const body = await readJsonBody(req);
    const identity = String(body.identity || '').trim();
    if (!identity || !participants.has(identity)) {
      return sendJson(res, 404, { ok: false, error: 'شرکت‌کننده در اتاق یافت نشد.' });
    }
    const p = participants.get(identity);
    p.lastSeenAt = Date.now();
    const raised = typeof body.raised === 'boolean' ? body.raised : !p.handRaised;
    p.handRaised = raised;
    p.handRaisedAt = raised ? Date.now() : null;
    return sendJson(res, 200, {
      ok: true,
      identity,
      handRaised: p.handRaised,
      state: getRoomStateSnapshot(),
    });
  }

  if (req.method === 'POST' && pathname === '/api/leave') {
    const body = await readJsonBody(req);
    const identity = String(body.identity || '').trim();
    if (identity) {
      participants.delete(identity);
    }
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/teacher/permission') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) {
      return sendJson(res, 403, { ok: false, error: 'دسترسی معلم تایید نشد.' });
    }
    const targetIdentity = String(body.identity || '').trim();
    if (!targetIdentity) {
      return sendJson(res, 400, { ok: false, error: 'شناسه شرکت‌کننده ارسال نشده است.' });
    }

    const canPublish = Boolean(
      typeof body.canPublish === 'boolean' ? body.canPublish : body.allow
    );

    const existing = participants.get(targetIdentity);
    if (existing) {
      existing.canPublish = canPublish;
      if (canPublish) {
        existing.handRaised = false;
        existing.handRaisedAt = null;
      }
      existing.lastSeenAt = Date.now();
    }

    const lk = await syncParticipantPermissionWithLiveKit(targetIdentity, canPublish);
    return sendJson(res, 200, {
      ok: true,
      identity: targetIdentity,
      canPublish,
      livekitSynced: lk.synced,
      livekitWarning: lk.warning,
      state: getRoomStateSnapshot(),
    });
  }

  if (req.method === 'POST' && pathname === '/api/teacher/mute-all') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) {
      return sendJson(res, 403, { ok: false, error: 'دسترسی معلم تایید نشد.' });
    }

    const mutedIdentities = new Set();
    for (const p of participants.values()) {
      if (p.role !== 'teacher') {
        if (p.canPublish) mutedIdentities.add(p.identity);
        p.canPublish = false;
        p.handRaised = false;
        p.handRaisedAt = null;
      }
    }

    let livekitSynced = false;
    let livekitWarning = null;
    try {
      const listed = await callLiveKitTwirp('ListParticipants', { room: ROOM_NAME });
      livekitSynced = true;
      const remoteList = Array.isArray(listed.participants) ? listed.participants : [];
      for (const rp of remoteList) {
        if (isTeacherLiveKitParticipant(rp)) continue;
        mutedIdentities.add(rp.identity);
        await callLiveKitTwirp('UpdateParticipant', {
          room: ROOM_NAME,
          identity: rp.identity,
          permission: {
            canSubscribe: true,
            canPublish: false,
            canPublishData: true,
          },
        });
        if (Array.isArray(rp.tracks)) {
          for (const tr of rp.tracks) {
            const isAudio = tr.type === 'AUDIO' || tr.type === 0;
            if (isAudio && tr.sid && !tr.muted) {
              await callLiveKitTwirp('MutePublishedTrack', {
                room: ROOM_NAME,
                identity: rp.identity,
                trackSid: tr.sid,
                muted: true,
              });
            }
          }
        }
      }
    } catch (err) {
      console.error('LiveKit mute-all error:', err);
      livekitWarning = 'همگام‌سازی بی‌صدا کردن با سرور صوتی انجام نشد؛ لطفاً دوباره تلاش کنید.';
    }

    return sendJson(res, 200, {
      ok: true,
      mutedCount: mutedIdentities.size,
      livekitSynced,
      livekitWarning,
      state: getRoomStateSnapshot(),
    });
  }

  // --- ADOBE CONNECT HOST ROOM CONTROLS, CHAT & POLLS ---
  if (req.method === 'POST' && pathname === '/api/room/lock') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به قفل کردن کلاس است.' });
    roomControl.status = body.locked ? 'locked' : 'open';
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/room/end') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به پایان دادن کلاس است.' });
    roomControl.status = 'ended';
    roomControl.isRecording = false;
    roomControl.stageFileId = null;
    const studentIds = [];
    for (const [id, p] of participants.entries()) {
      if (p.role !== 'teacher') studentIds.push(id);
    }
    participants.clear();
    for (const sid of studentIds) {
      callLiveKitTwirp('RemoveParticipant', { room: ROOM_NAME, identity: sid }).catch(() => {});
    }
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/room/kick') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به اخراج دانش‌آموز است.' });
    const targetId = String(body.identity || '').trim();
    if (!targetId) return sendJson(res, 400, { ok: false, error: 'شناسه دانش‌آموز نامعتبر است.' });
    participants.delete(targetId);
    roomControl.kickedIdentities.add(targetId);
    callLiveKitTwirp('RemoveParticipant', { room: ROOM_NAME, identity: targetId }).catch(() => {});
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/chat/send') {
    const body = await readJsonBody(req);
    const identity = String(body.identity || '').trim();
    const isTeacher = isTeacherAuthorized(req, body);
    const sender = participants.get(identity);
    if (!sender && !isTeacher) return sendJson(res, 403, { ok: false, error: 'ابتدا وارد کلاس شوید.' });
    if (sender) sender.lastSeenAt = Date.now();
    if (!isTeacher && roomControl.chatLocked) {
      return sendJson(res, 403, { ok: false, error: 'چت کلاس توسط معلم بسته شده است.' });
    }
    const text = String(body.text || '').trim().slice(0, 320);
    if (!text) return sendJson(res, 400, { ok: false, error: 'متن پیام نمی‌تواند خالی باشد.' });
    const msg = {
      id: crypto.randomBytes(4).toString('hex'),
      senderName: sender ? sender.name : 'معلم',
      role: isTeacher ? 'teacher' : 'student',
      text,
      time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
    };
    roomControl.chatMessages.push(msg);
    if (roomControl.chatMessages.length > 100) roomControl.chatMessages.shift();
    return sendJson(res, 200, { ok: true, message: msg, state: getRoomStateSnapshot(identity) });
  }

  if (req.method === 'POST' && pathname === '/api/chat/lock') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به مدیریت چت است.' });
    roomControl.chatLocked = Boolean(body.locked);
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/chat/clear') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به پاک کردن چت است.' });
    roomControl.chatMessages = [];
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/poll/create') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به ایجاد نظرسنجی است.' });
    const question = String(body.question || '').trim().slice(0, 180);
    const rawOpts = Array.isArray(body.options) ? body.options.map((x) => String(x || '').trim().slice(0, 80)).filter(Boolean) : [];
    if (!question || rawOpts.length < 2) {
      return sendJson(res, 400, { ok: false, error: 'لطفاً متن سوال و حداقل ۲ گزینه وارد کنید.' });
    }
    roomControl.activePoll = {
      id: crypto.randomBytes(4).toString('hex'),
      question,
      isOpen: true,
      options: rawOpts.slice(0, 5).map((text) => ({ text, voters: [] })),
    };
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/poll/vote') {
    const body = await readJsonBody(req);
    const identity = String(body.identity || '').trim();
    const optIdx = Number(body.optionIndex);
    const poll = roomControl.activePoll;
    if (!poll || !poll.isOpen) return sendJson(res, 400, { ok: false, error: 'نظرسنجی فعالی باز نیست.' });
    if (!identity || !Number.isInteger(optIdx) || optIdx < 0 || optIdx >= poll.options.length) {
      return sendJson(res, 400, { ok: false, error: 'گزینه انتخابی نامعتبر است.' });
    }
    if (participants.has(identity)) participants.get(identity).lastSeenAt = Date.now();
    for (const o of poll.options) {
      o.voters = o.voters.filter((v) => v !== identity);
    }
    poll.options[optIdx].voters.push(identity);
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(identity) });
  }

  if (req.method === 'POST' && pathname === '/api/poll/close') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به بستن نظرسنجی است.' });
    if (body.clear) roomControl.activePoll = null;
    else if (roomControl.activePoll) roomControl.activePoll.isOpen = false;
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/recording/status') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به ضبط کلاس است.' });
    roomControl.isRecording = Boolean(body.isRecording);
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/files/upload') {
    const passcodeHeader = String(req.headers['x-teacher-passcode'] || '').trim();
    if (!isTeacherAuthorized(req, { passcode: passcodeHeader })) {
      return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به اشتراک‌گذاری فایل است.' });
    }
    let decodedName = 'file';
    try {
      decodedName = decodeURIComponent(String(req.headers['x-file-name'] || 'file'));
    } catch {
      decodedName = String(req.headers['x-file-name'] || 'file');
    }
    const rawName = decodedName.replace(/[/\\?%*:|"<>]/g, '_').trim().slice(0, 120) || 'file';
    const kind = String(req.headers['x-file-kind'] || 'file') === 'recording' ? 'recording' : 'file';
    const contentType = String(req.headers['content-type'] || 'application/octet-stream').split(';')[0].trim();
    const rawExt = path.extname(rawName).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const ext = rawExt && rawExt.startsWith('.') ? rawExt : (kind === 'recording' ? '.webm' : '.bin');
    const id = crypto.randomBytes(6).toString('hex');
    const storedName = `${id}${ext}`;

    const chunks = [];
    let totalBytes = 0;
    try {
      await new Promise((resolve, reject) => {
        req.on('data', (chunk) => {
          totalBytes += chunk.length;
          if (totalBytes > MAX_UPLOAD_BYTES) {
            reject(new Error('حجم فایل بیش از حد مجاز (۴۰ مگابایت) است.'));
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });
        req.on('end', resolve);
        req.on('error', reject);
      });
    } catch (e) {
      return sendJson(res, 413, { ok: false, error: e.message || 'خطا در دریافت فایل.' });
    }

    if (totalBytes === 0) {
      return sendJson(res, 400, { ok: false, error: 'فایل انتخاب‌شده خالی است.' });
    }

    const buf = Buffer.concat(chunks);
    fs.writeFileSync(path.join(UPLOADS_DIR, storedName), buf);
    const fileItem = {
      id,
      name: rawName,
      storedName,
      size: buf.length,
      mime: contentType,
      kind,
      url: `/uploads/${storedName}`,
      createdAt: Date.now(),
    };
    roomControl.sharedFiles.push(fileItem);
    if (roomControl.sharedFiles.length > 50) {
      const removed = roomControl.sharedFiles.shift();
      if (removed) {
        try { fs.unlinkSync(path.join(UPLOADS_DIR, removed.storedName)); } catch {}
      }
    }
    return sendJson(res, 200, { ok: true, file: fileItem, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/files/delete') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به حذف فایل است.' });
    const id = String(body.id || '').trim();
    const idx = roomControl.sharedFiles.findIndex((f) => f.id === id);
    if (idx >= 0) {
      const [removed] = roomControl.sharedFiles.splice(idx, 1);
      try { fs.unlinkSync(path.join(UPLOADS_DIR, removed.storedName)); } catch {}
      if (roomControl.stageFileId === id) roomControl.stageFileId = null;
    }
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'POST' && pathname === '/api/files/stage') {
    const body = await readJsonBody(req);
    if (!isTeacherAuthorized(req, body)) return sendJson(res, 403, { ok: false, error: 'فقط معلم مجاز به تغییر نمایش صحنه است.' });
    const id = body.id ? String(body.id).trim() : null;
    if (id && !roomControl.sharedFiles.some((f) => f.id === id)) {
      return sendJson(res, 404, { ok: false, error: 'فایل مورد نظر یافت نشد.' });
    }
    roomControl.stageFileId = id;
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot() });
  }

  if (req.method === 'GET' && urlObj.pathname === '/api/whiteboard/state') {
    return sendJson(res, 200, { ok: true, whiteboard: whiteboardState });
  }

  if (req.method === 'POST' && urlObj.pathname === '/api/whiteboard/op') {
    const body = await readJsonBody(req);
    const isTeacher = isTeacherAuthorized(req, body);
    const op = body.op;
    if (!op || typeof op !== 'object') {
      return sendJson(res, 400, { ok: false, error: 'عملیات تخته نامعتبر است.' });
    }
    const teacherOnlyTypes = new Set(['clear', 'page_add', 'page_switch', 'bg_change', 'lock_toggle']);
    if (!isTeacher && (teacherOnlyTypes.has(op.type) || !whiteboardState.allowStudentDraw)) {
      return sendJson(res, 403, { ok: false, error: 'فقط معلم اجازه تغییر این بخش از تخته را دارد.' });
    }

    const rawPageIdx = Number(toAsciiDigits(op.pageIndex ?? whiteboardState.currentPage));
    const safePageIdx = Number.isFinite(rawPageIdx) ? rawPageIdx : whiteboardState.currentPage;
    const pageIdx = Math.max(0, Math.min(whiteboardState.pages.length - 1, Math.trunc(safePageIdx)));
    const page = whiteboardState.pages[pageIdx];

    if (op.type === 'stroke' && op.stroke) {
      page.strokes.push(op.stroke);
      if (page.strokes.length > 1500) page.strokes.shift();
    } else if (op.type === 'undo') {
      if (op.strokeId) {
        const idx = page.strokes.findIndex((s) => s.id === op.strokeId);
        if (idx !== -1) page.strokes.splice(idx, 1);
      } else {
        page.strokes.pop();
      }
    } else if (op.type === 'clear') {
      page.strokes = [];
    } else if (op.type === 'bg_change' && typeof op.bg === 'string') {
      page.bg = op.bg;
    } else if (op.type === 'page_add') {
      if (whiteboardState.pages.length < 20) {
        whiteboardState.pages.push({ id: whiteboardState.pages.length + 1, bg: page.bg || 'grid', strokes: [] });
        whiteboardState.currentPage = whiteboardState.pages.length - 1;
      }
    } else if (op.type === 'page_switch') {
      whiteboardState.currentPage = pageIdx;
    } else if (op.type === 'lock_toggle') {
      whiteboardState.allowStudentDraw = Boolean(op.allowStudentDraw);
    }
    whiteboardState.version++;
    return sendJson(res, 200, { ok: true, version: whiteboardState.version, currentPage: whiteboardState.currentPage, allowStudentDraw: whiteboardState.allowStudentDraw });
  }

  return sendJson(res, 404, { ok: false, error: 'صفحه یا مسیر درخواستی یافت نشد.' });
}

function serveStatic(req, res, urlObj) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('روش ارسال درخواست مجاز نیست.');
    return;
  }

  if (urlObj.pathname.startsWith('/uploads/')) {
    const safeName = path.basename(urlObj.pathname);
    const fullUpload = path.join(UPLOADS_DIR, safeName);
    if (!fs.existsSync(fullUpload)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('فایل یافت نشد.');
      return;
    }
    const ext = path.extname(safeName).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const stat = fs.statSync(fullUpload);
    const meta = roomControl.sharedFiles.find((f) => f.storedName === safeName);
    const SAFE_INLINE_EXTS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.webm', '.mp4', '.mp3']);
    const download = urlObj.searchParams.get('download') === '1' || !SAFE_INLINE_EXTS.has(ext);
    const dispName = encodeURIComponent(meta ? meta.name : safeName);
    const baseHeaders = {
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    };
    if (download) {
      baseHeaders['Content-Disposition'] = `attachment; filename*=UTF-8''${dispName}`;
    }
    const rangeHeader = req.headers.range;
    if (rangeHeader && !download && stat.size > 0) {
      const m = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHeader).trim());
      if (m) {
        let start = m[1] ? parseInt(m[1], 10) : 0;
        let end = m[2] ? parseInt(m[2], 10) : stat.size - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
          res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
          res.end();
          return;
        }
        end = Math.min(end, stat.size - 1);
        res.writeHead(206, {
          ...baseHeaders,
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Content-Length': end - start + 1,
        });
        if (req.method === 'HEAD') { res.end(); return; }
        fs.createReadStream(fullUpload, { start, end }).pipe(res);
        return;
      }
    }
    res.writeHead(200, {
      ...baseHeaders,
      'Content-Length': stat.size,
    });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(fullUpload).pipe(res);
    return;
  }

  let relPath;
  try {
    relPath = decodeURIComponent(urlObj.pathname || '/');
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('آدرس درخواستی نامعتبر است.');
    return;
  }
  if (relPath === '/favicon.ico') {
    res.writeHead(204, {
      'Cache-Control': 'public, max-age=86400',
    });
    res.end();
    return;
  }
  if (relPath === '/' || relPath === '/index.html') {
    relPath = '/index.html';
  }

  const resolved = path.resolve(PUBLIC_DIR, '.' + relPath);
  if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== PUBLIC_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('دسترسی مجاز نیست.');
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('صفحه یا فایل درخواستی یافت نشد.');
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isCacheableAsset = relPath.startsWith('/vendor/') || relPath.startsWith('/fonts/');

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': isCacheableAsset ? 'public, max-age=86400' : 'no-store, no-cache, must-revalidate',
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    fs.createReadStream(resolved).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    if (urlObj.pathname.startsWith('/api/')) {
      await handleApi(req, res, urlObj);
    } else {
      serveStatic(req, res, urlObj);
    }
  } catch (err) {
    console.error('Voice server error:', err);
    if (res.headersSent) {
      res.end();
      return;
    }
    const status = err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
    const message =
      err && err.publicError && typeof err.message === 'string'
        ? err.message
        : getPersianHttpError(status);
    sendJson(res, status, { ok: false, error: message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`voice-class-test listening on http://${HOST}:${PORT} (room=${ROOM_NAME}, livekitWs=${LIVEKIT_WS_URL}, livekitHttp=${LIVEKIT_HTTP_URL})`);
});
