const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');
const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'portal.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 10000;

  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_code TEXT NOT NULL DEFAULT '701',
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    duration_minutes INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'practice',
    lesson_notes TEXT NOT NULL DEFAULT '',
    lesson_audio_url TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT,
    device_token TEXT,
    entered_at TEXT,
    submitted_at TEXT,
    access_code TEXT NOT NULL DEFAULT '',
    descriptive_score REAL,
    descriptive_max REAL NOT NULL DEFAULT 20,
    teacher_feedback TEXT NOT NULL DEFAULT '',
    neatness_badge INTEGER NOT NULL DEFAULT 0,
    graded_at TEXT,
    UNIQUE(session_id, phone),
    UNIQUE(session_id, device_token)
  );

  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    target_student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    type TEXT NOT NULL CHECK(type IN ('mcq', 'text', 'upload')),
    prompt TEXT NOT NULL,
    options_json TEXT NOT NULL DEFAULT '[]',
    correct_option INTEGER,
    correct_answer TEXT NOT NULL DEFAULT '',
    hint TEXT NOT NULL DEFAULT '',
    diagram_json TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    selected_option INTEGER,
    text_answer TEXT,
    file_path TEXT,
    file_size_bytes INTEGER,
    updated_at TEXT NOT NULL,
    UNIQUE(student_id, question_id)
  );

  CREATE TABLE IF NOT EXISTS student_uploads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
    file_path TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL DEFAULT 0,
    mime_type TEXT NOT NULL DEFAULT '',
    original_name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_students_session ON students(session_id);
  CREATE INDEX IF NOT EXISTS idx_students_phone ON students(phone);
  CREATE INDEX IF NOT EXISTS idx_questions_session_target ON questions(session_id, target_student_id, sort_order, id);
  CREATE INDEX IF NOT EXISTS idx_answers_session_student ON answers(session_id, student_id);
  CREATE INDEX IF NOT EXISTS idx_student_uploads_student ON student_uploads(session_id, student_id);
`);

/**
 * Safely adds a column to an existing SQLite table if missing (idempotent migration).
 */
function ensureColumn(tableName, colName, colDef) {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all();
  if (!cols.some((c) => c.name === colName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colDef}`);
  }
}

function runSchemaMigrations() {
  ensureColumn('sessions', 'mode', "TEXT NOT NULL DEFAULT 'practice'");
  ensureColumn('sessions', 'lesson_notes', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('sessions', 'lesson_audio_url', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('sessions', 'school_id', 'INTEGER');
  ensureColumn('sessions', 'grade', 'INTEGER NOT NULL DEFAULT 7');
  ensureColumn('sessions', 'chapter_key', "TEXT NOT NULL DEFAULT 'g7-ch4'");

  ensureColumn('questions', 'hint', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('questions', 'diagram_json', "TEXT NOT NULL DEFAULT ''");

  ensureColumn('students', 'access_code', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('students', 'descriptive_score', 'REAL');
  ensureColumn('students', 'descriptive_max', 'REAL NOT NULL DEFAULT 20');
  ensureColumn('students', 'teacher_feedback', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('students', 'neatness_badge', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn('students', 'graded_at', 'TEXT');
  ensureColumn('students', 'account_id', 'INTEGER');

  db.exec(`
    CREATE TABLE IF NOT EXISTS schools (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL DEFAULT '',
      code TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS student_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      school_id INTEGER NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
      class_code TEXT NOT NULL,
      grade INTEGER NOT NULL DEFAULT 7,
      full_name TEXT NOT NULL,
      national_id_hash TEXT NOT NULL UNIQUE,
      national_id_enc TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS study_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
      minutes INTEGER NOT NULL,
      topic TEXT NOT NULL DEFAULT '',
      study_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS practice_completions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL REFERENCES student_accounts(id) ON DELETE CASCADE,
      chapter_key TEXT NOT NULL,
      question_key TEXT NOT NULL,
      is_correct INTEGER NOT NULL DEFAULT 0,
      answered_at TEXT NOT NULL,
      UNIQUE(account_id, chapter_key, question_key)
    );

    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT 'ریاضی',
      phone TEXT NOT NULL DEFAULT '',
      national_id_hash TEXT NOT NULL UNIQUE,
      national_id_enc TEXT NOT NULL,
      school_slugs_json TEXT NOT NULL DEFAULT '[]',
      is_super_admin INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      bio TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_student_accounts_school_class ON student_accounts(school_id, class_code);
    CREATE INDEX IF NOT EXISTS idx_students_account ON students(account_id);
    CREATE INDEX IF NOT EXISTS idx_study_logs_account_date ON study_logs(account_id, study_date);
    CREATE INDEX IF NOT EXISTS idx_practice_completions_account ON practice_completions(account_id, chapter_key);
  `);

  ensureColumn('student_accounts', 'password_hash', "TEXT NOT NULL DEFAULT ''");
  ensureColumn('teachers', 'password_hash', "TEXT NOT NULL DEFAULT ''");
}

runSchemaMigrations();

function getOrCreateSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const secretPath = path.join(DATA_DIR, '.secret');
  if (fs.existsSync(secretPath)) {
    return fs.readFileSync(secretPath, 'utf8').trim();
  }
  const secret = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretPath, secret, 'utf8');
  return secret;
}

const CLASS_ROSTERS = {
  '701': [
    'یاسین باقری کاهو',
    'مهران مبارکی',
    'ماهان مبارکی',
    'رستم محمدی مهر',
    'محمدسبحان قادری',
    'امیرعباس تقی پور',
    'محمدامین قربانپور',
    'داریوش رهدار',
    'سیدامیرعلی اسدی شوی',
    'احمد رحمدل',
    'حسینعلی اکبری قره قویونلو',
    'محمدامین ابراهیمی قلجقی',
    'علی رضا زینلی',
    'پرهام لطفی چاوشلو',
    'آریا اصغری',
    'محمدیوسف رفعتیان',
    'امیرحسن رنجبرقریه آتش',
    'مبین محمدیان سنگ سوراخ',
    'حسین قوچانی خانچه',
    'امیرحسین جنگلی',
    'احمدرضا ایشانی',
    'محمدطاها شفیعی',
    'کیامهر ذوالفقاری عباسقلعه',
    'حسین باقری علی آبادی',
    'امیرمحمد شاهیان رمضان قلعه',
    'محمدحسین مؤیدی صفدرآبادی',
    'کیانوش کیان زاده',
    'آرمین پورمرادی',
    'محمود رضائی توزانلو',
    'ایلیا پاکزادعباس قلعه',
    'نیهاد نیازی گل خندان',
  ],
  '702': [
    'علی بربریان',
    'احسان بهادری',
    'محمدحسن دانشورکاهو',
    'ابوالفضل اشتری ثانی',
    'محمدحسین قربانی تگن',
    'محمدآرین غزال',
    'امیرعلی ولی زاده',
    'سیدمحمدطاها موسویان',
    'محمدیزدان پارسا',
    'عرفان آسایشی',
    'محمد نوری پورسرابی',
    'امیرمحمد شیخ کانلو',
    'کیان شوکتی',
    'محمداسماعیل حافظی فر',
    'محمدپایا حافظی فر',
    'سینا پورشسب',
    'سیداحمد بینا',
    'مهدیار خدارحمی',
    'ابوالفضل آذر',
    'محمدطاها محمدزاده چادرنشین قاچکانلو',
    'محمدطه حاتمیان',
    'محمد حیدری',
    'یاشار دوستی',
    'علی پورشسب',
    'امیرمهدی ولی زاده عباسی',
    'عرشیا ریحانی',
    'علی رضا ولی زاده فضل آبادی',
    'رهام رجبی خلانلو',
  ],
  '703': [
    'امیررضا چراغیان رمضان قلعه',
    'محمدامین رمضانی شوی',
    'محمدطاها مستمندملاباشی',
    'محمدرضا صفری ینگه قلعه',
    'امیرمهدی مهرپرورتاج الدین',
    'بنیامین جلیلی دربندی سفلی',
    'آروین علی مرادی',
    'محمدیاسین گرمگیر',
    'امیرحسین قربانی لطف آباد',
    'طاها سرابی',
    'محمدمهدی جلال فر',
    'حمیدرضا شریفی',
    'یاسین سعادتیان عباس قلعه',
    'محمد قریشی',
    'امیرعلی پازوکی',
    'محمدحسام دلفراز',
    'طاها حسین زاده چادرنشین بادلو',
    'محمدعرفان محمدنیا',
    'محمدعرفان حسن زاده',
    'آرتین پرواز',
    'عطا ویژه',
    'یزدان پهلوانی کماجخور',
    'محمدطاها قاسم پور',
    'سیدامیرعباس سلیمیان',
    'حسین پرهیزکارنوخندان',
    'یوسف روستاه',
    'محمدرضا جاهدسلطان آباد',
    'پرهام ابراهیمی ینگه قلعه',
    'یاشار رحیم زاده',
    'عرشیا یزدی',
  ],
};

function buildTwentyExercises(offset) {
  const a = offset + 3;
  const b = offset + 5;
  const c = offset + 2;
  return [
    {
      type: 'mcq',
      prompt: `حاصل عبارت ${a} × (${b} - ${a + 4}) برابر با کدام گزینه است؟`,
      options: [
        String(a * (b - (a + 4))),
        String(-a * (b - (a + 4))),
        String(a + b),
        String(a * 2),
      ],
      correct_option: 0,
      correct_answer: `ابتدا داخل پرانتز حساب می‌شود: ${b} - ${a + 4} = ${b - (a + 4)}؛ سپس ${a} × (${b - (a + 4)}) = ${a * (b - (a + 4))}.`,
    },
    {
      type: 'mcq',
      prompt: `اگر x = -${c} باشد، مقدار عبارت جبری 4x + ${10 + offset} کدام است؟`,
      options: [
        String(4 * c + 10 + offset),
        String(-4 * c + 10 + offset),
        String(-4 * c - 10),
        String(2 * c),
      ],
      correct_option: 1,
      correct_answer: `با جایگذاری x = -${c}: 4(-${c}) + ${10 + offset} = -${4 * c} + ${10 + offset} = ${-4 * c + 10 + offset}.`,
    },
    {
      type: 'mcq',
      prompt: `قرینه عدد (-${12 + offset}) کدام است؟`,
      options: [String(-(12 + offset)), String(12 + offset), '0', String(11 + offset)],
      correct_option: 1,
      correct_answer: `قرینه هر عدد منفی، همان عدد با علامت مثبت است؛ پس قرینه (-${12 + offset}) برابر ${12 + offset} می‌شود.`,
    },
    {
      type: 'mcq',
      prompt: `در معادله 3x - ${c * 3} = ${6 + offset * 3}، مقدار x کدام است؟`,
      options: [
        String(c + 2 + offset - 1),
        String(c + 2 + offset),
        String(c + 4 + offset),
        String(c + offset),
      ],
      correct_option: 1,
      correct_answer: `ابتدا -${c * 3} را به سمت راست می‌بریم: 3x = ${6 + offset * 3 + c * 3} و سپس بر ۳ تقسیم می‌کنیم: x = ${c + 2 + offset}.`,
    },
    {
      type: 'mcq',
      prompt: `حاصل جمع دو عدد صحیح (-${18 + offset}) + (+${11 + offset}) کدام است؟`,
      options: ['-7', '+7', `-${29 + 2 * offset}`, '+5'],
      correct_option: 0,
      correct_answer: `علامت عدد بزرگ‌تر منفی است و تفاضل قدر مطلق‌ها برابر ${18 + offset} - ${11 + offset} = 7 می‌شود؛ پس حاصل -7 است.`,
    },
    {
      type: 'mcq',
      prompt: `مجموع زوایای داخلی یک مثلث همواره چند درجه است؟`,
      options: ['90 درجه', '180 درجه', '270 درجه', '360 درجه'],
      correct_option: 1,
      correct_answer: 'مجموع زوایای داخلی هر مثلث همیشه برابر با ۱۸۰ درجه است.',
    },
    {
      type: 'mcq',
      prompt: `اگر دو زاویه متمم یکدیگر باشند و یکی ${25 + offset * 5} درجه باشد، زاویه دیگر چند درجه است؟`,
      options: [
        `${90 - (25 + offset * 5)} درجه`,
        `${180 - (25 + offset * 5)} درجه`,
        `${60 - offset * 5} درجه`,
        `${45 + offset * 5} درجه`,
      ],
      correct_option: 0,
      correct_answer: `مجموع دو زاویه متمم ۹۰ درجه است؛ پس 90 - ${25 + offset * 5} = ${90 - (25 + offset * 5)} درجه.`,
    },
    {
      type: 'mcq',
      prompt: `حاصل عبارت توان‌دار (${c})³ برابر با کدام گزینه است؟`,
      options: [String(c * 3), String(c * c), String(c * c * c), String(c + 3)],
      correct_option: 2,
      correct_answer: `(${c})³ = ${c} × ${c} × ${c} = ${c * c * c}.`,
    },
    {
      type: 'mcq',
      prompt: `محیط مستطیلی به طول ${7 + offset} سانتی‌متر و عرض ${4 + offset} سانتی‌متر چند سانتی‌متر است؟`,
      options: [
        String((7 + offset) * (4 + offset)),
        String(11 + 2 * offset),
        String(2 * (11 + 2 * offset)),
        String(2 * (7 + offset)),
      ],
      correct_option: 2,
      correct_answer: `محیط مستطیل = ۲ × (طول + عرض) = ۲ × (${7 + offset} + ${4 + offset}) = ${2 * (11 + 2 * offset)} سانتی‌متر.`,
    },
    {
      type: 'mcq',
      prompt: `کدام یک از اعداد زیر اول است؟`,
      options: [
        offset === 0 ? '15' : offset === 1 ? '21' : '27',
        offset === 0 ? '19' : offset === 1 ? '23' : '29',
        offset === 0 ? '25' : offset === 1 ? '35' : '39',
        offset === 0 ? '49' : offset === 1 ? '51' : '57',
      ],
      correct_option: 1,
      correct_answer: `عدد ${offset === 0 ? '19' : offset === 1 ? '23' : '29'} فقط بر ۱ و خودش بخش‌پذیر است و یک عدد اول محسوب می‌شود.`,
    },
    {
      type: 'mcq',
      prompt: `بزرگ‌ترین شمارنده مشترک (ب.م.م) دو عدد ${12 + offset * 6} و ${18 + offset * 6} کدام است؟`,
      options: ['3', '6', '12', '2'],
      correct_option: 1,
      correct_answer: `هر دو عدد مضرب ۶ هستند و اختلاف آن‌ها برابر ۶ است؛ بنابراین ب.م.م آن‌ها ۶ می‌باشد.`,
    },
    {
      type: 'mcq',
      prompt: `اگر مساحت یک مربع ${16 + offset * 20 === 16 ? 36 : offset === 1 ? 49 : 64} سانتی‌متر مربع باشد، محیط آن چند سانتی‌متر است؟`,
      options: [
        String((offset === 0 ? 6 : offset === 1 ? 7 : 8) * 2),
        String((offset === 0 ? 6 : offset === 1 ? 7 : 8) * 4),
        String(offset === 0 ? 36 : offset === 1 ? 49 : 64),
        String(offset === 0 ? 18 : offset === 1 ? 21 : 24),
      ],
      correct_option: 1,
      correct_answer: `ضلع مربع برابر جذر مساحت یعنی ${offset === 0 ? 6 : offset === 1 ? 7 : 8} است؛ پس محیط برابر ۴ × ${offset === 0 ? 6 : offset === 1 ? 7 : 8} = ${(offset === 0 ? 6 : offset === 1 ? 7 : 8) * 4} سانتی‌متر می‌شود.`,
    },
    {
      type: 'text',
      prompt: `جای خالی را کامل کنید: حاصل تفریق (-${15 + offset}) - (-${9 + offset}) برابر با ______ است.`,
      options: [],
      correct_option: null,
      correct_answer: `تفریق به جمع با قرینه تبدیل می‌شود: (-${15 + offset}) + (+${9 + offset}) = -6.`,
    },
    {
      type: 'text',
      prompt: `اگر دمای هوا در صبح -${4 + offset} درجه و تا ظهر ${9 + offset} درجه گرم‌تر شود، دمای ظهر چند درجه است؟`,
      options: [],
      correct_option: null,
      correct_answer: `(-${4 + offset}) + (+${9 + offset}) = +5 درجه سانتی‌گراد.`,
    },
    {
      type: 'text',
      prompt: `ساده‌شده عبارت جبری 5a - 2b + ${3 + offset}a + 4b را بنویسید.`,
      options: [],
      correct_option: null,
      correct_answer: `جملات متشابه با هم جمع می‌شوند: (5 + ${3 + offset})a + (-2 + 4)b = ${8 + offset}a + 2b.`,
    },
    {
      type: 'text',
      prompt: `جای خالی: کوچک‌ترین مضرب مشترک (ک.م.م) دو عدد ${6 + offset * 2} و ${9 + offset * 3} برابر با ______ است.`,
      options: [],
      correct_option: null,
      correct_answer:
        offset === 0
          ? 'ک.م.م ۶ و ۹ برابر ۱۸ است.'
          : offset === 1
            ? 'ک.م.م ۸ و ۱۲ برابر ۲۴ است.'
            : 'ک.م.م ۱۰ و ۱۵ برابر ۳۰ است.',
    },
    {
      type: 'text',
      prompt: `سن علی ${4 + offset} سال از برادرش بیشتر است. اگر مجموع سن آن‌ها ${22 + offset} سال باشد، سن برادرش چند سال است؟`,
      options: [],
      correct_option: null,
      correct_answer: `معادله: x + (x + ${4 + offset}) = ${22 + offset} ⇒ 2x = 18 ⇒ x = 9 سال.`,
    },
    {
      type: 'text',
      prompt: `در یک مثلث، دو زاویه ${45 + offset * 5} و ${65 - offset * 5} درجه هستند. اندازه زاویه سوم چند درجه است؟`,
      options: [],
      correct_option: null,
      correct_answer: `180 - (${45 + offset * 5} + ${65 - offset * 5}) = 180 - 110 = 70 درجه.`,
    },
    {
      type: 'upload',
      prompt: `معادله زیر را با تمام مراحل روی برگه حل کنید و عکس برگه را بارگذاری نمایید: 4(x - ${c}) + ${5 + offset} = 2x + ${15 + offset}`,
      options: [],
      correct_option: null,
      correct_answer: `مرحله ۱: 4x - ${4 * c} + ${5 + offset} = 2x + ${15 + offset}\nمرحله ۲: 4x - 2x = ${15 + offset + 4 * c - (5 + offset)}\nمرحله ۳: 2x = ${10 + 4 * c} ⇒ x = ${5 + 2 * c}.`,
    },
    {
      type: 'upload',
      prompt: `یک پاره خط به طول ${6 + offset} سانتی‌متر رسم کرده، عمودمنصف آن را با خط‌کش و پرگار رسم کنید و عکس برگه را ارسال نمایید.`,
      options: [],
      correct_option: null,
      correct_answer: `برگه دانش‌آموز باید شامل پاره‌خط به طول دقیق ${6 + offset} سانتی‌متر، دو کمان متقاطع از دو سر پاره‌خط و خط عمودمنصف گذرنده از نقطه وسط (زاویه ۹۰ درجه) باشد.`,
    },
  ];
}

function seedClassesIfEmpty() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM sessions').get();
  if (row.count > 0) return;

  const now = new Date().toISOString();
  const insertSession = db.prepare(`
    INSERT INTO sessions (class_code, title, description, duration_minutes, is_active, created_at)
    VALUES (?, ?, ?, ?, 1, ?)
  `);
  const insertStudent = db.prepare(`
    INSERT INTO students (session_id, full_name) VALUES (?, ?)
  `);
  const insertQuestion = db.prepare(`
    INSERT INTO questions (session_id, target_student_id, sort_order, type, prompt, options_json, correct_option, correct_answer)
    VALUES (?, NULL, ?, ?, ?, ?, ?, ?)
  `);

  const classConfigs = [
    { code: '701', title: 'تمرین همزمان کلاس ۷۰۱ (۲۰ سوال)', offset: 0 },
    { code: '702', title: 'تمرین همزمان کلاس ۷۰۲ (۲۰ سوال)', offset: 1 },
    { code: '703', title: 'تمرین همزمان کلاس ۷۰۳ (۲۰ سوال)', offset: 2 },
  ];

  db.exec('BEGIN');
  try {
    for (const cfg of classConfigs) {
      const sRes = insertSession.run(
        cfg.code,
        cfg.title,
        `دانش‌آموزان عزیز کلاس ${cfg.code}؛ نام خود را انتخاب کنید، شماره همراهتان را وارد نمایید و به هر ۲۰ تمرین پاسخ دهید.`,
        120,
        now
      );
      const sessionId = Number(sRes.lastInsertRowid);

      for (const name of CLASS_ROSTERS[cfg.code]) {
        insertStudent.run(sessionId, name);
      }

      const exercises = buildTwentyExercises(cfg.offset);
      exercises.forEach((q, idx) => {
        insertQuestion.run(
          sessionId,
          idx + 1,
          q.type,
          q.prompt,
          JSON.stringify(q.options || []),
          q.correct_option,
          q.correct_answer || ''
        );
      });
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

seedClassesIfEmpty();

function syncMultiSchoolPlatform() {
  const {
    SCHOOLS_SEED,
    TEACHERS_SEED,
    MASTER_STUDENTS,
    normalizeNationalId,
    normalizeName,
    hashNationalId,
    encryptNationalId,
    hashPassword,
  } = require('./rosters_data');
  const { generateQuestionsForStudent } = require('./curriculum_data');

  const secret = getOrCreateSecret();
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    // 1. Ensure schools exist
    const schoolBySlug = new Map();
    for (const s of SCHOOLS_SEED) {
      let existing = db.prepare('SELECT * FROM schools WHERE slug = ?').get(s.slug);
      if (!existing) {
        const res = db.prepare(`
          INSERT INTO schools (slug, name, short_name, code, created_at)
          VALUES (?, ?, ?, ?, ?)
        `).run(s.slug, s.name, s.short_name, s.code, now);
        existing = db.prepare('SELECT * FROM schools WHERE id = ?').get(Number(res.lastInsertRowid));
      }
      schoolBySlug.set(s.slug, existing);
    }

    const bahonarSchool = schoolBySlug.get('bahonar') || SCHOOLS_SEED.length && schoolBySlug.get(SCHOOLS_SEED[0].slug);

    // 1b. Seed teachers (encrypted & hashed national IDs + scrypt password hash)
    const defaultTeacherPass = String(process.env.TEACHER_PASSCODE || 'demo-teacher-passcode');
    for (const t of TEACHERS_SEED || []) {
      const nid = normalizeNationalId(t.national_id);
      if (!nid) continue;
      const nidHash = hashNationalId(nid, secret);
      const nidEnc = encryptNationalId(nid, secret);
      const existingT = db.prepare('SELECT id, password_hash FROM teachers WHERE national_id_hash = ?').get(nidHash);
      if (!existingT) {
        db.prepare(`
          INSERT INTO teachers (full_name, subject, phone, national_id_hash, national_id_enc, password_hash, school_slugs_json, is_super_admin, is_active, bio, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        `).run(
          t.full_name,
          t.subject || 'ریاضی',
          t.phone || '',
          nidHash,
          nidEnc,
          hashPassword(defaultTeacherPass),
          JSON.stringify(t.school_slugs || ['bahonar', 'yekebagh']),
          t.is_super_admin ? 1 : 0,
          t.bio || '',
          now
        );
      } else if (!existingT.password_hash) {
        db.prepare('UPDATE teachers SET password_hash = ? WHERE id = ?').run(hashPassword(defaultTeacherPass), existingT.id);
      }
    }

    // Tag legacy sessions with school_id / grade / chapter_key when present
    if (bahonarSchool) {
      db.prepare(`
        UPDATE sessions
        SET school_id = ?, grade = 7, chapter_key = 'g7-ch4'
        WHERE school_id IS NULL AND class_code IN ('701', '702', '703')
      `).run(bahonarSchool.id);
    }

    // 2. Upsert all 116 student_accounts with encrypted & hashed national IDs
    const accountByKey = new Map();
    const insertAccount = db.prepare(`
      INSERT INTO student_accounts (school_id, class_code, grade, full_name, national_id_hash, national_id_enc, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const updateAccount = db.prepare(`
      UPDATE student_accounts
      SET school_id = ?, class_code = ?, grade = ?, full_name = ?, national_id_enc = ?
      WHERE id = ?
    `);

    for (const st of MASTER_STUDENTS) {
      const school = schoolBySlug.get(st.school);
      const nid = normalizeNationalId(st.national_id);
      if (!school || !nid) continue;
      const nidHash = hashNationalId(nid, secret);
      const nidEnc = encryptNationalId(nid, secret);

      let acc = db.prepare('SELECT * FROM student_accounts WHERE national_id_hash = ?').get(nidHash);
      if (!acc) {
        const res = insertAccount.run(school.id, st.class_code, st.grade, st.full_name, nidHash, nidEnc, now);
        acc = db.prepare('SELECT * FROM student_accounts WHERE id = ?').get(Number(res.lastInsertRowid));
      } else {
        updateAccount.run(school.id, st.class_code, st.grade, st.full_name, nidEnc, acc.id);
        acc = db.prepare('SELECT * FROM student_accounts WHERE id = ?').get(acc.id);
      }
      accountByKey.set(`${st.class_code}|${normalizeName(st.full_name)}`, acc);
    }

    // 3. Link existing students in Bahonar Ch.4 sessions to their student_accounts (preserving 100% of answers/uploads)
    const legacySessions = db.prepare(`
      SELECT id, class_code FROM sessions WHERE school_id = ? AND chapter_key = 'g7-ch4'
    `).all(bahonarSchool.id);

    for (const sess of legacySessions) {
      const existingStudents = db.prepare('SELECT id, full_name, account_id FROM students WHERE session_id = ?').all(sess.id);
      const linkedAccountIds = new Set();
      for (const st of existingStudents) {
        const key = `${sess.class_code}|${normalizeName(st.full_name)}`;
        const acc = accountByKey.get(key);
        if (acc) {
          if (st.account_id !== acc.id) {
            db.prepare('UPDATE students SET account_id = ? WHERE id = ?').run(acc.id, st.id);
          }
          linkedAccountIds.add(acc.id);
        }
      }
      // Ensure any newly added student on the Bahonar sheet (e.g. امیرمحمد اسدخانی in 702) has a row in Ch.4 too
      const classAccounts = db.prepare('SELECT * FROM student_accounts WHERE school_id = ? AND class_code = ?').all(bahonarSchool.id, sess.class_code);
      for (const acc of classAccounts) {
        if (!linkedAccountIds.has(acc.id)) {
          const ins = db.prepare('INSERT INTO students (session_id, full_name, account_id) VALUES (?, ?, ?)').run(sess.id, acc.full_name, acc.id);
          const newStudentId = Number(ins.lastInsertRowid);
          // Copy a classmate's question set if session uses per-student questions
          const sampleStudent = existingStudents[0];
          if (sampleStudent) {
            const sampleQs = db.prepare('SELECT sort_order, type, prompt, options_json, correct_option, correct_answer, hint, diagram_json FROM questions WHERE session_id = ? AND target_student_id = ? ORDER BY sort_order, id').all(sess.id, sampleStudent.id);
            const insQ = db.prepare('INSERT INTO questions (session_id, target_student_id, sort_order, type, prompt, options_json, correct_option, correct_answer, hint, diagram_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            for (const q of sampleQs) {
              insQ.run(sess.id, newStudentId, q.sort_order, q.type, q.prompt, q.options_json, q.correct_option, q.correct_answer, q.hint || '', q.diagram_json || '');
            }
          }
        }
      }
    }

    // 4. Ensure new chapter sessions exist for Yekeh-Bagh (7, 8, 9) and Bahonar (7 Ch.5)
    const desiredSessions = [
      {
        school_id: yekebaghSchool.id,
        class_code: 'YB-701',
        grade: 7,
        chapter_key: 'g7-ch5',
        title: 'تمرین فصل ۵: شمارنده‌ها و اعداد اول — هفتم یکه‌باغ (۱۶ سوال)',
        description: 'تمرین اختصاصی فصل ۵ ریاضی هفتم (عدد اول، تجزیه درختی، ب.م.م و ک.م.م) ویژه دانش‌آموزان پایه هفتم دبیرستان یکه‌باغ.',
      },
      {
        school_id: yekebaghSchool.id,
        class_code: 'YB-801',
        grade: 8,
        chapter_key: 'g8-ch4',
        title: 'تمرین فصل ۴: جبر و معادله (کل فصل) — هشتم یکه‌باغ (۱۶ سوال)',
        description: 'تمرین اختصاصی کل فصل ۴ ریاضی هشتم (ساده‌سازی، مقدار عددی، تجزیه و حل معادله) ویژه دانش‌آموزان پایه هشتم دبیرستان یکه‌باغ.',
      },
      {
        school_id: yekebaghSchool.id,
        class_code: 'YB-901',
        grade: 9,
        chapter_key: 'g9-ch4',
        title: 'تمرین فصل ۴: توان و ریشه (کل فصل) — نهم یکه‌باغ (۱۶ سوال)',
        description: 'تمرین اختصاصی کل فصل ۴ ریاضی نهم (توان صحیح، نماد علمی، ریشه‌گیری و رادیکال‌ها) ویژه دانش‌آموزان پایه نهم دبیرستان یکه‌باغ.',
      },
      {
        school_id: bahonarSchool.id,
        class_code: '701',
        grade: 7,
        chapter_key: 'g7-ch5',
        title: 'تمرین فصل ۵: شمارنده‌ها و اعداد اول — کلاس ۷۰۱ (۱۶ سوال)',
        description: 'تمرین اختصاصی فصل ۵ ریاضی هفتم ویژه کلاس ۷۰۱ دبیرستان شهید باهنر.',
      },
      {
        school_id: bahonarSchool.id,
        class_code: '702',
        grade: 7,
        chapter_key: 'g7-ch5',
        title: 'تمرین فصل ۵: شمارنده‌ها و اعداد اول — کلاس ۷۰۲ (۱۶ سوال)',
        description: 'تمرین اختصاصی فصل ۵ ریاضی هفتم ویژه کلاس ۷۰۲ دبیرستان شهید باهنر.',
      },
      {
        school_id: bahonarSchool.id,
        class_code: '703',
        grade: 7,
        chapter_key: 'g7-ch5',
        title: 'تمرین فصل ۵: شمارنده‌ها و اعداد اول — کلاس ۷۰۳ (۱۶ سوال)',
        description: 'تمرین اختصاصی فصل ۵ ریاضی هفتم ویژه کلاس ۷۰۳ دبیرستان شهید باهنر.',
      },
    ];

    const insertSession = db.prepare(`
      INSERT INTO sessions (school_id, class_code, grade, chapter_key, title, description, duration_minutes, is_active, created_at, mode)
      VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?, 'practice')
    `);
    const insertStudent = db.prepare(`
      INSERT INTO students (session_id, full_name, account_id) VALUES (?, ?, ?)
    `);
    const insertQuestion = db.prepare(`
      INSERT INTO questions (session_id, target_student_id, sort_order, type, prompt, options_json, correct_option, correct_answer, hint, diagram_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '')
    `);

    for (const cfg of desiredSessions) {
      let sess = db.prepare(`
        SELECT id FROM sessions WHERE school_id = ? AND class_code = ? AND chapter_key = ?
      `).get(cfg.school_id, cfg.class_code, cfg.chapter_key);

      if (!sess) {
        const res = insertSession.run(cfg.school_id, cfg.class_code, cfg.grade, cfg.chapter_key, cfg.title, cfg.description, now);
        const sessionId = Number(res.lastInsertRowid);
        const accounts = db.prepare(`
          SELECT * FROM student_accounts WHERE school_id = ? AND class_code = ? ORDER BY id ASC
        `).all(cfg.school_id, cfg.class_code);

        accounts.forEach((acc, idx) => {
          const stRes = insertStudent.run(sessionId, acc.full_name, acc.id);
          const studentId = Number(stRes.lastInsertRowid);
          const qs = generateQuestionsForStudent(cfg.chapter_key, idx);
          qs.forEach((q, qIdx) => {
            insertQuestion.run(
              sessionId,
              studentId,
              qIdx + 1,
              q.type,
              q.prompt,
              JSON.stringify(q.options || []),
              q.correct_option ?? null,
              q.correct_answer || '',
              q.hint || ''
            );
          });
        });
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

syncMultiSchoolPlatform();

module.exports = {
  db,
  DATA_DIR,
  UPLOADS_DIR,
  getOrCreateSecret,
  syncMultiSchoolPlatform,
};
