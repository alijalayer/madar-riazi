const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');
const { db, UPLOADS_DIR, getOrCreateSecret } = require('./db');
const { normalizeNationalId, hashNationalId, encryptNationalId, decryptNationalId, maskNationalId, hashPassword, verifyPassword, toLatinDigits } = require('./rosters_data');
const { CHAPTERS_CATALOG } = require('./curriculum_data');
const { QUESTION_BANKS } = require('./question_banks');

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '0.0.0.0';
const TEACHER_PASSCODE = String(process.env.TEACHER_PASSCODE || '1234');
const SECRET = getOrCreateSecret();
const VOICE_INTERNAL_SECRET = process.env.VOICE_INTERNAL_SECRET
  ? String(process.env.VOICE_INTERNAL_SECRET)
  : crypto.createHmac('sha256', TEACHER_PASSCODE).update('madar-voice-bridge-v1').digest('hex');

function isValidInternalSecret(req) {
  const remoteIp = String(req.socket?.remoteAddress || '');
  const isLocal = remoteIp === '127.0.0.1' || remoteIp === '::1' || remoteIp === '::ffff:127.0.0.1';
  if (!isLocal) return false;
  const provided = String(req.headers['x-internal-secret'] || '').trim();
  if (!provided || provided.length !== VOICE_INTERNAL_SECRET.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided, 'utf8'), Buffer.from(VOICE_INTERNAL_SECRET, 'utf8'));
}

function makeLiveRoomPrefix(schoolSlug, classCode) {
  const s = String(schoolSlug || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  const c = String(classCode || 'all').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  return `room-${s}-${c || 'all'}-t`;
}

function makeLiveRoomId(schoolSlug, classCode, teacherId) {
  const tId = Number(teacherId);
  return `${makeLiveRoomPrefix(schoolSlug, classCode)}${Number.isInteger(tId) && tId > 0 ? tId : 0}`;
}

function resolveTeacherLiveRooms(teacherRow) {
  if (!teacherRow) return [];
  let allowedSlugs = null;
  if (!teacherRow.is_super_admin) {
    let slugs = [];
    try { slugs = JSON.parse(teacherRow.school_slugs_json || '[]'); } catch {}
    allowedSlugs = new Set(slugs.map((s) => String(s || '').trim()).filter(Boolean));
  }
  const allSchools = db.prepare('SELECT id, slug, name, short_name FROM schools ORDER BY id ASC').all();
  const schools = allowedSlugs ? allSchools.filter((sc) => allowedSlugs.has(sc.slug)) : allSchools;
  const rooms = [];
  for (const sc of schools) {
    const classRows = db
      .prepare(
        `SELECT class_code FROM student_accounts WHERE school_id = ?
         UNION
         SELECT class_code FROM sessions WHERE school_id = ?
         ORDER BY class_code ASC`
      )
      .all(sc.id, sc.id);
    for (const row of classRows) {
      const cc = String(row.class_code || '').trim();
      if (!cc) continue;
      const schoolTitle = sc.short_name || sc.name;
      rooms.push({
        roomId: makeLiveRoomId(sc.slug, cc, teacherRow.id),
        roomTitle: `${schoolTitle} — کلاس ${cc}`,
        schoolSlug: sc.slug,
        schoolName: schoolTitle,
        classCode: cc,
      });
    }
  }
  return rooms;
}
const liveSsoTokens = new Map();
function pruneLiveSsoTokens() {
  const now = Date.now();
  for (const [k, v] of liveSsoTokens.entries()) {
    if (!v || v.exp < now) liveSsoTokens.delete(k);
  }
}
const studentLiveSsoTokens = new Map();
function pruneStudentLiveSsoTokens() {
  const now = Date.now();
  for (const [k, v] of studentLiveSsoTokens.entries()) {
    if (!v || v.exp < now) studentLiveSsoTokens.delete(k);
  }
}
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_JSON_BYTES = 256 * 1024;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const TEACHER_CONTACT = { name: 'جلایری', phone: '09032037807' };
const TEACHER_HELP_TEXT = 'در صورت بروز مشکل با معلم خود تماس بگیرید.';
const BLOCKED_STUDENT_PHONES = new Set(['09032037807', '09158817807']);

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
      return 'حجم فایل ارسالی بیش از حد مجاز است.';
    default:
      return 'خطای داخلی سرور رخ داد؛ لطفاً دوباره تلاش کنید.';
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.webm': 'audio/webm',
  '.mp4': 'audio/mp4',
  '.m4a': 'audio/mp4',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), geolocation=()',
};

// Brute-force protection: max 5 failed login attempts per 15 minutes per IP+scope
const LOGIN_FAILURES = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 25;

function getClientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(key) {
  const now = Date.now();
  const entry = LOGIN_FAILURES.get(key);
  if (!entry) return { blocked: false };
  if (now - entry.firstAt > RATE_WINDOW_MS) {
    LOGIN_FAILURES.delete(key);
    return { blocked: false };
  }
  if (entry.count >= RATE_MAX_ATTEMPTS) {
    const mins = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - entry.firstAt)) / 60000));
    return { blocked: true, mins };
  }
  return { blocked: false };
}

function recordLoginFailure(key) {
  const now = Date.now();
  const entry = LOGIN_FAILURES.get(key);
  if (!entry || now - entry.firstAt > RATE_WINDOW_MS) {
    LOGIN_FAILURES.set(key, { count: 1, firstAt: now });
  } else {
    entry.count++;
  }
}

function clearLoginFailures(key) {
  LOGIN_FAILURES.delete(key);
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
    ...SECURITY_HEADERS,
    ...extraHeaders,
  });
  res.end(body);
}

function sendText(res, status, text, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    ...SECURITY_HEADERS,
  });
  res.end(text);
}

function serveStatic(res, filePath) {
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    return sendText(res, 403, 'دسترسی مجاز نیست.');
  }
  fs.readFile(resolved, (err, content) => {
    if (err) {
      return sendText(res, 404, 'صفحه یا فایل درخواستی یافت نشد.');
    }
    const ext = path.extname(resolved).toLowerCase();
    const isFont = ext === '.woff2' || ext === '.ttf';
    const headers = {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': isFont
        ? 'public, max-age=31536000, immutable'
        : 'no-cache, no-store, must-revalidate',
    };
    if (!isFont) {
      headers.Pragma = 'no-cache';
      headers.Expires = '0';
    }
    res.writeHead(200, headers);
    res.end(content);
  });
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const result = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

function signPayload(payloadStr) {
  const b64 = Buffer.from(payloadStr, 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(b64).digest('base64url');
  return `${b64}.${sig}`;
}

function verifySignedToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expected = crypto.createHmac('sha256', SECRET).update(b64).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function toAsciiDigits(str) {
  return String(str || '')
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

function normalizePersianText(str) {
  return String(str || '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ')
    .trim();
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

function parseStudentImportLines(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const names = [];
  for (const line of lines) {
    if (/^first_name\s*,/i.test(line)) continue;
    if (line.includes(',')) {
      const cols = line.split(',').map((c) => normalizePersianText(c));
      if (cols.length >= 2 && cols[0] && cols[1]) {
        names.push(`${cols[0]} ${cols[1]}`);
        continue;
      }
    }
    const clean = normalizePersianText(line);
    if (clean) names.push(clean);
  }
  return names;
}

function readBodyBuffer(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on('data', (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        reject(
          Object.assign(new Error('حجم فایل ارسالی بیش از حد مجاز است.'), {
            statusCode: 413,
            publicError: true,
          })
        );
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!settled) {
        settled = true;
        resolve(Buffer.concat(chunks));
      }
    });
    req.on('error', (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });
  });
}

async function readJsonBody(req) {
  const buf = await readBodyBuffer(req, MAX_JSON_BYTES);
  if (buf.length === 0) return {};
  try {
    const parsed = JSON.parse(buf.toString('utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw Object.assign(new Error('قالب اطلاعات ارسالی نامعتبر است.'), {
        statusCode: 400,
        publicError: true,
      });
    }
    return parsed;
  } catch (err) {
    if (err && err.publicError) throw err;
    throw Object.assign(new Error('قالب اطلاعات ارسالی نامعتبر است؛ لطفاً دوباره تلاش کنید.'), {
      statusCode: 400,
      publicError: true,
    });
  }
}

function detectFileType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: '.png', mime: 'image/png' };
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  if (buf.subarray(0, 4).toString('ascii') === '%PDF') {
    return { ext: '.pdf', mime: 'application/pdf' };
  }
  return null;
}

function isHeicBuffer(buf) {
  if (!buf || buf.length < 12) return false;
  if (buf.subarray(4, 8).toString('ascii') !== 'ftyp') return false;
  const brand = buf.subarray(8, 12).toString('ascii').toLowerCase();
  if (['heic', 'heix', 'mif1', 'msf1', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs'].includes(brand)) {
    return true;
  }
  const compat = buf.subarray(12, Math.min(buf.length, 64)).toString('ascii').toLowerCase();
  return /heic|heix|mif1|hevc/.test(compat);
}

function detectAudioType(buf) {
  if (!buf || buf.length < 4) return null;
  if (buf.subarray(0, 4).toString('ascii') === 'OggS') {
    return { ext: '.ogg', mime: 'audio/ogg' };
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return { ext: '.webm', mime: 'audio/webm' };
  }
  if (buf.length >= 8 && buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    return { ext: '.m4a', mime: 'audio/mp4' };
  }
  if (
    buf.subarray(0, 3).toString('ascii') === 'ID3' ||
    (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
  ) {
    return { ext: '.mp3', mime: 'audio/mpeg' };
  }
  return null;
}

function extractUploadedFile(req, buf) {
  const contentType = String(req.headers['content-type'] || '');
  const boundaryMatch = contentType.match(/multipart\/form-data[^;]*;\s*boundary=([^\s;]+)/i);
  if (!boundaryMatch) {
    return { fileBuf: buf, originalName: '', partContentType: contentType };
  }
  const boundary = boundaryMatch[1].replace(/^"|"$/g, '');
  const marker = Buffer.from(`--${boundary}`);
  let pos = buf.indexOf(marker);
  while (pos !== -1) {
    const partStart = pos + marker.length;
    if (buf.subarray(partStart, partStart + 2).toString('ascii') === '--') break;
    const headerStart =
      buf[partStart] === 0x0d && buf[partStart + 1] === 0x0a ? partStart + 2 : partStart + 1;
    const headerEnd = buf.indexOf(Buffer.from('\r\n\r\n'), headerStart);
    if (headerEnd === -1) break;
    const headersStr = buf.subarray(headerStart, headerEnd).toString('utf8');
    const dataStart = headerEnd + 4;
    const nextPos = buf.indexOf(marker, dataStart);
    if (nextPos === -1) break;
    let dataEnd = nextPos;
    if (buf[dataEnd - 2] === 0x0d && buf[dataEnd - 1] === 0x0a) dataEnd -= 2;
    else if (buf[dataEnd - 1] === 0x0a) dataEnd -= 1;

    if (/filename="/i.test(headersStr)) {
      const fnMatch = headersStr.match(/filename="([^"]*)"/i);
      const ctMatch = headersStr.match(/content-type:\s*([^\r\n;]+)/i);
      return {
        fileBuf: buf.subarray(dataStart, dataEnd),
        originalName: fnMatch ? path.basename(fnMatch[1]).slice(0, 120) : '',
        partContentType: ctMatch ? ctMatch[1].trim().toLowerCase() : '',
      };
    }
    pos = nextPos;
  }
  return { fileBuf: buf, originalName: '', partContentType: '' };
}

function isTeacherAuthenticated(req) {
  const cookies = parseCookies(req);
  const data = verifySignedToken(cookies.teacher_auth);
  return Boolean(data && data.role === 'teacher' && data.exp > Date.now());
}

function getAuthenticatedStudent(req, fallbackToken = '') {
  const cookies = parseCookies(req);
  const rawHeaderToken = req.headers['x-student-token'];
  const headerToken = typeof rawHeaderToken === 'string' ? rawHeaderToken.trim() : '';
  const queryToken = typeof fallbackToken === 'string' ? fallbackToken.trim() : '';
  const token = headerToken || cookies.student_token || cookies.student_session || queryToken;
  const data = verifySignedToken(token);
  if (!data || !data.studentId || !data.sessionId) return null;
  const student = db
    .prepare('SELECT * FROM students WHERE id = ? AND session_id = ?')
    .get(data.studentId, data.sessionId);
  if (!student) return null;
  if (data.accountId && student.account_id && Number(data.accountId) === Number(student.account_id)) {
    return student;
  }
  if (data.deviceToken && student.device_token === data.deviceToken) {
    return student;
  }
  if (
    student.submitted_at &&
    data.submittedAccess &&
    student.access_code &&
    data.accessCode === student.access_code
  ) {
    return student;
  }
  return null;
}

function isTimerExpired(session, student) {
  if ((session.mode || 'practice') !== 'exam') {
    return false;
  }
  if (!session.duration_minutes || session.duration_minutes <= 0 || !student.entered_at) {
    return false;
  }
  const enteredMs = Date.parse(student.entered_at);
  const deadlineMs = enteredMs + session.duration_minutes * 60 * 1000;
  return Date.now() > deadlineMs;
}

function getRemainingSeconds(session, student) {
  if (!session.duration_minutes || session.duration_minutes <= 0 || !student.entered_at) {
    return null;
  }
  const enteredMs = Date.parse(student.entered_at);
  const deadlineMs = enteredMs + session.duration_minutes * 60 * 1000;
  return Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
}

function getDeadlineIso(session, student) {
  if (!session.duration_minutes || session.duration_minutes <= 0 || !student.entered_at) {
    return null;
  }
  const enteredMs = Date.parse(student.entered_at);
  return new Date(enteredMs + session.duration_minutes * 60 * 1000).toISOString();
}

function getStudentUploadsList(studentId, urlPrefix = '/api/student/uploads/') {
  const rows = db
    .prepare(
      `SELECT id, question_id, file_path, file_size_bytes, mime_type, original_name, created_at
       FROM student_uploads
       WHERE student_id = ?
       ORDER BY id ASC`
    )
    .all(studentId);

  const seenPaths = new Set(rows.map((r) => r.file_path));
  const legacyRows = db
    .prepare(
      `SELECT question_id, file_path, file_size_bytes, updated_at
       FROM answers
       WHERE student_id = ? AND file_path IS NOT NULL AND file_path != ''
       ORDER BY id ASC`
    )
    .all(studentId);

  const combined = rows.map((u) => ({
    id: u.id,
    question_id: u.question_id,
    file_path: u.file_path,
    file_url: `${urlPrefix}${encodeURIComponent(u.file_path)}`,
    file_size_bytes: u.file_size_bytes || 0,
    mime_type: u.mime_type || MIME_TYPES[path.extname(u.file_path).toLowerCase()] || '',
    original_name: u.original_name || '',
    is_pdf: u.file_path.toLowerCase().endsWith('.pdf'),
    created_at: u.created_at,
  }));

  for (const lr of legacyRows) {
    if (!seenPaths.has(lr.file_path)) {
      combined.push({
        id: null,
        question_id: lr.question_id,
        file_path: lr.file_path,
        file_url: `${urlPrefix}${encodeURIComponent(lr.file_path)}`,
        file_size_bytes: lr.file_size_bytes || 0,
        mime_type: MIME_TYPES[path.extname(lr.file_path).toLowerCase()] || '',
        original_name: '',
        is_pdf: lr.file_path.toLowerCase().endsWith('.pdf'),
        created_at: lr.updated_at,
      });
    }
  }
  return combined;
}

function parseLessonNotes(raw) {
  if (raw === null || raw === undefined) return '';
  if (typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed !== null && typeof parsed === 'object') return parsed;
    return raw;
  } catch {
    return raw;
  }
}

function parseDiagramJson(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function generateFourDigitCode() {
  return String(crypto.randomInt(1000, 10000));
}

function ensureStudentAccessCode(student) {
  if (student.access_code && /^\d{4}$/.test(String(student.access_code))) {
    return student.access_code;
  }
  const code = generateFourDigitCode();
  db.prepare('UPDATE students SET access_code = ? WHERE id = ?').run(code, student.id);
  student.access_code = code;
  return code;
}

function computeStudentMcqStats(sessionId, studentId) {
  const qs = db
    .prepare(
      `SELECT id, correct_option FROM questions
       WHERE session_id = ? AND type = 'mcq' AND correct_option IS NOT NULL
         AND (target_student_id IS NULL OR target_student_id = ?)`
    )
    .all(sessionId, studentId);
  const ans = db
    .prepare('SELECT question_id, selected_option FROM answers WHERE student_id = ?')
    .all(studentId);
  const ansMap = new Map(ans.map((a) => [a.question_id, a.selected_option]));
  let mcqCorrect = 0;
  for (const q of qs) {
    const sel = ansMap.get(q.id);
    if (sel !== null && sel !== undefined && sel === q.correct_option) {
      mcqCorrect++;
    }
  }
  return { mcq_correct: mcqCorrect, mcq_total: qs.length };
}

function formatSessionForTeacher(s) {
  if (!s) return null;
  return {
    ...s,
    mode: s.mode || 'practice',
    lesson_notes: parseLessonNotes(s.lesson_notes),
    lesson_notes_raw: s.lesson_notes || '',
    lesson_audio_url: s.lesson_audio_url || '',
  };
}

function formatQuestionForTeacher(q) {
  return {
    ...q,
    options: JSON.parse(q.options_json || '[]'),
    hint: q.hint || '',
    diagram: parseDiagramJson(q.diagram_json),
  };
}

function formatStudentProfile(student, session) {
  return {
    id: student.id,
    full_name: student.full_name,
    phone: student.phone || '',
    class_code: session ? session.class_code : '',
    access_code: student.access_code || '',
    entered_at: student.entered_at || null,
    submitted_at: student.submitted_at || null,
    descriptive_score: student.descriptive_score ?? null,
    descriptive_max: student.descriptive_max ?? 20,
    teacher_feedback: student.teacher_feedback || '',
    neatness_badge: student.neatness_badge ? 1 : 0,
    graded_at: student.graded_at || null,
  };
}

function formatSessionForStudent(session, student) {
  if (!session) return null;
  const sessionMode = session.mode || 'practice';
  return {
    id: session.id,
    class_code: session.class_code,
    title: session.title,
    description: session.description,
    mode: sessionMode,
    lesson_notes: parseLessonNotes(session.lesson_notes),
    lesson_audio_url: session.lesson_audio_url || '',
    duration_minutes: session.duration_minutes,
    remaining_seconds: student ? getRemainingSeconds(session, student) : null,
    deadline_at: student ? getDeadlineIso(session, student) : null,
  };
}

function getStudentWorkspacePayload(session, student) {
  const sessionMode = session.mode || 'practice';
  const questions = db
    .prepare(
      `SELECT * FROM questions
       WHERE session_id = ? AND (target_student_id IS NULL OR target_student_id = ?)
       ORDER BY sort_order ASC, id ASC`
    )
    .all(session.id, student.id)
    .map((q) => formatQuestionForStudent(q, sessionMode));

  const answers = db
    .prepare(
      'SELECT question_id, selected_option, text_answer, file_path, file_size_bytes, updated_at FROM answers WHERE student_id = ?'
    )
    .all(student.id)
    .map((a) => ({
      ...a,
      file_url: a.file_path ? `/api/student/uploads/${encodeURIComponent(a.file_path)}` : null,
    }));

  const uploads = getStudentUploadsList(student.id, '/api/student/uploads/');

  return {
    student: formatStudentProfile(student, session),
    session: formatSessionForStudent(session, student),
    questions,
    answers,
    uploads,
  };
}

function buildEnrichedTeacherStudent(st, studentQuestions, stAnswers, baseUploads) {
  const ansByQid = new Map(stAnswers.map((a) => [a.question_id, a]));
  const stUploads = [...baseUploads];
  const seenUploadPaths = new Set(stUploads.map((u) => u.file_path));
  for (const a of stAnswers) {
    if (a.file_path && !seenUploadPaths.has(a.file_path)) {
      seenUploadPaths.add(a.file_path);
      stUploads.push({
        id: null,
        question_id: a.question_id,
        file_path: a.file_path,
        file_url: `/api/teacher/uploads/${encodeURIComponent(a.file_path)}`,
        file_size_bytes: a.file_size_bytes || 0,
        mime_type: MIME_TYPES[path.extname(a.file_path).toLowerCase()] || '',
        original_name: '',
        is_pdf: a.file_path.toLowerCase().endsWith('.pdf'),
        created_at: a.updated_at,
      });
    }
  }

  let correctCount = 0;
  let mcqTotal = 0;
  let mcqAnswered = 0;
  let descriptiveTotal = 0;

  const assignedQuestions = studentQuestions.map((q) => {
    const ans = ansByQid.get(q.id) || null;
    if (q.type === 'mcq') {
      if (q.correct_option !== null) mcqTotal++;
      if (ans && ans.selected_option !== null && ans.selected_option !== undefined) {
        mcqAnswered++;
        if (q.correct_option !== null && ans.selected_option === q.correct_option) {
          correctCount++;
        }
      }
    } else {
      descriptiveTotal++;
    }
    const isCorrect =
      q.type === 'mcq' &&
      q.correct_option !== null &&
      ans &&
      ans.selected_option !== null &&
      ans.selected_option !== undefined
        ? ans.selected_option === q.correct_option
        : null;

    return {
      id: q.id,
      sort_order: q.sort_order,
      type: q.type,
      prompt: q.prompt,
      options: q.options,
      correct_option: q.correct_option,
      correct_answer: q.correct_answer,
      hint: q.hint || '',
      diagram: q.diagram !== undefined ? q.diagram : parseDiagramJson(q.diagram_json),
      is_personal: q.target_student_id !== null,
      answer: ans
        ? {
            selected_option: ans.selected_option,
            selected_option_text:
              q.type === 'mcq' && ans.selected_option !== null
                ? q.options[ans.selected_option] ?? null
                : null,
            is_correct: isCorrect,
            text_answer: ans.text_answer,
            file_path: ans.file_path,
            file_url: ans.file_url,
            file_size_bytes: ans.file_size_bytes,
            updated_at: ans.updated_at,
          }
        : null,
    };
  });

  return {
    id: st.id,
    session_id: st.session_id,
    full_name: st.full_name,
    phone: st.phone,
    access_code: st.access_code || '',
    has_device_lock: Boolean(st.device_token),
    entered_at: st.entered_at,
    submitted_at: st.submitted_at,
    mcq_correct: correctCount,
    mcq_total: mcqTotal,
    mcq_answered: mcqAnswered,
    descriptive_total: descriptiveTotal,
    descriptive_score: st.descriptive_score ?? null,
    descriptive_max: st.descriptive_max ?? 20,
    teacher_feedback: st.teacher_feedback || '',
    neatness_badge: st.neatness_badge ? 1 : 0,
    graded_at: st.graded_at || null,
    upload_count: stUploads.length,
    answer_count: mcqAnswered + stUploads.length,
    answers: stAnswers,
    uploads: stUploads,
    assigned_questions: assignedQuestions,
  };
}

function formatQuestionForStudent(q, sessionMode = 'practice') {
  const formatted = {
    id: q.id,
    sort_order: q.sort_order,
    type: q.type,
    prompt: q.prompt,
    options: JSON.parse(q.options_json || '[]'),
    is_personal: q.target_student_id !== null,
    diagram: parseDiagramJson(q.diagram_json),
  };
  if (sessionMode === 'practice') {
    formatted.hint = q.hint || '';
  }
  return formatted;
}

/**
 * Builds the post-submission score summary and answer-key review for an authenticated submitted student.
 */
function buildStudentSubmissionResult(session, student) {
  const sessionId = session ? session.id : student.session_id;
  const questions = db
    .prepare(
      `SELECT * FROM questions
       WHERE session_id = ? AND (target_student_id IS NULL OR target_student_id = ?)
       ORDER BY sort_order ASC, id ASC`
    )
    .all(sessionId, student.id);

  const answers = db
    .prepare('SELECT question_id, selected_option, text_answer FROM answers WHERE student_id = ?')
    .all(student.id);
  const ansByQid = new Map(answers.map((a) => [a.question_id, a]));

  let mcqTotal = 0;
  let mcqCorrect = 0;
  let mcqAnswered = 0;
  let textCount = 0;
  let uploadCount = 0;
  const review = [];

  for (const q of questions) {
    const options = JSON.parse(q.options_json || '[]');
    const ans = ansByQid.get(q.id) || null;
    const selectedOption =
      ans && ans.selected_option !== null && ans.selected_option !== undefined
        ? ans.selected_option
        : null;
    const hasCorrectOption = q.correct_option !== null && q.correct_option !== undefined;

    if (q.type === 'mcq') {
      if (hasCorrectOption) mcqTotal++;
      if (selectedOption !== null) {
        mcqAnswered++;
        if (hasCorrectOption && selectedOption === q.correct_option) {
          mcqCorrect++;
        }
      }
    } else if (q.type === 'text') {
      textCount++;
    } else if (q.type === 'upload') {
      uploadCount++;
    }

    if (q.type !== 'upload') {
      const isCorrect =
        q.type === 'mcq' && hasCorrectOption && selectedOption !== null
          ? selectedOption === q.correct_option
          : null;

      review.push({
        id: q.id,
        sort_order: q.sort_order,
        type: q.type,
        prompt: q.prompt,
        options,
        diagram: parseDiagramJson(q.diagram_json),
        selected_option: selectedOption,
        correct_option: q.correct_option ?? null,
        is_correct: isCorrect,
        correct_answer: q.correct_answer ?? null,
      });
    }
  }

  const mcqScore20 = mcqTotal > 0 ? Math.round((mcqCorrect / mcqTotal) * 2000) / 100 : 0;
  const percentage = mcqTotal > 0 ? Math.round((mcqCorrect / mcqTotal) * 100) : 0;
  const descriptiveTotal = textCount > 0 ? textCount : uploadCount;
  const uploads = getStudentUploadsList(student.id, '/api/student/uploads/');

  return {
    student: formatStudentProfile(student, session),
    student_name: student.full_name,
    class_code: session ? session.class_code : '',
    access_code: student.access_code || '',
    submitted_at: student.submitted_at,
    mcq_total: mcqTotal,
    mcq_correct: mcqCorrect,
    mcq_answered: mcqAnswered,
    mcq_score_20: mcqScore20,
    percentage,
    descriptive_total: descriptiveTotal,
    descriptive_score: student.descriptive_score ?? null,
    descriptive_max: student.descriptive_max ?? 20,
    teacher_feedback: student.teacher_feedback || '',
    neatness_badge: student.neatness_badge ? 1 : 0,
    graded_at: student.graded_at || null,
    uploads,
    review,
  };
}

function buildCookie(name, value, maxAgeSeconds = 60 * 60 * 24 * 30, httpOnly = true, isSecure = false) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'SameSite=Lax',
  ];
  if (httpOnly) parts.push('HttpOnly');
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

function isHttpsReq(req) {
  return String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase() === 'https' || Boolean(req?.socket?.encrypted);
}

function getTodayDateStr() {
  // Iran local date (UTC+3:30)
  const d = new Date(Date.now() + 3.5 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function getAuthenticatedAccount(req) {
  const cookies = parseCookies(req);
  const payload = verifySignedToken(cookies.madar_account_token);
  if (!payload || (payload.exp && payload.exp < Date.now())) return null;
  if (payload.role === 'teacher_preview' && payload.schoolId && payload.classCode) {
    const school = db.prepare('SELECT id, slug, name, short_name, code FROM schools WHERE id = ?').get(payload.schoolId);
    if (!school) return null;
    const sampleAcc = db.prepare('SELECT grade FROM student_accounts WHERE school_id = ? AND class_code = ? LIMIT 1').get(school.id, payload.classCode);
    return {
      isPreview: true,
      school,
      account: {
        id: 0,
        school_id: school.id,
        class_code: payload.classCode,
        grade: sampleAcc ? sampleAcc.grade : 7,
        full_name: `${payload.teacherName || 'معلم'} (پیش‌نمایش دانش‌آموز)`,
      },
    };
  }
  if (payload.role !== 'student_account' || !payload.accountId) return null;
  const account = db.prepare('SELECT * FROM student_accounts WHERE id = ?').get(payload.accountId);
  if (!account) return null;
  const school = db.prepare('SELECT id, slug, name, short_name, code FROM schools WHERE id = ?').get(account.school_id);
  if (!school) return null;
  return { account, school, isPreview: false };
}

const DEFAULT_SITE_SETTINGS = {
  site_name: 'مدار ریاضی',
  site_tagline: 'آکادمی هوشمند آموزش و تمرین ریاضی',
  hero_subtitle: 'فضایی شاداب، خلوت و هوشمند برای یادگیری مفهومی ریاضی، حل تمرین‌های اختصاصی، کسب نمره تشویقی و ثبت ساعت مطالعه با هم‌کلاسی‌ها.',
  footer_text: 'طراح و سازنده: جلایری (پشتیبانی در پیام‌رسان شاد و تماس) — 0903 203 7807',
  reward_step_count: '10',
  reward_step_bonus: '0.25',
  app_version_code: '10',
  app_version_name: '3.4.0',
  app_apk_url: 'https://riazi.cringeworld.ir/downloads/riaziamoz.apk',
  app_release_notes: '۲۶ فصل کامل هفتم تا نهم + ۳٬۴۱۰ سوال + ۱۷ آزمایشگاه تعاملی + بخش فیزیک و شیمی (به‌زودی)',
};

function getSiteSettings() {
  const result = { ...DEFAULT_SITE_SETTINGS };
  try {
    const rows = db.prepare('SELECT key, value FROM site_settings').all();
    for (const r of rows) {
      if (r.key && typeof r.value === 'string') result[r.key] = r.value;
    }
  } catch {}
  return result;
}

function computeAccountRewards(accountId) {
  const cfg = getSiteSettings();
  const stepCount = Math.max(1, Math.min(100, Number(cfg.reward_step_count) || 10));
  const stepBonus = Math.max(0.05, Math.min(5, Number(cfg.reward_step_bonus) || 0.25));
  // Count correct MCQ answers across all assigned sessions linked to this account
  const assignedRow = db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM answers a
       JOIN students st ON st.id = a.student_id
       JOIN questions q ON q.id = a.question_id
       WHERE st.account_id = ?
         AND q.type = 'mcq'
         AND q.correct_option IS NOT NULL
         AND a.selected_option = q.correct_option`
    )
    .get(accountId);
  const assignedCorrect = Number(assignedRow?.cnt || 0);

  // Count unique correct open-practice exercises
  const practiceRow = db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM practice_completions
       WHERE account_id = ? AND is_correct = 1`
    )
    .get(accountId);
  const practiceCorrect = Number(practiceRow?.cnt || 0);

  const studyRow = db
    .prepare('SELECT COALESCE(SUM(minutes), 0) AS total_min FROM study_logs WHERE account_id = ?')
    .get(accountId);
  const totalStudyMinutes = Number(studyRow?.total_min || 0);

  const totalCorrect = assignedCorrect + practiceCorrect;
  const rewardSteps = Math.floor(totalCorrect / stepCount);
  const bonusGrade = Number((rewardSteps * stepBonus).toFixed(2));
  const progressInStep = totalCorrect % stepCount;
  const remainingForNext = stepCount - progressInStep;

  const badges = [];
  if (totalCorrect >= 1) badges.push({ id: 'first-step', icon: '🌱', title: 'شروع طوفانی', desc: 'اولین تمرین درست' });
  if (totalCorrect >= stepCount) badges.push({ id: 'bonus-1', icon: '🏅', title: `نمره تشویقی +${stepBonus}`, desc: `${stepCount} تمرین درست` });
  if (totalCorrect >= stepCount * 2) badges.push({ id: 'bonus-2', icon: '🌟', title: `پشتکار عالی +${Number((stepBonus * 2).toFixed(2))}`, desc: `${stepCount * 2} تمرین درست` });
  if (totalCorrect >= stepCount * 4) badges.push({ id: 'champion', icon: '🏆', title: `قهرمان ریاضی +${Number((stepBonus * 4).toFixed(2))}`, desc: `${stepCount * 4} تمرین درست` });
  if (totalStudyMinutes >= 60) badges.push({ id: 'study-60', icon: '⏱️', title: 'مطالعه منظم', desc: 'حداقل ۱ ساعت مطالعه ثبت‌شده' });
  if (totalStudyMinutes >= 180) badges.push({ id: 'study-180', icon: '🔥', title: 'موتور روشن!', desc: 'بیش از ۳ ساعت مطالعه' });

  return {
    assigned_correct: assignedCorrect,
    practice_correct: practiceCorrect,
    total_correct: totalCorrect,
    step_count: stepCount,
    step_bonus: stepBonus,
    reward_steps: rewardSteps,
    bonus_grade: bonusGrade,
    progress_in_step: progressInStep,
    remaining_for_next: remainingForNext,
    badges,
  };
}

function getAccountStudyStats(accountId) {
  const today = getTodayDateStr();
  const weekAgoDate = new Date(Date.now() + 3.5 * 60 * 60 * 1000 - 6 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const todayRow = db
    .prepare('SELECT COALESCE(SUM(minutes), 0) AS m FROM study_logs WHERE account_id = ? AND study_date = ?')
    .get(accountId, today);
  const weekRow = db
    .prepare('SELECT COALESCE(SUM(minutes), 0) AS m FROM study_logs WHERE account_id = ? AND study_date >= ?')
    .get(accountId, weekAgoDate);
  const totalRow = db
    .prepare('SELECT COALESCE(SUM(minutes), 0) AS m FROM study_logs WHERE account_id = ?')
    .get(accountId);
  const daysRows = db
    .prepare('SELECT DISTINCT study_date FROM study_logs WHERE account_id = ? ORDER BY study_date DESC LIMIT 30')
    .all(accountId);
  const recentLogs = db
    .prepare('SELECT id, minutes, topic, study_date, created_at FROM study_logs WHERE account_id = ? ORDER BY id DESC LIMIT 12')
    .all(accountId);

  return {
    today_minutes: Number(todayRow?.m || 0),
    week_minutes: Number(weekRow?.m || 0),
    total_minutes: Number(totalRow?.m || 0),
    active_days: daysRows.length,
    recent_logs: recentLogs,
  };
}

function getClassmatesLeaderboard(schoolId, classCode, myAccountId) {
  const weekAgoDate = new Date(Date.now() + 3.5 * 60 * 60 * 1000 - 6 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const classmates = db
    .prepare('SELECT id, full_name FROM student_accounts WHERE school_id = ? AND class_code = ? ORDER BY id ASC')
    .all(schoolId, classCode);

  const rows = classmates.map((c) => {
    const rw = computeAccountRewards(c.id);
    const wk = db
      .prepare('SELECT COALESCE(SUM(minutes), 0) AS m FROM study_logs WHERE account_id = ? AND study_date >= ?')
      .get(c.id, weekAgoDate);
    const tot = db
      .prepare('SELECT COALESCE(SUM(minutes), 0) AS m FROM study_logs WHERE account_id = ?')
      .get(c.id);
    const weekMinutes = Number(wk?.m || 0);
    const totalMinutes = Number(tot?.m || 0);
    const score = rw.total_correct * 10 + weekMinutes;
    return {
      account_id: c.id,
      full_name: c.full_name,
      is_me: c.id === myAccountId,
      total_correct: rw.total_correct,
      bonus_grade: rw.bonus_grade,
      week_minutes: weekMinutes,
      total_minutes: totalMinutes,
      score,
    };
  });

  rows.sort((a, b) => b.score - a.score || b.total_correct - a.total_correct || b.week_minutes - a.week_minutes);
  return rows.map((r, idx) => ({
    rank: idx + 1,
    full_name: r.full_name,
    is_me: r.is_me,
    total_correct: r.total_correct,
    bonus_grade: r.bonus_grade,
    week_minutes: r.week_minutes,
    total_minutes: r.total_minutes,
  }));
}

function buildFullAccountProfilePayload(account, school) {
  const rewards = computeAccountRewards(account.id);
  const studyStats = getAccountStudyStats(account.id);
  const leaderboard = getClassmatesLeaderboard(school.id, account.class_code, account.id);

  const classSessions = db
    .prepare(
      `SELECT s.id, s.class_code, s.grade, s.chapter_key, s.title, s.description, s.mode, s.is_active,
              st.id AS student_row_id, st.entered_at, st.submitted_at, st.descriptive_score,
              st.descriptive_max, st.teacher_feedback, st.neatness_badge, st.graded_at
       FROM sessions s
       LEFT JOIN students st ON st.session_id = s.id AND st.account_id = ?
       WHERE s.school_id = ? AND s.class_code = ? AND s.is_active = 1
       ORDER BY s.id DESC`
    )
    .all(account.id, school.id, account.class_code)
    .map((row) => {
      let mcqCorrect = 0;
      let mcqTotal = 0;
      let answeredCount = 0;
      let totalQuestions = 0;
      if (row.student_row_id) {
        const qs = db
          .prepare('SELECT id, type, correct_option FROM questions WHERE session_id = ? AND (target_student_id IS NULL OR target_student_id = ?)')
          .all(row.id, row.student_row_id);
        totalQuestions = qs.length;
        const ans = db.prepare('SELECT question_id, selected_option, text_answer, file_path FROM answers WHERE student_id = ?').all(row.student_row_id);
        const ansMap = new Map(ans.map((a) => [a.question_id, a]));
        for (const q of qs) {
          const a = ansMap.get(q.id);
          if (a && (a.selected_option !== null || (a.text_answer && a.text_answer.trim()) || a.file_path)) {
            answeredCount++;
          }
          if (q.type === 'mcq' && q.correct_option !== null) {
            mcqTotal++;
            if (a && a.selected_option === q.correct_option) mcqCorrect++;
          }
        }
      }
      return {
        id: row.id,
        class_code: row.class_code,
        grade: row.grade,
        chapter_key: row.chapter_key,
        title: row.title,
        description: row.description,
        mode: row.mode || 'practice',
        entered_at: row.entered_at || null,
        submitted_at: row.submitted_at || null,
        graded_at: row.graded_at || null,
        descriptive_score: row.descriptive_score ?? null,
        descriptive_max: row.descriptive_max ?? 20,
        teacher_feedback: row.teacher_feedback || '',
        neatness_badge: row.neatness_badge ? 1 : 0,
        mcq_correct: mcqCorrect,
        mcq_total: mcqTotal,
        answered_count: answeredCount,
        total_questions: totalQuestions,
      };
    });

  const practiceDoneRows = db
    .prepare('SELECT chapter_key, question_key, is_correct FROM practice_completions WHERE account_id = ?')
    .all(account.id);

  return {
    account: {
      id: account.id,
      full_name: account.full_name,
      class_code: account.class_code,
      grade: account.grade,
      school_id: school.id,
      school_slug: school.slug,
      school_name: school.name,
      school_short_name: school.short_name || school.name,
    },
    rewards,
    study_stats: studyStats,
    sessions: classSessions,
    classmates_leaderboard: leaderboard,
    practice_completions: practiceDoneRows,
    teacher_contact: TEACHER_CONTACT,
  };
}

function getTehranDayKey(nowMs = Date.now()) {
  // Iran Standard Time UTC+03:30
  const tehran = new Date(nowMs + 210 * 60 * 1000);
  return tehran.toISOString().slice(0, 10);
}

function recordSiteVisit(req) {
  try {
    const ua = String(req.headers['user-agent'] || '').toLowerCase();
    if (/bot|crawl|spider|slurp|bingpreview|googlebot|yandex|facebookexternalhit/.test(ua)) {
      return;
    }
    const nowMs = Date.now();
    const day = getTehranDayKey(nowMs);
    const ip = getClientIp(req) || 'unknown';
    const ipHash = crypto.createHash('sha256').update(`${ip}|${SECRET}`).digest('hex').slice(0, 20);

    const existing = db
      .prepare('SELECT last_seen_ms FROM site_visitor_hits WHERE day = ? AND ip_hash = ?')
      .get(day, ipHash);

    if (!existing) {
      db.prepare('INSERT OR IGNORE INTO site_visitor_hits (day, ip_hash, last_seen_ms) VALUES (?, ?, ?)').run(
        day,
        ipHash,
        nowMs
      );
      db.prepare(
        `INSERT INTO site_daily_stats (day, page_views, unique_visitors)
         VALUES (?, 1, 1)
         ON CONFLICT(day) DO UPDATE SET
           page_views = page_views + 1,
           unique_visitors = unique_visitors + 1`
      ).run(day);
    } else {
      const shouldCountView = nowMs - Number(existing.last_seen_ms || 0) > 60 * 1000;
      db.prepare('UPDATE site_visitor_hits SET last_seen_ms = ? WHERE day = ? AND ip_hash = ?').run(
        nowMs,
        day,
        ipHash
      );
      if (shouldCountView) {
        db.prepare(
          `INSERT INTO site_daily_stats (day, page_views, unique_visitors)
           VALUES (?, 1, 0)
           ON CONFLICT(day) DO UPDATE SET page_views = page_views + 1`
        ).run(day);
      }
    }
  } catch {}
}

function getPublicSiteStats() {
  const nowMs = Date.now();
  const today = getTehranDayKey(nowMs);
  const cutoff15m = nowMs - 15 * 60 * 1000;
  try {
    const todayRow = db
      .prepare('SELECT page_views, unique_visitors FROM site_daily_stats WHERE day = ?')
      .get(today) || { page_views: 0, unique_visitors: 0 };
    const totalRow = db
      .prepare('SELECT COALESCE(SUM(page_views), 0) AS views, COALESCE(SUM(unique_visitors), 0) AS uniques FROM site_daily_stats')
      .get() || { views: 0, uniques: 0 };
    const onlineRow = db
      .prepare('SELECT COUNT(*) AS cnt FROM site_visitor_hits WHERE last_seen_ms >= ?')
      .get(cutoff15m) || { cnt: 0 };
    const stuRow = db
      .prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN last_login_at IS NOT NULL THEN 1 ELSE 0 END) AS logged_in FROM student_accounts')
      .get() || { total: 0, logged_in: 0 };
    const practiceRow = db
      .prepare('SELECT (SELECT COUNT(*) FROM practice_completions) + (SELECT COUNT(*) FROM answers) AS cnt')
      .get() || { cnt: 0 };
    return {
      today_visits: Number(todayRow.page_views || 0),
      today_unique: Number(todayRow.unique_visitors || 0),
      total_visits: Number(totalRow.views || 0),
      total_unique: Number(totalRow.uniques || 0),
      online_now: Math.max(1, Number(onlineRow.cnt || 0)),
      total_students: Number(stuRow.total || 0),
      students_logged_in: Number(stuRow.logged_in || 0),
      total_practice_answers: Number(practiceRow.cnt || 0),
    };
  } catch {
    return {
      today_visits: 0,
      today_unique: 0,
      total_visits: 0,
      total_unique: 0,
      online_now: 1,
      total_students: 0,
      students_logged_in: 0,
      total_practice_answers: 0,
    };
  }
}

async function handleApi(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // --- PUBLIC SITE SETTINGS (Safe branding & reward rule only, zero PII) ---
  if (method === 'GET' && pathname === '/api/public/settings') {
    return sendJson(res, 200, { settings: getSiteSettings() });
  }

  // --- PUBLIC ANDROID APP VERSION METADATA ---
  if (method === 'GET' && pathname === '/api/public/app-version') {
    const s = getSiteSettings();
    const versionCode = Number(s.app_version_code) || 10;
    const versionName = s.app_version_name || '3.4.0';
    const apkUrl = s.app_apk_url || 'https://riazi.cringeworld.ir/downloads/riaziamoz.apk';
    const changelog = s.app_release_notes || DEFAULT_SITE_SETTINGS.app_release_notes;
    return sendJson(res, 200, {
      versionCode,
      versionName,
      apkUrl,
      changelog,
      releaseNotes: changelog,
    });
  }

  // --- PUBLIC LIVE SITE STATS (Safe aggregate counters only, zero PII) ---
  if (method === 'GET' && pathname === '/api/public/stats') {
    if (parsedUrl.searchParams.get('hit') === '1') {
      recordSiteVisit(req);
    }
    return sendJson(res, 200, { stats: getPublicSiteStats() });
  }

  // --- PUBLIC CHAPTERS CATALOG (Grades 6, 7, 8, 9) ---
  if (method === 'GET' && pathname === '/api/public/chapters') {
    const practiceCounts = {};
    for (const [k, bank] of Object.entries(QUESTION_BANKS)) {
      practiceCounts[k] = {
        mcq: bank.openPractice.length,
        desc: bank.descriptivePractice.length,
      };
    }
    const chapters = {};
    for (const [k, ch] of Object.entries(CHAPTERS_CATALOG)) {
      chapters[k] = { ...ch, subject: ch.subject || 'math' };
    }
    return sendJson(res, 200, {
      chapters,
      practiceCounts,
    });
  }

  // --- PUBLIC LARGE PRACTICE BANK PER CHAPTER (220+ Standard Questions) ---
  const practiceBankMatch = pathname.match(/^\/api\/public\/practice\/([a-z0-9-]+)$/);
  if (method === 'GET' && practiceBankMatch) {
    const chKey = practiceBankMatch[1];
    const bank = QUESTION_BANKS[chKey];
    if (!bank) {
      return sendJson(res, 404, { error: 'بانک تمرین این فصل یافت نشد.' });
    }
    return sendJson(res, 200, {
      chapter_key: chKey,
      openPractice: bank.openPractice,
      descriptivePractice: bank.descriptivePractice,
    });
  }

  // --- PRIVATE STUDENT ACCOUNT AUTH (School Code + Encrypted National ID + Personal scrypt Password) ---
  if (method === 'POST' && pathname === '/api/auth/student-login') {
    const rlKey = `student:${getClientIp(req)}`;
    const rl = checkRateLimit(rlKey);
    if (rl.blocked) {
      return sendJson(res, 429, {
        error: `تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ${rl.mins} دقیقه دیگر دوباره تلاش کنید.`,
      });
    }

    const body = await readJsonBody(req);
    const schoolCode = toAsciiDigits(body.school_code || '').replace(/\D/g, '').trim();
    const rawNid = toAsciiDigits(body.national_id || '').trim();

    if (!schoolCode) {
      return sendJson(res, 400, { error: 'لطفاً کد مدرسه را وارد کنید.' });
    }
    const nid = normalizeNationalId(rawNid);
    if (!nid) {
      return sendJson(res, 400, {
        error: 'کد ملی معتبر نیست. لطفاً کد ملی ۱۰ رقمی را دقیق وارد کنید.',
      });
    }

    const school = db.prepare('SELECT id, slug, name, short_name, code FROM schools WHERE code = ?').get(schoolCode);
    const nidHash = hashNationalId(nid, SECRET);
    const account = school
      ? db.prepare('SELECT * FROM student_accounts WHERE school_id = ? AND national_id_hash = ?').get(school.id, nidHash)
      : null;

    if (!school || !account) {
      recordLoginFailure(rlKey);
      return sendJson(res, 401, {
        error: 'کد مدرسه یا کد ملی نادرست است.',
      });
    }

    clearLoginFailures(rlKey);
    const now = new Date().toISOString();
    db.prepare(
      'UPDATE student_accounts SET last_login_at = ?, last_seen_at = ?, login_count = COALESCE(login_count, 0) + 1 WHERE id = ?'
    ).run(now, now, account.id);

    const token = signPayload(
      JSON.stringify({
        role: 'student_account',
        accountId: account.id,
        iat: Date.now(),
        exp: Date.now() + 1000 * 60 * 60 * 24 * 60,
      })
    );
    const profile = buildFullAccountProfilePayload(account, school);
    return sendJson(
      res,
      200,
      { ok: true, profile },
      { 'Set-Cookie': buildCookie('madar_account_token', token, 60 * 60 * 24 * 60, true, isHttpsReq(req)) }
    );
  }

  if (method === 'POST' && pathname === '/api/auth/student-logout') {
    return sendJson(
      res,
      200,
      { ok: true },
      {
        'Set-Cookie': [
          buildCookie('madar_account_token', '', 0, true),
          buildCookie('student_token', '', 0, true),
          buildCookie('student_session', '', 0, true),
        ],
      }
    );
  }

  if (method === 'GET' && pathname === '/api/student/profile') {
    const auth = getAuthenticatedAccount(req);
    if (!auth) {
      const teacher = getAuthenticatedTeacher(req);
      if (teacher) {
        return sendJson(res, 200, {
          authenticated: true,
          isTeacher: true,
          teacher: formatTeacherRow(teacher),
          profile: null,
        });
      }
      if (parsedUrl.searchParams.get('silent') === '1') {
        return sendJson(res, 200, { authenticated: false });
      }
      return sendJson(res, 401, { authenticated: false, error: 'لطفاً با کد مدرسه و کد ملی وارد شوید.' });
    }
    try {
      db.prepare('UPDATE student_accounts SET last_seen_at = ? WHERE id = ?').run(
        new Date().toISOString(),
        auth.account.id
      );
    } catch {}
    return sendJson(res, 200, {
      authenticated: true,
      profile: buildFullAccountProfilePayload(auth.account, auth.school),
    });
  }

  if (method === 'GET' && pathname.startsWith('/api/public/teacher-media/')) {
    const fname = path.basename(decodeURIComponent(pathname.slice('/api/public/teacher-media/'.length)));
    if (!fname || !/^[a-zA-Z0-9._-]+$/.test(fname)) {
      return sendJson(res, 400, { error: 'نام فایل نامعتبر است.' });
    }
    const fullPath = path.join(UPLOADS_DIR, 'teacher_lessons', fname);
    if (!fs.existsSync(fullPath)) return sendJson(res, 404, { error: 'فایل یافت نشد.' });
    return serveStatic(res, fullPath);
  }

  if (method === 'GET' && pathname === '/api/student/teacher-lessons') {
    const auth = getAuthenticatedAccount(req);
    const teacher = !auth ? getAuthenticatedTeacher(req) : null;
    if (!auth && !teacher) {
      return sendJson(res, 200, { ok: true, authenticated: false, lessons: [] });
    }
    let rows = [];
    if (auth) {
      rows = db
        .prepare(
          `SELECT l.*, t.full_name AS teacher_name, t.subject AS teacher_subject, s.name AS school_name
           FROM teacher_lessons l
           LEFT JOIN teachers t ON t.id = l.teacher_id
           LEFT JOIN schools s ON s.slug = l.school_slug
           WHERE l.school_slug = ? OR l.visibility = 'all'
           ORDER BY l.id DESC`
        )
        .all(auth.school.slug);
    } else if (teacher.is_super_admin) {
      rows = db
        .prepare(
          `SELECT l.*, t.full_name AS teacher_name, t.subject AS teacher_subject, s.name AS school_name
           FROM teacher_lessons l
           LEFT JOIN teachers t ON t.id = l.teacher_id
           LEFT JOIN schools s ON s.slug = l.school_slug
           ORDER BY l.id DESC`
        )
        .all();
    } else {
      let slugs = [];
      try { slugs = JSON.parse(teacher.school_slugs_json || '[]'); } catch {}
      const slugSet = new Set(slugs);
      rows = db
        .prepare(
          `SELECT l.*, t.full_name AS teacher_name, t.subject AS teacher_subject, s.name AS school_name
           FROM teacher_lessons l
           LEFT JOIN teachers t ON t.id = l.teacher_id
           LEFT JOIN schools s ON s.slug = l.school_slug
           ORDER BY l.id DESC`
        )
        .all()
        .filter((r) => slugSet.has(r.school_slug) || r.visibility === 'all');
    }
    return sendJson(res, 200, { ok: true, authenticated: true, lessons: rows });
  }

  if (method === 'GET' && pathname === '/api/student/materials') {
    const auth = getAuthenticatedAccount(req);
    if (!auth) {
      return sendJson(res, 401, { error: 'لطفاً وارد پروفایل دانش‌آموز شوید.' });
    }
    const items = db
      .prepare(
        `SELECT m.id, m.school_slug, m.title, m.description, m.chapter_key, m.link_url, m.created_at,
                t.full_name AS teacher_name
         FROM school_materials m
         LEFT JOIN teachers t ON t.id = m.created_by_teacher_id
         WHERE m.school_slug = ?
         ORDER BY m.id DESC`
      )
      .all(auth.school.slug);
    return sendJson(res, 200, { ok: true, school_name: auth.school.name, materials: items });
  }

  if (method === 'POST' && pathname === '/api/student/session/enter') {
    const auth = getAuthenticatedAccount(req);
    if (!auth) {
      return sendJson(res, 401, { error: 'نشست شما منقضی شده است. لطفاً دوباره وارد شوید.' });
    }
    const body = await readJsonBody(req);
    const sessionId = Number(toAsciiDigits(body.session_id || ''));
    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      return sendJson(res, 400, { error: 'شناسه تمرین نامعتبر است.' });
    }

    const session = db
      .prepare('SELECT * FROM sessions WHERE id = ? AND (school_id = ? OR school_id IS NULL) AND class_code = ? AND is_active = 1')
      .get(sessionId, auth.school.id, auth.account.class_code);
    if (!session) {
      return sendJson(res, 404, { error: 'این تمرین برای کلاس شما یافت نشد.' });
    }

    if (auth.isPreview) {
      const sampleSt = db.prepare('SELECT * FROM students WHERE session_id = ? ORDER BY id ASC LIMIT 1').get(session.id);
      const questions = db
        .prepare(
          `SELECT * FROM questions
           WHERE session_id = ? AND (target_student_id IS NULL OR target_student_id = ?)
           ORDER BY sort_order ASC, id ASC`
        )
        .all(session.id, sampleSt ? sampleSt.id : 0)
        .map((q) => formatQuestionForStudent(q, session.mode || 'practice'));
      return sendJson(res, 200, {
        authenticated: true,
        submitted: false,
        is_preview: true,
        student: { id: 0, full_name: auth.account.full_name, class_code: session.class_code },
        session: formatSessionForStudent(session, null),
        questions,
        answers: [],
        uploads: [],
      });
    }

    let student = db
      .prepare('SELECT * FROM students WHERE session_id = ? AND account_id = ?')
      .get(session.id, auth.account.id);

    if (!student) {
      const ins = db
        .prepare('INSERT INTO students (session_id, full_name, account_id) VALUES (?, ?, ?)')
        .run(session.id, auth.account.full_name, auth.account.id);
      student = db.prepare('SELECT * FROM students WHERE id = ?').get(Number(ins.lastInsertRowid));
    }

    if (!student.entered_at) {
      const now = new Date().toISOString();
      const accessCode = student.access_code || String(1000 + crypto.randomInt(9000));
      db.prepare('UPDATE students SET entered_at = ?, access_code = ? WHERE id = ?').run(now, accessCode, student.id);
      student = db.prepare('SELECT * FROM students WHERE id = ?').get(student.id);
    }

    const sessionToken = signPayload(
      JSON.stringify({
        role: 'student',
        studentId: student.id,
        sessionId: session.id,
        accountId: auth.account.id,
        iat: Date.now(),
      })
    );

    const payload = student.submitted_at
      ? {
          authenticated: true,
          submitted: true,
          session: formatSessionForStudent(session, student),
          result: buildStudentSubmissionResult(session, student),
        }
      : {
          authenticated: true,
          submitted: false,
          ...getStudentWorkspacePayload(session, student),
        };

    return sendJson(res, 200, payload, {
      'Set-Cookie': buildCookie('student_token', sessionToken, 60 * 60 * 24 * 30, true),
    });
  }

  if (method === 'POST' && pathname === '/api/student/study-log') {
    const auth = getAuthenticatedAccount(req);
    if (!auth) {
      return sendJson(res, 401, { error: 'نشست شما منقضی شده است. لطفاً ابتدا وارد پروفایل خود شوید.' });
    }
    if (auth.isPreview) {
      return sendJson(res, 403, { error: 'در حالت پیش‌نمایش معلم امکان ثبت گزارش مطالعه وجود ندارد.' });
    }
    const body = await readJsonBody(req);
    const minutes = Math.round(Number(toAsciiDigits(body.minutes ?? 0)));
    const topic = normalizePersianText(body.topic || '').slice(0, 100) || 'مطالعه و تمرین ریاضی';
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 360) {
      return sendJson(res, 400, { error: 'مدت مطالعه باید بین ۱ تا ۳۶۰ دقیقه باشد.' });
    }
    const today = getTodayDateStr();
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO study_logs (account_id, minutes, topic, study_date, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(auth.account.id, minutes, topic, today, now);

    return sendJson(res, 200, {
      ok: true,
      study_stats: getAccountStudyStats(auth.account.id),
      rewards: computeAccountRewards(auth.account.id),
      classmates_leaderboard: getClassmatesLeaderboard(auth.school.id, auth.account.class_code, auth.account.id),
    });
  }

  if (method === 'POST' && pathname === '/api/student/practice-answer') {
    const auth = getAuthenticatedAccount(req);
    if (!auth) {
      return sendJson(res, 200, { ok: true, logged_in: false });
    }
    if (auth.isPreview) {
      return sendJson(res, 200, { ok: true, logged_in: false, is_preview: true });
    }
    const body = await readJsonBody(req);
    const chapterKey = String(body.chapter_key || '').trim().slice(0, 40);
    const questionKey = String(body.question_key || '').trim().slice(0, 40);
    const isCorrect = body.is_correct ? 1 : 0;
    if (!chapterKey || !questionKey) {
      return sendJson(res, 400, { error: 'اطلاعات تمرین ناقص است.' });
    }
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO practice_completions (account_id, chapter_key, question_key, is_correct, answered_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(account_id, chapter_key, question_key)
       DO UPDATE SET is_correct = MAX(is_correct, excluded.is_correct), answered_at = excluded.answered_at`
    ).run(auth.account.id, chapterKey, questionKey, isCorrect, now);

    return sendJson(res, 200, {
      ok: true,
      logged_in: true,
      rewards: computeAccountRewards(auth.account.id),
    });
  }

  // --- PUBLIC / STUDENT ROUTES ---
  if (method === 'GET' && pathname === '/api/public/session') {
    const activeSessions = db
      .prepare(
        `SELECT s.id, s.class_code, s.grade, s.chapter_key, s.title, s.description, s.duration_minutes, s.is_active, s.created_at,
                s.mode, s.lesson_notes, s.lesson_audio_url
         FROM sessions s
         WHERE s.is_active = 1 AND s.chapter_key = 'g7-ch4'
         ORDER BY s.id ASC
         LIMIT 1`
      )
      .all()
      .map((s) => ({
        ...s,
        mode: s.mode || 'practice',
        lesson_notes: parseLessonNotes(s.lesson_notes),
        lesson_audio_url: s.lesson_audio_url || '',
      }));

    // Privacy: NEVER expose school names, student names, teacher names, or phone numbers publicly!
    return sendJson(res, 200, {
      sessions: activeSessions,
      activeSession: activeSessions[0] || null,
      students: [],
      honor_roll: [],
    });
  }

  const publicAudioMatch = pathname.match(/^\/api\/public\/audio\/(audio_[a-zA-Z0-9._-]+)$/);
  if (method === 'GET' && publicAudioMatch) {
    const safeName = path.basename(publicAudioMatch[1]);
    const fullPath = path.join(UPLOADS_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      return sendText(res, 404, 'فایل صوتی مورد نظر یافت نشد.');
    }
    const stat = fs.statSync(fullPath);
    const total = stat.size;
    const ext = path.extname(safeName).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const rangeHeader = req.headers.range;
    if (rangeHeader) {
      const match = String(rangeHeader).match(/^bytes=(\d*)-(\d*)$/);
      if (!match) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        return res.end();
      }
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}` });
        return res.end();
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      });
      return fs.createReadStream(fullPath, { start, end }).pipe(res);
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': total,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    });
    return fs.createReadStream(fullPath).pipe(res);
  }

  if (method === 'GET' && pathname === '/api/student/me') {
    const student = getAuthenticatedStudent(req);
    if (!student) {
      return sendJson(res, 200, { authenticated: false, submitted: false });
    }
    ensureStudentAccessCode(student);
    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(student.session_id);
    if (student.submitted_at) {
      return sendJson(res, 200, {
        authenticated: true,
        submitted: true,
        already_submitted: true,
        student: formatStudentProfile(student, session),
        session: formatSessionForStudent(session, student),
        submitted_at: student.submitted_at,
        result: buildStudentSubmissionResult(session, student),
      });
    }
    if (!session || !session.is_active) {
      return sendJson(res, 200, { authenticated: false, submitted: false });
    }
    const workspace = getStudentWorkspacePayload(session, student);
    return sendJson(res, 200, {
      authenticated: true,
      submitted: false,
      already_submitted: false,
      ...workspace,
    });
  }

  if (method === 'POST' && pathname === '/api/student/enter') {
    return readJsonBody(req).then((body) => {
      const sessionId = Number(toAsciiDigits(body.sessionId || ''));
      const studentId = Number(toAsciiDigits(body.studentId || ''));
      const phone = normalizeIranPhone(body.phone);
      if (BLOCKED_STUDENT_PHONES.has(phone)) {
        return sendJson(res, 403, {
          code: 'TEACHER_PHONE_BLOCKED',
          error: 'این شماره متعلق به معلم است و امکان ثبت آن برای دانش‌آموز وجود ندارد. لطفاً شماره همراه واقعی خودتان را وارد کنید.',
        });
      }
      const cookies = parseCookies(req);
      let deviceToken =
        (typeof body.deviceToken === 'string' && body.deviceToken.trim()) ||
        (typeof req.headers['x-device-token'] === 'string' && req.headers['x-device-token'].trim()) ||
        cookies.device_token ||
        '';

      if (!sessionId || !studentId) {
        return sendJson(res, 400, { error: 'اطلاعات دانش‌آموز یا تمرین نامعتبر است.' });
      }
      if (!phone) {
        return sendJson(res, 400, {
          error: 'شماره همراه معتبر نیست. لطفاً شماره ۱۱ رقمی با ۰۹ را وارد کنید (مثلاً 09123456789).',
        });
      }

      db.exec('BEGIN IMMEDIATE');
      try {
        const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
        if (!session || !session.is_active) {
          db.exec('ROLLBACK');
          return sendJson(res, 403, { error: 'این تمرین در حال حاضر فعال نیست.' });
        }

        const student = db
          .prepare('SELECT * FROM students WHERE id = ? AND session_id = ?')
          .get(studentId, sessionId);
        if (!student) {
          db.exec('ROLLBACK');
          return sendJson(res, 404, { error: 'دانش‌آموز در این کلاس یافت نشد.' });
        }

        const providedAccessCode = toAsciiDigits(
          String(body.accessCode !== undefined ? body.accessCode : body.access_code || '').trim()
        );

        if (student.submitted_at) {
          if (!student.phone || student.phone !== phone) {
            db.exec('ROLLBACK');
            return sendJson(res, 403, {
              code: 'PHONE_MISMATCH',
              error: `این نام قبلاً با شماره همراه دیگری ثبت شده است. ${TEACHER_HELP_TEXT}`,
            });
          }

          ensureStudentAccessCode(student);
          const deviceMatches = Boolean(
            deviceToken && student.device_token && deviceToken === student.device_token
          );
          const codeMatches = Boolean(
            providedAccessCode &&
              /^\d{4}$/.test(providedAccessCode) &&
              student.access_code &&
              providedAccessCode === String(student.access_code)
          );

          if (!deviceMatches && !codeMatches) {
            db.exec('ROLLBACK');
            return sendJson(res, 403, {
              code: 'ALREADY_SUBMITTED_NEEDS_CODE',
              error: `این تمرین قبلاً ثبت نهایی شده است. اگر خودتان هستید برای ورود به پروفایل و کارنامه، کد ۴ رقمی پیگیری را وارد کنید. ${TEACHER_HELP_TEXT}`,
            });
          }

          db.exec('COMMIT');

          const sessionTokenPayload = deviceMatches
            ? {
                studentId,
                sessionId,
                deviceToken: student.device_token,
              }
            : {
                studentId,
                sessionId,
                deviceToken: student.device_token || '',
                submittedAccess: true,
                accessCode: student.access_code,
              };
          const studentSessionToken = signPayload(JSON.stringify(sessionTokenPayload));

          const cookiesToSet = [
            buildCookie('student_session', studentSessionToken, 60 * 60 * 24, true),
          ];
          if (deviceMatches && student.device_token) {
            cookiesToSet.unshift(
              buildCookie('device_token', student.device_token, 60 * 60 * 24 * 30, false)
            );
          }
          res.setHeader('Set-Cookie', cookiesToSet);

          return sendJson(res, 200, {
            ok: true,
            already_submitted: true,
            submitted: true,
            student: formatStudentProfile(student, session),
            session: formatSessionForStudent(session, student),
            submitted_at: student.submitted_at,
            result: buildStudentSubmissionResult(session, student),
            ...(deviceMatches && student.device_token ? { deviceToken: student.device_token } : {}),
            studentSessionToken,
          });
        }

        const now = new Date().toISOString();
        const accessCode =
          student.access_code && /^\d{4}$/.test(String(student.access_code))
            ? student.access_code
            : generateFourDigitCode();

        if (!student.phone) {
          const existingPhoneOwner = db
            .prepare('SELECT id FROM students WHERE session_id = ? AND phone = ? AND id != ?')
            .get(sessionId, phone, studentId);
          if (existingPhoneOwner) {
            db.exec('ROLLBACK');
            return sendJson(res, 409, {
              code: 'PHONE_TAKEN',
              error: `این شماره همراه قبلاً برای دانش‌آموز دیگری ثبت شده است و نمی‌تواند دوباره استفاده شود. ${TEACHER_HELP_TEXT}`,
            });
          }

          if (deviceToken) {
            const existingDeviceOwner = db
              .prepare('SELECT id FROM students WHERE session_id = ? AND device_token = ? AND id != ?')
              .get(sessionId, deviceToken, studentId);
            if (existingDeviceOwner) {
              db.exec('ROLLBACK');
              return sendJson(res, 409, {
                code: 'DEVICE_LOCKED',
                error: `از این دستگاه قبلاً برای ورود دانش‌آموز دیگری استفاده شده است. ${TEACHER_HELP_TEXT}`,
              });
            }
          } else {
            deviceToken = crypto.randomBytes(24).toString('hex');
          }

          db.prepare(
            'UPDATE students SET phone = ?, device_token = ?, entered_at = ?, access_code = ? WHERE id = ?'
          ).run(phone, deviceToken, now, accessCode, studentId);
          student.phone = phone;
          student.device_token = deviceToken;
          student.entered_at = now;
          student.access_code = accessCode;
        } else {
          if (student.phone !== phone) {
            db.exec('ROLLBACK');
            return sendJson(res, 403, {
              code: 'PHONE_MISMATCH',
              error: `این نام قبلاً با شماره همراه دیگری ثبت شده است. ${TEACHER_HELP_TEXT}`,
            });
          }
          if (!student.device_token) {
            if (deviceToken) {
              const existingDeviceOwner = db
                .prepare('SELECT id FROM students WHERE session_id = ? AND device_token = ? AND id != ?')
                .get(sessionId, deviceToken, studentId);
              if (existingDeviceOwner) {
                db.exec('ROLLBACK');
                return sendJson(res, 409, {
                  code: 'DEVICE_LOCKED',
                  error: `از این دستگاه قبلاً برای ورود دانش‌آموز دیگری استفاده شده است. ${TEACHER_HELP_TEXT}`,
                });
              }
            } else {
              deviceToken = crypto.randomBytes(24).toString('hex');
            }
            db.prepare('UPDATE students SET device_token = ?, access_code = ? WHERE id = ?').run(
              deviceToken,
              accessCode,
              studentId
            );
            student.device_token = deviceToken;
            student.access_code = accessCode;
          } else if (!deviceToken || student.device_token !== deviceToken) {
            db.exec('ROLLBACK');
            return sendJson(res, 403, {
              code: 'DEVICE_MISMATCH',
              error: `این نام قبلاً از دستگاه دیگری باز شده است. ${TEACHER_HELP_TEXT}`,
            });
          } else if (student.access_code !== accessCode) {
            db.prepare('UPDATE students SET access_code = ? WHERE id = ?').run(accessCode, studentId);
            student.access_code = accessCode;
          }
        }

        db.exec('COMMIT');

        const workspace = getStudentWorkspacePayload(session, student);

        const studentSessionToken = signPayload(
          JSON.stringify({
            studentId,
            sessionId,
            deviceToken,
          })
        );

        res.setHeader('Set-Cookie', [
          buildCookie('device_token', deviceToken, 60 * 60 * 24 * 30, false),
          buildCookie('student_session', studentSessionToken, 60 * 60 * 24, true),
        ]);

        return sendJson(res, 200, {
          ok: true,
          already_submitted: false,
          submitted: false,
          ...workspace,
          deviceToken,
          studentSessionToken,
        });
      } catch (err) {
        try {
          db.exec('ROLLBACK');
        } catch {}
        throw err;
      }
    });
  }

  if (method === 'POST' && pathname === '/api/student/answer') {
    const student = getAuthenticatedStudent(req);
    if (!student) {
      return sendJson(res, 401, { error: 'نشست شما منقضی شده یا معتبر نیست. لطفاً دوباره وارد شوید.' });
    }
    if (student.submitted_at) {
      return sendJson(res, 403, {
        code: 'ALREADY_SUBMITTED',
        error: 'تمرین قبلاً ثبت نهایی شده است.',
      });
    }
    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(student.session_id);
    if (!session || !session.is_active) {
      return sendJson(res, 403, { error: 'این تمرین بسته شده است.' });
    }
    if (isTimerExpired(session, student)) {
      return sendJson(res, 403, {
        code: 'TIMER_EXPIRED',
        error: 'زمان آزمون به پایان رسیده است.',
      });
    }

    return readJsonBody(req).then((body) => {
      const rawQ = body.questionId !== undefined ? body.questionId : body.question_id;
      const questionId = Number(toAsciiDigits(rawQ ?? ''));
      const question = db
        .prepare(
          'SELECT * FROM questions WHERE id = ? AND session_id = ? AND (target_student_id IS NULL OR target_student_id = ?)'
        )
        .get(questionId, student.session_id, student.id);
      if (!question || question.type === 'upload') {
        return sendJson(res, 400, { error: 'سوال نامعتبر است.' });
      }

      const now = new Date().toISOString();
      if (question.type === 'mcq') {
        const rawOpt = body.selectedOption !== undefined ? body.selectedOption : body.selected_option;
        const opt =
          rawOpt === null || rawOpt === undefined || rawOpt === ''
            ? null
            : Number(toAsciiDigits(rawOpt));
        if (opt !== null && (!Number.isInteger(opt) || opt < 0 || opt > 10)) {
          return sendJson(res, 400, { error: 'گزینه انتخاب‌شده نامعتبر است.' });
        }
        db.prepare(
          `INSERT INTO answers (session_id, student_id, question_id, selected_option, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(student_id, question_id) DO UPDATE SET
             selected_option = excluded.selected_option,
             updated_at = excluded.updated_at`
        ).run(student.session_id, student.id, questionId, opt, now);
      } else {
        const rawText = body.textAnswer !== undefined ? body.textAnswer : body.text_answer;
        const text = String(rawText || '').slice(0, 5000);
        db.prepare(
          `INSERT INTO answers (session_id, student_id, question_id, text_answer, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(student_id, question_id) DO UPDATE SET
             text_answer = excluded.text_answer,
             updated_at = excluded.updated_at`
        ).run(student.session_id, student.id, questionId, text, now);
      }

      return sendJson(res, 200, { ok: true, updated_at: now });
    });
  }

  if (method === 'POST' && pathname === '/api/student/upload') {
    const student = getAuthenticatedStudent(req);
    if (!student) {
      return sendJson(res, 401, { error: 'نشست شما منقضی شده یا معتبر نیست. لطفاً دوباره وارد شوید.' });
    }
    if (student.submitted_at) {
      return sendJson(res, 403, {
        code: 'ALREADY_SUBMITTED',
        error: 'تمرین قبلاً ثبت نهایی شده است.',
      });
    }
    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(student.session_id);
    if (!session || !session.is_active) {
      return sendJson(res, 403, { error: 'این تمرین بسته شده است.' });
    }
    if (isTimerExpired(session, student)) {
      return sendJson(res, 403, {
        code: 'TIMER_EXPIRED',
        error: 'زمان آزمون به پایان رسیده است.',
      });
    }

    const rawQid = toAsciiDigits(parsedUrl.searchParams.get('questionId') || parsedUrl.searchParams.get('question_id') || '').trim();
    const appendMode = parsedUrl.searchParams.get('append') === '1';
    let questionId = null;

    if (rawQid !== '' && rawQid !== '0' && rawQid !== 'descriptive') {
      const qid = Number(rawQid);
      const question = db
        .prepare(
          "SELECT * FROM questions WHERE id = ? AND session_id = ? AND type IN ('upload', 'text') AND (target_student_id IS NULL OR target_student_id = ?)"
        )
        .get(qid, student.session_id, student.id);
      if (!question) {
        return sendJson(res, 400, { error: 'سوال تشریحی یا آپلود نامعتبر است.' });
      }
      questionId = question.id;
    } else {
      const hasDescriptive = db
        .prepare(
          "SELECT 1 FROM questions WHERE session_id = ? AND type IN ('upload', 'text') AND (target_student_id IS NULL OR target_student_id = ?) LIMIT 1"
        )
        .get(student.session_id, student.id);
      if (!hasDescriptive) {
        return sendJson(res, 400, { error: 'هیچ سوال تشریحی یا آپلودی برای شما تعریف نشده است.' });
      }
    }

    return readBodyBuffer(req, MAX_UPLOAD_BYTES).then(async (buf) => {
      const { fileBuf, originalName } = extractUploadedFile(req, buf);
      const detected = detectFileType(fileBuf);
      if (!detected) {
        if (isHeicBuffer(fileBuf)) {
          return sendJson(res, 400, {
            code: 'UNSUPPORTED_HEIC',
            error:
              'فرمت HEIC (آیفون) پشتیبانی نمی‌شود؛ لطفاً عکس را با فرمت JPG/PNG انتخاب کنید یا مستقیم با دوربین عکس بگیرید.',
          });
        }
        return sendJson(res, 400, {
          error: 'فرمت فایل پشتیبانی نمی‌شود. فقط تصویر (JPG, PNG, WebP) یا PDF مجاز است.',
        });
      }

      if (questionId && !appendMode) {
        const prevAns = db
          .prepare('SELECT file_path FROM answers WHERE student_id = ? AND question_id = ?')
          .get(student.id, questionId);
        const prevUploads = db
          .prepare('SELECT id, file_path FROM student_uploads WHERE student_id = ? AND question_id = ?')
          .all(student.id, questionId);
        const toDelete = new Set();
        if (prevAns && prevAns.file_path) toDelete.add(path.basename(prevAns.file_path));
        for (const pu of prevUploads) toDelete.add(path.basename(pu.file_path));
        db.prepare('DELETE FROM student_uploads WHERE student_id = ? AND question_id = ?').run(
          student.id,
          questionId
        );
        for (const oldName of toDelete) {
          const oldPath = path.join(UPLOADS_DIR, oldName);
          await fs.promises.unlink(oldPath).catch(() => {});
        }
      }

      const qTag = questionId ? `q${questionId}` : 'box';
      const filename = `s${student.session_id}_u${student.id}_${qTag}_${crypto.randomBytes(6).toString('hex')}${detected.ext}`;
      await fs.promises.writeFile(path.join(UPLOADS_DIR, filename), fileBuf);

      const now = new Date().toISOString();
      const uploadRes = db
        .prepare(
          `INSERT INTO student_uploads (session_id, student_id, question_id, file_path, file_size_bytes, mime_type, original_name, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          student.session_id,
          student.id,
          questionId,
          filename,
          fileBuf.length,
          detected.mime,
          originalName,
          now
        );

      if (questionId) {
        db.prepare(
          `INSERT INTO answers (session_id, student_id, question_id, file_path, file_size_bytes, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(student_id, question_id) DO UPDATE SET
             file_path = excluded.file_path,
             file_size_bytes = excluded.file_size_bytes,
             updated_at = excluded.updated_at`
        ).run(student.session_id, student.id, questionId, filename, fileBuf.length, now);
      }

      const uploadObj = {
        id: Number(uploadRes.lastInsertRowid),
        question_id: questionId,
        file_path: filename,
        file_url: `/api/student/uploads/${encodeURIComponent(filename)}`,
        file_size_bytes: fileBuf.length,
        mime_type: detected.mime,
        original_name: originalName,
        is_pdf: detected.ext === '.pdf',
        created_at: now,
      };

      return sendJson(res, 200, {
        ok: true,
        file_path: filename,
        file_url: uploadObj.file_url,
        file_size_bytes: fileBuf.length,
        upload: uploadObj,
        uploads: getStudentUploadsList(student.id, '/api/student/uploads/'),
      });
    });
  }

  const studentUploadGetMatch = pathname.match(/^\/api\/student\/uploads\/([a-zA-Z0-9._-]+)$/);
  if (method === 'GET' && studentUploadGetMatch) {
    const student = getAuthenticatedStudent(req, parsedUrl.searchParams.get('token') || '');
    if (!student) {
      return sendText(res, 401, 'نشست شما منقضی شده یا معتبر نیست؛ لطفاً دوباره وارد شوید.');
    }
    const safeName = path.basename(studentUploadGetMatch[1]);
    const ownsUpload =
      db
        .prepare('SELECT 1 FROM student_uploads WHERE student_id = ? AND file_path = ? LIMIT 1')
        .get(student.id, safeName) ||
      db
        .prepare('SELECT 1 FROM answers WHERE student_id = ? AND file_path = ? LIMIT 1')
        .get(student.id, safeName);
    if (!ownsUpload) {
      return sendText(res, 403, 'دسترسی به این فایل مجاز نیست.');
    }
    const fullPath = path.join(UPLOADS_DIR, safeName);
    if (!fs.existsSync(fullPath)) {
      return sendText(res, 404, 'فایل مورد نظر یافت نشد.');
    }
    const ext = path.extname(safeName).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    });
    return fs.createReadStream(fullPath).pipe(res);
  }

  const studentUploadDelMatch = pathname.match(/^\/api\/student\/uploads\/(\d+)$/);
  if (method === 'DELETE' && studentUploadDelMatch) {
    const student = getAuthenticatedStudent(req);
    if (!student) {
      return sendJson(res, 401, { error: 'نشست شما منقضی شده یا معتبر نیست. لطفاً دوباره وارد شوید.' });
    }
    if (student.submitted_at) {
      return sendJson(res, 403, {
        code: 'ALREADY_SUBMITTED',
        error: 'تمرین قبلاً ثبت نهایی شده است.',
      });
    }
    const uploadId = Number(studentUploadDelMatch[1]);
    const row = db
      .prepare('SELECT * FROM student_uploads WHERE id = ? AND student_id = ?')
      .get(uploadId, student.id);
    if (!row) {
      return sendJson(res, 404, { error: 'فایل مورد نظر یافت نشد.' });
    }
    db.prepare('DELETE FROM student_uploads WHERE id = ? AND student_id = ?').run(
      uploadId,
      student.id
    );
    if (row.question_id) {
      db.prepare(
        'UPDATE answers SET file_path = NULL, file_size_bytes = NULL WHERE student_id = ? AND question_id = ? AND file_path = ?'
      ).run(student.id, row.question_id, row.file_path);
    }
    await fs.promises.unlink(path.join(UPLOADS_DIR, path.basename(row.file_path))).catch(() => {});
    return sendJson(res, 200, {
      ok: true,
      uploads: getStudentUploadsList(student.id, '/api/student/uploads/'),
    });
  }

  if (method === 'POST' && pathname === '/api/student/submit') {
    const student = getAuthenticatedStudent(req);
    if (!student) {
      return sendJson(res, 401, { error: 'نشست شما منقضی شده یا معتبر نیست. لطفاً دوباره وارد شوید.' });
    }
    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(student.session_id);
    if (student.submitted_at) {
      return sendJson(res, 403, {
        code: 'ALREADY_SUBMITTED',
        error: 'تمرین قبلاً ثبت نهایی شده است.',
      });
    }
    if (!session) {
      return sendJson(res, 404, { error: 'تمرین یافت نشد.' });
    }

    const hasDescriptive = Boolean(
      db
        .prepare(
          "SELECT 1 FROM questions WHERE session_id = ? AND type IN ('upload', 'text') AND (target_student_id IS NULL OR target_student_id = ?) LIMIT 1"
        )
        .get(student.session_id, student.id)
    );
    if (hasDescriptive && !isTimerExpired(session, student)) {
      const uploads = getStudentUploadsList(student.id);
      if (uploads.length === 0) {
        return sendJson(res, 400, {
          code: 'UPLOAD_REQUIRED',
          error:
            'برای ثبت نهایی، لطفاً ابتدا تصویر یا فایل PDF برگه پاسخ سوالات تشریحی خود را بارگذاری کنید.',
        });
      }
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE students SET submitted_at = ? WHERE id = ? AND submitted_at IS NULL').run(
      now,
      student.id
    );
    const updatedStudent = db.prepare('SELECT * FROM students WHERE id = ?').get(student.id);
    ensureStudentAccessCode(updatedStudent);
    return sendJson(res, 200, {
      ok: true,
      already_submitted: true,
      submitted_at: updatedStudent.submitted_at,
      student: formatStudentProfile(updatedStudent, session),
      session: formatSessionForStudent(session, updatedStudent),
      result: buildStudentSubmissionResult(session, updatedStudent),
    });
  }

  if (method === 'POST' && pathname === '/api/student/progress') {
    return readJsonBody(req).then((body) => {
      const phone = normalizeIranPhone(body.phone);
      const accessCode = toAsciiDigits(String(body.accessCode !== undefined ? body.accessCode : body.access_code || '').trim());

      if (!phone) {
        return sendJson(res, 400, {
          error: 'شماره همراه معتبر نیست. لطفاً شماره ۱۱ رقمی با ۰۹ را وارد کنید.',
        });
      }
      if (!/^\d{4}$/.test(accessCode)) {
        return sendJson(res, 400, {
          error: 'کد پیگیری ۴ رقمی نامعتبر است.',
        });
      }

      const rows = db
        .prepare(
          `SELECT st.*, s.title AS session_title, s.class_code, s.mode
           FROM students st
           JOIN sessions s ON s.id = st.session_id
           WHERE st.phone = ? AND st.access_code = ?
           ORDER BY s.id DESC, st.id DESC`
        )
        .all(phone, accessCode);

      if (rows.length === 0) {
        return sendJson(res, 404, {
          error: 'سابقه‌ای با این شماره همراه و کد پیگیری ۴ رقمی یافت نشد.',
          records: [],
        });
      }

      const records = rows.map((row) => {
        const stats = computeStudentMcqStats(row.session_id, row.id);
        const mcqScore20 =
          stats.mcq_total > 0 ? Math.round((stats.mcq_correct / stats.mcq_total) * 2000) / 100 : 0;
        return {
          student_id: row.id,
          session_id: row.session_id,
          session_title: row.session_title,
          class_code: row.class_code,
          mode: row.mode || 'practice',
          full_name: row.full_name,
          entered_at: row.entered_at,
          submitted_at: row.submitted_at,
          mcq_correct: stats.mcq_correct,
          mcq_total: stats.mcq_total,
          mcq_score_20: mcqScore20,
          descriptive_score: row.descriptive_score ?? null,
          descriptive_max: row.descriptive_max ?? 20,
          teacher_feedback: row.teacher_feedback || '',
          neatness_badge: row.neatness_badge ? 1 : 0,
          graded_at: row.graded_at || null,
        };
      });

      return sendJson(res, 200, {
        ok: true,
        student_name: rows[0].full_name,
        records,
      });
    });
  }

  // --- TEACHER ROUTES ---
  function formatTeacherRow(t) {
    if (!t) return null;
    let masked = '**********';
    try {
      masked = maskNationalId(decryptNationalId(t.national_id_enc, SECRET));
    } catch {}
    let slugs = [];
    try { slugs = JSON.parse(t.school_slugs_json || '[]'); } catch {}
    return {
      id: t.id,
      full_name: t.full_name,
      subject: t.subject || 'ریاضی',
      phone: t.phone || '',
      national_id_masked: masked,
      school_slugs: slugs,
      is_super_admin: t.is_super_admin ? 1 : 0,
      is_active: t.is_active ? 1 : 0,
      bio: t.bio || '',
      last_login_at: t.last_login_at || null,
    };
  }

  function getAuthenticatedTeacher(req) {
    const cookies = parseCookies(req);
    const payload = verifySignedToken(cookies.teacher_auth);
    if (!payload || payload.role !== 'teacher' || !payload.teacherId || (payload.exp && payload.exp < Date.now())) {
      return null;
    }
    return db.prepare('SELECT * FROM teachers WHERE id = ? AND is_active = 1').get(payload.teacherId) || null;
  }

  if (method === 'GET' && pathname === '/api/student/live-status') {
    const auth = getAuthenticatedAccount(req);
    if (!auth || auth.isPreview) {
      return sendJson(res, 200, { ok: true, active: false });
    }
    const prefix = makeLiveRoomPrefix(auth.school.slug, auth.account.class_code);
    const defaultTitle = `${auth.school.short_name || auth.school.name} — کلاس ${auth.account.class_code}`;
    return (async () => {
      let state = null;
      try {
        const r = await fetch(
          `http://127.0.0.1:3567/api/internal/room-status?prefix=${encodeURIComponent(prefix)}`,
          {
            method: 'GET',
            headers: { 'X-Internal-Secret': VOICE_INTERNAL_SECRET },
            signal: AbortSignal.timeout(3000),
          }
        );
        if (r.ok) state = await r.json().catch(() => null);
      } catch {
        state = null;
      }
      const active = Boolean(state && state.ok && state.roomId && state.teacherPresent && state.roomStatus === 'open');
      return sendJson(res, 200, {
        ok: true,
        active,
        roomId: active ? state.roomId : '',
        roomTitle: (active && state.roomTitle) || defaultTitle,
        counts: active ? state.counts : null,
      });
    })();
  }

  function sendLiveLaunchHtml(res, { title, message, targetUrl = '', backUrl = '/', status = 200 }) {
    const safeTitle = String(title || 'کلاس آنلاین مدار ریاضی').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeMsg = String(message || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const escAttr = (v) => String(v || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} | مدار ریاضی</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;font-family:Tahoma,Arial,sans-serif;background:linear-gradient(135deg,#eef2ff,#f8fafc);color:#0f172a;direction:rtl}
    .box{max-width:420px;width:100%;background:#fff;border:1px solid #cbd5e1;border-radius:18px;padding:24px;text-align:center;box-shadow:0 16px 40px rgba(15,23,42,.08)}
    .spin{width:38px;height:38px;margin:0 auto 14px;border:3.5px solid #e0e7ff;border-top-color:#4f46e5;border-radius:50%;animation:r .8s linear infinite}
    @keyframes r{to{transform:rotate(360deg)}}
    h2{margin:0 0 8px;font-size:17px;color:#312e81}
    p{margin:0 0 16px;font-size:13.5px;line-height:1.7;color:#475569}
    .btn{display:inline-block;padding:10px 18px;border-radius:10px;background:#4f46e5;color:#fff;text-decoration:none;font-size:13.5px;font-weight:700}
  </style>
</head>
<body>
  <div class="box">
    ${targetUrl ? '<div class="spin"></div>' : ''}
    <h2>${safeTitle}</h2>
    <p>${safeMsg}</p>
    ${targetUrl
      ? `<a class="btn" href="${escAttr(targetUrl)}">ورود به کلاس آنلاین ←</a><script>window.location.replace(${JSON.stringify(targetUrl)});</script>`
      : `<a class="btn" href="${escAttr(backUrl)}">بازگشت به سامانه</a>`}
  </div>
</body>
</html>`;
    res.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    });
    return res.end(html);
  }

  async function resolveStudentLiveSso(auth) {
    if (!auth) {
      return { status: 401, payload: { ok: false, error: 'نشست شما منقضی شده است؛ لطفاً دوباره وارد شوید.' } };
    }
    if (auth.isPreview) {
      return {
        status: 403,
        payload: { ok: false, error: 'در حالت پیش‌نمایش دانش‌آموز، برای ورود به کلاس زنده از دکمه پنل معلم استفاده کنید.' },
      };
    }
    const prefix = makeLiveRoomPrefix(auth.school.slug, auth.account.class_code);
    const defaultTitle = `${auth.school.short_name || auth.school.name} — کلاس ${auth.account.class_code}`;
    let state = null;
    try {
      const r = await fetch(
        `http://127.0.0.1:3567/api/internal/room-status?prefix=${encodeURIComponent(prefix)}`,
        {
          method: 'GET',
          headers: { 'X-Internal-Secret': VOICE_INTERNAL_SECRET },
          signal: AbortSignal.timeout(3000),
        }
      );
      if (r.ok) state = await r.json().catch(() => null);
    } catch {
      state = null;
    }
    if (!state || !state.roomId || !state.teacherPresent || state.roomStatus === 'ended') {
      return {
        status: 200,
        payload: {
          ok: false,
          active: false,
          message: 'در حال حاضر کلاس آنلاین فعالی برای کلاس شما یافت نشد. به محض شروع کلاس توسط معلم می‌توانید با یک کلیک وارد شوید.',
        },
      };
    }
    if (state.roomStatus === 'locked') {
      return {
        status: 200,
        payload: { ok: false, active: false, message: 'ورود به این کلاس توسط معلم قفل شده است.' },
      };
    }
    pruneStudentLiveSsoTokens();
    const nonce = crypto.randomBytes(24).toString('hex');
    studentLiveSsoTokens.set(nonce, {
      account_id: auth.account.id,
      full_name: auth.account.full_name,
      school_slug: auth.school.slug,
      school_name: auth.school.short_name || auth.school.name,
      class_code: auth.account.class_code,
      room_id: state.roomId,
      room_title: state.roomTitle || defaultTitle,
      exp: Date.now() + 90000,
    });
    return {
      status: 200,
      payload: {
        ok: true,
        active: true,
        url: 'https://voice-test.cringeworld.ir/#studentSso=' + encodeURIComponent(nonce),
      },
    };
  }

  if (method === 'GET' && pathname === '/api/student/live-launch') {
    const auth = getAuthenticatedAccount(req);
    return resolveStudentLiveSso(auth).then(({ status, payload }) => {
      if (payload.ok && payload.url) {
        return sendLiveLaunchHtml(res, {
          title: '🎙️ در حال ورود به کلاس آنلاین',
          message: 'لطفاً چند لحظه صبر کنید؛ به صورت خودکار وارد کلاس زنده می‌شوید...',
          targetUrl: payload.url,
        });
      }
      return sendLiveLaunchHtml(res, {
        title: 'کلاس آنلاین فعال نیست',
        message: payload.message || payload.error || 'در حال حاضر هیچ کلاس آنلاینی فعال نیست.',
        backUrl: '/',
        status: status === 401 || status === 403 ? status : 200,
      });
    });
  }

  if (method === 'POST' && pathname === '/api/student/live-sso') {
    const auth = getAuthenticatedAccount(req);
    return resolveStudentLiveSso(auth).then(({ status, payload }) => sendJson(res, status, payload));
  }

  if (method === 'POST' && pathname === '/api/internal/consume-student-live-sso') {
    if (!isValidInternalSecret(req)) return sendJson(res, 403, { ok: false, error: 'Forbidden' });
    return readJsonBody(req).then((body) => {
      pruneStudentLiveSsoTokens();
      const token = String(body.studentSso || body.ssoToken || body.token || '').trim();
      const entry = token ? studentLiveSsoTokens.get(token) : null;
      if (!entry || entry.exp < Date.now()) {
        return sendJson(res, 401, { ok: false, error: 'لینک ورود سریع منقضی شده است؛ لطفاً دوباره از پروفایل دانش‌آموز وارد شوید.' });
      }
      studentLiveSsoTokens.delete(token);
      return sendJson(res, 200, {
        ok: true,
        student: {
          account_id: entry.account_id,
          full_name: entry.full_name,
          school_slug: entry.school_slug,
          school_name: entry.school_name,
          class_code: entry.class_code,
          room_id: entry.room_id,
          room_title: entry.room_title,
        },
      });
    });
  }

  if (method === 'POST' && pathname === '/api/internal/consume-live-sso') {
    if (!isValidInternalSecret(req)) return sendJson(res, 403, { ok: false, error: 'Forbidden' });
    return readJsonBody(req).then((body) => {
      pruneLiveSsoTokens();
      const token = String(body.ssoToken || '').trim();
      const entry = token ? liveSsoTokens.get(token) : null;
      if (!entry || entry.exp < Date.now()) {
        return sendJson(res, 401, { ok: false, error: 'لینک ورود سریع منقضی شده است؛ لطفاً دوباره از پنل معلم وارد شوید.' });
      }
      liveSsoTokens.delete(token);
      return sendJson(res, 200, { ok: true, teacher: entry.teacher });
    });
  }

  if (method === 'POST' && pathname === '/api/internal/verify-teacher-live') {
    if (!isValidInternalSecret(req)) {
      return sendJson(res, 403, { ok: false, error: 'Forbidden' });
    }
    return readJsonBody(req).then((body) => {
      const clientIp = String(body.client_ip || getClientIp(req) || 'local');
      const rlKey = `internal-teacher:${clientIp}`;
      const rl = checkRateLimit(rlKey);
      if (rl.blocked) {
        return sendJson(res, 429, {
          ok: false,
          error: `تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ${rl.mins} دقیقه دیگر دوباره تلاش کنید.`,
        });
      }
      const nid = normalizeNationalId(toAsciiDigits(String(body.national_id || body.code || '').trim()));
      const password = String(body.password || body.passcode || '').trim();
      if (!nid || !password) {
        return sendJson(res, 400, { ok: false, error: 'لطفاً کد ملی ۱۰ رقمی و رمز عبور معلم را وارد کنید.' });
      }
      const nidHash = hashNationalId(nid, SECRET);
      const matched = db.prepare('SELECT * FROM teachers WHERE national_id_hash = ? AND is_active = 1').get(nidHash);
      if (!matched || !matched.password_hash || !verifyPassword(password, matched.password_hash)) {
        recordLoginFailure(rlKey);
        return sendJson(res, 401, { ok: false, error: 'کد ملی یا رمز عبور معلم نادرست است.' });
      }
      clearLoginFailures(rlKey);
      const rooms = resolveTeacherLiveRooms(matched);
      return sendJson(res, 200, { ok: true, teacher: formatTeacherRow(matched), rooms });
    });
  }

  if (method === 'POST' && pathname === '/api/teacher/login') {
    const rlKey = `teacher:${getClientIp(req)}`;
    const rl = checkRateLimit(rlKey);
    if (rl.blocked) {
      return sendJson(res, 429, {
        error: `تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ${rl.mins} دقیقه دیگر دوباره تلاش کنید.`,
      });
    }

    return readJsonBody(req).then((body) => {
      const rawNid = toAsciiDigits(String(body.national_id || '').trim());
      const password = String(body.password || body.passcode || '').trim();

      const nid = normalizeNationalId(rawNid);
      if (!nid) {
        return sendJson(res, 400, { error: 'لطفاً کد ملی ۱۰ رقمی معتبر خود را وارد کنید.' });
      }
      if (!password) {
        return sendJson(res, 400, { error: 'لطفاً رمز عبور اختصاصی خود را وارد کنید.' });
      }

      const nidHash = hashNationalId(nid, SECRET);
      const matchedTeacher = db
        .prepare('SELECT * FROM teachers WHERE national_id_hash = ? AND is_active = 1')
        .get(nidHash);

      if (!matchedTeacher || !matchedTeacher.password_hash || !verifyPassword(password, matchedTeacher.password_hash)) {
        recordLoginFailure(rlKey);
        return sendJson(res, 401, { error: 'کد ملی یا رمز عبور معلم نادرست است.' });
      }

      clearLoginFailures(rlKey);
      db.prepare('UPDATE teachers SET last_login_at = ? WHERE id = ?').run(new Date().toISOString(), matchedTeacher.id);

      const token = signPayload(
        JSON.stringify({
          role: 'teacher',
          teacherId: matchedTeacher.id,
          exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
        })
      );
      res.setHeader('Set-Cookie', buildCookie('teacher_auth', token, 60 * 60 * 24 * 7, true, isHttpsReq(req)));
      return sendJson(res, 200, { ok: true, teacher: formatTeacherRow(matchedTeacher) });
    });
  }

  if (method === 'POST' && pathname === '/api/teacher/logout') {
    res.setHeader('Set-Cookie', buildCookie('teacher_auth', '', 0, true));
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'GET' && pathname === '/api/teacher/me') {
    const t = getAuthenticatedTeacher(req);
    return sendJson(res, 200, { authenticated: Boolean(t), teacher: formatTeacherRow(t) });
  }

  if (pathname.startsWith('/api/teacher/')) {
    const currentTeacher = getAuthenticatedTeacher(req);
    if (!currentTeacher) {
      return sendJson(res, 401, { error: 'نشست معلم منقضی شده است. لطفاً دوباره وارد شوید.' });
    }

    function getAllowedScope(teacherRow) {
      if (teacherRow && teacherRow.is_super_admin) return null;
      let slugs = [];
      try { slugs = JSON.parse((teacherRow && teacherRow.school_slugs_json) || '[]'); } catch {}
      const slugSet = new Set(slugs.map((s) => String(s || '').trim()).filter(Boolean));
      const schoolRows = db.prepare('SELECT id, slug FROM schools').all();
      const idSet = new Set(schoolRows.filter((r) => slugSet.has(r.slug)).map((r) => r.id));
      return { slugs: slugSet, ids: idSet };
    }

    function resolveTeacherLiveSso({ sessionId = 0, reqRoomId = '', reqSchoolSlug = '', reqClassCode = '' } = {}) {
      const allowedRooms = resolveTeacherLiveRooms(currentTeacher);
      let targetRoom = null;
      if (Number.isInteger(sessionId) && sessionId > 0) {
        const sessRow = db
          .prepare(
            `SELECT s.id, s.school_id, s.class_code, sc.slug AS school_slug, sc.short_name, sc.name AS school_name
             FROM sessions s JOIN schools sc ON sc.id = s.school_id
             WHERE s.id = ?`
          )
          .get(sessionId);
        if (sessRow) {
          const scope = getAllowedScope(currentTeacher);
          if (scope && !scope.ids.has(sessRow.school_id)) {
            return { status: 403, payload: { ok: false, error: 'دسترسی به کلاس این مدرسه مجاز نیست.' } };
          }
          const sName = sessRow.short_name || sessRow.school_name;
          targetRoom = {
            roomId: makeLiveRoomId(sessRow.school_slug, sessRow.class_code, currentTeacher.id),
            roomTitle: `${sName} — کلاس ${sessRow.class_code}`,
            schoolSlug: sessRow.school_slug,
            schoolName: sName,
            classCode: sessRow.class_code,
          };
        }
      } else if (reqRoomId) {
        targetRoom = allowedRooms.find((rm) => rm.roomId === reqRoomId) || null;
        if (!targetRoom) {
          return { status: 403, payload: { ok: false, error: 'دسترسی به این اتاق کلاس مجاز نیست.' } };
        }
      } else if (reqSchoolSlug && reqClassCode) {
        targetRoom =
          allowedRooms.find((rm) => rm.schoolSlug === reqSchoolSlug && rm.classCode === reqClassCode) || null;
        if (!targetRoom) {
          return { status: 403, payload: { ok: false, error: 'دسترسی به این کلاس مجاز نیست.' } };
        }
      }

      if (!targetRoom) {
        targetRoom = allowedRooms[0] || null;
      }
      if (!targetRoom) {
        return { status: 400, payload: { ok: false, error: 'کلاسی برای ایجاد جلسه زنده یافت نشد.' } };
      }

      pruneLiveSsoTokens();
      const nonce = crypto.randomBytes(24).toString('hex');
      liveSsoTokens.set(nonce, {
        teacher: {
          ...formatTeacherRow(currentTeacher),
          roomId: targetRoom.roomId,
          roomTitle: targetRoom.roomTitle,
          schoolSlug: targetRoom.schoolSlug,
          schoolName: targetRoom.schoolName,
          classCode: targetRoom.classCode,
        },
        exp: Date.now() + 90 * 1000,
      });
      return {
        status: 200,
        payload: {
          ok: true,
          roomId: targetRoom.roomId,
          roomTitle: targetRoom.roomTitle,
          url: 'https://voice-test.cringeworld.ir/#sso=' + encodeURIComponent(nonce),
        },
      };
    }

    if (method === 'GET' && pathname === '/api/teacher/live-launch') {
      const sessionId = Number(parsedUrl.searchParams.get('session_id') || 0);
      const reqRoomId = String(parsedUrl.searchParams.get('room_id') || '').trim();
      const { status, payload } = resolveTeacherLiveSso({ sessionId, reqRoomId });
      if (payload.ok && payload.url) {
        return sendLiveLaunchHtml(res, {
          title: `🎙️ در حال ایجاد ${payload.roomTitle || 'کلاس زنده'}`,
          message: 'لطفاً چند لحظه صبر کنید؛ در حال انتقال به کلاس آنلاین...',
          targetUrl: payload.url,
        });
      }
      return sendLiveLaunchHtml(res, {
        title: 'خطا در اتصال به کلاس زنده',
        message: payload.error || 'امکان ایجاد جلسه کلاس آنلاین وجود نداشت.',
        backUrl: '/teacher',
        status,
      });
    }

    if (method === 'POST' && pathname === '/api/teacher/live-sso') {
      return readJsonBody(req)
        .catch(() => ({}))
        .then((body) => {
          const { status, payload } = resolveTeacherLiveSso({
            sessionId: Number(body && body.session_id),
            reqRoomId: String((body && body.room_id) || '').trim(),
            reqSchoolSlug: String((body && body.school_slug) || '').trim(),
            reqClassCode: String((body && body.class_code) || '').trim(),
          });
          return sendJson(res, status, payload);
        });
    }

    if (method === 'GET' && pathname === '/api/teacher/colleagues') {
      const scope = getAllowedScope(currentTeacher);
      const allSchools = db.prepare('SELECT id, slug, name, short_name, code FROM schools ORDER BY id ASC').all();
      const schools = scope ? allSchools.filter((s) => scope.slugs.has(s.slug)) : allSchools;
      const list = currentTeacher.is_super_admin
        ? db.prepare('SELECT * FROM teachers WHERE is_active = 1 ORDER BY is_super_admin DESC, id ASC').all().map(formatTeacherRow)
        : [formatTeacherRow(currentTeacher)];
      return sendJson(res, 200, {
        me: formatTeacherRow(currentTeacher),
        colleagues: list,
        schools,
      });
    }

    if (method === 'POST' && pathname === '/api/teacher/lesson-media') {
      const body = await readJsonBody(req, 12 * 1024 * 1024);
      const dataUrl = String(body.data_url || '').trim();
      const m = dataUrl.match(/^data:(image\/(jpeg|jpg|png|webp)|audio\/(mpeg|mp3|mp4|m4a|ogg|webm|wav|x-m4a));base64,([A-Za-z0-9+/=\s]+)$/i);
      if (!m) {
        return sendJson(res, 400, { error: 'فرمت فایل پشتیبانی نمی‌شود (تصویر JPG/PNG/WebP یا ویس MP3/M4A/OGG/WebM).' });
      }
      const rawMime = m[1].toLowerCase();
      const buf = Buffer.from(m[4].replace(/\s+/g, ''), 'base64');
      if (buf.length > 9 * 1024 * 1024) {
        return sendJson(res, 413, { error: 'حجم فایل حداکثر ۹ مگابایت است.' });
      }
      const extMap = {
        'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
        'audio/mpeg': '.mp3', 'audio/mp3': '.mp3', 'audio/mp4': '.m4a', 'audio/m4a': '.m4a',
        'audio/x-m4a': '.m4a', 'audio/ogg': '.ogg', 'audio/webm': '.webm', 'audio/wav': '.wav',
      };
      const ext = extMap[rawMime] || '.bin';
      const dir = path.join(UPLOADS_DIR, 'teacher_lessons');
      fs.mkdirSync(dir, { recursive: true });
      const fname = `tl_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
      fs.writeFileSync(path.join(dir, fname), buf);
      return sendJson(res, 201, { ok: true, url: '/api/public/teacher-media/' + encodeURIComponent(fname) });
    }

    if (method === 'GET' && pathname === '/api/teacher/lesson-posts') {
      const scope = getAllowedScope(currentTeacher);
      const rows = db
        .prepare(
          `SELECT l.*, t.full_name AS teacher_name, s.name AS school_name, s.code AS school_code
           FROM teacher_lessons l
           LEFT JOIN teachers t ON t.id = l.teacher_id
           LEFT JOIN schools s ON s.slug = l.school_slug
           ORDER BY l.id DESC`
        )
        .all();
      const filtered = scope ? rows.filter((r) => scope.slugs.has(r.school_slug)) : rows;
      return sendJson(res, 200, { ok: true, lessons: filtered });
    }

    if (method === 'POST' && pathname === '/api/teacher/lesson-posts') {
      const scope = getAllowedScope(currentTeacher);
      const body = await readJsonBody(req);
      const schoolSlug = String(body.school_slug || '').trim();
      const title = normalizePersianText(body.title || '');
      const subjectLabel = normalizePersianText(body.subject_label || currentTeacher.subject || 'ریاضی').slice(0, 60);
      const chapterLabel = normalizePersianText(body.chapter_label || '').slice(0, 80);
      const kindLabel = normalizePersianText(body.kind_label || 'درسنامه کامل').slice(0, 40);
      const caption = String(body.caption || '').trim().slice(0, 8000);
      const goldenNote = normalizePersianText(body.golden_note || '').slice(0, 1200);
      const tagsText = normalizePersianText(body.tags_text || '').slice(0, 240);
      const audioUrl = String(body.audio_url || '').trim().slice(0, 500);
      const imageUrl = String(body.image_url || '').trim().slice(0, 500);
      const linkUrl = String(body.link_url || '').trim().slice(0, 500);
      const visibility = currentTeacher.is_super_admin && body.visibility === 'all' ? 'all' : 'school';

      if (!schoolSlug) return sendJson(res, 400, { error: 'لطفاً مدرسه مقصد را انتخاب کنید.' });
      if (scope && !scope.slugs.has(schoolSlug)) {
        return sendJson(res, 403, { error: 'شما فقط مجاز به انتشار درسنامه برای مدرسه خودتان هستید.' });
      }
      if (!title || title.length < 3) return sendJson(res, 400, { error: 'عنوان درسنامه باید حداقل ۳ کاراکتر باشد.' });
      if (!caption || caption.length < 5) return sendJson(res, 400, { error: 'لطفاً متن یا کپشن درسنامه را بنویسید.' });

      const info = db
        .prepare(
          `INSERT INTO teacher_lessons
            (school_slug, teacher_id, title, subject_label, chapter_label, kind_label, caption, golden_note, tags_text, audio_url, image_url, link_url, visibility, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          schoolSlug, currentTeacher.id, title, subjectLabel, chapterLabel, kindLabel,
          caption, goldenNote, tagsText, audioUrl, imageUrl, linkUrl, visibility, new Date().toISOString()
        );
      return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/teacher/lesson-posts/')) {
      const postId = Number(pathname.split('/').pop());
      if (!postId) return sendJson(res, 400, { error: 'شناسه نامعتبر است.' });
      const row = db.prepare('SELECT * FROM teacher_lessons WHERE id = ?').get(postId);
      if (!row) return sendJson(res, 404, { error: 'درسنامه یافت نشد.' });
      const scope = getAllowedScope(currentTeacher);
      if (scope && !scope.slugs.has(row.school_slug)) {
        return sendJson(res, 403, { error: 'اجازه حذف این درسنامه را ندارید.' });
      }
      db.prepare('DELETE FROM teacher_lessons WHERE id = ?').run(postId);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'GET' && pathname === '/api/teacher/materials') {
      const scope = getAllowedScope(currentTeacher);
      const rows = db
        .prepare(
          `SELECT m.id, m.school_slug, m.title, m.description, m.chapter_key, m.link_url, m.created_at,
                  s.name AS school_name, s.code AS school_code, t.full_name AS teacher_name
           FROM school_materials m
           LEFT JOIN schools s ON s.slug = m.school_slug
           LEFT JOIN teachers t ON t.id = m.created_by_teacher_id
           ORDER BY m.id DESC`
        )
        .all();
      const filtered = scope ? rows.filter((r) => scope.slugs.has(r.school_slug)) : rows;
      return sendJson(res, 200, { ok: true, materials: filtered });
    }

    if (method === 'POST' && pathname === '/api/teacher/materials') {
      const scope = getAllowedScope(currentTeacher);
      const body = await readJsonBody(req);
      const schoolSlug = String(body.school_slug || '').trim();
      const title = normalizePersianText(body.title || '');
      const description = normalizePersianText(body.description || '');
      const chapterKey = String(body.chapter_key || '').trim().slice(0, 32);
      const linkUrl = String(body.link_url || '').trim().slice(0, 500);
      if (!schoolSlug) return sendJson(res, 400, { error: 'لطفاً مدرسه مقصد را انتخاب کنید.' });
      if (scope && !scope.slugs.has(schoolSlug)) {
        return sendJson(res, 403, { error: 'شما فقط مجاز به ثبت مطلب برای مدرسه اختصاص‌داده‌شده به خودتان هستید.' });
      }
      const schoolRow = db.prepare('SELECT id, slug FROM schools WHERE slug = ?').get(schoolSlug);
      if (!schoolRow) return sendJson(res, 404, { error: 'مدرسه انتخاب‌شده یافت نشد.' });
      if (!title || title.length < 3) return sendJson(res, 400, { error: 'عنوان مطلب باید حداقل ۳ کاراکتر باشد.' });
      const info = db
        .prepare(
          `INSERT INTO school_materials (school_slug, title, description, chapter_key, link_url, created_by_teacher_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(schoolSlug, title, description, chapterKey, linkUrl, currentTeacher.id, new Date().toISOString());
      return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
    }

    if (method === 'DELETE' && pathname.startsWith('/api/teacher/materials/')) {
      const matId = Number(pathname.split('/').pop());
      if (!matId) return sendJson(res, 400, { error: 'شناسه نامعتبر است.' });
      const row = db.prepare('SELECT * FROM school_materials WHERE id = ?').get(matId);
      if (!row) return sendJson(res, 404, { error: 'مطلب مورد نظر یافت نشد.' });
      const scope = getAllowedScope(currentTeacher);
      if (scope && !scope.slugs.has(row.school_slug)) {
        return sendJson(res, 403, { error: 'دسترسی حذف برای این مدرسه مجاز نیست.' });
      }
      db.prepare('DELETE FROM school_materials WHERE id = ?').run(matId);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'GET' && pathname === '/api/teacher/admin/settings') {
      if (!currentTeacher.is_super_admin) {
        return sendJson(res, 403, { error: 'این بخش فقط ویژه مدیر کل سامانه است.' });
      }
      const schools = db.prepare('SELECT id, slug, name, short_name, code FROM schools ORDER BY id ASC').all();
      return sendJson(res, 200, { settings: getSiteSettings(), schools });
    }

    if (method === 'POST' && pathname === '/api/teacher/admin/settings') {
      if (!currentTeacher.is_super_admin) {
        return sendJson(res, 403, { error: 'این بخش فقط ویژه مدیر کل سامانه است.' });
      }
      const body = await readJsonBody(req);
      const allowed = ['site_name', 'site_tagline', 'hero_subtitle', 'footer_text', 'reward_step_count', 'reward_step_bonus'];
      const upsert = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
      for (const k of allowed) {
        if (body[k] !== undefined && body[k] !== null) {
          let val = String(body[k]).trim();
          if (k === 'reward_step_count') {
            const n = Math.max(1, Math.min(100, Math.round(Number(toAsciiDigits(val)) || 10)));
            val = String(n);
          } else if (k === 'reward_step_bonus') {
            const n = Math.max(0.05, Math.min(5, Number(toAsciiDigits(val).replace(/[٫,\/]/g, '.')) || 0.25));
            val = String(Number(n.toFixed(2)));
          } else {
            val = normalizePersianText(val).slice(0, 260);
          }
          if (val) upsert.run(k, val);
        }
      }
      return sendJson(res, 200, { ok: true, settings: getSiteSettings() });
    }

    if (method === 'POST' && pathname === '/api/teacher/admin/schools') {
      if (!currentTeacher.is_super_admin) {
        return sendJson(res, 403, { error: 'این بخش فقط ویژه مدیر کل سامانه است.' });
      }
      const body = await readJsonBody(req);
      const id = Number(toAsciiDigits(body.id || 0));
      const name = normalizePersianText(body.name || '');
      const shortName = normalizePersianText(body.short_name || name);
      const code = toAsciiDigits(body.code || '').replace(/\D/g, '').trim();
      if (!name || name.length < 3) return sendJson(res, 400, { error: 'نام مدرسه معتبر نیست.' });
      if (!code || code.length < 3 || code.length > 8) return sendJson(res, 400, { error: 'کد مدرسه باید بین ۳ تا ۸ رقم باشد.' });

      const clash = db.prepare('SELECT id FROM schools WHERE code = ? AND id != ?').get(code, id || 0);
      if (clash) return sendJson(res, 409, { error: 'این کد مدرسه قبلاً برای مدرسه دیگری ثبت شده است.' });

      if (id) {
        db.prepare('UPDATE schools SET name = ?, short_name = ?, code = ? WHERE id = ?').run(name, shortName, code, id);
      } else {
        const slug = 'school-' + Date.now().toString(36);
        db.prepare('INSERT INTO schools (slug, name, short_name, code, created_at) VALUES (?, ?, ?, ?, ?)').run(slug, name, shortName, code, new Date().toISOString());
      }
      const schools = db.prepare('SELECT id, slug, name, short_name, code FROM schools ORDER BY id ASC').all();
      return sendJson(res, 200, { ok: true, schools });
    }

    if (method === 'POST' && pathname === '/api/teacher/preview-student') {
      const body = await readJsonBody(req);
      const sessionId = Number(toAsciiDigits(body.session_id || 0));
      let sess = sessionId ? db.prepare('SELECT school_id, class_code FROM sessions WHERE id = ?').get(sessionId) : null;
      if (!sess) {
        sess = db.prepare('SELECT school_id, class_code FROM sessions WHERE is_active = 1 ORDER BY id ASC LIMIT 1').get();
      }
      if (!sess) return sendJson(res, 404, { error: 'کلاس فعالی برای پیش‌نمایش یافت نشد.' });
      const token = signPayload(
        JSON.stringify({
          role: 'teacher_preview',
          schoolId: sess.school_id || 1,
          classCode: sess.class_code,
          teacherName: currentTeacher.full_name || 'معلم',
          iat: Date.now(),
        })
      );
      return sendJson(
        res,
        200,
        { ok: true, redirect: '/' },
        { 'Set-Cookie': buildCookie('madar_account_token', token, 60 * 60 * 4, true) }
      );
    }

    if (method === 'POST' && pathname === '/api/teacher/change-password') {
      const body = await readJsonBody(req);
      const currentPass = String(body.current_password || '').trim();
      const newPass = String(body.new_password || '').trim();
      if (!currentPass || !newPass) {
        return sendJson(res, 400, { error: 'لطفاً رمز فعلی و رمز جدید را وارد کنید.' });
      }
      if (newPass.length < 8) {
        return sendJson(res, 400, { error: 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد.' });
      }
      if (!verifyPassword(currentPass, currentTeacher.password_hash)) {
        return sendJson(res, 401, { error: 'رمز عبور فعلی نادرست است.' });
      }
      db.prepare('UPDATE teachers SET password_hash = ? WHERE id = ?').run(hashPassword(newPass), currentTeacher.id);
      return sendJson(res, 200, { ok: true, message: 'رمز عبور شما با موفقیت تغییر یافت.' });
    }

    if (method === 'POST' && pathname === '/api/teacher/students/reset-password') {
      const body = await readJsonBody(req);
      const studentId = Number(toAsciiDigits(body.student_id || 0));
      if (!studentId) return sendJson(res, 400, { error: 'شناسه دانش‌آموز نامعتبر است.' });
      const st = db.prepare('SELECT account_id FROM students WHERE id = ?').get(studentId);
      if (!st || !st.account_id) return sendJson(res, 404, { error: 'حساب دانش‌آموز یافت نشد.' });
      db.prepare("UPDATE student_accounts SET password_hash = '' WHERE id = ?").run(st.account_id);
      return sendJson(res, 200, { ok: true, message: 'رمز عبور دانش‌آموز بازنشانی شد؛ در ورود بعدی رمز جدید انتخاب می‌کند.' });
    }

    if (method === 'POST' && pathname === '/api/teacher/colleagues') {
      if (!currentTeacher.is_super_admin) {
        return sendJson(res, 403, { error: 'فقط مدیر کل سامانه مجاز به افزودن همکار جدید است.' });
      }
      const body = await readJsonBody(req);
      const fullName = normalizePersianText(body.full_name || '');
      const subject = normalizePersianText(body.subject || 'ریاضی') || 'ریاضی';
      const phone = toAsciiDigits(String(body.phone || '').trim());
      const bio = normalizePersianText(body.bio || '');
      const nid = normalizeNationalId(toAsciiDigits(body.national_id || ''));
      const initPassword = String(body.password || '').trim();
      const schoolSlugs = Array.isArray(body.school_slugs) && body.school_slugs.length ? body.school_slugs : ['bahonar', 'yekebagh'];

      if (!fullName || fullName.length < 3) {
        return sendJson(res, 400, { error: 'لطفاً نام و نام خانوادگی معلم را وارد کنید.' });
      }
      if (!nid) {
        return sendJson(res, 400, { error: 'کد ملی واردشده معتبر نیست (باید کد ملی ۱۰ رقمی معتبر ایران باشد).' });
      }
      if (!initPassword || initPassword.length < 6) {
        return sendJson(res, 400, { error: 'لطفاً یک رمز عبور اختصاصی (حداقل ۶ کاراکتر) برای همکار تعیین کنید.' });
      }

      const nidHash = hashNationalId(nid, SECRET);
      const nidEnc = encryptNationalId(nid, SECRET);
      const passHash = hashPassword(initPassword);
      const existing = db.prepare('SELECT id FROM teachers WHERE national_id_hash = ?').get(nidHash);
      if (existing) {
        db.prepare('UPDATE teachers SET full_name = ?, subject = ?, phone = ?, password_hash = ?, school_slugs_json = ?, bio = ?, is_active = 1 WHERE id = ?')
          .run(fullName, subject, phone, passHash, JSON.stringify(schoolSlugs), bio, existing.id);
        const updated = db.prepare('SELECT * FROM teachers WHERE id = ?').get(existing.id);
        return sendJson(res, 200, { ok: true, colleague: formatTeacherRow(updated) });
      }

      const ins = db.prepare(`
        INSERT INTO teachers (full_name, subject, phone, national_id_hash, national_id_enc, password_hash, school_slugs_json, is_super_admin, is_active, bio, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)
      `).run(fullName, subject, phone, nidHash, nidEnc, passHash, JSON.stringify(schoolSlugs), bio, new Date().toISOString());
      const created = db.prepare('SELECT * FROM teachers WHERE id = ?').get(Number(ins.lastInsertRowid));
      return sendJson(res, 201, { ok: true, colleague: formatTeacherRow(created) });
    }

    const delColleagueMatch = pathname.match(/^\/api\/teacher\/colleagues\/(\d+)$/);
    if (method === 'DELETE' && delColleagueMatch) {
      if (!currentTeacher.is_super_admin) {
        return sendJson(res, 403, { error: 'فقط مدیر کل مجاز به حذف همکار است.' });
      }
      const tid = Number(delColleagueMatch[1]);
      const target = db.prepare('SELECT * FROM teachers WHERE id = ?').get(tid);
      if (!target) return sendJson(res, 404, { error: 'معلم یافت نشد.' });
      if (target.is_super_admin) return sendJson(res, 400, { error: 'امکان حذف مدیر کل وجود ندارد.' });
      db.prepare('UPDATE teachers SET is_active = 0 WHERE id = ?').run(tid);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'GET' && pathname === '/api/teacher/activity') {
      if (!currentTeacher.is_super_admin) {
        return sendJson(res, 403, { error: 'آمار کل سایت و آخرین ورود همه کاربران فقط ویژه مدیر کل سامانه است.' });
      }
      const accounts = db
        .prepare(
          `SELECT a.id, a.full_name, a.grade, a.class_code, a.last_login_at, a.last_seen_at,
                  COALESCE(a.login_count, 0) AS login_count,
                  s.name AS school_name, s.short_name AS school_short_name
           FROM student_accounts a
           JOIN schools s ON s.id = a.school_id
           ORDER BY COALESCE(a.last_seen_at, a.last_login_at, '') DESC, s.id ASC, a.class_code ASC, a.full_name ASC`
        )
        .all();
      const dailyHistory = db
        .prepare('SELECT day, page_views, unique_visitors FROM site_daily_stats ORDER BY day DESC LIMIT 14')
        .all();
      return sendJson(res, 200, {
        stats: getPublicSiteStats(),
        accounts,
        dailyHistory,
      });
    }

    if (method === 'GET' && pathname === '/api/teacher/overview') {
      const scope = getAllowedScope(currentTeacher);
      const allSessions = db
        .prepare('SELECT * FROM sessions ORDER BY class_code ASC, id ASC')
        .all()
        .map(formatSessionForTeacher);
      const sessions = scope ? allSessions.filter((s) => scope.ids.has(Number(s.school_id))) : allSessions;
      const requestedId = Number(parsedUrl.searchParams.get('sessionId'));
      let mySchoolSlugs = [];
      try { mySchoolSlugs = JSON.parse((currentTeacher && currentTeacher.school_slugs_json) || '[]'); } catch {}
      const mySchoolRows = mySchoolSlugs.length
        ? db.prepare('SELECT id, slug FROM schools').all().filter((s) => mySchoolSlugs.includes(s.slug))
        : [];
      const mySchoolIds = new Set(mySchoolRows.map((r) => Number(r.id)));
      const defaultSession =
        (currentTeacher.is_super_admin && mySchoolIds.size
          ? sessions.find((s) => mySchoolIds.has(Number(s.school_id)))
          : null) || sessions[0] || null;
      const currentSession =
        (requestedId && sessions.find((s) => s.id === requestedId)) || defaultSession;

      if (!currentSession) {
        return sendJson(res, 200, { sessions: [], currentSession: null, students: [], questions: [] });
      }

      const students = db
        .prepare('SELECT * FROM students WHERE session_id = ? ORDER BY id ASC')
        .all(currentSession.id);

      const questions = db
        .prepare('SELECT * FROM questions WHERE session_id = ? ORDER BY sort_order ASC, id ASC')
        .all(currentSession.id)
        .map(formatQuestionForTeacher);

      const answers = db
        .prepare('SELECT * FROM answers WHERE session_id = ?')
        .all(currentSession.id);

      const uploadRows = db
        .prepare('SELECT * FROM student_uploads WHERE session_id = ? ORDER BY id ASC')
        .all(currentSession.id);

      const answersByStudent = new Map();
      for (const a of answers) {
        if (!answersByStudent.has(a.student_id)) answersByStudent.set(a.student_id, []);
        answersByStudent.get(a.student_id).push({
          ...a,
          file_url: a.file_path ? `/api/teacher/uploads/${encodeURIComponent(a.file_path)}` : null,
        });
      }

      const uploadsByStudent = new Map();
      for (const u of uploadRows) {
        if (!uploadsByStudent.has(u.student_id)) uploadsByStudent.set(u.student_id, []);
        uploadsByStudent.get(u.student_id).push({
          id: u.id,
          question_id: u.question_id,
          file_path: u.file_path,
          file_url: `/api/teacher/uploads/${encodeURIComponent(u.file_path)}`,
          file_size_bytes: u.file_size_bytes || 0,
          mime_type: u.mime_type || MIME_TYPES[path.extname(u.file_path).toLowerCase()] || '',
          original_name: u.original_name || '',
          is_pdf: u.file_path.toLowerCase().endsWith('.pdf'),
          created_at: u.created_at,
        });
      }

      const sharedQuestions = questions.filter((q) => q.target_student_id === null);
      const personalQuestionsByStudent = new Map();
      for (const q of questions) {
        if (q.target_student_id !== null) {
          if (!personalQuestionsByStudent.has(q.target_student_id)) {
            personalQuestionsByStudent.set(q.target_student_id, []);
          }
          personalQuestionsByStudent.get(q.target_student_id).push(q);
        }
      }

      const enrichedStudents = students.map((st) => {
        const stAnswers = answersByStudent.get(st.id) || [];
        const baseUploads = uploadsByStudent.get(st.id) || [];
        const studentQuestions = [
          ...sharedQuestions,
          ...(personalQuestionsByStudent.get(st.id) || []),
        ].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
        const enriched = buildEnrichedTeacherStudent(st, studentQuestions, stAnswers, baseUploads);
        if (st.account_id) {
          const rw = computeAccountRewards(st.account_id);
          const study = getAccountStudyStats(st.account_id);
          enriched.bonus_grade = rw.bonus_grade;
          enriched.total_correct_all = rw.total_correct;
          enriched.study_minutes_total = study.total_minutes;
          enriched.study_minutes_week = study.week_minutes;
        }
        return enriched;
      });

      const perStudentQuestionCount =
        sharedQuestions.length +
        Math.max(0, ...Array.from(personalQuestionsByStudent.values(), (arr) => arr.length));

      const allSchools = db.prepare('SELECT id, slug, name, short_name, code FROM schools ORDER BY id ASC').all();
      const schools = scope ? allSchools.filter((s) => scope.slugs.has(s.slug)) : allSchools;

      return sendJson(res, 200, {
        schools,
        my_school_slugs: mySchoolSlugs,
        is_super_admin: Boolean(currentTeacher.is_super_admin),
        sessions,
        currentSession: {
          ...currentSession,
          per_student_question_count: perStudentQuestionCount,
        },
        students: enrichedStudents,
        questions,
      });
    }

    const loadTeacherStudentDetail = (st) => {
      const questions = db
        .prepare(
          `SELECT * FROM questions
           WHERE session_id = ? AND (target_student_id IS NULL OR target_student_id = ?)
           ORDER BY sort_order ASC, id ASC`
        )
        .all(st.session_id, st.id)
        .map(formatQuestionForTeacher);
      const answers = db
        .prepare('SELECT * FROM answers WHERE student_id = ?')
        .all(st.id)
        .map((a) => ({
          ...a,
          file_url: a.file_path ? `/api/teacher/uploads/${encodeURIComponent(a.file_path)}` : null,
        }));
      const baseUploads = getStudentUploadsList(st.id, '/api/teacher/uploads/');
      return buildEnrichedTeacherStudent(st, questions, answers, baseUploads);
    };

    const teacherStudentDetailMatch = pathname.match(/^\/api\/teacher\/students\/(\d+)$/);
    if (method === 'GET' && teacherStudentDetailMatch) {
      const studentId = Number(teacherStudentDetailMatch[1]);
      const st = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
      if (!st) return sendJson(res, 404, { error: 'دانش‌آموز یافت نشد.' });
      const session = formatSessionForTeacher(
        db.prepare('SELECT * FROM sessions WHERE id = ?').get(st.session_id)
      );
      const enriched = loadTeacherStudentDetail(st);
      return sendJson(res, 200, {
        student: enriched,
        session,
        assigned_questions: enriched.assigned_questions,
        answers: enriched.answers,
        uploads: enriched.uploads,
      });
    }

    const studentGradeMatch = pathname.match(/^\/api\/teacher\/students\/(\d+)\/grade$/);
    if (method === 'POST' && studentGradeMatch) {
      const studentId = Number(studentGradeMatch[1]);
      const st = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
      if (!st) return sendJson(res, 404, { error: 'دانش‌آموز یافت نشد.' });
      return readJsonBody(req).then((body) => {
        const rawMax =
          body.descriptiveMax !== undefined ? body.descriptiveMax : body.descriptive_max;
        const descriptiveMax =
          rawMax !== undefined && rawMax !== null && rawMax !== ''
            ? Number(toAsciiDigits(rawMax).replace(/[٫,]/g, '.'))
            : Number(st.descriptive_max || 20);
        if (!Number.isFinite(descriptiveMax) || descriptiveMax <= 0 || descriptiveMax > 1000) {
          return sendJson(res, 400, { error: 'سقف نمره تشریحی نامعتبر است.' });
        }

        const rawScore =
          body.descriptiveScore !== undefined ? body.descriptiveScore : body.descriptive_score;
        let descriptiveScore = st.descriptive_score ?? null;
        if (rawScore === null || rawScore === '') {
          descriptiveScore = null;
        } else if (rawScore !== undefined) {
          const parsedScore = Number(toAsciiDigits(rawScore).replace(/[٫,]/g, '.'));
          if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > descriptiveMax) {
            return sendJson(res, 400, {
              error: `نمره تشریحی باید عددی بین ۰ تا ${descriptiveMax} باشد.`,
            });
          }
          descriptiveScore = Math.round(parsedScore * 100) / 100;
        }

        const rawFeedback =
          body.teacherFeedback !== undefined ? body.teacherFeedback : body.teacher_feedback;
        const teacherFeedback =
          rawFeedback !== undefined
            ? String(rawFeedback || '').trim().slice(0, 4000)
            : st.teacher_feedback || '';

        const rawBadge =
          body.neatnessBadge !== undefined ? body.neatnessBadge : body.neatness_badge;
        const neatnessBadge =
          rawBadge !== undefined
            ? rawBadge === true || rawBadge === 1 || rawBadge === '1' || rawBadge === 'true'
              ? 1
              : 0
            : st.neatness_badge
              ? 1
              : 0;

        const gradedAt = new Date().toISOString();
        db.prepare(
          `UPDATE students
           SET descriptive_score = ?, descriptive_max = ?, teacher_feedback = ?, neatness_badge = ?, graded_at = ?
           WHERE id = ?`
        ).run(descriptiveScore, descriptiveMax, teacherFeedback, neatnessBadge, gradedAt, studentId);

        const updatedSt = db.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
        const enriched = loadTeacherStudentDetail(updatedSt);
        return sendJson(res, 200, { ok: true, student: enriched });
      });
    }

    if (method === 'POST' && pathname === '/api/teacher/sessions') {
      return readJsonBody(req).then((body) => {
        const classCode = toAsciiDigits(String(body.classCode || body.class_code || '701').trim()) || '701';
        const title = String(body.title || '').trim();
        const description = String(body.description || '').trim();
        const durationRaw = body.durationMinutes !== undefined ? body.durationMinutes : body.duration_minutes;
        const durationMinutes = Math.max(0, Number(toAsciiDigits(durationRaw ?? 0)) || 0);
        const isActiveRaw = body.is_active !== undefined ? body.is_active : body.isActive;
        const isActive = isActiveRaw !== undefined ? (isActiveRaw ? 1 : 0) : 1;
        const mode = body.mode === 'exam' ? 'exam' : 'practice';
        const rawSchoolId = Number(toAsciiDigits(body.school_id ?? body.schoolId ?? 0));
        const validSchool = rawSchoolId
          ? db.prepare('SELECT id FROM schools WHERE id = ?').get(rawSchoolId)
          : db.prepare('SELECT id FROM schools ORDER BY id ASC LIMIT 1').get();
        const schoolId = validSchool ? validSchool.id : 1;
        const inferredGrade = /(?:^|-)9\d{2}$/.test(classCode)
          ? 9
          : /(?:^|-)8\d{2}$/.test(classCode)
            ? 8
            : 7;
        const rawGrade = Number(toAsciiDigits(body.grade ?? 0));
        const grade = [7, 8, 9].includes(rawGrade) ? rawGrade : inferredGrade;
        const rawNotes = body.lesson_notes !== undefined ? body.lesson_notes : body.lessonNotes;
        const lessonNotes =
          rawNotes === undefined || rawNotes === null
            ? ''
            : typeof rawNotes === 'object'
              ? JSON.stringify(rawNotes)
              : String(rawNotes);
        const lessonAudioUrl = String(
          body.lesson_audio_url !== undefined ? body.lesson_audio_url : body.lessonAudioUrl || ''
        ).trim();

        if (!title) {
          return sendJson(res, 400, { error: 'عنوان تمرین الزامی است.' });
        }
        const now = new Date().toISOString();
        const resInsert = db
          .prepare(
            `INSERT INTO sessions (school_id, grade, class_code, title, description, duration_minutes, is_active, created_at, mode, lesson_notes, lesson_audio_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(schoolId, grade, classCode, title, description, durationMinutes, isActive, now, mode, lessonNotes, lessonAudioUrl);
        return sendJson(res, 201, { id: Number(resInsert.lastInsertRowid) });
      });
    }

    const sessionPatchMatch = pathname.match(/^\/api\/teacher\/sessions\/(\d+)$/);
    if (method === 'PATCH' && sessionPatchMatch) {
      const id = Number(sessionPatchMatch[1]);
      return readJsonBody(req).then((body) => {
        const existing = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
        if (!existing) return sendJson(res, 404, { error: 'تمرین یافت نشد.' });
        const isActiveRaw = body.is_active !== undefined ? body.is_active : body.isActive;
        const isActive = isActiveRaw !== undefined ? (isActiveRaw ? 1 : 0) : existing.is_active;
        const title = body.title !== undefined ? String(body.title).trim() : existing.title;
        const description =
          body.description !== undefined ? String(body.description).trim() : existing.description;
        const durationRaw =
          body.duration_minutes !== undefined ? body.duration_minutes : body.durationMinutes;
        const durationMinutes =
          durationRaw !== undefined
            ? Math.max(0, Number(toAsciiDigits(durationRaw ?? 0)) || 0)
            : existing.duration_minutes;
        const mode =
          body.mode !== undefined
            ? body.mode === 'exam'
              ? 'exam'
              : 'practice'
            : existing.mode || 'practice';
        const rawNotes = body.lesson_notes !== undefined ? body.lesson_notes : body.lessonNotes;
        const lessonNotes =
          rawNotes !== undefined
            ? rawNotes === null
              ? ''
              : typeof rawNotes === 'object'
                ? JSON.stringify(rawNotes)
                : String(rawNotes)
            : existing.lesson_notes || '';
        const rawAudio =
          body.lesson_audio_url !== undefined ? body.lesson_audio_url : body.lessonAudioUrl;
        const lessonAudioUrl =
          rawAudio !== undefined ? String(rawAudio || '').trim() : existing.lesson_audio_url || '';

        db.prepare(
          `UPDATE sessions
           SET title = ?, description = ?, duration_minutes = ?, is_active = ?, mode = ?, lesson_notes = ?, lesson_audio_url = ?
           WHERE id = ?`
        ).run(
          title || existing.title,
          description,
          durationMinutes,
          isActive,
          mode,
          lessonNotes,
          lessonAudioUrl,
          id
        );
        const updated = formatSessionForTeacher(
          db.prepare('SELECT * FROM sessions WHERE id = ?').get(id)
        );
        return sendJson(res, 200, { ok: true, session: updated });
      });
    }

    if (method === 'POST' && pathname === '/api/teacher/students/bulk') {
      return readJsonBody(req).then((body) => {
        const sessionId = Number(toAsciiDigits(body.sessionId || ''));
        const names = parseStudentImportLines(body.namesText);
        if (!sessionId || names.length === 0) {
          return sendJson(res, 400, { error: 'حداقل یک نام وارد کنید.' });
        }
        const existing = new Set(
          db
            .prepare('SELECT full_name FROM students WHERE session_id = ?')
            .all(sessionId)
            .map((r) => normalizePersianText(r.full_name))
        );
        const insert = db.prepare('INSERT INTO students (session_id, full_name) VALUES (?, ?)');
        let added = 0;
        db.exec('BEGIN');
        try {
          for (const name of names) {
            if (!existing.has(name)) {
              insert.run(sessionId, name);
              existing.add(name);
              added++;
            }
          }
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
        return sendJson(res, 200, { ok: true, added });
      });
    }

    const studentDeleteMatch = pathname.match(/^\/api\/teacher\/students\/(\d+)$/);
    if (method === 'DELETE' && studentDeleteMatch) {
      const id = Number(studentDeleteMatch[1]);
      db.prepare('DELETE FROM students WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    const studentUnlockMatch = pathname.match(/^\/api\/teacher\/students\/(\d+)\/unlock$/);
    if (method === 'POST' && studentUnlockMatch) {
      const id = Number(studentUnlockMatch[1]);
      return readJsonBody(req).then(async (body) => {
        const st = db.prepare('SELECT id FROM students WHERE id = ?').get(id);
        if (!st) {
          return sendJson(res, 404, { error: 'دانش‌آموز یافت نشد.' });
        }
        const mode = body.mode === 'device_only' ? 'device_only' : 'full_reset';
        if (mode === 'device_only') {
          db.prepare('UPDATE students SET device_token = NULL WHERE id = ?').run(id);
          return sendJson(res, 200, { ok: true, mode });
        }

        const filesToDelete = new Set();
        db.exec('BEGIN IMMEDIATE');
        try {
          const uploadRows = db
            .prepare('SELECT file_path FROM student_uploads WHERE student_id = ?')
            .all(id);
          for (const row of uploadRows) {
            if (row.file_path) filesToDelete.add(path.basename(row.file_path));
          }
          const answerRows = db
            .prepare("SELECT file_path FROM answers WHERE student_id = ? AND file_path IS NOT NULL AND file_path != ''")
            .all(id);
          for (const row of answerRows) {
            if (row.file_path) filesToDelete.add(path.basename(row.file_path));
          }

          db.prepare('DELETE FROM student_uploads WHERE student_id = ?').run(id);
          db.prepare('DELETE FROM answers WHERE student_id = ?').run(id);
          db.prepare(
            `UPDATE students
             SET phone = NULL, device_token = NULL, entered_at = NULL, submitted_at = NULL,
                 access_code = '', descriptive_score = NULL, descriptive_max = 20,
                 teacher_feedback = '', neatness_badge = 0, graded_at = NULL
             WHERE id = ?`
          ).run(id);
          db.exec('COMMIT');
        } catch (err) {
          try {
            db.exec('ROLLBACK');
          } catch {}
          throw err;
        }

        for (const safeName of filesToDelete) {
          await fs.promises.unlink(path.join(UPLOADS_DIR, safeName)).catch(() => {});
        }
        return sendJson(res, 200, { ok: true, mode, cleared_files: filesToDelete.size });
      });
    }

    if (method === 'POST' && pathname === '/api/teacher/questions') {
      return readJsonBody(req).then((body) => {
        const sessionId = Number(toAsciiDigits(body.sessionId || ''));
        const type = body.type;
        const prompt = String(body.prompt || '').trim();
        const correctAnswer = String(body.correctAnswer || '').trim();
        const hint = String(body.hint || '').trim();
        const rawDiagram =
          body.diagram_json !== undefined ? body.diagram_json : body.diagram;
        let diagramJson = '';
        if (rawDiagram !== undefined && rawDiagram !== null && rawDiagram !== '') {
          if (typeof rawDiagram === 'object') {
            diagramJson = JSON.stringify(rawDiagram);
          } else {
            const trimmed = String(rawDiagram).trim();
            if (trimmed) {
              try {
                const parsed = JSON.parse(trimmed);
                if (!parsed || typeof parsed !== 'object') {
                  return sendJson(res, 400, { error: 'ساختار JSON نمودار نامعتبر است.' });
                }
                diagramJson = JSON.stringify(parsed);
              } catch {
                return sendJson(res, 400, { error: 'ساختار JSON نمودار نامعتبر است.' });
              }
            }
          }
        }
        const targetStudentId = body.targetStudentId ? Number(toAsciiDigits(body.targetStudentId)) : null;
        if (!sessionId || !['mcq', 'text', 'upload'].includes(type) || !prompt) {
          return sendJson(res, 400, { error: 'مشخصات سوال کامل نیست.' });
        }
        let options = [];
        let correctOption = null;
        if (type === 'mcq') {
          options = Array.isArray(body.options)
            ? body.options.map((o) => String(o || '').trim()).filter(Boolean)
            : [];
          if (options.length < 2) {
            return sendJson(res, 400, { error: 'سوال تستی باید حداقل ۲ گزینه داشته باشد.' });
          }
          if (
            body.correctOption !== null &&
            body.correctOption !== undefined &&
            body.correctOption !== ''
          ) {
            const idx = Number(toAsciiDigits(body.correctOption));
            if (idx >= 0 && idx < options.length) correctOption = idx;
          }
        }
        const maxOrder = db
          .prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM questions WHERE session_id = ?')
          .get(sessionId).m;
        const resQ = db
          .prepare(
            `INSERT INTO questions (session_id, target_student_id, sort_order, type, prompt, options_json, correct_option, correct_answer, hint, diagram_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            sessionId,
            targetStudentId,
            maxOrder + 1,
            type,
            prompt,
            JSON.stringify(options),
            correctOption,
            correctAnswer,
            hint,
            diagramJson
          );
        return sendJson(res, 201, { id: Number(resQ.lastInsertRowid) });
      });
    }

    if (method === 'POST' && pathname === '/api/teacher/audio') {
      return readBodyBuffer(req, MAX_UPLOAD_BYTES).then(async (buf) => {
        const { fileBuf, originalName, partContentType } = extractUploadedFile(req, buf);
        const detected = detectAudioType(fileBuf);
        if (!detected) {
          return sendJson(res, 400, {
            error: 'فرمت فایل صوتی پشتیبانی نمی‌شود. فقط MP3، OGG، WebM یا MP4/M4A (حداکثر ۱۰ مگابایت) مجاز است.',
          });
        }
        if (
          partContentType &&
          partContentType !== 'application/octet-stream' &&
          !['audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/webm', 'audio/mp4', 'audio/x-m4a'].includes(
            partContentType
          )
        ) {
          return sendJson(res, 400, {
            error: 'نوع فایل صوتی مجاز نیست. فقط فرمت‌های MP3، OGG، WebM یا MP4/M4A مجاز است.',
          });
        }

        const filename = `audio_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${detected.ext}`;
        await fs.promises.writeFile(path.join(UPLOADS_DIR, filename), fileBuf);
        const url = `/api/public/audio/${encodeURIComponent(filename)}`;
        return sendJson(res, 200, {
          ok: true,
          filename,
          url,
          audio_url: url,
          mime_type: detected.mime,
          file_size_bytes: fileBuf.length,
          original_name: originalName,
        });
      });
    }

    const questionDeleteMatch = pathname.match(/^\/api\/teacher\/questions\/(\d+)$/);
    if (method === 'DELETE' && questionDeleteMatch) {
      const id = Number(questionDeleteMatch[1]);
      db.prepare('DELETE FROM questions WHERE id = ?').run(id);
      return sendJson(res, 200, { ok: true });
    }

    const uploadMatch = pathname.match(/^\/api\/teacher\/uploads\/([a-zA-Z0-9._-]+)$/);
    if (method === 'GET' && uploadMatch) {
      const safeName = path.basename(uploadMatch[1]);
      const fullPath = path.join(UPLOADS_DIR, safeName);
      if (!fs.existsSync(fullPath)) {
        return sendText(res, 404, 'فایل مورد نظر یافت نشد.');
      }
      const ext = path.extname(safeName).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=3600',
      });
      return fs.createReadStream(fullPath).pipe(res);
    }

    const csvMatch = pathname.match(/^\/api\/teacher\/sessions\/(\d+)\/export\.csv$/);
    if (method === 'GET' && csvMatch) {
      const sessionId = Number(csvMatch[1]);
      const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
      if (!session) {
        return sendJson(res, 404, { error: 'تمرین مورد نظر یافت نشد.' });
      }
      const students = db
        .prepare('SELECT * FROM students WHERE session_id = ? ORDER BY id ASC')
        .all(sessionId);
      const questions = db
        .prepare('SELECT * FROM questions WHERE session_id = ? ORDER BY sort_order ASC, id ASC')
        .all(sessionId);
      const answers = db.prepare('SELECT * FROM answers WHERE session_id = ?').all(sessionId);
      const uploadRows = db
        .prepare('SELECT * FROM student_uploads WHERE session_id = ? ORDER BY id ASC')
        .all(sessionId);

      const ansMap = new Map();
      for (const a of answers) ansMap.set(`${a.student_id}:${a.question_id}`, a);

      const uploadsByStudent = new Map();
      for (const u of uploadRows) {
        if (!uploadsByStudent.has(u.student_id)) uploadsByStudent.set(u.student_id, []);
        uploadsByStudent.get(u.student_id).push(u);
      }

      const sharedQuestions = questions.filter((q) => q.target_student_id === null);
      const personalByStudent = new Map();
      for (const q of questions) {
        if (q.target_student_id !== null) {
          if (!personalByStudent.has(q.target_student_id)) {
            personalByStudent.set(q.target_student_id, []);
          }
          personalByStudent.get(q.target_student_id).push(q);
        }
      }
      const maxPersonalSlots = Math.max(
        0,
        ...Array.from(personalByStudent.values(), (arr) => arr.length)
      );

      const formatAnsCell = (q, a) => {
        if (!a) return '';
        if (q.type === 'mcq') {
          const opts = JSON.parse(q.options_json || '[]');
          const choice = a.selected_option !== null ? opts[a.selected_option] || '' : '';
          if (q.correct_option !== null && a.selected_option !== null) {
            return `${choice} (${a.selected_option === q.correct_option ? 'صحیح' : 'غلط'})`;
          }
          return choice;
        }
        if (a.file_path) {
          return `فایل: ${a.file_path} (${Math.round((a.file_size_bytes || 0) / 1024)} KB)`;
        }
        return a.text_answer || '';
      };

      const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
      const sessionMode = session.mode === 'exam' ? 'آزمون' : 'تمرین آموزشی';
      const sessionAudio = session.lesson_audio_url || '';
      const sessionHasNotes = session.lesson_notes ? 'دارد' : 'ندارد';
      const headers = [
        'کلاس',
        'حالت جلسه',
        'درسنامه',
        'لینک صوتی درس',
        'نام و نام خانوادگی',
        'شماره همراه',
        'کد پیگیری',
        'وضعیت',
        'زمان ورود',
        'زمان ثبت نهایی',
        'نمره تستی',
        'نمره تشریحی',
        'سقف نمره تشریحی',
        'نشان خط خوش',
        'بازخورد معلم',
        'زمان نمره‌دهی',
        'برگه‌های ارسالی',
        ...sharedQuestions.map((q, i) => `سوال مشترک ${i + 1}: ${q.prompt.slice(0, 40)}`),
        ...Array.from({ length: maxPersonalSlots }, (_, i) => `سوال اختصاصی ${i + 1}`),
      ];
      const rows = [headers.map(escapeCsv).join(',')];

      for (const st of students) {
        const status = st.submitted_at ? 'ثبت نهایی' : st.entered_at ? 'در حال حل' : 'وارد نشده';
        const personalQs = personalByStudent.get(st.id) || [];
        const allStudentQs = [...sharedQuestions, ...personalQs];
        let mcqCorrect = 0;
        let mcqTotal = 0;
        for (const q of allStudentQs) {
          if (q.type === 'mcq' && q.correct_option !== null) {
            mcqTotal++;
            const a = ansMap.get(`${st.id}:${q.id}`);
            if (a && a.selected_option === q.correct_option) mcqCorrect++;
          }
        }
        const stUploads = uploadsByStudent.get(st.id) || [];
        const filesSummary = stUploads
          .map((u) => `${u.file_path} (${Math.round((u.file_size_bytes || 0) / 1024)} KB)`)
          .join(' | ');

        const sharedCols = sharedQuestions.map((q) =>
          formatAnsCell(q, ansMap.get(`${st.id}:${q.id}`))
        );
        const personalCols = Array.from({ length: maxPersonalSlots }, (_, i) => {
          const q = personalQs[i];
          if (!q) return '';
          const ansText = formatAnsCell(q, ansMap.get(`${st.id}:${q.id}`));
          const extra = [q.hint ? `نکته: ${q.hint}` : '', q.diagram_json ? 'دارای نمودار' : '']
            .filter(Boolean)
            .join(' | ');
          return `${q.prompt.slice(0, 50)}${extra ? ` [${extra}]` : ''} => ${ansText || 'بدون پاسخ'}`;
        });

        rows.push(
          [
            session ? session.class_code : '',
            sessionMode,
            sessionHasNotes,
            sessionAudio,
            st.full_name,
            st.phone || '',
            st.access_code || '',
            status,
            st.entered_at || '',
            st.submitted_at || '',
            mcqTotal > 0 ? `${mcqCorrect}/${mcqTotal}` : '',
            st.descriptive_score !== null && st.descriptive_score !== undefined
              ? st.descriptive_score
              : '',
            st.descriptive_max ?? 20,
            st.neatness_badge ? 'دارد' : '',
            st.teacher_feedback || '',
            st.graded_at || '',
            filesSummary,
            ...sharedCols,
            ...personalCols,
          ]
            .map(escapeCsv)
            .join(',')
        );
      }

      const bom = '\uFEFF';
      const safeFileCode = String(session.class_code || sessionId).replace(/[^a-zA-Z0-9_-]/g, '_') || String(sessionId);
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Disposition': `attachment; filename="class-${safeFileCode}-${sessionId}.csv"`,
        ...SECURITY_HEADERS,
      });
      return res.end(bom + rows.join('\r\n'));
    }
  }

  return sendJson(res, 404, { error: 'صفحه یا مسیر درخواستی یافت نشد.' });
}

const STUDENT_STATIC_ROUTES = new Set([
  '/',
  '/index.html',
  '/learn',
  '/learn/lessons',
  '/learn/practice',
  '/classes',
  '/profile',
  '/profile/exercise',
  '/profile/grades',
]);

function normalizePathname(pathname) {
  if (pathname.length <= 1) return pathname;
  return pathname.replace(/\/+$/, '') || '/';
}

function isStudentAppRoute(normalizedPath) {
  if (STUDENT_STATIC_ROUTES.has(normalizedPath)) {
    return true;
  }
  return /^\/classes\/[^/.]+$/.test(normalizedPath);
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, 'http://localhost');
    const pathname = parsedUrl.pathname;

    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, parsedUrl);
      return;
    }

    const normalizedPath = normalizePathname(pathname);
    if (pathname === '/robots.txt') {
      const robots = [
        'User-agent: *',
        'Allow: /',
        'Disallow: /teacher',
        'Disallow: /teacher.html',
        'Disallow: /api/',
        'Disallow: /uploads/',
        'Sitemap: https://riazi.cringeworld.ir/sitemap.xml',
        '',
      ].join('\n');
      res.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      });
      return res.end(robots);
    }
    if (pathname === '/sitemap.xml') {
      const today = getTehranDayKey();
      const urls = [
        { loc: 'https://riazi.cringeworld.ir/', priority: '1.0', freq: 'daily' },
        { loc: 'https://riazi.cringeworld.ir/lessons', priority: '0.9', freq: 'weekly' },
      ];
      const xml =
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls
          .map(
            (u) =>
              `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.priority}</priority></url>`
          )
          .join('\n') +
        '\n</urlset>\n';
      res.writeHead(200, {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      });
      return res.end(xml);
    }
    if (pathname === '/og-cover.svg') {
      const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4f46e5"/>
      <stop offset="100%" stop-color="#047857"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="140" cy="110" r="180" fill="rgba(255,255,255,0.08)"/>
  <circle cx="1070" cy="540" r="220" fill="rgba(255,255,255,0.08)"/>
  <rect x="90" y="90" width="1020" height="450" rx="36" fill="rgba(255,255,255,0.96)"/>
  <text x="600" y="255" text-anchor="middle" font-family="Tahoma, sans-serif" font-size="68" font-weight="800" fill="#0f172a">مدار ریاضی</text>
  <text x="600" y="335" text-anchor="middle" font-family="Tahoma, sans-serif" font-size="31" font-weight="700" fill="#4f46e5">۲۶ فصل کامل، ۹۹ درس، ۵۴ ویدئو و بانک ۳٬۴۱۰ سوال ریاضی</text>
  <text x="600" y="405" text-anchor="middle" font-family="Tahoma, sans-serif" font-size="25" fill="#334155">پایه‌های هفتم، هشتم و نهم • ۱۷ آزمایشگاه تعاملی و اپلیکیشن اندروید ریاضی‌آموز</text>
  <text x="600" y="480" text-anchor="middle" font-family="Tahoma, sans-serif" font-size="22" font-weight="700" fill="#047857">riazi.cringeworld.ir</text>
</svg>`;
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
      });
      return res.end(ogSvg);
    }
    if (isStudentAppRoute(normalizedPath)) {
      recordSiteVisit(req);
      return serveStatic(res, path.join(PUBLIC_DIR, 'index.html'));
    }
    if (normalizedPath === '/teacher' || normalizedPath === '/teacher.html') {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      return serveStatic(res, path.join(PUBLIC_DIR, 'teacher.html'));
    }
    if (
      pathname === '/styles.css' ||
      pathname === '/teacher-modern.css' ||
      pathname === '/teacher.js' ||
      pathname === '/madar.css' ||
      pathname === '/madar.js' ||
      pathname === '/labs.js' ||
      pathname === '/g6-visuals.js'
    ) {
      return serveStatic(res, path.join(PUBLIC_DIR, pathname.slice(1)));
    }
    if (pathname === '/favicon.ico') {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-size="34" font-family="Tahoma,sans-serif" font-weight="bold">م</text></svg>';
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      });
      return res.end(svg);
    }
    if (pathname === '/downloads/riaziamoz.apk') {
      const apkPath = path.join(PUBLIC_DIR, 'downloads', 'riaziamoz.apk');
      if (!fs.existsSync(apkPath)) {
        return sendText(res, 404, 'فایل اپلیکیشن یافت نشد.');
      }
      const stat = fs.statSync(apkPath);
      res.writeHead(200, {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': 'attachment; filename="riaziamoz.apk"',
        'Content-Length': stat.size,
        'Cache-Control': 'public, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      });
      return fs.createReadStream(apkPath).pipe(res);
    }
    if (pathname.startsWith('/fonts/')) {
      const safeFont = path.basename(pathname);
      return serveStatic(res, path.join(PUBLIC_DIR, 'fonts', safeFont));
    }

    return sendText(res, 404, 'صفحه یا مسیر درخواستی یافت نشد.');
  } catch (err) {
    console.error('Server error:', err);
    if (res.headersSent) {
      res.end();
      return;
    }
    const status = err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
    const message =
      err && err.publicError && typeof err.message === 'string'
        ? err.message
        : getPersianHttpError(status);
    return sendJson(res, status, { error: message });
  }
});

server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

server.listen(PORT, HOST, () => {
  console.log(`Class Exercise Portal running at http://localhost:${PORT}`);
  console.log(`Teacher panel: http://localhost:${PORT}/teacher`);
});
