'use strict';

/**
 * Grade 9 (پایه نهم) — Complete Verified Question Banks for all 7 remaining chapters:
 * g9-ch1, g9-ch2, g9-ch3, g9-ch5, g9-ch6, g9-ch7, g9-ch8
 * Every chapter has 85+ MCQs (openPractice) and 22+ Descriptive questions (descriptivePractice).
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

function fracStr(num, den) {
  if (den < 0) { num = -num; den = -den; }
  const g = gcd(Math.abs(num), den);
  num /= g; den /= g;
  if (den === 1) return fa(num);
  return `${fa(num)}/${fa(den)}`;
}

function signedTerm(n, variable = '') {
  if (n === 0) return '';
  const sign = n > 0 ? '+ ' : '- ';
  const abs = Math.abs(n);
  if (variable) return `${sign}${abs === 1 ? '' : fa(abs)}${variable}`;
  return `${sign}${fa(abs)}`;
}

function leadTerm(n, variable = '') {
  if (n === 0) return '۰';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (variable) return `${sign}${abs === 1 ? '' : fa(abs)}${variable}`;
  return `${sign}${fa(abs)}`;
}

function linExpr(a, b, v = 'x') {
  if (a === 0) return fa(b);
  const f = leadTerm(a, v);
  if (b === 0) return f;
  return `${f} ${signedTerm(b)}`;
}

function quadExpr(a, b, c, v = 'x') {
  const parts = [];
  if (a !== 0) parts.push(leadTerm(a, `${v}²`));
  if (b !== 0) parts.push(parts.length ? signedTerm(b, v) : leadTerm(b, v));
  if (c !== 0) parts.push(parts.length ? signedTerm(c) : leadTerm(c));
  return parts.length ? parts.join(' ') : '۰';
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
// 1) g9-ch1 — فصل ۱: مجموعه‌ها
// ============================================================================
function buildG9Ch1() {
  const b = createBankBuilder('g9c1', 9100);

  // --- L1: معرفی مجموعه و عضویت ---
  const l1Curated = [
    {
      level: 'ساده',
      prompt: 'کدام‌یک از عبارت‌های زیر یک مجموعه مشخص را تعریف می‌کند؟',
      correctText: 'عددهای اول یک‌رقمی',
      distractors: ['دانش‌آموزان باهوش کلاس نهم', 'کتاب‌های جالب کتابخانه', 'عددهای خیلی بزرگ'],
      solution: 'مجموعه باید معیار کاملاً مشخص و غیرسلیقه‌ای داشته باشد. اعداد اول یک‌رقمی دقیقاً {۲، ۳، ۵، ۷} هستند.',
    },
    {
      level: 'ساده',
      prompt: 'کدام مجموعه زیر تهی (∅) است؟',
      correctText: 'مجموعه اعداد طبیعی بین ۴ و ۵',
      distractors: ['{۰}', '{∅}', 'مجموعه اعداد اول زوج'],
      solution: 'هیچ عدد طبیعی بین ۴ و ۵ وجود ندارد. {۰} و {∅} هر دو یک عضو دارند و عدد اول زوج {۲} است.',
    },
    {
      level: 'متوسط',
      prompt: 'تعداد اعضای مجموعه A = {۱، ۲، {۱، ۲}، {۳}، ۲، ۱} برابر کدام است؟',
      correctText: '۴',
      distractors: ['۶', '۵', '۳'],
      solution: 'پس از حذف اعضای تکراری، اعضای متمایز عبارت‌اند از: ۱، ۲، {۱، ۲} و {۳}؛ یعنی ۴ عضو.',
    },
    {
      level: 'متوسط',
      prompt: 'تعداد اعضای مجموعه B = {∅، {∅}، ۰، {۰، ۱}} چقدر است؟',
      correctText: '۴',
      distractors: ['۳', '۲', '۵'],
      solution: 'هر چهار عضو ∅، {∅}، ۰ و {۰، ۱} با یکدیگر متفاوت هستند؛ پس n(B) = ۴.',
    },
    {
      level: 'امتحانی',
      prompt: 'کدام گزینه درباره مجموعه {∅} صحیح است؟',
      correctText: 'مجموعه‌ای تک‌عضوی است که عضوش ∅ است',
      distractors: ['همان مجموعه تهی است و صفر عضو دارد', 'دو عضو دارد', 'اصلاً مجموعه نیست'],
      solution: 'مجموعه {∅} دارای یک عضو (یعنی ∅) است و با مجموعه تهی ∅ برابر نیست.',
    },
    {
      level: 'متوسط',
      prompt: 'مجموعه شمارنده‌های اول عدد ۲۱۰ با کدام مجموعه برابر است؟',
      correctText: '{۲، ۳، ۵، ۷}',
      distractors: ['{۱، ۲، ۳، ۵، ۷}', '{۲، ۳، ۵}', '{۲، ۳، ۷}'],
      solution: '۲۱۰ = ۲ × ۳ × ۵ × ۷ و عدد ۱ اول نیست؛ پس مجموعه شمارنده‌های اول {۲، ۳، ۵، ۷} است.',
    },
  ];
  for (const q of l1Curated) b.addMcq({ cat: 'l1', ...q });

  // Parametric L1: Equal sets {a, x + d} = {c, a}
  for (const [a, d, xVal] of [
    [3, 2, 5], [4, 3, 7], [5, -2, 9], [2, 4, 6], [7, -3, 11],
    [6, 5, 4], [8, -4, 10], [9, 1, 12], [1, 6, 8], [10, -5, 13],
  ]) {
    const c = xVal + d;
    if (c === a) continue;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `اگر دو مجموعه {${fa(a)}، ${linExpr(1, d)}} و {${fa(c)}، ${fa(a)}} با هم برابر باشند، مقدار x کدام است؟`,
      correctText: fa(xVal),
      distractors: [fa(xVal + d), fa(xVal - d), fa(c + a), fa(xVal + 2)],
      solution: `برای تساوی دو مجموعه باید ${linExpr(1, d)} = ${fa(c)} باشد؛ پس x = ${fa(xVal)}.`,
    });
  }

  // Parametric L1: Cardinality of sets with repeated digits of a number
  for (const [num, uniq] of [
    ['۱۲۲۳۳۳', 3], ['۴۵۵۴۶', 3], ['۱۰۲۰۳۰۴', 5], ['۷۷۸۸۹۹', 3],
    ['۱۲۳۴۵۴۳', 5], ['۹۰۹۱۱۲', 4], ['۵۵۵۵۵', 1], ['۱۳۵۷۹۷', 5],
  ]) {
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `تعداد اعضای مجموعه ارقام عدد ${num} کدام است؟`,
      correctText: fa(uniq),
      distractors: [fa(num.length), fa(uniq + 1), fa(Math.max(1, uniq - 1)), fa(uniq + 2)],
      solution: `در مجموعه، ارقام تکراری فقط یک بار شمارش می‌شوند؛ پس تعداد اعضای متمایز برابر ${fa(uniq)} است.`,
    });
  }

  // --- L2: مجموعه‌های عددی و نماد ریاضی ---
  const l2Curated = [
    {
      level: 'ساده',
      prompt: 'کدام رابطه بین مجموعه‌های عددی صحیح است؟',
      correctText: 'N ⊆ W ⊆ Z ⊆ Q',
      distractors: ['W ⊆ N ⊆ Z ⊆ Q', 'Z ⊆ W ⊆ N ⊆ Q', 'Q ⊆ Z ⊆ W ⊆ N'],
      solution: 'هر عدد طبیعی حسابی، هر عدد حسابی صحیح و هر عدد صحیح گویا است: N ⊆ W ⊆ Z ⊆ Q.',
    },
    {
      level: 'ساده',
      prompt: 'تفاوت مجموعه اعداد حسابی (W) و مجموعه اعداد طبیعی (N) در کدام عضو است؟',
      correctText: 'عدد ۰',
      distractors: ['عدد ۱', 'عدد -۱', 'هیچ تفاوتی ندارند'],
      solution: 'W = {۰، ۱، ۲، ...} و N = {۱، ۲، ۳، ...}؛ پس W − N = {۰}.',
    },
    {
      level: 'متوسط',
      prompt: 'کدام عضو در مجموعه A = {x ∈ Z | -۳ ≤ x < ۲} قرار ندارد؟',
      correctText: '۲',
      distractors: ['-۳', '۰', '۱'],
      solution: 'چون علامت کنار ۲ اکید (<) است، خود ۲ عضو مجموعه نیست. A = {-۳، -۲، -۱، ۰، ۱}.',
    },
  ];
  for (const q of l2Curated) b.addMcq({ cat: 'l2', ...q });

  // Parametric L2: Count elements in {x ∈ Z | low ≤ x < high}
  for (const [low, high] of [
    [-4, 3], [-5, 4], [-3, 5], [-6, 2], [-2, 6], [-7, 1], [-4, 6], [-8, 0], [-1, 7],
  ]) {
    const cnt = high - low;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `مجموعه A = {x ∈ Z | ${fa(low)} ≤ x < ${fa(high)}} چند عضو دارد؟`,
      correctText: fa(cnt),
      distractors: [fa(cnt + 1), fa(cnt - 1), fa(cnt + 2)],
      solution: `اعداد صحیح از ${fa(low)} تا ${fa(high - 1)} شامل (${fa(high - 1)} − (${fa(low)})) + ۱ = ${fa(cnt)} عضو هستند.`,
    });
  }

  // Parametric L2: Sum of elements in {ax + c | x ∈ N, x ≤ k}
  for (const [a, c, k] of [
    [2, 1, 4], [2, -1, 5], [3, 1, 3], [3, -2, 4], [2, 3, 4],
    [4, -1, 3], [2, 0, 5], [3, 2, 3], [5, -3, 3], [2, 5, 4],
  ]) {
    const elems = [];
    let sum = 0;
    for (let x = 1; x <= k; x++) {
      const val = a * x + c;
      elems.push(val);
      sum += val;
    }
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `مجموع اعضای مجموعه A = {${linExpr(a, c)} | x ∈ N , x ≤ ${fa(k)}} کدام است؟`,
      correctText: fa(sum),
      distractors: [fa(sum + a), fa(sum - a), fa(sum + k), fa(sum - c)],
      solution: `برای x ∈ {۱، ...، ${fa(k)}} اعضای مجموعه برابر {${elems.map(fa).join('، ')}} هستند که مجموع آن‌ها ${fa(sum)} می‌شود.`,
    });
  }

  // --- L3: زیرمجموعه ---
  const l3Curated = [
    {
      level: 'متوسط',
      prompt: 'اگر A = {۱، ۲، {۳}} باشد، کدام عبارت زیر نادرست است؟',
      correctText: '۳ ∈ A',
      distractors: ['{۳} ∈ A', '{۱، ۲} ⊆ A', '∅ ⊆ A'],
      solution: 'در مجموعه A، عضو سوم برابر {۳} است نه خود عدد ۳؛ بنابراین ۳ ∉ A.',
    },
    {
      level: 'ساده',
      prompt: 'مجموعه تهی (∅) چند زیرمجموعه دارد؟',
      correctText: '۱',
      distractors: ['۰', '۲', 'بی‌شمار'],
      solution: 'تعداد زیرمجموعه‌های مجموعه ۰ عضوی برابر ۲⁰ = ۱ است (فقط خود ∅).',
    },
    {
      level: 'پیشرفته',
      prompt: 'اگر A ⊆ B و B ⊆ A باشد، کدام نتیجه حتماً درست است؟',
      correctText: 'A = B',
      distractors: ['A ∩ B = ∅', 'n(A) < n(B)', 'B = ∅'],
      solution: 'برابری دو مجموعه معادل این است که هر یک زیرمجموعه دیگری باشد.',
    },
  ];
  for (const q of l3Curated) b.addMcq({ cat: 'l3', ...q });

  // Parametric L3: 2^n subsets
  for (const n of [2, 3, 4, 5, 6, 7, 8]) {
    const total = Math.pow(2, n);
    b.addMcq({
      cat: 'l3', level: n <= 5 ? 'ساده' : 'متوسط',
      prompt: `مجموعه‌ای با ${fa(n)} عضو متمایز، چند زیرمجموعه دارد؟`,
      correctText: fa(total),
      distractors: [fa(n * 2), fa(total - 1), fa(n * n), fa(total / 2)],
      solution: `تعداد زیرمجموعه‌های یک مجموعه n عضوی برابر ۲ⁿ است: ۲ به توان ${fa(n)} برابر ${fa(total)} می‌شود.`,
    });
  }

  // Parametric L3: Non-empty subsets 2^n - 1
  for (const n of [3, 4, 5, 6, 7]) {
    const ans = Math.pow(2, n) - 1;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `یک مجموعه ${fa(n)} عضوی چند زیرمجموعه «ناتهی» دارد؟`,
      correctText: fa(ans),
      distractors: [fa(ans + 1), fa(ans - 1), fa(Math.pow(2, n - 1))],
      solution: `تعداد کل زیرمجموعه‌ها ۲ به توان ${fa(n)} یعنی ${fa(ans + 1)} است؛ با حذف مجموعه تهی، ${fa(ans)} زیرمجموعه ناتهی می‌ماند.`,
    });
  }

  // Parametric L3: Reverse — given 2^n find n
  for (const n of [3, 4, 5, 6, 7, 8]) {
    const total = Math.pow(2, n);
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `اگر مجموعه‌ای دقیقاً ${fa(total)} زیرمجموعه داشته باشد، تعداد اعضای آن کدام است؟`,
      correctText: `${fa(n)} عضو`,
      distractors: [`${fa(n + 1)} عضو`, `${fa(n - 1)} عضو`, `${fa(total / 2)} عضو`],
      solution: `۲ⁿ = ${fa(total)} ← n = ${fa(n)} عضو.`,
    });
  }

  // Parametric L3: Subsets containing a specific element 2^(n-1)
  for (const n of [4, 5, 6, 7]) {
    const ans = Math.pow(2, n - 1);
    b.addMcq({
      cat: 'l3', level: 'پیشرفته',
      prompt: `مجموعه A دارای ${fa(n)} عضو است و عدد ۵ یکی از اعضای آن است. چند زیرمجموعه از A شامل عدد ۵ هستند؟`,
      correctText: fa(ans),
      distractors: [fa(ans * 2), fa(ans - 1), fa(ans / 2)],
      solution: `چون حضور عضو ۵ قطعی است، برای ${fa(n - 1)} عضو باقی‌مانده ۲ به توان ${fa(n - 1)} = ${fa(ans)} حالت وجود دارد.`,
    });
  }

  // --- L4: اجتماع، اشتراک، تفاضل و احتمال ---
  // Inclusion-exclusion: find n(A ∪ B)
  for (const [na, nb, inter] of [
    [10, 8, 3], [12, 9, 4], [15, 11, 5], [14, 13, 6], [20, 12, 7],
    [18, 16, 9], [9, 7, 2], [25, 15, 10],
  ]) {
    const uni = na + nb - inter;
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `اگر n(A) = ${fa(na)}، n(B) = ${fa(nb)} و n(A ∩ B) = ${fa(inter)} باشد، مقدار n(A ∪ B) کدام است؟`,
      correctText: fa(uni),
      distractors: [fa(na + nb), fa(na + nb + inter), fa(uni - inter)],
      solution: `n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = ${fa(na)} + ${fa(nb)} − ${fa(inter)} = ${fa(uni)}.`,
    });
  }

  // Find n(A - B)
  for (const [na, inter] of [[12, 5], [15, 6], [20, 8], [18, 7], [9, 4], [24, 11]]) {
    const diff = na - inter;
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `اگر n(A) = ${fa(na)} و n(A ∩ B) = ${fa(inter)} باشد، تعداد اعضای A − B چقدر است؟`,
      correctText: fa(diff),
      distractors: [fa(na + inter), fa(inter), fa(diff + 2)],
      solution: `n(A − B) = n(A) − n(A ∩ B) = ${fa(na)} − ${fa(inter)} = ${fa(diff)}.`,
    });
  }

  // Word problem: neither math nor science
  for (const [tot, m, s, both] of [
    [30, 18, 15, 7], [32, 20, 14, 6], [28, 16, 15, 8], [35, 22, 18, 10],
    [40, 25, 20, 9], [25, 14, 12, 5],
  ]) {
    const union = m + s - both;
    const neither = tot - union;
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `در کلاسی ${fa(tot)} نفره، ${fa(m)} نفر به ریاضی، ${fa(s)} نفر به علوم و ${fa(both)} نفر به هر دو درس علاقه دارند. چند نفر به هیچ‌کدام علاقه ندارند؟`,
      correctText: `${fa(neither)} نفر`,
      distractors: [`${fa(neither + both)} نفر`, `${fa(tot - m)} نفر`, `${fa(Math.max(1, neither - 2))} نفر`],
      solution: `علاقه‌مند به حداقل یک درس: ${fa(m)} + ${fa(s)} − ${fa(both)} = ${fa(union)}. پس هیچ‌کدام: ${fa(tot)} − ${fa(union)} = ${fa(neither)} نفر.`,
    });
  }

  // Probability questions
  const probQs = [
    {
      level: 'ساده',
      prompt: 'در پرتاب یک تاس سالم، احتمال آمدن عددی اول کدام است؟',
      correctText: '۱/۲',
      distractors: ['۱/۳', '۲/۳', '۱/۶'],
      solution: 'اعداد اول تاس {۲، ۳، ۵} هستند (۳ حالت از ۶ حالت) ← ۳/۶ = ۱/۲.',
    },
    {
      level: 'ساده',
      prompt: 'در پرتاب یک تاس سالم، احتمال آمدن عددی بزرگ‌تر از ۴ کدام است؟',
      correctText: '۱/۳',
      distractors: ['۱/۲', '۲/۳', '۱/۶'],
      solution: 'اعداد بزرگ‌تر از ۴ عبارت‌اند از {۵، ۶} ← ۲/۶ = ۱/۳.',
    },
    {
      level: 'متوسط',
      prompt: 'در کیسه‌ای ۴ مهره قرمز، ۵ مهره آبی و ۳ مهره سبز وجود دارد. اگر مهره‌ای تصادفی برداریم، احتمال اینکه آبی نباشد کدام است؟',
      correctText: '۷/۱۲',
      distractors: ['۵/۱۲', '۱/۳', '۳/۴'],
      solution: 'کل مهره‌ها ۱۲ تاست و تعداد غیرآبی‌ها ۴ + ۳ = ۷ تاست؛ پس احتمال ۷/۱۲ است.',
    },
    {
      level: 'متوسط',
      prompt: 'اگر A ⊆ B باشد، آنگاه حاصل (A ∩ B) ∪ (A − B) برابر کدام است؟',
      correctText: 'A',
      distractors: ['B', '∅', 'B − A'],
      solution: 'چون A ⊆ B است، A ∩ B = A و A − B = ∅؛ پس اجتماع آن‌ها برابر A است.',
    },
  ];
  for (const q of probQs) b.addMcq({ cat: 'l4', ...q });

  // --- Descriptive Practice (24 items) ---
  for (const [k, a, c] of [[4, 2, -1], [5, 3, 1], [4, 2, 3], [3, 4, -2], [5, 2, 0], [4, 3, -2]]) {
    const arr = [];
    for (let x = 1; x <= k; x++) arr.push(a * x + c);
    b.addDesc({
      cat: 'l2', level: 'ساده',
      prompt: `اعضای مجموعه A = {${linExpr(a, c)} | x ∈ N , x ≤ ${fa(k)}} را با نوشتن مراحل کامل مشخص کنید.`,
      solution: `مقادیر مجاز x عبارت‌اند از ۱ تا ${fa(k)}. با جایگذاری در ${linExpr(a, c)} به دست می‌آید: A = {${arr.map(fa).join('، ')}}.`,
    });
  }
  for (const [elems, n] of [
    ['{a, b, c}', 3], ['{۱، ۲، ۳}', 3], ['{۲، ۴، ۶}', 3], ['{x, y}', 2], ['{۵، ۱۰، ۱۵}', 3], ['{m, n, p}', 3],
  ]) {
    b.addDesc({
      cat: 'l3', level: 'متوسط',
      prompt: `همه زیرمجموعه‌های مجموعه A = ${elems} را بنویسید و با فرمول ۲ⁿ تعداد آن‌ها را بررسی کنید.`,
      solution: `چون n(A) = ${fa(n)} است، تعداد زیرمجموعه‌ها برابر ۲ به توان ${fa(n)} = ${fa(Math.pow(2, n))} خواهد بود (شامل مجموعه تهی ∅، زیرمجموعه‌های تک‌عضوی، دوعضوی و خود مجموعه A).`,
    });
  }
  for (const [aArr, bArr] of [
    [[1, 2, 3, 4, 5], [3, 4, 5, 6, 7]],
    [[2, 4, 6, 8], [4, 8, 10, 12]],
    [[1, 3, 5, 7, 9], [2, 3, 5, 7]],
    [[-2, -1, 0, 1, 2], [0, 1, 2, 3, 4]],
    [[1, 2, 3, 6], [1, 2, 4, 8]],
    [[3, 6, 9, 12], [2, 4, 6, 8, 12]],
  ]) {
    const setB = new Set(bArr);
    const inter = aArr.filter((x) => setB.has(x));
    const uni = Array.from(new Set([...aArr, ...bArr])).sort((x, y) => x - y);
    const diffAB = aArr.filter((x) => !setB.has(x));
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `اگر A = {${aArr.map(fa).join('، ')}} و B = {${bArr.map(fa).join('، ')}} باشد، مجموعه‌های A ∪ B، A ∩ B و A − B را بیابید و رابطه n(A ∪ B) = n(A) + n(B) − n(A ∩ B) را بررسی کنید.`,
      solution: `A ∩ B = {${inter.map(fa).join('، ')}}، A ∪ B = {${uni.map(fa).join('، ')}} و A − B = {${diffAB.map(fa).join('، ')}}. بررسی: ${fa(uni.length)} = ${fa(aArr.length)} + ${fa(bArr.length)} − ${fa(inter.length)} ✓`,
    });
  }
  for (const [tot, m, s, both] of [[36, 22, 18, 8], [40, 24, 21, 9], [30, 19, 14, 6], [28, 17, 15, 7], [45, 28, 22, 10], [32, 18, 16, 5]]) {
    const uni = m + s - both;
    b.addDesc({
      cat: 'l1', level: 'امتحانی',
      prompt: `در یک نظرسنجی بین ${fa(tot)} دانش‌آموز، ${fa(m)} نفر عضو تیم فوتبال، ${fa(s)} نفر عضو تیم والیبال و ${fa(both)} نفر عضو هر دو تیم هستند. با رسم نمودار ون تعداد کسانی که فقط فوتبال، فقط والیبال و هیچ‌کدام را بازی می‌کنند بیابید.`,
      solution: `فقط فوتبال: ${fa(m - both)} نفر | فقط والیبال: ${fa(s - both)} نفر | حداقل یکی: ${fa(uni)} نفر | هیچ‌کدام: ${fa(tot - uni)} نفر.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 2) g9-ch2 — فصل ۲: عددهای حقیقی
// ============================================================================
function buildG9Ch2() {
  const b = createBankBuilder('g9c2', 9200);

  // --- L1: عددهای گویا ---
  // Terminating vs repeating decimals
  const termFracs = [
    [3, 8], [7, 20], [9, 12], [11, 25], [6, 15], [13, 40], [21, 35], [17, 50],
  ];
  const repFracs = [
    [5, 12], [7, 15], [4, 9], [5, 14], [11, 30], [8, 21], [13, 18], [7, 24],
  ];
  for (let i = 0; i < termFracs.length; i++) {
    const [tn, td] = termFracs[i];
    const [r1n, r1d] = repFracs[i];
    const [r2n, r2d] = repFracs[(i + 1) % repFracs.length];
    const [r3n, r3d] = repFracs[(i + 2) % repFracs.length];
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `در میان کسرهای ${fa(tn)}/${fa(td)}، ${fa(r1n)}/${fa(r1d)}، ${fa(r2n)}/${fa(r2d)} و ${fa(r3n)}/${fa(r3d)} کدام‌یک نمایش اعشاری «مختوم» دارد؟`,
      correctText: `${fa(tn)}/${fa(td)}`,
      distractors: [`${fa(r1n)}/${fa(r1d)}`, `${fa(r2n)}/${fa(r2d)}`, `${fa(r3n)}/${fa(r3d)}`],
      solution: `کسر ${fa(tn)}/${fa(td)} پس از ساده‌سازی در مخرج فقط عامل‌های ۲ و ۵ دارد؛ پس نمایش اعشاری آن مختوم است.`,
    });
  }

  for (let i = 0; i < repFracs.length; i++) {
    const [rn, rd] = repFracs[i];
    const [t1n, t1d] = termFracs[i];
    const [t2n, t2d] = termFracs[(i + 1) % termFracs.length];
    const [t3n, t3d] = termFracs[(i + 2) % termFracs.length];
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `در میان کسرهای ${fa(rn)}/${fa(rd)}، ${fa(t1n)}/${fa(t1d)}، ${fa(t2n)}/${fa(t2d)} و ${fa(t3n)}/${fa(t3d)} کدام‌یک نمایش اعشاری «متناوب» دارد؟`,
      correctText: `${fa(rn)}/${fa(rd)}`,
      distractors: [`${fa(t1n)}/${fa(t1d)}`, `${fa(t2n)}/${fa(t2d)}`, `${fa(t3n)}/${fa(t3d)}`],
      solution: `در مخرج ساده‌شده کسر ${fa(rn)}/${fa(rd)} عامل اولی غیر از ۲ و ۵ وجود دارد؛ پس اعشار آن متناوب است.`,
    });
  }

  // Midpoint of two rationals
  for (const [n1, d1, n2, d2] of [
    [1, 2, 3, 4], [1, 3, 1, 2], [-1, 2, 1, 4], [2, 3, 5, 6],
    [1, 4, 3, 8], [-2, 3, 1, 3], [3, 5, 4, 5], [1, 5, 3, 10],
    [-3, 4, 1, 4], [2, 5, 1, 2], [5, 6, 7, 6], [-1, 3, 2, 3],
  ]) {
    const num = n1 * d2 + n2 * d1;
    const den = 2 * d1 * d2;
    const ans = fracStr(num, den);
    const dA = fracStr(num + 1, den);
    const dB = fracStr(num, den / 2);
    const dC = fracStr(num - 1, den);
    const dD = fracStr(num + 2, den);
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `کدام عدد گویا دقیقاً وسط دو عدد ${fracStr(n1, d1)} و ${fracStr(n2, d2)} قرار دارد؟`,
      correctText: ans,
      distractors: [dA, dB, dC, dD],
      solution: `میانگین دو عدد برابر (${fracStr(n1, d1)} + ${fracStr(n2, d2)}) ÷ ۲ = ${ans} است.`,
    });
  }

  // --- L2: عددهای گنگ و حقیقی ---
  // Consecutive integers bounding sqrt(n)
  for (const [n, lo] of [
    [10, 3], [14, 3], [19, 4], [23, 4], [29, 5], [33, 5],
    [41, 6], [47, 6], [55, 7], [62, 7], [73, 8], [85, 9],
  ]) {
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `عدد گنگ √${fa(n)} بین کدام دو عدد صحیح متوالی قرار دارد؟`,
      correctText: `${fa(lo)} و ${fa(lo + 1)}`,
      distractors: [`${fa(lo - 1)} و ${fa(lo)}`, `${fa(lo + 1)} و ${fa(lo + 2)}`, `${fa(lo + 2)} و ${fa(lo + 3)}`],
      solution: `چون ${fa(lo * lo)} < ${fa(n)} < ${fa((lo + 1) * (lo + 1))} است، پس ${fa(lo)} < √${fa(n)} < ${fa(lo + 1)}.`,
    });
  }

  // Negative sqrt(-n) bounds
  for (const [n, lo] of [[11, 3], [21, 4], [30, 5], [42, 6], [58, 7], [70, 8]]) {
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `عدد -√${fa(n)} بین کدام دو عدد صحیح متوالی قرار دارد؟`,
      correctText: `-${fa(lo + 1)} و -${fa(lo)}`,
      distractors: [`-${fa(lo)} و -${fa(lo - 1)}`, `${fa(lo)} و ${fa(lo + 1)}`, `-${fa(lo + 2)} و -${fa(lo + 1)}`],
      solution: `چون ${fa(lo)} < √${fa(n)} < ${fa(lo + 1)} است، با قرینه کردن داریم: -${fa(lo + 1)} < -√${fa(n)} < -${fa(lo)}.`,
    });
  }

  // Pythagorean legs for sqrt(a^2 + b^2)
  for (const [a, c] of [[2, 1], [3, 1], [3, 2], [4, 1], [4, 2], [4, 3], [5, 1], [5, 2], [5, 3], [6, 1]]) {
    const n = a * a + c * c;
    if (Math.sqrt(n) === Math.floor(Math.sqrt(n))) continue;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `برای نمایش عدد √${fa(n)} روی محور اعداد با استفاده از قضیه فیثاغورس، مثلث قائم‌الزاویه‌ای با کدام اضلاع قائم رسم می‌کنیم؟`,
      correctText: `${fa(a)} و ${fa(c)}`,
      distractors: [`${fa(a)} و ${fa(c + 1)}`, `${fa(a - 1)} و ${fa(c + 2)}`, `${fa(a + 1)} و ${fa(c)}`],
      solution: `${fa(a)}² + ${fa(c)}² = ${fa(a * a)} + ${fa(c * c)} = ${fa(n)} ← وتر برابر √${fa(n)} می‌شود.`,
    });
  }

  // Rational vs Irrational identification
  const irratQs = [
    {
      level: 'ساده',
      prompt: 'کدام‌یک از اعداد زیر یک عدد «گنگ» (اصم) است؟',
      correctText: '√۱۲',
      distractors: ['√۲۵', '۲۲/۷', '۰٫۳۳۳...'],
      solution: '√۲۵ = ۵، ۲۲/۷ کسری و ۰٫۳۳۳... متناوب (۱/۳) همگی گویا هستند؛ اما √۱۲ = ۲√۳ گنگ است.',
    },
    {
      level: 'امتحانی',
      prompt: 'کدام‌یک از اعداد زیر یک عدد «گویا» است؟',
      correctText: '√(۹/۱۶)',
      distractors: ['√۱۰', 'π + ۱', '۲√۳'],
      solution: '√(۹/۱۶) = ۳/۴ یک عدد گویا است.',
    },
    {
      level: 'پیشرفته',
      prompt: 'حاصل عبارت (√۳ + √۲)(√۳ − √۲) به کدام مجموعه عددی تعلق دارد؟',
      correctText: 'اعداد طبیعی (N)',
      distractors: ['اعداد گنگ', 'اعداد صحیح منفی', 'هیچ‌کدام'],
      solution: 'با اتحاد مزدوج: (√۳)² − (√۲)² = ۳ − ۲ = ۱ که عددی طبیعی است.',
    },
    {
      level: 'متوسط',
      prompt: 'کدام جمله درباره مجموعه اعداد گویا (Q) و گنگ (Q\') صحیح است؟',
      correctText: 'اشتراک آن‌ها تهی و اجتماع آن‌ها برابر R است',
      distractors: ['عدد ۰ هم گویا و هم گنگ است', 'همه اعداد رادیکالی گنگ هستند', 'π همان ۳٫۱۴ است و گویا می‌باشد'],
      solution: 'هیچ عددی هم‌زمان گویا و گنگ نیست (Q ∩ Q\' = ∅) و اجتماع آن‌ها مجموعه اعداد حقیقی R را می‌سازد.',
    },
  ];
  for (const q of irratQs) b.addMcq({ cat: 'l2', ...q });

  // --- L3: قدر مطلق و تقریب ---
  // Distance |a - b|
  for (const [p, q] of [[-7, 5], [-12, -3], [8, -6], [-9, 4], [-15, 7], [11, -9], [-4, 13], [-10, -2]]) {
    const dist = Math.abs(p - q);
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `فاصله دو نقطه ${fa(p)} و ${fa(q)} روی محور اعداد حقیقی چقدر است؟`,
      correctText: fa(dist),
      distractors: [fa(Math.abs(p + q)), fa(dist + 2), fa(Math.max(1, dist - 2)), fa(-dist)],
      solution: `فاصله دو نقطه برابر |${fa(p)} − (${fa(q)})| = ${fa(dist)} واحد است.`,
    });
  }

  // Simplifying |a - sqrt(n)| where a < sqrt(n) or a > sqrt(n)
  for (const [a, n] of [
    [2, 7], [3, 5], [3, 11], [4, 10], [4, 19], [5, 20], [5, 30], [6, 32],
  ]) {
    const aSq = a * a;
    const ans = aSq > n ? `${fa(a)} − √${fa(n)}` : `√${fa(n)} − ${fa(a)}`;
    const wrong1 = aSq > n ? `√${fa(n)} − ${fa(a)}` : `${fa(a)} − √${fa(n)}`;
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `حاصل عبارت |${fa(a)} − √${fa(n)}| بدون قدر مطلق کدام است؟`,
      correctText: ans,
      distractors: [wrong1, `${fa(a)} + √${fa(n)}`, `-${fa(a)} − √${fa(n)}`],
      solution: `چون ${fa(a)} = √${fa(aSq)} ${aSq > n ? '>' : '<'} √${fa(n)} است، عبارت داخل قدر مطلق ${aSq > n ? 'مثبت' : 'منفی'} بوده و حاصل برابر ${ans} می‌شود.`,
    });
  }

  // Sum of roots of |x - c| = k
  for (const [c, k] of [[3, 5], [4, 7], [-2, 6], [5, 9], [-3, 8], [6, 4]]) {
    const r1 = c + k;
    const r2 = c - k;
    const sum = r1 + r2; // always 2c
    b.addMcq({
      cat: 'l3', level: 'پیشرفته',
      prompt: `مجموع جواب‌های معادله |${linExpr(1, -c)}| = ${fa(k)} کدام است؟`,
      correctText: fa(sum),
      distractors: [fa(k * 2), fa(c), fa(sum + k), fa(r1)],
      solution: `دو جواب معادله برابر ${fa(r1)} و ${fa(r2)} هستند؛ پس مجموع آن‌ها ${fa(r1)} + (${fa(r2)}) = ${fa(sum)} است.`,
    });
  }

  // Rounding vs truncation
  const approxQs = [
    {
      level: 'ساده',
      prompt: 'تقریب عدد ۳٫۴۷۶ تا یک رقم اعشار به روش «گرد کردن» کدام است؟',
      correctText: '۳٫۵',
      distractors: ['۳٫۴', '۳٫۴۷', '۳٫۶'],
      solution: 'رقم دوم اعشار ۷ (≥ ۵) است؛ پس رقم دهم یک واحد اضافه می‌شود: ۳٫۵.',
    },
    {
      level: 'ساده',
      prompt: 'تقریب عدد ۵٫۸۹۴ تا یک رقم اعشار به روش «قطع کردن» کدام است؟',
      correctText: '۵٫۸',
      distractors: ['۵٫۹', '۵٫۸۹', '۶'],
      solution: 'در روش قطع کردن، ارقام بعد از دهم بدون گرد کردن حذف می‌شوند: ۵٫۸.',
    },
    {
      level: 'متوسط',
      prompt: 'اگر x < ۰ باشد، حاصل ساده شده |x| + x کدام است؟',
      correctText: '۰',
      distractors: ['۲x', '-۲x', 'x'],
      solution: 'چون x < ۰ است، |x| = -x می‌شود؛ پس -x + x = ۰.',
    },
    {
      level: 'پیشرفته',
      prompt: 'معادله |۲x − ۵| = -۳ چند جواب حقیقی دارد؟',
      correctText: 'صفر (بدون جواب)',
      distractors: ['۱ جواب', '۲ جواب', 'بی‌شمار جواب'],
      solution: 'قدر مطلق هر عدد حقیقی همواره نامنفی است و هرگز نمی‌تواند برابر -۳ شود.',
    },
    {
      level: 'امتحانی',
      prompt: 'حاصل |π − ۳| + |π − ۴| کدام است؟',
      correctText: '۱',
      distractors: ['۲π − ۷', '۷ − ۲π', '-۱'],
      solution: 'چون ۳ < π < ۴ است، داریم (π − ۳) + (۴ − π) = ۱.',
    },
    {
      level: 'امتحانی',
      prompt: 'حاصل |√۵ − ۲| + |√۵ − ۳| کدام است؟',
      correctText: '۱',
      distractors: ['۲√۵ − ۵', '۵ − ۲√۵', '۲'],
      solution: 'چون ۲ < √۵ < ۳ است، داریم (√۵ − ۲) + (۳ − √۵) = ۱.',
    },
  ];
  for (const q of approxQs) b.addMcq({ cat: 'l3', ...q });

  // --- Descriptive Practice (24 items) ---
  for (const [n1, d1, n2, d2] of [[1, 3, 1, 2], [2, 5, 3, 5], [-1, 2, 1, 3], [3, 4, 5, 6], [1, 4, 2, 5], [-2, 3, -1, 2], [2, 7, 3, 7], [5, 8, 3, 4]]) {
    const mid = fracStr(n1 * d2 + n2 * d1, 2 * d1 * d2);
    b.addDesc({
      cat: 'l1', level: 'ساده',
      prompt: `دو عدد گویا بین ${fracStr(n1, d1)} و ${fracStr(n2, d2)} پیدا کنید و یکی از آن‌ها را با روش میانگین محاسبه نمایید.`,
      solution: `میانگین دو عدد برابر (${fracStr(n1, d1)} + ${fracStr(n2, d2)}) ÷ ۲ = ${mid} است. با گرفتن میانگین دوباره می‌توان عدد گویای دوم را نیز به دست آورد.`,
    });
  }
  for (const [a, c] of [[2, 1], [3, 1], [3, 2], [4, 1], [4, 3], [5, 1], [5, 2], [6, 1]]) {
    const n = a * a + c * c;
    const lo = Math.floor(Math.sqrt(n));
    b.addDesc({
      cat: 'l2', level: 'متوسط',
      prompt: `توضیح دهید چگونه عدد √${fa(n)} را با استفاده از قضیه فیثاغورس روی محور اعداد رسم می‌کنید و مشخص کنید بین کدام دو عدد صحیح است.`,
      solution: `${fa(n)} = ${fa(a)}² + ${fa(c)}². روی محور مثلث قائم‌الزاویه‌ای با اضلاع قائم ${fa(a)} و ${fa(c)} رسم می‌کنیم تا وتر √${fa(n)} شود و با پرگار روی محور منتقل می‌کنیم. این عدد بین ${fa(lo)} و ${fa(lo + 1)} قرار دارد.`,
    });
  }
  for (const [a, bVal, n] of [[2, 3, 7], [3, 4, 11], [4, 5, 19], [1, 2, 3], [5, 6, 29], [3, 4, 14], [2, 3, 6], [4, 5, 22]]) {
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `عبارت |${fa(a)} − √${fa(n)}| + |√${fa(n)} − ${fa(bVal)}| را بدون قدر مطلق ساده کنید.`,
      solution: `چون ${fa(a)} < √${fa(n)} < ${fa(bVal)} است، هر دو عبارت داخل قدر مطلق منفی‌اند؛ پس حاصل برابر (√${fa(n)} − ${fa(a)}) + (${fa(bVal)} − √${fa(n)}) = ${fa(bVal - a)} می‌شود.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 3) g9-ch3 — فصل ۳: استدلال و اثبات در هندسه
// ============================================================================
function buildG9Ch3() {
  const b = createBankBuilder('g9c3', 9300);

  // --- L1: استدلال و مثال نقض ---
  const l1Qs = [
    {
      level: 'ساده',
      prompt: 'کدام عدد یک مثال نقض برای ادعای «همه عددهای اول فرد هستند» می‌باشد؟',
      correctText: '۲',
      distractors: ['۱', '۳', '۹'],
      solution: 'عدد ۲ اول است اما فرد نیست (زوج است)؛ پس مثال نقض محسوب می‌شود.',
    },
    {
      level: 'ساده',
      prompt: 'کدام شکل یک مثال نقض برای ادعای «هر چهارضلعی با اضلاع مساوی، مربع است» می‌باشد؟',
      correctText: 'لوزی (غیرمربع)',
      distractors: ['مستطیل', 'متوازی‌الاضلاع', 'ذوزنقه'],
      solution: 'لوزی همه اضلاعش برابر است (شرط فرض را دارد) اما زاویه‌هایش ۹۰ درجه نیست (حکم را ندارد).',
    },
    {
      level: 'متوسط',
      prompt: 'کدام عدد مثال نقضی برای ادعای «مربع هر عدد حقیقی از خودش بزرگ‌تر است» می‌باشد؟',
      correctText: '۱/۲',
      distractors: ['۲', '-۳', '۵'],
      solution: '(۱/۲)² = ۱/۴ که از ۱/۲ کوچک‌تر است.',
    },
    {
      level: 'متوسط',
      prompt: 'مجموع هر دو عدد فرد متوالی همواره بر کدام عدد بخش‌پذیر است؟',
      correctText: '۴',
      distractors: ['۳', '۵', '۶'],
      solution: '(۲k + ۱) + (۲k + ۳) = ۴k + ۴ = ۴(k + ۱) که همواره مضرب ۴ است.',
    },
    {
      level: 'متوسط',
      prompt: 'مجموع سه عدد صحیح متوالی همواره بر کدام عدد بخش‌پذیر است؟',
      correctText: '۳',
      distractors: ['۲', '۴', '۶'],
      solution: 'n + (n + ۱) + (n + ۲) = ۳n + ۳ = ۳(n + ۱) که همواره بر ۳ بخش‌پذیر است.',
    },
    {
      level: 'ساده',
      prompt: 'حاصل جمع یک عدد زوج و یک عدد فرد همواره چگونه عددی است؟',
      correctText: 'فرد',
      distractors: ['زوج', 'اول', 'بخش‌پذیر بر ۴'],
      solution: '۲m + (۲n + ۱) = ۲(m + n) + ۱ که همواره فرد است.',
    },
    {
      level: 'ساده',
      prompt: 'حاصل ضرب یک عدد زوج در هر عدد صحیح همواره چگونه است؟',
      correctText: 'زوج',
      distractors: ['فرد', 'مثبت', 'مضرب ۴'],
      solution: '(۲k) × m = ۲(km) که همواره مضرب ۲ یعنی زوج است.',
    },
    {
      level: 'امتحانی',
      prompt: 'در قضیه «اگر دو مثلث هم‌نهشت باشند، مساحت آن‌ها برابر است»، بخش «مساحت آن‌ها برابر است» چه نام دارد؟',
      correctText: 'حکم',
      distractors: ['فرض', 'مثال نقض', 'استقرا'],
      solution: 'عبارت پس از «آنگاه» (نتیجه مورد اثبات) حکم قضیه است.',
    },
    {
      level: 'متوسط',
      prompt: 'برای رد کردن یک حکم کلی در ریاضی، آوردن چند مثال نقض کافی است؟',
      correctText: 'تنها یک مثال نقض',
      distractors: ['حداقل سه مثال نقض', 'بی‌شمار مثال نقض', 'مثال نقض حکم را رد نمی‌کند'],
      solution: 'حتی یک نمونه که فرض را داشته باشد و حکم را نقض کند، برای رد ادعای کلی کافی است.',
    },
    {
      level: 'پیشرفته',
      prompt: 'مجموع ۵ عدد صحیح متوالی همواره بر کدام عدد بخش‌پذیر است؟',
      correctText: '۵',
      distractors: ['۴', '۳', '۱۰'],
      solution: '(n−۲) + (n−۱) + n + (n+۱) + (n+۲) = ۵n که همواره بر ۵ بخش‌پذیر است.',
    },
  ];
  for (const q of l1Qs) b.addMcq({ cat: 'l1', ...q });

  // --- L2: اثبات در هندسه ---
  // Exterior angle of triangle
  for (const [A, B] of [[40, 65], [50, 75], [35, 80], [60, 55], [45, 70], [30, 85], [52, 68], [48, 62]]) {
    const ext = A + B;
    const C = 180 - ext;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `در مثلث ABC زاویه A = ${fa(A)}° و زاویه B = ${fa(B)}° است. اندازه زاویه خارجی مجاور رأس C چند درجه است؟`,
      correctText: `${fa(ext)}°`,
      distractors: [`${fa(C)}°`, `${fa(180 - A)}°`, `${fa(180 - B)}°`],
      solution: `زاویه خارجی رأس C برابر مجموع دو زاویه داخلی غیرمجاور است: ${fa(A)}° + ${fa(B)}° = ${fa(ext)}°.`,
    });
  }

  // Co-interior angles on parallel lines: (ax + b) + (cx + d) = 180
  for (const [a, c, xVal] of [[2, 4, 20], [3, 2, 24], [3, 3, 25], [4, 2, 18], [5, 1, 22], [2, 3, 30]]) {
    const b1 = 180 - (a + c) * xVal;
    if (b1 < 0) continue;
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `دو خط موازی توسط موربی قطع شده‌اند. اگر دو زاویه داخلی یک طرف مورب برابر ${linExpr(a, b1)} و ${fa(c)}x درجه باشند، مقدار x کدام است؟`,
      correctText: `${fa(xVal)}°`,
      distractors: [`${fa(xVal + 5)}°`, `${fa(xVal - 4)}°`, `${fa(xVal * 2)}°`],
      solution: `زاویه‌های داخلی یک طرف مورب مکمل‌اند: (${linExpr(a, b1)}) + ${fa(c)}x = ۱۸۰ ← ${fa(a + c)}x = ${fa((a + c) * xVal)} ← x = ${fa(xVal)}°.`,
    });
  }

  // Isosceles triangle base angle from vertex
  for (const v of [30, 40, 50, 70, 80, 100, 110, 120]) {
    const base = (180 - v) / 2;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `در مثلث متساوی‌الساقین زاویه رأس برابر ${fa(v)}° است. هر زاویه مجاور به قاعده چند درجه است؟`,
      correctText: `${fa(base)}°`,
      distractors: [`${fa(180 - v)}°`, `${fa(v)}°`, `${fa(base + 10)}°`],
      solution: `هر زاویه قاعده برابر (۱۸۰° − ${fa(v)}°) ÷ ۲ = ${fa(base)}° است.`,
    });
  }

  // Interior angle sum of n-gon
  for (const n of [5, 6, 7, 8, 9, 10]) {
    const sum = (n - 2) * 180;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `مجموع زاویه‌های داخلی یک ${fa(n)}-ضلعی محدب چند درجه است؟`,
      correctText: `${fa(sum)}°`,
      distractors: [`${fa(n * 180)}°`, `${fa((n - 1) * 180)}°`, `${fa((n - 3) * 180)}°`],
      solution: `مجموع زوایای داخلی = (${fa(n)} − ۲) × ۱۸۰° = ${fa(sum)}°.`,
    });
  }

  // --- L3: هم‌نهشتی مثلث‌ها ---
  const l3Qs = [
    {
      level: 'ساده',
      prompt: 'کدام حالت زیر به طور کلی باعث هم‌نهشتی دو مثلث نمی‌شود؟',
      correctText: 'سه زاویه برابر (ز‌ز‌ز)',
      distractors: ['سه ضلع برابر (ض‌ض‌ض)', 'دو ضلع و زاویه بین (ض‌ز‌ض)', 'دو زاویه و ضلع بین (ز‌ض‌ز)'],
      solution: 'برابری سه زاویه فقط تشابه را نتیجه می‌دهد نه هم‌نهشتی.',
    },
    {
      level: 'ساده',
      prompt: 'دو مثلث قائم‌الزاویه وترهای برابر و یک ضلع قائم برابر دارند. به چه حالتی هم‌نهشت‌اند؟',
      correctText: 'وتر و یک ضلع (و‌ض)',
      distractors: ['وتر و یک زاویه (و‌ز)', 'سه زاویه (ز‌ز‌ز)', 'دو زاویه و ضلع بین (ز‌ض‌ز)'],
      solution: 'در مثلث‌های قائم‌الزاویه، برابری وتر و یک ضلع قائم حالت هم‌نهشتی (و‌ض) است.',
    },
    {
      level: 'متوسط',
      prompt: 'اگر △ABC ≅ △DEF باشد، ضلع AC با کدام ضلع مثلث دوم برابر است؟',
      correctText: 'DF',
      distractors: ['DE', 'EF', 'BC'],
      solution: 'رأس اول و سوم در △ABC (یعنی A و C) متناظر با D و F در △DEF هستند؛ پس AC = DF.',
    },
    {
      level: 'متوسط',
      prompt: 'اگر △MNP ≅ △XYZ و زاویه M = ۵۵° و زاویه P = ۷۵° باشد، زاویه Y چند درجه است؟',
      correctText: '۵۰°',
      distractors: ['۵۵°', '۷۵°', '۶۰°'],
      solution: 'زاویه N = ۱۸۰° − (۵۵° + ۷۵°) = ۵۰° و چون Y متناظر با N است، ∠Y = ۵۰°.',
    },
    {
      level: 'متوسط',
      prompt: 'در مثلث متساوی‌الساقین ABC (AB = AC)، ارتفاع AH رسم شده است. دو مثلث ABH و ACH به کدام حالت هم‌نهشت‌اند؟',
      correctText: 'وتر و یک ضلع (و‌ض)',
      distractors: ['سه زاویه (ز‌ز‌ز)', 'فقط متشابه‌اند', 'هم‌نهشت نیستند'],
      solution: 'هر دو قائم‌الزاویه در H هستند، وترها برابر (AB = AC) و ضلع AH مشترک است ← حالت (و‌ض).',
    },
    {
      level: 'امتحانی',
      prompt: 'هر نقطه روی عمودمنصف یک پاره‌خط چه ویژگی دارد؟',
      correctText: 'از دو سر پاره‌خط به یک فاصله است',
      distractors: ['از دو ضلع زاویه به یک فاصله است', 'وسط پاره‌خط است', 'عمود بر وتر است'],
      solution: 'با هم‌نهشتی دو مثلث قائم‌الزاویه (ض‌ز‌ض) ثابت می‌شود هر نقطه روی عمودمنصف از دو سر پاره‌خط هم‌فاصله است.',
    },
    {
      level: 'امتحانی',
      prompt: 'هر نقطه روی نیمساز یک زاویه چه ویژگی دارد؟',
      correctText: 'از دو ضلع زاویه به یک فاصله است',
      distractors: ['از رأس زاویه فاصله ثابت دارد', 'بر ضلع‌ها موازی است', 'از دو سر ضلع‌ها هم‌فاصله است'],
      solution: 'با حالت هم‌نهشتی (و‌ز) ثابت می‌شود فاصله هر نقطه روی نیمساز از دو ضلع زاویه برابر است.',
    },
  ];
  for (const q of l3Qs) b.addMcq({ cat: 'l3', ...q });

  // Parametric L3: Corresponding side / perimeter in congruent triangles
  for (const [s1, s2, s3] of [[5, 7, 9], [6, 8, 10], [4, 6, 8], [7, 9, 11], [8, 10, 12], [5, 12, 13]]) {
    const perim = s1 + s2 + s3;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `اگر △ABC ≅ △DEF باشد و اضلاع △ABC برابر ${fa(s1)}، ${fa(s2)} و ${fa(s3)} باشد، محیط △DEF کدام است؟`,
      correctText: fa(perim),
      distractors: [fa(perim * 2), fa(perim - s1), fa(perim + 2)],
      solution: `مثلث‌های هم‌نهشت محیط‌های برابر دارند: ${fa(s1)} + ${fa(s2)} + ${fa(s3)} = ${fa(perim)}.`,
    });
  }

  // --- L4: تشابه و قضیه تالس ---
  // Thales part-to-part: AD/DB = AE/EC
  for (const [ad, db, ae] of [
    [2, 4, 3], [3, 6, 5], [4, 6, 6], [5, 10, 4], [6, 9, 4],
    [3, 9, 2], [4, 8, 5], [6, 8, 9], [5, 15, 3],
  ]) {
    const ec = (db * ae) / ad;
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `در مثلث ABC خط DE موازی BC است. اگر AD = ${fa(ad)}، DB = ${fa(db)} و AE = ${fa(ae)} باشد، طول EC کدام است؟`,
      correctText: fa(ec),
      distractors: [fa(ec + 2), fa(ec + ad), fa(Math.max(1, ec - 2))],
      solution: `طبق قضیه تالس: AD/DB = AE/EC ← ${fa(ad)}/${fa(db)} = ${fa(ae)}/EC ← EC = ${fa(ec)}.`,
    });
  }

  // Thales part-to-whole for parallel segment DE: AD / (AD+DB) = DE / BC
  for (const [ad, db, bc] of [
    [2, 3, 15], [3, 2, 20], [4, 6, 15], [3, 6, 18], [2, 6, 24],
    [5, 5, 16], [4, 4, 14], [3, 9, 20], [6, 4, 25],
  ]) {
    const de = (ad * bc) / (ad + db);
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `در مثلث ABC خط DE موازی BC است. اگر AD = ${fa(ad)}، DB = ${fa(db)} و BC = ${fa(bc)} باشد، طول DE کدام است؟`,
      correctText: fa(de),
      distractors: [fa(bc - de), fa(de + 2), fa(Math.round((ad * bc) / db))],
      solution: `AB = ${fa(ad)} + ${fa(db)} = ${fa(ad + db)}. طبق تشابه: ${fa(ad)}/${fa(ad + db)} = DE/${fa(bc)} ← DE = ${fa(de)}.`,
    });
  }

  // Area ratio = k^2
  for (const [p, q, s1] of [
    [2, 3, 12], [2, 3, 20], [3, 4, 18], [2, 5, 8], [3, 5, 27],
    [1, 3, 7], [1, 4, 5], [2, 3, 16], [3, 4, 27], [1, 2, 15],
  ]) {
    const s2 = (s1 * q * q) / (p * p);
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `نسبت تشابه دو مثلث برابر ${fa(p)}/${fa(q)} است. اگر مساحت مثلث کوچک‌تر ${fa(s1)} باشد، مساحت مثلث بزرگ‌تر کدام است؟`,
      correctText: fa(s2),
      distractors: [fa(Math.round((s1 * q) / p)), fa(s2 + s1), fa(s2 * 2)],
      solution: `نسبت مساحت‌ها مجذور نسبت تشابه است: (${fa(p)}/${fa(q)})² = ${fa(p * p)}/${fa(q * q)} ← مساحت بزرگ‌تر = ${fa(s2)}.`,
    });
  }

  // Given area ratio p^2/q^2 find perimeter ratio p/q
  for (const [p, q] of [[2, 3], [3, 5], [4, 5], [3, 7], [5, 6], [2, 7]]) {
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `نسبت مساحت دو مثلث متشابه برابر ${fa(p * p)}/${fa(q * q)} است. نسبت محیط‌های آن‌ها کدام است؟`,
      correctText: `${fa(p)}/${fa(q)}`,
      distractors: [`${fa(p * p)}/${fa(q * q)}`, `${fa(q)}/${fa(p)}`, `${fa(p * 2)}/${fa(q * 2)}`],
      solution: `نسبت محیط‌ها برابر ریشه دوم نسبت مساحت‌ها یعنی √(${fa(p * p)}/${fa(q * q)}) = ${fa(p)}/${fa(q)} است.`,
    });
  }

  // --- Descriptive Practice (24 items) ---
  for (const [k, msg] of [
    [3, 'مجموع سه عدد صحیح متوالی همواره بر ۳ بخش‌پذیر است'],
    [4, 'مجموع دو عدد فرد متوالی همواره بر ۴ بخش‌پذیر است'],
    [2, 'مجموع دو عدد فرد دلخواه همواره زوج است'],
    [5, 'مجموع پنج عدد صحیح متوالی همواره بر ۵ بخش‌پذیر است'],
    [6, 'حاصل جمع دو مضرب ۳ همواره بر ۳ بخش‌پذیر است'],
    [7, 'مربع هر عدد فرد همواره فرد است'],
  ]) {
    b.addDesc({
      cat: 'l1', level: 'متوسط',
      prompt: `با استفاده از نمادهای جبری (استدلال استنتاجی) ثابت کنید: «${msg}».`,
      solution: `با نمایش جبری اعداد (مانند n، ۲k یا ۲k+۱) و فاکتورگیری، نشان می‌دهیم عبارت حاصل همواره ویژگی خواسته شده را دارد (سوال شماره ${fa(k)}).`,
    });
  }
  for (const [A, B] of [[42, 68], [55, 70], [38, 82], [64, 51], [47, 73], [35, 95]]) {
    b.addDesc({
      cat: 'l2', level: 'ساده',
      prompt: `در مثلث ABC زاویه A = ${fa(A)}° و زاویه B = ${fa(B)}° است. اندازه زاویه داخلی C و زاویه خارجی مجاور آن را با دلیل محاسبه کنید.`,
      solution: `زاویه داخلی C = ۱۸۰° − (${fa(A)}° + ${fa(B)}°) = ${fa(180 - A - B)}°. زاویه خارجی مجاور C = ${fa(A)}° + ${fa(B)}° = ${fa(A + B)}°.`,
    });
  }
  for (const [idx, txt] of [
    [1, 'ثابت کنید قطر متوازی‌الاضلاع آن را به دو مثلث هم‌نهشت تقسیم می‌کند.'],
    [2, 'در مثلث متساوی‌الساقین ABC (AB = AC)، میانه AM رسم شده است. ثابت کنید △ABM ≅ △ACM و AM بر BC عمود است.'],
    [3, 'دو پاره‌خط AB و CD یکدیگر را در نقطه O نصف می‌کنند. ثابت کنید AC = BD و AC ∥ BD.'],
    [4, 'در مستطیل ABCD ثابت کنید دو قطر AC و BD با هم برابرند (با هم‌نهشتی مثلث‌ها).'],
    [5, 'ثابت کنید هر نقطه روی عمودمنصف یک پاره‌خط از دو سر آن به یک فاصله است.'],
    [6, 'ثابت کنید هر نقطه روی نیمساز یک زاویه از دو ضلع زاویه به یک فاصله است.'],
  ]) {
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: txt,
      solution: `با نوشتن فرض، حکم و معرفی سه جزء برابر متناظر در دو مثلث مناسب (حالت‌های ض‌ض‌ض، ض‌ز‌ض یا و‌ز)، هم‌نهشتی دو مثلث اثبات شده و از برابری اجزای متناظر حکم نتیجه می‌شود (تمرین ${fa(idx)}).`,
    });
  }
  for (const [ad, db, ae, bc] of [[3, 6, 4, 15], [4, 6, 6, 20], [2, 6, 3, 16], [5, 10, 4, 18], [6, 9, 4, 25], [4, 8, 5, 24]]) {
    const ec = (db * ae) / ad;
    const de = (ad * bc) / (ad + db);
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `در مثلث ABC خط DE موازی BC است. اگر AD = ${fa(ad)}، DB = ${fa(db)}، AE = ${fa(ae)} و BC = ${fa(bc)} باشد، طول‌های EC و DE را محاسبه کنید.`,
      solution: `از تالس: ${fa(ad)}/${fa(db)} = ${fa(ae)}/EC ← EC = ${fa(ec)}. همچنین AB = ${fa(ad + db)} پس ${fa(ad)}/${fa(ad + db)} = DE/${fa(bc)} ← DE = ${fa(de)}.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 4) g9-ch5 — فصل ۵: عبارت‌های جبری
// ============================================================================
function buildG9Ch5() {
  const b = createBankBuilder('g9c5', 9500);

  // --- L1: مفهوم اتحاد و ضرب دوجمله‌ای ---
  const l1Curated = [
    {
      level: 'ساده',
      prompt: 'کدام تساوی زیر یک «اتحاد» است؟',
      correctText: '۲(x + ۳) = ۲x + ۶',
      distractors: ['۲x + ۳ = ۷', 'x² = ۹', '(x + ۲)² = x² + ۴'],
      solution: '۲(x + ۳) = ۲x + ۶ به ازای همه مقادیر حقیقی x برقرار است؛ پس اتحاد است.',
    },
    {
      level: 'متوسط',
      prompt: 'کدام تساوی زیر اتحاد نیست؟',
      correctText: '(x − ۳)² = x² − ۹',
      distractors: ['(x − ۳)(x + ۳) = x² − ۹', 'x(x − ۳) = x² − ۳x', '(x − ۳)² = x² − ۶x + ۹'],
      solution: 'مربع دوجمله‌ای (x − ۳)² برابر x² − ۶x + ۹ است نه x² − ۹.',
    },
  ];
  for (const q of l1Curated) b.addMcq({ cat: 'l1', ...q });

  // Parametric L1: (2x + a)(x + c)
  for (const [a, c] of [[1, 3], [-1, 4], [3, -2], [-3, 5], [2, 5], [-4, -1], [5, -3], [1, -6], [-2, 7], [4, 3]]) {
    const mid = a + 2 * c;
    const cst = a * c;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `حاصل ضرب (${linExpr(2, a)})(${linExpr(1, c)}) کدام است؟`,
      correctText: quadExpr(2, mid, cst),
      distractors: [quadExpr(2, mid + 2, cst), quadExpr(2, a + c, cst), quadExpr(2, mid, -cst), quadExpr(2, -mid, cst)],
      solution: `۲x² + ${fa(2 * c)}x + ${fa(a)}x + (${fa(cst)}) = ${quadExpr(2, mid, cst)}.`,
    });
  }

  // Find k in identity (x + a)(x + k) = x^2 + (a+k)x + ak
  for (const [a, k] of [[2, 5], [3, 4], [-2, 6], [4, -3], [5, 2], [-3, -4], [1, 7], [6, -2]]) {
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `اگر تساوی (${linExpr(1, a)})(x + k) = ${quadExpr(1, a + k, a * k)} یک اتحاد باشد، مقدار k کدام است؟`,
      correctText: fa(k),
      distractors: [fa(-k), fa(a + k), fa(k + 2), fa(a)],
      solution: `از مقایسه جمله ثابت داریم ${fa(a)}k = ${fa(a * k)} ← k = ${fa(k)}.`,
    });
  }

  // --- L2: اتحادهای مهم ---
  // Square of binomial (ax + c)^2
  for (const [a, c] of [[1, 4], [1, -5], [2, 3], [2, -5], [3, 2], [3, -4], [4, 1], [5, -2], [2, 7], [3, 5]]) {
    const ans = quadExpr(a * a, 2 * a * c, c * c);
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حاصل (${linExpr(a, c)})² با استفاده از اتحاد مربع کدام است؟`,
      correctText: ans,
      distractors: [quadExpr(a * a, 0, c * c), quadExpr(a * a, a * c, c * c), quadExpr(a * a, -2 * a * c, c * c), quadExpr(a, 2 * a * c, c * c)],
      solution: `(${leadTerm(a, 'x')})² + ۲(${leadTerm(a, 'x')})(${fa(c)}) + (${fa(c)})² = ${ans}.`,
    });
  }

  // Difference of squares numerical: (N - d)(N + d)
  for (const [N, d] of [[50, 2], [100, 1], [100, 3], [20, 1], [30, 2], [40, 3], [60, 1], [200, 2]]) {
    const ans = N * N - d * d;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `حاصل ضرب ${fa(N - d)} × ${fa(N + d)} با استفاده از اتحاد مزدوج کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(N * N + d * d), fa(ans + 2 * d), fa(ans - d)],
      solution: `(${fa(N)} − ${fa(d)})(${fa(N)} + ${fa(d)}) = ${fa(N * N)} − ${fa(d * d)} = ${fa(ans)}.`,
    });
  }

  // Common term identity (x + p)(x + q)
  for (const [p, q] of [[5, -3], [-6, 2], [7, -4], [-5, -3], [8, -2], [-9, 4], [6, 3], [-7, 5]]) {
    const ans = quadExpr(1, p + q, p * q);
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حاصل (${linExpr(1, p)})(${linExpr(1, q)}) با اتحاد جمله مشترک کدام است؟`,
      correctText: ans,
      distractors: [quadExpr(1, p * q, p + q), quadExpr(1, -(p + q), p * q), quadExpr(1, p + q, -p * q)],
      solution: `جمع غیرمشترک‌ها = ${fa(p + q)} و ضرب آن‌ها = ${fa(p * q)} ← ${ans}.`,
    });
  }

  // a^2 + b^2 = (a + b)^2 - 2ab
  for (const [s, p] of [[7, 10], [8, 12], [9, 14], [10, 21], [6, 5], [11, 24]]) {
    const ans = s * s - 2 * p;
    b.addMcq({
      cat: 'l2', level: 'پیشرفته',
      prompt: `اگر a + b = ${fa(s)} و ab = ${fa(p)} باشد، مقدار a² + b² کدام است؟`,
      correctText: fa(ans),
      distractors: [fa(s * s + 2 * p), fa(s * s - p), fa(s * s)],
      solution: `a² + b² = (a + b)² − ۲ab = ${fa(s * s)} − ${fa(2 * p)} = ${fa(ans)}.`,
    });
  }

  // --- L3: تجزیه عبارت‌های جبری ---
  // Factoring x^2 + (p+q)x + pq
  for (const [p, q] of [[2, 5], [-3, -4], [6, -2], [-7, 3], [8, -3], [-5, 2], [4, 7], [-6, -2], [9, -4], [-8, 5]]) {
    const expr = quadExpr(1, p + q, p * q);
    const ans = `(${linExpr(1, p)})(${linExpr(1, q)})`;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `تجزیه عبارت ${expr} کدام است؟`,
      correctText: ans,
      distractors: [
        `(${linExpr(1, -p)})(${linExpr(1, -q)})`,
        `(${linExpr(1, p)})(${linExpr(1, -q)})`,
        `(${linExpr(1, -p)})(${linExpr(1, q)})`,
        `(${linExpr(1, p + 1)})(${linExpr(1, q - 1)})`,
      ],
      solution: `دو عدد که ضربشان ${fa(p * q)} و جمعشان ${fa(p + q)} باشد برابر ${fa(p)} و ${fa(q)} هستند ← ${ans}.`,
    });
  }

  // Two-step factoring: k(x^2 - a^2) = k(x - a)(x + a)
  for (const [k, a] of [[2, 3], [3, 2], [5, 2], [2, 5], [3, 4], [4, 3], [2, 6], [5, 3]]) {
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `تجزیه کامل عبارت ${fa(k)}x² − ${fa(k * a * a)} کدام است؟`,
      correctText: `${fa(k)}(x − ${fa(a)})(x + ${fa(a)})`,
      distractors: [
        `${fa(k)}(x − ${fa(a)})²`,
        `${fa(k)}(x − ${fa(a * a)})(x + ${fa(a * a)})`,
        `(${fa(k)}x − ${fa(a)})(x + ${fa(a)})`,
      ],
      solution: `ابتدا از ${fa(k)} فاکتور می‌گیریم: ${fa(k)}(x² − ${fa(a * a)}) و سپس با مزدوج: ${fa(k)}(x − ${fa(a)})(x + ${fa(a)}).`,
    });
  }

  // Perfect square missing middle coefficient
  for (const a of [3, 4, 5, 6, 7, 8]) {
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `برای آنکه عبارت x² + kx + ${fa(a * a)} مربع کامل باشد، مقدار مثبت k کدام است؟`,
      correctText: fa(2 * a),
      distractors: [fa(a), fa(a * a), fa(2 * a + 2)],
      solution: `در (x + ${fa(a)})² جمله وسط ۲(${fa(a)})x = ${fa(2 * a)}x است؛ پس k = ${fa(2 * a)}.`,
    });
  }

  // --- L4: نامعادله‌ها ---
  // Positive slope: ax + b > c => x > sol
  for (const [a, b1, sol] of [[2, 3, 4], [3, -5, 6], [4, 1, 5], [5, -7, 3], [2, -9, 7], [3, 4, -2], [4, -3, 5], [5, 2, -1]]) {
    const rhs = a * sol + b1;
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `جواب نامعادله ${linExpr(a, b1)} > ${fa(rhs)} کدام است؟`,
      correctText: `x > ${fa(sol)}`,
      distractors: [`x < ${fa(sol)}`, `x > ${fa(sol + 2)}`, `x ≥ ${fa(sol)}`],
      solution: `${fa(a)}x > ${fa(rhs - b1)} ← x > ${fa(sol)}.`,
    });
  }

  // Negative slope (sign flip!): -ax + b >= c => x <= sol
  for (const [a, b1, sol] of [[2, 5, -3], [3, 7, 2], [4, 1, -2], [2, 9, 3], [5, 3, -1], [3, 10, 4], [4, 5, -3], [2, -1, -4]]) {
    const rhs = -a * sol + b1;
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `جواب نامعادله ${linExpr(-a, b1)} ≥ ${fa(rhs)} کدام است؟`,
      correctText: `x ≤ ${fa(sol)}`,
      distractors: [`x ≥ ${fa(sol)}`, `x < ${fa(sol)}`, `x ≤ ${fa(-sol)}`],
      solution: `-${fa(a)}x ≥ ${fa(rhs - b1)} ← با تقسیم بر -${fa(a)} جهت نامساوی برعکس می‌شود: x ≤ ${fa(sol)}.`,
    });
  }

  // Largest integer solution of x < k or 2x - 1 < 2k - 1
  for (const k of [4, 6, 8, -2, 5, 9]) {
    b.addMcq({
      cat: 'l4', level: 'متوسط',
      prompt: `بزرگ‌ترین عدد صحیحی که در نامعادله ۲x − ۱ < ${fa(2 * k - 1)} صدق می‌کند کدام است؟`,
      correctText: fa(k - 1),
      distractors: [fa(k), fa(k + 1), fa(k - 2)],
      solution: `۲x < ${fa(2 * k)} ← x < ${fa(k)}. بزرگ‌ترین عدد صحیح کوچک‌تر از ${fa(k)} برابر ${fa(k - 1)} است.`,
    });
  }

  // --- Descriptive Practice (24 items) ---
  for (const [a, c] of [[2, 5], [3, -4], [4, 3], [5, -2], [3, 7], [2, -9]]) {
    b.addDesc({
      cat: 'l2', level: 'ساده',
      prompt: `با استفاده از اتحاد مربع دوجمله‌ای، حاصل (${linExpr(a, c)})² را به دست آورید.`,
      solution: `(${leadTerm(a, 'x')})² + ۲(${leadTerm(a, 'x')})(${fa(c)}) + (${fa(c)})² = ${quadExpr(a * a, 2 * a * c, c * c)}.`,
    });
  }
  for (const [k, a] of [[2, 4], [3, 5], [5, 2], [4, 3], [2, 7], [3, 3]]) {
    b.addDesc({
      cat: 'l3', level: 'متوسط',
      prompt: `عبارت ${fa(k)}x² − ${fa(k * a * a)} را به طور کامل تجزیه کنید.`,
      solution: `ابتدا فاکتورگیری: ${fa(k)}(x² − ${fa(a * a)})؛ سپس اتحاد مزدوج: ${fa(k)}(x − ${fa(a)})(x + ${fa(a)}).`,
    });
  }
  for (const [p, q] of [[5, -3], [-6, 2], [-4, -5], [7, -2], [8, -5], [-9, 3]]) {
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `عبارت ${quadExpr(1, p + q, p * q)} را با اتحاد جمله مشترک تجزیه کنید.`,
      solution: `دو عدد با ضرب ${fa(p * q)} و جمع ${fa(p + q)} برابر ${fa(p)} و ${fa(q)} هستند ← (${linExpr(1, p)})(${linExpr(1, q)}).`,
    });
  }
  for (const [a, b1, sol] of [[3, 5, -2], [2, 9, 4], [4, 1, -3], [5, 8, -1], [2, 7, 3], [3, 11, 2]]) {
    const rhs = -a * sol + b1;
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `نامعادله ${linExpr(-a, b1)} ≥ ${fa(rhs)} را حل کرده و مجموعه جواب آن را روی محور اعداد نشان دهید.`,
      solution: `-${fa(a)}x ≥ ${fa(rhs - b1)} ← با تقسیم بر -${fa(a)} و تغییر جهت نامساوی: x ≤ ${fa(sol)} (روی محور از نقطه ${fa(sol)} با دایره توپر به سمت چپ).`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 5) g9-ch6 — فصل ۶: خط و معادله‌های خطی
// ============================================================================
function buildG9Ch6() {
  const b = createBankBuilder('g9c6', 9600);

  // --- L1: معادله خط و نقاط روی خط ---
  // Find k so (x0, y0) lies on y = mx + k
  for (const [m, x0, k] of [
    [2, 3, -1], [3, 2, 4], [-2, 4, 5], [4, -1, 7], [-3, -2, 1],
    [5, 1, -3], [-1, 6, 8], [2, -4, 3], [3, -3, 10], [-4, 2, 9],
  ]) {
    const y0 = m * x0 + k;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `اگر نقطه (${fa(x0)} , ${fa(y0)}) روی خط y = ${leadTerm(m, 'x')} + k قرار داشته باشد، مقدار k کدام است؟`,
      correctText: fa(k),
      distractors: [fa(-k), fa(k + m), fa(k - m), fa(y0 + m * x0)],
      solution: `با جایگذاری نقطه: ${fa(y0)} = ${fa(m)}(${fa(x0)}) + k ← k = ${fa(k)}.`,
    });
  }

  // x-intercept of ax + by = c (where c is divisible by a and b)
  for (const [a, b1, xInt, yInt] of [
    [2, 3, 3, 2], [3, 4, 4, 3], [2, -5, 5, -2], [4, 3, 3, 4],
    [5, -2, 2, -5], [3, -2, 4, -6], [2, 5, 5, 2], [4, -3, 3, -4],
  ]) {
    const c = a * xInt;
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `طول از مبدأ (نقطه تقاطع با محور xها) خط ${leadTerm(a, 'x')} ${signedTerm(b1, 'y')} = ${fa(c)} کدام است؟`,
      correctText: `(${fa(xInt)} , ۰)`,
      distractors: [`(۰ , ${fa(yInt)})`, `(${fa(-xInt)} , ۰)`, `(۰ , ${fa(xInt)})`],
      solution: `برای تقاطع با محور xها قرار می‌دهیم y = ۰ ← ${fa(a)}x = ${fa(c)} ← x = ${fa(xInt)} ← نقطه (${fa(xInt)} , ۰).`,
    });
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `عرض از مبدأ (نقطه تقاطع با محور yها) خط ${leadTerm(a, 'x')} ${signedTerm(b1, 'y')} = ${fa(c)} کدام است؟`,
      correctText: `(۰ , ${fa(yInt)})`,
      distractors: [`(${fa(xInt)} , ۰)`, `(۰ , ${fa(-yInt)})`, `(${fa(yInt)} , ۰)`],
      solution: `برای تقاطع با محور yها قرار می‌دهیم x = ۰ ← ${fa(b1)}y = ${fa(c)} ← y = ${fa(yInt)} ← نقطه (۰ , ${fa(yInt)}).`,
    });
  }

  const l1Curated = [
    {
      level: 'ساده',
      prompt: 'معادله خطی که موازی محور xها باشد و از نقطه (۴ , -۳) بگذرد کدام است؟',
      correctText: 'y = -۳',
      distractors: ['x = ۴', 'y = ۴', 'x = -۳'],
      solution: 'خطوط موازی محور xها به شکل y = c هستند؛ چون از (۴ , -۳) می‌گذرد پس y = -۳.',
    },
    {
      level: 'ساده',
      prompt: 'معادله خطی که موازی محور yها باشد و از نقطه (-۲ , ۵) بگذرد کدام است؟',
      correctText: 'x = -۲',
      distractors: ['y = ۵', 'y = -۲', 'x = ۵'],
      solution: 'خطوط عمودی (موازی محور yها) به شکل x = c هستند؛ پس x = -۲.',
    },
    {
      level: 'ساده',
      prompt: 'کدام خط زیر از مبدأ مختصات (۰ , ۰) می‌گذرد؟',
      correctText: 'y = -۴x',
      distractors: ['y = ۴x + ۱', 'y = ۴', 'x = ۴'],
      solution: 'خطی از مبدأ می‌گذرد که عرض از مبدأ آن صفر باشد (b = ۰)؛ یعنی y = -۴x.',
    },
  ];
  for (const q of l1Curated) b.addMcq({ cat: 'l1', ...q });

  // --- L2: شیب خط و نوشتن معادله خط ---
  // Slope from two points
  for (const [x1, y1, dx, m] of [
    [1, 2, 2, 3], [2, 5, 3, -2], [-1, 3, 4, 2], [0, -4, 3, 4],
    [3, 1, 2, -3], [-2, -1, 5, 2], [1, 7, 3, -1], [-3, 2, 2, 5],
    [4, 0, 2, -4], [2, -3, 4, 1],
  ]) {
    const x2 = x1 + dx;
    const y2 = y1 + m * dx;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `شیب خط گذرا از دو نقطه A(${fa(x1)} , ${fa(y1)}) و B(${fa(x2)} , ${fa(y2)}) کدام است؟`,
      correctText: fa(m),
      distractors: [fa(-m), fa(m + 1), fa(m - 2), fracStr(dx, m * dx)],
      solution: `m = (${fa(y2)} − (${fa(y1)})) / (${fa(x2)} − (${fa(x1)})) = ${fa(y2 - y1)} / ${fa(dx)} = ${fa(m)}.`,
    });
  }

  // Extract slope from ax + by = c
  for (const [b1, m, c] of [[2, 3, 8], [3, -2, 9], [2, -4, 6], [4, 2, 12], [5, -3, 10], [3, 4, 15], [2, 5, -4], [4, -1, 8]]) {
    // by = m*b1*x + c => (-m*b1)x + b1*y = c => slope = m
    const a = -m * b1;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `شیب خط ${leadTerm(a, 'x')} ${signedTerm(b1, 'y')} = ${fa(c)} کدام است؟`,
      correctText: fa(m),
      distractors: [fa(-m), fa(a), fa(b1), fa(c / b1)],
      solution: `با تنها کردن y داریم: ${fa(b1)}y = ${leadTerm(-a, 'x')} ${signedTerm(c)} ← y = ${leadTerm(m, 'x')} ${signedTerm(c / b1)}؛ پس شیب برابر ${fa(m)} است.`,
    });
  }

  // Equation of line parallel to y = mx + c passing through (x0, y0)
  for (const [m, x0, bNew] of [[2, 3, -1], [-3, 2, 7], [4, 1, -2], [-2, -3, 5], [3, -1, 6], [5, 2, -4]]) {
    const y0 = m * x0 + bNew;
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `معادله خطی که با خط y = ${leadTerm(m, 'x')} + ۹ موازی است و از نقطه (${fa(x0)} , ${fa(y0)}) می‌گذرد کدام است؟`,
      correctText: `y = ${linExpr(m, bNew)}`,
      distractors: [`y = ${linExpr(m, -bNew)}`, `y = ${linExpr(-m, bNew)}`, `y = ${linExpr(m, bNew + 2)}`],
      solution: `چون موازی است، شیب برابر ${fa(m)} است. با قرار دادن (${fa(x0)} , ${fa(y0)}): ${fa(y0)} = ${fa(m)}(${fa(x0)}) + b ← b = ${fa(bNew)}.`,
    });
  }

  // Find y-intercept b from ax + by = c
  for (const [a, b1, yInt] of [[3, 2, 5], [4, 3, -2], [5, 2, 7], [2, 5, -3], [6, 4, 3], [3, -2, 6], [4, -5, -4], [7, 3, 4]]) {
    const c = b1 * yInt;
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `عرض از مبدأ خط ${leadTerm(a, 'x')} ${signedTerm(b1, 'y')} = ${fa(c)} کدام است؟`,
      correctText: fa(yInt),
      distractors: [fa(-yInt), fa(c), fa(yInt + b1), fa(a)],
      solution: `با قرار دادن x = ۰ داریم ${fa(b1)}y = ${fa(c)} ← y = ${fa(yInt)}؛ پس عرض از مبدأ برابر ${fa(yInt)} است.`,
    });
  }

  // Evaluate y for given x on y = mx + b
  for (const [m, b1, x0] of [[3, -4, 5], [-2, 7, 4], [4, 1, -3], [-3, -2, -4], [5, -6, 2], [-4, 9, 3]]) {
    const y0 = m * x0 + b1;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `نقطه‌ای روی خط y = ${linExpr(m, b1)} قرار دارد که طول آن x = ${fa(x0)} است. عرض این نقطه کدام است؟`,
      correctText: fa(y0),
      distractors: [fa(-y0), fa(y0 + m), fa(y0 - b1), fa(y0 + 2)],
      solution: `y = ${fa(m)}(${fa(x0)}) ${signedTerm(b1)} = ${fa(y0)}.`,
    });
  }

  // --- L3: دستگاه معادله‌های خطی ---
  // Solve clean systems: x + y = s, x - y = d
  for (const [x, y] of [[5, 2], [7, 3], [6, 1], [8, 4], [9, 2], [10, 3], [4, -1], [6, -2]]) {
    const s = x + y;
    const d = x - y;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `جواب دستگاه معادلات { x + y = ${fa(s)}  و  x − y = ${fa(d)} } کدام است؟`,
      correctText: `(${fa(x)} , ${fa(y)})`,
      distractors: [`(${fa(y)} , ${fa(x)})`, `(${fa(x + 1)} , ${fa(y - 1)})`, `(${fa(-x)} , ${fa(y)})`],
      solution: `با جمع دو معادله: ۲x = ${fa(s + d)} ← x = ${fa(x)}؛ پس y = ${fa(s)} − ${fa(x)} = ${fa(y)}.`,
    });
  }

  // General 2x2 systems: a1*x + y = c1, a2*x - y = c2
  for (const [a1, a2, x, y] of [
    [2, 1, 3, 1], [3, 1, 2, 4], [2, 3, 2, -1], [4, 1, 1, 3],
    [3, 2, 4, -2], [1, 2, 5, 2], [2, 2, 3, 5], [3, 4, 1, 6],
  ]) {
    const c1 = a1 * x + y;
    const c2 = a2 * x - y;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `در دستگاه { ${leadTerm(a1, 'x')} + y = ${fa(c1)}  و  ${leadTerm(a2, 'x')} − y = ${fa(c2)} } مقدار x کدام است؟`,
      correctText: fa(x),
      distractors: [fa(y), fa(x + 1), fa(x - 1), fa(x + 2)],
      solution: `با جمع دو معادله y حذف می‌شود: ${fa(a1 + a2)}x = ${fa(c1 + c2)} ← x = ${fa(x)}.`,
    });
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `در دستگاه { ${leadTerm(a1, 'x')} + y = ${fa(c1)}  و  ${leadTerm(a2, 'x')} − y = ${fa(c2)} } مقدار y کدام است؟`,
      correctText: fa(y),
      distractors: [fa(x), fa(-y), fa(y + 2), fa(y - 2)],
      solution: `ابتدا x = ${fa(x)} به دست می‌آید؛ با جایگذاری در معادله اول: y = ${fa(c1)} − ${fa(a1 * x)} = ${fa(y)}.`,
    });
  }

  // Number of solutions of a system
  const sysTypeQs = [
    {
      level: 'امتحانی',
      prompt: 'دستگاه { y = ۳x + ۲  و  y = ۳x − ۵ } چند جواب دارد؟',
      correctText: 'بدون جواب (صفر)',
      distractors: ['یک جواب', 'دو جواب', 'بی‌شمار جواب'],
      solution: 'شیب دو خط برابر (۳) اما عرض از مبدأها متفاوت است؛ پس دو خط موازی‌اند و دستگاه جواب ندارد.',
    },
    {
      level: 'امتحانی',
      prompt: 'دستگاه { ۲x + y = ۴  و  ۴x + ۲y = ۸ } چند جواب دارد؟',
      correctText: 'بی‌شمار جواب',
      distractors: ['یک جواب', 'بدون جواب', 'دو جواب'],
      solution: 'معادله دوم دقیقاً ۲ برابر معادله اول است؛ پس دو خط بر هم منطبق‌اند و بی‌شمار جواب دارند.',
    },
    {
      level: 'امتحانی',
      prompt: 'دستگاه { y = ۲x + ۱  و  y = -۳x + ۶ } چند جواب دارد؟',
      correctText: 'دقیقاً یک جواب',
      distractors: ['بدون جواب', 'بی‌شمار جواب', 'دو جواب'],
      solution: 'شیب‌های دو خط متفاوت‌اند (۲ ≠ -۳)؛ پس دو خط متقاطع‌اند و دقیقاً یک جواب دارند.',
    },
    {
      level: 'پیشرفته',
      prompt: 'به ازای کدام مقدار k دستگاه { kx + ۲y = ۵  و  ۳x + y = ۴ } بدون جواب است؟',
      correctText: '۶',
      distractors: ['۳', '۲', '-۶'],
      solution: 'برای موازی بودن باید نسبت ضرایب x و y برابر باشد: k/۳ = ۲/۱ ← k = ۶ (و ۵ ≠ ۸).',
    },
  ];
  for (const q of sysTypeQs) b.addMcq({ cat: 'l3', ...q });

  // --- Descriptive Practice (24 items) ---
  for (const [a, b1, xInt, yInt] of [[2, 3, 3, 2], [3, -4, 4, -3], [4, 5, 5, 4], [2, -3, 6, -4], [5, 2, 2, 5], [3, 2, 4, 6], [4, -3, 3, -4], [2, 5, 5, 2]]) {
    const c = a * xInt;
    b.addDesc({
      cat: 'l1', level: 'ساده',
      prompt: `نقاط تقاطع خط ${leadTerm(a, 'x')} ${signedTerm(b1, 'y')} = ${fa(c)} با محورهای مختصات را بیابید و توضیح دهید چگونه خط رسم می‌شود.`,
      solution: `با قرار دادن x = ۰: y = ${fa(yInt)} ← نقطه (۰ , ${fa(yInt)}). با قرار دادن y = ۰: x = ${fa(xInt)} ← نقطه (${fa(xInt)} , ۰). این دو نقطه را به هم وصل می‌کنیم.`,
    });
  }
  for (const [x1, y1, dx, m] of [[1, 3, 2, 2], [2, 1, 3, -2], [-1, 4, 2, 3], [0, -2, 4, 1], [3, 5, 2, -3], [-2, 0, 3, 2], [1, -3, 2, 4], [2, 6, 3, -1]]) {
    const x2 = x1 + dx;
    const y2 = y1 + m * dx;
    const bVal = y1 - m * x1;
    b.addDesc({
      cat: 'l2', level: 'امتحانی',
      prompt: `معادله خطی را بنویسید که از دو نقطه A(${fa(x1)} , ${fa(y1)}) و B(${fa(x2)} , ${fa(y2)}) می‌گذرد.`,
      solution: `شیب خط: m = (${fa(y2)} − (${fa(y1)})) / (${fa(x2)} − (${fa(x1)})) = ${fa(m)}. با جایگذاری نقطه A در y = mx + b داریم b = ${fa(bVal)}؛ پس معادله خط: y = ${linExpr(m, bVal)}.`,
    });
  }
  for (const [a1, a2, x, y] of [[2, 1, 3, 2], [3, 2, 2, 1], [4, 1, 2, -1], [2, 3, 1, 4], [5, 1, 1, 2], [3, 1, 4, -3], [2, 2, 3, 1], [1, 3, 2, 5]]) {
    const c1 = a1 * x + y;
    const c2 = a2 * x - y;
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `دستگاه معادله‌های { ${leadTerm(a1, 'x')} + y = ${fa(c1)}  و  ${leadTerm(a2, 'x')} − y = ${fa(c2)} } را به روش حذفی حل کنید و جواب را امتحان نمایید.`,
      solution: `با جمع دو معادله: ${fa(a1 + a2)}x = ${fa(c1 + c2)} ← x = ${fa(x)}. با جایگذاری در معادله اول: y = ${fa(y)}. جواب: (${fa(x)} , ${fa(y)}).`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 6) g9-ch7 — فصل ۷: عبارت‌های گویا
// ============================================================================
function buildG9Ch7() {
  const b = createBankBuilder('g9c7', 9700);

  // --- L1: معرفی و ساده‌کردن عبارت‌های گویا ---
  // Undefined value of (x + c) / (ax - ab)
  for (const [a, r, c] of [[2, 3, 5], [3, 4, 1], [2, -5, 7], [4, 2, -3], [5, -3, 2], [3, -2, 8], [2, 6, -1], [4, -1, 5]]) {
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `عبارت گویای (${linExpr(1, c)}) / (${linExpr(a, -a * r)}) به ازای چه مقداری از x تعریف‌نشده است؟`,
      correctText: `x = ${fa(r)}`,
      distractors: [`x = ${fa(-r)}`, `x = ${fa(-c)}`, `x = ${fa(a * r)}`],
      solution: `مخرج را صفر قرار می‌دهیم: ${linExpr(a, -a * r)} = ۰ ← x = ${fa(r)}.`,
    });
  }

  // Simplifying (x^2 - a^2) / (x^2 + (a+c)x + ac) = (x - a) / (x + c)
  for (const [a, c] of [[2, 3], [3, 2], [4, 1], [3, 5], [2, 5], [5, 2], [4, 3], [1, 4]]) {
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `شکل ساده‌شده عبارت گویای (x² − ${fa(a * a)}) / (${quadExpr(1, a + c, a * c)}) کدام است؟`,
      correctText: `(x − ${fa(a)}) / (x + ${fa(c)})`,
      distractors: [
        `(x + ${fa(a)}) / (x + ${fa(c)})`,
        `(x − ${fa(a)}) / (x − ${fa(c)})`,
        `(x + ${fa(c)}) / (x − ${fa(a)})`,
      ],
      solution: `صورت = (x − ${fa(a)})(x + ${fa(a)}) و مخرج = (x + ${fa(a)})(x + ${fa(c)}). با ساده‌کردن (x + ${fa(a)}) حاصل برابر (x − ${fa(a)}) / (x + ${fa(c)}) است.`,
    });
  }

  // Opposite sign simplification (k(a - x)) / (x^2 - a^2) = -k / (x + a)
  for (const [k, a] of [[2, 3], [3, 2], [4, 5], [5, 2], [2, 4], [3, 5]]) {
    b.addMcq({
      cat: 'l1', level: 'امتحانی',
      prompt: `شکل ساده‌شده عبارت (${fa(k * a)} − ${fa(k)}x) / (x² − ${fa(a * a)}) کدام است؟`,
      correctText: `-${fa(k)} / (x + ${fa(a)})`,
      distractors: [`${fa(k)} / (x + ${fa(a)})`, `-${fa(k)} / (x − ${fa(a)})`, `${fa(k)} / (x − ${fa(a)})`],
      solution: `صورت = -${fa(k)}(x − ${fa(a)}) و مخرج = (x − ${fa(a)})(x + ${fa(a)}) ← با ساده‌کردن: -${fa(k)} / (x + ${fa(a)}).`,
    });
  }

  const l1Curated = [
    {
      level: 'متوسط',
      prompt: 'عبارت (x + ۴) / (x² + ۹) به ازای چه مقادیری از x تعریف‌نشده است؟',
      correctText: 'به ازای هیچ عدد حقیقی تعریف‌نشده نیست',
      distractors: ['x = ۳ و x = -۳', 'x = -۴', 'x = ۰'],
      solution: 'مخرج x² + ۹ همواره مثبت (حداقل ۹) است و هرگز صفر نمی‌شود.',
    },
    {
      level: 'ساده',
      prompt: 'عبارت (x − ۵) / (x + ۲) به ازای چه مقداری از x برابر صفر می‌شود؟',
      correctText: 'x = ۵',
      distractors: ['x = -۲', 'x = ۰', 'x = -۵'],
      solution: 'کسر زمانی صفر است که صورت صفر و مخرج غیرصفر باشد: x − ۵ = ۰ ← x = ۵.',
    },
  ];
  for (const q of l1Curated) b.addMcq({ cat: 'l1', ...q });

  // --- L2: ضرب و تقسیم عبارت‌های گویا ---
  // Multiply: [(x^2 - a^2)/(x + b)] * [(x^2 + bx)/(x - a)] = x(x + a)
  for (const [a, c] of [[2, 3], [3, 4], [4, 5], [5, 2], [1, 6], [6, 2], [3, 7], [2, 8]]) {
    b.addMcq({
      cat: 'l2', level: 'متوسط',
      prompt: `حاصل ضرب [(x² − ${fa(a * a)}) / (x + ${fa(c)})] × [(x² + ${fa(c)}x) / (x − ${fa(a)})] پس از ساده‌سازی کدام است؟`,
      correctText: `x(x + ${fa(a)})`,
      distractors: [`x(x − ${fa(a)})`, `x(x + ${fa(c)})`, `(x + ${fa(a)}) / x`],
      solution: `پس از تجزیه صورت و مخرج، عامل‌های (x − ${fa(a)}) و (x + ${fa(c)}) ساده می‌شوند و حاصل x(x + ${fa(a)}) می‌ماند.`,
    });
  }

  // Divide: [(x^2 - a^2) / (kx)] ÷ [(x + a) / (2kx^2)] = 2x(x - a)
  for (const [a, k] of [[1, 2], [2, 3], [3, 2], [4, 5], [5, 3], [2, 4], [3, 4], [6, 2]]) {
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `حاصل تقسیم [(x² − ${fa(a * a)}) / (${fa(k)}x)] ÷ [(x + ${fa(a)}) / (${fa(2 * k)}x²)] کدام است؟`,
      correctText: `۲x(x − ${fa(a)})`,
      distractors: [`۲x(x + ${fa(a)})`, `(x − ${fa(a)}) / (۲x)`, `x(x − ${fa(a)})`],
      solution: `با ضرب در معکوس کسر دوم و ساده‌کردن (x + ${fa(a)}) و ${fa(k)}x، حاصل برابر ۲x(x − ${fa(a)}) می‌شود.`,
    });
  }

  // Monomial fraction product: (a*x / b*y) * (c*y^2 / d*x^2)
  for (const [p, q] of [[2, 3], [3, 4], [4, 5], [5, 2], [3, 5], [2, 7]]) {
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حاصل ضرب (${fa(p)}a / ${fa(q)}b) × (${fa(2 * q)}b² / ${fa(3 * p)}a²) کدام است؟`,
      correctText: '۲b / ۳a',
      distractors: ['۳b / ۲a', '۲a / ۳b', '۶b / a'],
      solution: `با ساده‌کردن ${fa(p)} و ${fa(q)} و همچنین a و b، حاصل ۲b / ۳a به دست می‌آید.`,
    });
  }

  // --- L3: جمع و تفریق عبارت‌های گویا ---
  // Opposite denominators: p/(x - a) + q/(a - x) = (p - q)/(x - a)
  for (const [p, q, a] of [[5, 2, 3], [7, 3, 2], [4, 9, 5], [8, 3, 4], [2, 6, 1], [9, 4, 7], [3, 8, 6], [6, 1, 2]]) {
    const diff = p - q;
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `حاصل [${fa(p)} / (x − ${fa(a)})] + [${fa(q)} / (${fa(a)} − x)] کدام است؟`,
      correctText: `${fa(diff)} / (x − ${fa(a)})`,
      distractors: [`${fa(p + q)} / (x − ${fa(a)})`, `${fa(-diff)} / (x − ${fa(a)})`, `${fa(diff)} / (${fa(a)} − x)`],
      solution: `چون ${fa(a)} − x = -(x − ${fa(a)}) است، عبارت برابر (${fa(p)} − ${fa(q)}) / (x − ${fa(a)}) = ${fa(diff)} / (x − ${fa(a)}) می‌شود.`,
    });
  }

  // Same denominator subtraction with sign trap: (2x + p)/(x - a) - (x - q)/(x - a) = (x + p + q)/(x - a)
  for (const [p, q, a] of [[1, 2, 3], [3, 4, 5], [2, 5, 1], [4, 1, 2], [5, 3, 4], [1, 6, 2], [2, 3, 7], [4, 5, 3]]) {
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `حاصل [(۲x + ${fa(p)}) / (x − ${fa(a)})] − [(x − ${fa(q)}) / (x − ${fa(a)})] کدام است؟`,
      correctText: `(x + ${fa(p + q)}) / (x − ${fa(a)})`,
      distractors: [
        `(x + ${fa(p - q)}) / (x − ${fa(a)})`,
        `(۳x + ${fa(p - q)}) / (x − ${fa(a)})`,
        `(x − ${fa(p + q)}) / (x − ${fa(a)})`,
      ],
      solution: `صورت: (۲x + ${fa(p)}) − (x − ${fa(q)}) = ۲x + ${fa(p)} − x + ${fa(q)} = x + ${fa(p + q)}.`,
    });
  }

  // Adding p/(x+1) + q/(x-1) = ((p+q)x + (q-p)) / (x^2 - 1)
  for (const [p, q] of [[2, 3], [3, 1], [4, 2], [1, 5], [5, 2], [2, 5]]) {
    const num = linExpr(p + q, q - p);
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `حاصل [${fa(p)} / (x + ۱)] + [${fa(q)} / (x − ۱)] کدام است؟`,
      correctText: `(${num}) / (x² − ۱)`,
      distractors: [
        `(${linExpr(p + q, p - q)}) / (x² − ۱)`,
        `${fa(p + q)} / (۲x)`,
        `(${linExpr(p - q, p + q)}) / (x² − ۱)`,
      ],
      solution: `مخرج مشترک (x + ۱)(x − ۱) = x² − ۱ است و صورت برابر ${fa(p)}(x − ۱) + ${fa(q)}(x + ۱) = ${num}.`,
    });
  }

  // --- L4: تقسیم چندجمله‌ای‌ها ---
  // Remainder of (x^2 + bx + c) ÷ (x - r) = r^2 + b*r + c
  for (const [b1, c, r] of [
    [3, 5, 2], [-4, 7, 3], [2, -1, 4], [-5, 9, 2], [1, 4, -2],
    [4, 2, -1], [-3, 5, 4], [5, 8, -2], [-2, 6, 3], [3, -4, 1],
  ]) {
    const rem = r * r + b1 * r + c;
    b.addMcq({
      cat: 'l4', level: 'امتحانی',
      prompt: `باقی‌مانده تقسیم (${quadExpr(1, b1, c)}) بر (${linExpr(1, -r)}) کدام است؟`,
      correctText: fa(rem),
      distractors: [fa(rem + 2), fa(rem - 2), fa(-rem), fa(c)],
      solution: `با انجام الگوریتم تقسیم (یا جایگذاری ریشه مقسوم‌علیه x = ${fa(r)}) باقی‌مانده برابر ${fa(rem)} به دست می‌آید.`,
    });
  }

  // Quotient of (x^2 + (p+q)x + pq) ÷ (x + p) = x + q
  for (const [p, q] of [[2, 5], [3, -4], [-2, 6], [4, 3], [-5, -2], [1, 8]]) {
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `خارج‌قسمت تقسیم (${quadExpr(1, p + q, p * q)}) بر (${linExpr(1, p)}) کدام است؟`,
      correctText: linExpr(1, q),
      distractors: [linExpr(1, -q), linExpr(1, p), linExpr(1, q + 2)],
      solution: `چون ${quadExpr(1, p + q, p * q)} = (${linExpr(1, p)})(${linExpr(1, q)}) است، خارج‌قسمت برابر ${linExpr(1, q)} می‌باشد.`,
    });
  }

  // Degree of quotient
  for (const [d1, d2] of [[5, 2], [6, 2], [4, 1], [7, 3], [5, 3], [8, 2]]) {
    b.addMcq({
      cat: 'l4', level: 'ساده',
      prompt: `اگر چندجمله‌ای از درجه ${fa(d1)} را بر چندجمله‌ای از درجه ${fa(d2)} تقسیم کنیم، درجه خارج‌قسمت کدام است؟`,
      correctText: fa(d1 - d2),
      distractors: [fa(d1 + d2), fa(d2 - 1), fa(d1)],
      solution: `درجه خارج‌قسمت برابر تفاضل درجه مقسوم و مقسوم‌علیه است: ${fa(d1)} − ${fa(d2)} = ${fa(d1 - d2)}.`,
    });
  }

  // --- Descriptive Practice (24 items) ---
  for (const [a, c] of [[2, 3], [3, 4], [4, 2], [5, 1], [3, 5], [2, 6]]) {
    b.addDesc({
      cat: 'l1', level: 'متوسط',
      prompt: `مقادیر تعریف‌نشده و شکل ساده‌شده عبارت (x² − ${fa(a * a)}) / (${quadExpr(1, a + c, a * c)}) را بنویسید.`,
      solution: `مخرج = (x + ${fa(a)})(x + ${fa(c)}) پس برای x = -${fa(a)} و x = -${fa(c)} تعریف‌نشده است. شکل ساده: (x − ${fa(a)}) / (x + ${fa(c)}).`,
    });
  }
  for (const [a, k] of [[2, 3], [3, 2], [4, 5], [5, 2], [1, 4], [6, 3]]) {
    b.addDesc({
      cat: 'l2', level: 'امتحانی',
      prompt: `حاصل تقسیم [(x² − ${fa(a * a)}) / (${fa(k)}x)] ÷ [(x + ${fa(a)}) / (${fa(2 * k)}x²)] را با نوشتن مراحل تجزیه و ساده‌سازی بیابید.`,
      solution: `تبدیل به ضرب در معکوس و تجزیه مزدوج: [(x − ${fa(a)})(x + ${fa(a)}) / (${fa(k)}x)] × [${fa(2 * k)}x² / (x + ${fa(a)})] = ۲x(x − ${fa(a)}).`,
    });
  }
  for (const [p, q] of [[2, 3], [3, 2], [4, 1], [5, 3], [1, 4], [3, 5]]) {
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `حاصل [${fa(p)} / (x + ۲)] + [${fa(q)} / (x − ۲)] را به یک کسر ساده تبدیل کنید.`,
      solution: `مخرج مشترک: (x + ۲)(x − ۲) = x² − ۴. صورت: ${fa(p)}(x − ۲) + ${fa(q)}(x + ۲) = ${linExpr(p + q, 2 * (q - p))}.`,
    });
  }
  for (const [b1, c, r] of [[5, 8, -2], [-3, 7, 2], [4, 9, -1], [-5, 11, 3], [2, 5, -3], [-4, 10, 1]]) {
    const qConst = b1 + r;
    const rem = r * r + b1 * r + c;
    b.addDesc({
      cat: 'l4', level: 'امتحانی',
      prompt: `خارج‌قسمت و باقی‌مانده تقسیم (${quadExpr(1, b1, c)}) بر (${linExpr(1, -r)}) را به روش تقسیم چندجمله‌ای‌ها بیابید.`,
      solution: `با انجام الگوریتم تقسیم: خارج‌قسمت = ${linExpr(1, qConst)} و باقی‌مانده = ${fa(rem)}.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

// ============================================================================
// 7) g9-ch8 — فصل ۸: حجم و مساحت
// ============================================================================
function buildG9Ch8() {
  const b = createBankBuilder('g9c8', 9800);

  // --- L1: حجم و مساحت کره ---
  // Sphere surface area 4πr^2
  for (const r of [2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const area = 4 * r * r;
    b.addMcq({
      cat: 'l1', level: 'ساده',
      prompt: `مساحت سطح کره‌ای به شعاع ${fa(r)} سانتی‌متر بر حسب π کدام است؟`,
      correctText: `${fa(area)}π`,
      distractors: [`${fa(r * r)}π`, `${fa(2 * r * r)}π`, `${fa(4 * r)}π`],
      solution: `S = ۴πr² = ۴ × π × ${fa(r)}² = ${fa(area)}π.`,
    });
  }

  // Sphere volume (4/3)πr^3 (multiples of 3 for clean integer π)
  for (const r of [3, 6, 9, 12, 15]) {
    const vol = (4 * r * r * r) / 3;
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `حجم کره‌ای به شعاع ${fa(r)} سانتی‌متر بر حسب π کدام است؟`,
      correctText: `${fa(vol)}π`,
      distractors: [`${fa(4 * r * r)}π`, `${fa(vol / 2)}π`, `${fa(r * r * r)}π`],
      solution: `V = (۴/۳)πr³ = (۴/۳) × π × ${fa(r * r * r)} = ${fa(vol)}π.`,
    });
  }

  // Solid hemisphere total surface area 3πr^2
  for (const r of [2, 3, 4, 5, 6, 8]) {
    const area = 3 * r * r;
    b.addMcq({
      cat: 'l1', level: 'امتحانی',
      prompt: `مساحت کل یک نیم‌کره «توپر» به شعاع ${fa(r)} سانتی‌متر بر حسب π کدام است؟`,
      correctText: `${fa(area)}π`,
      distractors: [`${fa(2 * r * r)}π`, `${fa(4 * r * r)}π`, `${fa(r * r)}π`],
      solution: `مساحت کل نیم‌کره توپر = مساحت خمیده (۲πr²) + مساحت دایره کف (πr²) = ۳πr² = ${fa(area)}π.`,
    });
  }

  // Scaling radius by k: area scales by k^2, volume by k^3
  for (const k of [2, 3, 4, 5]) {
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `اگر شعاع یک کره ${fa(k)} برابر شود، مساحت سطح آن چند برابر می‌شود؟`,
      correctText: `${fa(k * k)} برابر`,
      distractors: [`${fa(k)} برابر`, `${fa(k * k * k)} برابر`, `${fa(2 * k)} برابر`],
      solution: `مساحت متناسب با r² است؛ پس ${fa(k)}² = ${fa(k * k)} برابر می‌شود.`,
    });
    b.addMcq({
      cat: 'l1', level: 'امتحانی',
      prompt: `اگر شعاع یک کره ${fa(k)} برابر شود، حجم آن چند برابر می‌شود؟`,
      correctText: `${fa(k * k * k)} برابر`,
      distractors: [`${fa(k * k)} برابر`, `${fa(k)} برابر`, `${fa(3 * k)} برابر`],
      solution: `حجم متناسب با r³ است؛ پس ${fa(k)}³ = ${fa(k * k * k)} برابر می‌شود.`,
    });
  }

  // Reverse: given 4πr^2 find r
  for (const r of [3, 4, 5, 6, 7]) {
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `مساحت سطح کره‌ای ${fa(4 * r * r)}π سانتی‌متر مربع است. شعاع این کره چند سانتی‌متر است؟`,
      correctText: fa(r),
      distractors: [fa(r * 2), fa(r * r), fa(r + 1)],
      solution: `۴πr² = ${fa(4 * r * r)}π ← r² = ${fa(r * r)} ← r = ${fa(r)}.`,
    });
  }

  // Diameter given -> surface area 4πr^2 (tests diameter vs radius trap)
  for (const r of [2, 3, 4, 5, 6]) {
    const d = 2 * r;
    const area = 4 * r * r;
    b.addMcq({
      cat: 'l1', level: 'امتحانی',
      prompt: `مساحت سطح کره‌ای به «قطر» ${fa(d)} سانتی‌متر بر حسب π کدام است؟`,
      correctText: `${fa(area)}π`,
      distractors: [`${fa(4 * d * d)}π`, `${fa(2 * r * r)}π`, `${fa(r * r)}π`],
      solution: `ابتدا شعاع را می‌یابیم: r = ${fa(d)} ÷ ۲ = ${fa(r)}. سپس S = ۴πr² = ${fa(area)}π.`,
    });
  }

  // Hemisphere volume (2/3)πr^3
  for (const r of [3, 6, 9, 12]) {
    const vol = (2 * r * r * r) / 3;
    b.addMcq({
      cat: 'l1', level: 'متوسط',
      prompt: `حجم نیم‌کره‌ای به شعاع ${fa(r)} سانتی‌متر بر حسب π کدام است؟`,
      correctText: `${fa(vol)}π`,
      distractors: [`${fa(vol * 2)}π`, `${fa(3 * r * r)}π`, `${fa(r * r * r)}π`],
      solution: `V = (۲/۳)πr³ = (۲/۳) × π × ${fa(r * r * r)} = ${fa(vol)}π.`,
    });
  }

  // --- L2: حجم هرم و مخروط ---
  // Volume of cone (1/3)πr^2 h
  for (const [r, h] of [[3, 5], [3, 7], [4, 6], [4, 9], [5, 6], [6, 4], [6, 5], [2, 9], [3, 10], [5, 9]]) {
    const vol = (r * r * h) / 3;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حجم مخروطی به شعاع قاعده ${fa(r)} و ارتفاع ${fa(h)} سانتی‌متر بر حسب π کدام است؟`,
      correctText: `${fa(vol)}π`,
      distractors: [`${fa(vol * 3)}π`, `${fa(vol * 2)}π`, `${fa(r * h)}π`],
      solution: `V = (۱/۳)πr²h = (۱/۳) × π × ${fa(r * r)} × ${fa(h)} = ${fa(vol)}π.`,
    });
  }

  // Volume of square pyramid (1/3) a^2 h
  for (const [a, h] of [[3, 8], [6, 5], [6, 10], [4, 9], [5, 6], [9, 4], [3, 12], [6, 7]]) {
    const vol = (a * a * h) / 3;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حجم هرمی با قاعده مربع به ضلع ${fa(a)} و ارتفاع ${fa(h)} سانتی‌متر کدام است؟`,
      correctText: `${fa(vol)} سانتی‌متر مکعب`,
      distractors: [`${fa(vol * 3)} سانتی‌متر مکعب`, `${fa(a * h)} سانتی‌متر مکعب`, `${fa(vol * 2)} سانتی‌متر مکعب`],
      solution: `مساحت قاعده = ${fa(a * a)} ← حجم = (۱/۳) × ${fa(a * a)} × ${fa(h)} = ${fa(vol)}.`,
    });
  }

  // Cylinder to cone volume ratio (3:1)
  for (const cyl of [45, 60, 75, 90, 120, 150]) {
    const cone = cyl / 3;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حجم استوانه‌ای ${fa(cyl)} سانتی‌متر مکعب است. حجم مخروط هم‌قاعده و هم‌ارتفاع آن کدام است؟`,
      correctText: `${fa(cone)} سانتی‌متر مکعب`,
      distractors: [`${fa(cyl / 2)} سانتی‌متر مکعب`, `${fa(cyl * 3)} سانتی‌متر مکعب`, `${fa(cone * 2)} سانتی‌متر مکعب`],
      solution: `حجم مخروط یک‌سوم حجم استوانه هم‌قاعده و هم‌ارتفاع آن است: ${fa(cyl)} ÷ ۳ = ${fa(cone)}.`,
    });
  }

  // Cone slant height using Pythagorean triples
  for (const [r, h, l] of [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15]]) {
    b.addMcq({
      cat: 'l2', level: 'امتحانی',
      prompt: `در مخروطی شعاع قاعده ${fa(r)} و ارتفاع ${fa(h)} است. طول مولد (یال خمیده) آن کدام است؟`,
      correctText: fa(l),
      distractors: [fa(r + h), fa(l + 2), fa(l - 1)],
      solution: `طبق فیثاغورس: l = √(${fa(r)}² + ${fa(h)}²) = √${fa(r * r + h * h)} = ${fa(l)}.`,
    });
  }

  // --- L3: اجسام دورانی و ترکیبی ---
  // Revolution of rectangle (a x b) around side a -> cylinder with h = a, r = b, V = π b^2 a
  for (const [a, c] of [[3, 4], [4, 3], [5, 2], [2, 5], [6, 3], [3, 6], [4, 5], [5, 4]]) {
    const vol = c * c * a;
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `مستطیلی به ابعاد ${fa(a)} و ${fa(c)} را حول ضلع ${fa(a)} دوران می‌دهیم. حجم استوانه حاصل بر حسب π کدام است؟`,
      correctText: `${fa(vol)}π`,
      distractors: [`${fa(a * a * c)}π`, `${fa(2 * a * c)}π`, `${fa(vol * 2)}π`],
      solution: `محور دوران ارتفاع است (h = ${fa(a)}) و ضلع دیگر شعاع است (r = ${fa(c)}) ← V = π(${fa(c)}²)(${fa(a)}) = ${fa(vol)}π.`,
    });
  }

  // Revolution of right triangle (legs a, b) around leg a -> cone V = (1/3)π b^2 a
  for (const [a, c] of [[3, 4], [4, 3], [6, 5], [3, 5], [9, 4], [6, 2], [3, 7], [6, 4]]) {
    const vol = (c * c * a) / 3;
    b.addMcq({
      cat: 'l3', level: 'امتحانی',
      prompt: `مثلث قائم‌الزاویه‌ای با اضلاع قائم ${fa(a)} و ${fa(c)} را حول ضلع ${fa(a)} دوران می‌دهیم. حجم مخروط حاصل بر حسب π کدام است؟`,
      correctText: `${fa(vol)}π`,
      distractors: [`${fa(vol * 3)}π`, `${fa(a * c)}π`, `${fa(vol * 2)}π`],
      solution: `ارتفاع h = ${fa(a)} و شعاع r = ${fa(c)} ← V = (۱/۳)π(${fa(c)}²)(${fa(a)}) = ${fa(vol)}π.`,
    });
  }

  // Cylinder lateral surface area 2πrh
  for (const [r, h] of [[2, 5], [3, 7], [4, 6], [5, 8], [3, 10], [6, 5]]) {
    const lat = 2 * r * h;
    b.addMcq({
      cat: 'l3', level: 'ساده',
      prompt: `مساحت جانبی استوانه‌ای به شعاع ${fa(r)} و ارتفاع ${fa(h)} بر حسب π کدام است؟`,
      correctText: `${fa(lat)}π`,
      distractors: [`${fa(r * r * h)}π`, `${fa(r * h)}π`, `${fa(lat + 2 * r * r)}π`],
      solution: `مساحت جانبی استوانه = ۲πrh = ۲ × π × ${fa(r)} × ${fa(h)} = ${fa(lat)}π.`,
    });
  }

  // Cylinder total surface area 2πrh + 2πr^2
  for (const [r, h] of [[2, 5], [3, 4], [4, 5], [5, 3], [2, 8], [3, 6]]) {
    const tot = 2 * r * h + 2 * r * r;
    b.addMcq({
      cat: 'l3', level: 'متوسط',
      prompt: `مساحت کل استوانه‌ای به شعاع ${fa(r)} و ارتفاع ${fa(h)} بر حسب π کدام است؟`,
      correctText: `${fa(tot)}π`,
      distractors: [`${fa(2 * r * h)}π`, `${fa(2 * r * h + r * r)}π`, `${fa(r * r * h)}π`],
      solution: `مساحت کل = ۲πrh + ۲πr² = ${fa(2 * r * h)}π + ${fa(2 * r * r)}π = ${fa(tot)}π.`,
    });
  }

  // Rectangular pyramid volume (1/3) a b h
  for (const [a, c, h] of [[4, 6, 5], [3, 8, 7], [5, 6, 4], [4, 9, 5], [6, 7, 3], [5, 9, 4]]) {
    const vol = (a * c * h) / 3;
    b.addMcq({
      cat: 'l2', level: 'ساده',
      prompt: `حجم هرمی با قاعده مستطیل به ابعاد ${fa(a)} و ${fa(c)} و ارتفاع ${fa(h)} کدام است؟`,
      correctText: fa(vol),
      distractors: [fa(vol * 3), fa(a * c), fa(vol * 2)],
      solution: `V = (۱/۳) × (${fa(a)} × ${fa(c)}) × ${fa(h)} = ${fa(vol)}.`,
    });
  }

  // Composite: cylinder + cone with same r, h_cyl, h_cone
  for (const [r, hc, hk] of [[3, 5, 4], [3, 7, 6], [6, 4, 3], [3, 8, 9], [6, 5, 6]]) {
    const vol = r * r * hc + (r * r * hk) / 3;
    b.addMcq({
      cat: 'l3', level: 'پیشرفته',
      prompt: `جسمی از یک استوانه به شعاع ${fa(r)} و ارتفاع ${fa(hc)} و یک مخروط هم‌قاعده روی آن به ارتفاع ${fa(hk)} ساخته شده است. حجم کل جسم بر حسب π کدام است؟`,
      correctText: `${fa(vol)}π`,
      distractors: [`${fa(r * r * (hc + hk))}π`, `${fa(r * r * hc)}π`, `${fa(vol + r * r)}π`],
      solution: `حجم استوانه = ${fa(r * r * hc)}π و حجم مخروط = ${fa((r * r * hk) / 3)}π ← جمع = ${fa(vol)}π.`,
    });
  }

  // --- Descriptive Practice (24 items) ---
  for (const r of [3, 6, 9, 12, 4, 5, 2, 7]) {
    const s = 4 * r * r;
    const vNum = 4 * r * r * r;
    const vStr = vNum % 3 === 0 ? `${fa(vNum / 3)}π` : `(${fa(vNum)}/۳)π`;
    b.addDesc({
      cat: 'l1', level: 'ساده',
      prompt: `مساحت سطح و حجم کره‌ای به شعاع ${fa(r)} سانتی‌متر را بر حسب π با نوشتن فرمول‌ها حساب کنید.`,
      solution: `مساحت: S = ۴πr² = ${fa(s)}π سانتی‌متر مربع. حجم: V = (۴/۳)πr³ = ${vStr} سانتی‌متر مکعب.`,
    });
  }
  for (const [r, h] of [[3, 8], [4, 9], [5, 6], [6, 7], [3, 12], [6, 10], [2, 15], [4, 12]]) {
    const vol = (r * r * h) / 3;
    b.addDesc({
      cat: 'l2', level: 'متوسط',
      prompt: `حجم مخروطی به شعاع قاعده ${fa(r)} و ارتفاع ${fa(h)} سانتی‌متر و همچنین حجم استوانه هم‌قاعده و هم‌ارتفاع آن را بر حسب π محاسبه کنید.`,
      solution: `حجم مخروط: V = (۱/۳)πr²h = ${fa(vol)}π. حجم استوانه هم‌قاعده و هم‌ارتفاع = ۳ برابر آن یعنی ${fa(vol * 3)}π.`,
    });
  }
  for (const [a, c] of [[3, 4], [4, 5], [5, 3], [6, 2], [3, 6], [2, 7], [4, 6], [5, 6]]) {
    const v1 = c * c * a;
    const v2 = a * a * c;
    b.addDesc({
      cat: 'l3', level: 'امتحانی',
      prompt: `مستطیلی به طول ${fa(Math.max(a, c))} و عرض ${fa(Math.min(a, c))} را یک بار حول طول و یک بار حول عرض دوران می‌دهیم. حجم هر دو استوانه حاصل را محاسبه و مقایسه کنید.`,
      solution: `دوران حول ضلع ${fa(a)}: حجم = π(${fa(c)}²)(${fa(a)}) = ${fa(v1)}π. دوران حول ضلع ${fa(c)}: حجم = π(${fa(a)}²)(${fa(c)}) = ${fa(v2)}π. دوران حول ضلع کوچک‌تر حجم بزرگ‌تری می‌سازد.`,
    });
  }

  return { openPractice: b.mcqs, descriptivePractice: b.descs };
}

const BANKS_G9 = {
  'g9-ch1': buildG9Ch1(),
  'g9-ch2': buildG9Ch2(),
  'g9-ch3': buildG9Ch3(),
  'g9-ch5': buildG9Ch5(),
  'g9-ch6': buildG9Ch6(),
  'g9-ch7': buildG9Ch7(),
  'g9-ch8': buildG9Ch8(),
};

module.exports = BANKS_G9;
