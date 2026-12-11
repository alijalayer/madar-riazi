'use strict';

const crypto = require('node:crypto');

// Demo seed fixture (real school/student rosters removed for privacy)
const SCHOOLS_SEED = [
  {
    slug: 'demo-school',
    name: 'دبیرستان نمونه مدار ریاضی',
    short_name: 'دبیرستان نمونه',
    code: '1001',
  },
];

const TEACHERS_SEED = [
  {
    full_name: 'استاد علی جلایری',
    subject: 'ریاضی',
    phone: '09000000000',
    national_id: '0000000000',
    default_pass: 'demo1234',
    role: 'admin',
  },
];

const MASTER_STUDENTS = [
  { school: 'demo-school', full_name: 'دانش‌آموز نمونه ششم', grade: 6, class_code: '601', national_id: '4444444444', access_code: '4444444444' },
  { school: 'demo-school', full_name: 'دانش‌آموز نمونه هفتم', grade: 7, class_code: '701', national_id: '1111111111', access_code: '1111111111' },
  { school: 'demo-school', full_name: 'دانش‌آموز نمونه هشتم', grade: 8, class_code: '801', national_id: '2222222222', access_code: '2222222222' },
  { school: 'demo-school', full_name: 'دانش‌آموز نمونه نهم', grade: 9, class_code: '901', national_id: '3333333333', access_code: '3333333333' },
];

function toLatinDigits(str) {
  return String(str || '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

function normalizeNationalId(raw) {
  const digits = toLatinDigits(raw).replace(/\D/g, '');
  if (!digits || digits.length < 8 || digits.length > 10) return null;
  const padded = digits.padStart(10, '0');
  if (/^(\d)\1{9}$/.test(padded)) return null;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(padded[i]) * (10 - i);
  }
  const rem = sum % 11;
  const check = rem < 2 ? rem : 11 - rem;
  if (Number(padded[9]) !== check) return null;
  return padded;
}

function normalizeName(str) {
  return String(str || '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ئ/g, 'ی')
    .replace(/أ|إ|آ/g, 'ا')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashNationalId(nid, secret) {
  return crypto.createHmac('sha256', secret).update('nid:' + nid).digest('hex');
}

function deriveAesKey(secret) {
  return crypto.createHash('sha256').update('aes-nid:' + secret).digest();
}

function encryptNationalId(nid, secret) {
  const key = deriveAesKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(nid, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

function decryptNationalId(payload, secret) {
  if (!payload || !payload.includes(':')) return '';
  const [ivHex, tagHex, encHex] = payload.split(':');
  const key = deriveAesKey(secret);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]).toString('utf8');
}

function maskNationalId(nid) {
  if (!nid || nid.length < 10) return '**********';
  return `${nid.slice(0, 3)}****${nid.slice(7)}`;
}

function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, hexKey] = parts;
  const derived = crypto.scryptSync(String(plainPassword), salt, 64);
  const expected = Buffer.from(hexKey, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

module.exports = {
  SCHOOLS_SEED,
  TEACHERS_SEED,
  MASTER_STUDENTS,
  toLatinDigits,
  normalizeNationalId,
  normalizeName,
  hashNationalId,
  encryptNationalId,
  decryptNationalId,
  maskNationalId,
  hashPassword,
  verifyPassword,
};
