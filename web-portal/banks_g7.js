'use strict';

/**
 * Grade 7 (پایه هفتم) Iranian Math Question Banks — 7 missing chapters:
 * g7-ch1, g7-ch2, g7-ch3, g7-ch6, g7-ch7, g7-ch8, g7-ch9
 * Each chapter: 85–115 verified MCQs (openPractice) + 24–28 Descriptive (descriptivePractice)
 */

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
function fa(v) {
  return String(v).replace(/-/g, '−').replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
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

function fracStr(num, den) {
  if (den < 0) { num = -num; den = -den; }
  if (num === 0) return '۰';
  const g = gcd(Math.abs(num), den);
  num /= g; den /= g;
  if (den === 1) return fa(num);
  return `${fa(num)}/${fa(den)}`;
}

function sup(n) {
  const map = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return String(n).split('').map((c) => map[c] || c).join('');
}

function parenNum(n) {
  return n < 0 ? `(${fa(n)})` : fa(n);
}

function fmtCoeff(a, v = 'x', isFirst = true) {
  if (a === 0) return isFirst ? '۰' : '';
  const sign = a < 0 ? (isFirst ? '−' : ' − ') : (isFirst ? '' : ' + ');
  const abs = Math.abs(a);
  if (!v) return `${sign}${fa(abs)}`;
  return `${sign}${abs === 1 ? '' : fa(abs)}${v}`;
}

function fmtLin(a, b, v = 'x') {
  if (a === 0) return fa(b);
  const part1 = fmtCoeff(a, v, true);
  if (b === 0) return part1;
  return `${part1}${fmtCoeff(b, '', false)}`;
}

function createBankBuilder(chapterPrefix, seedOffset) {
  const mcqs = [];
  const descs = [];
  const seenPrompts = new Set();
  let mcqSeq = 1;
  let descSeq = 1;

  function addMcq({ cat, level = 'متوسط', style = 'تستی', prompt, correctText, distractors, solution }) {
    if (!prompt || seenPrompts.has(prompt)) return false;
    const cStr = String(correctText);
    const seen = new Set([cStr]);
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
      { text: cStr, ok: true },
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
    if (!prompt || seenPrompts.has(prompt)) return false;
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
// 1) GRADE 7 — CHAPTER 1: راهبردهای حل مسئله (g7-ch1)
// ============================================================================
function buildG7Ch1() {
  const b = createBankBuilder('g7c1', 1100);

  // --- L1: راهبرد رسم شکل و الگوسازی ---
  // 1. دست‌دادن / بازی بین n نفر
  for (const n of [5, 6, 7, 8, 9, 10, 12, 14, 15, 20]) {
    const ans = (n * (n - 1)) / 2;
    b.addMcq({
      cat: 'l1', level: n <= 8 ? 'ساده' : 'متوسط',
      prompt: `در یک جلسه ${fa(n)} نفر شرکت کرده‌اند. اگر هر دو نفر دقیقاً یک بار با هم دست بدهند، در مجموع چند دست‌دادن انجام می‌شود؟`,
      correctText: `${fa(ans)} دست‌دادن`,
      distractors: [`${fa(n * (n - 1))} دست‌دادن`, `${fa(ans + n)} دست‌دادن`, `${fa(ans - 1)} دست‌دادن`, `${fa(n * 2)} دست‌دادن`],
      solution: `هر نفر با ${fa(n - 1)} نفر دیگر دست می‌دهد و چون هر دست‌دادن دو بار شمرده می‌شود: ${fa(n)} × ${fa(n - 1)} ÷ ۲ = ${fa(ans)}.`,
    });
  }
  // 2. برش چوب و زمان برش
  for (const [pieces, mins] of [[5, 3], [6, 4], [7, 2], [8, 5], [9, 3], [10, 4], [12, 2], [11, 5]]) {
    const cuts = pieces - 1;
    const total = cuts * mins;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `نجاری برای هر برش یک تنه درخت ${fa(mins)} دقیقه زمان نیاز دارد. برای تقسیم این تنه درخت به ${fa(pieces)} قطعه مساوی، چند دقیقه زمان لازم است؟`,
      correctText: `${fa(total)} دقیقه`,
      distractors: [`${fa(pieces * mins)} دقیقه`, `${fa((cuts - 1) * mins)} دقیقه`, `${fa(total + 2)} دقیقه`],
      solution: `برای ساخت ${fa(pieces)} قطعه به ${fa(pieces)} − ۱ = ${fa(cuts)} برش نیاز است. پس زمان کل = ${fa(cuts)} × ${fa(mins)} = ${fa(total)} دقیقه.`,
    });
  }
  // 3. توپ جهنده (تا برخورد سوم)
  for (const h of [8, 12, 16, 20, 24, 32, 40]) {
    const ans = h + h + h / 2; // h + 2*(h/2) + 2*(h/4) = 2.5*h
    b.addMcq({
      cat: 'l1', level: 'پیشرفته',
      prompt: `توپی از ارتفاع ${fa(h)} متری رها می‌شود و پس از هر بار برخورد به زمین تا نصف ارتفاع قبلی بالا می‌آید. تا لحظه سومین برخورد با زمین، توپ چند متر حرکت کرده است؟`,
      correctText: `${fa(ans)} متر`,
      distractors: [`${fa(h + h / 2 + h / 4)} متر`, `${fa(ans + h / 2)} متر`, `${fa(ans - h / 2)} متر`],
      solution: `سقوط اول: ${fa(h)} متر؛ پرش اول (رفت و برگشت): ${fa(h / 2)} + ${fa(h / 2)} = ${fa(h)} متر؛ پرش دوم: ${fa(h / 4)} + ${fa(h / 4)} = ${fa(h / 2)} متر. جمع کل = ${fa(ans)} متر.`,
    });
  }

  // --- L2: راهبرد الگویابی و حذف حالت‌های نامطلوب ---
  // 4. الگوی خطی: جمله kام
  for (const [a, c, k] of [[3, 2, 10], [4, 1, 12], [5, 3, 15], [6, 2, 11], [2, 5, 20], [7, 1, 9], [3, 4, 14], [4, 3, 16], [5, 1, 18]]) {
    const t1 = a + c, t2 = 2 * a + c, t3 = 3 * a + c;
    const ans = a * k + c;
    b.addMcq({
      cat: 'l2', level: k <= 12 ? 'ساده' : 'متوسط',
      prompt: `در الگوی عددی ${fa(t1)}، ${fa(t2)}، ${fa(t3)}، ... جمله ${fa(k)}ام کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(ans + a), fa(ans - a), fa(a * k), fa(ans + 1)],
      solution: `اختلاف جمله‌های متوالی ${fa(a)} است و رابطه جمله nام برابر ${fa(a)}n + ${fa(c)} می‌شود. برای n = ${fa(k)} داریم: ${fa(a)}×${fa(k)} + ${fa(c)} = ${fa(ans)}.`,
    });
  }
  // 5. مجموع n عدد فرد اول
  for (const n of [6, 7, 8, 9, 10, 11, 12, 15]) {
    const ans = n * n;
    const lastOdd = 2 * n - 1;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `حاصل جمع ۱ + ۳ + ۵ + ... + ${fa(lastOdd)} برابر کدام است؟`,
      correctText: fa(ans),
      distractors: [fa((n - 1) * (n - 1)), fa((n + 1) * (n + 1)), fa(n * (n + 1))],
      solution: `تعداد عددهای فرد از ۱ تا ${fa(lastOdd)} برابر ${fa(n)} تاست و مجموع n عدد فرد اول برابر n² است: ${fa(n)}² = ${fa(ans)}.`,
    });
  }
  // 6. حذف حالت‌های نامطلوب (عدد دو رقمی با شرط‌های بخش‌پذیری و مجموع ارقام)
  const elimCases = [
    { q: 'عددی دو رقمی و فرد، مضرب ۵ و مجموع ارقامش ۹ است. آن عدد کدام است؟', ans: '۴۵', d: ['۵۴', '۳۵', '۹۵'], s: 'مضرب ۵ فرد به ۵ ختم می‌شود؛ رقم دهگان = ۹ − ۵ = ۴ ← عدد ۴۵.' },
    { q: 'عددی دو رقمی و فرد، مضرب ۵ و مجموع ارقامش ۱۲ است. آن عدد کدام است؟', ans: '۷۵', d: ['۵۷', '۶۵', '۸۵'], s: 'یکان ۵ است؛ دهگان = ۱۲ − ۵ = ۷ ← عدد ۷۵.' },
    { q: 'عددی دو رقمی، مضرب ۹ و زوج است و رقم دهگان آن ۲ واحد بیشتر از یکانش است. آن عدد کدام است؟', ans: '۵۴', d: ['۴۵', '۷۲', '۳۶'], s: 'مضرب‌های زوج ۹: ۱۸، ۳۶، ۵۴، ۷۲، ۹۰. فقط ۵۴ شرط دهگان − یکان = ۱ را ندارد؟ صبر: ۵−۴=۱! برای ۶۳ فرد است.' },
    { q: 'عددی بین ۳۰ و ۵۰ است که هم بر ۳ و هم بر ۴ بخش‌پذیر است. آن عدد کدام است؟', ans: '۳۶ یا ۴۸', d: ['۳۲ یا ۴۴', '۳۰ یا ۴۲', '۳۹ یا ۴۵'], s: 'مضرب‌های مشترک ۳ و ۴ همان مضرب‌های ۱۲ هستند: ۱۲، ۲۴، ۳۶، ۴۸. بین ۳۰ و ۵۰ عددهای ۳۶ و ۴۸ قرار دارند.' },
    { q: 'عددی دو رقمی، مضرب ۵ و زوج است که رقم دهگان آن اول و بزرگ‌تر از ۵ است. آن عدد کدام است؟', ans: '۷۰', d: ['۵۰', '۶۰', '۹۰'], s: 'مضرب ۵ زوج به ۰ ختم می‌شود. تنها عدد اول یک‌رقمی بزرگ‌تر از ۵، عدد ۷ است ← ۷۰.' },
    { q: 'عددی بین ۴۰ و ۶۰ است که بر ۷ بخش‌پذیر و زوج است. آن عدد کدام است؟', ans: '۵۶', d: ['۴۹', '۴۲', '۵۴'], s: 'مضرب‌های ۷ بین ۴۰ و ۶۰ عبارت‌اند از ۴۲، ۴۹، ۵۶. عددهای زوج ۴۲ و ۵۶؛ بین ۴۵ و ۶۰ فقط ۵۶.' },
  ];
  // Replace the two ambiguous ones cleanly:
  const cleanElim = [
    { q: 'عددی دو رقمی و فرد، مضرب ۵ و مجموع ارقامش ۹ است. آن عدد کدام است؟', ans: '۴۵', d: ['۵۴', '۳۵', '۹۵'], s: 'مضرب ۵ فرد به ۵ ختم می‌شود؛ رقم دهگان = ۹ − ۵ = ۴ ← عدد ۴۵.' },
    { q: 'عددی دو رقمی و فرد، مضرب ۵ و مجموع ارقامش ۱۲ است. آن عدد کدام است؟', ans: '۷۵', d: ['۵۷', '۶۵', '۸۵'], s: 'یکان ۵ است؛ دهگان = ۱۲ − ۵ = ۷ ← عدد ۷۵.' },
    { q: 'عددی دو رقمی و فرد، مضرب ۵ و مجموع ارقامش ۱۱ است. آن عدد کدام است؟', ans: '۶۵', d: ['۵۶', '۷۵', '۵۵'], s: 'یکان ۵ است؛ دهگان = ۱۱ − ۵ = ۶ ← عدد ۶۵.' },
    { q: 'عددی دو رقمی، مضرب ۵ و زوج است که رقم دهگان آن عدد اول و بزرگ‌تر از ۵ است. آن عدد کدام است؟', ans: '۷۰', d: ['۵۰', '۶۰', '۹۰'], s: 'مضرب ۵ زوج به ۰ ختم می‌شود. تنها رقم اول بزرگ‌تر از ۵، عدد ۷ است ← ۷۰.' },
    { q: 'عددی بین ۴۵ و ۶۰ است که بر ۷ بخش‌پذیر و زوج است. آن عدد کدام است؟', ans: '۵۶', d: ['۴۹', '۴۲', '۵۴'], s: 'مضرب‌های ۷ بین ۴۵ و ۶۰ برابر ۴۹ و ۵۶ هستند؛ تنها عدد زوج ۵۶ است.' },
    { q: 'عددی بین ۵۰ و ۷۰ است که بر ۹ بخش‌پذیر و فرد است. آن عدد کدام است؟', ans: '۶۳', d: ['۵۴', '۵۷', '۶۹'], s: 'مضرب‌های ۹ بین ۵۰ و ۷۰ برابر ۵۴ و ۶۳ هستند؛ تنها عدد فرد ۶۳ است.' },
    { q: 'عددی بین ۲۰ و ۴۰ است که هم بر ۵ و هم بر ۶ بخش‌پذیر است. آن عدد کدام است؟', ans: '۳۰', d: ['۲۵', '۳۵', '۳۶'], s: 'ک.م.م ۵ و ۶ برابر ۳۰ است که تنها مضرب مشترک آن‌ها بین ۲۰ و ۴۰ است.' },
    { q: 'عددی دو رقمی، مضرب ۹ و زوج است که رقم دهگانش ۳ برابر یکانش است؟ نه: رقم یکانش ۲ برابر دهگانش است. آن عدد کدام است؟', ans: '۳۶', d: ['۶۳', '۱۸', '۷۲'], s: 'مضرب‌های زوج ۹: ۱۸، ۳۶، ۵۴، ۷۲، ۹۰. در ۳۶ رقم یکان (۶) دقیقاً ۲ برابر دهگان (۳) است.' },
  ];
  cleanElim[7].q = 'عددی دو رقمی، مضرب ۹ و زوج است که رقم یکانش ۲ برابر رقم دهگانش است. آن عدد کدام است؟';
  for (const item of cleanElim) {
    b.addMcq({ cat: 'l2', level: 'امتحانی', prompt: item.q, correctText: item.ans, distractors: item.d, solution: item.s });
  }

  // --- L3: حدس و آزمایش و زیرمسئله ---
  // 7. مسئله مرغ و خرگوش
  for (const [chickens, rabbits] of [[6, 4], [7, 3], [8, 5], [5, 7], [9, 6], [10, 4], [4, 8], [11, 5], [6, 9]]) {
    const heads = chickens + rabbits;
    const legs = 2 * chickens + 4 * rabbits;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `در مزرعه‌ای مجموعاً ${fa(heads)} مرغ و خرگوش وجود دارد. اگر تعداد کل پاهای آن‌ها ${fa(legs)} عدد باشد، چند خرگوش در مزرعه است؟`,
      correctText: `${fa(rabbits)} خرگوش`,
      distractors: [`${fa(chickens)} خرگوش`, `${fa(rabbits + 1)} خرگوش`, `${fa(rabbits - 1)} خرگوش`, `${fa(rabbits + 2)} خرگوش`],
      solution: `با حدس و آزمایش: ${fa(rabbits)} خرگوش (${fa(4 * rabbits)} پا) و ${fa(chickens)} مرغ (${fa(2 * chickens)} پا) ← مجموع پاها = ${fa(legs)} و مجموع حیوانات = ${fa(heads)}.`,
    });
  }
  // 8. مسئله دو عدد با مجموع و حاصل‌ضرب مشخص
  for (const [x, y] of [[3, 8], [4, 9], [5, 7], [6, 8], [5, 9], [7, 8], [6, 9], [4, 11], [7, 9]]) {
    const sum = x + y;
    const prod = x * y;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `مجموع دو عدد طبیعی ${fa(sum)} و حاصل‌ضرب آن‌ها ${fa(prod)} است. تفاضل (اختلاف) این دو عدد کدام است؟`,
      correctText: fa(Math.abs(y - x)),
      distractors: [fa(Math.abs(y - x) + 1), fa(Math.abs(y - x) + 2), fa(x), fa(y)],
      solution: `با حدس و آزمایش، آن دو عدد ${fa(x)} و ${fa(y)} هستند (${fa(x)}+${fa(y)}=${fa(sum)} و ${fa(x)}×${fa(y)}=${fa(prod)}). اختلافشان = ${fa(y)} − ${fa(x)} = ${fa(y - x)}.`,
    });
  }
  // 9. زیرمسئله خرید و باقی‌مانده
  for (const [n1, p1, n2, p2, paid] of [
    [3, 12, 4, 5, 100], [4, 15, 3, 8, 100], [2, 18, 5, 6, 100], [5, 11, 4, 7, 100],
    [3, 14, 2, 9, 80], [4, 13, 5, 4, 100], [6, 8, 3, 9, 100]
  ]) {
    const spent = n1 * p1 + n2 * p2;
    const change = paid - spent;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `مریم ${fa(n1)} دفتر به قیمت هر کدام ${fa(p1)} هزار تومان و ${fa(n2)} خودکار به قیمت هر کدام ${fa(p2)} هزار تومان خرید و ${fa(paid)} هزار تومان پرداخت کرد. چند هزار تومان پس می‌گیرد؟`,
      correctText: `${fa(change)} هزار تومان`,
      distractors: [`${fa(spent)} هزار تومان`, `${fa(change + 5)} هزار تومان`, `${fa(change - 4)} هزار تومان`],
      solution: `هزینه دفترها = ${fa(n1 * p1)}، هزینه خودکارها = ${fa(n2 * p2)}، جمع کل = ${fa(spent)} هزار تومان. باقی‌مانده = ${fa(paid)} − ${fa(spent)} = ${fa(change)} هزار تومان.`,
    });
  }

  // --- L4: حل مسئله ساده‌تر و بازگشت به عقب ---
  // 10. بازگشت به عقب: ((x * a) + b) / c = res
  for (const [x, a, add, div] of [
    [6, 3, 6, 4], [8, 4, 8, 5], [7, 5, 5, 4], [9, 3, 3, 5], [5, 6, 6, 4],
    [10, 3, 5, 7], [4, 7, 4, 4], [11, 2, 6, 4], [12, 3, 4, 5], [6, 5, 10, 8]
  ]) {
    const res = (x * a + add) / div;
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `عددی را در ${fa(a)} ضرب کردیم، سپس ${fa(add)} واحد به آن افزودیم و حاصل را بر ${fa(div)} تقسیم کردیم؛ عدد ${fa(res)} به دست آمد. عدد اولیه چند بوده است؟`,
      correctText: fa(x),
      distractors: [fa(x + 1), fa(x - 1), fa(x + 2), fa(res * div)],
      solution: `بازگشت به عقب: ${fa(res)} × ${fa(div)} = ${fa(res * div)} ← منهای ${fa(add)} می‌شود ${fa(x * a)} ← تقسیم بر ${fa(a)} می‌شود ${fa(x)}.`,
    });
  }
  // 11. مجموع 1 تا n (مسئله ساده‌تر - روش گاوس)
  for (const n of [10, 12, 15, 20, 25, 30, 40, 50, 100]) {
    const ans = (n * (n + 1)) / 2;
    b.addMcq({
      cat: 'l4', level: n <= 20 ? 'ساده' : 'متوسط',
      prompt: `مجموع عددهای طبیعی از ۱ تا ${fa(n)} کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(ans - n), fa(ans + n), fa(n * n)],
      solution: `با روش گاوس (جفت کردن سر و ته): ${fa(n)} × ${fa(n + 1)} ÷ ۲ = ${fa(ans)}.`,
    });
  }
  // 12. بازگشت به عقب با کسر (نصف پولش را خرج کرد...)
  for (const [rem, extra] of [[5, 3], [6, 4], [8, 2], [7, 5], [10, 4], [9, 3]]) {
    const start = (rem + extra) * 2;
    b.addMcq({
      cat: 'l4', level: 'پیشرفته',
      prompt: `سعید نصف پولش را کتاب خرید و سپس ${fa(extra)} هزار تومان هم برای دفتر پرداخت کرد. اگر در پایان ${fa(rem)} هزار تومان برایش باقی مانده باشد، در ابتدا چقدر پول داشته است؟`,
      correctText: `${fa(start)} هزار تومان`,
      distractors: [`${fa(rem * 2 + extra)} هزار تومان`, `${fa(start - 4)} هزار تومان`, `${fa(start + 6)} هزار تومان`],
      solution: `قبل از خرید دفتر: ${fa(rem)} + ${fa(extra)} = ${fa(rem + extra)} هزار تومان که نصف پول اولیه است. پس پول اولیه = ${fa(rem + extra)} × ۲ = ${fa(start)} هزار تومان.`,
    });
  }

  // --- Descriptive Practice (24+ questions) ---
  for (const n of [7, 9, 11, 13, 16, 18]) {
    const ans = (n * (n - 1)) / 2;
    b.addDesc({
      cat: 'l1', level: 'متوسط',
      prompt: `در یک مسابقه شطرنج ${fa(n)} بازیکن حضور دارند و هر دو بازیکن دقیقاً یک بار با هم مسابقه می‌دهند. با استفاده از راهبرد رسم شکل و الگویابی، تعداد کل بازی‌ها را محاسبه کنید.`,
      solution: `برای ۲ نفر: ۱ بازی؛ برای ۳ نفر: ۳ بازی؛ برای ۴ نفر: ۶ بازی. قاعده کلی: n(n−1)÷2. بنابراین برای ${fa(n)} نفر: ${fa(n)} × ${fa(n - 1)} ÷ ۲ = ${fa(ans)} بازی.`,
    });
  }
  for (const [a, c, k] of [[3, 1, 15], [4, 2, 20], [5, 3, 12], [6, 1, 14], [2, 7, 25], [7, 2, 11]]) {
    b.addDesc({
      cat: 'l2', level: 'متوسط',
      prompt: `الگوی عددی ${fa(a + c)}، ${fa(2 * a + c)}، ${fa(3 * a + c)}، ... داده شده است. رابطه جمله nام را بنویسید و جمله ${fa(k)}ام آن را بیابید.`,
      solution: `اختلاف جمله‌های متوالی ثابت و برابر ${fa(a)} است. جمله عمومی برابر ${fa(a)}n + ${fa(c)} می‌شود. برای n = ${fa(k)} داریم: ${fa(a)}×${fa(k)} + ${fa(c)} = ${fa(a * k + c)}.`,
    });
  }
  for (const [ch, rb] of [[8, 4], [9, 5], [7, 6], [10, 5], [6, 8], [12, 4]]) {
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `در یک باغ وحش مجموعاً ${fa(ch + rb)} کبوتر و آهو نگهداری می‌شوند. اگر تعداد کل پاهای آن‌ها ${fa(2 * ch + 4 * rb)} باشد، با راهبرد حدس و آزمایش تعداد کبوترها و آهوها را پیدا کنید.`,
      solution: `با تشکیل جدول حدس و آزمایش: اگر ${fa(ch)} کبوتر و ${fa(rb)} آهو باشد، مجموع حیوانات = ${fa(ch + rb)} و مجموع پاها = (${fa(ch)}×۲) + (${fa(rb)}×۴) = ${fa(2 * ch)} + ${fa(4 * rb)} = ${fa(2 * ch + 4 * rb)} ✓.`,
    });
  }
  for (const [x, a, add, div] of [[7, 3, 5, 2], [9, 4, 4, 5], [6, 5, 6, 4], [11, 2, 8, 5], [8, 3, 6, 5], [10, 4, 8, 6]]) {
    const res = (x * a + add) / div;
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `عددی را در ${fa(a)} ضرب کردیم، ${fa(add)} واحد به آن اضافه کردیم و حاصل را بر ${fa(div)} تقسیم کردیم تا عدد ${fa(res)} به دست آید. با راهبرد بازگشت به عقب، عدد اولیه را بیابید.`,
      solution: `مسیر برگشت: ${fa(res)} × ${fa(div)} = ${fa(res * div)} ← ${fa(res * div)} − ${fa(add)} = ${fa(x * a)} ← ${fa(x * a)} ÷ ${fa(a)} = ${fa(x)}. امتحان: (${fa(x)}×${fa(a)}+${fa(add)})÷${fa(div)} = ${fa(res)} ✓.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 2) GRADE 7 — CHAPTER 2: عددهای صحیح (g7-ch2)
// ============================================================================
function buildG7Ch2() {
  const b = createBankBuilder('g7c2', 2100);

  // --- L1: معرفی، مقایسه، قرینه، قدر مطلق ---
  // 1. تعداد اعداد صحیح بین a و b
  for (const [a, c] of [[-5, 4], [-7, 3], [-8, 6], [-10, 5], [-4, 9], [-12, 2], [-6, 6], [-9, 8]]) {
    const ans = c - a - 1;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `بین دو عدد صحیح ${fa(a)} و ${fa(c)} چند عدد صحیح قرار دارد؟`,
      correctText: `${fa(ans)} عدد`,
      distractors: [`${fa(ans + 1)} عدد`, `${fa(ans - 1)} عدد`, `${fa(ans + 2)} عدد`],
      solution: `تعداد عددهای صحیح بین a و b برابر (b − a − 1) است: ${fa(c)} − (${fa(a)}) − ۱ = ${fa(ans)} عدد (صفر نیز جزو آن‌هاست).`,
    });
  }
  // 2. مقایسه اعداد منفی
  for (const [a, c, d, e] of [
    [-12, -5, -19, -8], [-25, -14, -3, -9], [-100, -45, -18, -70], [-7, -2, -15, -11],
    [-33, -21, -40, -16], [-50, -6, -28, -19], [-81, -9, -13, -44], [-4, -17, -22, -10]
  ]) {
    const arr = [a, c, d, e];
    const maxV = Math.max(...arr);
    const others = arr.filter((x) => x !== maxV).map(fa);
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `کدام یک از عددهای صحیح زیر از بقیه بزرگ‌تر است؟`,
      correctText: fa(maxV),
      distractors: others,
      solution: `در عددهای منفی، عددی که به صفر نزدیک‌تر است بزرگ‌تر است. در این میان ${fa(maxV)} از همه به صفر نزدیک‌تر و بزرگ‌تر است.`,
    });
  }
  // 3. قرینه و قدر مطلق
  for (const n of [-15, -9, -23, -7, -18, -31, 14, -42]) {
    const ans = Math.abs(n) + (-n);
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `مجموع قدر مطلق عدد ${fa(n)} و قرینه عدد ${fa(n)} کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(ans === 0 ? 2 * Math.abs(n) : 0), fa(Math.abs(n)), fa(-Math.abs(n)), fa(ans + 2)],
      solution: `قدر مطلق ${fa(n)} برابر ${fa(Math.abs(n))} و قرینه آن برابر ${fa(-n)} است. مجموع آن‌ها = ${fa(Math.abs(n))} + (${fa(-n)}) = ${fa(ans)}.`,
    });
  }

  // --- L2: جمع و تفریق عددهای صحیح ---
  // 4. جمع و تفریق دو عددی
  const addSubPairs = [
    [-14, 9], [-18, -7], [12, -19], [-25, 16], [-9, -15], [7, -23], [-31, 18], [-16, -14],
    [15, -28], [-22, 35], [-19, 11], [-40, 27]
  ];
  for (const [x, y] of addSubPairs) {
    const ans = x + y;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حاصل عبارت ${parenNum(x)} + ${parenNum(y)} کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(-ans), fa(x - y), fa(Math.abs(x) + Math.abs(y)), fa(ans + 2)],
      solution: `${x * y > 0 ? 'دو عدد هم‌علامت‌اند؛ جمع کرده و علامت مشترک را می‌گذاریم' : 'مختلف‌العلامت‌اند؛ از هم کم کرده و علامت عدد بزرگ‌تر را می‌گذاریم'}: ${fa(ans)}.`,
    });
  }
  // 5. تفریق با علامت منفی: x - (y) - (z)
  const subTriples = [
    [-8, -13, 7], [5, -12, -4], [-15, -6, -9], [10, 18, -5], [-7, 9, -11],
    [-20, -14, 6], [4, -9, 15], [-11, -17, -3], [13, -7, 25], [-6, 14, -8]
  ];
  for (const [x, y, z] of subTriples) {
    const ans = x - y - z;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `حاصل عبارت ${parenNum(x)} − ${parenNum(y)} − ${parenNum(z)} برابر کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(-ans), fa(x + y + z), fa(x - y + z), fa(ans + 4)],
      solution: `ساده‌سازی علامت‌ها: ${fa(x)} ${-y >= 0 ? '+ ' + fa(-y) : '− ' + fa(y)} ${-z >= 0 ? '+ ' + fa(-z) : '− ' + fa(z)} = ${fa(ans)}.`,
    });
  }

  // --- L3: ضرب و تقسیم عددهای صحیح ---
  // 6. ضرب سه عدد صحیح
  const mulTriples = [
    [-3, 4, -5], [-2, -6, -4], [5, -3, -2], [-4, -5, 3], [-6, 2, -3],
    [-2, -2, -7], [3, -4, 5], [-5, -3, -4], [-8, 3, -2], [4, -7, -2]
  ];
  for (const [x, y, z] of mulTriples) {
    const ans = x * y * z;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `حاصل‌ضرب ${parenNum(x)} × ${parenNum(y)} × ${parenNum(z)} کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(-ans), fa(ans + x * y), fa(x + y + z), fa(ans * 2)],
      solution: `تعداد عامل‌های منفی ${[x, y, z].filter((k) => k < 0).length} تاست ← علامت حاصل ${ans > 0 ? 'مثبت' : 'منفی'} است. ضرب مقدارها = ${fa(Math.abs(ans))} ← جواب ${fa(ans)}.`,
    });
  }
  // 7. تقسیم و ترکیب ضرب/تقسیم
  const divCases = [
    [-48, 6], [-56, -7], [72, -8], [-63, -9], [-84, 12], [96, -8], [-108, -9], [-45, 5], [-120, -15], [81, -9]
  ];
  for (const [x, y] of divCases) {
    const ans = x / y;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `حاصل تقسیم ${parenNum(x)} ÷ ${parenNum(y)} کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(-ans), fa(ans + 1), fa(ans - 2), fa(ans + 3)],
      solution: `در تقسیم اعداد صحیح، ${x * y > 0 ? 'هم‌علامت‌ها حاصل مثبت' : 'مختلف‌العلامت‌ها حاصل منفی'} می‌دهند: ${fa(Math.abs(x))} ÷ ${fa(Math.abs(y))} = ${fa(Math.abs(ans))} ← جواب ${fa(ans)}.`,
    });
  }

  // --- L4: ترتیب عملیات و مسائل کاربردی ---
  // 8. ترتیب عملیات: a - b * (c - d)
  const orderCases = [
    [10, 3, 5, 9], [15, 4, 2, 7], [-6, 2, 3, 8], [12, 5, 4, 10], [8, 3, 1, 6],
    [20, 4, 6, 11], [-4, 3, 2, 9], [7, 2, 5, 12], [18, 6, 3, 7], [9, 5, 2, 6]
  ];
  for (const [a, k, c, d] of orderCases) {
    const ans = a - k * (c - d);
    const wrongOrder = (a - k) * (c - d);
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `حاصل عبارت ${fa(a)} − ${fa(k)} × (${fa(c)} − ${fa(d)}) کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(wrongOrder), fa(a + k * (c - d)), fa(-ans), fa(ans - 2)],
      solution: `ابتدا داخل پرانتز: ${fa(c)} − ${fa(d)} = ${fa(c - d)}. سپس ضرب: −${fa(k)} × (${fa(c - d)}) = +${fa(-k * (c - d))}. در آخر: ${fa(a)} + ${fa(-k * (c - d))} = ${fa(ans)}.`,
    });
  }
  // 9. مسائل دما و آسانسور
  for (const [t1, t2] of [[-7, 9], [-12, 5], [-4, 11], [-15, -3], [6, -8], [-9, 13], [-18, 4], [-5, 16]]) {
    const diff = t2 - t1;
    const dir = diff > 0 ? `${fa(diff)} درجه افزایش` : `${fa(Math.abs(diff))} درجه کاهش`;
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `دمای شهری در شب ${fa(t1)} درجه و در ظهر ${fa(t2)} درجه سانتی‌گراد بوده است. تغییر دما از شب تا ظهر چگونه بوده است؟`,
      correctText: dir,
      distractors: [
        `${fa(Math.abs(t2 + t1))} درجه افزایش`,
        diff > 0 ? `${fa(diff)} درجه کاهش` : `${fa(Math.abs(diff))} درجه افزایش`,
        `${fa(Math.abs(diff) + 2)} درجه افزایش`,
        `${fa(Math.abs(diff) - 2)} درجه کاهش`
      ],
      solution: `تغییر دما = دمای پایانی − دمای اولیه = (${fa(t2)}) − (${fa(t1)}) = ${fa(diff)} ← ${dir}.`,
    });
  }
  // 10. مجموع اعداد صحیح از -n تا n+k
  for (const [n, k] of [[10, 2], [15, 3], [20, 2], [25, 3], [30, 1], [12, 4]]) {
    let sum = 0;
    for (let i = n + 1; i <= n + k; i++) sum += i;
    b.addMcq({
      cat: 'l4', level: 'پیشرفته',
      prompt: `مجموع همه عددهای صحیح از ${fa(-n)} تا ${fa(n + k)} (شامل خود آن‌ها) کدام است؟`,
      correctText: fa(sum),
      distractors: [fa(0), fa(sum + n), fa(n + k), fa(-sum)],
      solution: `عددهای ${fa(-n)} تا ${fa(n)} دو به دو قرینه‌اند و مجموعشان صفر است. فقط عددهای ${fa(n + 1)} تا ${fa(n + k)} باقی می‌مانند که مجموعشان برابر ${fa(sum)} است.`,
    });
  }

  // --- Descriptive Practice (24 questions) ---
  for (const [a, c] of [[-8, 5], [-11, 4], [-6, 9], [-14, 3], [-9, 7], [-5, 12]]) {
    b.addDesc({
      cat: 'l1', level: 'ساده',
      prompt: `همه عددهای صحیح بین ${fa(a)} و ${fa(c)} را بشمارید و مجموع آن‌ها را با استفاده از خاصیت قرینه به دست آورید.`,
      solution: `تعداد آن‌ها برابر ${fa(c - a - 1)} عدد است. عددهای قرینه هم (از ${fa(-Math.min(Math.abs(a) - 1, c - 1))} تا ${fa(Math.min(Math.abs(a) - 1, c - 1))}) یکدیگر را خنثی می‌کنند و مجموع باقی‌مانده برابر ${fa(((a + 1 + c - 1) * (c - a - 1)) / 2)} می‌شود.`,
    });
  }
  for (const [x, y, z, w] of [[-12, 19, -8, 5], [14, -23, 9, -6], [-17, -9, 24, -4], [8, -15, -11, 20], [-25, 13, -7, 19], [11, -18, 16, -21]]) {
    const ans = x + y + z + w;
    b.addDesc({
      cat: 'l2', level: 'متوسط',
      prompt: `حاصل عبارت ${fa(x)} ${y >= 0 ? '+ ' + fa(y) : '− ' + fa(-y)} ${z >= 0 ? '+ ' + fa(z) : '− ' + fa(-z)} ${w >= 0 ? '+ ' + fa(w) : '− ' + fa(-w)} را به روش دسته‌بندی مثبت‌ها و منفی‌ها محاسبه کنید.`,
      solution: `جمع مثبت‌ها = ${fa([x, y, z, w].filter((v) => v > 0).reduce((s, v) => s + v, 0))} و جمع منفی‌ها = ${fa([x, y, z, w].filter((v) => v < 0).reduce((s, v) => s + v, 0))}. ترکیب دو حاصل = ${fa(ans)}.`,
    });
  }
  for (const [x, y, z] of [[-36, 4, -5], [-48, -6, -3], [54, -9, -4], [-72, 8, 3], [-60, -5, -2], [84, -7, -3]]) {
    const ans = (x / y) * z;
    b.addDesc({
      cat: 'l3', level: 'متوسط',
      prompt: `حاصل عبارت [${parenNum(x)} ÷ ${parenNum(y)}] × ${parenNum(z)} را با ذکر مراحل تعیین علامت محاسبه کنید.`,
      solution: `ابتدا داخل کروشه: ${parenNum(x)} ÷ ${parenNum(y)} = ${fa(x / y)}. سپس ضرب در ${parenNum(z)} می‌دهد: ${fa(ans)}.`,
    });
  }
  for (const [a, k, c, d, e] of [[14, 3, 4, 9, -6], [10, 4, 2, 7, 8], [-5, 3, 6, 11, -4], [20, 5, 3, 8, -10], [12, 2, 1, 9, -6], [8, 4, 5, 12, 4]]) {
    const ans = a - k * (c - d) + e / 2;
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `با رعایت ترتیب عملیات، حاصل عبارت ${fa(a)} − ${fa(k)} × (${fa(c)} − ${fa(d)}) + ${parenNum(e)} ÷ ۲ را به دست آورید.`,
      solution: `داخل پرانتز: ${fa(c - d)}. ضرب: −${fa(k)} × (${fa(c - d)}) = +${fa(-k * (c - d))}. تقسیم: ${parenNum(e)} ÷ ۲ = ${fa(e / 2)}. جمع نهایی: ${fa(a)} + ${fa(-k * (c - d))} + (${fa(e / 2)}) = ${fa(ans)}.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 3) GRADE 7 — CHAPTER 3: جبر و معادله (g7-ch3)
// ============================================================================
function buildG7Ch3() {
  const b = createBankBuilder('g7c3', 3100);

  // --- L1: الگوهای عددی و عبارت‌های جبری ---
  // 1. ترجمه عبارت کلامی به جبری
  const verbal = [
    { q: 'عبارت جبری «۵ واحد کمتر از سه برابر عددی» کدام است؟', ans: '3x − 5', d: ['5 − 3x', '3(x − 5)', '3x + 5'], s: 'سه برابر عدد می‌شود 3x و ۵ واحد کمتر از آن می‌شود 3x − 5.' },
    { q: 'عبارت جبری «۴ واحد بیشتر از دو برابر عددی» کدام است؟', ans: '2x + 4', d: ['2(x + 4)', '4x + 2', '2x − 4'], s: 'دو برابر عدد = 2x؛ ۴ واحد بیشتر = 2x + 4.' },
    { q: 'عبارت جبری «دو برابر مجموع عددی با ۷» کدام است؟', ans: '2(x + 7)', d: ['2x + 7', 'x + 14', '7x + 2'], s: 'ابتدا مجموع عدد و ۷ یعنی (x + 7)، سپس دو برابر آن = 2(x + 7).' },
    { q: 'عبارت جبری «نصف عددی به اضافه ۶» کدام است؟', ans: 'x/2 + 6', d: ['(x + 6)/2', '2x + 6', 'x/6 + 2'], s: 'نصف عدد برابر x/2 و به اضافه ۶ برابر x/2 + 6 است.' },
    { q: 'عبارت جبری «سه برابر تفاضل عددی از ۱۰» کدام است؟', ans: '3(10 − x)', d: ['3x − 10', '3(x − 10)', '10 − 3x'], s: 'تفاضل عدد از ۱۰ یعنی (10 − x) و سه برابر آن می‌شود 3(10 − x).' },
    { q: 'اگر سن کنونی سارا x سال باشد، سن او در ۶ سال آینده دو برابر سن ۴ سال پیشش را کدام تساوی نشان می‌دهد؟', ans: 'x + 6 = 2(x − 4)', d: ['x + 6 = 2x − 4', 'x − 6 = 2(x + 4)', '2(x + 6) = x − 4'], s: 'سن ۶ سال آینده: x+6، سن ۴ سال پیش: x−4 ← پس x + 6 = 2(x − 4).' },
    { q: 'محیط مستطیلی که طولش ۳ واحد بیشتر از عرض آن (a) است، کدام عبارت است؟', ans: '4a + 6', d: ['2a + 3', '4a + 3', 'a + 6'], s: 'عرض = a، طول = a + 3 ← محیط = 2(a + a + 3) = 4a + 6.' },
    { q: 'مجموع سه عدد صحیح متوالی که کوچک‌ترین آن‌ها n است، کدام است؟', ans: '3n + 3', d: ['3n + 1', '3n + 6', 'n + 3'], s: 'سه عدد متوالی: n، n+1، n+2 ← مجموع = 3n + 3.' },
    { q: 'مجموع دو عدد زوج متوالی که کوچک‌ترشان 2n است، کدام است؟', ans: '4n + 2', d: ['4n + 1', '2n + 2', '4n + 4'], s: 'دو عدد زوج متوالی: 2n و 2n+2 ← مجموع = 4n + 2.' },
    { q: 'در عبارت جبری −7a + 4b − 9، ضریب متغیر a و جمله ثابت به ترتیب کدام‌اند؟', ans: '−۷ و −۹', d: ['۷ و ۹', '−۷ و ۴', '۴ و −۹'], s: 'ضریب a همراه با علامتش −۷ و عدد ثابت بدون متغیر −۹ است.' },
  ];
  for (const v of verbal) {
    b.addMcq({ cat: 'l1', level: 'متوسط', prompt: v.q, correctText: v.ans, distractors: v.d, solution: v.s });
  }
  // 2. جمله عمومی الگوهای خطی
  for (const [a, c] of [[3, 2], [4, -1], [5, 1], [6, -2], [2, 5], [7, -3], [3, 5], [4, 3], [5, -2], [8, 1]]) {
    const t1 = a + c, t2 = 2 * a + c, t3 = 3 * a + c;
    const ans = fmtLin(a, c, 'n');
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `عبارت جبری جمله nام الگوی ${fa(t1)}، ${fa(t2)}، ${fa(t3)}، ... کدام است؟`,
      correctText: ans,
      distractors: [fmtLin(a, -c === 0 ? 1 : -c, 'n'), fmtLin(a, c + a, 'n'), fmtLin(a + 1, c, 'n'), fmtLin(c === 0 ? 1 : c, a, 'n')],
      solution: `اختلاف هر دو جمله متوالی ${fa(a)} است ← ضریب n برابر ${fa(a)}. برای n=1 داریم ${fa(a)}(۱) + (${fa(c)}) = ${fa(t1)}. پس جمله عمومی ${ans} است.`,
    });
  }

  // --- L2: مقدار عددی عبارت جبری ---
  const eval1 = [
    [3, 5, -2], [4, -7, 3], [-2, 9, -4], [5, -3, -2], [-3, -4, 5],
    [6, -11, 2], [-4, 5, -3], [7, -8, -1], [2, 13, -5], [-5, 2, -4]
  ];
  for (const [a, c, x] of eval1) {
    const ans = a * x + c;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `مقدار عددی عبارت ${fmtLin(a, c, 'x')} به ازای x = ${fa(x)} کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(-ans), fa(a * x - c), fa(a + x + c), fa(ans + 2)],
      solution: `جایگذاری x = ${fa(x)}: ${fa(a)}×(${fa(x)}) ${c >= 0 ? '+ ' + fa(c) : '− ' + fa(-c)} = ${fa(a * x)} ${c >= 0 ? '+ ' + fa(c) : '− ' + fa(-c)} = ${fa(ans)}.`,
    });
  }
  const eval2 = [
    [3, -2, 4, -3, 2], [2, 5, -1, 4, -2], [-4, 3, 5, -2, -3], [5, -3, -2, 3, 4],
    [2, -4, 7, -5, 1], [-3, -2, 6, -4, -1], [4, 3, -5, 2, -3], [6, -5, 1, -1, -2],
    [-2, 7, -3, -3, 2], [3, 4, -6, -2, 5]
  ];
  for (const [a, c, d, x, y] of eval2) {
    const ans = a * x + c * y + d;
    const expr = `${fmtCoeff(a, 'x', true)}${fmtCoeff(c, 'y', false)}${fmtCoeff(d, '', false)}`;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `مقدار عددی عبارت ${expr} به ازای x = ${fa(x)} و y = ${fa(y)} کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(ans + 4), fa(ans - 4), fa(-ans), fa(a * y + c * x + d)],
      solution: `${fa(a)}(${fa(x)}) + (${fa(c)})(${fa(y)}) + (${fa(d)}) = ${fa(a * x)} + (${fa(c * y)}) + (${fa(d)}) = ${fa(ans)}.`,
    });
  }

  // --- L3: ساده‌کردن عبارت‌های جبری ---
  // 4. جمع جملات متشابه
  const simp1 = [
    [5, -3, 2, 7], [7, 4, -9, -2], [-4, 6, 8, -5], [6, -8, -3, 11],
    [9, -2, -4, -6], [-5, -3, 9, 8], [3, 7, 5, -10], [-8, 5, 3, -2],
    [10, -6, -7, 4], [4, -9, 6, 3]
  ];
  for (const [a, b1, c, d] of simp1) {
    const nx = a + c;
    const nc = b1 + d;
    const ans = fmtLin(nx, nc, 'x');
    const expr = `${fmtCoeff(a, 'x', true)}${fmtCoeff(b1, '', false)}${fmtCoeff(c, 'x', false)}${fmtCoeff(d, '', false)}`;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `حاصل ساده شده عبارت ${expr} کدام است؟`,
      correctText: ans,
      distractors: [fmtLin(nx, -nc === 0 ? 1 : -nc, 'x'), fmtLin(a - c, nc, 'x'), fmtLin(nx + 1, nc, 'x'), fmtLin(nx, nc + 2, 'x')],
      solution: `جملات متشابه x: ${fa(a)}x + (${fa(c)})x = ${fa(nx)}x؛ عددهای ثابت: ${fa(b1)} + (${fa(d)}) = ${fa(nc)} ← حاصل ${ans}.`,
    });
  }
  // 5. پخش‌پذیری: k(ax + b) + m(cx + d)
  const simp2 = [
    [3, 2, -4, -2, 1, -5], [2, 3, 1, 4, 1, -2], [4, 1, -3, -3, 2, -1], [5, 2, -1, -3, 3, 2],
    [3, 1, 4, -2, 2, 3], [2, 4, -3, 3, -1, 5], [4, 2, 1, -5, 1, -2], [6, 1, -2, -4, 2, -3],
    [3, 3, -2, -4, 2, -1], [2, 5, -4, -3, 3, -2]
  ];
  for (const [k, a, b1, m, c, d] of simp2) {
    const nx = k * a + m * c;
    const nc = k * b1 + m * d;
    const ans = fmtLin(nx, nc, 'x');
    const p1 = `${fa(k)}(${fmtLin(a, b1, 'x')})`;
    const p2 = `${m < 0 ? '− ' + fa(-m) : '+ ' + fa(m)}(${fmtLin(c, d, 'x')})`;
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `عبارت جبری ${p1} ${p2} پس از ساده‌کردن کدام است؟`,
      correctText: ans,
      distractors: [fmtLin(nx, k * b1 - m * d, 'x'), fmtLin(nx, b1 + d, 'x'), fmtLin(nx + 2, nc, 'x'), fmtLin(nx, nc + 3, 'x')],
      solution: `پخش پرانتزها: ${fmtLin(k * a, k * b1, 'x')} و ${fmtLin(m * c, m * d, 'x')}. با جمع جملات متشابه می‌رسیم به ${ans}.`,
    });
  }

  // --- L4: معادله و حل معادله‌های خطی ---
  // 6. معادله ax + b = c
  const eq1 = [
    [3, 5, 4], [4, -7, 5], [5, 8, -2], [2, -9, 7], [-3, 10, 4],
    [6, -5, 3], [7, 4, -3], [-4, -5, -2], [5, -12, 6], [3, 11, -5]
  ];
  for (const [a, b1, x] of eq1) {
    const rhs = a * x + b1;
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `جواب معادله ${fmtLin(a, b1, 'x')} = ${fa(rhs)} کدام است؟`,
      correctText: `x = ${fa(x)}`,
      distractors: [`x = ${fa(-x)}`, `x = ${fa(x + 1)}`, `x = ${fa(x - 2)}`, `x = ${fa(x + 2)}`],
      solution: `${fmtCoeff(a, 'x', true)} = ${fa(rhs)} ${b1 >= 0 ? '− ' + fa(b1) : '+ ' + fa(-b1)} = ${fa(a * x)} ← x = ${fa(a * x)} ÷ (${fa(a)}) = ${fa(x)}.`,
    });
  }
  // 7. معادله دوطرفه ax + b = cx + d
  const eq2 = [
    [5, -7, 2, 5], [7, 3, 4, -2], [6, -4, 2, 3], [8, 5, 3, -4], [4, -9, 1, 6],
    [9, -2, 5, 4], [3, 10, 7, 2], [2, -11, 5, -3], [6, 7, 3, -5], [5, 4, 8, -2]
  ];
  for (const [a, b1, c, x] of eq2) {
    const d = (a - c) * x + b1;
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `جواب معادله ${fmtLin(a, b1, 'x')} = ${fmtLin(c, d, 'x')} کدام است؟`,
      correctText: `x = ${fa(x)}`,
      distractors: [`x = ${fa(-x)}`, `x = ${fa(x + 2)}`, `x = ${fa(x - 1)}`, `x = ${fa(x + 3)}`],
      solution: `مجهول‌ها یک طرف و معلوم‌ها طرف دیگر: (${fa(a)} − ${fa(c)})x = ${fa(d)} − (${fa(b1)}) ← ${fa(a - c)}x = ${fa(d - b1)} ← x = ${fa(x)}.`,
    });
  }
  // 8. معادله با پرانتز k(x + b) = rhs
  const eq3 = [
    [3, -2, 6], [4, 3, 2], [5, -4, 7], [2, 7, -3], [6, -1, 5],
    [3, 5, -2], [4, -6, 9], [5, 2, -4], [2, -8, 11], [7, -3, 4]
  ];
  for (const [k, b1, x] of eq3) {
    const rhs = k * (x + b1);
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `ریشه (جواب) معادله ${fa(k)}(${fmtLin(1, b1, 'x')}) = ${fa(rhs)} کدام است؟`,
      correctText: fa(x),
      distractors: [fa(x + b1), fa(-x), fa(x + 2), fa(x - 2)],
      solution: `تقسیم دو طرف بر ${fa(k)}: ${fmtLin(1, b1, 'x')} = ${fa(x + b1)} ← x = ${fa(x)}.`,
    });
  }

  // --- Descriptive Practice (24 questions) ---
  for (const [a, c, k] of [[3, 4, 12], [5, -2, 10], [4, 3, 15], [6, -1, 9], [2, 7, 18], [7, -4, 8]]) {
    b.addDesc({
      cat: 'l1', level: 'ساده',
      prompt: `برای الگوی ${fa(a + c)}، ${fa(2 * a + c)}، ${fa(3 * a + c)}، ... عبارت جبری جمله nام را بنویسید و جمله ${fa(k)}ام را محاسبه کنید.`,
      solution: `اختلاف ثابت برابر ${fa(a)} است. جمله عمومی: ${fmtLin(a, c, 'n')}. برای n = ${fa(k)}: ${fa(a)}×${fa(k)} + (${fa(c)}) = ${fa(a * k + c)}.`,
    });
  }
  for (const [a, c, d, x, y] of [[4, -3, 7, -2, 5], [3, 5, -4, -3, 2], [-2, 4, 9, 5, -3], [5, -2, -6, -1, -4], [6, -4, 3, -2, -3], [-3, 7, -5, 4, -2]]) {
    const expr = `${fmtCoeff(a, 'x', true)}${fmtCoeff(c, 'y', false)}${fmtCoeff(d, '', false)}`;
    b.addDesc({
      cat: 'l2', level: 'متوسط',
      prompt: `مقدار عددی عبارت جبری ${expr} را به ازای x = ${fa(x)} و y = ${fa(y)} با راه‌حل کامل حساب کنید.`,
      solution: `${fa(a)}(${fa(x)}) + (${fa(c)})(${fa(y)}) + (${fa(d)}) = ${fa(a * x)} + (${fa(c * y)}) + (${fa(d)}) = ${fa(a * x + c * y + d)}.`,
    });
  }
  for (const [k, a, b1, m, c, d] of [[3, 2, -5, -2, 1, -4], [4, 1, 3, -3, 2, -1], [5, 2, -1, -4, 2, 3], [2, 3, -4, 3, -1, 5], [3, 4, -2, -5, 2, -3], [6, 1, -3, -2, 3, -5]]) {
    const p1 = `${fa(k)}(${fmtLin(a, b1, 'x')})`;
    const p2 = `${m < 0 ? '− ' + fa(-m) : '+ ' + fa(m)}(${fmtLin(c, d, 'x')})`;
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `عبارت جبری ${p1} ${p2} را با استفاده از خاصیت پخش‌پذیری ساده کنید.`,
      solution: `پخش پرانتز اول: ${fmtLin(k * a, k * b1, 'x')}؛ پخش پرانتز دوم: ${fmtLin(m * c, m * d, 'x')}. با جمع جملات متشابه: ${fmtLin(k * a + m * c, k * b1 + m * d, 'x')}.`,
    });
  }
  for (const [a, b1, c, x] of [[5, -8, 2, 6], [7, 4, 3, -3], [4, -11, 1, 5], [8, 2, 5, -4], [6, -7, 2, 4], [9, -5, 4, 3]]) {
    const d = (a - c) * x + b1;
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `معادله ${fmtLin(a, b1, 'x')} = ${fmtLin(c, d, 'x')} را حل کنید و درستی جواب را امتحان کنید.`,
      solution: `${fa(a)}x − ${fa(c)}x = ${fa(d)} − (${fa(b1)}) ← ${fa(a - c)}x = ${fa(d - b1)} ← x = ${fa(x)}. امتحان: دو طرف معادله برابر ${fa(a * x + b1)} می‌شوند ✓.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 4) GRADE 7 — CHAPTER 6: سطح و حجم (g7-ch6)
// ============================================================================
function buildG7Ch6() {
  const b = createBankBuilder('g7c6', 6100);

  // --- L1: حجم‌های هندسی، منشورها و گسترده ---
  const prismNames = [[3, 'مثلثی'], [4, 'چهارضلعی'], [5, 'پنج‌ضلعی'], [6, 'شش‌ضلعی'], [7, 'هفت‌ضلعی'], [8, 'هشت‌ضلعی'], [9, 'نه‌ضلعی'], [10, 'ده‌ضلعی']];
  for (const [n, name] of prismNames) {
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `یک منشور با قاعده ${name} به ترتیب چند رأس، چند یال و چند وجه دارد؟`,
      correctText: `${fa(2 * n)} رأس، ${fa(3 * n)} یال، ${fa(n + 2)} وجه`,
      distractors: [
        `${fa(n)} رأس، ${fa(2 * n)} یال، ${fa(n + 2)} وجه`,
        `${fa(2 * n)} رأس، ${fa(3 * n)} یال، ${fa(n)} وجه`,
        `${fa(2 * n)} رأس، ${fa(2 * n)} یال، ${fa(n + 1)} وجه`
      ],
      solution: `در منشور nضلعی (n=${fa(n)}): رأس‌ها = 2n = ${fa(2 * n)}، یال‌ها = 3n = ${fa(3 * n)}، کل وجه‌ها = n+2 = ${fa(n + 2)}.`,
    });
  }
  for (const edge of [3, 4, 5, 6, 7, 8, 9, 10]) {
    const sumEdges = 12 * edge;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `مجموع طول همه یال‌های یک مکعب ${fa(sumEdges)} سانتی‌متر است. طول هر یال آن چقدر است؟`,
      correctText: `${fa(edge)} سانتی‌متر`,
      distractors: [`${fa(sumEdges / 6)} سانتی‌متر`, `${fa(sumEdges / 4)} سانتی‌متر`, `${fa(edge + 2)} سانتی‌متر`],
      solution: `مکعب ۱۲ یال مساوی دارد؛ پس طول هر یال = ${fa(sumEdges)} ÷ ۱۲ = ${fa(edge)} سانتی‌متر.`,
    });
  }
  for (const n of [4, 5, 6, 7, 8]) {
    const sum = 2 * n + 3 * n + (n + 2);
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `مجموع تعداد رأس‌ها، یال‌ها و وجه‌های یک منشور برابر ${fa(sum)} است. قاعده این منشور چه شکلی است؟`,
      correctText: `${fa(n)}ضلعی`,
      distractors: [`${fa(n - 1)}ضلعی`, `${fa(n + 1)}ضلعی`, `${fa(n + 2)}ضلعی`],
      solution: `2n + 3n + (n + 2) = 6n + 2 = ${fa(sum)} ← 6n = ${fa(sum - 2)} ← n = ${fa(n)}. پس قاعده ${fa(n)}ضلعی است.`,
    });
  }

  // --- L2: حجم منشور و استوانه ---
  // مکعب‌مستطیل
  for (const [l, w, h] of [[4, 3, 5], [6, 4, 5], [8, 5, 3], [7, 4, 6], [9, 5, 4], [10, 6, 4], [5, 5, 8], [12, 4, 3]]) {
    const vol = l * w * h;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حجم مکعب‌مستطیلی به طول ${fa(l)}، عرض ${fa(w)} و ارتفاع ${fa(h)} سانتی‌متر چند سانتی‌متر مکعب است؟`,
      correctText: `${fa(vol)} سانتی‌متر مکعب`,
      distractors: [`${fa(2 * (l * w + l * h + w * h))} سانتی‌متر مکعب`, `${fa(l * w)} سانتی‌متر مکعب`, `${fa(vol + l * w)} سانتی‌متر مکعب`],
      solution: `حجم مکعب‌مستطیل = طول × عرض × ارتفاع = ${fa(l)} × ${fa(w)} × ${fa(h)} = ${fa(vol)} سانتی‌متر مکعب.`,
    });
  }
  // منشور مثلثی
  for (const [base, triH, prismH] of [[6, 4, 10], [8, 5, 7], [10, 6, 5], [4, 3, 12], [12, 5, 6], [8, 6, 9], [6, 5, 8]]) {
    const area = (base * triH) / 2;
    const vol = area * prismH;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `قاعده منشوری مثلثی به قاعده ${fa(base)} و ارتفاع ${fa(triH)} سانتی‌متر است. اگر ارتفاع منشور ${fa(prismH)} سانتی‌متر باشد، حجم منشور چقدر است؟`,
      correctText: `${fa(vol)} سانتی‌متر مکعب`,
      distractors: [`${fa(vol * 2)} سانتی‌متر مکعب`, `${fa(area)} سانتی‌متر مکعب`, `${fa(vol + area)} سانتی‌متر مکعب`],
      solution: `مساحت مثلث قاعده = (${fa(base)}×${fa(triH)}) ÷ ۲ = ${fa(area)}. حجم منشور = ${fa(area)} × ${fa(prismH)} = ${fa(vol)} سانتی‌متر مکعب.`,
    });
  }
  // استوانه (π = 3)
  for (const [r, h] of [[2, 5], [3, 4], [2, 10], [4, 5], [3, 8], [5, 4], [4, 6], [3, 10]]) {
    const vol = 3 * r * r * h;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `حجم استوانه‌ای به شعاع قاعده ${fa(r)} سانتی‌متر و ارتفاع ${fa(h)} سانتی‌متر با فرض π ≈ ۳ چند سانتی‌متر مکعب است؟`,
      correctText: `${fa(vol)} سانتی‌متر مکعب`,
      distractors: [`${fa(2 * 3 * r * h)} سانتی‌متر مکعب`, `${fa(3 * r * h)} سانتی‌متر مکعب`, `${fa(vol + 3 * r * r)} سانتی‌متر مکعب`],
      solution: `حجم استوانه = π × r² × h = ۳ × ${fa(r * r)} × ${fa(h)} = ${fa(vol)} سانتی‌متر مکعب.`,
    });
  }
  // یافتن ارتفاع از روی حجم و قاعده
  for (const [s, h] of [[15, 6], [24, 5], [18, 7], [30, 8], [25, 4], [16, 9]]) {
    const v = s * h;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حجم منشوری ${fa(v)} سانتی‌متر مکعب و مساحت قاعده آن ${fa(s)} سانتی‌متر مربع است. ارتفاع این منشور چند سانتی‌متر است؟`,
      correctText: `${fa(h)} سانتی‌متر`,
      distractors: [`${fa(h + 2)} سانتی‌متر`, `${fa(h - 1)} سانتی‌متر`, `${fa(v - s)} سانتی‌متر`],
      solution: `ارتفاع = حجم ÷ مساحت قاعده = ${fa(v)} ÷ ${fa(s)} = ${fa(h)} سانتی‌متر.`,
    });
  }

  // --- L3: مساحت جانبی و مساحت کل ---
  // مکعب: جانبی و کل
  for (const a of [3, 4, 5, 6, 7, 8, 9, 10]) {
    const tot = 6 * a * a;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `مساحت کل مکعبی به یال ${fa(a)} سانتی‌متر چند سانتی‌متر مربع است؟`,
      correctText: `${fa(tot)} سانتی‌متر مربع`,
      distractors: [`${fa(4 * a * a)} سانتی‌متر مربع`, `${fa(a * a * a)} سانتی‌متر مربع`, `${fa(12 * a)} سانتی‌متر مربع`],
      solution: `مکعب ۶ وجه مربعی دارد: مساحت کل = ۶ × ${fa(a)}² = ۶ × ${fa(a * a)} = ${fa(tot)} سانتی‌متر مربع.`,
    });
  }
  // مساحت جانبی منشور با محیط قاعده و ارتفاع
  for (const [p, h] of [[12, 8], [15, 6], [18, 10], [20, 7], [14, 9], [24, 5], [16, 11], [22, 6]]) {
    const lat = p * h;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `محیط قاعده یک منشور ${fa(p)} سانتی‌متر و ارتفاع آن ${fa(h)} سانتی‌متر است. مساحت جانبی این منشور چقدر است؟`,
      correctText: `${fa(lat)} سانتی‌متر مربع`,
      distractors: [`${fa(lat / 2)} سانتی‌متر مربع`, `${fa(lat * 2)} سانتی‌متر مربع`, `${fa(p + h)} سانتی‌متر مربع`],
      solution: `مساحت جانبی هر منشور = محیط قاعده × ارتفاع = ${fa(p)} × ${fa(h)} = ${fa(lat)} سانتی‌متر مربع.`,
    });
  }
  // مساحت کل مکعب‌مستطیل
  for (const [a, c, d] of [[2, 3, 4], [3, 4, 5], [2, 5, 6], [4, 5, 6], [3, 5, 7], [2, 4, 8]]) {
    const tot = 2 * (a * c + a * d + c * d);
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `مساحت کل مکعب‌مستطیلی به ابعاد ${fa(a)}، ${fa(c)} و ${fa(d)} سانتی‌متر چند سانتی‌متر مربع است؟`,
      correctText: `${fa(tot)} سانتی‌متر مربع`,
      distractors: [`${fa(tot / 2)} سانتی‌متر مربع`, `${fa(a * c * d)} سانتی‌متر مربع`, `${fa(tot + 10)} سانتی‌متر مربع`],
      solution: `مساحت کل = ۲×(${fa(a)}×${fa(c)} + ${fa(a)}×${fa(d)} + ${fa(c)}×${fa(d)}) = ۲×(${fa(a * c)} + ${fa(a * d)} + ${fa(c * d)}) = ${fa(tot)} سانتی‌متر مربع.`,
    });
  }
  // مساحت جانبی استوانه (π=3)
  for (const [r, h] of [[2, 7], [3, 5], [4, 6], [5, 8], [3, 9], [2, 11]]) {
    const lat = 2 * 3 * r * h;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `مساحت جانبی استوانه‌ای به شعاع ${fa(r)} و ارتفاع ${fa(h)} سانتی‌متر (با فرض π ≈ ۳) کدام است؟`,
      correctText: `${fa(lat)} سانتی‌متر مربع`,
      distractors: [`${fa(3 * r * r * h)} سانتی‌متر مربع`, `${fa(3 * r * h)} سانتی‌متر مربع`, `${fa(lat + 6 * r * r)} سانتی‌متر مربع`],
      solution: `مساحت جانبی استوانه = ۲πrh = ۲ × ۳ × ${fa(r)} × ${fa(h)} = ${fa(lat)} سانتی‌متر مربع.`,
    });
  }

  // --- L4: واحدهای حجم و ظرفیت ---
  // تبدیل سانتی‌متر مکعب به لیتر
  for (const lit of [2, 3.5, 4, 6.5, 8, 12, 15, 0.5]) {
    const cc = lit * 1000;
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `${fa(cc)} سانتی‌متر مکعب معادل چند لیتر است؟`,
      correctText: `${fa(lit)} لیتر`,
      distractors: [`${fa(lit * 10)} لیتر`, `${fa(lit * 100)} لیتر`, `${fa(lit / 10)} لیتر`],
      solution: `هر ۱۰۰۰ سانتی‌متر مکعب برابر ۱ لیتر است: ${fa(cc)} ÷ ۱۰۰۰ = ${fa(lit)} لیتر.`,
    });
  }
  // آکواریوم بر حسب لیتر
  for (const [l, w, h] of [[50, 20, 30], [40, 25, 30], [60, 20, 25], [50, 40, 20], [80, 25, 20], [50, 30, 40], [100, 20, 35]]) {
    const lit = (l * w * h) / 1000;
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `مخزن مکعب‌مستطیلی به طول ${fa(l)}، عرض ${fa(w)} و ارتفاع ${fa(h)} سانتی‌متر چند لیتر گنجایش دارد؟`,
      correctText: `${fa(lit)} لیتر`,
      distractors: [`${fa(lit * 10)} لیتر`, `${fa(lit / 10)} لیتر`, `${fa(lit + 5)} لیتر`],
      solution: `حجم = ${fa(l)} × ${fa(w)} × ${fa(h)} = ${fa(l * w * h)} سانتی‌متر مکعب. تقسیم بر ۱۰۰۰ ← ${fa(lit)} لیتر.`,
    });
  }
  // نسبت حجم با دو یا سه برابر شدن ضلع مکعب
  for (const k of [2, 3, 4, 5]) {
    b.addMcq({
      cat: 'l4', level: 'پیشرفته',
      prompt: `اگر طول یال یک مکعب را ${fa(k)} برابر کنیم، حجم آن چند برابر می‌شود؟`,
      correctText: `${fa(k * k * k)} برابر`,
      distractors: [`${fa(k)} برابر`, `${fa(k * k)} برابر`, `${fa(3 * k)} برابر`],
      solution: `حجم مکعب با توان سوم ضلع متناسب است: (${fa(k)}a)³ = ${fa(k * k * k)}a³، پس حجم ${fa(k * k * k)} برابر می‌شود.`,
    });
  }

  // --- Descriptive Practice (24 questions) ---
  for (const [n, name] of [[5, 'پنج‌ضلعی'], [6, 'شش‌ضلعی'], [7, 'هفت‌ضلعی'], [8, 'هشت‌ضلعی'], [3, 'مثلثی'], [4, 'چهارضلعی']]) {
    b.addDesc({
      cat: 'l1', level: 'ساده',
      prompt: `برای منشور با قاعده ${name}، تعداد رأس‌ها، یال‌ها و وجه‌ها را بنویسید و درستی رابطه اویلر (وجه + رأس − یال = ۲) را برای آن بررسی کنید.`,
      solution: `رأس‌ها = ${fa(2 * n)}، یال‌ها = ${fa(3 * n)}، وجه‌ها = ${fa(n + 2)}. بررسی اویلر: ${fa(n + 2)} + ${fa(2 * n)} − ${fa(3 * n)} = ۲ ✓.`,
    });
  }
  for (const [r, h] of [[3, 10], [4, 7], [5, 6], [2, 12], [6, 5], [3, 8]]) {
    b.addDesc({
      cat: 'l2', level: 'متوسط',
      prompt: `حجم استوانه‌ای به شعاع قاعده ${fa(r)} سانتی‌متر و ارتفاع ${fa(h)} سانتی‌متر را (با فرض π ≈ ۳) با نوشتن فرمول محاسبه کنید.`,
      solution: `مساحت قاعده = πr² = ۳ × ${fa(r * r)} = ${fa(3 * r * r)} سانتی‌متر مربع. حجم = مساحت قاعده × ارتفاع = ${fa(3 * r * r)} × ${fa(h)} = ${fa(3 * r * r * h)} سانتی‌متر مکعب.`,
    });
  }
  for (const [a, c, d] of [[4, 3, 5], [6, 4, 2], [5, 3, 8], [7, 4, 3], [8, 5, 2], [6, 5, 4]]) {
    const lat = 2 * (a + c) * d;
    const tot = lat + 2 * a * c;
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `مساحت جانبی و مساحت کل مکعب‌مستطیلی به طول ${fa(a)}، عرض ${fa(c)} و ارتفاع ${fa(d)} سانتی‌متر را محاسبه کنید.`,
      solution: `محیط قاعده = ۲×(${fa(a)}+${fa(c)}) = ${fa(2 * (a + c))}. مساحت جانبی = ${fa(2 * (a + c))} × ${fa(d)} = ${fa(lat)}. مساحت دو قاعده = ۲×${fa(a * c)} = ${fa(2 * a * c)}. مساحت کل = ${fa(tot)} سانتی‌متر مربع.`,
    });
  }
  for (const [l, w, h] of [[8, 5, 2], [10, 4, 3], [6, 5, 2], [12, 5, 2], [7, 4, 2], [9, 5, 2]]) {
    const m3 = l * w * h;
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `استخری مکعب‌مستطیلی به طول ${fa(l)} متر، عرض ${fa(w)} متر و عمق ${fa(h)} متر چند متر مکعب حجم دارد و چند لیتر آب در آن جا می‌گیرد؟`,
      solution: `حجم = ${fa(l)} × ${fa(w)} × ${fa(h)} = ${fa(m3)} متر مکعب. چون هر متر مکعب ۱۰۰۰ لیتر است، گنجایش = ${fa(m3 * 1000)} لیتر.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 5) GRADE 7 — CHAPTER 7: توان و جذر (g7-ch7)
// ============================================================================
function buildG7Ch7() {
  const b = createBankBuilder('g7c7', 7100);

  // --- L1: تعریف توان و پایه منفی ---
  const powEval = [
    [-2, 4, 16], [-2, 5, -32], [-3, 3, -27], [-3, 4, 81], [-5, 2, 25],
    [-4, 3, -64], [-1, 99, -1], [-1, 100, 1], [-10, 3, -1000], [-6, 2, 36]
  ];
  for (const [base, exp, val] of powEval) {
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `حاصل (${fa(base)})${sup(exp)} کدام است؟`,
      correctText: fa(val),
      distractors: [fa(-val), fa(base * exp), fa(Math.abs(base * exp)), fa(val + base)],
      solution: `پایه منفی داخل پرانتز با توان ${exp % 2 === 0 ? 'زوج، حاصل مثبت' : 'فرد، حاصل منفی'} می‌دهد: (${fa(base)})${sup(exp)} = ${fa(val)}.`,
    });
  }
  // تفاوت (-a)^2 و -a^2 و a^0
  for (const a of [2, 3, 4, 5, 6, 7, 8, 9]) {
    const ans = a * a - a * a; // wait let's do (-a)^2 - a^2 = 0? Better: (-a)^2 + (-a^2) = 0, or (-a)^2 - (-a^2) = 2a^2
    const val = a * a + a * a - 1;
    b.addMcq({
      cat: 'l1', level: 'امتحانی',
      prompt: `حاصل عبارت (−${fa(a)})² − (−${fa(a)}²) − ${fa(a)}⁰ کدام است؟`,
      correctText: fa(val),
      distractors: [fa(-1), fa(0), fa(val + 1), fa(val + 2)],
      solution: `(−${fa(a)})² = +${fa(a * a)}، −${fa(a)}² = −${fa(a * a)} ← −(−${fa(a)}²) = +${fa(a * a)}، و ${fa(a)}⁰ = ۱. حاصل = ${fa(a * a)} + ${fa(a * a)} − ۱ = ${fa(val)}.`,
    });
  }
  // مقایسه a^b و b^a
  for (const [a, c] of [[2, 5], [3, 4], [2, 6], [3, 5], [2, 7], [4, 3]]) {
    const v1 = Math.pow(a, c);
    const v2 = Math.pow(c, a);
    const diff = v1 - v2;
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `حاصل ${fa(a)}${sup(c)} − ${fa(c)}${sup(a)} کدام است؟`,
      correctText: fa(diff),
      distractors: [fa(-diff), fa(0), fa(v1 + v2), fa(diff + 2)],
      solution: `${fa(a)}${sup(c)} = ${fa(v1)} و ${fa(c)}${sup(a)} = ${fa(v2)} ← تفاضل = ${fa(v1)} − ${fa(v2)} = ${fa(diff)}.`,
    });
  }

  // --- L2: ضرب و تقسیم عددهای توان‌دار ---
  // هم‌پایه
  for (const [base, m, n, k] of [[2, 5, 4, 6], [3, 7, 2, 5], [5, 6, 3, 7], [7, 4, 5, 6], [2, 8, 3, 4], [3, 5, 6, 8], [10, 4, 5, 3], [6, 7, 4, 9]]) {
    const exp = m + n - k;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حاصل (${fa(base)}${sup(m)} × ${fa(base)}${sup(n)}) ÷ ${fa(base)}${sup(k)} به صورت یک عدد توان‌دار کدام است؟`,
      correctText: `${fa(base)}${sup(exp)}`,
      distractors: [`${fa(base)}${sup(m * n - k)}`, `${fa(base)}${sup(exp + 1)}`, `${fa(base)}${sup(m + n + k)}`, `${fa(base * base)}${sup(exp)}`],
      solution: `پایه‌ها مساوی‌اند: در ضرب توان‌ها جمع و در تقسیم کم می‌شوند ← ${fa(m)} + ${fa(n)} − ${fa(k)} = ${fa(exp)} ← جواب ${fa(base)}${sup(exp)}.`,
    });
  }
  // هم‌توان
  for (const [a, c, m] of [[2, 5, 6], [3, 4, 5], [2, 3, 7], [4, 5, 4], [3, 5, 6], [2, 7, 5]]) {
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حاصل ${fa(a)}${sup(m)} × ${fa(c)}${sup(m)} به صورت یک عدد توان‌دار کدام است؟`,
      correctText: `${fa(a * c)}${sup(m)}`,
      distractors: [`${fa(a * c)}${sup(2 * m)}`, `${fa(a + c)}${sup(m)}`, `${fa(a * c)}${sup(m * m)}`],
      solution: `توان‌ها مساوی‌اند (${fa(m)})؛ پایه‌ها را در هم ضرب می‌کنیم و یکی از توان‌ها را می‌نویسیم: (${fa(a)}×${fa(c)})${sup(m)} = ${fa(a * c)}${sup(m)}.`,
    });
  }
  // تبدیل پایه (توانِ توان)
  const convBase = [
    { q: 'حاصل ۴⁵ × ۲³ به صورت عدد توان‌دار با پایه ۲ کدام است؟', ans: '۲¹³', d: ['۲⁸', '۲¹⁵', '۸⁸'], s: '۴⁵ = (۲²)⁵ = ۲¹⁰ ← ۲¹⁰ × ۲³ = ۲¹³.' },
    { q: 'حاصل ۸⁴ ÷ ۴³ به صورت عدد توان‌دار با پایه ۲ کدام است؟', ans: '۲⁶', d: ['۲¹', '۲¹⁸', '۲⁴'], s: '۸⁴ = (۲³)⁴ = ۲¹² و ۴³ = (۲²)³ = ۲⁶ ← ۲¹² ÷ ۲⁶ = ۲⁶.' },
    { q: 'حاصل ۹⁴ × ۳⁵ به صورت عدد توان‌دار با پایه ۳ کدام است؟', ans: '۳¹³', d: ['۳⁹', '۳²⁰', '۲۷⁹'], s: '۹⁴ = (۳²)⁴ = ۳⁸ ← ۳⁸ × ۳⁵ = ۳¹³.' },
    { q: 'حاصل ۲۷³ ÷ ۹² به صورت عدد توان‌دار با پایه ۳ کدام است؟', ans: '۳⁵', d: ['۳¹', '۳¹³', '۳⁴'], s: '۲۷³ = (۳³)³ = ۳⁹ و ۹² = (۳²)² = ۳⁴ ← ۳⁹ ÷ ۳⁴ = ۳⁵.' },
    { q: 'حاصل ۲۵⁴ ÷ ۵³ به صورت عدد توان‌دار با پایه ۵ کدام است؟', ans: '۵⁵', d: ['۵¹', '۵¹¹', '۵⁶'], s: '۲۵⁴ = (۵²)⁴ = ۵⁸ ← ۵⁸ ÷ ۵³ = ۵⁵.' },
    { q: 'حاصل ۲⁵ + ۲⁵ برابر کدام عدد توان‌دار است؟', ans: '۲⁶', d: ['۲¹⁰', '۴⁵', '۴¹⁰'], s: '۲⁵ + ۲⁵ = ۲ × ۲⁵ = ۲¹⁺⁵ = ۲⁶.' },
    { q: 'حاصل ۳⁷ + ۳⁷ + ۳⁷ برابر کدام عدد توان‌دار است؟', ans: '۳⁸', d: ['۳²¹', '۹⁷', '۳¹⁰'], s: 'سه تا ۳⁷ برابر ۳ × ۳⁷ = ۳⁸ است.' },
    { q: 'حاصل ۵⁴ + ۵⁴ + ۵⁴ + ۵⁴ + ۵⁴ کدام است؟', ans: '۵⁵', d: ['۵²⁰', '۲۵⁴', '۵⁹'], s: 'پنج تا ۵⁴ برابر ۵ × ۵⁴ = ۵⁵ است.' },
  ];
  for (const item of convBase) {
    b.addMcq({ cat: 'l2', level: 'امتحانی', prompt: item.q, correctText: item.ans, distractors: item.d, solution: item.s });
  }

  // --- L3: جذر و ریشه دوم ---
  // جذر مربع‌های کامل و ترکیب آن‌ها
  for (const [a, c, d] of [[12, 7, 5], [15, 9, 4], [13, 6, 8], [14, 10, 3], [11, 8, 6], [16, 12, 5], [20, 11, 4], [17, 9, 7], [18, 13, 6], [19, 14, 5]]) {
    const ans = a - c + d;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `حاصل عبارت √${fa(a * a)} − √${fa(c * c)} + √${fa(d * d)} کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(a + c + d), fa(ans + 2), fa(ans - 2), fa(a * a - c * c + d * d)],
      solution: `√${fa(a * a)} = ${fa(a)}، √${fa(c * c)} = ${fa(c)}، √${fa(d * d)} = ${fa(d)} ← حاصل = ${fa(a)} − ${fa(c)} + ${fa(d)} = ${fa(ans)}.`,
    });
  }
  // جذر اعداد با صفرهای زوج و مساحت مربع
  for (const [k, zeros] of [[4, 2], [6, 2], [7, 2], [9, 2], [5, 4], [3, 4], [8, 2], [11, 2]]) {
    const rad = k * k * Math.pow(10, zeros);
    const ans = k * Math.pow(10, zeros / 2);
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `حاصل √${fa(rad)} برابر کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(ans * 10), fa(ans / 10), fa(k * k * Math.pow(10, zeros / 2))],
      solution: `√${fa(rad)} = √${fa(k * k)} × √${fa(Math.pow(10, zeros))} = ${fa(k)} × ${fa(Math.pow(10, zeros / 2))} = ${fa(ans)}.`,
    });
  }
  // جذر جمع داخل رادیکال (فیثاغورسی)
  for (const [a, c, h] of [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20]]) {
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `حاصل √(${fa(a * a)} + ${fa(c * c)}) کدام است؟`,
      correctText: fa(h),
      distractors: [fa(a + c), fa(h + 2), fa(a * a + c * c)],
      solution: `ابتدا داخل رادیکال را جمع می‌کنیم: ${fa(a * a)} + ${fa(c * c)} = ${fa(h * h)}. سپس جذر می‌گیریم: √${fa(h * h)} = ${fa(h)}.`,
    });
  }

  // --- L4: جذر تقریبی و کاربردها ---
  // بین کدام دو عدد صحیح متوالی
  for (const n of [14, 21, 30, 42, 55, 70, 90, 110, 130, 155]) {
    const lo = Math.floor(Math.sqrt(n));
    const hi = lo + 1;
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `عدد √${fa(n)} بین کدام دو عدد صحیح متوالی قرار دارد؟`,
      correctText: `${fa(lo)} و ${fa(hi)}`,
      distractors: [`${fa(lo - 1)} و ${fa(lo)}`, `${fa(hi)} و ${fa(hi + 1)}`, `${fa(lo - 2)} و ${fa(lo - 1)}`],
      solution: `چون ${fa(lo * lo)} < ${fa(n)} < ${fa(hi * hi)} است، پس ${fa(lo)} < √${fa(n)} < ${fa(hi)}.`,
    });
  }
  // تعداد اعداد صحیح بین دو رادیکال
  for (const [a, c] of [[5, 30], [10, 50], [15, 70], [20, 90], [8, 60], [26, 105], [12, 85], [3, 40]]) {
    const lo = Math.floor(Math.sqrt(a)) + 1;
    const hi = Math.floor(Math.sqrt(c));
    const count = hi - lo + 1;
    b.addMcq({
      cat: 'l4', level: 'پیشرفته',
      prompt: `بین √${fa(a)} و √${fa(c)} چند عدد صحیح قرار دارد؟`,
      correctText: `${fa(count)} عدد`,
      distractors: [`${fa(count + 1)} عدد`, `${fa(count - 1)} عدد`, `${fa(count + 2)} عدد`],
      solution: `√${fa(a)} بین ${fa(lo - 1)} و ${fa(lo)} است و √${fa(c)} بین ${fa(hi)} و ${fa(hi + 1)}. عددهای صحیح بین آن‌ها از ${fa(lo)} تا ${fa(hi)} هستند که ${fa(count)} عدد می‌شوند.`,
    });
  }
  // محیط مربع از روی مساحت
  for (const side of [6, 7, 8, 9, 11, 12, 13, 15]) {
    const area = side * side;
    const perim = 4 * side;
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `مساحت مربعی ${fa(area)} سانتی‌متر مربع است. محیط این مربع چند سانتی‌متر است؟`,
      correctText: `${fa(perim)} سانتی‌متر`,
      distractors: [`${fa(side)} سانتی‌متر`, `${fa(2 * side)} سانتی‌متر`, `${fa(perim + 4)} سانتی‌متر`],
      solution: `ضلع مربع = √${fa(area)} = ${fa(side)} سانتی‌متر ← محیط = ۴ × ${fa(side)} = ${fa(perim)} سانتی‌متر.`,
    });
  }

  // --- Descriptive Practice (24 questions) ---
  for (const [a, b1, c] of [[3, 2, 5], [4, 3, 2], [5, 2, 7], [6, 3, 4], [2, 5, 9], [7, 2, 3]]) {
    const ans = a * a - Math.pow(b1, 3) + 1;
    b.addDesc({
      cat: 'l1', level: 'متوسط',
      prompt: `حاصل عبارت (−${fa(a)})² + (−${fa(b1)})³ + ${fa(c)}⁰ را با توضیح کامل محاسبه کنید.`,
      solution: `(−${fa(a)})² = +${fa(a * a)} (توان زوج)، (−${fa(b1)})³ = −${fa(Math.pow(b1, 3))} (توان فرد)، ${fa(c)}⁰ = ۱. حاصل = ${fa(a * a)} − ${fa(Math.pow(b1, 3))} + ۱ = ${fa(ans)}.`,
    });
  }
  for (const [e1, e2, e3] of [[5, 3, 2], [4, 4, 3], [6, 2, 2], [3, 5, 3], [7, 2, 3], [4, 5, 2]]) {
    const exp = e1 + 2 * e2 - 3 * e3;
    b.addDesc({
      cat: 'l2', level: 'امتحانی',
      prompt: `حاصل (۲${sup(e1)} × ۴${sup(e2)}) ÷ ۸${sup(e3)} را به صورت یک عدد توان‌دار با پایه ۲ بنویسید.`,
      solution: `تبدیل به پایه ۲: ۴${sup(e2)} = ۲${sup(2 * e2)} و ۸${sup(e3)} = ۲${sup(3 * e3)}. پس داریم (۲${sup(e1)} × ۲${sup(2 * e2)}) ÷ ۲${sup(3 * e3)} = ۲${sup(e1 + 2 * e2)} ÷ ۲${sup(3 * e3)} = ۲${sup(exp)}.`,
    });
  }
  for (const [a, c, h] of [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20]]) {
    b.addDesc({
      cat: 'l3', level: 'متوسط',
      prompt: `حاصل دو عبارت √(${fa(a * a)} + ${fa(c * c)}) و √${fa(a * a)} + √${fa(c * c)} را جداگانه حساب کرده و با هم مقایسه کنید.`,
      solution: `√(${fa(a * a)} + ${fa(c * c)}) = √${fa(h * h)} = ${fa(h)}؛ ولی √${fa(a * a)} + √${fa(c * c)} = ${fa(a)} + ${fa(c)} = ${fa(a + c)}. چون ${fa(h)} ≠ ${fa(a + c)}، رادیکال روی جمع پخش نمی‌شود.`,
    });
  }
  for (const n of [40, 58, 75, 95, 115, 138]) {
    const lo = Math.floor(Math.sqrt(n));
    const hi = lo + 1;
    const closer = (n - lo * lo) < (hi * hi - n) ? lo : hi;
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `تعیین کنید √${fa(n)} بین کدام دو عدد صحیح متوالی قرار دارد و به کدام یک نزدیک‌تر است؟`,
      solution: `مربع‌های کامل مجاور ${fa(n)} عبارت‌اند از ${fa(lo * lo)} (= ${fa(lo)}²) و ${fa(hi * hi)} (= ${fa(hi)}²). پس ${fa(lo)} < √${fa(n)} < ${fa(hi)}. فاصله ${fa(n)} تا ${fa(lo * lo)} برابر ${fa(n - lo * lo)} و تا ${fa(hi * hi)} برابر ${fa(hi * hi - n)} است؛ پس به ${fa(closer)} نزدیک‌تر است.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 6) GRADE 7 — CHAPTER 8: بردار و مختصات (g7-ch8)
// ============================================================================
function buildG7Ch8() {
  const b = createBankBuilder('g7c8', 8100);

  // --- L1: پاره‌خط جهت‌دار، بردار و انتقال ---
  const l1Concept = [
    { q: 'دو بردار زمانی با هم مساوی هستند که:', ans: 'هم‌اندازه، هم‌راستا و هم‌جهت باشند', d: ['فقط هم‌اندازه باشند', 'فقط هم‌راستا باشند', 'نقطه شروع یکسان داشته باشند'], s: 'شرط تساوی دو بردار داشتن اندازه برابر، راستاهای موازی و جهت یکسان است.' },
    { q: 'دو بردار قرینه یکدیگر چه ویژگی‌هایی دارند؟', ans: 'هم‌اندازه، هم‌راستا و خلاف جهت هم', d: ['هم‌اندازه و عمود بر هم', 'هم‌جهت با اندازه‌های متفاوت', 'ناهم‌راستا و هم‌اندازه'], s: 'دو بردار قرینه اندازه برابر و راستای موازی دارند ولی جهتشان برعکس هم است.' },
    { q: 'در متوازی‌الاضلاع ABCD (با رأس‌های متوالی)، کدام بردار با بردار AB مساوی است؟', ans: 'بردار DC', d: ['بردار CD', 'بردار BC', 'بردار DA'], s: 'ضلع‌های AB و DC موازی، هم‌اندازه و هم‌جهت‌اند ← AB = DC.' },
    { q: 'در متوازی‌الاضلاع ABCD (با رأس‌های متوالی)، کدام بردار قرینه بردار AD است؟', ans: 'بردار CB', d: ['بردار BC', 'بردار AB', 'بردار DC'], s: 'بردار BC با AD مساوی است؛ پس قرینه آن یعنی CB (یا DA) قرینه AD است.' },
    { q: 'قرینه بردار «۴ واحد به راست و ۳ واحد به بالا» کدام است؟', ans: '۴ واحد به چپ و ۳ واحد به پایین', d: ['۴ واحد به راست و ۳ واحد به پایین', '۴ واحد به چپ و ۳ واحد به بالا', '۳ واحد به چپ و ۴ واحد به پایین'], s: 'در قرینه کردن بردار، هر دو جهت افقی و عمودی برعکس می‌شوند.' },
    { q: 'قرینه بردار «۵ واحد به چپ و ۲ واحد به بالا» کدام است؟', ans: '۵ واحد به راست و ۲ واحد به پایین', d: ['۵ واحد به چپ و ۲ واحد به پایین', '۵ واحد به راست و ۲ واحد به بالا', '۲ واحد به راست و ۵ واحد به پایین'], s: 'جهت چپ به راست و بالا به پایین تبدیل می‌شود.' },
    { q: 'اگر مثلثی را با یک بردار منتقل کنیم، شکل جدید نسبت به شکل اولیه چگونه است؟', ans: 'هم‌نهشت با شکل اولیه است', d: ['بزرگ‌تر می‌شود', 'قرینه می‌شود', 'زاویه‌هایش تغییر می‌کند'], s: 'انتقال یک تبدیل هم‌نهشتی است و اندازه اضلاع و زاویه‌ها را تغییر نمی‌دهد.' },
    { q: 'کدام ویژگی زیر در پاره‌خط وجود ندارد اما در بردار وجود دارد؟', ans: 'جهت', d: ['طول', 'نقطه ابتدا و انتها', 'راستا'], s: 'بردار همان پاره‌خط جهت‌دار است؛ پس «جهت» ویژگی متمایز آن است.' },
  ];
  for (const item of l1Concept) {
    b.addMcq({ cat: 'l1', level: 'ساده', prompt: item.q, correctText: item.ans, distractors: item.d, solution: item.s });
  }
  // جمع برداری نمادین (قانون مثلث) — L2
  const vecChains = [
    ['AB + BC', 'AC', ['BA', 'CB', '0']],
    ['MN + NP + PQ', 'MQ', ['QM', 'MP', '0']],
    ['AB + BC + CA', '0 (بردار صفر)', ['AC', 'AA + BB', 'AB']],
    ['PQ + QR − PR', '0 (بردار صفر)', ['2PR', 'PQ', 'RP']],
    ['DE + EF + FG', 'DG', ['GD', 'DF', 'EG']],
    ['AB − CB', 'AC', ['CA', 'BC', 'AB']],
    ['XY + YZ + ZW', 'XW', ['WX', 'XZ', 'YW']],
    ['KL + LM + MK', '0 (بردار صفر)', ['KM', 'KL', 'LM']],
  ];
  for (const [expr, ans, d] of vecChains) {
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `حاصل ساده شده عبارت برداری ${expr} کدام است؟`,
      correctText: ans,
      distractors: d,
      solution: `با استفاده از قانون مثلث (جمع پشت سر هم بردارها) و این‌که −CB = BC، حاصل برابر ${ans} می‌شود.`,
    });
  }
  // ساده‌سازی بردارهای ضریبدار: a*u + b*u + c*u
  for (const [k1, k2, k3] of [[3, -5, 4], [6, -2, -7], [-4, 9, -2], [5, 3, -10], [-3, -4, 8], [7, -9, 5], [2, -8, 3], [-5, 2, 6]]) {
    const s = k1 + k2 + k3;
    const expr = `${fmtCoeff(k1, 'a', true)}${fmtCoeff(k2, 'a', false)}${fmtCoeff(k3, 'a', false)}`;
    const ans = fmtCoeff(s, 'a', true);
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حاصل عبارت برداری ${expr} کدام است؟`,
      correctText: ans,
      distractors: [fmtCoeff(-s, 'a', true), fmtCoeff(s + 2, 'a', true), fmtCoeff(s - 2, 'a', true), fmtCoeff(Math.abs(k1) + Math.abs(k2), 'a', true)],
      solution: `ضریب‌های بردار a را جمع جبری می‌کنیم: ${fa(k1)} + (${fa(k2)}) + (${fa(k3)}) = ${fa(s)} ← حاصل ${ans}.`,
    });
  }

  // --- L3: دستگاه مختصات و قرینه‌یابی ---
  // تشخیص ناحیه
  const quadPts = [
    [3, 5, 'ناحیه اول'], [-4, 6, 'ناحیه دوم'], [-5, -2, 'ناحیه سوم'], [7, -3, 'ناحیه چهارم'],
    [-1, 9, 'ناحیه دوم'], [8, -8, 'ناحیه چهارم'], [-6, -7, 'ناحیه سوم'], [2, 4, 'ناحیه اول'],
    [0, -5, 'روی محور عرض‌ها (y)'], [-7, 0, 'روی محور طول‌ها (x)']
  ];
  for (const [x, y, quad] of quadPts) {
    const allQuads = ['ناحیه اول', 'ناحیه دوم', 'ناحیه سوم', 'ناحیه چهارم', 'روی محور عرض‌ها (y)', 'روی محور طول‌ها (x)'].filter((q) => q !== quad);
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `نقطه A(${fa(x)}, ${fa(y)}) در کجای صفحه مختصات قرار دارد؟`,
      correctText: quad,
      distractors: allQuads.slice(0, 3),
      solution: `با توجه به علامت طول (${fa(x)}) و عرض (${fa(y)})، این نقطه در ${quad} قرار می‌گیرد.`,
    });
  }
  // قرینه نسبت به محور x، محور y، و مبدأ
  const symCases = [
    [3, -5, 'محور طول‌ها (x)', 3, 5],
    [-4, 7, 'محور عرض‌ها (y)', 4, 7],
    [-6, -2, 'مبدأ مختصات', 6, 2],
    [5, 8, 'محور طول‌ها (x)', 5, -8],
    [2, -9, 'محور عرض‌ها (y)', -2, -9],
    [-3, 4, 'مبدأ مختصات', 3, -4],
    [-7, -5, 'محور طول‌ها (x)', -7, 5],
    [6, -1, 'مبدأ مختصات', -6, 1],
    [-8, 3, 'محور طول‌ها (x)', -8, -3],
    [4, 9, 'محور عرض‌ها (y)', -4, 9],
  ];
  for (const [x, y, axis, rx, ry] of symCases) {
    const ans = `(${fa(rx)}, ${fa(ry)})`;
    const candidates = [`(${fa(-x)}, ${fa(-y)})`, `(${fa(x)}, ${fa(-y)})`, `(${fa(-x)}, ${fa(y)})`, `(${fa(y)}, ${fa(x)})`].filter((s) => s !== ans);
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `قرینه نقطه (${fa(x)}, ${fa(y)}) نسبت به ${axis} کدام نقطه است؟`,
      correctText: ans,
      distractors: candidates,
      solution: `قرینه نسبت به ${axis}: مختصات جدید برابر ${ans} می‌شود.`,
    });
  }
  // فاصله نقطه از محور xها و محور yها
  for (const [x, y, axisName, dist] of [
    [-4, 7, 'محور طول‌ها (x)', 7], [5, -9, 'محور طول‌ها (x)', 9], [-6, -3, 'محور عرض‌ها (y)', 6],
    [8, -2, 'محور عرض‌ها (y)', 8], [-11, 4, 'محور طول‌ها (x)', 4], [3, -12, 'محور عرض‌ها (y)', 3]
  ]) {
    const other = dist === Math.abs(x) ? Math.abs(y) : Math.abs(x);
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `فاصله نقطه (${fa(x)}, ${fa(y)}) از ${axisName} چند واحد است؟`,
      correctText: `${fa(dist)} واحد`,
      distractors: [`${fa(other)} واحد`, `${fa(dist + other)} واحد`, `${fa(Math.abs(dist - other) === 0 ? dist + 2 : Math.abs(dist - other))} واحد`],
      solution: `فاصله نقطه (a, b) از محور xها برابر |b| و از محور yها برابر |a| است ← پاسخ برابر ${fa(dist)} واحد.`,
    });
  }
  // جمع دو بردار در مختصات (a + b) و (a - b)
  for (const [ax, ay, bx, by] of [
    [4, -3, -2, 7], [-5, 2, 8, -6], [3, 6, -7, -2], [-4, -5, 9, 1], [6, -8, -1, 5], [-3, 9, -4, -3]
  ]) {
    const sx = ax + bx, sy = ay + by;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `اگر مختصات دو بردار a = (${fa(ax)}, ${fa(ay)}) و b = (${fa(bx)}, ${fa(by)}) باشد، مختصات بردار a + b کدام است؟`,
      correctText: `(${fa(sx)}, ${fa(sy)})`,
      distractors: [`(${fa(ax - bx)}, ${fa(ay - by)})`, `(${fa(-sx)}, ${fa(-sy)})`, `(${fa(sx + 1)}, ${fa(sy - 1)})`, `(${fa(sy)}, ${fa(sx)})`],
      solution: `جمع مؤلفه‌به‌مؤلفه: (${fa(ax)} + (${fa(bx)}) , ${fa(ay)} + (${fa(by)})) = (${fa(sx)}, ${fa(sy)}).`,
    });
  }

  // --- L4: بردار در مختصات و انتقال نقاط ---
  // 1. مختصات بردار AB = B - A
  const abPairs = [
    [2, -3, -4, 5], [-1, 4, 3, -2], [5, 2, -2, -6], [-4, -3, 2, 4], [0, 5, -3, -1],
    [6, -2, 1, 7], [-5, 3, -1, -4], [3, 8, -3, 2], [-2, -7, 4, -1], [7, 1, 2, -5]
  ];
  for (const [x1, y1, x2, y2] of abPairs) {
    const vx = x2 - x1, vy = y2 - y1;
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `اگر A(${fa(x1)}, ${fa(y1)}) و B(${fa(x2)}, ${fa(y2)}) باشند، مختصات بردار AB کدام است؟`,
      correctText: `(${fa(vx)}, ${fa(vy)})`,
      distractors: [`(${fa(-vx)}, ${fa(-vy)})`, `(${fa(x1 + x2)}, ${fa(y1 + y2)})`, `(${fa(vx)}, ${fa(-vy)})`, `(${fa(vy)}, ${fa(vx)})`],
      solution: `AB = B − A = (${fa(x2)} − (${fa(x1)}) , ${fa(y2)} − (${fa(y1)})) = (${fa(vx)}, ${fa(vy)}).`,
    });
  }
  // 2. انتقال نقطه A با بردار v
  const transCases = [
    [2, -5, 4, 7], [-3, 4, -2, -6], [5, -1, -7, 3], [-4, -6, 9, 2], [1, 8, -5, -4],
    [-6, 2, 6, -5], [3, -7, -1, 10], [-2, -3, 5, 8], [7, -4, -3, -2], [0, -5, 4, 9]
  ];
  for (const [x, y, vx, vy] of transCases) {
    const nx = x + vx, ny = y + vy;
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `نقطه A(${fa(x)}, ${fa(y)}) را با بردار v = (${fa(vx)}, ${fa(vy)}) منتقل می‌کنیم. مختصات نقطه جدید کدام است؟`,
      correctText: `(${fa(nx)}, ${fa(ny)})`,
      distractors: [`(${fa(x - vx)}, ${fa(y - vy)})`, `(${fa(vx - x)}, ${fa(vy - y)})`, `(${fa(nx + 1)}, ${fa(ny - 1)})`, `(${fa(ny)}, ${fa(nx)})`],
      solution: `نقطه جدید = نقطه قدیم + بردار انتقال = (${fa(x)} + (${fa(vx)}) , ${fa(y)} + (${fa(vy)})) = (${fa(nx)}, ${fa(ny)}).`,
    });
  }
  // 3. ترکیب خطی مختصاتی: k*a + b
  const linVecs = [
    [2, 3, -2, -1, 5], [3, -2, 4, 5, -3], [2, -4, 1, 3, -6], [-2, 3, -1, 4, 2],
    [3, 1, -3, -2, 7], [2, 5, -3, -4, 1], [-3, -2, 2, 1, -5], [4, 1, -2, -3, 5]
  ];
  for (const [k, ax, ay, bx, by] of linVecs) {
    const rx = k * ax + bx, ry = k * ay + by;
    b.addMcq({
      cat: 'l4', level: 'پیشرفته',
      prompt: `اگر a = (${fa(ax)}, ${fa(ay)}) و b = (${fa(bx)}, ${fa(by)}) باشد، مختصات بردار ${fa(k)}a + b کدام است؟`,
      correctText: `(${fa(rx)}, ${fa(ry)})`,
      distractors: [`(${fa(ax + bx)}, ${fa(ay + by)})`, `(${fa(k * ax - bx)}, ${fa(k * ay - by)})`, `(${fa(-rx)}, ${fa(-ry)})`, `(${fa(rx + 2)}, ${fa(ry)})`],
      solution: `${fa(k)}a = (${fa(k * ax)}, ${fa(k * ay)}) ← جمع با b: (${fa(k * ax)} + (${fa(bx)}) , ${fa(k * ay)} + (${fa(by)})) = (${fa(rx)}, ${fa(ry)}).`,
    });
  }
  // 4. یافتن ابتدا از روی انتها و بردار
  for (const [bx, by, vx, vy] of [[5, 3, 2, -4], [-2, 6, -5, 3], [4, -1, 6, -2], [-3, -4, -1, 5], [7, 2, 3, 6], [1, -5, -4, -3]]) {
    const ax = bx - vx, ay = by - vy;
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `مختصات بردار AB برابر (${fa(vx)}, ${fa(vy)}) و مختصات نقطه انتها B(${fa(bx)}, ${fa(by)}) است. مختصات نقطه ابتدا A کدام است؟`,
      correctText: `(${fa(ax)}, ${fa(ay)})`,
      distractors: [`(${fa(bx + vx)}, ${fa(by + vy)})`, `(${fa(vx - bx)}, ${fa(vy - by)})`, `(${fa(-ax)}, ${fa(-ay)})`, `(${fa(ax + 1)}, ${fa(ay)})`],
      solution: `چون AB = B − A، پس A = B − AB = (${fa(bx)} − (${fa(vx)}) , ${fa(by)} − (${fa(vy)})) = (${fa(ax)}, ${fa(ay)}).`,
    });
  }

  // --- Descriptive Practice (24 questions) ---
  for (const [dx, dy] of [[3, 2], [-4, 5], [6, -1], [-2, -3], [5, 4], [-7, 2]]) {
    b.addDesc({
      cat: 'l1', level: 'ساده',
      prompt: `بردار انتقال v برابر (${fa(dx)}, ${fa(dy)}) است. جهت حرکت افقی و عمودی این بردار و نیز بردار قرینه آن (−v) را توصیف کنید.`,
      solution: `بردار v یعنی ${fa(Math.abs(dx))} واحد به ${dx >= 0 ? 'راست' : 'چپ'} و ${fa(Math.abs(dy))} واحد به ${dy >= 0 ? 'بالا' : 'پایین'}. قرینه آن −v = (${fa(-dx)}, ${fa(-dy)}) یعنی ${fa(Math.abs(dx))} واحد به ${dx >= 0 ? 'چپ' : 'راست'} و ${fa(Math.abs(dy))} واحد به ${dy >= 0 ? 'پایین' : 'بالا'}.`,
    });
  }
  for (const [k1, k2, k3, k4] of [[3, -2, 5, 4], [4, 3, -6, -1], [-2, 5, 4, -3], [5, -4, -2, 7], [2, 6, -5, -3], [-3, 4, 7, -2]]) {
    const expr = `${fmtCoeff(k1, 'a', true)}${fmtCoeff(k2, 'b', false)}${fmtCoeff(k3, 'a', false)}${fmtCoeff(k4, 'b', false)}`;
    b.addDesc({
      cat: 'l2', level: 'متوسط',
      prompt: `عبارت برداری ${expr} را ساده کنید.`,
      solution: `ضرایب a: ${fa(k1)} + (${fa(k3)}) = ${fa(k1 + k3)}؛ ضرایب b: ${fa(k2)} + (${fa(k4)}) = ${fa(k2 + k4)}. حاصل = ${fmtCoeff(k1 + k3, 'a', true)}${fmtCoeff(k2 + k4, 'b', false)}.`,
    });
  }
  for (const [x, y] of [[-3, 5], [4, -7], [-6, -2], [5, 8], [-2, 9], [7, -3]]) {
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `نقطه A(${fa(x)}, ${fa(y)}) در کدام ناحیه مختصات است؟ قرینه آن را نسبت به محور xها، محور yها و مبدأ مختصات بنویسید.`,
      solution: `قرینه نسبت به محور xها: (${fa(x)}, ${fa(-y)})؛ قرینه نسبت به محور yها: (${fa(-x)}, ${fa(y)})؛ قرینه نسبت به مبدأ: (${fa(-x)}, ${fa(-y)}).`,
    });
  }
  for (const [x1, y1, x2, y2] of [[2, -4, -3, 5], [-5, 3, 4, -2], [1, 6, -4, -3], [-2, -5, 6, 3], [7, -1, -2, -6], [-4, 2, 3, 8]]) {
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `دو نقطه A(${fa(x1)}, ${fa(y1)}) و B(${fa(x2)}, ${fa(y2)}) داده شده‌اند. مختصات بردار AB و بردار BA را به دست آورید.`,
      solution: `AB = B − A = (${fa(x2)} − (${fa(x1)}) , ${fa(y2)} − (${fa(y1)})) = (${fa(x2 - x1)}, ${fa(y2 - y1)}). بردار BA قرینه AB است: (${fa(x1 - x2)}, ${fa(y1 - y2)}).`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 7) GRADE 7 — CHAPTER 9: آمار و احتمال (g7-ch9)
// ============================================================================
function buildG7Ch9() {
  const b = createBankBuilder('g7c9', 9100);

  // --- L1: جمع‌آوری داده‌ها و نمودارها ---
  // زاویه مرکزی نمودار دایره‌ای
  for (const [part, total] of [[9, 36], [12, 36], [6, 24], [10, 40], [15, 60], [8, 32], [18, 90], [14, 70], [15, 45], [20, 120]]) {
    const deg = (part / total) * 360;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `در یک نظرسنجی از ${fa(total)} نفر، ${fa(part)} نفر گزینه اول را انتخاب کرده‌اند. زاویه مرکزی این بخش در نمودار دایره‌ای چند درجه است؟`,
      correctText: `${fa(deg)} درجه`,
      distractors: [`${fa(deg / 2)} درجه`, `${fa(deg + 30)} درجه`, `${fa(Math.round((part / total) * 100))} درجه`],
      solution: `زاویه مرکزی = (${fa(part)} ÷ ${fa(total)}) × ۳۶۰ = ${fa(deg)} درجه.`,
    });
  }
  // تبدیل زاویه به درصد و برعکس
  for (const [deg, pct] of [[36, 10], [54, 15], [72, 20], [90, 25], [108, 30], [144, 40], [180, 50], [216, 60], [270, 75]]) {
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `در یک نمودار دایره‌ای، زاویه مرکزی یک بخش ${fa(deg)} درجه است. این بخش چند درصد از کل داده‌ها را شامل می‌شود؟`,
      correctText: `${fa(pct)} درصد`,
      distractors: [`${fa(pct + 5)} درصد`, `${fa(pct + 10)} درصد`, `${fa(deg / 2)} درصد`],
      solution: `درصد = (${fa(deg)} ÷ ۳۶۰) × ۱۰۰ = ${fa(pct)} درصد.`,
    });
  }
  // انتخاب نمودار مناسب
  const chartQ = [
    { q: 'برای نشان دادن روند تغییرات دمای هوا در طول روزهای یک هفته کدام نمودار مناسب‌تر است؟', ans: 'نمودار خط‌شکسته', d: ['نمودار دایره‌ای', 'نمودار ستونی', 'جدول چوب‌خط'], s: 'تغییرات در طول زمان بهترین نمایش را در نمودار خط‌شکسته دارد.' },
    { q: 'برای نشان دادن سهم (درصد) هر گروه خونی از کل دانش‌آموزان یک مدرسه کدام نمودار مناسب‌تر است؟', ans: 'نمودار دایره‌ای', d: ['نمودار خط‌شکسته', 'محور اعداد', 'نمودار نقطه‌ای'], s: 'نمایش سهم و درصد هر بخش نسبت به کل با نمودار دایره‌ای انجام می‌شود.' },
    { q: 'برای مقایسه تعداد دانش‌آموزان ثبت‌نام‌شده در رشته‌های ورزشی مختلف کدام نمودار مناسب‌تر است؟', ans: 'نمودار ستونی', d: ['نمودار خط‌شکسته', 'نمودار مختصاتی', 'نمودار برداری'], s: 'مقایسه فراوانی دسته‌های مجزا با نمودار ستونی انجام می‌شود.' },
  ];
  for (const item of chartQ) {
    b.addMcq({ cat: 'l1', level: 'ساده', prompt: item.q, correctText: item.ans, distractors: item.d, solution: item.s });
  }

  // --- L2: میانگین و تحلیل داده‌ها ---
  // محاسبه میانگین ۴ یا ۵ عدد
  const meanSets = [
    [12, 16, 18, 22], [10, 14, 16, 20, 25], [15, 17, 19, 21], [8, 12, 14, 18, 23],
    [11, 15, 19, 23], [14, 16, 18, 20, 22], [9, 13, 17, 21], [16, 18, 20, 22, 24]
  ];
  for (const arr of meanSets) {
    const sum = arr.reduce((s, v) => s + v, 0);
    const mean = sum / arr.length;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `میانگین داده‌های ${arr.map(fa).join('، ')} کدام است؟`,
      correctText: fa(mean),
      distractors: [fa(mean + 1), fa(mean - 1), fa(mean + 2), fa(sum)],
      solution: `مجموع داده‌ها = ${fa(sum)} و تعدادشان = ${fa(arr.length)} ← میانگین = ${fa(sum)} ÷ ${fa(arr.length)} = ${fa(mean)}.`,
    });
  }
  // یافتن داده مجهول از روی میانگین
  for (const [d1, d2, d3, mean] of [[14, 18, 16, 17], [12, 15, 19, 16], [10, 14, 18, 15], [17, 19, 15, 18], [13, 17, 20, 16], [11, 16, 18, 15], [15, 19, 14, 17], [18, 20, 14, 17]]) {
    const x = 4 * mean - (d1 + d2 + d3);
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `میانگین ۴ عدد ${fa(d1)}، ${fa(d2)}، ${fa(d3)} و x برابر ${fa(mean)} است. مقدار x کدام است؟`,
      correctText: fa(x),
      distractors: [fa(x + 1), fa(x - 1), fa(x + 2), fa(mean)],
      solution: `مجموع ۴ عدد = ۴ × ${fa(mean)} = ${fa(4 * mean)}. پس x = ${fa(4 * mean)} − (${fa(d1)}+${fa(d2)}+${fa(d3)}) = ${fa(4 * mean)} − ${fa(d1 + d2 + d3)} = ${fa(x)}.`,
    });
  }
  // اثر اضافه یا ضرب عدد ثابت روی میانگین
  for (const [m, k] of [[14, 3], [16, 5], [12, 4], [18, 2], [15, 6], [20, 7]]) {
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `میانگین ۵ عدد برابر ${fa(m)} است. اگر به هر یک از این عددها ${fa(k)} واحد اضافه کنیم، میانگین جدید کدام است؟`,
      correctText: fa(m + k),
      distractors: [fa(m + 5 * k), fa(m), fa(m * k)],
      solution: `با اضافه کردن یک عدد ثابت (${fa(k)}) به همه داده‌ها، میانگین نیز دقیقاً به همان اندازه افزایش می‌یابد: ${fa(m)} + ${fa(k)} = ${fa(m + k)}.`,
    });
  }
  // دامنه تغییرات
  for (const arr of [[7, 19, 12, 25, 14], [11, 28, 15, 9, 22], [14, 32, 18, 27, 10], [6, 21, 13, 29, 17]]) {
    const range = Math.max(...arr) - Math.min(...arr);
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `دامنه تغییرات داده‌های ${arr.map(fa).join('، ')} کدام است؟`,
      correctText: fa(range),
      distractors: [fa(range + 2), fa(Math.max(...arr)), fa(Math.min(...arr))],
      solution: `دامنه تغییرات = بزرگ‌ترین داده − کوچک‌ترین داده = ${fa(Math.max(...arr))} − ${fa(Math.min(...arr))} = ${fa(range)}.`,
    });
  }

  // --- L3: احتمال و اندازه‌گیری شانس ---
  // پرتاب یک تاس (پیشامدهای مختلف)
  const dieEvents = [
    { q: 'در پرتاب یک تاس سالم، احتمال آمدن عدد اول کدام است؟', num: 3, den: 6, s: 'عددهای اول تاس: {۲، ۳، ۵} (۳ حالت از ۶) ← ۳/۶ = ۱/۲.' },
    { q: 'در پرتاب یک تاس سالم، احتمال آمدن عدد زوج کدام است؟', num: 3, den: 6, s: 'عددهای زوج تاس: {۲، ۴، ۶} ← ۳/۶ = ۱/۲.' },
    { q: 'در پرتاب یک تاس سالم، احتمال آمدن عدد مضرب ۳ کدام است؟', num: 2, den: 6, s: 'مضرب‌های ۳ روی تاس: {۳، ۶} ← ۲/۶ = ۱/۳.' },
    { q: 'در پرتاب یک تاس سالم، احتمال آمدن عدد بزرگ‌تر از ۴ کدام است؟', num: 2, den: 6, s: 'عددهای بزرگ‌تر از ۴: {۵، ۶} ← ۲/۶ = ۱/۳.' },
    { q: 'در پرتاب یک تاس سالم، احتمال آمدن عدد کوچک‌تر از ۵ کدام است؟', num: 4, den: 6, s: 'عددهای کوچک‌تر از ۵: {۱، ۲، ۳، ۴} ← ۴/۶ = ۲/۳.' },
    { q: 'در پرتاب یک تاس سالم، احتمال آمدن عدد مرکب کدام است؟', num: 2, den: 6, s: 'عددهای مرکب تاس: {۴، ۶} (عدد ۱ نه اول است و نه مرکب) ← ۲/۶ = ۱/۳.' },
    { q: 'در پرتاب یک تاس سالم، احتمال آمدن شمارنده عدد ۶ کدام است؟', num: 4, den: 6, s: 'شمارنده‌های ۶: {۱، ۲، ۳، ۶} ← ۴/۶ = ۲/۳.' },
    { q: 'در پرتاب یک تاس سالم، احتمال آمدن عدد ۵ کدام است؟', num: 1, den: 6, s: 'فقط یک حالت مطلوب از ۶ حالت ← ۱/۶.' },
  ];
  for (const ev of dieEvents) {
    const ans = fracStr(ev.num, ev.den);
    const d = ['۱/۶', '۱/۳', '۱/۲', '۲/۳', '۵/۶'].filter((x) => x !== ans);
    b.addMcq({ cat: 'l3', level: 'ساده', prompt: ev.q, correctText: ans, distractors: d, solution: ev.s });
  }
  // احتمال متمم (اعشاری)
  for (const p of [0.2, 0.25, 0.35, 0.4, 0.65, 0.72, 0.85, 0.15]) {
    const comp = Math.round((1 - p) * 100) / 100;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `اگر احتمال پیروزی یک تیم برابر ${fa(p)} باشد، احتمال پیروز نشدن آن کدام است؟`,
      correctText: fa(comp),
      distractors: [fa(p), fa(Math.round((comp + 0.1) * 100) / 100), fa(Math.round((1 + p) * 100) / 100)],
      solution: `احتمال متمم = ۱ − ${fa(p)} = ${fa(comp)}.`,
    });
  }
  // انتخاب کارت از ۱ تا N
  for (const [N, div] of [[20, 4], [30, 5], [24, 6], [15, 3], [40, 8], [18, 3]]) {
    const fav = Math.floor(N / div);
    const ans = fracStr(fav, N);
    const d = [fracStr(fav + 1, N), fracStr(fav - 1, N), fracStr(div, N), fracStr(1, div + 1)].filter((x) => x !== ans);
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `از میان کارت‌های شماره‌گذاری شده ۱ تا ${fa(N)}، یک کارت به تصادف برمی‌داریم. احتمال این‌که شماره کارت مضرب ${fa(div)} باشد کدام است؟`,
      correctText: ans,
      distractors: d,
      solution: `تعداد مضرب‌های ${fa(div)} از ۱ تا ${fa(N)} برابر ${fa(fav)} است ← احتمال = ${fa(fav)}/${fa(N)} = ${ans}.`,
    });
  }

  // --- L4: سکه، دو تاس، چرخنده و کیسه ---
  // کیسه مهره
  for (const [r, bl, g] of [[5, 3, 2], [4, 6, 2], [3, 5, 4], [6, 4, 5], [7, 5, 3], [2, 6, 4], [8, 4, 4], [5, 7, 6]]) {
    const tot = r + bl + g;
    const ans = fracStr(r, tot);
    const d = [fracStr(bl, tot), fracStr(g, tot), fracStr(r + bl, tot), fracStr(r, bl + g)].filter((x) => x !== ans);
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `در کیسه‌ای ${fa(r)} مهره قرمز، ${fa(bl)} مهره آبی و ${fa(g)} مهره سبز وجود دارد. یک مهره به تصادف بیرون می‌آوریم. احتمال قرمز بودن آن کدام است؟`,
      correctText: ans,
      distractors: d,
      solution: `تعداد کل مهره‌ها = ${fa(r)} + ${fa(bl)} + ${fa(g)} = ${fa(tot)}. احتمال قرمز = ${fa(r)}/${fa(tot)} = ${ans}.`,
    });
  }
  // دو تاس: مجموع برابر s
  for (const [s, fav] of [[4, 3], [5, 4], [6, 5], [7, 6], [8, 5], [9, 4], [10, 3], [11, 2], [12, 1]]) {
    const ans = fracStr(fav, 36);
    const d = ['۱/۳۶', '۱/۱۸', '۱/۱۲', '۱/۹', '۵/۳۶', '۱/۶'].filter((x) => x !== ans);
    b.addMcq({
      cat: 'l4', level: 'پیشرفته',
      prompt: `دو تاس سالم را هم‌زمان پرتاب می‌کنیم. احتمال این‌که مجموع دو عدد رو شده برابر ${fa(s)} شود کدام است؟`,
      correctText: ans,
      distractors: d,
      solution: `تعداد کل حالت‌های دو تاس ۳۶ است و تعداد حالت‌هایی که مجموعشان ${fa(s)} می‌شود برابر ${fa(fav)} است ← احتمال = ${fa(fav)}/۳۶ = ${ans}.`,
    });
  }
  // دو سکه و چرخنده
  const miscProb = [
    { q: 'در پرتاب دو سکه هم‌زمان، احتمال این‌که دقیقاً یکی رو و یکی پشت بیاید کدام است؟', ans: '۱/۲', d: ['۱/۴', '۱/۳', '۳/۴'], s: 'فضای نمونه ۴ حالت دارد و دو حالت (رو، پشت) و (پشت، رو) مطلوب‌اند ← ۲/۴ = ۱/۲.' },
    { q: 'در پرتاب دو سکه هم‌زمان، احتمال این‌که هر دو پشت بیایند کدام است؟', ans: '۱/۴', d: ['۱/۲', '۱/۳', '۳/۴'], s: 'تنها ۱ حالت از ۴ حالت ممکن (پشت، پشت) است ← ۱/۴.' },
    { q: 'در پرتاب دو تاس، احتمال این‌که هر دو تاس عدد یکسانی بیایند (جفت آمدن) کدام است؟', ans: '۱/۶', d: ['۱/۱۲', '۱/۳۶', '۱/۳'], s: '۶ حالت جفت از ۳۶ حالت کل وجود دارد ← ۶/۳۶ = ۱/۶.' },
    { q: 'چرخنده‌ای دایره‌ای دارای بخشی به زاویه ۹۰ درجه با رنگ قرمز است. احتمال ایستادن عقربه روی رنگ قرمز کدام است؟', ans: '۱/۴', d: ['۱/۳', '۱/۲', '۱/۹'], s: 'احتمال = ۹۰ ÷ ۳۶۰ = ۱/۴.' },
    { q: 'چرخنده‌ای دایره‌ای دارای بخشی به زاویه ۱۲۰ درجه با رنگ آبی است. احتمال ایستادن عقربه روی رنگ آبی کدام است؟', ans: '۱/۳', d: ['۱/۴', '۱/۲', '۲/۳'], s: 'احتمال = ۱۲۰ ÷ ۳۶۰ = ۱/۳.' },
    { q: 'یک سکه و یک تاس را هم‌زمان پرتاب می‌کنیم. تعداد کل حالت‌های ممکن (فضای نمونه) چندتاست؟', ans: '۱۲ حالت', d: ['۸ حالت', '۶ حالت', '۳۶ حالت'], s: 'طبق اصل ضرب: ۲ × ۶ = ۱۲ حالت.' },
  ];
  for (const item of miscProb) {
    b.addMcq({ cat: 'l4', level: 'امتحانی', prompt: item.q, correctText: item.ans, distractors: item.d, solution: item.s });
  }

  // --- Descriptive Practice (24 questions) ---
  for (const [p1, p2, p3] of [[12, 18, 6], [10, 15, 25], [8, 16, 16], [15, 20, 25], [9, 18, 9], [14, 21, 35]]) {
    const tot = p1 + p2 + p3;
    b.addDesc({
      cat: 'l1', level: 'امتحانی',
      prompt: `در یک کلاس، ${fa(p1)} نفر به فوتبال، ${fa(p2)} نفر به والیبال و ${fa(p3)} نفر به بسکتبال علاقه دارند. زاویه مرکزی هر سه بخش را برای رسم نمودار دایره‌ای محاسبه کنید.`,
      solution: `تعداد کل = ${fa(tot)} نفر. زاویه فوتبال = (${fa(p1)}/${fa(tot)})×۳۶۰ = ${fa(Math.round((p1 / tot) * 360))}°؛ والیبال = ${fa(Math.round((p2 / tot) * 360))}°؛ بسکتبال = ${fa(Math.round((p3 / tot) * 360))}°. (مجموع = ۳۶۰°).`,
    });
  }
  for (const [n, m, nextV] of [[4, 16, 21], [5, 14, 20], [4, 17, 12], [5, 18, 12], [3, 15, 19], [4, 15, 20]]) {
    const newMean = Math.round(((n * m + nextV) / (n + 1)) * 100) / 100;
    b.addDesc({
      cat: 'l2', level: 'امتحانی',
      prompt: `میانگین ${fa(n)} نمره دانش‌آموزی برابر ${fa(m)} است. اگر نمره بعدی او ${fa(nextV)} باشد، میانگین جدید را با راه‌حل کامل حساب کنید.`,
      solution: `مجموع ${fa(n)} نمره اول = ${fa(n)} × ${fa(m)} = ${fa(n * m)}. مجموع جدید = ${fa(n * m)} + ${fa(nextV)} = ${fa(n * m + nextV)}. میانگین جدید = ${fa(n * m + nextV)} ÷ ${fa(n + 1)} = ${fa(newMean)}.`,
    });
  }
  for (const [r, bl, g] of [[5, 4, 3], [6, 3, 6], [4, 5, 1], [7, 3, 5], [8, 4, 8], [3, 6, 3]]) {
    const tot = r + bl + g;
    b.addDesc({
      cat: 'l3', level: 'ساده',
      prompt: `در کیسه‌ای ${fa(r)} مهره قرمز، ${fa(bl)} مهره آبی و ${fa(g)} مهره سبز است. یک مهره به تصادف برمی‌داریم. احتمال قرمز بودن و احتمال آبی نبودن مهره را حساب کنید.`,
      solution: `تعداد کل = ${fa(tot)}. احتمال قرمز = ${fa(r)}/${fa(tot)} = ${fracStr(r, tot)}. تعداد غیرآبی = ${fa(r + g)} ← احتمال آبی نبودن = ${fa(r + g)}/${fa(tot)} = ${fracStr(r + g, tot)}.`,
    });
  }
  for (const [s, fav] of [[6, 5], [7, 6], [8, 5], [9, 4], [5, 4], [10, 3]]) {
    b.addDesc({
      cat: 'l4', level: 'پیشرفته',
      prompt: `دو تاس را با هم پرتاب می‌کنیم. الف) تعداد کل حالت‌های ممکن چقدر است؟ ب) احتمال این‌که مجموع دو عدد برابر ${fa(s)} شود را با نوشتن حالت‌های مطلوب به دست آورید.`,
      solution: `الف) فضای نمونه ۶ × ۶ = ۳۶ حالت دارد. ب) تعداد زوج‌هایی که مجموعشان ${fa(s)} می‌شود برابر ${fa(fav)} حالت است. بنابراین احتمال = ${fa(fav)}/۳۶ = ${fracStr(fav, 36)}.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

const BANKS_G7 = {
  'g7-ch1': buildG7Ch1(),
  'g7-ch2': buildG7Ch2(),
  'g7-ch3': buildG7Ch3(),
  'g7-ch6': buildG7Ch6(),
  'g7-ch7': buildG7Ch7(),
  'g7-ch8': buildG7Ch8(),
  'g7-ch9': buildG7Ch9(),
};

module.exports = BANKS_G7;
