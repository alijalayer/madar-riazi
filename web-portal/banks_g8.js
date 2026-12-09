'use strict';

/**
 * Grade 8 (پایه هشتم) Iranian Math Question Banks
 * Covers 8 chapters: g8-ch1, g8-ch2, g8-ch3, g8-ch5, g8-ch6, g8-ch7, g8-ch8, g8-ch9
 * Each chapter: 90+ verified MCQs (openPractice) + 24+ descriptive questions (descriptivePractice)
 */

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
function fa(v) {
  return String(v).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

function makeRng(seed) {
  let s = ((seed + 1) * 2654435761) >>> 0;
  return function nextInt(max) {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return max > 0 ? s % max : 0;
  };
}

function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const t = b; b = a % b; a = t; }
  return a;
}
function lcm(a, b) { return Math.abs(a * b) / gcd(a, b); }

function isPrime(n) {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

function primeFactors(n) {
  const res = [];
  let x = n;
  for (let p = 2; p * p <= x; p++) {
    while (x % p === 0) {
      res.push(p);
      x = Math.floor(x / p);
    }
  }
  if (x > 1) res.push(x);
  return res;
}

function sup(n) {
  const map = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return String(n).split('').map((c) => map[c] || c).join('');
}

function fracStr(num, den) {
  if (den < 0) { num = -num; den = -den; }
  if (num === 0) return '۰';
  const g = gcd(Math.abs(num), den);
  num /= g; den /= g;
  if (den === 1) return fa(num);
  return `${fa(num)}/${fa(den)}`;
}

function vecStr(x, y) {
  return `[${fa(x)}, ${fa(y)}]`;
}

function ptStr(x, y) {
  return `(${fa(x)}, ${fa(y)})`;
}

function createBankBuilder(chapterPrefix, seedOffset) {
  const mcqs = [];
  const descs = [];
  const seenPrompts = new Set();
  let mcqSeq = 1;
  let descSeq = 1;

  function addMcq({ cat, level = 'متوسط', style = 'تستی', prompt, correctText, distractors, solution }) {
    if (seenPrompts.has(prompt)) return false;
    const seen = new Set([String(correctText)]);
    const clean = [];
    for (const d of distractors) {
      const s = String(d);
      if (s && !seen.has(s)) {
        seen.add(s);
        clean.push(s);
      }
      if (clean.length === 3) break;
    }
    if (clean.length < 3) return false;
    seenPrompts.add(prompt);
    const tagged = [
      { text: String(correctText), ok: true },
      ...clean.map((text) => ({ text, ok: false })),
    ];
    const rng = makeRng(seedOffset + mcqSeq * 131 + prompt.length * 17);
    for (let i = tagged.length - 1; i > 0; i--) {
      const j = rng(i + 1);
      [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
    }
    mcqs.push({
      id: `${chapterPrefix}-m${mcqSeq++}`,
      cat,
      level,
      style,
      prompt,
      options: tagged.map((x) => x.text),
      correct: tagged.findIndex((x) => x.ok),
      solution,
    });
    return true;
  }

  function addDesc({ cat, level = 'متوسط', style = 'تشریحی', prompt, solution }) {
    if (seenPrompts.has(prompt)) return false;
    seenPrompts.add(prompt);
    descs.push({
      id: `${chapterPrefix}-d${descSeq++}`,
      cat,
      level,
      style,
      prompt,
      solution,
    });
    return true;
  }

  return { mcqs, descs, addMcq, addDesc };
}

// ============================================================================
// 1) g8-ch1: فصل ۱ — عددهای گویا
// ============================================================================
function buildG8Ch1() {
  const b = createBankBuilder('g8c1', 8100);

  // --- L1: تعریف عدد گویا، کسر مساوی، مقایسه ---
  const curatedL1 = [
    {
      level: 'ساده',
      prompt: 'کدام گزینه یک عدد گویا نیست؟',
      correctText: '۵/۰',
      distractors: ['۰/۵', '-۳', '۰٫۲۵'],
      solution: 'در تعریف عدد گویا a/b مخرج b باید مخالف صفر باشد؛ بنابراین ۵/۰ تعریف نشده و گویا نیست.',
    },
    {
      level: 'ساده',
      prompt: 'کدام عبارت درباره عددهای گویا همواره درست است؟',
      correctText: 'هر عدد صحیح یک عدد گویا است.',
      distractors: ['هر عدد گویا یک عدد صحیح است.', 'عدد صفر گویا نیست.', 'مخرج عدد گویا می‌تواند صفر باشد.'],
      solution: 'هر عدد صحیح n را می‌توان به صورت n/1 نوشت، پس هر عدد صحیح گویاست اما عکس آن درست نیست.',
    },
    {
      level: 'متوسط',
      prompt: 'کسر (-۶)/(-۱۵) با کدام کسر برابر است؟',
      correctText: '۲/۵',
      distractors: ['-۲/۵', '۵/۲', '-۵/۲'],
      solution: 'منفی تقسیم بر منفی مثبت است و با ساده‌سازی بر ۳ برابر ۲/۵ می‌شود.',
    },
    {
      level: 'امتحانی',
      prompt: 'در کدام گزینه عددهای گویا از کوچک به بزرگ مرتب شده‌اند؟',
      correctText: '-۳/۴ < -۲/۳ < -۱/۲',
      distractors: ['-۱/۲ < -۲/۳ < -۳/۴', '-۲/۳ < -۳/۴ < -۱/۲', '-۳/۴ < -۱/۲ < -۲/۳'],
      solution: 'با مخرج مشترک ۱۲ داریم: -۹/۱۲ < -۸/۱۲ < -۶/۱۲ یعنی -۳/۴ < -۲/۳ < -۱/۲.',
    },
  ];
  for (const q of curatedL1) b.addMcq({ cat: 'l1', ...q });

  // Equivalent fraction solving for x: (x + k)/d2 = n1/d1
  const eqCases = [
    [-2, 3, 12, 5], [-3, 4, 16, 2], [3, 5, 20, -4], [-5, 6, 18, 3],
    [2, 7, 21, -1], [-4, 5, 15, 2], [5, 8, 24, -3], [-1, 3, 15, 4],
    [4, 9, 27, -2], [-7, 8, 16, 5],
  ];
  for (const [n1, d1, d2, k] of eqCases) {
    const scale = d2 / d1;
    const rhs = n1 * scale;
    const x = rhs - k;
    const signK = k >= 0 ? `+ ${fa(k)}` : `- ${fa(Math.abs(k))}`;
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `اگر کسر (x ${signK})/${fa(d2)} با کسر ${fracStr(n1, d1)} مساوی باشد، مقدار x کدام است؟`,
      correctText: fa(x),
      distractors: [fa(x + 2), fa(-x), fa(rhs + k), fa(x - 3)],
      solution: `مخرج را به ${fa(d2)} تبدیل می‌کنیم: ${fracStr(n1, d1)} = ${fa(rhs)}/${fa(d2)}. پس x ${signK} = ${fa(rhs)} ← x = ${fa(x)}.`,
    });
  }

  // Comparing negative rationals
  const cmpPairs = [
    [-3, 4, -5, 6], [-2, 3, -5, 8], [-4, 5, -7, 9], [-5, 7, -3, 4],
    [-1, 3, -2, 5], [-5, 6, -7, 8], [-3, 5, -4, 7], [-7, 10, -3, 4],
    [-2, 5, -3, 8], [-5, 9, -4, 7],
  ];
  for (const [a1, b1, a2, b2] of cmpPairs) {
    const lhs = a1 * b2;
    const rhs = a2 * b1;
    const bigger = lhs > rhs ? fracStr(a1, b1) : fracStr(a2, b2);
    const smaller = lhs > rhs ? fracStr(a2, b2) : fracStr(a1, b1);
    const L = lcm(b1, b2);
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `کدام‌یک از دو عدد گویای ${fracStr(a1, b1)} و ${fracStr(a2, b2)} بزرگ‌تر است؟`,
      correctText: bigger,
      distractors: [smaller, 'با هم برابرند', 'قابل مقایسه نیستند'],
      solution: `مخرج مشترک ${fa(L)} است: ${fracStr(a1, b1)} = ${fa(a1 * (L / b1))}/${fa(L)} و ${fracStr(a2, b2)} = ${fa(a2 * (L / b2))}/${fa(L)}. پس ${bigger} بزرگ‌تر است.`,
    });
  }

  // --- L2: جمع و تفریق عددهای گویا ---
  const addSubCases = [
    [-3, 4, 5, 6], [-2, 3, -1, 4], [5, 6, -7, 8], [-5, 8, 3, 4],
    [-1, 2, -2, 5], [3, 5, -7, 10], [-4, 9, 5, 6], [-7, 12, 3, 8],
    [2, 3, -5, 6], [-3, 10, -2, 5], [4, 7, -3, 14], [-5, 6, 1, 9],
    [-3, 8, 5, 12], [7, 10, -4, 5], [-2, 9, -5, 6], [5, 12, -3, 4],
  ];
  for (const [n1, d1, n2, d2] of addSubCases) {
    const L = lcm(d1, d2);
    const num = n1 * (L / d1) + n2 * (L / d2);
    const ans = fracStr(num, L);
    const op = n2 >= 0 ? `+ ${fracStr(n2, d2)}` : `- ${fracStr(Math.abs(n2), d2)}`;
    const wrong1 = fracStr(n1 + n2, d1 + d2);
    const wrong2 = fracStr(-num, L);
    const wrong3 = fracStr(num + 1, L);
    const wrong4 = fracStr(num - 2, L);
    b.addMcq({
      cat: 'l2', level: Math.abs(num) > 5 ? 'متوسط' : 'ساده',
      prompt: `حاصل عبارت ${fracStr(n1, d1)} ${op} به ساده‌ترین شکل کدام است؟`,
      correctText: ans,
      distractors: [wrong1, wrong2, wrong3, wrong4],
      solution: `مخرج مشترک ${fa(L)} است: (${fa(n1 * (L / d1))} + ${fa(n2 * (L / d2))}) / ${fa(L)} = ${fa(num)}/${fa(L)} = ${ans}.`,
    });
  }

  // Subtracting a negative rational: a/b - (-c/d)
  const subNegCases = [
    [-1, 3, -2, 5], [-3, 4, -1, 6], [2, 5, -3, 10], [-5, 6, -1, 4],
    [-2, 7, -5, 14], [1, 4, -5, 8], [-3, 5, -7, 10], [-4, 9, -1, 3],
  ];
  for (const [n1, d1, n2, d2] of subNegCases) {
    const L = lcm(d1, d2);
    const num = n1 * (L / d1) - n2 * (L / d2);
    const ans = fracStr(num, L);
    const wrong1 = fracStr(n1 * (L / d1) + n2 * (L / d2), L);
    const wrong2 = fracStr(-num, L);
    const wrong3 = fracStr(num + 2, L);
    const wrong4 = fracStr(num - 1, L);
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `حاصل عبارت ${fracStr(n1, d1)} - (${fracStr(n2, d2)}) کدام است؟`,
      correctText: ans,
      distractors: [wrong1, wrong2, wrong3, wrong4],
      solution: `تفریق عدد منفی معادل جمع با قرینه آن است: ${fracStr(n1, d1)} + ${fracStr(-n2, d2)} = ${fa(num)}/${fa(L)} = ${ans}.`,
    });
  }

  // --- L3: ضرب و تقسیم عددهای گویا و معکوس ---
  const mulCases = [
    [-3, 4, 8, 9], [-5, 6, -9, 10], [4, 7, -14, 15], [-6, 11, 22, 9],
    [-8, 15, -25, 12], [9, 14, -7, 18], [-10, 21, 14, 15], [-3, 8, -16, 9],
    [5, 12, -18, 25], [-7, 9, 27, 14], [-4, 15, -25, 8], [6, 7, -21, 16],
  ];
  for (const [n1, d1, n2, d2] of mulCases) {
    const num = n1 * n2;
    const den = d1 * d2;
    const ans = fracStr(num, den);
    const w1 = fracStr(-num, den);
    const w2 = fracStr(den, num);
    const w3 = fracStr(num + d1, den);
    const w4 = fracStr(n1 * d2, d1 * n2);
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `حاصل ضرب (${fracStr(n1, d1)}) × (${fracStr(n2, d2)}) به ساده‌ترین شکل کدام است؟`,
      correctText: ans,
      distractors: [w1, w2, w3, w4],
      solution: `صورت در صورت و مخرج در مخرج: (${fa(n1)}×${fa(n2)}) / (${fa(d1)}×${fa(d2)}) = ${fa(num)}/${fa(den)} = ${ans}.`,
    });
  }

  // Division cases
  const divCases = [
    [-3, 5, 9, 10], [-4, 7, -8, 21], [5, 6, -15, 8], [-9, 14, 3, 7],
    [-2, 3, -4, 9], [7, 12, -14, 9], [-5, 8, 15, 16], [-6, 5, -9, 10],
    [8, 9, -4, 3], [-12, 25, 6, 5],
  ];
  for (const [n1, d1, n2, d2] of divCases) {
    const num = n1 * d2;
    const den = d1 * n2;
    const ans = fracStr(num, den);
    const w1 = fracStr(n1 * n2, d1 * d2);
    const w2 = fracStr(-num, den);
    const w3 = fracStr(den, num);
    const w4 = fracStr(num + 1, Math.abs(den));
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `حاصل تقسیم (${fracStr(n1, d1)}) ÷ (${fracStr(n2, d2)}) کدام است؟`,
      correctText: ans,
      distractors: [w1, w2, w3, w4],
      solution: `تقسیم را به ضرب در معکوس تبدیل می‌کنیم: (${fracStr(n1, d1)}) × (${fracStr(d2, n2)}) = ${ans}.`,
    });
  }

  // Reciprocal of mixed/rational numbers
  const recCases = [
    [-2, 1, 3], [-1, 3, 4], [2, 2, 5], [-3, 1, 2], [1, 4, 5], [-2, 3, 5],
  ];
  for (const [whole, num, den] of recCases) {
    const sign = whole < 0 ? -1 : 1;
    const impNum = sign * (Math.abs(whole) * den + num);
    const ans = fracStr(den, impNum);
    const w1 = fracStr(-den, impNum);
    const w2 = fracStr(impNum, den);
    const w3 = fracStr(sign * den, Math.abs(whole) + num);
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `معکوس عدد مخلوط ${fa(whole)} و ${fa(num)}/${fa(den)} کدام است؟`,
      correctText: ans,
      distractors: [w1, w2, w3],
      solution: `ابتدا به کسر تبدیل می‌کنیم: ${fracStr(impNum, den)}. معکوس آن (با حفظ علامت) برابر ${ans} است.`,
    });
  }

  // --- L4: محور، میانگین دو عدد گویا، نمایش اعشاری ---
  const midCases = [
    [-1, 2, 3, 4], [-2, 3, 1, 6], [1, 4, 3, 4], [-3, 5, -1, 5],
    [-1, 3, 2, 3], [2, 5, 4, 5], [-5, 6, 1, 6], [-3, 4, 1, 2],
    [1, 3, 1, 2], [-1, 4, 3, 8], [3, 5, 7, 10], [-2, 3, -1, 2],
  ];
  for (const [n1, d1, n2, d2] of midCases) {
    const L = lcm(d1, d2);
    const sumNum = n1 * (L / d1) + n2 * (L / d2);
    const ans = fracStr(sumNum, 2 * L);
    const w1 = fracStr(sumNum, L);
    const w2 = fracStr(-sumNum, 2 * L);
    const w3 = fracStr(sumNum + 1, 2 * L);
    const w4 = fracStr(sumNum - 2, 2 * L);
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `عددی که دقیقاً در وسط دو عدد گویای ${fracStr(n1, d1)} و ${fracStr(n2, d2)} قرار دارد، کدام است؟`,
      correctText: ans,
      distractors: [w1, w2, w3, w4],
      solution: `میانگین دو عدد برابر (${fracStr(n1, d1)} + ${fracStr(n2, d2)}) ÷ ۲ = (${fracStr(sumNum, L)}) ÷ ۲ = ${ans} است.`,
    });
  }

  // Interval on number line for negative improper fractions
  const lineCases = [
    [-7, 3, -3, -2], [-11, 4, -3, -2], [-13, 5, -3, -2], [-5, 4, -2, -1],
    [-17, 4, -5, -4], [-19, 6, -4, -3], [-9, 2, -5, -4], [-23, 5, -5, -4],
  ];
  for (const [n, d, lo, hi] of lineCases) {
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `عدد گویای ${fracStr(n, d)} روی محور اعداد بین کدام دو عدد صحیح متوالی قرار می‌گیرد؟`,
      correctText: `بین ${fa(lo)} و ${fa(hi)}`,
      distractors: [`بین ${fa(hi)} و ${fa(hi + 1)}`, `بین ${fa(lo - 1)} و ${fa(lo)}`, `بین ${fa(-hi)} و ${fa(-lo)}`],
      solution: `چون ${fracStr(n, d)} = ${fa(hi)} و -${fa(Math.abs(n) % d)}/${fa(d)} است، به اندازه ${fa(Math.abs(n) % d)}/${fa(d)} واحد سمت چپ ${fa(hi)} یعنی بین ${fa(lo)} و ${fa(hi)} قرار می‌گیرد.`,
    });
  }

  // Terminating decimal check
  const decCurated = [
    {
      level: 'پیشرفته',
      prompt: 'کدام کسر زیر دارای نمایش اعشاری «مختوم» است؟',
      correctText: '۷/۲۰',
      distractors: ['۵/۱۲', '۴/۱۵', '۷/۱۸'],
      solution: 'مخرج ۲۰ = ۲² × ۵ فقط شامل عوامل اول ۲ و ۵ است، پس نمایش اعشاری آن مختوم (۰٫۳۵) است.',
    },
    {
      level: 'پیشرفته',
      prompt: 'کدام کسر زیر نمایش اعشاری «متناوب» دارد؟',
      correctText: '۵/۱۲',
      distractors: ['۳/۸', '۹/۱۵', '۱۱/۲۵'],
      solution: 'پس از ساده‌سازی، مخرج ۱۲ = ۲² × ۳ عامل اول ۳ دارد (غیر از ۲ و ۵)، پس متناوب است. توجه: ۹/۱۵ = ۳/۵ مختوم است.',
    },
    {
      level: 'ساده',
      prompt: 'بین دو عدد گویای ۱/۳ و ۱/۲ چند عدد گویا وجود دارد؟',
      correctText: 'بی‌شمار',
      distractors: ['صفر', 'فقط ۱ عدد', 'فقط ۶ عدد'],
      solution: 'بین هر دو عدد گویای متمایز بی‌شمار عدد گویا وجود دارد.',
    },
    {
      level: 'امتحانی',
      prompt: 'کسر ۹/۱۵ از نظر نمایش اعشاری چگونه است؟',
      correctText: 'اعشاری مختوم برابر ۰٫۶',
      distractors: ['اعشاری متناوب', 'عدد گنگ', 'تعریف نشده'],
      solution: 'ابتدا کسر را ساده می‌کنیم: ۹/۱۵ = ۳/۵ = ۰٫۶ که یک عدد اعشاری مختوم است.',
    },
  ];
  for (const q of decCurated) b.addMcq({ cat: 'l4', ...q });

  // --- Descriptive Practice (24+ questions) ---
  const descAdd = [
    [-3, 4, 5, 6, -1, 3], [-2, 5, 3, 10, -1, 2], [5, 8, -3, 4, 1, 2],
    [-7, 12, 5, 6, -1, 4], [2, 3, -5, 9, -1, 6], [-4, 5, 7, 15, 1, 3],
  ];
  for (const [a1, b1, a2, b2, a3, b3] of descAdd) {
    const L = lcm(lcm(b1, b2), b3);
    const num = a1 * (L / b1) + a2 * (L / b2) + a3 * (L / b3);
    const s2 = a2 >= 0 ? `+ ${fracStr(a2, b2)}` : `- ${fracStr(-a2, b2)}`;
    const s3 = a3 >= 0 ? `+ ${fracStr(a3, b3)}` : `- ${fracStr(-a3, b3)}`;
    b.addDesc({
      cat: 'l2', level: 'متوسط',
      prompt: `حاصل عبارت ${fracStr(a1, b1)} ${s2} ${s3} را با راه‌حل کامل به ساده‌ترین صورت بیابید.`,
      solution: `ک.م.م مخرج‌ها برابر ${fa(L)} است. پس از هم‌مخرج کردن: (${fa(a1 * (L / b1))} + ${fa(a2 * (L / b2))} + ${fa(a3 * (L / b3))}) / ${fa(L)} = ${fa(num)}/${fa(L)} = ${fracStr(num, L)}.`,
    });
  }

  const descMulDiv = [
    [-3, 4, 8, 9, -2, 3], [-5, 6, -12, 25, 3, 5], [4, 9, -3, 8, -1, 6],
    [-7, 10, 5, 14, -1, 4], [-8, 15, -5, 4, 2, 3], [9, 14, -7, 6, -3, 4],
  ];
  for (const [a1, b1, a2, b2, a3, b3] of descMulDiv) {
    const num = a1 * a2 * b3;
    const den = b1 * b2 * a3;
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `حاصل عبارت [(${fracStr(a1, b1)}) × (${fracStr(a2, b2)})] ÷ (${fracStr(a3, b3)}) را با نوشتن مراحل ساده‌سازی محاسبه کنید.`,
      solution: `ابتدا ضرب داخل کروشه برابر ${fracStr(a1 * a2, b1 * b2)} می‌شود. سپس تقسیم را به ضرب در معکوس (${fracStr(b3, a3)}) تبدیل می‌کنیم که حاصل نهایی برابر ${fracStr(num, den)} است.`,
    });
  }

  const descCurated = [
    { cat: 'l1', level: 'ساده', prompt: 'چهار عدد گویای -۳/۴، -۵/۶، -۲/۳ و ۰ را از کوچک به بزرگ مرتب کنید.', solution: 'با مخرج مشترک ۱۲ داریم: -۹/۱۲، -۱۰/۱۲، -۸/۱۲ و ۰. پس ترتیب از کوچک به بزرگ: -۵/۶ < -۳/۴ < -۲/۳ < ۰.' },
    { cat: 'l1', level: 'متوسط', prompt: 'اگر (۲x - ۱)/۱۵ = -۳/۵ باشد، مقدار x را با راه‌حل کامل بیابید.', solution: '-۳/۵ = -۹/۱۵. پس ۲x - ۱ = -۹ ← ۲x = -۸ ← x = -۴.' },
    { cat: 'l1', level: 'ساده', prompt: 'توضیح دهید چرا هر عدد صحیح یک عدد گویا است، اما هر عدد گویا لزوماً عدد صحیح نیست (با مثال).', solution: 'هر عدد صحیح a را می‌توان به صورت a/1 نوشت که در تعریف عدد گویا صدق می‌کند. اما مثلاً ۳/۴ یک عدد گویا است ولی عدد صحیح نیست.' },
    { cat: 'l1', level: 'متوسط', prompt: 'قرینه و معکوس عدد گویای (-۲ و ۱/۴) را به دست آورید و سپس حاصل‌ضرب آن‌ها را حساب کنید.', solution: '-۲ و ۱/۴ = -۹/۴. قرینه آن +۹/۴ و معکوس آن -۴/۹ است. حاصل‌ضرب: (+۹/۴) × (-۴/۹) = -۱.' },
    { cat: 'l2', level: 'امتحانی', prompt: 'حاصل (-۱ و ۲/۳) - (-۲ و ۱/۶) را به دست آورید.', solution: '-۱ و ۲/۳ = -۵/۳ و -۲ و ۱/۶ = -۱۳/۶. تفریق منفی می‌شود جمع: -۵/۳ + ۱۳/۶ = -۱۰/۶ + ۱۳/۶ = ۳/۶ = ۱/۲.' },
    { cat: 'l2', level: 'پیشرفته', prompt: 'اگر a = -۲/۳ و b = ۳/۴ باشد، مقدار عبارت a - b + ۲a را حساب کنید.', solution: 'عبارت برابر ۳a - b است: ۳(-۲/۳) - ۳/۴ = -۲ - ۳/۴ = -۸/۴ - ۳/۴ = -۱۱/۴.' },
    { cat: 'l3', level: 'متوسط', prompt: 'مساحت مستطیلی به طول ۳ و ۱/۳ متر و عرض ۲ و ۲/۵ متر چند متر مربع است؟', solution: '۳ و ۱/۳ = ۱۰/۳ و ۲ و ۲/۵ = ۱۲/۵. مساحت = (۱۰/۳) × (۱۲/۵) = ۱۲۰/۱۵ = ۸ متر مربع.' },
    { cat: 'l3', level: 'پیشرفته', prompt: 'حاصل عبارت (۱ - ۱/۲) × (۱ - ۱/۳) × (۱ - ۱/۴) × (۱ - ۱/۵) را به روش کوتاه بیابید.', solution: '(۱/۲) × (۲/۳) × (۳/۴) × (۴/۵)؛ صورت و مخرج‌های متوالی ساده می‌شوند و پاسخ برابر ۱/۵ است.' },
    { cat: 'l4', level: 'ساده', prompt: 'سه عدد گویا بین دو کسر -۱/۳ و -۱/۴ بنویسید.', solution: 'مخرج مشترک ۱۲: -۴/۱۲ و -۳/۱۲. صورت و مخرج را در ۴ ضرب می‌کنیم: -۱۶/۴۸ و -۱۲/۴۸. سه عدد بین آن‌ها: -۱۵/۴۸، -۱۴/۴۸ و -۱۳/۴۸.' },
    { cat: 'l4', level: 'متوسط', prompt: 'عددی که دقیقاً وسط -۵/۶ و ۱/۴ قرار دارد را پیدا کنید و آن را به صورت اعشاری بنویسید.', solution: '(-۵/۶ + ۱/۴) ÷ ۲ = (-۱۰/۱۲ + ۳/۱۲) ÷ ۲ = (-۷/۱۲) ÷ ۲ = -۷/۲۴.' },
    { cat: 'l4', level: 'امتحانی', prompt: 'توضیح دهید چرا کسر ۱۵/۲۴ نمایش اعشاری مختوم دارد و مقدار اعشاری آن را بیابید.', solution: 'ابتدا ساده می‌کنیم: ۱۵/۲۴ = ۵/۸. چون مخرج ۸ = ۲³ فقط عامل اول ۲ دارد، اعشاری مختوم است: ۵ ÷ ۸ = ۰٫۶۲۵.' },
    { cat: 'l4', level: 'ساده', prompt: 'توضیح دهید عدد گویای -۱۱/۳ روی محور اعداد دقیقاً کجا قرار می‌گیرد.', solution: '-۱۱/۳ = -۳ و ۲/۳. فاصله بین -۳ و -۴ را به ۳ قسمت مساوی تقسیم کرده و از -۳ دو واحد به سمت چپ (سمت -۴) می‌رویم.' },
  ];
  for (const d of descCurated) b.addDesc(d);

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 2) g8-ch2: فصل ۲ — عددهای اول
// ============================================================================
function buildG8Ch2() {
  const b = createBankBuilder('g8c2', 8200);

  // --- L1: تشخیص عدد اول و مرکب و آزمون p² ≤ n ---
  const testNums = [
    51, 53, 57, 59, 61, 67, 71, 73, 79, 83, 87, 89, 91, 93, 97,
    101, 103, 107, 109, 111, 113, 119, 121, 127, 131, 133, 137, 139, 143, 149,
  ];
  for (const n of testNums) {
    const prime = isPrime(n);
    const pf = primeFactors(n);
    const ans = prime ? 'عدد اول است' : `عدد مرکب است (بر ${fa(pf[0])} بخش‌پذیر است)`;
    b.addMcq({
      cat: 'l1', level: n > 100 ? 'متوسط' : 'ساده',
      prompt: `وضعیت عدد ${fa(n)} از نظر اول یا مرکب بودن چگونه است؟`,
      correctText: ans,
      distractors: prime
        ? [`عدد مرکب است (بر ۳ بخش‌پذیر است)`, `عدد مرکب است (بر ۷ بخش‌پذیر است)`, `نه اول است و نه مرکب`]
        : [`عدد اول است`, `عدد مرکب است (بر ۵ بخش‌پذیر است)`, `نه اول است و نه مرکب`],
      solution: prime
        ? `عدد ${fa(n)} بر هیچ‌یک از اعداد اولی که مربعشان کوچک‌تر یا مساوی ${fa(n)} است بخش‌پذیر نیست؛ پس اول است.`
        : `تجزیه عدد: ${fa(n)} = ${pf.map(fa).join(' × ')}؛ پس مرکب است.`,
    });
  }

  // Largest prime to test for checking primality of N
  const limitCases = [
    [47, 5], [79, 7], [97, 7], [113, 7], [137, 11], [163, 11],
    [181, 13], [211, 13], [263, 13], [311, 17], [389, 19],
  ];
  for (const [n, maxP] of limitCases) {
    const nextP = maxP === 5 ? 7 : maxP === 7 ? 11 : maxP === 11 ? 13 : maxP === 13 ? 17 : maxP === 17 ? 19 : 23;
    const prevP = maxP === 5 ? 3 : maxP === 7 ? 5 : maxP === 11 ? 7 : maxP === 13 ? 11 : maxP === 17 ? 13 : 17;
    b.addMcq({
      cat: 'l1', level: 'امتحانی',
      prompt: `برای تشخیص اول بودن عدد ${fa(n)}، بررسی بخش‌پذیری آن حداکثر تا کدام عدد اول کافی است؟`,
      correctText: fa(maxP),
      distractors: [fa(nextP), fa(prevP), fa(maxP + 2)],
      solution: `چون ${fa(maxP)}² = ${fa(maxP * maxP)} ≤ ${fa(n)} اما ${fa(nextP)}² = ${fa(nextP * nextP)} > ${fa(n)}، بررسی تا عدد اول ${fa(maxP)} کافی است.`,
    });
  }

  // --- L2: روش غربال اراتستن ---
  // Which step crosses out composite n for the first time?
  const sieveFirstStep = [
    35, 49, 51, 55, 57, 65, 77, 85, 87, 91, 95, 115, 119, 121, 133, 143, 169, 187,
  ];
  for (const n of sieveFirstStep) {
    const sp = primeFactors(n)[0];
    const lp = primeFactors(n)[primeFactors(n).length - 1];
    const d1 = lp !== sp ? `مضرب‌های ${fa(lp)}` : `مضرب‌های ${fa(sp + 2)}`;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `در روش غربال عددهای ۱ تا ۲۰۰، عدد ${fa(n)} برای اولین بار در مرحله خط زدن کدام مضرب‌ها خط می‌خورد؟`,
      correctText: `مضرب‌های ${fa(sp)}`,
      distractors: [d1, 'مضرب‌های ۲', 'خط نمی‌خورد (اول است)'],
      solution: `کوچک‌ترین شمارنده اول عدد ${fa(n)} برابر ${fa(sp)} است (${fa(n)} = ${primeFactors(n).map(fa).join(' × ')})؛ پس در مرحله مضرب‌های ${fa(sp)} خط می‌خورد.`,
    });
  }

  // First newly crossed-out multiple of prime p in sieve
  for (const p of [3, 5, 7, 11, 13, 17, 19]) {
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `در روش غربال اراتستن (تا عدد ۴۰۰)، اولین عددی که در مرحله خط زدن مضرب‌های ${fa(p)} برای نخستین بار خط می‌خورد کدام است؟`,
      correctText: fa(p * p),
      distractors: [fa(2 * p), fa(3 * p), fa(p * (p + 2))],
      solution: `تمام مضرب‌های ۲×${fa(p)} تا (${fa(p - 1)})×${fa(p)} قبلاً توسط عددهای اول کوچک‌تر خط خورده‌اند؛ اولین مضرب جدید دقیقاً ${fa(p)}² = ${fa(p * p)} است.`,
    });
  }

  // Count of primes in an interval
  const rangeCounts = [
    [1, 20, 8], [1, 30, 10], [1, 50, 15], [1, 100, 25], [20, 40, 4], [50, 70, 4], [70, 90, 5],
  ];
  for (const [lo, hi, cnt] of rangeCounts) {
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `در بازه عددهای طبیعی ${fa(lo)} تا ${fa(hi)} دقیقاً چند عدد اول وجود دارد؟`,
      correctText: `${fa(cnt)} عدد`,
      distractors: [`${fa(cnt + 1)} عدد`, `${fa(cnt - 1)} عدد`, `${fa(cnt + 2)} عدد`],
      solution: `با غربال کردن عددهای ${fa(lo)} تا ${fa(hi)} دقیقاً ${fa(cnt)} عدد اول باقی می‌ماند.`,
    });
  }

  // --- L3: عددهای نسبت به هم اول ---
  const coprimeQs = [
    { a: 8, b: 15, cop: true }, { a: 9, b: 16, cop: true }, { a: 14, b: 15, cop: true },
    { a: 21, b: 25, cop: true }, { a: 18, b: 35, cop: true }, { a: 27, b: 32, cop: true },
    { a: 15, b: 28, cop: true }, { a: 16, b: 27, cop: true }, { a: 24, b: 35, cop: true },
    { a: 14, b: 27, cop: true },
  ];
  for (const { a, b: bVal } of coprimeQs) {
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `کدام جفت عدد زیر نسبت به هم اول هستند؟`,
      correctText: `${fa(a)} و ${fa(bVal)}`,
      distractors: [`${fa(a)} و ${fa(a + 2)}`, `۱۵ و ۲۱`, `۱۴ و ۳۵`],
      solution: `ب.م.م دو عدد ${fa(a)} و ${fa(bVal)} برابر ۱ است، پس نسبت به هم اول‌اند. (۱۵ و ۲۱ بر ۳، ۱۴ و ۳۵ بر ۷ بخش‌پذیرند).`,
    });
  }

  // LCM of coprime numbers
  const copLcm = [
    [8, 9], [9, 10], [11, 12], [7, 15], [8, 15], [9, 14], [12, 13], [14, 15], [6, 25], [10, 21],
  ];
  for (const [x, y] of copLcm) {
    const ans = x * y;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `چون دو عدد ${fa(x)} و ${fa(y)} نسبت به هم اول‌اند، ک.م.م آن‌ها کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(x + y), fa(ans / 2 === Math.floor(ans / 2) ? ans / 2 : ans + x), fa(1)],
      solution: `ک.م.م دو عدد نسبت به هم اول برابر حاصل‌ضرب آن‌هاست: ${fa(x)} × ${fa(y)} = ${fa(ans)}.`,
    });
  }

  // Count of numbers < n coprime to n (Euler totient)
  const totientCases = [
    [8, 4], [9, 6], [10, 4], [12, 4], [15, 8], [16, 8], [18, 6], [20, 8],
  ];
  for (const [n, phi] of totientCases) {
    b.addMcq({
      cat: 'l3', level: 'پیشرفته',
      prompt: `چند عدد طبیعی کوچک‌تر از ${fa(n)} وجود دارد که با ${fa(n)} نسبت به هم اول باشد؟`,
      correctText: `${fa(phi)} عدد`,
      distractors: [`${fa(phi - 1)} عدد`, `${fa(phi + 1)} عدد`, `${fa(phi + 2)} عدد`],
      solution: `با شمارش عددهای ۱ تا ${fa(n - 1)} که هیچ عامل اول مشترکی با ${fa(n)} ندارند (فراموش نکنید عدد ۱ هم شامل می‌شود)، دقیقاً ${fa(phi)} عدد به دست می‌آید.`,
    });
  }

  const copCurated = [
    {
      level: 'امتحانی',
      prompt: 'کدام عبارت همواره درست است؟',
      correctText: 'هر دو عدد طبیعی متوالی نسبت به هم اول‌اند.',
      distractors: ['دو عدد نسبت به هم اول حتماً خودشان اول‌اند.', 'دو عدد زوج می‌توانند نسبت به هم اول باشند.', 'ک.م.م دو عدد نسبت به هم اول برابر ۱ است.'],
      solution: 'دو عدد طبیعی متوالی مثل n و n+1 هیچ شمارنده مشترکی جز ۱ ندارند، پس همواره نسبت به هم اول‌اند.',
    },
    {
      level: 'متوسط',
      prompt: 'کدام کسر زیر به ساده‌ترین شکل خود (تحویل‌ناپذیر) نوشته شده است؟',
      correctText: '۱۵/۲۸',
      distractors: ['۱۴/۲۱', '۱۸/۲۷', '۲۱/۳۵'],
      solution: 'صورت و مخرج ۱۵/۲۸ نسبت به هم اول‌اند (ب.م.م = ۱)، پس دیگر ساده نمی‌شود.',
    },
    {
      level: 'پیشرفته',
      prompt: 'اگر دو عدد طبیعی a و b نسبت به هم اول و حاصل‌ضربشان ۳۶ باشد، بیشترین مقدار ممکن برای a + b کدام است؟',
      correctText: '۳۷',
      distractors: ['۱۳', '۱۵', '۲۰'],
      solution: 'جفت‌های نسبت به هم اول با ضرب ۳۶ فقط (۱، ۳۶) و (۴، ۹) هستند. بیشترین مجموع: ۱ + ۳۶ = ۳۷.',
    },
    {
      level: 'امتحانی',
      prompt: 'اگر ب.م.م دو عدد برابر ۱ و ک.م.م آن‌ها ۶۰ باشد و یکی از عددها ۱۲ باشد، عدد دیگر کدام است؟',
      correctText: '۵',
      distractors: ['۶', '۱۰', '۱۵'],
      solution: 'چون ب.م.م = ۱ است، حاصل‌ضرب دو عدد برابر ک.م.م (۶۰) است: ۶۰ ÷ ۱۲ = ۵.',
    },
  ];
  for (const q of copCurated) b.addMcq({ cat: 'l3', ...q });

  // --- Descriptive Practice (24+ questions) ---
  const descPrimeCheck = [127, 133, 143, 149, 161, 173, 187, 191];
  for (const n of descPrimeCheck) {
    const p = isPrime(n);
    const pf = primeFactors(n);
    b.addDesc({
      cat: 'l1', level: 'متوسط',
      prompt: `با استفاده از آزمون بخش‌پذیری بر عددهای اول مناسب، بررسی کنید عدد ${fa(n)} اول است یا مرکب.`,
      solution: p
        ? `بخش‌پذیری ${fa(n)} را بر عددهای اولی که مربعشان کوچک‌تر یا مساوی ${fa(n)} است (۲، ۳، ۵، ۷، ۱۱، ۱۳) بررسی می‌کنیم؛ بر هیچ‌کدام بخش‌پذیر نیست پس ${fa(n)} عدد اول است.`
        : `با بررسی عددهای اول متوالی، می‌بینیم ${fa(n)} بر ${fa(pf[0])} بخش‌پذیر است: ${fa(n)} = ${pf.map(fa).join(' × ')}. پس عدد مرکب است.`,
    });
  }

  const descSieve = [
    { cat: 'l2', level: 'متوسط', prompt: 'در روش غربال عددهای ۱ تا ۱۰۰، کدام عددها در مرحله خط زدن مضرب‌های ۷ برای اولین بار خط می‌خورند؟ توضیح دهید.', solution: 'مضرب‌های ۲×۷ تا ۶×۷ قبلاً خط خورده‌اند. اولین مضرب جدید ۷×۷=۴۹، بعدی ۷×۱۱=۷۷ و آخرین ۷×۱۳=۹۱ است. پس فقط ۴۹، ۷۷ و ۹۱.' },
    { cat: 'l2', level: 'امتحانی', prompt: 'برای یافتن همه عددهای اول بین ۱ تا ۱۷۰ به روش غربال، مضرب‌های کدام عددهای اول را باید خط زد؟ آخرین عدد مرکبی که در مرحله آخر خط می‌خورد چیست؟', solution: 'چون ۱۳² = ۱۶۹ ≤ ۱۷۰ و ۱۷² = ۲۸۹ > ۱۷۰، باید مضرب‌های ۲، ۳، ۵، ۷، ۱۱ و ۱۳ را خط بزنیم. در مرحله ۱۳ تنها مضرب جدید ۱۶۹ = ۱۳×۱۳ است.' },
    { cat: 'l2', level: 'ساده', prompt: 'چرا در روش غربال ۱ تا ۶۰ نیازی به خط زدن مضرب‌های ۱۱ نیست؟', solution: 'زیرا اولین مضرب جدید ۱۱ برابر ۱۱² = ۱۲۱ است که از ۶۰ بزرگ‌تر است و تمام مضرب‌های کوچک‌تر ۱۱ قبلاً خط خورده‌اند.' },
    { cat: 'l2', level: 'پیشرفته', prompt: 'در غربال عددهای ۱ تا ۱۵۰، بعد از خط زدن مضرب‌های ۲، ۳، ۵ و ۷، دقیقاً چند عدد مرکب هنوز خط نخورده‌اند؟ آن‌ها را نام ببرید.', solution: 'فقط مضرب‌های جدید ۱۱ که کمتر از ۱۵۰ هستند باقی مانده‌اند: ۱۱×۱۱ = ۱۲۱ و ۱۱×۱۳ = ۱۴۳ (۲ عدد مرکب).' },
    { cat: 'l2', level: 'متوسط', prompt: 'در غربال ۱ تا ۱۲۰، عدد ۹۱، عدد ۸۷ و عدد ۱۱۹ هرکدام برای اولین بار در مرحله کدام عدد اول خط می‌خورند؟', solution: '۹۱ = ۷×۱۳ (مرحله ۷)، ۸۷ = ۳×۲۹ (مرحله ۳)، ۱۱۹ = ۷×۱۷ (مرحله ۷).' },
    { cat: 'l2', level: 'ساده', prompt: 'همه عددهای اول بین ۵۰ تا ۸۰ را با توضیح کوتاه پیدا کنید.', solution: 'با حذف زوج‌ها و مضرب‌های ۳، ۵ و ۷ باقی می‌مانند: ۵۳، ۵۹، ۶۱، ۶۷، ۷۱، ۷۳، ۷۹ (۷ عدد اول).' },
    { cat: 'l3', level: 'ساده', prompt: 'دو عدد مرکب مثال بزنید که نسبت به هم اول باشند و ب.م.م و ک.م.م آن‌ها را بنویسید.', solution: 'مثلاً ۸ (= ۲³) و ۱۵ (= ۳×۵) هر دو مرکب‌اند ولی هیچ عامل اول مشترکی ندارند. پس ب.م.م = ۱ و ک.م.م = ۸×۱۵ = ۱۲۰.' },
    { cat: 'l3', level: 'متوسط', prompt: 'تمام عددهای طبیعی کوچک‌تر از ۱۵ را که با ۱۵ نسبت به هم اول هستند بنویسید.', solution: 'عوامل اول ۱۵ برابر ۳ و ۵ هستند. از ۱ تا ۱۴ مضرب‌های ۳ و ۵ را حذف می‌کنیم: ۱، ۲، ۴، ۷، ۸، ۱۱، ۱۳، ۱۴ (۸ عدد).' },
    { cat: 'l3', level: 'امتحانی', prompt: 'جفت عددهای طبیعی و نسبت به هم اولی را بیابید که حاصل‌ضربشان برابر ۴۸ باشد.', solution: '۴۸ = ۲⁴ × ۳. برای این‌که دو عدد عامل مشترک نداشته باشند، همه توان‌های ۲ باید در یک عدد باشند: (۱، ۴۸) و (۳، ۱۶).' },
    { cat: 'l3', level: 'پیشرفته', prompt: 'حاصل‌ضرب دو عدد طبیعی نسبت به هم اول برابر ۷۲ و مجموع آن‌ها ۱۷ است. آن دو عدد کدام‌اند؟', solution: '۷۲ = ۲³ × ۳² = ۸ × ۹. دو عدد ۸ و ۹ نسبت به هم اول‌اند و مجموعشان ۸ + ۹ = ۱۷ است.' },
    { cat: 'l3', level: 'متوسط', prompt: 'بررسی کنید آیا دو عدد ۳۹ و ۵۲ نسبت به هم اول هستند؟ اگر نیستند کسر ۳۹/۵۲ را به ساده‌ترین صورت بنویسید.', solution: '۳۹ = ۳ × ۱۳ و ۵۲ = ۴ × ۱۳. چون ب.م.م آن‌ها ۱۳ است، نسبت به هم اول نیستند و کسر ساده‌شده ۳/۴ است.' },
    { cat: 'l3', level: 'ساده', prompt: 'چرا دو عدد طبیعی متوالی (مثل ۹۹ و ۱۰۰) همیشه نسبت به هم اول‌اند؟ ک.م.م ۹۹ و ۱۰۰ چقدر است؟', solution: 'زیرا اختلافشان ۱ است و هیچ عدد بزرگ‌تر از ۱ نمی‌تواند هر دو را بشمارد؛ پس ب.م.م = ۱ و ک.م.م = ۹۹ × ۱۰۰ = ۹۹۰۰.' },
    { cat: 'l1', level: 'متوسط', prompt: 'عدد ۳۶۰ را به عوامل اول تجزیه کنید و تعداد شمارنده‌های اول متمایز آن را بنویسید.', solution: '۳۶۰ = ۲³ × ۳² × ۵. شمارنده‌های اول متمایز آن ۲، ۳ و ۵ (۳ عدد) هستند.' },
    { cat: 'l1', level: 'پیشرفته', prompt: 'مجموع دو عدد اول برابر ۵۵ است. آن دو عدد کدام‌اند و حاصل‌ضربشان چقدر است؟', solution: 'چون مجموع دو عدد فرد شده، حتماً یکی زوج است. تنها عدد اول زوج ۲ است؛ پس عدد دوم ۵۵ - ۲ = ۵۳ (اول) و حاصل‌ضرب ۲×۵۳ = ۱۰۶ است.' },
    { cat: 'l2', level: 'متوسط', prompt: 'تفاوت بین «عدد اول» و «دو عدد نسبت به هم اول» را با مثال توضیح دهید.', solution: 'اول بودن ویژگی یک عدد است (فقط ۲ شمارنده دارد، مثل ۷). نسبت به هم اول بودن ویژگی یک جفت عدد است که ب.م.م آن‌ها ۱ باشد حتی اگر خودشان مرکب باشند (مثل ۹ و ۱۰).' },
    { cat: 'l3', level: 'امتحانی', prompt: 'کسر ۴۲/۶۵ آیا به ساده‌ترین شکل خود نوشته شده است؟ با تجزیه توضیح دهید.', solution: '۴۲ = ۲×۳×۷ و ۶۵ = ۵×۱۳. هیچ عامل اول مشترکی ندارند (نسبت به هم اول‌اند)، پس کسر به ساده‌ترین شکل است.' },
  ];
  for (const d of descSieve) b.addDesc(d);

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 3) g8-ch3: فصل ۳ — چندضلعی‌ها
// ============================================================================
function buildG8Ch3() {
  const b = createBankBuilder('g8c3', 8300);

  // --- L1: چندضلعی‌ها، قطرها و تقارن ---
  for (const n of [4, 5, 6, 7, 8, 9, 10, 12, 15]) {
    const diags = (n * (n - 3)) / 2;
    b.addMcq({
      cat: 'l1', level: n <= 8 ? 'ساده' : 'متوسط',
      prompt: `یک ${fa(n)}‌ضلعی محدب در مجموع چند قطر دارد؟`,
      correctText: `${fa(diags)} قطر`,
      distractors: [`${fa(n - 3)} قطر`, `${fa(n * (n - 3))} قطر`, `${fa((n * (n - 1)) / 2)} قطر`],
      solution: `تعداد کل قطرها برابر n(n-3)÷2 = ${fa(n)}×${fa(n - 3)}÷2 = ${fa(diags)} قطر است.`,
    });
  }

  for (const n of [5, 6, 7, 8, 9, 10, 12]) {
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `از یک رأس یک ${fa(n)}‌ضلعی محدب چند قطر می‌توان رسم کرد و این قطرها چندضلعی را به چند مثلث تقسیم می‌کنند؟`,
      correctText: `${fa(n - 3)} قطر و ${fa(n - 2)} مثلث`,
      distractors: [`${fa(n - 2)} قطر و ${fa(n - 3)} مثلث`, `${fa(n - 1)} قطر و ${fa(n - 2)} مثلث`, `${fa(n - 3)} قطر و ${fa(n)} مثلث`],
      solution: `از یک رأس n-3 = ${fa(n - 3)} قطر رسم می‌شود که شکل را به n-2 = ${fa(n - 2)} مثلث تقسیم می‌کند.`,
    });
  }

  const symCurated = [
    { level: 'ساده', prompt: 'کدام شکل زیر محور تقارن ندارد اما مرکز تقارن دارد؟', correctText: 'متوازی‌الاضلاع (غیرمستطیل و غیرلوزی)', distractors: ['مستطیل', 'مثلث متساوی‌الاضلاع', 'ذوزنقه متساوی‌الساقین'], solution: 'متوازی‌الاضلاع خط تقارن ندارد اما محل تقاطع قطرهایش مرکز تقارن است.' },
    { level: 'ساده', prompt: 'کدام شکل زیر هم محور تقارن دارد و هم مرکز تقارن؟', correctText: 'لوزی', distractors: ['مثلث متساوی‌الاضلاع', 'پنج‌ضلعی منتظم', 'ذوزنقه متساوی‌الساقین'], solution: 'لوزی ۲ محور تقارن (قطرها) و ۱ مرکز تقارن دارد.' },
    { level: 'متوسط', prompt: 'کدام چندضلعی منتظم زیر دارای مرکز تقارن نیست؟', correctText: 'هفت‌ضلعی منتظم', distractors: ['شش‌ضلعی منتظم', 'هشت‌ضلعی منتظم', 'ده‌ضلعی منتظم'], solution: 'چندضلعی منتظم فقط زمانی مرکز تقارن دارد که تعداد ضلع‌هایش زوج باشد.' },
    { level: 'ساده', prompt: 'تعداد محورهای تقارن مربع و مستطیل به ترتیب کدام است؟', correctText: '۴ و ۲', distractors: ['۲ و ۴', '۴ و ۴', '۲ و ۲'], solution: 'مربع ۴ محور تقارن (۲ قطر و ۲ عمودمنصف اضلاع) و مستطیل ۲ محور تقارن دارد.' },
    { level: 'امتحانی', prompt: 'کدام شکل زیر دقیقاً ۱ محور تقارن دارد و مرکز تقارن ندارد؟', correctText: 'ذوزنقه متساوی‌الساقین', distractors: ['مربع', 'متوازی‌الاضلاع', 'شش‌ضلعی منتظم'], solution: 'ذوزنقه متساوی‌الساقین فقط ۱ خط تقارن عمود بر قاعده‌ها دارد و مرکز تقارن ندارد.' },
    { level: 'متوسط', prompt: 'اگر حداقل یکی از زاویه‌های داخلی یک چندضلعی بزرگ‌تر از ۱۸۰ درجه باشد، آن چندضلعی چگونه است؟', correctText: 'مقعر', distractors: ['محدب', 'منتظم', 'متساوی‌الاضلاع'], solution: 'چندضلعی دارای زاویه داخلی بزرگ‌تر از ۱۸۰° مقعر نامیده می‌شود.' },
  ];
  for (const q of symCurated) b.addMcq({ cat: 'l1', ...q });

  // --- L2: توازی و تعامد ---
  // Parallel lines with transversal: corresponding / alternate interior / co-interior
  for (const ang of [35, 42, 48, 55, 62, 68, 74, 80, 110, 125]) {
    const supp = 180 - ang;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `دو خط موازی توسط یک خط مورب قطع شده‌اند. اگر اندازه یکی از زاویه‌های داخلی یک‌طرف مورب ${fa(ang)} درجه باشد، زاویه داخلی دیگر در همان طرف مورب چند درجه است؟`,
      correctText: `${fa(supp)} درجه`,
      distractors: [`${fa(ang)} درجه`, `${fa(Math.abs(90 - ang))} درجه`, `${fa(360 - ang)} درجه`],
      solution: `زاویه‌های داخلی یک‌طرف مورب مکمل یکدیگرند: ۱۸۰ - ${fa(ang)} = ${fa(supp)} درجه.`,
    });
  }

  // Algebraic parallel lines: alternate interior angles (a*x + c1 = b*x + c2)
  const parAlg = [
    [3, -10, 2, 25, 35], [4, -15, 3, 20, 35], [5, -20, 3, 30, 25],
    [4, 10, 2, 50, 20], [3, 15, 2, 40, 25], [5, -5, 4, 15, 20],
  ];
  for (const [a1, c1, a2, c2, x] of parAlg) {
    const ang = a1 * x + c1;
    const s1 = c1 >= 0 ? `+ ${fa(c1)}` : `- ${fa(-c1)}`;
    const s2 = c2 >= 0 ? `+ ${fa(c2)}` : `- ${fa(-c2)}`;
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `دو خط موازی با یک خط مورب قطع شده‌اند. اگر دو زاویه متبادل داخلی برابر (${fa(a1)}x ${s1})° و (${fa(a2)}x ${s2})° باشند، اندازه هرکدام از این زاویه‌ها چند درجه است؟`,
      correctText: `${fa(ang)} درجه`,
      distractors: [`${fa(x)} درجه`, `${fa(180 - ang)} درجه`, `${fa(ang + 10)} درجه`],
      solution: `زاویه‌های متبادل داخلی برابرند: ${fa(a1)}x ${s1} = ${fa(a2)}x ${s2} ← x = ${fa(x)} ← زاویه = ${fa(ang)} درجه.`,
    });
  }

  // Co-interior ratio: k1*x + k2*x = 180
  const parRatio = [[1, 2], [1, 3], [1, 4], [2, 3], [4, 5], [1, 5], [2, 7], [5, 7]];
  for (const [r1, r2] of parRatio) {
    const x = 180 / (r1 + r2);
    const small = r1 * x;
    const big = r2 * x;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `در تقاطع دو خط موازی با یک خط مورب، نسبت دو زاویه داخلی یک‌طرف مورب برابر ${fa(r1)} به ${fa(r2)} است. زاویه کوچک‌تر چند درجه است؟`,
      correctText: `${fa(small)} درجه`,
      distractors: [`${fa(big)} درجه`, `${fa(x)} درجه`, `${fa(small + 15)} درجه`],
      solution: `${fa(r1)}x + ${fa(r2)}x = ۱۸۰ ← ${fa(r1 + r2)}x = ۱۸۰ ← x = ${fa(x)} ← زاویه کوچک‌تر = ${fa(small)} درجه.`,
    });
  }

  // --- L3: چهارضلعی‌ها ---
  // Parallelogram consecutive angles
  for (const a of [40, 50, 55, 65, 70, 75, 82, 105]) {
    const adj = 180 - a;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `در یک متوازی‌الاضلاع، اندازه یکی از زاویه‌ها ${fa(a)} درجه است. اندازه زاویه مجاور آن چند درجه است؟`,
      correctText: `${fa(adj)} درجه`,
      distractors: [`${fa(a)} درجه`, `${fa(Math.abs(90 - a))} درجه`, `${fa(360 - a)} درجه`],
      solution: `در متوازی‌الاضلاع زاویه‌های مجاور مکمل‌اند: ۱۸۰ - ${fa(a)} = ${fa(adj)} درجه.`,
    });
  }

  // Rhombus angle with diagonal
  for (const a of [50, 60, 70, 80, 100, 110, 120, 130]) {
    const half = a / 2;
    const otherHalf = (180 - a) / 2;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `در یک لوزی یکی از زاویه‌ها ${fa(a)} درجه است. قطری که از رأس این زاویه می‌گذرد، با ضلع لوزی چه زاویه‌ای می‌سازد؟`,
      correctText: `${fa(half)} درجه`,
      distractors: [`${fa(otherHalf)} درجه`, `${fa(a)} درجه`, `${fa(180 - a)} درجه`],
      solution: `قطر لوزی نیمساز زاویه است؛ پس زاویه بین قطر و ضلع برابر ${fa(a)} ÷ ۲ = ${fa(half)} درجه است.`,
    });
  }

  const quadCurated = [
    { level: 'ساده', prompt: 'در کدام چهارضلعی زیر، قطرها همیشه با هم مساوی‌اند اما الزاماً بر هم عمود نیستند؟', correctText: 'مستطیل', distractors: ['لوزی', 'متوازی‌الاضلاع', 'مربع'], solution: 'قطرهای مستطیل همواره مساوی‌اند و هم را نصف می‌کنند، اما تنها در حالت مربع بر هم عمودند.' },
    { level: 'ساده', prompt: 'در کدام چهارضلعی زیر، قطرها بر هم عمودند، یکدیگر را نصف می‌کنند و نیمساز زاویه‌ها هستند؟', correctText: 'لوزی', distractors: ['مستطیل', 'ذوزنقه', 'متوازی‌الاضلاع معمولی'], solution: 'این سه ویژگی متعلق به قطرهای لوزی (و مربع) است.' },
    { level: 'متوسط', prompt: 'اگر در چهارضلعی ABCD قطرها یکدیگر را نصف کنند و با هم مساوی باشند، این چهارضلعی قطعاً چیست؟', correctText: 'مستطیل', distractors: ['لوزی', 'ذوزنقه', 'فقط متوازی‌الاضلاع'], solution: 'متوازی‌الاضلاعی که قطرهای مساوی دارد حتماً مستطیل است.' },
    { level: 'امتحانی', prompt: 'در یک چهارضلعی سه زاویه برابر ۸۵°، ۹۵° و ۱۱۰° هستند. زاویه چهارم چند درجه است؟', correctText: '۷۰ درجه', distractors: ['۸۰ درجه', '۶۰ درجه', '۹۰ درجه'], solution: 'مجموع زاویه‌های چهارضلعی ۳۶۰° است: ۳۶۰ - (۸۵ + ۹۵ + ۱۱۰) = ۳۶۰ - ۲۹۰ = ۷۰°.' },
  ];
  for (const q of quadCurated) b.addMcq({ cat: 'l3', ...q });

  // --- L4: زاویه‌های داخلی و خارجی چندضلعی‌ها ---
  // Sum of interior angles
  for (const n of [5, 6, 7, 8, 9, 10, 11, 12, 14, 15]) {
    const sum = (n - 2) * 180;
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `مجموع زاویه‌های داخلی یک ${fa(n)}‌ضلعی محدب چند درجه است؟`,
      correctText: `${fa(sum)} درجه`,
      distractors: [`${fa(n * 180)} درجه`, `${fa((n - 1) * 180)} درجه`, `${fa((n - 3) * 180)} درجه`],
      solution: `مجموع زاویه‌های داخلی برابر (n - 2) × ۱۸۰ = ${fa(n - 2)} × ۱۸۰ = ${fa(sum)} درجه است.`,
    });
  }

  // Regular polygon each interior angle
  for (const n of [5, 6, 8, 9, 10, 12, 15, 18, 20]) {
    const ext = 360 / n;
    const intr = 180 - ext;
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `اندازه هر زاویه داخلی یک ${fa(n)}‌ضلعی منتظم چند درجه است؟`,
      correctText: `${fa(intr)} درجه`,
      distractors: [`${fa(ext)} درجه`, `${fa(intr - 10)} درجه`, `${fa(intr + 12)} درجه`],
      solution: `هر زاویه خارجی برابر ۳۶۰ ÷ ${fa(n)} = ${fa(ext)} درجه است؛ پس هر زاویه داخلی ۱۸۰ - ${fa(ext)} = ${fa(intr)} درجه می‌شود.`,
    });
  }

  // Inverse: given interior angle of regular polygon, find n
  for (const [intr, n] of [[108, 5], [120, 6], [135, 8], [140, 9], [144, 10], [150, 12], [156, 15], [160, 18], [162, 20], [165, 24]]) {
    const ext = 180 - intr;
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `هر زاویه داخلی یک چندضلعی منتظم ${fa(intr)} درجه است. این چندضلعی چند ضلع دارد؟`,
      correctText: `${fa(n)} ضلع`,
      distractors: [`${fa(n - 2)} ضلع`, `${fa(n + 2)} ضلع`, `${fa(ext)} ضلع`],
      solution: `هر زاویه خارجی = ۱۸۰ - ${fa(intr)} = ${fa(ext)} درجه. پس تعداد ضلع‌ها = ۳۶۰ ÷ ${fa(ext)} = ${fa(n)}.`,
    });
  }

  // --- Descriptive Practice (24+ questions) ---
  const descG8C3 = [
    { cat: 'l1', level: 'ساده', prompt: 'تعداد قطرها از یک رأس و تعداد کل قطرهای یک ده‌ضلعی محدب را با فرمول محاسبه کنید.', solution: 'از یک رأس: ۱۰ - ۳ = ۷ قطر. کل قطرها: ۱۰ × (۱۰ - ۳) ÷ ۲ = ۳۵ قطر.' },
    { cat: 'l1', level: 'متوسط', prompt: 'یک چندضلعی محدب دقیقاً ۲۷ قطر دارد. تعداد ضلع‌های آن را بیابید.', solution: 'n(n - 3) ÷ ۲ = ۲۷ ← n(n - 3) = ۵۴ = ۹ × ۶ ← پس n = ۹ (نه‌ضلعی).' },
    { cat: 'l1', level: 'ساده', prompt: 'جدولی بنویسید و تعداد محور تقارن و وجود مرکز تقارن را برای مستطیل، لوزی، مربع و متوازی‌الاضلاع مقایسه کنید.', solution: 'مستطیل: ۲ محور + مرکز دارد | لوزی: ۲ محور + مرکز دارد | مربع: ۴ محور + مرکز دارد | متوازی‌الاضلاع: ۰ محور + مرکز دارد.' },
    { cat: 'l1', level: 'متوسط', prompt: 'توضیح دهید چرا پنج‌ضلعی منتظم مرکز تقارن ندارد ولی شش‌ضلعی منتظم مرکز تقارن دارد.', solution: 'با دوران ۱۸۰ درجه حول مرکز، در شش‌ضلعی هر رأس روی رأس روبه‌رویش می‌افتد (چون ۶ زوج است)، اما در پنج‌ضلعی رأس روی وسط ضلع روبه‌رو می‌افتد و منطبق نمی‌شود.' },
    { cat: 'l2', level: 'متوسط', prompt: 'دو خط موازی با یک مورب قطع شده‌اند. دو زاویه متناظر برابر (۴x - ۱۵)° و (۲x + ۳۵)° هستند. مقدار x و زاویه مکمل آن‌ها را بیابید.', solution: '۴x - ۱۵ = ۲x + ۳۵ ← ۲x = ۵۰ ← x = ۲۵. زاویه = ۴(۲۵)-۱۵ = ۸۵°. مکمل آن = ۱۸۰ - ۸۵ = ۹۵°.' },
    { cat: 'l2', level: 'امتحانی', prompt: 'دو زاویه داخلی یک‌طرف مورب در دو خط موازی برابر (۳x + ۱۰)° و (۲x + ۲۰)° هستند. اندازه هر دو زاویه را محاسبه کنید.', solution: 'مجموع ۱۸۰° است: ۵x + ۳۰ = ۱۸۰ ← ۵x = ۱۵۰ ← x = ۳۰. زاویه‌ها: ۱۰۰° و ۸۰°.' },
    { cat: 'l2', level: 'پیشرفته', prompt: 'ثابت کنید اگر دو خط عمود بر یک خط سوم باشند، با یکدیگر موازی‌اند.', solution: 'خط سوم هر دو خط را با زاویه ۹۰° قطع می‌کند؛ بنابراین دو زاویه متناظر هر دو ۹۰° و با هم مساوی‌اند. طبق شرط توازی، دو خط با هم موازی هستند.' },
    { cat: 'l2', level: 'متوسط', prompt: 'در دو خط موازی و یک خط مورب، یکی از زاویه‌ها ۵۰ درجه است. اندازه ۷ زاویه دیگر را توضیح دهید.', solution: '۴ زاویه حاده همگی ۵۰° (متقابل‌به‌رأس و متناظر و متبادل) و ۴ زاویه منفرجه همگی مکمل ۵۰° یعنی ۱۳۰° هستند.' },
    { cat: 'l3', level: 'ساده', prompt: 'در متوازی‌الاضلاع ABCD زاویه A برابر (۲x + ۱۰)° و زاویه B برابر (۳x - ۳۰)° است. اندازه تمام زاویه‌های متوازی‌الاضلاع را بیابید.', solution: 'زاویه‌های مجاور A و B مکمل‌اند: ۵x - ۲۰ = ۱۸۰ ← ۵x = ۲۰۰ ← x = ۴۰. پس A = C = ۹۰° و B = D = ۹۰° (متوازی‌الاضلاع مستطیل است!).' },
    { cat: 'l3', level: 'متوسط', prompt: 'در یک لوزی زاویه حاده ۶۴ درجه است. زاویه بین قطر بزرگ و ضلع، و زاویه بین قطر کوچک و ضلع را بیابید.', solution: 'قطر بزرگ نیمساز زاویه ۶۴° است پس با ضلع ۳۲° می‌سازد. زاویه منفرجه لوزی ۱۱۶° است و قطر کوچک نیمساز آن است پس با ضلع ۵۸° می‌سازد.' },
    { cat: 'l3', level: 'امتحانی', prompt: 'ثابت کنید در هر متوازی‌الاضلاع، نیمسازهای دو زاویه مجاور بر یکدیگر عمودند.', solution: 'مجموع دو زاویه مجاور ۱۸۰° است. پس مجموع نصف آن‌ها (دو زاویه حاصل از نیمسازها در مثلث) برابر ۹۰° است؛ در نتیجه زاویه سوم مثلث (زاویه تقاطع نیمسازها) برابر ۱۸۰ - ۹۰ = ۹۰° است.' },
    { cat: 'l3', level: 'ساده', prompt: 'در یک ذوزنقه متساوی‌الساقین یکی از زاویه‌های پای قاعده بزرگ ۷۲ درجه است. سه زاویه دیگر را حساب کنید.', solution: 'زاویه دیگر پای قاعده بزرگ نیز ۷۲° است. دو زاویه بالای ساق‌ها مکمل ۷۲° یعنی هرکدام ۱۰۸° هستند.' },
    { cat: 'l4', level: 'ساده', prompt: 'مجموع زاویه‌های داخلی یک هشت‌ضلعی محدب و اندازه هر زاویه داخلی هشت‌ضلعی منتظم را حساب کنید.', solution: 'مجموع = (۸ - ۲) × ۱۸۰ = ۱۰۸۰°. هر زاویه داخلی منتظم = ۱۰۸۰ ÷ ۸ = ۱۳۵°.' },
    { cat: 'l4', level: 'متوسط', prompt: 'مجموع زاویه‌های داخلی یک چندضلعی محدب ۱۸۰۰ درجه است. این چندضلعی چند ضلع و چند قطر دارد؟', solution: '(n - 2) × ۱۸۰ = ۱۸۰۰ ← n - 2 = ۱۰ ← n = ۱۲ ضلع. تعداد قطرها = ۱۲ × ۹ ÷ ۲ = ۵۴ قطر.' },
    { cat: 'l4', level: 'امتحانی', prompt: 'در یک چندضلعی منتظم، هر زاویه داخلی ۵ برابر هر زاویه خارجی است. این چندضلعی چند ضلع دارد؟', solution: 'خارجی را x و داخلی را ۵x می‌نامیم: x + ۵x = ۱۸۰ ← ۶x = ۱۸۰ ← x = ۳۰°. تعداد ضلع‌ها = ۳۶۰ ÷ ۳۰ = ۱۲ ضلع.' },
    { cat: 'l4', level: 'پیشرفته', prompt: 'آیا چندضلعی منتظمی وجود دارد که هر زاویه داخلی آن ۱۴۵ درجه باشد؟ با استدلال پاسخ دهید.', solution: 'اگر داخلی ۱۴۵° باشد، زاویه خارجی ۱۸۰ - ۱۴۵ = ۳۵° می‌شود. اما ۳۶۰ بر ۳۵ بخش‌پذیر نیست، پس چنین چندضلعی منتظمی وجود ندارد.' },
    { cat: 'l4', level: 'متوسط', prompt: 'چهار زاویه یک پنج‌ضلعی محدب برابر ۹۵°، ۱۱۰°، ۱۱۵° و ۱۲۰° هستند. زاویه پنجم چند درجه است؟', solution: 'مجموع زاویه‌های پنج‌ضلعی ۵۴۰° است. مجموع چهار زاویه = ۴۴۰°. زاویه پنجم = ۵۴۰ - ۴۴۰ = ۱۰۰°.' },
    { cat: 'l4', level: 'متوسط', prompt: 'اندازه هر زاویه داخلی و هر زاویه خارجی یک پانزده‌ضلعی منتظم را بیابید.', solution: 'خارجی = ۳۶۰ ÷ ۱۵ = ۲۴°. داخلی = ۱۸۰ - ۲۴ = ۱۵۶°.' },
    { cat: 'l3', level: 'متوسط', prompt: 'در مستطیل ABCD قطرها یکدیگر را در O قطع کرده‌اند. اگر زاویه OAB برابر ۳۵ درجه باشد، زاویه AOB چند درجه است؟', solution: 'قطرهای مستطیل مساوی‌اند و هم را نصف می‌کنند، پس OA = OB و مثلث OAB متساوی‌الساقین است. زاویه OBA = ۳۵° و AOB = ۱۸۰ - ۷۰ = ۱۱۰°.' },
    { cat: 'l1', level: 'ساده', prompt: 'چندضلعی محدب و مقعر را تعریف کنید و برای هرکدام یک مثال بزنید.', solution: 'در محدب همه زاویه‌های داخلی کمتر از ۱۸۰° هستند (مثل مستطیل یا شش‌ضلعی منتظم). در مقعر حداقل یک زاویه داخلی بیش از ۱۸۰° دارد (مثل ستاره یا چهارضلعی پیکانی).' },
    { cat: 'l2', level: 'امتحانی', prompt: 'در شکل دو خط موازی و مورب، مجموع دو زاویه متناظر برابر ۱۵۰ درجه است. اندازه زاویه مکمل هرکدام چند درجه است؟', solution: 'چون متناظرها برابرند هرکدام ۱۵۰ ÷ ۲ = ۷۵° است. مکمل آن‌ها = ۱۸۰ - ۷۵ = ۱۰۵°.' },
    { cat: 'l4', level: 'پیشرفته', prompt: 'مجموع زاویه‌های داخلی یک n ضلعی محدب ۴ برابر مجموع زاویه‌های خارجی آن است. n را بیابید.', solution: 'مجموع خارجی‌ها همیشه ۳۶۰° است. پس (n - 2) × ۱۸۰ = ۴ × ۳۶۰ = ۱۴۴۰ ← n - 2 = ۸ ← n = ۱۰ ضلع.' },
    { cat: 'l3', level: 'متوسط', prompt: 'تفاوت‌های بین لوزی و مربع را از نظر زاویه‌ها و قطرها بنویسید.', solution: 'در مربع همه زاویه‌ها ۹۰° و قطرها مساوی‌اند؛ اما در لوزی عمومی زاویه‌ها الزاماً ۹۰° نیستند و قطرها نامساوی‌اند (گرچه در هر دو عمود و نیمسازند).' },
    { cat: 'l4', level: 'ساده', prompt: 'اگر تعداد ضلع‌های یک چندضلعی محدب ۳ واحد زیاد شود، مجموع زاویه‌های داخلی آن چند درجه افزایش می‌یابد؟', solution: 'هر ضلع اضافه ۱۸۰° به مجموع اضافه می‌کند؛ پس با ۳ ضلع اضافه، ۳ × ۱۸۰ = ۵۴۰ درجه افزایش می‌یابد.' },
  ];
  for (const d of descG8C3) b.addDesc(d);

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 4) g8-ch5: فصل ۵ — بردار و مختصات
// ============================================================================
function buildG8Ch5() {
  const b = createBankBuilder('g8c5', 8500);

  // --- L1: جمع هندسی بردارها و رابطه شال ---
  const chasles = [
    ['AB + BC + CD', 'AD', ['AC', 'DA', 'BD']],
    ['AB + BC + CA', '۰ (بردار صفر)', ['AC', 'BA', '2AB']],
    ['MN - PN', 'MP', ['MN', 'PM', 'NP']],
    ['EF + FG - EG', '۰ (بردار صفر)', ['2EG', 'GE', 'EF']],
    ['PQ + QR + RS - PS', '۰ (بردار صفر)', ['2PS', 'SP', 'PR']],
    ['AB - CB + CD', 'AD', ['AC', 'DA', 'BD']],
    ['XY + YZ + ZW', 'XW', ['WX', 'XZ', 'YW']],
    ['KL - ML + MN', 'KN', ['NK', 'KM', 'LN']],
    ['OA - OB', 'BA', ['AB', 'OA', 'OB']],
    ['BC + CA + AB', '۰ (بردار صفر)', ['2AB', 'AC', 'BA']],
  ];
  for (const [expr, ans, dists] of chasles) {
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `حاصل ساده شده عبارت برداری ${expr} کدام است؟`,
      correctText: ans,
      distractors: dists,
      solution: `با تبدیل تفریق به جمع با قرینه (-XY = +YX) و استفاده از رابطه شال (AB + BC = AC)، حاصل برابر ${ans} می‌شود.`,
    });
  }

  const l1Curated = [
    { level: 'ساده', prompt: 'دو بردار زمانی با هم مساوی هستند که کدام ویژگی‌های یکسانی داشته باشند؟', correctText: 'اندازه، راستا و جهت یکسان', distractors: ['فقط اندازه یکسان', 'نقطه شروع یکسان', 'اندازه و راستا با جهت مخالف'], solution: 'تساوی دو بردار به معنای هم‌اندازه، هم‌راستا و هم‌جهت بودن آن‌هاست.' },
    { level: 'متوسط', prompt: 'در متوازی‌الاضلاع ABCD (با ترتیب رئوس A, B, C, D)، کدام تساوی برداری درست است؟', correctText: 'AB + AD = AC', distractors: ['AB + AD = BD', 'AB = CD', 'AD = CB'], solution: 'طبق قاعده متوازی‌الاضلاع، جمع دو بردار هم‌ابتدای AB و AD برابر قطر AC است.' },
    { level: 'متوسط', prompt: 'اگر بردار u هم‌اندازه و هم‌راستا با v ولی در خلاف جهت آن باشد، حاصل u + v کدام است؟', correctText: 'بردار صفر (۰)', distractors: ['2u', '-2v', 'u'], solution: 'این دو بردار قرینه یکدیگرند (u = -v) پس مجموعشان بردار صفر است.' },
    { level: 'امتحانی', prompt: 'در مثلث ABC، حاصل عبارت AB + BC + CA کدام است؟', correctText: 'بردار صفر', distractors: ['AC', '2AC', 'BA'], solution: 'مسیر بسته از A به B، از B به C و بازگشت به A برابر بردار صفر است.' },
  ];
  for (const q of l1Curated) b.addMcq({ cat: 'l1', ...q });

  // --- L2: مختصات بردار، i و j، ضرب عدد در بردار ---
  // Linear combination k1*a + k2*b
  const linComb = [
    [2, [3, -1], 1, [-2, 4]], [3, [-1, 2], -2, [2, -3]], [2, [4, -3], -1, [5, -2]],
    [-2, [3, 1], 3, [1, -2]], [4, [-2, 1], 2, [3, -5]], [3, [2, -4], 2, [-3, 5]],
    [-1, [5, -3], 2, [-2, 4]], [2, [-3, 5], -3, [-1, 2]], [3, [1, -3], -2, [-4, 1]],
    [2, [5, 2], -4, [2, -1]], [5, [-1, 2], -3, [-2, 3]], [2, [3, -4], 3, [-2, 2]],
  ];
  for (const [k1, a, k2, bVec] of linComb) {
    const rx = k1 * a[0] + k2 * bVec[0];
    const ry = k1 * a[1] + k2 * bVec[1];
    const op = k2 >= 0 ? `+ ${fa(k2)}b` : `- ${fa(-k2)}b`;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `اگر a = ${vecStr(a[0], a[1])} و b = ${vecStr(bVec[0], bVec[1])} باشد، مختصات بردار ${fa(k1)}a ${op} کدام است؟`,
      correctText: vecStr(rx, ry),
      distractors: [vecStr(rx, -ry), vecStr(-rx, ry), vecStr(rx + 2, ry - 1), vecStr(ry, rx)],
      solution: `طول: ${fa(k1)}(${fa(a[0])}) + (${fa(k2)})(${fa(bVec[0])}) = ${fa(rx)} و عرض: ${fa(k1)}(${fa(a[1])}) + (${fa(k2)})(${fa(bVec[1])}) = ${fa(ry)}. پاسخ: ${vecStr(rx, ry)}.`,
    });
  }

  // Unit vectors i and j (including reversed order traps!)
  const ijCases = [
    ['-3i + 5j', -3, 5], ['4j - 2i', -2, 4], ['-7j + 3i', 3, -7], ['6i - j', 6, -1],
    ['-5j', 0, -5], ['4i', 4, 0], ['-i - 8j', -1, -8], ['9j - i', -1, 9],
  ];
  for (const [expr, x, y] of ijCases) {
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `مختصات بردار ${expr} کدام است؟`,
      correctText: vecStr(x, y),
      distractors: [vecStr(y, x), vecStr(-x, y), vecStr(x, -y), vecStr(x + 1, y)],
      solution: `ضریب i مؤلفه اول (طول) و ضریب j مؤلفه دوم (عرض) است؛ پس مختصات برابر ${vecStr(x, y)} است.`,
    });
  }

  // Vector equations: 2x + a = b
  const vecEq = [
    [[2, -4], [6, 8]], [[-4, 6], [2, -8]], [[3, -1], [-5, 7]], [[-2, 5], [8, -3]],
    [[4, 2], [-2, 10]], [[-6, -4], [4, 2]],
  ];
  for (const [a, bVec] of vecEq) {
    const rx = (bVec[0] - a[0]) / 2;
    const ry = (bVec[1] - a[1]) / 2;
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `در معادله برداری 2x + ${vecStr(a[0], a[1])} = ${vecStr(bVec[0], bVec[1])}، مختصات بردار x کدام است؟`,
      correctText: vecStr(rx, ry),
      distractors: [vecStr(rx * 2, ry * 2), vecStr(-rx, -ry), vecStr((bVec[0] + a[0]) / 2, (bVec[1] + a[1]) / 2)],
      solution: `2x = ${vecStr(bVec[0] - a[0], bVec[1] - a[1])} ← با تقسیم بر ۲ داریم x = ${vecStr(rx, ry)}.`,
    });
  }

  // --- L3: بردار انتقال AB = B - A ---
  const abCases = [
    [[2, -3], [-4, 5]], [[-1, 4], [3, -2]], [[5, 1], [-2, -6]], [[-3, -5], [4, 2]],
    [[0, -4], [6, 3]], [[7, -2], [1, 5]], [[-6, 3], [-2, -4]], [[4, 6], [-3, 1]],
    [[-2, -1], [5, -7]], [[3, 0], [-4, 8]],
  ];
  for (const [A, B] of abCases) {
    const vx = B[0] - A[0];
    const vy = B[1] - A[1];
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `اگر مختصات نقطه A برابر ${ptStr(A[0], A[1])} و نقطه B برابر ${ptStr(B[0], B[1])} باشد، مختصات بردار AB کدام است؟`,
      correctText: vecStr(vx, vy),
      distractors: [vecStr(-vx, -vy), vecStr(A[0] + B[0], A[1] + B[1]), vecStr(vy, vx)],
      solution: `بردار AB = B - A = [${fa(B[0])} - (${fa(A[0])}), ${fa(B[1])} - (${fa(A[1])})] = ${vecStr(vx, vy)}.`,
    });
  }

  // Translate point A by vector v -> B = A + v
  const transCases = [
    [[-3, 5], [4, -7]], [[2, -4], [-5, 6]], [[-6, -2], [8, 5]], [[1, 7], [-4, -9]],
    [[5, -3], [-2, -4]], [[-4, 0], [7, -3]], [[3, 2], [-6, 4]], [[0, -5], [-3, 8]],
  ];
  for (const [A, v] of transCases) {
    const bx = A[0] + v[0];
    const by = A[1] + v[1];
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `نقطه A = ${ptStr(A[0], A[1])} را با بردار انتقال v = ${vecStr(v[0], v[1])} منتقل می‌کنیم. مختصات نقطه جدید کدام است؟`,
      correctText: ptStr(bx, by),
      distractors: [ptStr(A[0] - v[0], A[1] - v[1]), ptStr(-bx, -by), ptStr(by, bx)],
      solution: `مختصات جدید = A + v = (${fa(A[0])} + ${fa(v[0])}, ${fa(A[1])} + ${fa(v[1])}) = ${ptStr(bx, by)}.`,
    });
  }

  // Find start point A given end point B and AB
  const startCases = [
    [[5, -1], [2, 4]], [[-3, 6], [-5, 2]], [[4, 3], [7, -2]], [[-2, -5], [3, -6]],
    [[1, -4], [-4, 5]], [[6, 2], [2, -7]],
  ];
  for (const [B, v] of startCases) {
    const ax = B[0] - v[0];
    const ay = B[1] - v[1];
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `اگر مختصات انتهای بردار AB برابر B = ${ptStr(B[0], B[1])} و مختصات بردار AB = ${vecStr(v[0], v[1])} باشد، مختصات نقطه A کدام است؟`,
      correctText: ptStr(ax, ay),
      distractors: [ptStr(B[0] + v[0], B[1] + v[1]), ptStr(-ax, -ay), ptStr(v[0] - B[0], v[1] - B[1])],
      solution: `A = B - AB = (${fa(B[0])} - ${fa(v[0])}, ${fa(B[1])} - ${fa(v[1])}) = ${ptStr(ax, ay)}.`,
    });
  }

  // --- L4: ناحیه‌ها، قرینه‌یابی و فاصله از محورها ---
  const symPts = [
    [-3, 4], [5, -2], [-6, -7], [4, 9], [-2, 8], [7, -5],
  ];
  for (const [x, y] of symPts) {
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `قرینه نقطه ${ptStr(x, y)} نسبت به محور طول‌ها (محور x) کدام است؟`,
      correctText: ptStr(x, -y),
      distractors: [ptStr(-x, y), ptStr(-x, -y), ptStr(y, x)],
      solution: `در قرینه نسبت به محور x فقط علامت عرض قرینه می‌شود: ${ptStr(x, -y)}.`,
    });
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `قرینه نقطه ${ptStr(x, y)} نسبت به مبدأ مختصات کدام است؟`,
      correctText: ptStr(-x, -y),
      distractors: [ptStr(x, -y), ptStr(-x, y), ptStr(y, -x)],
      solution: `در قرینه نسبت به مبدأ مختصات هر دو مؤلفه قرینه می‌شوند: ${ptStr(-x, -y)}.`,
    });
  }

  // Distance from axes
  const distPts = [[-4, 7], [5, -9], [-8, -3], [6, -11], [-2, 10], [9, -4]];
  for (const [x, y] of distPts) {
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `فاصله نقطه ${ptStr(x, y)} از محور طول‌ها (x) و از محور عرض‌ها (y) به ترتیب کدام است؟`,
      correctText: `${fa(Math.abs(y))} و ${fa(Math.abs(x))}`,
      distractors: [`${fa(Math.abs(x))} و ${fa(Math.abs(y))}`, `${fa(y)} و ${fa(x)}`, `${fa(x)} و ${fa(y)}`],
      solution: `فاصله از محور x برابر |y| = ${fa(Math.abs(y))} و فاصله از محور y برابر |x| = ${fa(Math.abs(x))} است.`,
    });
  }

  // Point on axis -> find m
  const axisEq = [
    ['طول‌ها', 2, -6, 3], ['عرض‌ها', 3, 12, -4], ['طول‌ها', 4, -8, 2], ['عرض‌ها', 2, 10, -5],
  ];
  for (const [axis, a, c, m] of axisEq) {
    const s = c >= 0 ? `+ ${fa(c)}` : `- ${fa(-c)}`;
    const pt = axis === 'طول‌ها' ? `(۵, ${fa(a)}m ${s})` : `(${fa(a)}m ${s}, -۳)`;
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `اگر نقطه A = ${pt} روی محور ${axis} قرار داشته باشد، مقدار m کدام است؟`,
      correctText: fa(m),
      distractors: [fa(-m), fa(m + 2), fa(m - 1)],
      solution: `برای قرار گرفتن روی محور ${axis}، مؤلفه متناظر باید صفر باشد: ${fa(a)}m ${s} = ۰ ← m = ${fa(m)}.`,
    });
  }

  // Quadrant identification
  const quadPts = [
    [3, 5, 'ناحیه اول'], [-4, 6, 'ناحیه دوم'], [-5, -3, 'ناحیه سوم'], [7, -2, 'ناحیه چهارم'],
    [-1, 8, 'ناحیه دوم'], [6, -9, 'ناحیه چهارم'], [-8, -7, 'ناحیه سوم'], [4, 2, 'ناحیه اول'],
  ];
  const allQuads = ['ناحیه اول', 'ناحیه دوم', 'ناحیه سوم', 'ناحیه چهارم'];
  for (const [x, y, qName] of quadPts) {
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `نقطه ${ptStr(x, y)} در کدام ناحیه از صفحه مختصات قرار دارد؟`,
      correctText: qName,
      distractors: allQuads.filter((q) => q !== qName),
      solution: `با توجه به علامت طول (${x > 0 ? '+' : '-'}) و عرض (${y > 0 ? '+' : '-'})، نقطه در ${qName} است.`,
    });
  }

  // Parallel vectors: [a, b] and [k*a, m] -> find m
  const parVecs = [
    [2, -3, 6, -9], [3, 4, -6, -8], [-2, 5, 4, -10], [4, -1, -8, 2],
    [5, -2, 15, -6], [-3, 7, 9, -21],
  ];
  for (const [a1, b1, a2, m] of parVecs) {
    b.addMcq({
      cat: 'l2', level: 'پیشرفته',
      prompt: `اگر دو بردار ${vecStr(a1, b1)} و [${fa(a2)}, m] هم‌راستا (موازی) باشند، مقدار m کدام است؟`,
      correctText: fa(m),
      distractors: [fa(-m), fa(m + 3), fa(m - 2)],
      solution: `نسبت طول‌ها برابر ${fa(a2 / a1)} است؛ پس m = (${fa(a2 / a1)}) × (${fa(b1)}) = ${fa(m)}.`,
    });
  }

  // --- Descriptive Practice (24+ questions) ---
  const descG8C5 = [
    { cat: 'l1', level: 'ساده', prompt: 'عبارت برداری AB + BC - DC + DE را به ساده‌ترین شکل بنویسید.', solution: 'تبدیل -DC به +CD: AB + BC + CD + DE = AC + CD + DE = AD + DE = AE.' },
    { cat: 'l1', level: 'متوسط', prompt: 'در متوازی‌الاضلاع ABCD حاصل عبارت AB + AD - AC را بیابید.', solution: 'طبق قاعده متوازی‌الاضلاع AB + AD = AC. پس AC - AC = ۰ (بردار صفر).' },
    { cat: 'l1', level: 'امتحانی', prompt: 'اگر M وسط پاره‌خط AB باشد، نشان دهید MA + MB = ۰.', solution: 'بردارهای MA و MB هم‌اندازه و هم‌راستا اما در خلاف جهت یکدیگرند (قرینه هم هستند)؛ پس مجموعشان برابر بردار صفر است.' },
    { cat: 'l1', level: 'ساده', prompt: 'سه مشخصه اصلی یک بردار را نام ببرید و توضیح دهید چه زمانی دو بردار قرینه یکدیگرند.', solution: 'اندازه، راستا و جهت. دو بردار زمانی قرینه‌اند که هم‌اندازه و هم‌راستا باشند اما جهت‌هایشان مخالف باشد.' },
    { cat: 'l2', level: 'ساده', prompt: 'اگر a = [4, -3] و b = [-2, 5] باشد، مختصات بردار 3a - 2b را بیابید و آن را بر حسب i و j بنویسید.', solution: '3a = [12, -9] و -2b = [4, -10]. پس 3a - 2b = [16, -19] = 16i - 19j.' },
    { cat: 'l2', level: 'متوسط', prompt: 'معادله برداری 3x - [6, -9] = [-3, 12] را حل کنید.', solution: '3x = [-3, 12] + [6, -9] = [3, 3] ← تقسیم بر ۳: x = [1, 1] = i + j.' },
    { cat: 'l2', level: 'امتحانی', prompt: 'مقدار m را طوری بیابید که دو بردار a = [4, -6] و b = [m, 9] هم‌راستا (موازی) باشند.', solution: 'شرط هم‌راستایی: 4 × 9 = -6 × m ← 36 = -6m ← m = -6.' },
    { cat: 'l2', level: 'متوسط', prompt: 'اگر a = 5j - 2i و b = 3i - j باشد، مختصات بردار 2a + 3b را محاسبه کنید.', solution: 'a = [-2, 5] و b = [3, -1]. پس 2a + 3b = [-4, 10] + [9, -3] = [5, 7].' },
    { cat: 'l2', level: 'پیشرفته', prompt: 'اگر 2a + b = [7, -1] و a - b = [2, 7] باشد، مختصات بردارهای a و b را بیابید.', solution: 'با جمع دو معادله: 3a = [9, 6] ← a = [3, 2]. سپس b = a - [2, 7] = [1, -5].' },
    { cat: 'l3', level: 'ساده', prompt: 'مختصات نقطه A = (-4, 3) و B = (2, -5) است. مختصات بردار AB و بردار BA را بنویسید.', solution: 'AB = B - A = [2 - (-4), -5 - 3] = [6, -8]. بردار BA قرینه آن یعنی [-6, 8] است.' },
    { cat: 'l3', level: 'متوسط', prompt: 'نقطه A = (3, -2) ابتدا با بردار u = [-5, 4] و سپس با بردار v = [1, -6] منتقل می‌شود. مختصات نهایی و بردار انتقال کل را بیابید.', solution: 'بردار کل = u + v = [-4, -2]. مختصات نهایی = (3 - 4, -2 - 2) = (-1, -4).' },
    { cat: 'l3', level: 'امتحانی', prompt: 'رئوس متوازی‌الاضلاع ABCD به ترتیب A = (1, 2)، B = (5, 3) و C = (6, 7) هستند. مختصات رأس چهارم D را با استفاده از بردارها بیابید.', solution: 'در متوازی‌الاضلاع AB = DC است. AB = [4, 1]. پس D = C - AB = (6 - 4, 7 - 1) = (2, 6).' },
    { cat: 'l3', level: 'متوسط', prompt: 'اگر مختصات وسط پاره‌خط AB برابر M = (3, -1) و نقطه A = (-1, 5) باشد، مختصات نقطه B را بیابید.', solution: 'بردار AM = [4, -6]. چون M وسط است MB = AM، پس B = M + [4, -6] = (7, -7).' },
    { cat: 'l3', level: 'ساده', prompt: 'اگر AB = [-3, 7] و B = (4, 2) باشد، مختصات نقطه A را به دست آورید.', solution: 'A = B - AB = (4 - (-3), 2 - 7) = (7, -5).' },
    { cat: 'l4', level: 'ساده', prompt: 'قرینه نقطه P = (-5, 3) را نسبت به محور x، محور y و مبدأ مختصات بنویسید و ناحیه هرکدام را مشخص کنید.', solution: 'نسبت به x: (-5, -3) ناحیه ۳ | نسبت به y: (5, 3) ناحیه ۱ | نسبت به مبدأ: (5, -3) ناحیه ۴.' },
    { cat: 'l4', level: 'متوسط', prompt: 'نقطه A = (2k - 8, k + 3) روی محور عرض‌ها قرار دارد. مختصات دقیق نقطه A و فاصله آن از مبدأ را بیابید.', solution: 'روی محور عرض‌ها طول صفر است: 2k - 8 = 0 ← k = 4. پس A = (0, 7) و فاصله از مبدأ ۷ واحد است.' },
    { cat: 'l4', level: 'امتحانی', prompt: 'قرینه نقطه A = (3, -4) نسبت به محور x را B و قرینه B نسبت به محور y را C می‌نامیم. مختصات بردار AC را بیابید.', solution: 'B = (3, 4) و C = (-3, 4). پس AC = C - A = [-3 - 3, 4 - (-4)] = [-6, 8].' },
    { cat: 'l4', level: 'پیشرفته', prompt: 'نقطه A = (a, -5) و نقطه B = (4, b) نسبت به مبدأ مختصات قرینه یکدیگرند. مقدار a + b را بیابید.', solution: 'قرینه نسبت به مبدأ هر دو مؤلفه را قرینه می‌کند: a = -4 و b = +5. پس a + b = -4 + 5 = 1.' },
    { cat: 'l4', level: 'ساده', prompt: 'فاصله نقطه (-6, 8) از محور طول‌ها، محور عرض‌ها و مبدأ مختصات را حساب کنید.', solution: 'از محور x برابر ۸، از محور y برابر ۶ و از مبدأ (با فیثاغورس) برابر √(۶² + ۸²) = ۱۰ واحد است.' },
    { cat: 'l2', level: 'متوسط', prompt: 'اگر v = [-3, 4] باشد، بردار 2v و -3v چه تغییری در اندازه و جهت نسبت به v دارند؟', solution: '2v = [-6, 8] هم‌جهت با v و اندازه ۲ برابر؛ -3v = [9, -12] خلاف جهت v و اندازه ۳ برابر.' },
    { cat: 'l3', level: 'امتحانی', prompt: 'بررسی کنید آیا چهار نقطه A(0,0)، B(3,1)، C(4,4) و D(1,3) رئوس یک متوازی‌الاضلاع هستند؟', solution: 'AB = [3, 1] و DC = C - D = [4-1, 4-3] = [3, 1]. چون AB = DC است، چهارضلعی ABCD متوازی‌الاضلاع است.' },
    { cat: 'l4', level: 'متوسط', prompt: 'نقطه M = (-2, 5) را با بردار [5, -2] منتقل کرده و سپس نسبت به محور طول‌ها قرینه می‌کنیم. مختصات نهایی چیست؟', solution: 'پس از انتقال: (-2+5, 5-2) = (3, 3). قرینه نسبت به محور x: (3, -3).' },
    { cat: 'l1', level: 'متوسط', prompt: 'نشان دهید در هر چهارضلعی ABCD تساوی AB + BC + CD + DA = ۰ برقرار است.', solution: 'طبق رابطه شال: (AB + BC) + CD + DA = AC + CD + DA = AD + DA = ۰.' },
    { cat: 'l2', level: 'ساده', prompt: 'بردارهای یکه i و j را تعریف کنید و بردار [0, -6] را بر حسب آن‌ها بنویسید.', solution: 'i = [1, 0] و j = [0, 1]. بردار [0, -6] برابر -6j است.' },
  ];
  for (const d of descG8C5) b.addDesc(d);

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 5) g8-ch6: فصل ۶ — مثلث
// ============================================================================
function buildG8Ch6() {
  const b = createBankBuilder('g8c6', 8600);

  // --- L1: هم‌نهشتی مثلث‌ها ---
  const congL1 = [
    { level: 'ساده', prompt: 'کدام‌یک از حالات زیر جزو حالات هم‌نهشتی مثلث‌ها نیست؟', correctText: 'سه زاویه برابر (ز ز ز)', distractors: ['سه ضلع برابر (ض ض ض)', 'دو ضلع و زاویه بین (ض ز ض)', 'دو زاویه و ضلع بین (ز ض ز)'], solution: 'تساوی سه زاویه تنها تشابه را نتیجه می‌دهد نه هم‌نهشتی.' },
    { level: 'ساده', prompt: 'اگر ΔABC ≅ ΔDEF باشد، کدام تساوی قطعاً درست است؟', correctText: 'AC = DF و زاویه B = زاویه E', distractors: ['AB = EF', 'زاویه A = زاویه F', 'BC = DF'], solution: 'رئوس متناظر به ترتیب A↔D، B↔E و C↔F هستند؛ پس AC = DF و B = E.' },
    { level: 'متوسط', prompt: 'در ΔABC و ΔMNP داریم: AB = MN، BC = NP و زاویه B = زاویه N. این دو مثلث به کدام حالت هم‌نهشت‌اند؟', correctText: 'ض ز ض', distractors: ['ز ض ز', 'ض ض ض', 'هم‌نهشت نیستند'], solution: 'زاویه B بین AB و BC و زاویه N بین MN و NP است؛ پس حالت دو ضلع و زاویه بین (ض ز ض).' },
    { level: 'متوسط', prompt: 'اگر در دو مثلث، دو زاویه و یک ضلع غیربین متناظر با هم برابر باشند، وضعیت هم‌نهشتی آن‌ها چیست؟', correctText: 'هم‌نهشت‌اند (زاویه سوم هم برابر می‌شود و ز ض ز برقرار است)', distractors: ['هرگز هم‌نهشت نیستند', 'فقط در مثلث قائم‌الزاویه هم‌نهشت‌اند', 'قابل تشخیص نیست'], solution: 'چون مجموع زاویه‌های مثلث ۱۸۰° است، برابری دو زاویه تساوی زاویه سوم را نتیجه می‌دهد و حالت ز ض ز برقرار می‌شود.' },
    { level: 'امتحانی', prompt: 'قطر AC در متوازی‌الاضلاع ABCD آن را به دو مثلث ABC و CDA تقسیم می‌کند. این دو مثلث به کدام حالت هم‌نهشت‌اند؟', correctText: 'ض ض ض (یا ز ض ز)', distractors: ['ز ز ز', 'و ض', 'هم‌نهشت نیستند'], solution: 'AB = CD، BC = DA و AC ضلع مشترک است؛ پس به حالت ض ض ض هم‌نهشت‌اند.' },
    { level: 'ساده', prompt: 'اگر ΔABC ≅ ΔXYZ باشد و محیط ΔABC برابر ۲۴ سانتی‌متر، XY = ۷ و YZ = ۹ باشد، طول AC چقدر است؟', correctText: '۸ سانتی‌متر', distractors: ['۷ سانتی‌متر', '۹ سانتی‌متر', '۱۰ سانتی‌متر'], solution: 'محیط ΔXYZ نیز ۲۴ است؛ پس XZ = ۲۴ - (۷ + ۹) = ۸. چون AC متناظر XZ است، AC = ۸.' },
    { level: 'متوسط', prompt: 'در ΔABC ≅ ΔDEF، اگر زاویه A = ۴۵° و زاویه E = ۶۵° باشد، اندازه زاویه C چند درجه است؟', correctText: '۷۰ درجه', distractors: ['۶۵ درجه', '۴۵ درجه', '۸۰ درجه'], solution: 'زاویه B = E = ۶۵°. در مثلث ABC داریم C = ۱۸۰ - (۴۵ + ۶۵) = ۷۰°.' },
    { level: 'امتحانی', prompt: 'در ΔABC ≅ ΔPQR، اگر AB = ۲x + ۳ و PQ = ۳x - ۴ باشد، طول ضلع AB چقدر است؟', correctText: '۱۷', distractors: ['۷', '۱۳', '۱۹'], solution: '۲x + ۳ = ۳x - ۴ ← x = ۷. پس AB = ۲(۷) + ۳ = ۱۷.' },
  ];
  for (const q of congL1) b.addMcq({ cat: 'l1', ...q });

  // Parameterized corresponding angles in congruent triangles
  for (const [a, e] of [[35, 55], [40, 75], [50, 60], [28, 82], [65, 50], [32, 98], [48, 62], [55, 70]]) {
    const c = 180 - a - e;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `اگر ΔABC ≅ ΔDEF و زاویه A = ${fa(a)}° و زاویه E = ${fa(e)}° باشد، اندازه زاویه F چند درجه است؟`,
      correctText: `${fa(c)} درجه`,
      distractors: [`${fa(a)} درجه`, `${fa(e)} درجه`, `${fa(180 - c)} درجه`],
      solution: `زاویه D = A = ${fa(a)}° است. در مثلث DEF داریم F = ۱۸۰ - (${fa(a)} + ${fa(e)}) = ${fa(c)} درجه.`,
    });
  }

  // --- L2: هم‌نهشتی مثلث قائم‌الزاویه، نیمساز و عمودمنصف ---
  const congL2 = [
    { level: 'ساده', prompt: 'دو حالت اختصاصی هم‌نهشتی مثلث‌های قائم‌الزاویه کدام‌اند؟', correctText: 'وتر و یک ضلع (و ض) و وتر و یک زاویه حاده (و ز)', distractors: ['دو زاویه حاده و وتر', 'فقط سه زاویه', 'دو ضلع قائمه بدون زاویه'], solution: 'حالات ویژه مثلث قائم‌الزاویه «و ض» و «و ز» هستند.' },
    { level: 'ساده', prompt: 'هر نقطه روی نیمساز یک زاویه چه خاصیتی دارد؟', correctText: 'از دو ضلع آن زاویه به یک فاصله است.', distractors: ['از رأس زاویه فاصله ثابت دارد.', 'روی وتر مثلث قرار دارد.', 'عمودمنصف اضلاع است.'], solution: 'طبق قضیه نیمساز (اثبات با حالت و ز)، فاصله هر نقطه روی نیمساز تا دو ضلع زاویه برابر است.' },
    { level: 'ساده', prompt: 'هر نقطه روی عمودمنصف یک پاره‌خط چه خاصیتی دارد؟', correctText: 'از دو سر پاره‌خط به یک فاصله است.', distractors: ['فقط از وسط پاره‌خط فاصله دارد.', 'زاویه ۹۰° با دو سر می‌سازد.', 'روی خود پاره‌خط قرار دارد.'], solution: 'هر نقطه روی عمودمنصف پاره‌خط AB با A و B به یک فاصله است (MA = MB).' },
    { level: 'متوسط', prompt: 'اگر در دو مثلث قائم‌الزاویه دو ضلع قائمه متناظر برابر باشند، به کدام حالت هم‌نهشت‌اند؟', correctText: 'ض ز ض', distractors: ['و ض', 'و ز', 'ز ض ز'], solution: 'چون زاویه ۹۰° دقیقاً بین دو ضلع قائمه قرار دارد، حالت عمومی ض ز ض برقرار است.' },
    { level: 'امتحانی', prompt: 'در مثلث متساوی‌الساقین ABC (AB = AC)، ارتفاع AH آن را به دو مثلث قائم‌الزاویه تقسیم می‌کند. این دو مثلث به کدام حالت هم‌نهشت‌اند؟', correctText: 'وتر و یک ضلع (و ض)', distractors: ['ز ز ز', 'ض ض ض بدون اثبات میانه', 'هم‌نهشت نیستند'], solution: 'وترهای AB و AC برابرند و ارتفاع AH ضلع قائمه مشترک است؛ پس به حالت «و ض» هم‌نهشت‌اند.' },
  ];
  for (const q of congL2) b.addMcq({ cat: 'l2', ...q });

  // Angle bisector distance equations: a*x + b = c*x + d
  const bisEq = [
    [2, 3, 3, -4, 7], [4, -5, 2, 7, 6], [5, -8, 3, 2, 5], [3, 1, 2, 9, 8],
    [4, -2, 3, 5, 7], [5, 2, 4, 11, 9], [3, -4, 2, 6, 10],
  ];
  for (const [a1, c1, a2, c2, x] of bisEq) {
    const dist = a1 * x + c1;
    const s1 = c1 >= 0 ? `+ ${fa(c1)}` : `- ${fa(-c1)}`;
    const s2 = c2 >= 0 ? `+ ${fa(c2)}` : `- ${fa(-c2)}`;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `نقطه P روی نیمساز زاویه‌ای قرار دارد. اگر فاصله آن از یک ضلع ${fa(a1)}x ${s1} و از ضلع دیگر ${fa(a2)}x ${s2} باشد، فاصله نقطه P از هر ضلع چقدر است؟`,
      correctText: fa(dist),
      distractors: [fa(x), fa(dist + 2), fa(dist - 3)],
      solution: `فاصله‌ها برابرند: ${fa(a1)}x ${s1} = ${fa(a2)}x ${s2} ← x = ${fa(x)} ← فاصله = ${fa(dist)}.`,
    });
  }

  // --- L3: رابطه فیثاغورس و عکس آن ---
  const triples = [
    [3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [7, 24, 25],
    [9, 12, 15], [12, 16, 20], [10, 24, 26], [15, 20, 25], [9, 40, 41],
    [12, 35, 37], [20, 21, 29],
  ];
  // Find hypotenuse
  for (const [a, b1, c] of triples) {
    b.addMcq({
      cat: 'l3', level: c <= 17 ? 'ساده' : 'متوسط',
      prompt: `طول دو ضلع قائمه یک مثلث قائم‌الزاویه برابر ${fa(a)} و ${fa(b1)} سانتی‌متر است. طول وتر این مثلث چند سانتی‌متر است؟`,
      correctText: `${fa(c)} سانتی‌متر`,
      distractors: [`${fa(a + b1)} سانتی‌متر`, `${fa(c + 2)} سانتی‌متر`, `${fa(c - 1)} سانتی‌متر`],
      solution: `c² = ${fa(a)}² + ${fa(b1)}² = ${fa(a * a)} + ${fa(b1 * b1)} = ${fa(c * c)} ← c = ${fa(c)} سانتی‌متر.`,
    });
  }
  // Find leg
  for (const [a, b1, c] of triples.slice(0, 10)) {
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `در مثلث قائم‌الزاویه‌ای طول وتر ${fa(c)} و یکی از ضلع‌های قائمه ${fa(a)} سانتی‌متر است. طول ضلع قائمه دیگر کدام است؟`,
      correctText: `${fa(b1)} سانتی‌متر`,
      distractors: [`${fa(c - a)} سانتی‌متر`, `${fa(b1 + 2)} سانتی‌متر`, `${fa(b1 - 1)} سانتی‌متر`],
      solution: `b² = ${fa(c)}² - ${fa(a)}² = ${fa(c * c)} - ${fa(a * a)} = ${fa(b1 * b1)} ← b = ${fa(b1)} سانتی‌متر.`,
    });
  }
  // Area of right triangle given hypotenuse and one leg
  for (const [a, b1, c] of [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [7, 24, 25], [9, 12, 15]]) {
    const area = (a * b1) / 2;
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `وتر یک مثلث قائم‌الزاویه ${fa(c)} و یک ضلع قائمه آن ${fa(a)} است. مساحت این مثلث چقدر است؟`,
      correctText: fa(area),
      distractors: [fa(a * b1), fa((a * c) / 2), fa(area + a)],
      solution: `ضلع قائمه دیگر با فیثاغورس برابر ${fa(b1)} است. مساحت = (${fa(a)} × ${fa(b1)}) ÷ ۲ = ${fa(area)}.`,
    });
  }
  // Converse of Pythagoras
  const convCases = [
    [[5, 12, 13], [4, 5, 7], [6, 7, 9], [3, 5, 6]],
    [[8, 15, 17], [5, 6, 8], [7, 8, 11], [4, 6, 9]],
    [[7, 24, 25], [6, 9, 12], [5, 10, 12], [8, 10, 14]],
    [[9, 12, 15], [4, 7, 9], [6, 10, 13], [3, 6, 7]],
  ];
  for (const [ok, w1, w2, w3] of convCases) {
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `کدام سه‌تایی زیر می‌تواند اندازه‌های اضلاع یک مثلث قائم‌الزاویه باشد؟`,
      correctText: `${fa(ok[0])}، ${fa(ok[1])}، ${fa(ok[2])}`,
      distractors: [`${fa(w1[0])}، ${fa(w1[1])}، ${fa(w1[2])}`, `${fa(w2[0])}، ${fa(w2[1])}، ${fa(w2[2])}`, `${fa(w3[0])}، ${fa(w3[1])}، ${fa(w3[2])}`],
      solution: `${fa(ok[0])}² + ${fa(ok[1])}² = ${fa(ok[0] * ok[0] + ok[1] * ok[1])} = ${fa(ok[2])}²؛ پس طبق عکس فیثاغورس قائم‌الزاویه است.`,
    });
  }

  // --- L4: کاربردهای فیثاغورس (لوزی، مستطیل، متساوی‌الساقین، نردبان) ---
  // Rhombus perimeter from diagonals
  for (const [d1, d2, side] of [[6, 8, 5], [12, 16, 10], [10, 24, 13], [16, 30, 17], [14, 48, 25], [18, 24, 15]]) {
    const perim = 4 * side;
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `قطرهای یک لوزی ${fa(d1)} و ${fa(d2)} سانتی‌متر هستند. محیط این لوزی چند سانتی‌متر است؟`,
      correctText: `${fa(perim)} سانتی‌متر`,
      distractors: [`${fa(side)} سانتی‌متر`, `${fa(2 * (d1 + d2))} سانتی‌متر`, `${fa(perim + 8)} سانتی‌متر`],
      solution: `نصف قطرها ${fa(d1 / 2)} و ${fa(d2 / 2)} هستند ← ضلع لوزی = √(${fa(d1 / 2)}² + ${fa(d2 / 2)}²) = ${fa(side)} ← محیط = ۴ × ${fa(side)} = ${fa(perim)}.`,
    });
  }
  // Isosceles triangle height & area
  for (const [leg, base, h] of [[5, 6, 4], [10, 12, 8], [13, 10, 12], [17, 16, 15], [15, 18, 12], [25, 14, 24]]) {
    const area = (base * h) / 2;
    b.addMcq({
      cat: 'l4', level: 'پیشرفته',
      prompt: `در یک مثلث متساوی‌الساقین طول هر ساق ${fa(leg)} و طول قاعده ${fa(base)} سانتی‌متر است. مساحت این مثلث چقدر است؟`,
      correctText: `${fa(area)} سانتی‌متر مربع`,
      distractors: [`${fa(h)} سانتی‌متر مربع`, `${fa(base * h)} سانتی‌متر مربع`, `${fa((base * leg) / 2)} سانتی‌متر مربع`],
      solution: `نصف قاعده = ${fa(base / 2)}. ارتفاع با فیثاغورس: h = √(${fa(leg)}² - ${fa(base / 2)}²) = ${fa(h)}. مساحت = (${fa(base)} × ${fa(h)}) ÷ ۲ = ${fa(area)}.`,
    });
  }
  // Rectangle diagonal
  for (const [w, l, d] of [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20]]) {
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `طول قطر مستطیلی به ابعاد ${fa(w)} و ${fa(l)} سانتی‌متر چقدر است؟`,
      correctText: `${fa(d)} سانتی‌متر`,
      distractors: [`${fa(w + l)} سانتی‌متر`, `${fa(d + 2)} سانتی‌متر`, `${fa(d - 1)} سانتی‌متر`],
      solution: `قطر مستطیل وتر مثلث قائم‌الزاویه است: d = √(${fa(w)}² + ${fa(l)}²) = ${fa(d)} سانتی‌متر.`,
    });
  }
  // Ladder word problems
  for (const [lad, foot, wall] of [[5, 3, 4], [10, 6, 8], [13, 5, 12], [17, 8, 15], [25, 7, 24]]) {
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `نردبانی به طول ${fa(lad)} متر به دیواری عمودی تکیه داده شده و پای آن ${fa(foot)} متر از دیوار فاصله دارد. سر نردبان در چه ارتفاعی از زمین قرار دارد؟`,
      correctText: `${fa(wall)} متر`,
      distractors: [`${fa(lad - foot)} متر`, `${fa(wall + 2)} متر`, `${fa(wall - 1)} متر`],
      solution: `ارتفاع = √(${fa(lad)}² - ${fa(foot)}²) = √(${fa(lad * lad - foot * foot)}) = ${fa(wall)} متر.`,
    });
  }

  // Acute angle in congruent right triangles (حالت و ز)
  for (const ang of [20, 25, 32, 36, 42, 48, 54, 62, 68]) {
    const comp = 90 - ang;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `دو مثلث قائم‌الزاویه دارای وترهای مساوی و یک زاویه حاده ${fa(ang)} درجه هستند. زاویه حاده دیگر هرکدام از این دو مثلث چند درجه است؟`,
      correctText: `${fa(comp)} درجه`,
      distractors: [`${fa(180 - ang)} درجه`, `${fa(ang)} درجه`, `${fa(comp + 10)} درجه`],
      solution: `در مثلث قائم‌الزاویه مجموع دو زاویه حاده ۹۰° است: ۹۰ - ${fa(ang)} = ${fa(comp)} درجه.`,
    });
  }

  // Perpendicular bisector distance equations
  const pbEq = [
    [3, -2, 2, 5, 7], [4, 1, 2, 11, 5], [5, -6, 3, 4, 5], [3, 4, 2, 12, 8],
    [4, -3, 3, 6, 9], [5, -1, 4, 7, 8], [6, -5, 4, 7, 6], [3, -1, 2, 8, 9],
  ];
  for (const [a1, c1, a2, c2, x] of pbEq) {
    const len = a1 * x + c1;
    const s1 = c1 >= 0 ? `+ ${fa(c1)}` : `- ${fa(-c1)}`;
    const s2 = c2 >= 0 ? `+ ${fa(c2)}` : `- ${fa(-c2)}`;
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `نقطه M روی عمودمنصف پاره‌خط AB قرار دارد. اگر MA = ${fa(a1)}x ${s1} و MB = ${fa(a2)}x ${s2} باشد، طول MA چقدر است؟`,
      correctText: fa(len),
      distractors: [fa(x), fa(len + 3), fa(len - 2)],
      solution: `روی عمودمنصف داریم MA = MB: ${fa(a1)}x ${s1} = ${fa(a2)}x ${s2} ← x = ${fa(x)} ← MA = ${fa(len)}.`,
    });
  }

  // --- Descriptive Practice (24+ questions) ---
  const descG8C6 = [
    { cat: 'l1', level: 'ساده', prompt: 'در دو مثلث ABC و DEF داریم AB = DE، AC = DF و زاویه A = زاویه D. اگر BC = ۹ و زاویه B = ۵۰° باشد، طول EF و زاویه E را با ذکر حالت هم‌نهشتی بیابید.', solution: 'به حالت ض‌ز‌ض دو مثلث هم‌نهشت‌اند. در نتیجه اجزای متناظر برابرند: EF = BC = ۹ و زاویه E = B = ۵۰°.' },
    { cat: 'l1', level: 'متوسط', prompt: 'دو پاره‌خط AB و CD یکدیگر را در نقطه O نصف می‌کنند. ثابت کنید دو مثلث AOC و BOD هم‌نهشت‌اند و AC = BD.', solution: 'OA = OB (فرض)، OC = OD (فرض)، زاویه AOC = BOD (متقابل‌به‌رأس). پس به حالت ض‌ز‌ض هم‌نهشت‌اند و AC = BD.' },
    { cat: 'l1', level: 'امتحانی', prompt: 'با یک مثال نقض توضیح دهید چرا تساوی سه زاویه (ز ز ز) هم‌نهشتی دو مثلث را نتیجه نمی‌دهد.', solution: 'دو مثلث متساوی‌الاضلاع با اضلاع ۳ و ۶ هر دو زاویه‌های ۶۰° دارند اما اندازه‌هایشان متفاوت است پس هم‌نهشت نیستند.' },
    { cat: 'l1', level: 'متوسط', prompt: 'در متوازی‌الاضلاع ABCD قطر BD را رسم کرده‌ایم. ثابت کنید ΔABD ≅ ΔCDB.', solution: 'AB = CD و AD = CB (اضلاع روبه‌روی متوازی‌الاضلاع) و BD ضلع مشترک است؛ پس به حالت ض‌ض‌ض هم‌نهشت‌اند.' },
    { cat: 'l2', level: 'ساده', prompt: 'نقطه M روی نیمساز زاویه xOy است. فاصله M تا ضلع Ox برابر ۳x - ۲ و تا ضلع Oy برابر x + ۱۰ است. فاصله M تا اضلاع زاویه را بیابید.', solution: '۳x - ۲ = x + ۱۰ ← ۲x = ۱۲ ← x = ۶. فاصله = ۶ + ۱۰ = ۱۶.' },
    { cat: 'l2', level: 'متوسط', prompt: 'ثابت کنید هر نقطه روی عمودمنصف پاره‌خط AB از دو سر A و B به یک فاصله است.', solution: 'فرض کنید M روی عمودمنصف و H وسط AB باشد. در دو مثلث قائم‌الزاویه AMH و BMH: AH = BH، MH مشترک و زاویه ۹۰° بین آن‌هاست؛ پس به حالت ض‌ز‌ض هم‌نهشت‌اند و MA = MB.' },
    { cat: 'l2', level: 'امتحانی', prompt: 'در مثلث متساوی‌الساقین ABC (AB = AC) ارتفاع AH را بر قاعده رسم کرده‌ایم. با استفاده از هم‌نهشتی ثابت کنید AH میانه و نیمساز هم هست.', solution: 'در مثلث‌های قائم‌الزاویه ABH و ACH: وتر AB = AC و ضلع AH مشترک است؛ به حالت و‌ض هم‌نهشت‌اند. پس BH = CH (میانه) و زاویه BAH = CAH (نیمساز).' },
    { cat: 'l2', level: 'متوسط', prompt: 'نقطه P روی عمودمنصف پاره‌خط AB است. اگر PA = ۴x - ۷ و PB = ۲x + ۵ باشد، طول PA را بیابید.', solution: 'PA = PB ← ۴x - ۷ = ۲x + ۵ ← ۲x = ۱۲ ← x = ۶ ← PA = ۱۷.' },
    { cat: 'l3', level: 'ساده', prompt: 'در مثلث قائم‌الزاویه ABC (زاویه A = ۹۰°)، AB = ۶ و AC = ۸ است. طول وتر BC و مساحت مثلث را حساب کنید.', solution: 'BC = √(۶² + ۸²) = √۱۰۰ = ۱۰. مساحت = (۶ × ۸) ÷ ۲ = ۲۴.' },
    { cat: 'l3', level: 'متوسط', prompt: 'وتر مثلث قائم‌الزاویه‌ای ۲۵ سانتی‌متر و یک ضلع قائمه آن ۷ سانتی‌متر است. محیط و مساحت این مثلث را بیابید.', solution: 'ضلع دیگر = √(۲۵² - ۷²) = √(۶۲۵ - ۴۹) = √۵۷۶ = ۲۴. محیط = ۷ + ۲۴ + ۲۵ = ۵۶. مساحت = (۷ × ۲۴) ÷ ۲ = ۸۴.' },
    { cat: 'l3', level: 'امتحانی', prompt: 'بررسی کنید آیا مثلثی با اضلاع ۹، ۱۲ و ۱۵ قائم‌الزاویه است؟ اگر بله، مساحت آن را حساب کنید.', solution: '۹² + ۱۲² = ۸۱ + ۱۴۴ = ۲۲۵ = ۱۵². پس قائم‌الزاویه با وتر ۱۵ است. مساحت = (۹ × ۱۲) ÷ ۲ = ۵۴.' },
    { cat: 'l3', level: 'پیشرفته', prompt: 'در مثلث قائم‌الزاویه‌ای اضلاع قائمه ۳ و ۴ و وتر ۵ است. طول ارتفاع وارد بر وتر را از طریق مساحت بیابید.', solution: 'مساحت = (۳×۴)÷۲ = ۶. از طرفی مساحت = (۵ × h) ÷ ۲ = ۶ ← ۵h = ۱۲ ← h = ۲٫۴.' },
    { cat: 'l3', level: 'متوسط', prompt: 'اضلاع مثلثی ۵، ۱۲ و ۱۴ سانتی‌متر است. آیا این مثلث قائم‌الزاویه است؟ توضیح دهید.', solution: '۵² + ۱۲² = ۲۵ + ۱۴۴ = ۱۶۹ ولی ۱۴² = ۱۹۶. چون ۱۶۹ ≠ ۱۹۶ است، قائم‌الزاویه نیست.' },
    { cat: 'l3', level: 'ساده', prompt: 'وتر مثلث قائم‌الزاویه‌ای ۱۷ و یک ضلع قائمه آن ۱۵ است. ضلع دیگر و محیط مثلث را محاسبه کنید.', solution: 'a = √(۱۷² - ۱۵²) = √(۲۸۹ - ۲۲۵) = √۶۴ = ۸. محیط = ۸ + ۱۵ + ۱۷ = ۴۰.' },
    { cat: 'l4', level: 'متوسط', prompt: 'قطرهای یک لوزی ۱۰ و ۲۴ سانتی‌متر هستند. محیط و مساحت این لوزی را محاسبه کنید.', solution: 'نصف قطرها ۵ و ۱۲ ← ضلع = √(۵² + ۱۲²) = ۱۳ ← محیط = ۴ × ۱۳ = ۵۲. مساحت = (۱۰ × ۲۴) ÷ ۲ = ۱۲۰.' },
    { cat: 'l4', level: 'امتحانی', prompt: 'در مثلث متساوی‌الساقینی طول هر ساق ۱۳ و طول قاعده ۱۰ سانتی‌متر است. ارتفاع وارد بر قاعده و مساحت مثلث را بیابید.', solution: 'نصف قاعده = ۵. ارتفاع = √(۱۳² - ۵²) = ۱۲. مساحت = (۱۰ × ۱۲) ÷ ۲ = ۶۰.' },
    { cat: 'l4', level: 'ساده', prompt: 'طول مستطیلی ۱۲ و قطر آن ۱۳ سانتی‌متر است. عرض، محیط و مساحت مستطیل را حساب کنید.', solution: 'عرض = √(۱۳² - ۱۲²) = ۵. محیط = ۲(۱۲ + ۵) = ۳۴. مساحت = ۱۲ × ۵ = ۶۰.' },
    { cat: 'l4', level: 'متوسط', prompt: 'شخصی ابتدا ۸ کیلومتر به سمت شرق و سپس ۶ کیلومتر به سمت شمال حرکت می‌کند. فاصله مستقیم او از نقطه شروع چقدر است؟', solution: 'مسیر شرق و شمال بر هم عمودند: d = √(۸² + ۶²) = √۱۰۰ = ۱۰ کیلومتر.' },
    { cat: 'l4', level: 'پیشرفته', prompt: 'طول ضلع یک مربع ۶ سانتی‌متر است. طول قطر مربع را به صورت رادیکالی ساده بنویسید.', solution: 'd = √(۶² + ۶²) = √۷۲ = ۶√۲ سانتی‌متر.' },
    { cat: 'l4', level: 'امتحانی', prompt: 'در ذوزنقه قائم‌الزاویه ABCD قاعده کوچک ۷، قاعده بزرگ ۱۳ و ارتفاع ۸ سانتی‌متر است. طول ساق مایل را بیابید.', solution: 'با رسم ارتفاع، مثلث قائم‌الزاویه‌ای با اضلاع قائمه ۸ و (۱۳ - ۷ = ۶) ساخته می‌شود. ساق مایل = √(۶² + ۸²) = ۱۰ سانتی‌متر.' },
    { cat: 'l4', level: 'متوسط', prompt: 'نردبانی به طول ۱۵ متر را طوری به دیوار تکیه داده‌ایم که سر آن در ارتفاع ۱۲ متری است. پای نردبان چقدر از دیوار فاصله دارد؟', solution: 'x = √(۱۵² - ۱۲²) = √(۲۲۵ - ۱۴۴) = √۸۱ = ۹ متر.' },
    { cat: 'l1', level: 'ساده', prompt: 'در ΔABC ≅ ΔKLM اگر AB = ۵، BC = ۷ و AC = ۸ باشد، محیط ΔKLM چقدر است؟', solution: 'مثلث‌های هم‌نهشت محیط برابر دارند: ۵ + ۷ + ۸ = ۲۰.' },
    { cat: 'l3', level: 'متوسط', prompt: 'دو نقطه A(1, 2) و B(4, 6) در صفحه مختصات داده شده‌اند. با استفاده از رابطه فیثاغورس فاصله AB را بیابید.', solution: 'اختلاف طول = ۴ - ۱ = ۳ و اختلاف عرض = ۶ - ۲ = ۴. فاصله AB = √(۳² + ۴²) = ۵.' },
    { cat: 'l4', level: 'پیشرفته', prompt: 'در مثلث متساوی‌الاضلاع به ضلع ۸ سانتی‌متر، طول ارتفاع آن را به صورت رادیکالی ساده محاسبه کنید.', solution: 'نصف قاعده = ۴. ارتفاع = √(۸² - ۴²) = √(۶۴ - ۱۶) = √۴۸ = ۴√۳ سانتی‌متر.' },
  ];
  for (const d of descG8C6) b.addDesc(d);

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 6) g8-ch7: فصل ۷ — توان و جذر
// ============================================================================
function buildG8Ch7() {
  const b = createBankBuilder('g8c7', 8700);

  // --- L1: تعریف توان و علامت ---
  const powEval = [
    ['(-۲)³ + (-۳)²', 1, [-17, -1, 17], '(-۲)³ = -۸ و (-۳)² = +۹ ← حاصل = -۸ + ۹ = ۱.'],
    ['-۳² + (-۳)²', 0, [18, -18, 6], '-۳² = -۹ و (-۳)² = +۹ ← حاصل = -۹ + ۹ = ۰.'],
    ['(-۱)¹⁰⁰ - (-۱)⁹⁹', 2, [0, -2, 1], '(-۱)¹⁰⁰ = ۱ و (-۱)⁹⁹ = -۱ ← حاصل = ۱ - (-۱) = ۲.'],
    ['-۲⁴ + (-۲)³', -24, [8, 24, -8], '-۲⁴ = -۱۶ و (-۲)³ = -۸ ← حاصل = -۲۴.'],
    ['۵⁰ + (-۷)⁰ - ۳⁰', 1, [0, 3, -1], 'هر عدد غیرصفر به توان صفر برابر ۱ است: ۱ + ۱ - ۱ = ۱.'],
    ['(-۴)² - ۴²', 0, [32, -32, 16], '(-۴)² = ۱۶ و ۴² = ۱۶ ← حاصل = ۱۶ - ۱۶ = ۰.'],
    ['(-۲)⁵ + ۵²', -7, [57, 7, -57], '(-۲)⁵ = -۳۲ و ۵² = ۲۵ ← حاصل = -۳۲ + ۲۵ = -۷.'],
    ['-۵² - (-۳)³', 2, [-52, -2, 52], '-۵² = -۲۵ و (-۳)³ = -۲۷ ← حاصل = -۲۵ - (-۲۷) = ۲.'],
    ['(-۳/۲)³', '-۲۷/۸', ['۲۷/۸', '-۹/۶', '-۸/۲۷'], '(-۳)³ / ۲³ = -۲۷/۸.'],
    ['(-۲/۵)²', '۴/۲۵', ['-۴/۲۵', '۴/۱۰', '-۴/۱۰'], 'توان زوج پایه منفی داخل پرانتز را مثبت می‌کند: ۴/۲۵.'],
  ];
  for (const [expr, ans, dists, sol] of powEval) {
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `حاصل عبارت ${expr} کدام است؟`,
      correctText: fa(ans),
      distractors: dists.map(fa),
      solution: sol,
    });
  }

  // --- L2: قوانین توان و ساده‌سازی ---
  // Same base multiply/divide: a^m * a^n / a^k
  const sameBase = [
    [2, 5, 4, 3], [3, 6, 3, 4], [5, 7, 2, 5], [7, 8, 3, 6],
    [2, 9, 5, 6], [3, 4, 7, 5], [5, 6, 4, 3], [4, 5, 3, 2],
    [6, 7, 4, 5], [10, 8, 5, 6],
  ];
  for (const [base, m, n, k] of sameBase) {
    const exp = m + n - k;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حاصل عبارت (${fa(base)}${sup(m)} × ${fa(base)}${sup(n)}) ÷ ${fa(base)}${sup(k)} به صورت عدد توان‌دار کدام است؟`,
      correctText: `${fa(base)}${sup(exp)}`,
      distractors: [`${fa(base)}${sup(m + n + k)}`, `${fa(base)}${sup(m * n - k)}`, `${fa(base)}${sup(exp + 2)}`],
      solution: `پایه مشترک ${fa(base)} را می‌نویسیم: ${fa(m)} + ${fa(n)} - ${fa(k)} = ${fa(exp)} ← ${fa(base)}${sup(exp)}.`,
    });
  }

  // Power of power & base conversion
  const baseConv = [
    ['(۸² × ۴³) ÷ ۲⁷', '۲⁵', ['۲¹²', '۲⁴', '۲⁶'], '۸² = ۲⁶ و ۴³ = ۲⁶ ← ۲¹² ÷ ۲⁷ = ۲⁵.'],
    ['(۹³ × ۲۷²) ÷ ۳⁸', '۳⁴', ['۳³', '۳⁵', '۳⁶'], '۹³ = ۳⁶ و ۲۷² = ۳⁶ ← ۳¹² ÷ ۳⁸ = ۳⁴.'],
    ['(۱۶² × ۸³) ÷ ۴⁵', '۲⁷', ['۲⁶', '۲⁸', '۲⁹'], '۱۶² = ۲⁸، ۸³ = ۲⁹، ۴⁵ = ۲¹⁰ ← ۲¹⁷ ÷ ۲¹⁰ = ۲⁷.'],
    ['(۲۵³ × ۱۲۵²) ÷ ۵⁸', '۵⁴', ['۵³', '۵⁵', '۵²'], '۲۵³ = ۵⁶ و ۱۲۵² = ۵⁶ ← ۵¹² ÷ ۵⁸ = ۵⁴.'],
    ['۲⁵ × ۵⁵', '۱۰⁵', ['۱۰¹⁰', '۷⁵', '۱۰²⁵'], 'توان‌ها برابرند، پایه‌ها را ضرب می‌کنیم: (۲×۵)⁵ = ۱۰⁵.'],
    ['۱۲⁶ ÷ ۴⁶', '۳⁶', ['۳⁰', '۸⁶', '۳¹²'], 'توان‌ها برابرند، پایه‌ها را تقسیم می‌کنیم: (۱۲÷۴)⁶ = ۳⁶.'],
    ['نصف عدد ۲²⁰', '۲¹⁹', ['۲¹⁰', '۱²⁰', '۲¹⁸'], '۲²⁰ ÷ ۲¹ = ۲¹⁹.'],
    ['سه برابر عدد ۳¹²', '۳¹³', ['۹¹²', '۳³⁶', '۳¹¹'], '۳¹ × ۳¹² = ۳¹³.'],
    ['۵⁷ + ۵⁷ + ۵⁷ + ۵⁷ + ۵⁷', '۵⁸', ['۵³⁵', '۲۵⁷', '۵¹²'], 'پنج تا ۵⁷ برابر ۵ × ۵⁷ = ۵⁸ است.'],
    ['۲⁹ + ۲⁹', '۲¹⁰', ['۴⁹', '۲¹⁸', '۴¹⁸'], 'دو تا ۲⁹ برابر ۲ × ۲⁹ = ۲¹⁰ است.'],
    ['۳⁸ + ۳⁸ + ۳⁸', '۳⁹', ['۹⁸', '۳²⁴', '۳¹¹'], 'سه تا ۳⁸ برابر ۳ × ۳⁸ = ۳⁹ است.'],
    ['۴⁶ + ۴⁶ + ۴⁶ + ۴⁶', '۴⁷', ['۴²⁴', '۱۶⁶', '۴¹⁰'], 'چهار تا ۴⁶ برابر ۴ × ۴⁶ = ۴⁷ است.'],
  ];
  for (const [expr, ans, dists, sol] of baseConv) {
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `حاصل عبارت «${expr}» به صورت عدد توان‌دار کدام است؟`,
      correctText: ans,
      distractors: dists,
      solution: sol,
    });
  }

  // --- L3: جذر دقیق و تقریبی ---
  // Between which two consecutive integers is √n?
  const approxCases = [
    [12, 3], [20, 4], [30, 5], [42, 6], [55, 7], [75, 8], [90, 9], [110, 10], [135, 11], [160, 12],
  ];
  for (const [n, k] of approxCases) {
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `عدد √${fa(n)} بین کدام دو عدد صحیح متوالی قرار دارد؟`,
      correctText: `بین ${fa(k)} و ${fa(k + 1)}`,
      distractors: [`بین ${fa(k - 1)} و ${fa(k)}`, `بین ${fa(k + 1)} و ${fa(k + 2)}`, `بین ${fa(k - 2)} و ${fa(k - 1)}`],
      solution: `چون ${fa(k * k)} < ${fa(n)} < ${fa((k + 1) * (k + 1))} است، پس ${fa(k)} < √${fa(n)} < ${fa(k + 1)}.`,
    });
  }

  // Exact square roots of decimals and fractions
  const exactRoots = [
    ['√۰٫۰۹', '۰٫۳', ['۰٫۰۳', '۰٫۹', '۳'], '۰٫۳ × ۰٫۳ = ۰٫۰۹.'],
    ['√۰٫۱۶', '۰٫۴', ['۰٫۰۴', '۰٫۸', '۴'], '۰٫۴ × ۰٫۴ = ۰٫۱۶.'],
    ['√۰٫۲۵', '۰٫۵', ['۰٫۰۵', '۰٫۱۲۵', '۵'], '۰٫۵ × ۰٫۵ = ۰٫۲۵.'],
    ['√۰٫۴۹', '۰٫۷', ['۰٫۰۷', '۰٫۲۴۵', '۷'], '۰٫۷ × ۰٫۷ = ۰٫۴۹.'],
    ['√۰٫۶۴', '۰٫۸', ['۰٫۰۸', '۰٫۳۲', '۸'], '۰٫۸ × ۰٫۸ = ۰٫۶۴.'],
    ['√۰٫۸۱', '۰٫۹', ['۰٫۰۹', '۰٫۴۰۵', '۹'], '۰٫۹ × ۰٫۹ = ۰٫۸۱.'],
    ['√(۲۵/۶۴)', '۵/۸', ['۲۵/۸', '۵/۶۴', '۵/۳۲'], '√۲۵ / √۶۴ = ۵/۸.'],
    ['√(۴۹/۱۲۱)', '۷/۱۱', ['۷/۱۲۱', '۴۹/۱۱', '۷/۱۲'], '√۴۹ / √۱۲۱ = ۷/۱۱.'],
    ['√(۹ + ۱۶)', '۵', ['۷', '۲۵', '۱۲'], 'ابتدا جمع می‌کنیم: √۲۵ = ۵ (هرگز √۹ + √۱۶ نیست!).'],
    ['√(۱۰۰ - ۶۴)', '۶', ['۲', '۳۶', '۱۸'], 'ابتدا تفریق می‌کنیم: √۳۶ = ۶.'],
    ['√(۱۶۹ - ۱۴۴)', '۵', ['۱', '۲۵', '۱۲'], '√(۱۶۹ - ۱۴۴) = √۲۵ = ۵.'],
    ['√(۳۶ + ۶۴)', '۱۰', ['۱۴', '۱۰۰', '۵۰'], '√۱۰۰ = ۱۰.'],
  ];
  for (const [expr, ans, dists, sol] of exactRoots) {
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `مقدار دقیق ${expr} کدام است؟`,
      correctText: ans,
      distractors: dists,
      solution: sol,
    });
  }

  // --- L4: ضرب و تقسیم و ساده‌سازی رادیکال‌ها ---
  const simpRad = [
    [12, 2, 3], [18, 3, 2], [20, 2, 5], [27, 3, 3], [28, 2, 7], [32, 4, 2],
    [45, 3, 5], [48, 4, 3], [50, 5, 2], [63, 3, 7], [72, 6, 2], [75, 5, 3],
    [80, 4, 5], [98, 7, 2], [108, 6, 3], [125, 5, 5],
  ];
  for (const [n, out, inn] of simpRad) {
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `شکل ساده شده √${fa(n)} کدام است؟`,
      correctText: `${fa(out)}√${fa(inn)}`,
      distractors: [`${fa(out * out)}√${fa(inn)}`, `${fa(inn)}√${fa(out)}`, `${fa(out + 1)}√${fa(inn)}`],
      solution: `√${fa(n)} = √(${fa(out * out)} × ${fa(inn)}) = ${fa(out)}√${fa(inn)}.`,
    });
  }

  // Multiply / divide radicals -> integer
  const mulRad = [
    ['√۲ × √۸', 4], ['√۳ × √۱۲', 6], ['√۵ × √۲۰', 10], ['√۲ × √۱۸', 6],
    ['√۳ × √۲۷', 9], ['√۲ × √۳۲', 8], ['√۵۰ ÷ √۲', 5], ['√۷۵ ÷ √۳', 5],
    ['√۹۸ ÷ √۲', 7], ['√۱۲۸ ÷ √۲', 8], ['√۱۰۸ ÷ √۳', 6], ['√۸۰ ÷ √۵', 4],
  ];
  for (const [expr, ans] of mulRad) {
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `حاصل عبارت ${expr} کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(ans * ans), fa(ans + 2), fa(ans - 1)],
      solution: `با بردن زیر یک رادیکال، عدد زیر رادیکال برابر ${fa(ans * ans)} می‌شود که جذرش ${fa(ans)} است.`,
    });
  }

  // Compare a√b and c√d
  const cmpRad = [
    [3, 5, 2, 11], [4, 3, 5, 2], [2, 7, 3, 3], [5, 3, 4, 5], [6, 2, 5, 3], [3, 6, 4, 3],
  ];
  for (const [a, b1, c, d1] of cmpRad) {
    const v1 = a * a * b1;
    const v2 = c * c * d1;
    const s1 = `${fa(a)}√${fa(b1)}`;
    const s2 = `${fa(c)}√${fa(d1)}`;
    const bigger = v1 > v2 ? s1 : s2;
    const smaller = v1 > v2 ? s2 : s1;
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `کدام‌یک از دو عدد ${s1} و ${s2} بزرگ‌تر است؟`,
      correctText: bigger,
      distractors: [smaller, 'با هم برابرند', 'قابل مقایسه نیستند'],
      solution: `${s1} = √${fa(v1)} و ${s2} = √${fa(v2)}. پس ${bigger} بزرگ‌تر است.`,
    });
  }

  // --- Descriptive Practice (24+ questions) ---
  const descG8C7 = [
    { cat: 'l1', level: 'ساده', prompt: 'حاصل عبارت (-۲)⁴ - ۲⁴ + (-۳)³ - (-۱)⁵⁵ را با راه‌حل کامل حساب کنید.', solution: '(-۲)⁴ = ۱۶، -۲⁴ = -۱۶، (-۳)³ = -۲۷، -(-۱)⁵⁵ = +۱. حاصل = ۱۶ - ۱۶ - ۲۷ + ۱ = -۲۶.' },
    { cat: 'l1', level: 'متوسط', prompt: 'تفاوت میان (-۵)² و -۵² را توضیح دهید و حاصل (-۵)² + (-۵²) را بیابید.', solution: '(-۵)² = (-۵)×(-۵) = +۲۵ ولی -۵² = -(۵×۵) = -۲۵. مجموعشان برابر ۰ است.' },
    { cat: 'l1', level: 'امتحانی', prompt: 'حاصل عبارت (-۳/۴)² × (۱۶/۹) - (-۱/۲)³ را به ساده‌ترین شکل بیابید.', solution: '(۹/۱۶) × (۱۶/۹) - (-۱/۸) = ۱ + ۱/۸ = ۹/۸.' },
    { cat: 'l1', level: 'ساده', prompt: 'حاصل ۴⁰ + (-۹)⁰ - ۲ × (-۱)⁸ + (-۲)³ را حساب کنید.', solution: '۱ + ۱ - ۲(۱) + (-۸) = ۲ - ۲ - ۸ = -۸.' },
    { cat: 'l2', level: 'متوسط', prompt: 'عبارت (۱۶³ × ۸⁴) ÷ (۴⁵ × ۲³) را به صورت یک عدد توان‌دار با پایه ۲ بنویسید.', solution: '۱۶³ = ۲¹²، ۸⁴ = ۲¹² ← صورت = ۲²⁴. مخرج: ۴⁵ × ۲³ = ۲¹⁰ × ۲³ = ۲¹³. حاصل = ۲²⁴ ÷ ۲¹³ = ۲¹¹.' },
    { cat: 'l2', level: 'امتحانی', prompt: 'عبارت (۲۷² × ۹⁴) ÷ (۳⁵ × ۸۱) را به صورت عدد توان‌دار با پایه ۳ ساده کنید.', solution: 'صورت: ۳⁶ × ۳⁸ = ۳¹⁴. مخرج: ۳⁵ × ۳⁴ = ۳⁹. حاصل = ۳¹⁴ ÷ ۳⁹ = ۳⁵.' },
    { cat: 'l2', level: 'پیشرفته', prompt: 'حاصل عبارت (۲⁸ × ۵¹⁰) چند رقم دارد؟ با نوشتن به صورت ضرب در توان ۱۰ نشان دهید.', solution: '۲⁸ × ۵⁸ × ۵² = ۱۰⁸ × ۲۵ = ۲۵۰۰۰۰۰۰۰۰ که ۲ + ۸ = ۱۰ رقم دارد.' },
    { cat: 'l2', level: 'متوسط', prompt: 'حاصل جمع ۴⁵ + ۴⁵ + ۴⁵ + ۴⁵ را به صورت عدد توان‌دار با پایه ۲ بنویسید.', solution: '۴ × ۴⁵ = ۴⁶ = (۲²)⁶ = ۲¹².' },
    { cat: 'l2', level: 'امتحانی', prompt: 'اگر ۲ˣ = ۱۶ و ۳ʸ = ۲۷ باشد، حاصل xʸ + yˣ را حساب کنید.', solution: 'x = ۴ و y = ۳. پس ۴³ + ۳⁴ = ۶۴ + ۸۱ = ۱۴۵.' },
    { cat: 'l2', level: 'متوسط', prompt: 'حاصل (۱۲⁴ ÷ ۳⁴) × (۲⁵ ÷ ۴²) را به صورت عدد توان‌دار با پایه ۲ بنویسید.', solution: '۱۲⁴ ÷ ۳⁴ = ۴⁴ = ۲⁸. و ۲⁵ ÷ ۲⁴ = ۲¹. حاصل = ۲⁸ × ۲¹ = ۲⁹.' },
    { cat: 'l3', level: 'ساده', prompt: 'عدد √۶۰ بین کدام دو عدد صحیح متوالی است و جذر تقریبی آن تا یک رقم اعشار چقدر است؟', solution: '۴۹ < ۶۰ < ۶۴ ← ۷ < √۶۰ < ۸. چون ۶۰ به ۶۴ نزدیک‌تر است: ۷٫۷² = ۵۹٫۲۹ و ۷٫۸² = ۶۰٫۸۴ ← تقریباً ۷٫۷.' },
    { cat: 'l3', level: 'متوسط', prompt: 'بین √۱۵ و √۹۰ دقیقاً چند عدد صحیح قرار دارد؟ آن‌ها را بنویسید.', solution: '۳ < √۱۵ < ۴ و ۹ < √۹۰ < ۱۰. پس عددهای صحیح عبارت‌اند از: ۴، ۵، ۶، ۷، ۸، ۹ (۶ عدد).' },
    { cat: 'l3', level: 'ساده', prompt: 'حاصل √(۱۶/۲۵) + √۰٫۳۶ - √(۱/۱۰۰) را محاسبه کنید.', solution: '۴/۵ + ۰٫۶ - ۰٫۱ = ۰٫۸ + ۰٫۶ - ۰٫۱ = ۱٫۳.' },
    { cat: 'l3', level: 'امتحانی', prompt: 'جواب‌های معادله x² - ۴۹ = ۰ را بیابید و توضیح دهید چرا با مقدار √۴۹ تفاوت دارد.', solution: 'x² = ۴۹ دو جواب دارد: x = +۷ و x = -۷؛ اما نماد √۴۹ فقط ریشه مثبت یعنی +۷ است.' },
    { cat: 'l3', level: 'متوسط', prompt: 'حاصل √(۳² + ۴²) + √(۱۳² - ۱۲²) را حساب کنید.', solution: '√(۹ + ۱۶) + √(۱۶۹ - ۱۴۴) = √۲۵ + √۲۵ = ۵ + ۵ = ۱۰.' },
    { cat: 'l4', level: 'ساده', prompt: 'حاصل √۷۲ + √۱۸ - √۵۰ را به ساده‌ترین شکل بنویسید.', solution: '۶√۲ + ۳√۲ - ۵√۲ = ۴√۲.' },
    { cat: 'l4', level: 'متوسط', prompt: 'حاصل √۴۸ - √۲۷ + √۱۲ را به ساده‌ترین صورت بیابید.', solution: '۴√۳ - ۳√۳ + ۲√۳ = ۳√۳.' },
    { cat: 'l4', level: 'امتحانی', prompt: 'سه عدد ۴√۵، ۶√۲ و ۳√۱۰ را از کوچک به بزرگ مرتب کنید.', solution: '۴√۵ = √۸۰، ۶√۲ = √۷۲ و ۳√۱۰ = √۹۰. پس ۶√۲ < ۴√۵ < ۳√۱۰.' },
    { cat: 'l4', level: 'متوسط', prompt: 'حاصل (√۱۸ × √۸) ÷ √۹ را محاسبه کنید.', solution: '√(۱۸ × ۸) ÷ ۳ = √۱۴۴ ÷ ۳ = ۱۲ ÷ ۳ = ۴.' },
    { cat: 'l4', level: 'پیشرفته', prompt: 'مساحت مستطیلی به طول √۵۰ و عرض √۱۸ سانتی‌متر و همچنین محیط آن را به ساده‌ترین شکل بیابید.', solution: 'طول ۵√۲ و عرض ۳√۲. مساحت = √(۵۰×۱۸) = √۹۰۰ = ۳۰. محیط = ۲(۵√۲ + ۳√۲) = ۱۶√۲.' },
    { cat: 'l4', level: 'ساده', prompt: 'حاصل √۱۲۵ - √۴۵ + √۲۰ را ساده کنید.', solution: '۵√۵ - ۳√۵ + ۲√۵ = ۴√۵.' },
    { cat: 'l2', level: 'ساده', prompt: 'چرا در جمع ۲³ + ۲⁴ نمی‌توان توان‌ها را با هم جمع کرد؟ حاصل درست آن را بیابید.', solution: 'قانون جمع توان‌ها فقط برای ضرب پایه‌های مساوی است. حاصل درست = ۸ + ۱۶ = ۲۴ (یا ۲³(۱ + ۲) = ۳ × ۲³).' },
    { cat: 'l3', level: 'امتحانی', prompt: 'مساحت مربعی ۱۴۴ سانتی‌متر مربع است. محیط این مربع و طول قطر آن را بیابید.', solution: 'ضلع = √۱۴۴ = ۱۲. محیط = ۴ × ۱۲ = ۴۸. قطر = √(۱۲² + ۱۲²) = ۱۲√۲.' },
    { cat: 'l4', level: 'متوسط', prompt: 'حاصل √(۲/۳) × √(۲۷/۸) را محاسبه کنید.', solution: '√((۲×۲۷)/(۳×۸)) = √(۵۴/۲۴) = √(۹/۴) = ۳/۲.' },
  ];
  for (const d of descG8C7) b.addDesc(d);

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 7) g8-ch8: فصل ۸ — آمار و احتمال
// ============================================================================
function buildG8Ch8() {
  const b = createBankBuilder('g8c8', 8800);

  // --- L1: دامنه تغییرات، طول دسته، مرکز دسته، فراوانی نسبی ---
  const rangeCases = [
    [12, 47, 5], [10, 50, 8], [15, 63, 6], [8, 44, 6], [20, 65, 9],
    [5, 40, 7], [14, 54, 8], [18, 66, 6], [11, 47, 4], [25, 75, 5],
  ];
  for (const [minV, maxV, k] of rangeCases) {
    const R = maxV - minV;
    const len = R / k;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `کوچک‌ترین داده یک مجموعه آماری ${fa(minV)} و بزرگ‌ترین آن ${fa(maxV)} است. اگر داده‌ها را در ${fa(k)} دسته مساوی قرار دهیم، طول هر دسته چقدر است؟`,
      correctText: fa(len),
      distractors: [fa(R), fa(len + 1), fa(len + 2)],
      solution: `دامنه تغییرات = ${fa(maxV)} - ${fa(minV)} = ${fa(R)}. طول دسته = ${fa(R)} ÷ ${fa(k)} = ${fa(len)}.`,
    });
  }

  // Class midpoint
  for (const [lo, hi] of [[10, 16], [12, 20], [15, 25], [20, 28], [6, 14], [18, 24], [30, 42], [14, 22]]) {
    const mid = (lo + hi) / 2;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `مرکز دسته [${fa(lo)}, ${fa(hi)}) کدام عدد است؟`,
      correctText: fa(mid),
      distractors: [fa(hi - lo), fa(mid + 1), fa(mid - 2)],
      solution: `مرکز دسته = (${fa(lo)} + ${fa(hi)}) ÷ ۲ = ${fa(mid)}.`,
    });
  }

  // Relative frequency
  const relFreq = [
    [12, 40, '۰٫۳'], [15, 50, '۰٫۳'], [8, 40, '۰٫۲'], [9, 30, '۰٫۳'],
    [14, 35, '۰٫۴'], [18, 45, '۰٫۴'], [10, 25, '۰٫۴'], [6, 24, '۰٫۲۵'],
  ];
  for (const [f, N, rf] of relFreq) {
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `در یک نمونه آماری با ${fa(N)} داده، فراوانی یک دسته برابر ${fa(f)} است. فراوانی نسبی این دسته کدام است؟`,
      correctText: rf,
      distractors: [`۰٫${fa(f)}`, fracStr(N, f), '۰٫۵'],
      solution: `فراوانی نسبی = ${fa(f)} ÷ ${fa(N)} = ${rf}.`,
    });
  }

  // --- L2: میانگین داده‌ها (ساده و دسته‌بندی‌شده) ---
  // Adding a new number to a set with known mean
  const meanAdd = [
    [4, 15, 20, 16], [5, 14, 20, 15], [5, 12, 18, 13], [4, 18, 13, 17],
    [7, 16, 24, 17], [3, 10, 18, 12], [6, 15, 22, 16], [9, 14, 24, 15],
  ];
  for (const [n, m, x, newM] of meanAdd) {
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `میانگین ${fa(n)} عدد برابر ${fa(m)} است. اگر عدد ${fa(x)} را به آن‌ها اضافه کنیم، میانگین جدید کدام است؟`,
      correctText: fa(newM),
      distractors: [fa(newM + 1), fa(newM - 1), fa((m + x) / 2)],
      solution: `مجموع اولیه = ${fa(n)} × ${fa(m)} = ${fa(n * m)}. مجموع جدید = ${fa(n * m + x)}. میانگین جدید = ${fa(n * m + x)} ÷ ${fa(n + 1)} = ${fa(newM)}.`,
    });
  }

  // Finding missing data value from mean
  const meanMiss = [
    [[12, 16, 18], 15, 14], [[10, 14, 20], 16, 20], [[15, 17, 19], 18, 21],
    [[8, 12, 16], 13, 16], [[11, 15, 19], 14, 11], [[14, 18, 22], 17, 14],
    [[13, 17, 20], 16, 14], [[9, 15, 18], 15, 18],
  ];
  for (const [arr, mean, miss] of meanMiss) {
    const sum3 = arr[0] + arr[1] + arr[2];
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `میانگین ۴ عدد برابر ${fa(mean)} است. اگر سه تا از آن‌ها ${fa(arr[0])}، ${fa(arr[1])} و ${fa(arr[2])} باشند، عدد چهارم کدام است؟`,
      correctText: fa(miss),
      distractors: [fa(miss + 2), fa(miss - 2), fa(miss + 4)],
      solution: `مجموع ۴ عدد = ۴ × ${fa(mean)} = ${fa(4 * mean)}. جمع سه عدد = ${fa(sum3)}. عدد چهارم = ${fa(4 * mean)} - ${fa(sum3)} = ${fa(miss)}.`,
    });
  }

  // Grouped mean
  const groupedMeans = [
    [[5, 15, 25], [4, 10, 6], 16],
    [[10, 20, 30], [5, 10, 5], 20],
    [[4, 8, 12], [3, 5, 2], 7.6],
    [[10, 15, 20], [2, 6, 2], 15],
    [[5, 10, 15], [6, 8, 6], 10],
    [[12, 16, 20], [5, 10, 10], 16.8],
  ];
  for (const [mids, freqs, ans] of groupedMeans) {
    const totF = freqs[0] + freqs[1] + freqs[2];
    const sumFX = mids[0] * freqs[0] + mids[1] * freqs[1] + mids[2] * freqs[2];
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `در یک جدول فراوانی، مرکز سه دسته برابر ${fa(mids[0])}، ${fa(mids[1])} و ${fa(mids[2])} و فراوانی‌های آن‌ها به ترتیب ${fa(freqs[0])}، ${fa(freqs[1])} و ${fa(freqs[2])} است. میانگین تقریبی داده‌ها کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(ans + 1), fa(ans - 1), fa(ans + 2)],
      solution: `مجموع (مرکز × فراوانی) = ${fa(sumFX)} و مجموع فراوانی‌ها = ${fa(totF)} ← میانگین = ${fa(sumFX)} ÷ ${fa(totF)} = ${fa(ans)}.`,
    });
  }

  // --- L3: احتمال ساده (تاس، مهره، پیشامد حتمی/غیرممکن) ---
  const dieQs = [
    ['عدد رو‌شده اول باشد', '۱/۲', ['۲/۳', '۱/۳', '۱/۶'], 'اعداد اول تاس {۲، ۳، ۵} یعنی ۳ حالت از ۶ ← ۱/۲.'],
    ['عدد رو‌شده زوج باشد', '۱/۲', ['۱/۳', '۲/۳', '۱/۶'], 'اعداد زوج {۲، ۴، ۶} ← ۳/۶ = ۱/۲.'],
    ['عدد رو‌شده مضرب ۳ باشد', '۱/۳', ['۱/۲', '۱/۶', '۲/۳'], 'مضرب‌های ۳ عبارت‌اند از {۳، ۶} ← ۲/۶ = ۱/۳.'],
    ['عدد رو‌شده بزرگ‌تر از ۴ باشد', '۱/۳', ['۱/۲', '۲/۳', '۱/۶'], 'اعداد {۵، ۶} ← ۲/۶ = ۱/۳.'],
    ['عدد رو‌شده مرکب باشد', '۱/۳', ['۱/۲', '۲/۳', '۱/۶'], 'اعداد مرکب تاس فقط {۴، ۶} هستند (۱ نه اول است نه مرکب) ← ۲/۶ = ۱/۳.'],
    ['عدد رو‌شده شمارنده ۶ باشد', '۲/۳', ['۱/۲', '۱/۳', '۵/۶'], 'شمارنده‌های ۶ عبارت‌اند از {۱، ۲، ۳، ۶} ← ۴/۶ = ۲/۳.'],
    ['عدد رو‌شده کمتر از ۷ باشد', '۱', ['۰', '۵/۶', '۱/۲'], 'پیشامد حتمی است؛ ۶/۶ = ۱.'],
    ['عدد رو‌شده برابر ۷ باشد', '۰', ['۱/۶', '۱/۷', '۱'], 'پیشامد غیرممکن است؛ احتمال ۰.'],
  ];
  for (const [cond, ans, dists, sol] of dieQs) {
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `در پرتاب یک تاس سالم، احتمال این‌که ${cond} کدام است؟`,
      correctText: ans,
      distractors: dists,
      solution: sol,
    });
  }

  // Bag of marbles
  const bags = [
    [3, 5, 4, 'قرمز', 3], [4, 6, 5, 'آبی', 6], [2, 3, 5, 'سبز', 5], [5, 7, 8, 'قرمز', 5],
    [6, 4, 2, 'آبی', 4], [3, 6, 9, 'سبز', 9], [4, 5, 3, 'قرمز', 4], [7, 3, 5, 'آبی', 3],
  ];
  for (const [r, bl, g, target, cnt] of bags) {
    const tot = r + bl + g;
    const ans = fracStr(cnt, tot);
    const comp = fracStr(tot - cnt, tot);
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `در کیسه‌ای ${fa(r)} مهره قرمز، ${fa(bl)} مهره آبی و ${fa(g)} مهره سبز وجود دارد. یک مهره به تصادف بیرون می‌آوریم. احتمال این‌که مهره ${target} باشد کدام است؟`,
      correctText: ans,
      distractors: [comp, fracStr(cnt, tot - cnt), fracStr(1, tot)],
      solution: `کل مهره‌ها = ${fa(tot)}. احتمال ${target} = ${fa(cnt)}/${fa(tot)} = ${ans}.`,
    });
  }

  // --- L4: آزمایش‌های ترکیبی و پیشامد متمم ---
  // Two dice sum probabilities
  const twoDiceSums = [
    [2, 1], [3, 2], [4, 3], [5, 4], [6, 5], [7, 6], [8, 5], [9, 4], [10, 3], [11, 2], [12, 1],
  ];
  for (const [sum, cnt] of twoDiceSums) {
    const ans = fracStr(cnt, 36);
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `دو تاس سالم را با هم پرتاب می‌کنیم. احتمال این‌که مجموع دو عدد رو‌شده برابر ${fa(sum)} باشد کدام است؟`,
      correctText: ans,
      distractors: [fracStr(cnt + 1, 36), fracStr(cnt, 12), fracStr(sum, 36)],
      solution: `کل حالت‌ها ۳۶ و تعداد زوج‌های با مجموع ${fa(sum)} برابر ${fa(cnt)} است ← احتمال = ${fa(cnt)}/۳۶ = ${ans}.`,
    });
  }

  // Complement probabilities
  const compCases = [
    [3, 5, 4, 'سبز', 4], [4, 5, 6, 'قرمز', 4], [2, 5, 3, 'آبی', 5], [5, 3, 4, 'قرمز', 5],
    [6, 5, 9, 'سبز', 9], [3, 7, 5, 'آبی', 7],
  ];
  for (const [r, bl, g, target, cnt] of compCases) {
    const tot = r + bl + g;
    const ans = fracStr(tot - cnt, tot);
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `در کیسه‌ای ${fa(r)} مهره قرمز، ${fa(bl)} مهره آبی و ${fa(g)} مهره سبز است. احتمال این‌که مهره انتخابی ${target} نباشد کدام است؟`,
      correctText: ans,
      distractors: [fracStr(cnt, tot), fracStr(cnt, tot - cnt), fracStr(1, tot)],
      solution: `احتمال ${target} نبودن = ۱ - ${fa(cnt)}/${fa(tot)} = ${fa(tot - cnt)}/${fa(tot)} = ${ans}.`,
    });
  }

  const combCurated = [
    { level: 'ساده', prompt: 'در پرتاب یک سکه و یک تاس، تعداد کل حالت‌های فضای نمونه چند تاست؟', correctText: '۱۲ حالت', distractors: ['۸ حالت', '۶ حالت', '۳۶ حالت'], solution: 'اصل ضرب: ۲ × ۶ = ۱۲ حالت.' },
    { level: 'ساده', prompt: 'در پرتاب سه سکه سالم، تعداد کل حالت‌های ممکن چند تاست؟', correctText: '۸ حالت', distractors: ['۶ حالت', '۴ حالت', '۹ حالت'], solution: '۲ × ۲ × ۲ = ۸ حالت.' },
    { level: 'متوسط', prompt: 'در پرتاب دو سکه سالم، احتمال این‌که دقیقاً یکی رو و یکی پشت بیاید کدام است؟', correctText: '۱/۲', distractors: ['۱/۴', '۱/۳', '۳/۴'], solution: 'حالات کل ۴ تاست و حالات مطلوب (رو-پشت، پشت-رو) ۲ تاست ← ۲/۴ = ۱/۲.' },
    { level: 'امتحانی', prompt: 'در پرتاب دو تاس سالم، احتمال این‌که هر دو تاس عدد یکسانی نشان دهند کدام است؟', correctText: '۱/۶', distractors: ['۱/۳۶', '۱/۱۲', '۱/۳'], solution: '۶ حالت جفت (۱،۱) تا (۶،۶) از ۳۶ حالت ← ۶/۳۶ = ۱/۶.' },
    { level: 'ساده', prompt: 'اگر احتمال پیروزی یک تیم برابر ۰٫۶۵ باشد، احتمال پیروز نشدن آن کدام است؟', correctText: '۰٫۳۵', distractors: ['۰٫۴۵', '۰٫۶۵', '۱٫۶۵'], solution: 'پیشامد متمم: ۱ - ۰٫۶۵ = ۰٫۳۵.' },
  ];
  for (const q of combCurated) b.addMcq({ cat: 'l4', ...q });

  // Mean scaling / shifting effect
  const shiftMean = [
    [14, 'اضافه', 3, 17], [16, 'کم', 4, 12], [12, 'اضافه', 5, 17], [18, 'کم', 3, 15],
    [11, 'اضافه', 6, 17], [20, 'کم', 7, 13], [15, 'اضافه', 2, 17],
  ];
  for (const [m, op, k, ans] of shiftMean) {
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `میانگین نمرات یک کلاس برابر ${fa(m)} است. اگر به نمره هر دانش‌آموز ${fa(k)} نمره ${op} شود، میانگین جدید کلاس کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(m), fa(op === 'اضافه' ? m - k : m + k), fa(ans + 2)],
      solution: `اگر به همه داده‌ها مقدار ثابتی ${op} شود، میانگین نیز دقیقاً به همان اندازه تغییر می‌کند: ${fa(ans)}.`,
    });
  }

  // Cards 1..N probability of multiple of k
  const cardProbs = [
    [20, 4, 5], [20, 5, 4], [24, 3, 8], [24, 6, 4], [30, 5, 6], [30, 6, 5], [15, 3, 5],
  ];
  for (const [N, k, cnt] of cardProbs) {
    const ans = fracStr(cnt, N);
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `از میان کارت‌های شماره‌گذاری‌شده ۱ تا ${fa(N)} یک کارت به تصادف انتخاب می‌کنیم. احتمال این‌که شماره کارت مضرب ${fa(k)} باشد کدام است؟`,
      correctText: ans,
      distractors: [fracStr(cnt + 1, N), fracStr(k, N), fracStr(N - cnt, N)],
      solution: `تعداد مضرب‌های ${fa(k)} از ۱ تا ${fa(N)} برابر ${fa(cnt)} است ← احتمال = ${fa(cnt)}/${fa(N)} = ${ans}.`,
    });
  }

  // --- Descriptive Practice (24+ questions) ---
  const descG8C8 = [
    { cat: 'l1', level: 'ساده', prompt: 'کوچک‌ترین داده یک مجموعه ۱۵ و بزرگ‌ترین آن ۶۳ است. برای دسته‌بندی در ۶ دسته، دامنه تغییرات، طول دسته و حدود دو دسته اول را بنویسید.', solution: 'دامنه = ۶۳ - ۱۵ = ۴۸. طول دسته = ۴۸ ÷ ۶ = ۸. دسته اول [۱۵, ۲۳) و دسته دوم [۲۳, ۳۱).' },
    { cat: 'l1', level: 'متوسط', prompt: 'اگر مرکز یک دسته برابر ۱۸ و طول آن ۶ باشد، کران پایین و کران بالای این دسته را بیابید.', solution: 'نصف طول دسته ۳ است؛ پس کران پایین ۱۸ - ۳ = ۱۵ و کران بالا ۱۸ + ۳ = ۲۱ یعنی [۱۵, ۲۱).' },
    { cat: 'l1', level: 'ساده', prompt: 'در یک کلاس ۵۰ نفری، فراوانی دسته‌های نمره به ترتیب ۵، ۱۰، ۲۰ و ۱۵ است. فراوانی نسبی و درصد هر دسته را محاسبه کنید.', solution: 'فراوانی‌های نسبی: ۰٫۱ (۱۰٪)، ۰٫۲ (۲۰٪)، ۰٫۴ (۴۰٪) و ۰٫۳ (۳۰٪). مجموع = ۱ (۱۰۰٪).' },
    { cat: 'l1', level: 'امتحانی', prompt: 'توضیح دهید اگر عددی دقیقاً برابر ۲۰ باشد، در کدام یک از دو دسته [۱۵, ۲۰) و [۲۰, ۲۵) قرار می‌گیرد؟ چرا؟', solution: 'در دسته [۲۰, ۲۵)؛ زیرا علامت پرانتز کنار ۲۰ نشان می‌دهد کران بالا جزو دسته اول نیست و علامت کروشه کنار ۲۰ نشان می‌دهد کران پایین جزو دسته دوم است.' },
    { cat: 'l2', level: 'ساده', prompt: 'میانگین ۶ عدد برابر ۱۶ است. اگر دو عدد ۱۰ و ۲۲ را به آن‌ها اضافه کنیم، میانگین ۸ عدد جدید چقدر است؟', solution: 'مجموع اولیه = ۶ × ۱۶ = ۹۶. مجموع جدید = ۹۶ + ۱۰ + ۲۲ = ۱۲۸. میانگین جدید = ۱۲۸ ÷ ۸ = ۱۶.' },
    { cat: 'l2', level: 'متوسط', prompt: 'در یک جدول فراوانی، دسته‌ها [۰, ۱۰)، [۱۰, ۲۰) و [۲۰, ۳۰) با فراوانی‌های ۳، ۵ و ۲ هستند. میانگین تقریبی داده‌ها را حساب کنید.', solution: 'مراکز دسته‌ها: ۵، ۱۵، ۲۵. مجموع (مرکز × فراوانی) = ۱۵ + ۷۵ + ۵۰ = ۱۴۰. مجموع فراوانی‌ها = ۱۰. میانگین = ۱۴۰ ÷ ۱۰ = ۱۴.' },
    { cat: 'l2', level: 'امتحانی', prompt: 'میانگین نمرات ۵ دانش‌آموز ۱۷ است. اگر به نمره هرکدام ۲ واحد اضافه شود و سپس همه نمرات را در ۲ ضرب کنیم، میانگین جدید چقدر می‌شود؟', solution: 'پس از اضافه کردن ۲: میانگین ۱۷ + ۲ = ۱۹. پس از ضرب در ۲: ۱۹ × ۲ = ۳۸.' },
    { cat: 'l2', level: 'پیشرفته', prompt: 'میانگین ۴ عدد ۱۲ و میانگین ۶ عدد دیگر ۱۷ است. میانگین کل این ۱۰ عدد چقدر است؟', solution: 'مجموع اول = ۴×۱۲ = ۴۸، مجموع دوم = ۶×۱۷ = ۱۰۲. مجموع کل = ۱۵۰ ← میانگین کل = ۱۵۰ ÷ ۱۰ = ۱۵.' },
    { cat: 'l2', level: 'متوسط', prompt: 'چرا میانگین به‌دست‌آمده از جدول داده‌های دسته‌بندی‌شده یک میانگین «تقریبی» است؟', solution: 'زیرا مقادیر واقعی تک‌تک داده‌ها مشخص نیست و تمام داده‌های هر دسته با مرکز آن دسته جایگزین می‌شوند.' },
    { cat: 'l2', level: 'ساده', prompt: 'میانگین اعداد ۱۲، ۱۵، x، ۱۸ و ۲۰ برابر ۱۶ است. مقدار x را بیابید.', solution: 'مجموع ۵ عدد = ۵×۱۶ = ۸۰. جمع ۴ عدد معلوم = ۶۵. پس x = ۸۰ - ۶۵ = ۱۵.' },
    { cat: 'l3', level: 'ساده', prompt: 'یک تاس سالم را پرتاب می‌کنیم. احتمال آمدن عدد اول و احتمال آمدن عدد مرکب را مقایسه کنید.', solution: 'اعداد اول {۲، ۳، ۵} ← ۳/۶ = ۱/۲. اعداد مرکب {۴، ۶} ← ۲/۶ = ۱/۳. پس احتمال اول بودن بیشتر است.' },
    { cat: 'l3', level: 'متوسط', prompt: 'از بین کارت‌های شماره‌گذاری‌شده ۱ تا ۲۰ یک کارت به تصادف برمی‌داریم. احتمال این‌که شماره آن مضرب ۳ یا ۵ باشد چقدر است؟', solution: 'مضرب‌های ۳: {۳،۶،۹،۱۲،۱۵،۱۸} و مضرب‌های ۵: {۵،۱۰،۱۵،۲۰}. اجتماع آن‌ها ۹ عدد (۱۵ یک بار شمرده می‌شود) ← احتمال = ۹/۲۰.' },
    { cat: 'l3', level: 'ساده', prompt: 'دو مثال برای پیشامد حتمی و دو مثال برای پیشامد غیرممکن در پرتاب یک تاس بنویسید.', solution: 'حتمی: آمدن عدد طبیعی کمتر از ۷، یا آمدن عددی بین ۱ تا ۶ (احتمال ۱). غیرممکن: آمدن عدد ۹، یا آمدن عدد منفی (احتمال ۰).' },
    { cat: 'l3', level: 'امتحانی', prompt: 'در کیسه‌ای تعدادی مهره قرمز و ۶ مهره آبی است. اگر احتمال انتخاب مهره آبی ۲/۵ باشد، تعداد مهره‌های قرمز چند تاست؟', solution: '۶ / کل = ۲/۵ ← کل = ۱۵ مهره. پس تعداد قرمزها = ۱۵ - ۶ = ۹ مهره.' },
    { cat: 'l4', level: 'ساده', prompt: 'فضای نمونه پرتاب دو سکه سالم را بنویسید و احتمال آمدن «حداقل یک رو» را محاسبه کنید.', solution: 'فضای نمونه: {رو-رو، رو-پشت، پشت-رو، پشت-پشت} (۴ حالت). حالات حداقل یک رو = ۳ حالت ← احتمال = ۳/۴.' },
    { cat: 'l4', level: 'متوسط', prompt: 'دو تاس را با هم پرتاب می‌کنیم. احتمال این‌که مجموع دو عدد برابر ۸ باشد و احتمال این‌که مجموع بیش از ۱۰ باشد را بیابید.', solution: 'مجموع ۸: (۲،۶)، (۳،۵)، (۴،۴)، (۵،۳)، (۶،۲) ← ۵/۳۶. بیش از ۱۰ (۱۱ یا ۱۲): (۵،۶)، (۶،۵)، (۶،۶) ← ۳/۳۶ = ۱/۱۲.' },
    { cat: 'l4', level: 'امتحانی', prompt: 'یک سکه و یک تاس را با هم پرتاب می‌کنیم. با رسم نمودار درختی (یا فهرست حالت‌ها) احتمال آمدن «رو و عدد زوج» را بیابید.', solution: 'کل حالت‌ها ۱۲ تاست. حالات مطلوب: (رو، ۲)، (رو، ۴)، (رو، ۶) ← ۳ حالت. احتمال = ۳/۱۲ = ۱/۴.' },
    { cat: 'l4', level: 'متوسط', prompt: 'در پرتاب دو تاس، احتمال این‌که دو عدد رو‌شده با هم «متفاوت» باشند را با استفاده از پیشامد متمم حساب کنید.', solution: 'احتمال یکسان بودن = ۶/۳۶ = ۱/۶. پس احتمال متفاوت بودن = ۱ - ۱/۶ = ۵/۶.' },
    { cat: 'l4', level: 'پیشرفته', prompt: 'دو تاس را پرتاب می‌کنیم. احتمال این‌که حاصل‌ضرب دو عدد رو‌شده برابر ۱۲ باشد چقدر است؟', solution: 'زوج‌های با حاصل‌ضرب ۱۲: (۲،۶)، (۳،۴)، (۴،۳)، (۶،۲) ← ۴ حالت از ۳۶ ← ۴/۳۶ = ۱/۹.' },
    { cat: 'l4', level: 'متوسط', prompt: 'در کیسه‌ای ۴ مهره سفید، ۵ مهره سیاه و ۶ مهره قرمز است. احتمال انتخاب مهره «غیرسفید» چقدر است؟', solution: 'کل ۱۵ مهره. احتمال سفید = ۴/۱۵. احتمال غیرسفید = ۱ - ۴/۱۵ = ۱۱/۱۵.' },
    { cat: 'l1', level: 'متوسط', prompt: 'مجموع فراوانی‌های نسبی در یک جدول آماری همیشه برابر چه عددی است؟ اگر فراوانی نسبی سه دسته ۰٫۲۵، ۰٫۳۵ و ۰٫۱۵ باشد، فراوانی نسبی دسته چهارم چقدر است؟', solution: 'مجموع همیشه ۱ است. دسته چهارم = ۱ - (۰٫۲۵ + ۰٫۳۵ + ۰٫۱۵) = ۱ - ۰٫۷۵ = ۰٫۲۵.' },
    { cat: 'l3', level: 'ساده', prompt: 'چرا احتمال یک پیشامد نمی‌تواند ۱٫۲ یا -۰٫۳ باشد؟', solution: 'تعداد حالت‌های مطلوب بین ۰ تا کل حالت‌هاست، پس نسبت آن‌ها همواره بین ۰ و ۱ (شامل ۰ و ۱) قرار دارد.' },
    { cat: 'l4', level: 'ساده', prompt: 'با سه سکه، احتمال این‌که هر سه پشت بیایند چقدر است؟', solution: 'کل حالت‌ها ۲³ = ۸ و فقط ۱ حالت (پشت-پشت-پشت) مطلوب است ← ۱/۸.' },
    { cat: 'l2', level: 'متوسط', prompt: 'میانگین ۵ عدد ۱۴ است. یکی از عددها را حذف می‌کنیم و میانگین ۴ عدد باقی‌مانده ۱۳ می‌شود. عدد حذف‌شده کدام بوده است؟', solution: 'مجموع ۵ عدد = ۵×۱۴ = ۷۰. مجموع ۴ عدد = ۴×۱۳ = ۵۲. عدد حذف‌شده = ۷۰ - ۵۲ = ۱۸.' },
  ];
  for (const d of descG8C8) b.addDesc(d);

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 8) g8-ch9: فصل ۹ — دایره
// ============================================================================
function buildG8Ch9() {
  const b = createBankBuilder('g8c9', 8900);

  // --- L1: خط و دایره، مماس و وتر ---
  // Line position relative to circle
  const linePos = [
    [5, 3, 'متقاطع (۲ نقطه مشترک)'], [6, 6, 'مماس (۱ نقطه مشترک)'], [4, 7, 'خارجی (بدون نقطه مشترک)'],
    [8, 5, 'متقاطع (۲ نقطه مشترک)'], [9, 9, 'مماس (۱ نقطه مشترک)'], [5, 8, 'خارجی (بدون نقطه مشترک)'],
    [7, 4, 'متقاطع (۲ نقطه مشترک)'], [10, 10, 'مماس (۱ نقطه مشترک)'],
  ];
  for (const [R, d, ans] of linePos) {
    const all = ['متقاطع (۲ نقطه مشترک)', 'مماس (۱ نقطه مشترک)', 'خارجی (بدون نقطه مشترک)', 'قطر دایره'];
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `شعاع دایره‌ای ${fa(R)} سانتی‌متر و فاصله مرکز دایره از خط L برابر ${fa(d)} سانتی‌متر است. وضعیت خط L نسبت به دایره چگونه است؟`,
      correctText: ans,
      distractors: all.filter((x) => x !== ans),
      solution: `با مقایسه d = ${fa(d)} و R = ${fa(R)} نتیجه می‌گیریم خط ${ans} است.`,
    });
  }

  // Chord distance from center: R^2 = d^2 + (chord/2)^2
  const chordCases = [
    [5, 8, 3], [5, 6, 4], [10, 16, 6], [10, 12, 8], [13, 24, 5], [13, 10, 12], [17, 30, 8], [17, 16, 15], [15, 24, 9],
  ];
  for (const [R, chord, d] of chordCases) {
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `در دایره‌ای به شعاع ${fa(R)} سانتی‌متر، طول وتری برابر ${fa(chord)} سانتی‌متر است. فاصله مرکز دایره تا این وتر چند سانتی‌متر است؟`,
      correctText: `${fa(d)} سانتی‌متر`,
      distractors: [`${fa(chord / 2)} سانتی‌متر`, `${fa(d + 2)} سانتی‌متر`, `${fa(R - d)} سانتی‌متر`],
      solution: `نصف وتر = ${fa(chord / 2)}. با فیثاغورس: d = √(${fa(R)}² - ${fa(chord / 2)}²) = ${fa(d)} سانتی‌متر.`,
    });
  }

  // Tangent segment length: OA^2 = R^2 + AT^2
  const tanCases = [
    [3, 5, 4], [5, 13, 12], [6, 10, 8], [8, 17, 15], [7, 25, 24], [9, 15, 12],
  ];
  for (const [R, oa, at] of tanCases) {
    b.addMcq({
      cat: 'l1', level: 'امتحانی',
      prompt: `از نقطه A به فاصله ${fa(oa)} سانتی‌متر از مرکز دایره‌ای به شعاع ${fa(R)} سانتی‌متر، خط مماس AT را رسم کرده‌ایم. طول پاره‌خط مماس AT چقدر است؟`,
      correctText: `${fa(at)} سانتی‌متر`,
      distractors: [`${fa(oa - R)} سانتی‌متر`, `${fa(at + 2)} سانتی‌متر`, `${fa(R + 3)} سانتی‌متر`],
      solution: `شعاع بر مماس عمود است (مثلث قائم‌الزاویه با وتر OA = ${fa(oa)}): AT = √(${fa(oa)}² - ${fa(R)}²) = ${fa(at)}.`,
    });
  }

  // --- L2: زاویه مرکزی و کمان ---
  // Central angle -> isosceles triangle OAB base angle = (180 - central)/2
  for (const cAng of [40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140]) {
    const baseAng = (180 - cAng) / 2;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `در دایره‌ای به مرکز O، اندازه کمان کوچک AB برابر ${fa(cAng)} درجه است. اندازه زاویه OAB چند درجه است؟`,
      correctText: `${fa(baseAng)} درجه`,
      distractors: [`${fa(cAng)} درجه`, `${fa(cAng / 2)} درجه`, `${fa(180 - cAng)} درجه`],
      solution: `زاویه مرکزی AOB = ${fa(cAng)}°. چون OA = OB = R مثلث OAB متساوی‌الساقین است: OAB = (۱۸۰ - ${fa(cAng)}) ÷ ۲ = ${fa(baseAng)} درجه.`,
    });
  }

  // Major arc from central angle
  for (const cAng of [45, 65, 75, 85, 105, 115, 125, 145]) {
    const maj = 360 - cAng;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `اگر زاویه مرکزی روبه‌رو به کمان کوچک AB برابر ${fa(cAng)} درجه باشد، اندازه کمان بزرگ AB چند درجه است؟`,
      correctText: `${fa(maj)} درجه`,
      distractors: [`${fa(180 - cAng)} درجه`, `${fa(cAng)} درجه`, `${fa(2 * cAng)} درجه`],
      solution: `کل دایره ۳۶۰° است: ۳۶۰ - ${fa(cAng)} = ${fa(maj)} درجه.`,
    });
  }

  // Inscribed regular n-gon arc
  for (const n of [3, 4, 5, 6, 8, 9, 10, 12]) {
    const arc = 360 / n;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `یک ${fa(n)}‌ضلعی منتظم درون دایره‌ای محاط شده است. اندازه کمان روبه‌رو به هر ضلع آن چند درجه است؟`,
      correctText: `${fa(arc)} درجه`,
      distractors: [`${fa(180 / n)} درجه`, `${fa(180 - arc)} درجه`, `${fa(arc + 10)} درجه`],
      solution: `۳۶۰° ÷ ${fa(n)} = ${fa(arc)} درجه.`,
    });
  }

  // --- L3: زاویه محاطی ---
  // Inscribed angle from arc
  for (const arc of [44, 56, 68, 84, 96, 112, 126, 138, 152, 164]) {
    const ins = arc / 2;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `اندازه کمان روبه‌رو به یک زاویه محاطی برابر ${fa(arc)} درجه است. اندازه این زاویه محاطی چند درجه است؟`,
      correctText: `${fa(ins)} درجه`,
      distractors: [`${fa(arc)} درجه`, `${fa(180 - ins)} درجه`, `${fa(ins + 10)} درجه`],
      solution: `زاویه محاطی برابر نصف کمان روبه‌رو است: ${fa(arc)} ÷ ۲ = ${fa(ins)} درجه.`,
    });
  }

  // Arc from inscribed angle
  for (const ins of [24, 31, 37, 43, 52, 64, 71, 82]) {
    const arc = ins * 2;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `اگر اندازه یک زاویه محاطی ${fa(ins)} درجه باشد، اندازه زاویه مرکزی روبه‌رو به همان کمان چند درجه است؟`,
      correctText: `${fa(arc)} درجه`,
      distractors: [`${fa(ins)} درجه`, `${fa(180 - ins)} درجه`, `${fa(ins / 2 === Math.floor(ins / 2) ? ins / 2 : ins + 15)} درجه`],
      solution: `زاویه مرکزی هم‌کمان دو برابر زاویه محاطی است: ۲ × ${fa(ins)} = ${fa(arc)} درجه.`,
    });
  }

  // Sum of central + inscribed on same arc = 3x
  for (const x of [25, 30, 36, 42, 48, 54, 60]) {
    const sum = 3 * x;
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `مجموع یک زاویه مرکزی و یک زاویه محاطی روبه‌رو به یک کمان مشترک برابر ${fa(sum)} درجه است. اندازه زاویه محاطی چند درجه است؟`,
      correctText: `${fa(x)} درجه`,
      distractors: [`${fa(2 * x)} درجه`, `${fa(sum / 2)} درجه`, `${fa(x + 12)} درجه`],
      solution: `محاطی = x و مرکزی = ۲x ← ۳x = ${fa(sum)} ← x = ${fa(x)} درجه.`,
    });
  }

  // Inscribed triangle on diameter: angle C = 90, given A find B
  for (const a of [22, 28, 34, 38, 44, 52, 58, 63]) {
    const bAng = 90 - a;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `در مثلث ABC محاط در دایره، ضلع AB قطر دایره و زاویه A برابر ${fa(a)} درجه است. اندازه زاویه B چند درجه است؟`,
      correctText: `${fa(bAng)} درجه`,
      distractors: [`${fa(180 - a)} درجه`, `${fa(a)} درجه`, `${fa(2 * a)} درجه`],
      solution: `زاویه C روبه‌رو به قطر برابر ۹۰° است؛ پس B = ۹۰ - ${fa(a)} = ${fa(bAng)} درجه.`,
    });
  }

  // Cyclic quadrilateral opposite angles
  for (const a of [65, 72, 84, 98, 106, 114]) {
    const opp = 180 - a;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `در یک چهارضلعی محاط در دایره (هر ۴ رأس روی دایره)، یکی از زاویه‌ها ${fa(a)} درجه است. زاویه روبه‌روی آن چند درجه است؟`,
      correctText: `${fa(opp)} درجه`,
      distractors: [`${fa(a)} درجه`, `${fa(360 - a)} درجه`, `${fa(opp - 10)} درجه`],
      solution: `در چهارضلعی محاطی مجموع زاویه‌های روبه‌رو ۱۸۰° است: ۱۸۰ - ${fa(a)} = ${fa(opp)} درجه.`,
    });
  }

  // Diameter & chord length given radius and distance
  const chordLenCases = [
    [5, 3, 8], [5, 4, 6], [10, 6, 16], [10, 8, 12], [13, 5, 24], [13, 12, 10], [17, 8, 30], [15, 9, 24],
  ];
  for (const [R, d, chord] of chordLenCases) {
    b.addMcq({
      cat: 'l1', level: 'امتحانی',
      prompt: `در دایره‌ای به شعاع ${fa(R)} سانتی‌متر، فاصله مرکز تا یک وتر برابر ${fa(d)} سانتی‌متر است. طول کامل این وتر چند سانتی‌متر است؟`,
      correctText: `${fa(chord)} سانتی‌متر`,
      distractors: [`${fa(chord / 2)} سانتی‌متر`, `${fa(chord + 2)} سانتی‌متر`, `${fa(2 * R)} سانتی‌متر`],
      solution: `نصف وتر = √(${fa(R)}² - ${fa(d)}²) = ${fa(chord / 2)} ← طول کل وتر = ۲ × ${fa(chord / 2)} = ${fa(chord)} سانتی‌متر.`,
    });
  }

  // --- Descriptive Practice (24+ questions) ---
  const descG8C9 = [
    { cat: 'l1', level: 'ساده', prompt: 'شعاع دایره‌ای ۱۰ سانتی‌متر و فاصله مرکز تا وتری برابر ۶ سانتی‌متر است. طول این وتر را با راه‌حل کامل بیابید.', solution: 'نصف وتر = √(۱۰² - ۶²) = √(۱۰۰ - ۳۶) = √۶۴ = ۸. پس طول کل وتر = ۲ × ۸ = ۱۶ سانتی‌متر.' },
    { cat: 'l1', level: 'متوسط', prompt: 'طول وتری از دایره ۲۴ سانتی‌متر و فاصله آن از مرکز ۵ سانتی‌متر است. شعاع و قطر دایره را محاسبه کنید.', solution: 'نصف وتر = ۱۲. R = √(۱۲² + ۵²) = ۱۳ سانتی‌متر. قطر = ۲ × ۱۳ = ۲۶ سانتی‌متر.' },
    { cat: 'l1', level: 'امتحانی', prompt: 'از نقطه A به فاصله ۱۷ سانتی‌متر از مرکز دایره‌ای به شعاع ۸ سانتی‌متر، دو مماس AT و AS رسم کرده‌ایم. طول هر مماس و محیط چهارضلعی OTAS را بیابید.', solution: 'AT = AS = √(۱۷² - ۸²) = ۱۵. محیط OTAS = ۸ + ۸ + ۱۵ + ۱۵ = ۴۶ سانتی‌متر.' },
    { cat: 'l1', level: 'ساده', prompt: 'سه وضعیت ممکن یک خط نسبت به دایره را با مقایسه d (فاصله مرکز تا خط) و R (شعاع) توضیح دهید.', solution: 'd < R: خط متقاطع (۲ نقطه مشترک) | d = R: خط مماس (۱ نقطه مشترک) | d > R: خط خارجی (۰ نقطه مشترک).' },
    { cat: 'l1', level: 'پیشرفته', prompt: 'در دایره‌ای به شعاع ۵، دو وتر موازی به طول‌های ۶ و ۸ در دو طرف مرکز قرار دارند. فاصله بین این دو وتر چقدر است؟', solution: 'فاصله وتر ۶ از مرکز = √(۵² - ۳²) = ۴ و فاصله وتر ۸ از مرکز = √(۵² - ۴²) = ۳. چون در دو طرف مرکزند، فاصله کل = ۴ + ۳ = ۷.' },
    { cat: 'l1', level: 'متوسط', prompt: 'در دایره‌ای به شعاع ۱۳، طول وتری ۲۴ است. فاصله وسط این وتر تا محیط دایره (روی شعاع عمود بر وتر) چقدر است؟', solution: 'فاصله مرکز تا وتر = √(۱۳² - ۱۲²) = ۵. پس فاصله وتر تا محیط دایره = ۱۳ - ۵ = ۸.' },
    { cat: 'l2', level: 'ساده', prompt: 'در دایره‌ای به مرکز O، زاویه مرکزی AOB برابر ۸۰ درجه است. اندازه کمان کوچک AB، کمان بزرگ AB و زاویه OAB را بیابید.', solution: 'کمان کوچک = ۸۰°، کمان بزرگ = ۳۶۰ - ۸۰ = ۲۸۰°. در مثلث متساوی‌الساقین OAB: زاویه OAB = (۱۸۰ - ۸۰) ÷ ۲ = ۵۰°.' },
    { cat: 'l2', level: 'متوسط', prompt: 'در دایره‌ای به شعاع ۶ سانتی‌متر، اندازه زاویه مرکزی روبه‌رو به وتر AB برابر ۶۰ درجه است. طول وتر AB چقدر است؟ توضیح دهید.', solution: 'مثلث OAB متساوی‌الساقین با زاویه رأس ۶۰° است، پس هر دو زاویه دیگرش هم ۶۰° شده و متساوی‌الاضلاع است؛ بنابراین AB = OA = ۶ سانتی‌متر.' },
    { cat: 'l2', level: 'امتحانی', prompt: 'محیط دایره‌ای به سه کمان با نسبت ۲، ۳ و ۴ تقسیم شده است. اندازه هر کمان و زاویه مرکزی نظیر آن را بیابید.', solution: '۲x + ۳x + ۴x = ۳۶۰ ← ۹x = ۳۶۰ ← x = ۴۰°. کمان‌ها و زوایای مرکزی: ۸۰°، ۱۲۰° و ۱۶۰°.' },
    { cat: 'l2', level: 'متوسط', prompt: 'در دایره‌ای دو وتر مساوی AB و CD رسم شده‌اند. اگر کمان AB برابر ۷۵° باشد، کمان CD و زاویه مرکزی COD چند درجه‌اند؟', solution: 'وترهای مساوی کمان‌های مساوی جدا می‌کنند؛ پس کمان CD = ۷۵° و زاویه مرکزی COD = ۷۵°.' },
    { cat: 'l2', level: 'ساده', prompt: 'یک هشت‌ضلعی منتظم درون دایره‌ای محاط شده است. اندازه کمان روبه‌رو به هر ضلع و اندازه زاویه مرکزی نظیر آن چقدر است؟', solution: '۳۶۰° ÷ ۸ = ۴۵ درجه.' },
    { cat: 'l2', level: 'پیشرفته', prompt: 'در دایره‌ای به مرکز O، زاویه OAB برابر ۳۲ درجه است. اندازه کمان کوچک و کمان بزرگ AB را بیابید.', solution: 'چون OA = OB پس OBA = ۳۲°. زاویه مرکزی AOB = ۱۸۰ - ۶۴ = ۱۱۶° (= کمان کوچک). کمان بزرگ = ۳۶۰ - ۱۱۶ = ۲۴۴°.' },
    { cat: 'l3', level: 'ساده', prompt: 'رابطه بین زاویه محاطی، زاویه مرکزی و کمان روبه‌رو را بنویسید و با یک مثال عددی توضیح دهید.', solution: 'زاویه محاطی = نصف کمان روبه‌رو = نصف زاویه مرکزی هم‌کمان. مثال: اگر کمان ۱۰۰° باشد، مرکزی ۱۰۰° و محاطی ۵۰° است.' },
    { cat: 'l3', level: 'متوسط', prompt: 'اختلاف یک زاویه مرکزی و زاویه محاطی روبه‌رو به یک کمان مشترک برابر ۵۴ درجه است. اندازه هر دو زاویه را بیابید.', solution: 'مرکزی = ۲x و محاطی = x ← ۲x - x = ۵۴ ← x = ۵۴° (محاطی) و ۲x = ۱۰۸° (مرکزی).' },
    { cat: 'l3', level: 'امتحانی', prompt: 'در مثلث ABC محاط در دایره، ضلع BC قطر دایره است. اگر AB = ۶ و AC = ۸ باشد، شعاع دایره را بیابید.', solution: 'چون BC قطر است، زاویه A = ۹۰°. با فیثاغورس قطر BC = √(۶² + ۸²) = ۱۰. پس شعاع دایره = ۱۰ ÷ ۲ = ۵.' },
    { cat: 'l3', level: 'متوسط', prompt: 'در دایره‌ای، زاویه محاطی ABC برابر ۴۲ درجه است. اندازه زاویه مرکزی AOC و کمان بزرگ AC را بیابید.', solution: 'کمان کوچک AC = ۲ × ۴۲° = ۸۴° = زاویه مرکزی AOC. کمان بزرگ AC = ۳۶۰ - ۸۴ = ۲۷۶°.' },
    { cat: 'l3', level: 'امتحانی', prompt: 'ثابت کنید در هر چهارضلعی محاط در دایره، مجموع دو زاویه روبه‌رو ۱۸۰ درجه است.', solution: 'زاویه A برابر نصف کمان BCD و زاویه C برابر نصف کمان BAD است. مجموع این دو کمان کل دایره (۳۶۰°) است، پس A + C = ۳۶۰° ÷ ۲ = ۱۸۰°.' },
    { cat: 'l3', level: 'ساده', prompt: 'در چهارضلعی محاطی ABCD زاویه A = ۸۲° و زاویه B = ۱۰۵° است. زاویه‌های C و D را محاسبه کنید.', solution: 'C = ۱۸۰ - ۸۲ = ۹۸° و D = ۱۸۰ - ۱۰۵ = ۷۵°.' },
    { cat: 'l3', level: 'پیشرفته', prompt: 'سه نقطه A، B و C روی دایره قرار دارند به‌طوری که کمان AB = ۱۱۰° و کمان BC = ۱۳۰° است. اندازه تمام زاویه‌های مثلث ABC را بیابید.', solution: 'کمان AC = ۳۶۰ - (۱۱۰ + ۱۳۰) = ۱۲۰°. هر زاویه محاطی نصف کمان روبه‌رویش است: A = ۶۵°، B = ۶۰°، C = ۵۵°.' },
    { cat: 'l3', level: 'متوسط', prompt: 'چرا هر زاویه محاطی که روبه‌رو به قطر دایره باشد دقیقاً ۹۰ درجه است؟', solution: 'زیرا قطر دایره محیط آن را به دو نیم‌دایره ۱۸۰° تقسیم می‌کند و زاویه محاطی برابر نصف کمان روبه‌رو یعنی ۱۸۰ ÷ ۲ = ۹۰° است.' },
    { cat: 'l1', level: 'متوسط', prompt: 'نشان دهید که از هر نقطه بیرون دایره، دو پاره‌خط مماس رسم‌شده بر دایره با هم مساوی‌اند.', solution: 'با وصل کردن مرکز O به دو نقطه تماس T و S و نقطه بیرونی A، دو مثلث قائم‌الزاویه OTA و OSA با وتر مشترک OA و ضلع مساوی OT = OS = R به حالت و‌ض هم‌نهشت‌اند؛ پس AT = AS.' },
    { cat: 'l2', level: 'ساده', prompt: 'کمان AB برابر یک‌پنجم محیط دایره است. زاویه مرکزی و زاویه محاطی روبه‌رو به این کمان چند درجه‌اند؟', solution: 'کمان = ۳۶۰ ÷ ۵ = ۷۲° = زاویه مرکزی. زاویه محاطی = ۷۲ ÷ ۲ = ۳۶°.' },
    { cat: 'l3', level: 'متوسط', prompt: 'دو زاویه محاطی به اندازه‌های (۲x + ۱۰)° و (۳x - ۱۵)° هر دو روبه‌رو به یک کمان مشترک هستند. اندازه کمان مشترک چقدر است؟', solution: 'زاویه‌های محاطی هم‌کمان برابرند: ۲x + ۱۰ = ۳x - ۱۵ ← x = ۲۵. هر زاویه = ۶۰° ← کمان = ۲ × ۶۰ = ۱۲۰°.' },
    { cat: 'l1', level: 'ساده', prompt: 'اگر طول بزرگ‌ترین وتر یک دایره ۱۸ سانتی‌متر باشد، شعاع آن چقدر است؟', solution: 'بزرگ‌ترین وتر دایره همان قطر آن است؛ پس شعاع = ۱۸ ÷ ۲ = ۹ سانتی‌متر.' },
  ];
  for (const d of descG8C9) b.addDesc(d);

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

const BANKS_G8 = {
  'g8-ch1': buildG8Ch1(),
  'g8-ch2': buildG8Ch2(),
  'g8-ch3': buildG8Ch3(),
  'g8-ch5': buildG8Ch5(),
  'g8-ch6': buildG8Ch6(),
  'g8-ch7': buildG8Ch7(),
  'g8-ch8': buildG8Ch8(),
  'g8-ch9': buildG8Ch9(),
};

module.exports = BANKS_G8;
