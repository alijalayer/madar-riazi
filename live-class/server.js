'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const execFileAsync = promisify(execFile);

const EXCEL_EXTS = new Set(['.xls', '.xlsx', '.csv', '.ods']);
const DOC_EXTS = new Set(['.doc', '.docx', '.ppt', '.pptx', '.odt', '.odp', '.rtf']);

async function convertOfficeToPreview(srcFilePath, outDir, fileId) {
  const ext = path.extname(srcFilePath).toLowerCase();
  const isExcel = EXCEL_EXTS.has(ext);
  if (!isExcel && !DOC_EXTS.has(ext)) return null;
  const targetFmt = isExcel ? 'html' : 'pdf';
  const profileDir = path.join('/tmp', `lo-prof-${fileId}`);
  try {
    fs.mkdirSync(profileDir, { recursive: true });
    await execFileAsync(
      'soffice',
      [
        '--headless',
        '--norestore',
        '--invisible',
        `-env:UserInstallation=file://${profileDir}`,
        '--convert-to',
        targetFmt,
        '--outdir',
        outDir,
        srcFilePath,
      ],
      { timeout: 25000, env: { ...process.env, HOME: '/tmp' } }
    );
    const expectedName = `${fileId}.${targetFmt}`;
    const expectedPath = path.join(outDir, expectedName);
    if (fs.existsSync(expectedPath)) {
      if (targetFmt === 'html') {
        try {
          let html = fs.readFileSync(expectedPath, 'utf8');
          const tableCss = '<style>body{font-family:Tahoma,Arial,sans-serif !important;font-size:14px !important;margin:14px;background:#fff;color:#0f172a}table{border-collapse:collapse !important;min-width:100%}td,th{border:1px solid #cbd5e1 !important;padding:7px 12px !important;font-size:13.5px !important;white-space:nowrap}</style>';
          html = html.includes('</head>') ? html.replace('</head>', `${tableCss}</head>`) : `${tableCss}${html}`;
          fs.writeFileSync(expectedPath, html, 'utf8');
        } catch {}
      }
      return { storedName: expectedName, previewType: targetFmt };
    }
    return null;
  } catch {
    return null;
  } finally {
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}

async function renderPdfToSlideImages(pdfPath, outDir, fileId, fromPage = 1, toPage = 12, timeoutMs = 25000) {
  if (!pdfPath || !fs.existsSync(pdfPath)) return [];
  const prefix = path.join(outDir, `${fileId}_s`);
  const basePrefix = `${fileId}_s-`;
  const readGenerated = () => {
    try {
      return fs
        .readdirSync(outDir)
        .filter((n) => n.startsWith(basePrefix) && n.endsWith('.jpg'))
        .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    } catch {
      return [];
    }
  };
  try {
    await execFileAsync(
      'pdftoppm',
      [
        '-jpeg',
        '-jpegopt',
        'quality=82',
        '-r',
        '108',
        '-scale-to-x',
        '1024',
        '-scale-to-y',
        '-1',
        '-f',
        String(fromPage),
        '-l',
        String(toPage),
        pdfPath,
        prefix,
      ],
      { timeout: timeoutMs }
    );
  } catch {
    // Even if pdftoppm hit timeout or end-of-document, return any pages already written
  }
  return readGenerated();
}

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 3567);
const TEACHER_PASSCODE = String(process.env.TEACHER_PASSCODE || 'demo-teacher-passcode');
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY || 'devkey';
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET || 'secret';
const VOICE_INTERNAL_SECRET = process.env.VOICE_INTERNAL_SECRET
  ? String(process.env.VOICE_INTERNAL_SECRET)
  : crypto.createHmac('sha256', TEACHER_PASSCODE).update('madar-voice-bridge-v1').digest('hex');

function normalizeWsUrl(rawUrl) {
  const cleaned = String(rawUrl || '').trim();
  if (!cleaned) return 'ws://127.0.0.1:7880';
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
const UPLOADS_DIR = path.join(__dirname, 'uploads');
try { fs.mkdirSync(UPLOADS_DIR, { recursive: true }); } catch {}

const MAX_BODY_BYTES = 512 * 1024;
const MAX_UPLOAD_BYTES = 40 * 1024 * 1024;
const STALE_PARTICIPANT_MS = 25 * 1000;
const LK_JOIN_GRACE_MS = 12 * 1000;
const LK_SYNC_INTERVAL_MS = 4 * 1000;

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
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.zip': 'application/zip',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

// Per-room isolated state map
const rooms = new Map();

// Simple in-memory rate limiter for /api/join failures
const joinFailures = new Map();
function getClientIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const realIp = String(req.headers['x-real-ip'] || '').trim();
  return xff || realIp || String(req.socket?.remoteAddress || 'unknown');
}
function checkJoinRateLimit(ip) {
  const rec = joinFailures.get(ip);
  if (!rec) return { blocked: false };
  if (Date.now() > rec.resetAt) {
    joinFailures.delete(ip);
    return { blocked: false };
  }
  if (rec.count >= 30) {
    const mins = Math.max(1, Math.ceil((rec.resetAt - Date.now()) / 60000));
    return { blocked: true, mins };
  }
  return { blocked: false };
}
function recordJoinFailure(ip) {
  const now = Date.now();
  const rec = joinFailures.get(ip);
  if (!rec || now > rec.resetAt) {
    joinFailures.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else {
    rec.count += 1;
  }
}
function clearJoinFailures(ip) {
  joinFailures.delete(ip);
}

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

const WB_ALLOWED_OBJECT_TYPES = new Set([
  // Elementary & Counting (11)
  'clock',
  'abacus',
  'place',
  'tenframe',
  'base10',
  'timeschart',
  'money',
  'jug',
  'pizza',
  'chocolate',
  'basket',
  // Geometry & Measurement (7)
  'ruler',
  'protractor',
  'compass',
  'axis',
  'angle',
  'geoboard',
  'symmetry',
  // Math, Fractions & Stats (10)
  'fraction_bar',
  'fraction_circle',
  'fraction_grid',
  'hundred_grid',
  'number_line',
  'bargraph',
  'balance',
  'thermo',
  'dice',
  'coin',
  // Classroom Management (5)
  'sticky',
  'timer',
  'cover',
  'table',
  'spotlight',
]);

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeWbObjectData(type, raw) {
  const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  switch (type) {
    case 'ruler':
      return { lengthCm: Math.round(clampNum(d.lengthCm, 5, 30, 15)) };
    case 'protractor':
      return { angle: Math.round(clampNum(d.angle, 0, 180, 45)) };
    case 'compass':
      return { r: Number(clampNum(d.r, 0.04, 0.45, 0.14).toFixed(4)) };
    case 'axis': {
      const min = Math.round(clampNum(d.min, -50, 40, -5));
      const max = Math.round(clampNum(d.max, min + 2, 50, 5));
      const step = clampNum(d.step, 0.5, 10, 1);
      const marks = Array.isArray(d.marks)
        ? Array.from(new Set(d.marks.map(Number).filter((n) => Number.isFinite(n) && n >= min && n <= max))).slice(0, 40)
        : [];
      return { min, max, step, marks };
    }
    case 'fraction_bar':
    case 'fraction_circle': {
      const parts = Math.round(clampNum(d.parts, 2, 12, 4));
      const filled = Array.isArray(d.filled)
        ? Array.from(new Set(d.filled.map((n) => Math.trunc(Number(n))).filter((n) => Number.isInteger(n) && n >= 0 && n < parts))).slice(0, 12)
        : [];
      return { parts, filled };
    }
    case 'hundred_grid': {
      const filled = Array.isArray(d.filled)
        ? Array.from(new Set(d.filled.map((n) => Math.trunc(Number(n))).filter((n) => Number.isInteger(n) && n >= 0 && n < 100))).slice(0, 100)
        : [];
      return { filled };
    }
    case 'balance':
      return {
        leftX: Math.round(clampNum(d.leftX, 0, 9, 1)),
        leftC: Math.round(clampNum(d.leftC, 0, 15, 2)),
        rightX: Math.round(clampNum(d.rightX, 0, 9, 0)),
        rightC: Math.round(clampNum(d.rightC, 0, 15, 5)),
      };
    case 'thermo':
      return { value: Math.round(clampNum(d.value, -20, 50, 12)) };
    case 'dice':
      return {
        value: Math.round(clampNum(d.value, 1, 6, 4)),
        rolls: Math.round(clampNum(d.rolls, 0, 9999, 1)),
      };
    case 'coin':
      return {
        side: d.side === 'tails' ? 'tails' : 'heads',
        heads: Math.round(clampNum(d.heads, 0, 9999, 1)),
        tails: Math.round(clampNum(d.tails, 0, 9999, 0)),
      };
    case 'sticky': {
      const allowedThemes = new Set(['amber', 'indigo', 'emerald', 'rose']);
      return {
        text: String(d.text ?? '').slice(0, 280),
        theme: allowedThemes.has(d.theme) ? d.theme : 'amber',
      };
    }
    case 'timer': {
      const durationSec = Math.round(clampNum(d.durationSec, 10, 3600, 180));
      const remainingSec = Math.round(clampNum(d.remainingSec, 0, 3600, durationSec));
      const running = Boolean(d.running);
      const startedAt = running && Number.isFinite(Number(d.startedAt)) ? Math.trunc(Number(d.startedAt)) : null;
      return { durationSec, remainingSec, running, startedAt };
    }
    case 'cover':
      return {
        revealed: Boolean(d.revealed),
        label: String(d.label ?? 'پاسخ مخفی').slice(0, 80),
      };
    case 'clock':
      return {
        hour: Math.round(clampNum(d.hour, 0, 23, 9)),
        minute: Math.round(clampNum(d.minute, 0, 59, 15)),
        showDigital: d.showDigital !== false,
      };
    case 'abacus': {
      const src = Array.isArray(d.rods) ? d.rods : [0, 2, 3, 5];
      const rods = [0, 1, 2, 3].map((i) => Math.round(clampNum(src[i], 0, 9, [0, 2, 3, 5][i])));
      return { rods };
    }
    case 'place': {
      const mode = d.mode === 'dec' ? 'dec' : 'int';
      const src = Array.isArray(d.cols) ? d.cols : [1, 2, 3, 4];
      const cols = [0, 1, 2, 3].map((i) => Math.round(clampNum(src[i], 0, 9, [1, 2, 3, 4][i])));
      return { mode, cols };
    }
    case 'tenframe': {
      const src = Array.isArray(d.cells) ? d.cells : [1, 1, 1, 1, 1, 1, 2, 2, 0, 0];
      const cells = Array.from({ length: 10 }, (_, i) => {
        const v = Math.trunc(Number(src[i]));
        return v === 1 || v === 2 ? v : 0;
      });
      return { cells };
    }
    case 'base10':
      return {
        hundreds: Math.round(clampNum(d.hundreds, 0, 9, 1)),
        tens: Math.round(clampNum(d.tens, 0, 9, 3)),
        ones: Math.round(clampNum(d.ones, 0, 9, 4)),
      };
    case 'timeschart':
      return {
        selR: Math.round(clampNum(d.selR, 0, 10, 4)),
        selC: Math.round(clampNum(d.selC, 0, 10, 6)),
        hideValues: Boolean(d.hideValues),
      };
    case 'money': {
      const src = d.counts && typeof d.counts === 'object' ? d.counts : {};
      const denoms = ['1000', '2000', '5000', '10000', '50000', '100000'];
      const counts = {};
      for (const k of denoms) counts[k] = Math.round(clampNum(src[k], 0, 20, k === '10000' || k === '5000' ? 1 : 0));
      return { counts };
    }
    case 'jug':
      return { ml: Math.round(clampNum(d.ml, 0, 1000, 400)) };
    case 'pizza': {
      const slices = Math.round(clampNum(d.slices, 2, 12, 8));
      const eaten = Array.isArray(d.eaten)
        ? Array.from(new Set(d.eaten.map((n) => Math.trunc(Number(n))).filter((n) => Number.isInteger(n) && n >= 0 && n < slices))).slice(0, 12)
        : [];
      return { slices, eaten };
    }
    case 'chocolate': {
      const rows = Math.round(clampNum(d.rows, 2, 5, 3));
      const cols = Math.round(clampNum(d.cols, 2, 6, 4));
      const total = rows * cols;
      const filled = Array.isArray(d.filled)
        ? Array.from(new Set(d.filled.map((n) => Math.trunc(Number(n))).filter((n) => Number.isInteger(n) && n >= 0 && n < total))).slice(0, 30)
        : [];
      return { rows, cols, filled };
    }
    case 'basket': {
      const allowedItems = new Set(['apple', 'cookie', 'star', 'balloon']);
      return {
        item: allowedItems.has(d.item) ? d.item : 'apple',
        count: Math.round(clampNum(d.count, 0, 24, 6)),
      };
    }
    case 'fraction_grid': {
      const rows = Math.round(clampNum(d.rows, 2, 6, 3));
      const cols = Math.round(clampNum(d.cols, 2, 6, 4));
      const total = rows * cols;
      const filled = Array.isArray(d.filled)
        ? Array.from(new Set(d.filled.map((n) => Math.trunc(Number(n))).filter((n) => Number.isInteger(n) && n >= 0 && n < total))).slice(0, 36)
        : [];
      return { rows, cols, filled };
    }
    case 'number_line': {
      const min = Math.round(clampNum(d.min, -10, 10, 0));
      const max = Math.round(clampNum(d.max, min + 5, 20, 10));
      const start = Math.round(clampNum(d.start, min, max, Math.max(min, Math.min(max, 2))));
      const jumps = Array.isArray(d.jumps)
        ? d.jumps.map((n) => Math.round(clampNum(n, -5, 5, 0))).filter((n) => n !== 0).slice(0, 8)
        : [3, 2];
      return { min, max, start, jumps };
    }
    case 'bargraph': {
      const srcBars = Array.isArray(d.bars) ? d.bars : [4, 7, 5, 8];
      const srcLabels = Array.isArray(d.labels) ? d.labels : ['الف', 'ب', 'پ', 'ت'];
      const bars = [0, 1, 2, 3].map((i) => Math.round(clampNum(srcBars[i], 0, 10, [4, 7, 5, 8][i])));
      const labels = [0, 1, 2, 3].map((i) => String(srcLabels[i] ?? ['الف', 'ب', 'پ', 'ت'][i]).slice(0, 12));
      return { bars, labels };
    }
    case 'angle':
      return { deg: Math.round(clampNum(d.deg, 5, 355, 60)) };
    case 'geoboard': {
      const points = Array.isArray(d.points)
        ? d.points.map((n) => Math.trunc(Number(n))).filter((n) => Number.isInteger(n) && n >= 0 && n < 25).slice(0, 16)
        : [6, 8, 18, 16];
      return { points };
    }
    case 'symmetry': {
      const cells = Array.isArray(d.cells)
        ? Array.from(new Set(d.cells.map((n) => Math.trunc(Number(n))).filter((n) => Number.isInteger(n) && n >= 0 && n < 18))).slice(0, 18)
        : [1, 4, 7, 10, 14];
      return { cells, showMirror: d.showMirror !== false };
    }
    case 'table': {
      const rows = Math.round(clampNum(d.rows, 2, 5, 3));
      const cols = Math.round(clampNum(d.cols, 2, 5, 3));
      const total = rows * cols;
      const src = Array.isArray(d.cells) ? d.cells : [];
      const cells = Array.from({ length: total }, (_, i) => String(src[i] ?? '').slice(0, 32));
      return { rows, cols, cells };
    }
    case 'spotlight':
      return {
        shape: d.shape === 'rect' ? 'rect' : 'circle',
        dim: d.dim !== false,
      };
    default:
      return {};
  }
}

function sanitizeWbObject(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim().slice(0, 48);
  const type = String(raw.type || '').trim();
  if (!id || !WB_ALLOWED_OBJECT_TYPES.has(type)) return null;
  const rotRaw = Number(raw.rot);
  const rot = Number.isFinite(rotRaw) ? Math.round(((rotRaw % 360) + 360) % 360) : 0;
  return {
    id,
    type,
    x: Number(clampNum(raw.x, -0.25, 1.05, 0.25).toFixed(4)),
    y: Number(clampNum(raw.y, -0.25, 1.05, 0.2).toFixed(4)),
    w: Number(clampNum(raw.w, 0.08, 0.98, 0.32).toFixed(4)),
    h: Number(clampNum(raw.h, 0.08, 0.98, 0.22).toFixed(4)),
    rot,
    locked: Boolean(raw.locked),
    z: Math.round(clampNum(raw.z, 1, 1000, 1)),
    data: sanitizeWbObjectData(type, raw.data),
  };
}

function applyWbObjectPatch(target, patch) {
  if (!target || !patch || typeof patch !== 'object') return;
  if (patch.x !== undefined) target.x = Number(clampNum(patch.x, -0.25, 1.05, target.x).toFixed(4));
  if (patch.y !== undefined) target.y = Number(clampNum(patch.y, -0.25, 1.05, target.y).toFixed(4));
  if (patch.w !== undefined) target.w = Number(clampNum(patch.w, 0.08, 0.98, target.w).toFixed(4));
  if (patch.h !== undefined) target.h = Number(clampNum(patch.h, 0.08, 0.98, target.h).toFixed(4));
  if (patch.rot !== undefined) {
    const rotRaw = Number(patch.rot);
    if (Number.isFinite(rotRaw)) target.rot = Math.round(((rotRaw % 360) + 360) % 360);
  }
  if (patch.locked !== undefined) target.locked = Boolean(patch.locked);
  if (patch.z !== undefined) target.z = Math.round(clampNum(patch.z, 1, 1000, target.z || 1));
  if (patch.data && typeof patch.data === 'object' && !Array.isArray(patch.data)) {
    target.data = sanitizeWbObjectData(target.type, { ...(target.data || {}), ...patch.data });
  }
}

function sanitizeRoomId(raw) {
  const cleaned = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  if (!cleaned || cleaned.length < 3 || cleaned.length > 80) return '';
  return cleaned;
}

function getOrCreateRoom(roomId, meta = {}) {
  const safeId = sanitizeRoomId(roomId);
  if (!safeId) throw new Error('Invalid roomId');
  let room = rooms.get(safeId);
  if (!room) {
    room = {
      roomId: safeId,
      title: meta.title || safeId,
      schoolSlug: meta.schoolSlug || '',
      schoolName: meta.schoolName || '',
      classCode: meta.classCode || '',
      sessionEpoch: 1,
      participants: new Map(),
      kickedUsers: new Set(),
      kickedIdentities: new Set(),
      roomControl: {
        status: 'open', // 'open' | 'locked' | 'ended'
        chatLocked: false,
        chatMessages: [],
        activePoll: null,
        isRecording: false,
        sharedFiles: [],
        stageFileId: null,
        docView: null,
        stageAnnotations: { screen: [], doc: [] },
        attendance: { loaded: false, entries: [] },
      },
      whiteboardState: {
        pages: [{ id: 1, bg: 'grid', strokes: [], objects: [] }],
        currentPage: 0,
        allowStudentDraw: false,
        version: 1,
      },
      lastLkSyncAt: 0,
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
    };
    rooms.set(safeId, room);
  } else if (meta.title && room.title === safeId) {
    room.title = meta.title;
  }
  return room;
}

function getRoomUploadDir(roomId) {
  const safeId = sanitizeRoomId(roomId);
  const dir = path.join(UPLOADS_DIR, safeId);
  try { fs.mkdirSync(dir, { recursive: true }); } catch {}
  return dir;
}

function isValidInternalSecret(req) {
  const remoteIp = String(req.socket?.remoteAddress || '');
  const isLocal = remoteIp === '127.0.0.1' || remoteIp === '::1' || remoteIp === '::ffff:127.0.0.1';
  if (!isLocal) return false;
  const provided = String(req.headers['x-internal-secret'] || '').trim();
  if (!provided || provided.length !== VOICE_INTERNAL_SECRET.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided, 'utf8'), Buffer.from(VOICE_INTERNAL_SECRET, 'utf8'));
}

async function consumePortalLiveSso(ssoToken) {
  const t = String(ssoToken || '').trim();
  if (!t) return null;
  try {
    const r = await fetch('http://127.0.0.1:3456/api/internal/consume-live-sso', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Secret': VOICE_INTERNAL_SECRET,
      },
      body: JSON.stringify({ ssoToken: t }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return null;
    const d = await r.json().catch(() => null);
    return d && d.ok && d.teacher ? d.teacher : null;
  } catch {
    return null;
  }
}

async function consumePortalStudentSso(token) {
  const t = String(token || '').trim();
  if (!t) return null;
  try {
    const r = await fetch('http://127.0.0.1:3456/api/internal/consume-student-live-sso', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Secret': VOICE_INTERNAL_SECRET,
      },
      body: JSON.stringify({ studentSso: t }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return null;
    const d = await r.json().catch(() => null);
    return d && d.ok && d.student ? d.student : null;
  } catch {
    return null;
  }
}

async function verifyPortalTeacher(code, passcode, clientIp) {
  const c = String(code || '').trim();
  const p = String(passcode || '').trim();
  if (!c || !p) return null;
  try {
    const r = await fetch('http://127.0.0.1:3456/api/internal/verify-teacher-live', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Secret': VOICE_INTERNAL_SECRET,
      },
      body: JSON.stringify({ national_id: c, password: p, client_ip: clientIp }),
      signal: AbortSignal.timeout(4000),
    });
    const d = await r.json().catch(() => null);
    if (!r.ok) return { error: d?.error || 'کد ملی یا رمز عبور معلم نادرست است.', status: r.status };
    return d && d.ok && d.teacher ? { teacher: d.teacher, rooms: d.rooms || [] } : null;
  } catch {
    return null;
  }
}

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
  roomId,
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
      room: roomId,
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

function createServiceAdminToken(roomId = '') {
  const now = Math.floor(Date.now() / 1000);
  const video = {
    roomAdmin: true,
    roomCreate: true,
    roomList: true,
  };
  if (roomId) video.room = roomId;
  return signHs256Jwt(
    {
      iss: LIVEKIT_API_KEY,
      sub: 'voice-class-server',
      nbf: now - 10,
      exp: now + 120,
      video,
    },
    LIVEKIT_API_SECRET
  );
}

async function callLiveKitTwirp(method, body, roomId = '') {
  const url = `${LIVEKIT_HTTP_URL}/twirp/livekit.RoomService/${method}`;
  const token = createServiceAdminToken(roomId);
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

function makeParticipantIdentity(role, userId) {
  const prefix = role === 'teacher' ? 'teacher' : 'student';
  const rand = crypto.randomBytes(4).toString('hex');
  return `${prefix}-${userId}-${rand}`;
}

function pruneStaleParticipants(room) {
  const cutoff = Date.now() - STALE_PARTICIPANT_MS;
  for (const [identity, p] of room.participants.entries()) {
    if (p.lastSeenAt < cutoff) {
      room.participants.delete(identity);
    }
  }
}

async function reconcileRoomWithLiveKit(room, force = false) {
  pruneStaleParticipants(room);
  const now = Date.now();
  if (!force && now - room.lastLkSyncAt < LK_SYNC_INTERVAL_MS) return;
  room.lastLkSyncAt = now;
  try {
    const listed = await callLiveKitTwirp('ListParticipants', { room: room.roomId }, room.roomId);
    const remoteList = Array.isArray(listed.participants) ? listed.participants : [];
    const remoteIds = new Set(remoteList.map((rp) => rp.identity));

    // Remove participants from memory if they completed join grace period and are no longer in LiveKit
    for (const [identity, p] of room.participants.entries()) {
      if (now - p.joinedAt > LK_JOIN_GRACE_MS && !remoteIds.has(identity)) {
        room.participants.delete(identity);
      }
    }

    // Evict unknown/stale LiveKit participants not tracked in our room session
    for (const rp of remoteList) {
      if (!room.participants.has(rp.identity)) {
        callLiveKitTwirp('RemoveParticipant', { room: room.roomId, identity: rp.identity }, room.roomId).catch(() => {});
      }
    }
  } catch (err) {
    // If LiveKit says room does not exist (not_found / 404), prune participants past join grace
    if (err && (err.status === 404 || err.code === 'not_found')) {
      for (const [identity, p] of room.participants.entries()) {
        if (now - p.joinedAt > LK_JOIN_GRACE_MS) {
          room.participants.delete(identity);
        }
      }
    }
  }
}

function getRoomStateSnapshot(room, forIdentity = '') {
  pruneStaleParticipants(room);
  // Deduplicate by userKey (keep newest joinedAt) as defense-in-depth
  const byUser = new Map();
  for (const p of room.participants.values()) {
    const key = p.userKey || p.identity;
    const prev = byUser.get(key);
    if (!prev || p.joinedAt >= prev.joinedAt) {
      byUser.set(key, p);
    }
  }
  const list = Array.from(byUser.values())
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
  if (room.roomControl.activePoll) {
    const p = room.roomControl.activePoll;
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
    roomId: room.roomId,
    roomName: room.roomId,
    roomTitle: room.title,
    roomStatus: room.roomControl.status,
    chatLocked: room.roomControl.chatLocked,
    chatMessages: room.roomControl.chatMessages.slice(-60),
    activePoll: pollSnapshot,
    isRecording: Boolean(room.roomControl.isRecording),
    sharedFiles: room.roomControl.sharedFiles.slice(-50),
    stageFileId: room.roomControl.stageFileId,
    docView: room.roomControl.docView || null,
    stageAnnotations: room.roomControl.stageAnnotations || { screen: [], doc: [] },
    kicked: Boolean(forIdentity && room.kickedIdentities.has(forIdentity)),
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

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function parseCookies(req) {
  const out = {};
  const raw = String(req.headers.cookie || '');
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

async function fetchPortalClassRoster(roomId) {
  try {
    const r = await fetch(`http://127.0.0.1:3456/api/internal/class-roster?roomId=${encodeURIComponent(roomId)}`, {
      method: 'GET',
      headers: { 'X-Internal-Secret': VOICE_INTERNAL_SECRET },
    });
    const d = await r.json().catch(() => ({}));
    return r.ok && Array.isArray(d.students) ? d.students : [];
  } catch {
    return [];
  }
}

function normFaName(s) {
  return String(s || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\s+/g, ' ').trim();
}

async function ensureRoomAttendanceLoaded(room) {
  if (!room.roomControl.attendance) {
    room.roomControl.attendance = { loaded: false, entries: [] };
  }
  const att = room.roomControl.attendance;
  if (!att.loaded) {
    const roster = await fetchPortalClassRoster(room.roomId);
    att.loaded = true;
    for (const s of roster) {
      const key = `acc_${s.id}`;
      if (!att.entries.some((e) => e.key === key)) {
        att.entries.push({
          key,
          accountId: s.id,
          name: s.name,
          status: 'absent',
          manual: false,
          firstJoinedAt: null,
          note: '',
        });
      }
    }
  }
  const onlineStudents = Array.from(room.participants.values()).filter((p) => p.role !== 'teacher');
  for (const p of onlineStudents) {
    const pNorm = normFaName(p.name);
    let entry = att.entries.find((e) => (p.accountId && e.accountId === p.accountId) || normFaName(e.name) === pNorm);
    if (!entry) {
      entry = {
        key: p.accountId ? `acc_${p.accountId}` : `stu_${p.identity}`,
        accountId: p.accountId || null,
        name: p.name,
        status: 'present',
        manual: false,
        firstJoinedAt: p.joinedAt || Date.now(),
        note: '',
      };
      att.entries.push(entry);
    } else {
      if (!entry.firstJoinedAt) entry.firstJoinedAt = p.joinedAt || Date.now();
      if (!entry.manual) entry.status = 'present';
    }
  }
  return att;
}

function buildAttendancePayload(room) {
  const att = room.roomControl.attendance || { loaded: false, entries: [] };
  const onlineNames = new Set(
    Array.from(room.participants.values())
      .filter((p) => p.role !== 'teacher')
      .map((p) => normFaName(p.name))
  );
  const entries = att.entries.map((e) => ({
    key: e.key,
    name: e.name,
    status: e.status || 'absent',
    manual: Boolean(e.manual),
    firstJoinedAt: e.firstJoinedAt || null,
    onlineNow: onlineNames.has(normFaName(e.name)),
    note: e.note || '',
  }));
  const counts = {
    total: entries.length,
    present: entries.filter((e) => e.status === 'present').length,
    absent: entries.filter((e) => e.status === 'absent').length,
    late: entries.filter((e) => e.status === 'late').length,
    excused: entries.filter((e) => e.status === 'excused').length,
  };
  return { entries, counts };
}

function buildSessionCookie(req, token, maxAgeSec = 6 * 3600) {
  const isHttps = String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https' || Boolean(req.socket?.encrypted);
  const parts = [
    `vc_session=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'SameSite=Lax',
    'HttpOnly',
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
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

function extractSessionToken(req, urlObj = null, bodyToken = '') {
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (bodyToken && typeof bodyToken === 'string') {
    return bodyToken.trim();
  }
  if (urlObj) {
    const qt = urlObj.searchParams.get('t');
    if (qt) return String(qt).trim();
  }
  const cookies = parseCookies(req);
  if (cookies.vc_session) return cookies.vc_session.trim();
  return '';
}

function authenticateRoomSession(req, res, { urlObj = null, bodyToken = '', requireTeacher = false, allowKickedState = false } = {}) {
  const token = extractSessionToken(req, urlObj, bodyToken);
  if (!token) {
    sendJson(res, 401, { ok: false, error: 'نشست شما معتبر نیست؛ لطفاً وارد کلاس شوید.' });
    return null;
  }
  const claims = verifyHs256Jwt(token, LIVEKIT_API_SECRET);
  if (!claims || claims.typ !== 'vc_session' || !claims.roomId || !claims.identity) {
    sendJson(res, 401, { ok: false, error: 'نشست شما منقضی شده یا نامعتبر است؛ لطفاً دوباره وارد شوید.' });
    return null;
  }
  const room = rooms.get(claims.roomId);
  if (!room || claims.sessionEpoch !== room.sessionEpoch) {
    sendJson(res, 401, { ok: false, error: 'کلاس به پایان رسیده یا نشست منقضی شده است.' });
    return null;
  }
  if (requireTeacher && claims.role !== 'teacher') {
    sendJson(res, 403, { ok: false, error: 'دسترسی معلم تایید نشد.' });
    return null;
  }
  if (claims.role !== 'teacher') {
    const isKicked = room.kickedUsers.has(claims.userKey) || room.kickedIdentities.has(claims.identity);
    if (isKicked) {
      if (allowKickedState) {
        return { claims, room, kicked: true };
      }
      sendJson(res, 403, { ok: false, error: 'شما توسط معلم از کلاس خارج شده‌اید.' });
      return null;
    }
    if (!room.participants.has(claims.identity) && !allowKickedState) {
      sendJson(res, 401, { ok: false, error: 'حضور شما در اتاق فعال نیست؛ لطفاً دوباره وارد شوید.' });
      return null;
    }
  }
  return { claims, room, kicked: false };
}

function isTeacherLiveKitParticipant(room, p) {
  if (!p) return false;
  if (String(p.identity || '').startsWith('teacher-')) return true;
  if (p.metadata) {
    try {
      const meta = JSON.parse(p.metadata);
      if (meta && meta.role === 'teacher') return true;
    } catch {}
  }
  const local = room.participants.get(p.identity);
  return Boolean(local && local.role === 'teacher');
}

async function syncParticipantPermissionWithLiveKit(room, targetIdentity, canPublish) {
  try {
    await callLiveKitTwirp(
      'UpdateParticipant',
      {
        room: room.roomId,
        identity: targetIdentity,
        permission: {
          canSubscribe: true,
          canPublish: Boolean(canPublish),
          canPublishData: true,
        },
      },
      room.roomId
    );

    if (!canPublish) {
      const listed = await callLiveKitTwirp('ListParticipants', { room: room.roomId }, room.roomId);
      const target = (listed.participants || []).find((p) => p.identity === targetIdentity);
      if (target && Array.isArray(target.tracks)) {
        for (const tr of target.tracks) {
          const isAudio = tr.type === 'AUDIO' || tr.type === 0;
          if (isAudio && tr.sid && !tr.muted) {
            await callLiveKitTwirp(
              'MutePublishedTrack',
              {
                room: room.roomId,
                identity: targetIdentity,
                trackSid: tr.sid,
                muted: true,
              },
              room.roomId
            );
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

async function evictExistingUserFromRoom(room, userKey, exceptIdentity = '') {
  const oldIds = [];
  for (const [id, p] of room.participants.entries()) {
    if (p.userKey === userKey && id !== exceptIdentity) {
      room.participants.delete(id);
      oldIds.push(id);
    }
  }
  // Also check LiveKit for any lingering session with the same user prefix
  if (oldIds.length > 0) {
    await Promise.allSettled(
      oldIds.map((id) =>
        callLiveKitTwirp('RemoveParticipant', { room: room.roomId, identity: id }, room.roomId)
      )
    );
  }
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;

  if (req.method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      wsUrl: LIVEKIT_WS_URL,
      activeRooms: rooms.size,
      uptimeSec: Math.floor(process.uptime()),
    });
  }

  // Loopback-only internal room status for class-exercise-portal (supports exact roomId or class prefix)
  if (req.method === 'GET' && pathname === '/api/internal/room-status') {
    if (!isValidInternalSecret(req)) {
      return sendJson(res, 403, { ok: false, error: 'Forbidden' });
    }
    const prefix = sanitizeRoomId(urlObj.searchParams.get('prefix'));
    const roomId = sanitizeRoomId(urlObj.searchParams.get('roomId'));
    if (!roomId && !prefix) {
      return sendJson(res, 400, { ok: false, error: 'Invalid roomId or prefix' });
    }

    if (prefix) {
      let bestRoom = null;
      let bestSnap = null;
      for (const candidate of rooms.values()) {
        if (!candidate.roomId.startsWith(prefix)) continue;
        await reconcileRoomWithLiveKit(candidate, false);
        const snap = getRoomStateSnapshot(candidate);
        if (!snap.teacherPresent || snap.roomStatus === 'ended') continue;
        if (!bestRoom) {
          bestRoom = candidate;
          bestSnap = snap;
        } else {
          const candOpen = snap.roomStatus === 'open' ? 1 : 0;
          const bestOpen = bestSnap.roomStatus === 'open' ? 1 : 0;
          if (candOpen > bestOpen || (candOpen === bestOpen && candidate.lastActivityAt > bestRoom.lastActivityAt)) {
            bestRoom = candidate;
            bestSnap = snap;
          }
        }
      }
      if (!bestRoom || !bestSnap) {
        return sendJson(res, 200, {
          ok: true,
          active: false,
          roomId: '',
          teacherPresent: false,
          roomStatus: 'ended',
          counts: { total: 0, teachers: 0, students: 0, raisedHands: 0, speakingStudents: 0 },
        });
      }
      return sendJson(res, 200, {
        ok: true,
        active: bestSnap.teacherPresent && bestSnap.roomStatus === 'open',
        roomId: bestRoom.roomId,
        roomTitle: bestRoom.title,
        teacherPresent: bestSnap.teacherPresent,
        roomStatus: bestSnap.roomStatus,
        counts: bestSnap.counts,
      });
    }

    const room = rooms.get(roomId);
    if (!room) {
      return sendJson(res, 200, {
        ok: true,
        active: false,
        roomId,
        teacherPresent: false,
        roomStatus: 'ended',
        counts: { total: 0, teachers: 0, students: 0, raisedHands: 0, speakingStudents: 0 },
      });
    }
    await reconcileRoomWithLiveKit(room, false);
    const snap = getRoomStateSnapshot(room);
    return sendJson(res, 200, {
      ok: true,
      active: snap.teacherPresent && snap.roomStatus === 'open',
      roomId: room.roomId,
      roomTitle: room.title,
      teacherPresent: snap.teacherPresent,
      roomStatus: snap.roomStatus,
      counts: snap.counts,
    });
  }

  if (req.method === 'GET' && pathname === '/api/state') {
    const auth = authenticateRoomSession(req, res, { allowKickedState: true });
    if (!auth) return;
    const { claims, room, kicked } = auth;
    if (kicked) {
      return sendJson(res, 200, {
        ok: true,
        roomId: room.roomId,
        roomTitle: room.title,
        roomStatus: room.roomControl.status,
        kicked: true,
        participants: [],
        handQueue: [],
        counts: { total: 0, teachers: 0, students: 0, raisedHands: 0, speakingStudents: 0 },
      });
    }
    const p = room.participants.get(claims.identity);
    if (p) p.lastSeenAt = Date.now();
    await reconcileRoomWithLiveKit(room, false);
    return sendJson(res, 200, getRoomStateSnapshot(room, claims.identity));
  }

  if (req.method === 'POST' && pathname === '/api/join') {
    const clientIp = getClientIp(req);
    const rl = checkJoinRateLimit(clientIp);
    if (rl.blocked) {
      return sendJson(res, 429, {
        ok: false,
        error: `تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ${rl.mins} دقیقه دیگر دوباره تلاش کنید.`,
      });
    }

    const body = await readJsonBody(req);
    const role = body.role === 'teacher' ? 'teacher' : body.role === 'student' ? 'student' : null;
    if (!role) {
      return sendJson(res, 400, { ok: false, error: 'نقش کاربری معتبر نیست.' });
    }

    const rawName = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 48);

    if (role === 'teacher') {
      const ssoToken = String(body.ssoToken || '').trim();
      const teacherCode = toAsciiDigits(String(body.code || body.national_id || '').trim());
      const passcode = String(body.passcode || '');

      let verifiedTeacher = null;
      let targetRoomMeta = null;

      if (ssoToken) {
        verifiedTeacher = await consumePortalLiveSso(ssoToken);
        if (!verifiedTeacher || !verifiedTeacher.roomId) {
          recordJoinFailure(clientIp);
          return sendJson(res, 401, {
            ok: false,
            error: 'لینک ورود سریع معلم منقضی شده یا نامعتبر است؛ لطفاً دوباره از پنل معلم وارد شوید.',
          });
        }
        targetRoomMeta = {
          roomId: verifiedTeacher.roomId,
          title: verifiedTeacher.roomTitle || verifiedTeacher.roomId,
          schoolSlug: verifiedTeacher.schoolSlug || '',
          schoolName: verifiedTeacher.schoolName || '',
          classCode: verifiedTeacher.classCode || '',
        };
      } else {
        if (!teacherCode || !passcode) {
          return sendJson(res, 400, { ok: false, error: 'لطفاً کد ملی ۱۰ رقمی و رمز عبور معلم را وارد کنید.' });
        }
        const verifiedRes = await verifyPortalTeacher(teacherCode, passcode, clientIp);
        if (!verifiedRes || verifiedRes.error) {
          recordJoinFailure(clientIp);
          return sendJson(res, verifiedRes?.status === 429 ? 429 : 403, {
            ok: false,
            error: verifiedRes?.error || 'کد ملی یا رمز عبور معلم نادرست است.',
          });
        }
        verifiedTeacher = verifiedRes.teacher;
        const allowedRooms = Array.isArray(verifiedRes.rooms) ? verifiedRes.rooms : [];
        const requestedRoomId = sanitizeRoomId(body.roomId || '');
        if (requestedRoomId) {
          targetRoomMeta = allowedRooms.find((rm) => rm.roomId === requestedRoomId) || null;
          if (!targetRoomMeta) {
            return sendJson(res, 403, { ok: false, error: 'شما مجاز به ورود به این کلاس نیستید.' });
          }
        } else if (allowedRooms.length === 1) {
          targetRoomMeta = allowedRooms[0];
        } else if (allowedRooms.length > 1) {
          return sendJson(res, 409, {
            ok: false,
            needRoomSelection: true,
            rooms: allowedRooms,
            error: 'لطفاً مدرسه و کلاس مورد نظر خود را انتخاب کرده و دوباره دکمه ورود را بزنید.',
          });
        } else {
          return sendJson(res, 403, { ok: false, error: 'هیچ کلاسی برای حساب کاربری شما تعریف نشده است.' });
        }
      }

      clearJoinFailures(clientIp);
      const room = getOrCreateRoom(targetRoomMeta.roomId, {
        title: targetRoomMeta.roomTitle || targetRoomMeta.title,
        schoolSlug: targetRoomMeta.schoolSlug,
        schoolName: targetRoomMeta.schoolName,
        classCode: targetRoomMeta.classCode,
      });
      room.lastActivityAt = Date.now();

      if (room.roomControl.status === 'ended') {
        room.roomControl.status = 'open';
        room.kickedUsers.clear();
        room.kickedIdentities.clear();
      }

      const displayName = rawName || verifiedTeacher.full_name || 'معلم کلاس';
      const userKey = `teacher:${verifiedTeacher.id}`;
      const identity = makeParticipantIdentity('teacher', verifiedTeacher.id);
      await evictExistingUserFromRoom(room, userKey, identity);

      room.participants.set(identity, {
        identity,
        userKey,
        name: displayName,
        role: 'teacher',
        canPublish: true,
        handRaised: false,
        handRaisedAt: null,
        joinedAt: Date.now(),
        lastSeenAt: Date.now(),
      });

      const lkToken = createLiveKitToken({
        roomId: room.roomId,
        identity,
        name: displayName,
        metadata: JSON.stringify({ role: 'teacher', name: displayName, roomId: room.roomId }),
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
        roomAdmin: true,
      });

      const sessionToken = signHs256Jwt(
        {
          typ: 'vc_session',
          role: 'teacher',
          teacherId: verifiedTeacher.id,
          userKey,
          roomId: room.roomId,
          identity,
          name: displayName,
          sessionEpoch: room.sessionEpoch,
          exp: Math.floor(Date.now() / 1000) + 12 * 3600,
        },
        LIVEKIT_API_SECRET
      );

      return sendJson(
        res,
        200,
        {
          ok: true,
          token: lkToken,
          sessionToken,
          wsUrl: LIVEKIT_WS_URL,
          roomId: room.roomId,
          roomName: room.roomId,
          roomTitle: room.title,
          role: 'teacher',
          identity,
          name: displayName,
          canPublish: true,
        },
        { 'Set-Cookie': buildSessionCookie(req, sessionToken, 12 * 3600) }
      );
    }

    // Student join: STRICTLY authenticated via portal single-use studentSso
    const studentSso = String(body.studentSso || '').trim();
    if (!studentSso) {
      return sendJson(res, 401, {
        ok: false,
        error: 'ورود دانش‌آموزان فقط از طریق پروفایل رسمی در سامانه مدار ریاضی امکان‌پذیر است.',
      });
    }
    const verifiedStudent = await consumePortalStudentSso(studentSso);
    if (!verifiedStudent || !verifiedStudent.room_id || !verifiedStudent.account_id) {
      recordJoinFailure(clientIp);
      return sendJson(res, 401, {
        ok: false,
        error: 'لینک ورود سریع منقضی شده یا نامعتبر است؛ لطفاً دوباره از پروفایل دانش‌آموز وارد شوید.',
      });
    }

    const roomId = sanitizeRoomId(verifiedStudent.room_id);
    const room = roomId ? rooms.get(roomId) : null;
    if (!room) {
      return sendJson(res, 403, {
        ok: false,
        error: 'در حال حاضر کلاس زنده برای کلاس شما فعال نیست. لطفاً منتظر ورود معلم بمانید.',
      });
    }

    await reconcileRoomWithLiveKit(room, true);
    const activeTeachers = Array.from(room.participants.values()).filter((p) => p.role === 'teacher').length;
    if (activeTeachers === 0 || room.roomControl.status === 'ended') {
      return sendJson(res, 403, {
        ok: false,
        error: 'در حال حاضر کلاس زنده برای کلاس شما فعال نیست. لطفاً منتظر ورود معلم بمانید.',
      });
    }
    if (room.roomControl.status === 'locked') {
      return sendJson(res, 403, { ok: false, error: 'ورود به کلاس توسط معلم قفل شده است.' });
    }

    const userKey = `student:${verifiedStudent.account_id}`;
    if (room.kickedUsers.has(userKey)) {
      return sendJson(res, 403, {
        ok: false,
        error: 'دسترسی شما به این جلسه توسط معلم مسدود شده است.',
      });
    }

    clearJoinFailures(clientIp);
    room.lastActivityAt = Date.now();
    const displayName = verifiedStudent.full_name || 'دانش‌آموز';
    const identity = makeParticipantIdentity('student', verifiedStudent.account_id);
    await evictExistingUserFromRoom(room, userKey, identity);

    room.participants.set(identity, {
      identity,
      userKey,
      name: displayName,
      role: 'student',
      canPublish: false,
      handRaised: false,
      handRaisedAt: null,
      joinedAt: Date.now(),
      lastSeenAt: Date.now(),
    });

    const lkToken = createLiveKitToken({
      roomId: room.roomId,
      identity,
      name: displayName,
      metadata: JSON.stringify({ role: 'student', name: displayName, roomId: room.roomId }),
      canPublish: false,
      canSubscribe: true,
      canPublishData: true,
      roomAdmin: false,
    });

    const sessionToken = signHs256Jwt(
      {
        typ: 'vc_session',
        role: 'student',
        accountId: verifiedStudent.account_id,
        userKey,
        roomId: room.roomId,
        identity,
        name: displayName,
        sessionEpoch: room.sessionEpoch,
        exp: Math.floor(Date.now() / 1000) + 6 * 3600,
      },
      LIVEKIT_API_SECRET
    );

    return sendJson(
      res,
      200,
      {
        ok: true,
        token: lkToken,
        sessionToken,
        wsUrl: LIVEKIT_WS_URL,
        roomId: room.roomId,
        roomName: room.roomId,
        roomTitle: room.title,
        role: 'student',
        identity,
        name: displayName,
        canPublish: false,
      },
      { 'Set-Cookie': buildSessionCookie(req, sessionToken, 6 * 3600) }
    );
  }

  if (req.method === 'POST' && pathname === '/api/resume') {
    const token = extractSessionToken(req, urlObj);
    if (!token) {
      return sendJson(res, 200, { ok: false });
    }
    const claims = verifyHs256Jwt(token, LIVEKIT_API_SECRET);
    if (!claims || claims.typ !== 'vc_session' || !claims.roomId || !claims.userKey || !claims.role) {
      return sendJson(res, 200, { ok: false }, { 'Set-Cookie': buildSessionCookie(req, '', 0) });
    }
    const room = rooms.get(claims.roomId);
    if (!room || room.roomControl.status === 'ended' || claims.sessionEpoch !== room.sessionEpoch) {
      return sendJson(res, 200, { ok: false, ended: true }, { 'Set-Cookie': buildSessionCookie(req, '', 0) });
    }
    if (claims.role === 'student' && room.kickedUsers.has(claims.userKey)) {
      return sendJson(
        res,
        403,
        { ok: false, error: 'دسترسی شما به این جلسه توسط معلم مسدود شده است.' },
        { 'Set-Cookie': buildSessionCookie(req, '', 0) }
      );
    }

    const prevParticipant = Array.from(room.participants.values()).find((p) => p.userKey === claims.userKey) || null;
    const isTeacherRole = claims.role === 'teacher';
    const userIdNum = isTeacherRole ? (claims.teacherId || 0) : (claims.accountId || 0);
    const identity = makeParticipantIdentity(isTeacherRole ? 'teacher' : 'student', userIdNum);
    const displayName = String(claims.name || (isTeacherRole ? 'معلم کلاس' : 'دانش‌آموز')).trim();
    const canPublish = isTeacherRole ? true : Boolean(prevParticipant?.canPublish);
    const handRaised = isTeacherRole ? false : Boolean(prevParticipant?.handRaised);
    const handRaisedAt = handRaised ? (prevParticipant?.handRaisedAt || Date.now()) : null;

    await evictExistingUserFromRoom(room, claims.userKey, identity);

    room.lastActivityAt = Date.now();
    room.participants.set(identity, {
      identity,
      userKey: claims.userKey,
      accountId: isTeacherRole ? null : (claims.accountId || null),
      name: displayName,
      role: isTeacherRole ? 'teacher' : 'student',
      canPublish,
      handRaised,
      handRaisedAt,
      joinedAt: Date.now(),
      lastSeenAt: Date.now(),
    });
    ensureRoomAttendanceLoaded(room).catch(() => {});

    const lkToken = createLiveKitToken({
      roomId: room.roomId,
      identity,
      name: displayName,
      metadata: JSON.stringify({ role: isTeacherRole ? 'teacher' : 'student', name: displayName, roomId: room.roomId }),
      canPublish,
      canSubscribe: true,
      canPublishData: true,
      roomAdmin: isTeacherRole,
    });

    const ttlSec = isTeacherRole ? 12 * 3600 : 6 * 3600;
    const sessionToken = signHs256Jwt(
      {
        typ: 'vc_session',
        role: isTeacherRole ? 'teacher' : 'student',
        ...(isTeacherRole ? { teacherId: userIdNum } : { accountId: userIdNum }),
        userKey: claims.userKey,
        roomId: room.roomId,
        identity,
        name: displayName,
        sessionEpoch: room.sessionEpoch,
        exp: Math.floor(Date.now() / 1000) + ttlSec,
      },
      LIVEKIT_API_SECRET
    );

    return sendJson(
      res,
      200,
      {
        ok: true,
        resumed: true,
        token: lkToken,
        sessionToken,
        wsUrl: LIVEKIT_WS_URL,
        roomId: room.roomId,
        roomName: room.roomId,
        roomTitle: room.title,
        role: isTeacherRole ? 'teacher' : 'student',
        identity,
        name: displayName,
        canPublish,
      },
      { 'Set-Cookie': buildSessionCookie(req, sessionToken, ttlSec) }
    );
  }

  if (req.method === 'POST' && pathname === '/api/hand') {
    const auth = authenticateRoomSession(req, res);
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const p = room.participants.get(claims.identity);
    if (!p) {
      return sendJson(res, 404, { ok: false, error: 'شرکت‌کننده در اتاق یافت نشد.' });
    }
    p.lastSeenAt = Date.now();
    const raised = typeof body.raised === 'boolean' ? body.raised : !p.handRaised;
    p.handRaised = raised;
    p.handRaisedAt = raised ? Date.now() : null;
    return sendJson(res, 200, {
      ok: true,
      identity: claims.identity,
      handRaised: p.handRaised,
      canPublish: Boolean(p.canPublish),
      state: getRoomStateSnapshot(room, claims.identity),
    });
  }

  if (req.method === 'POST' && pathname === '/api/leave') {
    const body = await readJsonBody(req).catch(() => ({}));
    const auth = authenticateRoomSession(req, res, { bodyToken: body.token || '', allowKickedState: true });
    if (!auth) return;
    const { claims, room } = auth;
    room.participants.delete(claims.identity);
    callLiveKitTwirp('RemoveParticipant', { room: room.roomId, identity: claims.identity }, room.roomId).catch(() => {});
    return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildSessionCookie(req, '', 0) });
  }

  if (req.method === 'POST' && pathname === '/api/teacher/permission') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const targetIdentity = String(body.identity || '').trim();
    if (!targetIdentity || !room.participants.has(targetIdentity)) {
      return sendJson(res, 404, { ok: false, error: 'شرکت‌کننده در این کلاس یافت نشد.' });
    }
    const target = room.participants.get(targetIdentity);
    if (target.role === 'teacher') {
      return sendJson(res, 400, { ok: false, error: 'تغییر دسترسی معلم مجاز نیست.' });
    }
    const canPublish = Boolean(typeof body.canPublish === 'boolean' ? body.canPublish : body.allow);
    target.canPublish = canPublish;
    target.handRaised = false;
    target.handRaisedAt = null;
    target.lastSeenAt = Date.now();

    const lk = await syncParticipantPermissionWithLiveKit(room, targetIdentity, canPublish);
    return sendJson(res, 200, {
      ok: true,
      identity: targetIdentity,
      canPublish,
      livekitSynced: lk.synced,
      livekitWarning: lk.warning,
      state: getRoomStateSnapshot(room, claims.identity),
    });
  }

  if (req.method === 'POST' && pathname === '/api/teacher/mute-selected') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const rawIds = Array.isArray(body.identities) ? body.identities : [];
    const canPublish = Boolean(body.canPublish === true);
    const uniqueIds = Array.from(new Set(rawIds.map((x) => String(x || '').trim()).filter(Boolean))).slice(0, 120);
    if (!uniqueIds.length) {
      return sendJson(res, 400, { ok: false, error: 'لطفاً حداقل یک دانش‌آموز را انتخاب کنید.' });
    }
    let updatedCount = 0;
    for (const targetId of uniqueIds) {
      const target = room.participants.get(targetId);
      if (!target || target.role === 'teacher') continue;
      target.canPublish = canPublish;
      target.handRaised = false;
      target.handRaisedAt = null;
      target.lastSeenAt = Date.now();
      await syncParticipantPermissionWithLiveKit(room, targetId, canPublish);
      updatedCount += 1;
    }
    return sendJson(res, 200, {
      ok: true,
      updatedCount,
      canPublish,
      state: getRoomStateSnapshot(room, claims.identity),
    });
  }

  if (req.method === 'POST' && pathname === '/api/teacher/mute-all') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;

    const mutedIdentities = new Set();
    for (const p of room.participants.values()) {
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
      const listed = await callLiveKitTwirp('ListParticipants', { room: room.roomId }, room.roomId);
      livekitSynced = true;
      const remoteList = Array.isArray(listed.participants) ? listed.participants : [];
      for (const rp of remoteList) {
        if (isTeacherLiveKitParticipant(room, rp)) continue;
        mutedIdentities.add(rp.identity);
        await callLiveKitTwirp(
          'UpdateParticipant',
          {
            room: room.roomId,
            identity: rp.identity,
            permission: {
              canSubscribe: true,
              canPublish: false,
              canPublishData: true,
            },
          },
          room.roomId
        );
        if (Array.isArray(rp.tracks)) {
          for (const tr of rp.tracks) {
            const isAudio = tr.type === 'AUDIO' || tr.type === 0;
            if (isAudio && tr.sid && !tr.muted) {
              await callLiveKitTwirp(
                'MutePublishedTrack',
                {
                  room: room.roomId,
                  identity: rp.identity,
                  trackSid: tr.sid,
                  muted: true,
                },
                room.roomId
              );
            }
          }
        }
      }
    } catch (err) {
      if (err && (err.status === 404 || err.code === 'not_found')) {
        livekitSynced = true;
      } else {
        console.error('LiveKit mute-all error:', err);
        livekitWarning = 'همگام‌سازی بی‌صدا کردن با سرور صوتی انجام نشد؛ لطفاً دوباره تلاش کنید.';
      }
    }

    return sendJson(res, 200, {
      ok: true,
      mutedCount: mutedIdentities.size,
      livekitSynced,
      livekitWarning,
      state: getRoomStateSnapshot(room, claims.identity),
    });
  }

  if (req.method === 'POST' && pathname === '/api/room/lock') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    room.roomControl.status = body.locked ? 'locked' : 'open';
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/room/end') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    room.roomControl.status = 'ended';
    room.roomControl.isRecording = false;
    room.roomControl.stageFileId = null;
    room.roomControl.docView = null;
    room.roomControl.stageAnnotations = { screen: [], doc: [] };
    room.roomControl.attendance = { loaded: false, entries: [] };
    room.roomControl.chatMessages = [];
    room.roomControl.activePoll = null;
    room.whiteboardState = {
      pages: [{ id: 1, bg: 'grid', strokes: [], objects: [] }],
      currentPage: 0,
      allowStudentDraw: false,
      version: (room.whiteboardState?.version || 1) + 1,
    };
    room.sessionEpoch += 1;

    const allIds = Array.from(room.participants.keys());
    room.participants.clear();
    for (const pid of allIds) {
      callLiveKitTwirp('RemoveParticipant', { room: room.roomId, identity: pid }, room.roomId).catch(() => {});
    }
    callLiveKitTwirp('DeleteRoom', { room: room.roomId }, room.roomId).catch(() => {});
    return sendJson(
      res,
      200,
      { ok: true, state: getRoomStateSnapshot(room, claims.identity) },
      { 'Set-Cookie': buildSessionCookie(req, '', 0) }
    );
  }

  if (req.method === 'POST' && pathname === '/api/room/kick') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const targetId = String(body.identity || '').trim();
    if (!targetId) return sendJson(res, 400, { ok: false, error: 'شناسه دانش‌آموز نامعتبر است.' });
    const target = room.participants.get(targetId);
    if (!target) {
      return sendJson(res, 404, { ok: false, error: 'دانش‌آموز مورد نظر در این کلاس یافت نشد.' });
    }
    if (target.role === 'teacher') {
      return sendJson(res, 400, { ok: false, error: 'امکان اخراج معلم وجود ندارد.' });
    }
    if (target.userKey) room.kickedUsers.add(target.userKey);
    room.kickedIdentities.add(targetId);
    room.participants.delete(targetId);
    callLiveKitTwirp('RemoveParticipant', { room: room.roomId, identity: targetId }, room.roomId).catch(() => {});
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/chat/send') {
    const auth = authenticateRoomSession(req, res);
    if (!auth) return;
    const { claims, room } = auth;
    const isTeacher = claims.role === 'teacher';
    const sender = room.participants.get(claims.identity);
    if (sender) sender.lastSeenAt = Date.now();
    if (!isTeacher && room.roomControl.chatLocked) {
      return sendJson(res, 403, { ok: false, error: 'چت کلاس توسط معلم بسته شده است.' });
    }
    const body = await readJsonBody(req);
    const text = String(body.text || '').trim().slice(0, 320);
    if (!text) return sendJson(res, 400, { ok: false, error: 'متن پیام نمی‌تواند خالی باشد.' });
    const msg = {
      id: crypto.randomBytes(4).toString('hex'),
      senderName: sender ? sender.name : claims.name || 'معلم',
      role: isTeacher ? 'teacher' : 'student',
      text,
      time: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
    };
    room.roomControl.chatMessages.push(msg);
    if (room.roomControl.chatMessages.length > 100) room.roomControl.chatMessages.shift();
    return sendJson(res, 200, { ok: true, message: msg, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/chat/lock') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    room.roomControl.chatLocked = Boolean(body.locked);
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/chat/clear') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    room.roomControl.chatMessages = [];
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/poll/create') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const question = String(body.question || '').trim().slice(0, 180);
    const rawOpts = Array.isArray(body.options) ? body.options.map((x) => String(x || '').trim().slice(0, 80)).filter(Boolean) : [];
    if (!question || rawOpts.length < 2) {
      return sendJson(res, 400, { ok: false, error: 'لطفاً متن سوال و حداقل ۲ گزینه وارد کنید.' });
    }
    room.roomControl.activePoll = {
      id: crypto.randomBytes(4).toString('hex'),
      question,
      isOpen: true,
      options: rawOpts.slice(0, 6).map((text) => ({ text, voters: [] })),
    };
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/poll/vote') {
    const auth = authenticateRoomSession(req, res);
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const optIdx = Number(body.optionIndex);
    const poll = room.roomControl.activePoll;
    if (!poll || !poll.isOpen) return sendJson(res, 400, { ok: false, error: 'نظرسنجی فعالی باز نیست.' });
    if (!Number.isInteger(optIdx) || optIdx < 0 || optIdx >= poll.options.length) {
      return sendJson(res, 400, { ok: false, error: 'گزینه انتخابی نامعتبر است.' });
    }
    const voterKey = claims.userKey || claims.identity;
    const p = room.participants.get(claims.identity);
    if (p) p.lastSeenAt = Date.now();
    for (const o of poll.options) {
      o.voters = o.voters.filter((v) => v !== voterKey && v !== claims.identity);
    }
    poll.options[optIdx].voters.push(claims.identity);
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/poll/close') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    if (body.clear) room.roomControl.activePoll = null;
    else if (room.roomControl.activePoll) room.roomControl.activePoll.isOpen = false;
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/recording/status') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    room.roomControl.isRecording = Boolean(body.isRecording);
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/files/upload') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;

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
    const roomUploadDir = getRoomUploadDir(room.roomId);
    const storedPath = path.join(roomUploadDir, storedName);
    fs.writeFileSync(storedPath, buf);
    const previewRes = await convertOfficeToPreview(storedPath, roomUploadDir, id);
    const previewStoredName = previewRes ? previewRes.storedName : null;
    const fileExt = path.extname(storedName).toLowerCase();
    const isPdfSrc = fileExt === '.pdf' || (previewRes && previewRes.previewType === 'pdf');
    const pdfPathForSlides = fileExt === '.pdf'
      ? storedPath
      : (previewRes && previewRes.previewType === 'pdf' && previewStoredName ? path.join(roomUploadDir, previewStoredName) : null);
    const slideStoredNames = isPdfSrc && pdfPathForSlides
      ? await renderPdfToSlideImages(pdfPathForSlides, roomUploadDir, id, 1, 12, 25000)
      : [];
    const fileItem = {
      id,
      name: rawName,
      storedName,
      previewStoredName,
      previewType: previewRes ? previewRes.previewType : null,
      previewUrl: previewStoredName ? `/uploads/${room.roomId}/${previewStoredName}` : null,
      slideStoredNames,
      slideUrls: slideStoredNames.map((n) => `/uploads/${room.roomId}/${n}`),
      size: buf.length,
      mime: contentType,
      kind,
      url: `/uploads/${room.roomId}/${storedName}`,
      createdAt: Date.now(),
    };
    room.roomControl.sharedFiles.push(fileItem);
    // Progressive background conversion for pages 13..120 so large textbooks open in ~2s
    if (isPdfSrc && pdfPathForSlides && slideStoredNames.length >= 12) {
      (async () => {
        try {
          let prevCount = fileItem.slideStoredNames.length;
          for (let startP = 13; startP <= 120; startP += 16) {
            if (!room.roomControl.sharedFiles.some((f) => f.id === id)) break;
            const endP = Math.min(120, startP + 15);
            const allNames = await renderPdfToSlideImages(pdfPathForSlides, roomUploadDir, id, startP, endP, 35000);
            if (allNames.length <= prevCount) break;
            fileItem.slideStoredNames = allNames;
            fileItem.slideUrls = allNames.map((n) => `/uploads/${room.roomId}/${n}`);
            prevCount = allNames.length;
            if (allNames.length < endP) break;
          }
        } catch {}
      })();
    }
    if (room.roomControl.sharedFiles.length > 50) {
      const removed = room.roomControl.sharedFiles.shift();
      if (removed) {
        try { fs.unlinkSync(path.join(roomUploadDir, removed.storedName)); } catch {}
        if (removed.previewStoredName) {
          try { fs.unlinkSync(path.join(roomUploadDir, removed.previewStoredName)); } catch {}
        }
        if (Array.isArray(removed.slideStoredNames)) {
          for (const sn of removed.slideStoredNames) {
            try { fs.unlinkSync(path.join(roomUploadDir, sn)); } catch {}
          }
        }
      }
    }
    return sendJson(res, 200, { ok: true, file: fileItem, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/files/delete') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const id = String(body.id || '').trim();
    const idx = room.roomControl.sharedFiles.findIndex((f) => f.id === id);
    if (idx >= 0) {
      const [removed] = room.roomControl.sharedFiles.splice(idx, 1);
      const roomDir = getRoomUploadDir(room.roomId);
      try { fs.unlinkSync(path.join(roomDir, removed.storedName)); } catch {}
      if (removed.previewStoredName) {
        try { fs.unlinkSync(path.join(roomDir, removed.previewStoredName)); } catch {}
      }
      if (Array.isArray(removed.slideStoredNames)) {
        for (const sn of removed.slideStoredNames) {
          try { fs.unlinkSync(path.join(roomDir, sn)); } catch {}
        }
      }
      if (room.roomControl.stageFileId === id) {
        room.roomControl.stageFileId = null;
        room.roomControl.docView = null;
      }
    }
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'POST' && pathname === '/api/files/stage') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const id = body.id ? String(body.id).trim() : null;
    if (id && !room.roomControl.sharedFiles.some((f) => f.id === id)) {
      return sendJson(res, 404, { ok: false, error: 'فایل مورد نظر یافت نشد.' });
    }
    const prevStageId = room.roomControl.stageFileId;
    room.roomControl.stageFileId = id;
    if (prevStageId !== id) {
      room.roomControl.stageAnnotations.doc = [];
      room.roomControl.docView = id ? { fileId: id, page: 1, totalPages: 1, zoom: 1, scrollRatio: 0, updatedAt: Date.now() } : null;
    }
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'GET' && pathname === '/api/teacher/attendance') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    await ensureRoomAttendanceLoaded(auth.room);
    return sendJson(res, 200, { ok: true, ...buildAttendancePayload(auth.room) });
  }

  if (req.method === 'POST' && pathname === '/api/teacher/attendance') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const body = await readJsonBody(req);
    await ensureRoomAttendanceLoaded(auth.room);
    const key = String(body.key || '').trim();
    const allowedStatuses = new Set(['present', 'absent', 'late', 'excused']);
    const status = allowedStatuses.has(body.status) ? body.status : null;
    const entry = auth.room.roomControl.attendance.entries.find((e) => e.key === key);
    if (!entry) return sendJson(res, 404, { ok: false, error: 'دانش‌آموز در لیست حضور و غیاب یافت نشد.' });
    if (status) {
      entry.status = status;
      entry.manual = true;
    }
    if (body.note !== undefined) {
      entry.note = String(body.note || '').trim().slice(0, 120);
    }
    return sendJson(res, 200, { ok: true, ...buildAttendancePayload(auth.room) });
  }

  if (req.method === 'GET' && pathname === '/api/teacher/attendance/export') {
    const auth = authenticateRoomSession(req, res, { urlObj, requireTeacher: true });
    if (!auth) return;
    await ensureRoomAttendanceLoaded(auth.room);
    const payload = buildAttendancePayload(auth.room);
    const statusFa = { present: 'حاضر', absent: 'غایب', late: 'تأخیر', excused: 'غیبت موجه' };
    const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = ['ردیف,نام دانش‌آموز,وضعیت,ساعت ورود,یادداشت'];
    payload.entries.forEach((e, idx) => {
      const timeStr = e.firstJoinedAt ? new Date(e.firstJoinedAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '—';
      lines.push([idx + 1, e.name, statusFa[e.status] || e.status, timeStr, e.note || ''].map(csvCell).join(','));
    });
    const csvBuf = Buffer.from('\uFEFF' + lines.join('\r\n'), 'utf8');
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="attendance-${auth.room.roomId}.csv"`,
      'Content-Length': csvBuf.length,
    });
    res.end(csvBuf);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/files/doc-view') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const fileId = body.fileId ? String(body.fileId).trim() : room.roomControl.stageFileId;
    if (!fileId || fileId !== room.roomControl.stageFileId) {
      return sendJson(res, 200, { ok: true, docView: room.roomControl.docView || null });
    }
    const prev = room.roomControl.docView && room.roomControl.docView.fileId === fileId
      ? room.roomControl.docView
      : { fileId, page: 1, totalPages: 1, zoom: 1, scrollRatio: 0 };
    const totalPages = Math.max(1, Math.min(500, Math.round(clampNum(body.totalPages, 1, 500, prev.totalPages || 1))));
    const page = Math.max(1, Math.min(totalPages, Math.round(clampNum(body.page, 1, totalPages, prev.page || 1))));
    const zoom = Number(clampNum(body.zoom, 0.5, 2.5, prev.zoom || 1).toFixed(2));
    const scrollRatio = Number(clampNum(body.scrollRatio, 0, 1, prev.scrollRatio || 0).toFixed(4));
    room.roomControl.docView = { fileId, page, totalPages, zoom, scrollRatio, updatedAt: Date.now() };
    return sendJson(res, 200, { ok: true, docView: room.roomControl.docView });
  }

  if (req.method === 'POST' && pathname === '/api/stage/annotation') {
    const auth = authenticateRoomSession(req, res, { requireTeacher: true });
    if (!auth) return;
    const { claims, room } = auth;
    const body = await readJsonBody(req);
    const surface = body.surface === 'screen' ? 'screen' : body.surface === 'doc' ? 'doc' : null;
    if (!surface) {
      return sendJson(res, 400, { ok: false, error: 'بخش حاشیه‌نویسی نامعتبر است.' });
    }
    if (!room.roomControl.stageAnnotations) {
      room.roomControl.stageAnnotations = { screen: [], doc: [] };
    }
    const list = room.roomControl.stageAnnotations[surface];
    const op = String(body.op || '').trim();
    if (op === 'clear') {
      room.roomControl.stageAnnotations[surface] = [];
    } else if (op === 'undo') {
      const sid = String(body.strokeId || '').trim();
      if (sid) {
        const idx = list.findIndex((s) => s.id === sid);
        if (idx >= 0) list.splice(idx, 1);
      } else {
        list.pop();
      }
    } else if (op === 'add' && body.stroke && Array.isArray(body.stroke.points)) {
      const pts = body.stroke.points
        .slice(0, 600)
        .map((pt) => ({
          x: Math.max(0, Math.min(1, Number(pt?.x) || 0)),
          y: Math.max(0, Math.min(1, Number(pt?.y) || 0)),
        }));
      if (pts.length) {
        list.push({
          id: String(body.stroke.id || crypto.randomBytes(4).toString('hex')).slice(0, 32),
          tool: body.stroke.tool === 'highlighter' ? 'highlighter' : 'pen',
          color: String(body.stroke.color || '#ef4444').slice(0, 24),
          size: Number(body.stroke.size) || 3.5,
          points: pts,
        });
        if (list.length > 400) list.shift();
      }
    }
    room.lastActivityAt = Date.now();
    return sendJson(res, 200, { ok: true, state: getRoomStateSnapshot(room, claims.identity) });
  }

  if (req.method === 'GET' && pathname === '/api/whiteboard/state') {
    const auth = authenticateRoomSession(req, res);
    if (!auth) return;
    return sendJson(res, 200, { ok: true, whiteboard: auth.room.whiteboardState });
  }

  if (req.method === 'POST' && pathname === '/api/whiteboard/op') {
    const auth = authenticateRoomSession(req, res);
    if (!auth) return;
    const { claims, room } = auth;
    const isTeacher = claims.role === 'teacher';
    const body = await readJsonBody(req);
    const op = body.op;
    if (!op || typeof op !== 'object') {
      return sendJson(res, 400, { ok: false, error: 'عملیات تخته نامعتبر است.' });
    }
    const wb = room.whiteboardState;
    const teacherOnlyTypes = new Set([
      'clear',
      'page_add',
      'page_switch',
      'bg_change',
      'lock_toggle',
      'obj_add',
      'obj_update',
      'obj_remove',
      'obj_clear',
    ]);
    if (!isTeacher && (teacherOnlyTypes.has(op.type) || !wb.allowStudentDraw)) {
      return sendJson(res, 403, { ok: false, error: 'فقط معلم اجازه تغییر این بخش از تخته را دارد.' });
    }

    const rawPageIdx = Number(toAsciiDigits(op.pageIndex ?? wb.currentPage));
    const safePageIdx = Number.isFinite(rawPageIdx) ? rawPageIdx : wb.currentPage;
    const pageIdx = Math.max(0, Math.min(wb.pages.length - 1, Math.trunc(safePageIdx)));
    const page = wb.pages[pageIdx];
    if (!Array.isArray(page.objects)) page.objects = [];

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
      page.objects = [];
    } else if (op.type === 'bg_change' && typeof op.bg === 'string') {
      page.bg = op.bg;
    } else if (op.type === 'page_add') {
      if (wb.pages.length < 20) {
        wb.pages.push({ id: wb.pages.length + 1, bg: page.bg || 'grid', strokes: [], objects: [] });
        wb.currentPage = wb.pages.length - 1;
      }
    } else if (op.type === 'page_switch') {
      wb.currentPage = pageIdx;
    } else if (op.type === 'lock_toggle') {
      wb.allowStudentDraw = Boolean(op.allowStudentDraw);
    } else if (op.type === 'obj_add' && op.obj && typeof op.obj === 'object') {
      const safeObj = sanitizeWbObject(op.obj);
      if (safeObj && !page.objects.some((o) => o.id === safeObj.id)) {
        if (page.objects.length >= 30) page.objects.shift();
        page.objects.push(safeObj);
      }
    } else if (op.type === 'obj_update' && op.id && op.patch && typeof op.patch === 'object') {
      const targetId = String(op.id).trim().slice(0, 48);
      const target = page.objects.find((o) => o.id === targetId);
      if (target) {
        applyWbObjectPatch(target, op.patch);
      }
    } else if (op.type === 'obj_remove' && op.id) {
      const targetId = String(op.id).trim().slice(0, 48);
      page.objects = page.objects.filter((o) => o.id !== targetId);
    } else if (op.type === 'obj_clear') {
      page.objects = [];
    }
    wb.version += 1;
    return sendJson(res, 200, {
      ok: true,
      version: wb.version,
      currentPage: wb.currentPage,
      allowStudentDraw: wb.allowStudentDraw,
    });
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
    const auth = authenticateRoomSession(req, res, { urlObj });
    if (!auth) return;
    const { claims, room } = auth;

    const relUpload = urlObj.pathname.slice('/uploads/'.length);
    const segments = relUpload.split('/').filter(Boolean);
    if (segments.length !== 2) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('فایل یافت نشد.');
      return;
    }
    const reqRoomId = sanitizeRoomId(segments[0]);
    const safeName = path.basename(segments[1]);
    if (!reqRoomId || reqRoomId !== claims.roomId) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('دسترسی به فایل‌های کلاس دیگر مجاز نیست.');
      return;
    }

    const fullUpload = path.join(getRoomUploadDir(reqRoomId), safeName);
    if (!fs.existsSync(fullUpload)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('فایل یافت نشد.');
      return;
    }
    const ext = path.extname(safeName).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const stat = fs.statSync(fullUpload);
    const meta = room.roomControl.sharedFiles.find((f) => f.storedName === safeName);
    const isGeneratedPreview = room.roomControl.sharedFiles.some((f) => f.previewStoredName === safeName);
    const SAFE_INLINE_EXTS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.webm', '.mp4', '.mp3', '.m4a', '.ogg', '.wav', '.txt']);
    const allowInline = SAFE_INLINE_EXTS.has(ext) || (ext === '.html' && isGeneratedPreview);
    const download = urlObj.searchParams.get('download') === '1' || !allowInline;
    const dispName = encodeURIComponent(meta ? meta.name : safeName);
    const baseHeaders = {
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    };
    if (isGeneratedPreview && ext === '.html') {
      baseHeaders['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; img-src data:;";
    }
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
    res.writeHead(204, { 'Cache-Control': 'public, max-age=86400' });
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
  console.log(`voice-class-test listening on http://${HOST}:${PORT} (multi-room isolated, livekitWs=${LIVEKIT_WS_URL}, livekitHttp=${LIVEKIT_HTTP_URL})`);
});
