/* ============================================================================
 * MADAR RIAZI — Complete Visual & Step-by-Step Interactive Math Labs
 * Covers all 4 chapters (Grades 7, 8, 9) with live SVG graphics and full
 * step-by-step "چطور به این جواب رسیدیم؟" explanations.
 * ============================================================================ */
(function () {
  'use strict';

  const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const SUP_MAP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  function fa(v) {
    return String(v).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
  }
  function toSup(n) {
    return String(n).split('').map((c) => SUP_MAP[c] || c).join('');
  }
  function toLatin(v) {
    return String(v ?? '')
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[٫\/]/g, '.')
      .replace(/[−–—]/g, '-')
      .trim();
  }
  function parseStrictNum(raw) {
    const s = toLatin(raw);
    if (!s || s === '-' || s === '.' || s === '-.') return NaN;
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }
  function formatCompactFactors(list) {
    if (!list.length) return '—';
    if (list.length <= 3) return list.map(fa).join(' × ');
    const counts = new Map();
    for (const p of list) counts.set(p, (counts.get(p) || 0) + 1);
    return [...counts.entries()]
      .map(([p, e]) => (e > 1 ? `${fa(p)}${toSup(e)}` : fa(p)))
      .join(' × ');
  }
  function warnBox(msg) {
    return `<div style="padding:12px 14px; border-radius:12px; background:#fff1f2; border:1px solid #fecdd3; color:#be123c; font-weight:700; font-size:0.88rem; text-align:right;" dir="rtl">⚠️ ${msg}</div>`;
  }
  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) { const t = b; b = a % b; a = t; }
    return a || 1;
  }
  function isPrime(n) {
    if (n < 2) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;
    for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return false;
    return true;
  }
  function factorize(n) {
    const f = [];
    let d = 2, x = Math.abs(Math.round(n));
    while (d * d <= x) {
      while (x % d === 0) { f.push(d); x = Math.floor(x / d); }
      d++;
    }
    if (x > 1) f.push(x);
    return f;
  }
  function divisors(n) {
    const res = [];
    for (let i = 1; i * i <= n; i++) {
      if (n % i === 0) {
        res.push(i);
        if (i * i !== n) res.push(n / i);
      }
    }
    return res.sort((a, b) => a - b);
  }
  function stepsBox(title, steps) {
    return `
      <div class="lab-steps-box" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-right:4px solid var(--indigo); border-radius:14px; padding:14px 16px;">
        <div style="font-weight:800; color:var(--indigo); margin-bottom:8px; font-size:0.95rem;">🧭 ${title}</div>
        <ol style="margin:0; padding-right:20px; display:flex; flex-direction:column; gap:6px; line-height:1.85; font-size:0.92rem; color:#1e293b;">
          ${steps.map((s) => `<li>${s}</li>`).join('')}
        </ol>
      </div>
    `;
  }

  function renderTabs(stage, title, subtitle, tools) {
    let activeId = tools[0].id;
    const draw = () => {
      const activeTool = tools.find((t) => t.id === activeId) || tools[0];
      stage.innerHTML = `
        <div class="card" style="margin-bottom:14px; background:linear-gradient(135deg,#eef2ff 0%,#ecfdf5 100%); border-color:#c7d2fe;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <div>
              <h3 style="margin:0; color:#1e1b4b; font-size:1.08rem;">🧪 ${title}</h3>
              <p style="margin:4px 0 0; font-size:0.86rem; color:#475569;">${subtitle}</p>
            </div>
            <span class="chip chip-indigo">${fa(tools.length)} ابزار تعاملی + راه‌حل گام‌به‌گام</span>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:12px;">
            ${tools.map((t) => `
              <button type="button" class="btn btn-sm ${t.id === activeId ? 'btn-primary' : 'btn-outline'} lab-tool-tab" data-tid="${t.id}">
                ${t.icon} ${t.label}
              </button>
            `).join('')}
          </div>
        </div>
        <div id="lab-tool-body" class="card lab-card"></div>
      `;
      stage.querySelectorAll('.lab-tool-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeId = btn.dataset.tid;
          draw();
        });
      });
      activeTool.render(stage.querySelector('#lab-tool-body'));
    };
    draw();
  }

  // ==========================================================================
  // 1) G7-CH4: هندسه و استدلال (مثلث SVG، ساعت زنده SVG، تبدیلات مختصاتی، پاره‌خط و چندضلعی)
  // ==========================================================================
  function renderGeometryLab(stage) {
    renderTabs(
      stage,
      'آزمایشگاه جامع هندسه و استدلال (پایه هفتم — فصل ۴)',
      'با اسلایدرها شکل‌ها را زنده تغییر بده، رسم واقعی SVG را ببین و مراحل رسیدن به جواب را گام‌به‌گام یاد بگیر.',
      [
        {
          id: 'triangle',
          icon: '📐',
          label: 'نامساوی مثلث (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">شبیه‌ساز زنده نامساوی مثلث</h4>
              <p class="muted" style="margin:0 0 12px; font-size:0.86rem;">طول سه ضلع را تغییر بده تا ببینی آیا مثلث بسته می‌شود یا نه.</p>
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
                <button type="button" class="btn btn-outline btn-sm tri-preset" data-v="3,4,5">مثلث قائم ۳-۴-۵</button>
                <button type="button" class="btn btn-outline btn-sm tri-preset" data-v="6,6,6">متساوی‌الاضلاع</button>
                <button type="button" class="btn btn-outline btn-sm tri-preset" data-v="5,5,8">متساوی‌الساقین</button>
                <button type="button" class="btn btn-outline btn-sm tri-preset" data-v="2,3,8">حالت ناممکن (۲، ۳، ۸)</button>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px;">
                <label class="field"><span>ضلع a: <strong id="tri-va">5</strong></span><input id="tri-a" type="range" min="1" max="15" value="5" /></label>
                <label class="field"><span>ضلع b: <strong id="tri-vb">6</strong></span><input id="tri-b" type="range" min="1" max="15" value="6" /></label>
                <label class="field"><span>ضلع c (قاعده): <strong id="tri-vc">8</strong></span><input id="tri-c" type="range" min="1" max="15" value="8" /></label>
              </div>
              <div id="tri-svg-wrap" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr"></div>
              <div id="tri-steps"></div>
            `;
            const update = () => {
              const a = Number(box.querySelector('#tri-a').value);
              const b = Number(box.querySelector('#tri-b').value);
              const c = Number(box.querySelector('#tri-c').value);
              box.querySelector('#tri-va').textContent = fa(a);
              box.querySelector('#tri-vb').textContent = fa(b);
              box.querySelector('#tri-vc').textContent = fa(c);

              const sorted = [a, b, c].sort((x, y) => x - y);
              const ok = sorted[0] + sorted[1] > sorted[2];
              let svg = '';
              if (ok) {
                const cosA = Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)));
                const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
                const rawB = [0, 0];
                const rawC = [c, 0];
                const rawA = [b * cosA, -b * sinA];
                const minX = Math.min(rawA[0], rawB[0], rawC[0]);
                const maxX = Math.max(rawA[0], rawB[0], rawC[0]);
                const minY = Math.min(rawA[1], rawB[1], rawC[1]);
                const maxY = Math.max(rawA[1], rawB[1], rawC[1]);
                const spanX = Math.max(maxX - minX, 0.5);
                const spanY = Math.max(maxY - minY, 0.5);
                const padX = 52, padTop = 34, padBot = 36;
                const availW = 360 - padX * 2;
                const availH = 220 - padTop - padBot;
                const fitScale = Math.min(availW / spanX, availH / spanY);
                const offsetX = padX + (availW - spanX * fitScale) / 2 - minX * fitScale;
                const offsetY = padTop + (availH - spanY * fitScale) / 2 - minY * fitScale;
                const ax = offsetX + rawA[0] * fitScale, ay = offsetY + rawA[1] * fitScale;
                const bx = offsetX + rawB[0] * fitScale, by = offsetY + rawB[1] * fitScale;
                const cx = offsetX + rawC[0] * fitScale, cy = offsetY + rawC[1] * fitScale;
                const bLabelX = Math.max(28, (bx + ax) / 2 - 18);
                const aLabelX = Math.min(332, (cx + ax) / 2 + 18);
                svg = `
                  <svg viewBox="0 0 360 220" style="width:100%; max-width:380px; height:auto; display:block; margin:0 auto;">
                    <polygon points="${ax.toFixed(1)},${ay.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)} ${cx.toFixed(1)},${cy.toFixed(1)}" fill="rgba(79,70,229,0.12)" stroke="#4f46e5" stroke-width="3" stroke-linejoin="round"/>
                    <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="4.5" fill="#10b981"/>
                    <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="4.5" fill="#4f46e5"/>
                    <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="#4f46e5"/>
                    <text x="${((bx + cx) / 2).toFixed(1)}" y="${(by + 20).toFixed(1)}" text-anchor="middle" fill="#1e293b" font-size="13" font-weight="800">c = ${fa(c)}</text>
                    <text x="${bLabelX.toFixed(1)}" y="${((by + ay) / 2).toFixed(1)}" text-anchor="middle" fill="#4f46e5" font-size="13" font-weight="800">b = ${fa(b)}</text>
                    <text x="${aLabelX.toFixed(1)}" y="${((cy + ay) / 2).toFixed(1)}" text-anchor="middle" fill="#059669" font-size="13" font-weight="800">a = ${fa(a)}</text>
                  </svg>
                `;
              } else {
                const maxSide = sorted[2];
                const s1 = sorted[0], s2 = sorted[1];
                const baseScale = 250 / Math.max(maxSide, 1);
                const bx = 55, by = 142, cx = bx + maxSide * baseScale;
                const x1 = bx + s1 * baseScale * 0.85, y1 = by - Math.min(76, s1 * baseScale * 0.45);
                const x2 = cx - s2 * baseScale * 0.85, y2 = by - Math.min(76, s2 * baseScale * 0.45);
                svg = `
                  <svg viewBox="0 0 360 190" style="width:100%; max-width:380px; height:auto; display:block; margin:0 auto;">
                    <line x1="${bx}" y1="${by}" x2="${cx.toFixed(1)}" y2="${by}" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
                    <line x1="${bx}" y1="${by}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#4f46e5" stroke-width="3.5" stroke-dasharray="6 4"/>
                    <line x1="${cx.toFixed(1)}" y1="${by}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#10b981" stroke-width="3.5" stroke-dasharray="6 4"/>
                    <text x="180" y="34" text-anchor="middle" fill="#dc2626" font-size="14" font-weight="800">دو ضلع کوتاه‌تر به هم نمی‌رسند!</text>
                    <text x="${((bx + cx) / 2).toFixed(1)}" y="${by + 24}" text-anchor="middle" fill="#dc2626" font-size="13" font-weight="800">بزرگ‌ترین ضلع = ${fa(maxSide)}</text>
                  </svg>
                `;
              }
              box.querySelector('#tri-svg-wrap').innerHTML = svg;

              const typeLabel = !ok ? 'تشکیل نمی‌شود' : (a === b && b === c) ? 'متساوی‌الاضلاع' : (a === b || b === c || a === c) ? 'متساوی‌الساقین' : 'مختلف‌الاضلاع';
              const minC = Math.abs(a - b) + 1;
              const maxC = a + b - 1;
              box.querySelector('#tri-steps').innerHTML = stepsBox('چطور به این جواب رسیدیم؟', [
                `<strong>گام ۱ (مرتب‌سازی ضلع‌ها):</strong> دو ضلع کوتاه‌تر <strong>${fa(sorted[0])}</strong> و <strong>${fa(sorted[1])}</strong> و بزرگ‌ترین ضلع <strong>${fa(sorted[2])}</strong> است.`,
                `<strong>گام ۲ (بررسی شرط نامساوی مثلث):</strong> مجموع دو ضلع کوتاه‌تر = ${fa(sorted[0])} + ${fa(sorted[1])} = <strong>${fa(sorted[0] + sorted[1])}</strong>.`,
                ok
                  ? `<strong>گام ۳ (نتیجه‌گیری):</strong> چون ${fa(sorted[0] + sorted[1])} &gt; ${fa(sorted[2])} است، <strong style="color:var(--emerald);">✅ مثلث تشکیل می‌شود!</strong> نوع مثلث: <strong>${typeLabel}</strong> | محیط = <strong>${fa(a + b + c)}</strong>.`
                  : `<strong>گام ۳ (نتیجه‌گیری):</strong> چون ${fa(sorted[0] + sorted[1])} بزرگ‌تر از ${fa(sorted[2])} نیست، <strong style="color:var(--rose);">❌ مثلث تشکیل نمی‌شود!</strong>`,
                `<strong>نکته تکمیلی:</strong> با ثابت نگه داشتن ضلع‌های ${fa(a)} و ${fa(b)}، ضلع سوم صحیح می‌تواند هر عددی از <strong>${fa(minC)} تا ${fa(maxC)}</strong> باشد.`,
              ]);
            };
            box.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', update));
            box.querySelectorAll('.tri-preset').forEach((btn) => {
              btn.addEventListener('click', () => {
                const [a, b, c] = btn.dataset.v.split(',');
                box.querySelector('#tri-a').value = a;
                box.querySelector('#tri-b').value = b;
                box.querySelector('#tri-c').value = c;
                update();
              });
            });
            update();
          },
        },
        {
          id: 'clock',
          icon: '🕒',
          label: 'ساعت و زاویه‌ها (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">ساعت آنالوگ زنده + محاسبه‌گر متمم و مکمل</h4>
              <p class="muted" style="margin:0 0 12px; font-size:0.86rem;">ساعت و دقیقه را تغییر بده تا زاویه دقیق بین دو عقربه همراه با کمان رنگی و راه‌حل کامل نمایش داده شود.</p>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:12px;">
                <label class="field"><span>ساعت (h): <strong id="clk-vh">۳</strong></span><input id="clk-h" type="range" min="1" max="12" value="3" /></label>
                <label class="field"><span>دقیقه (m): <strong id="clk-vm">۲۰</strong></span><input id="clk-m" type="range" min="0" max="55" step="5" value="20" /></label>
              </div>
              <div id="clk-svg-wrap" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr"></div>
              <div id="clk-steps"></div>
            `;
            const update = () => {
              const h = Number(box.querySelector('#clk-h').value);
              const m = Number(box.querySelector('#clk-m').value);
              box.querySelector('#clk-vh').textContent = fa(h);
              box.querySelector('#clk-vm').textContent = fa(String(m).padStart(2, '0'));

              const hDeg = ((h % 12) * 30 + m * 0.5);
              const mDeg = m * 6;
              const rawDiff = Math.abs(hDeg - mDeg);
              const smallAng = rawDiff > 180 ? 360 - rawDiff : rawDiff;

              const cx = 110, cy = 110, r = 88;
              const polar = (deg, rad) => {
                const a = ((deg - 90) * Math.PI) / 180;
                return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
              };
              const [hx, hy] = polar(hDeg, 50);
              const [mx, my] = polar(mDeg, 72);
              let ticks = '';
              for (let i = 1; i <= 12; i++) {
                const [tx, ty] = polar(i * 30, 74);
                ticks += `<text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#475569">${fa(i)}</text>`;
              }
              let aStart = hDeg, aEnd = mDeg;
              let sweep = (mDeg - hDeg + 360) % 360;
              if (sweep > 180) { const t = aStart; aStart = aEnd; aEnd = t; }
              const [sx, sy] = polar(aStart, 34);
              const [ex, ey] = polar(aEnd, 34);
              const arc = smallAng > 0
                ? `<path d="M ${cx} ${cy} L ${sx.toFixed(1)} ${sy.toFixed(1)} A 34 34 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)} Z" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="1.5"/>`
                : '';

              box.querySelector('#clk-svg-wrap').innerHTML = `
                <svg viewBox="0 0 220 220" style="width:100%; max-width:220px; height:auto; display:block; margin:0 auto;">
                  <circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" stroke="#4f46e5" stroke-width="3.5"/>
                  ${arc}
                  ${ticks}
                  <line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#4f46e5" stroke-width="3" stroke-linecap="round"/>
                  <line x1="${cx}" y1="${cy}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>
                  <circle cx="${cx}" cy="${cy}" r="5" fill="#10b981"/>
                </svg>
                <div style="font-weight:800; color:#1e1b4b; font-size:1rem; margin-top:6px;" dir="rtl">زاویه کوچک‌تر در ساعت ${fa(h)}:${fa(String(m).padStart(2, '0'))} = <span style="color:var(--emerald);">${fa(smallAng)} درجه</span></div>
              `;

              const compText = smallAng < 90 ? `متمم این زاویه: ${fa(90 - smallAng)}°` : 'چون زاویه ۹۰° یا بیشتر است متمم ندارد.';
              const suppText = smallAng < 180 ? `مکمل این زاویه: ${fa(180 - smallAng)}°` : 'زاویه نیم‌صفحه است (مکمل = ۰°).';
              box.querySelector('#clk-steps').innerHTML = stepsBox('چطور به این زاویه رسیدیم؟', [
                `<strong>گام ۱ (زاویه عقربه ساعت‌شمار از ۱۲):</strong> هر ساعت ۳۰° و هر دقیقه ۰/۵° جلو می‌رود ← ${fa(h % 12)}×۳۰ + ${fa(m)}×۰/۵ = <strong>${fa(hDeg)}°</strong>.`,
                `<strong>گام ۲ (زاویه عقربه دقیقه‌شمار از ۱۲):</strong> هر دقیقه ۶° حرکت می‌کند ← ${fa(m)}×۶ = <strong>${fa(mDeg)}°</strong>.`,
                `<strong>گام ۳ (فرمول کتاب):</strong> <span dir="ltr" style="display:inline-block;">|30h − 5.5m| = |${fa(30 * (h % 12))} − ${fa(5.5 * m)}|</span> = <strong>${fa(rawDiff)}°</strong>.`,
                rawDiff > 180
                  ? `<strong>گام ۴ (تبدیل به زاویه کوچک‌تر):</strong> چون ${fa(rawDiff)}° از ۱۸۰° بزرگ‌تر است، از ۳۶۰° کم می‌کنیم: ۳۶۰ − ${fa(rawDiff)} = <strong style="color:var(--emerald);">${fa(smallAng)}° ✓</strong>`
                  : `<strong>گام ۴ (نتیجه نهایی):</strong> زاویه بین دو عقربه برابر <strong style="color:var(--emerald);">${fa(smallAng)}° ✓</strong> (${compText} | ${suppText}).`,
              ]);
            };
            box.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', update));
            update();
          },
        },
        {
          id: 'transform',
          icon: '🔄',
          label: 'تبدیلات مختصاتی (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">آزمایشگاه زنده انتقال، تقارن و دوران روی دستگاه مختصات</h4>
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px; align-items:end;">
                <label class="field"><span>x نقطه A:</span><input id="tr-x" type="number" min="-4" max="4" value="2" class="input" style="width:72px" dir="ltr"/></label>
                <label class="field"><span>y نقطه A:</span><input id="tr-y" type="number" min="-4" max="4" value="1" class="input" style="width:72px" dir="ltr"/></label>
                <label class="field"><span>نوع تبدیل:</span>
                  <select id="tr-mode" class="input">
                    <option value="translate">انتقال با بردار (۳، -۲)</option>
                    <option value="symx">قرینه نسبت به محور طول‌ها (x)</option>
                    <option value="symy">قرینه نسبت به محور عرض‌ها (y)</option>
                    <option value="sym0">تقارن مرکزی / دوران ۱۸۰° حول مبدأ</option>
                    <option value="rot90">دوران ۹۰° پادساعتگرد حول مبدأ</option>
                  </select>
                </label>
              </div>
              <div id="tr-svg-wrap" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:10px; text-align:center;" dir="ltr"></div>
              <div id="tr-steps"></div>
            `;
            const update = () => {
              const rawX = parseStrictNum(box.querySelector('#tr-x').value);
              const rawY = parseStrictNum(box.querySelector('#tr-y').value);
              if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) {
                box.querySelector('#tr-svg-wrap').innerHTML = warnBox('لطفاً مختصات x و y را به صورت عدد معتبر بین ۴- تا ۴ وارد کنید.');
                box.querySelector('#tr-steps').innerHTML = '';
                return;
              }
              const x = Math.max(-4, Math.min(4, Math.round(rawX)));
              const y = Math.max(-4, Math.min(4, Math.round(rawY)));
              const mode = box.querySelector('#tr-mode').value;
              let nx = x, ny = y, rule = '', explain = '';
              if (mode === 'translate') {
                nx = x + 3; ny = y - 2;
                rule = '(x, y) → (x + 3, y − 2)';
                explain = 'در انتقال، مؤلفه افقی با ۳ جمع و مؤلفه عمودی ۲ واحد کم می‌شود؛ جهت و اندازه شکل ثابت می‌ماند.';
              } else if (mode === 'symx') {
                nx = x; ny = -y;
                rule = '(x, y) → (x, −y)';
                explain = 'در قرینه نسبت به محور x، طول ثابت می‌ماند و فقط علامت عرض (y) قرینه می‌شود.';
              } else if (mode === 'symy') {
                nx = -x; ny = y;
                rule = '(x, y) → (−x, y)';
                explain = 'در قرینه نسبت به محور y، عرض ثابت می‌ماند و فقط علامت طول (x) قرینه می‌شود.';
              } else if (mode === 'sym0') {
                nx = -x; ny = -y;
                rule = '(x, y) → (−x, −y)';
                explain = 'در تقارن مرکزی نسبت به مبدأ (دوران ۱۸۰°)، علامت هر دو مؤلفه قرینه می‌شود.';
              } else {
                nx = -y; ny = x;
                rule = '(x, y) → (−y, x)';
                explain = 'در دوران ۹۰° پادساعتگرد حول مبدأ، جای x و y عوض شده و علامت مؤلفه اول قرینه می‌شود.';
              }

              const cx0 = 160, cy0 = 140, step = 18;
              const toSvg = (px, py) => [cx0 + px * step, cy0 - py * step];
              const [sx, sy] = toSvg(x, y);
              const [ex, ey] = toSvg(nx, ny);
              let grid = '';
              for (let i = -7; i <= 7; i++) {
                grid += `<line x1="${cx0 + i * step}" y1="14" x2="${cx0 + i * step}" y2="266" stroke="#e2e8f0" stroke-width="1"/>`;
                grid += `<line x1="34" y1="${cy0 - i * step}" x2="286" y2="${cy0 - i * step}" stroke="#e2e8f0" stroke-width="1"/>`;
              }
              const sAnchor = sx > 235 ? 'end' : 'start';
              const sDx = sx > 235 ? -9 : 9;
              const sDy = sy < 30 ? 15 : -8;
              const eAnchor = ex > 235 ? 'end' : 'start';
              const eDx = ex > 235 ? -9 : 9;
              const eDy = ey > 252 ? -9 : ey < 30 ? 15 : -8;
              box.querySelector('#tr-svg-wrap').innerHTML = `
                <svg viewBox="0 0 320 280" style="width:100%; max-width:340px; height:auto; display:block; margin:0 auto;">
                  ${grid}
                  <line x1="34" y1="${cy0}" x2="286" y2="${cy0}" stroke="#475569" stroke-width="2"/>
                  <line x1="${cx0}" y1="14" x2="${cx0}" y2="266" stroke="#475569" stroke-width="2"/>
                  <text x="292" y="${cy0 + 4}" font-size="11" font-weight="700" fill="#475569">x</text>
                  <text x="${cx0 + 6}" y="22" font-size="11" font-weight="700" fill="#475569">y</text>
                  <line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5 4"/>
                  <circle cx="${sx}" cy="${sy}" r="5.5" fill="#4f46e5"/>
                  <text x="${sx + sDx}" y="${sy + sDy}" text-anchor="${sAnchor}" font-size="11" font-weight="800" fill="#4f46e5">A(${fa(x)},${fa(y)})</text>
                  <circle cx="${ex}" cy="${ey}" r="5.5" fill="#10b981"/>
                  <text x="${ex + eDx}" y="${ey + eDy}" text-anchor="${eAnchor}" font-size="11" font-weight="800" fill="#059669">A'(${fa(nx)},${fa(ny)})</text>
                </svg>
              `;
              box.querySelector('#tr-steps').innerHTML = stepsBox('چطور مختصات جدید به دست آمد؟', [
                `<strong>گام ۱ (نقطه اولیه):</strong> <span dir="ltr" style="display:inline-block;">A(${fa(x)}, ${fa(y)})</span>`,
                `<strong>گام ۲ (قاعده تبدیل):</strong> <strong dir="ltr" style="display:inline-block;">${rule}</strong> — ${explain}`,
                `<strong>گام ۳ (نتیجه نهایی):</strong> تصویر نقطه برابر <strong style="color:var(--emerald); display:inline-block;" dir="ltr">A'(${fa(nx)}, ${fa(ny)}) ✓</strong>`,
              ]);
            };
            box.querySelectorAll('input,select').forEach((el) => {
              el.addEventListener('input', update);
              el.addEventListener('change', update);
            });
            update();
          },
        },
        {
          id: 'polygon',
          icon: '⬡',
          label: 'پاره‌خط و چندضلعی',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">آزمایشگاه شمارش پاره‌خط‌ها و چندضلعی‌های منتظم</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr)); gap:14px;">
                <label class="field"><span>تعداد نقاط روی خط / ضلع‌های چندضلعی (n): <strong id="poly-vn">۶</strong></span><input id="poly-n" type="range" min="3" max="12" value="6" /></label>
              </div>
              <div id="poly-svg-wrap" style="margin-top:12px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr"></div>
              <div id="poly-steps"></div>
            `;
            const update = () => {
              const n = Number(box.querySelector('#poly-n').value);
              box.querySelector('#poly-vn').textContent = fa(n);
              const segs = (n * (n - 1)) / 2;
              const rays = 2 * n;
              const sumAng = (n - 2) * 180;
              const eachAng = Math.round((sumAng / n) * 10) / 10;

              const cx = 110, cy = 95, r = 70;
              const pts = [];
              for (let i = 0; i < n; i++) {
                const a = ((2 * Math.PI * i) / n) - Math.PI / 2;
                pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
              }
              box.querySelector('#poly-svg-wrap').innerHTML = `
                <svg viewBox="0 0 220 190" style="width:100%; max-width:220px; height:auto; display:block; margin:0 auto;">
                  <polygon points="${pts.join(' ')}" fill="rgba(16,185,129,0.14)" stroke="#059669" stroke-width="3" stroke-linejoin="round"/>
                  <text x="110" y="100" text-anchor="middle" font-size="14" font-weight="800" fill="#065f46">${fa(n)} ضلعی</text>
                </svg>
              `;
              box.querySelector('#poly-steps').innerHTML = stepsBox('نتایج و مراحل محاسبه', [
                `<strong>روی خط راست با ${fa(n)} نقطه:</strong> تعداد پاره‌خط‌ها = ${fa(n)}×${fa(n - 1)}÷۲ = <strong>${fa(segs)}</strong> | تعداد نیم‌خط‌ها = ۲×${fa(n)} = <strong>${fa(rays)}</strong>.`,
                `<strong>مجموع زوایای داخلی ${fa(n)} ضلعی:</strong> (n − ۲) × ۱۸۰ = (${fa(n)} − ۲) × ۱۸۰ = <strong>${fa(sumAng)}°</strong>.`,
                `<strong>هر زاویه داخلی در حالت منتظم:</strong> ${fa(sumAng)} ÷ ${fa(n)} = <strong style="color:var(--emerald);">${fa(eachAng)}°</strong> | تعداد محورهای تقارن: <strong>${fa(n)}</strong>.`,
              ]);
            };
            box.querySelector('#poly-n').addEventListener('input', update);
            update();
          },
        },
      ]
    );
  }

  // ==========================================================================
  // 2) G7-CH5: شمارنده‌ها و اعداد اول (نمودار درختی SVG، ب.م.م/ک.م.م ون SVG، غربال گام‌به‌گام)
  // ==========================================================================
  function renderPrimeLab(stage) {
    renderTabs(
      stage,
      'آزمایشگاه جامع شمارنده‌ها و اعداد اول (پایه هفتم — فصل ۵)',
      'نمودار درختی واقعی رسم کن، ب.م.م و ک.م.م را با نمودار ون ببین و جدول غربال ۱ تا ۱۰۰ را مرحله‌به‌مرحله خط بزن!',
      [
        {
          id: 'tree',
          icon: '🌳',
          label: 'نمودار درختی زنده (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">رسم زنده نمودار درختی تجزیه به عوامل اول</h4>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:end; margin-bottom:12px;">
                <label class="field"><span>عدد دلخواه (۲ تا ۹۹۹):</span><input id="pt-n" type="number" min="2" max="999" value="72" class="input" style="width:110px" dir="ltr"/></label>
                <button type="button" class="btn btn-outline btn-sm pt-pre" data-v="48">۴۸</button>
                <button type="button" class="btn btn-outline btn-sm pt-pre" data-v="72">۷۲</button>
                <button type="button" class="btn btn-outline btn-sm pt-pre" data-v="89">۸۹ (اول)</button>
                <button type="button" class="btn btn-outline btn-sm pt-pre" data-v="120">۱۲۰</button>
                <button type="button" class="btn btn-outline btn-sm pt-pre" data-v="180">۱۸۰</button>
              </div>
              <div id="pt-svg-wrap" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center; overflow-x:auto;" dir="ltr"></div>
              <div id="pt-steps"></div>
            `;
            const update = () => {
              const rawN = parseStrictNum(box.querySelector('#pt-n').value);
              if (!Number.isFinite(rawN) || rawN < 2 || rawN > 999 || !Number.isInteger(rawN)) {
                box.querySelector('#pt-svg-wrap').innerHTML = warnBox('لطفاً یک عدد طبیعی بین ۲ تا ۹۹۹ وارد کنید. (عدد ۱ نه اول است و نه مرکب!)');
                box.querySelector('#pt-steps').innerHTML = '';
                return;
              }
              const n = rawN;
              const pf = factorize(n);
              const uniq = [...new Set(pf)];
              const divs = divisors(n);

              // Build SVG factor tree nodes
              let cur = n;
              const stepsList = [];
              const nodes = [];
              let level = 0;
              let xRoot = 120;
              while (!isPrime(cur) && level < 12) {
                const p = factorize(cur)[0];
                const rem = cur / p;
                nodes.push({ val: cur, left: p, right: rem, level, x: xRoot });
                stepsList.push(`عدد <strong>${fa(cur)}</strong> بر کوچک‌ترین شمارنده اولش یعنی <strong>${fa(p)}</strong> تقسیم می‌شود: ${fa(cur)} = ${fa(p)} × ${fa(rem)}.`);
                cur = rem;
                xRoot += 42;
                level++;
              }
              if (nodes.length === 0) {
                stepsList.push(`عدد <strong>${fa(n)}</strong> بر هیچ عدد اول کوچک‌تر از جذرش بخش‌پذیر نیست ← پس <strong style="color:var(--emerald);">عدد اول است ✓</strong>`);
              } else {
                stepsList.push(`عدد <strong>${fa(cur)}</strong> دیگر نمی‌شکند چون عدد اول است.`);
              }

              const svgH = Math.max(110, (nodes.length + 1) * 58 + 30);
              const svgW = Math.max(320, xRoot + 80);
              let inner = '';
              if (nodes.length === 0) {
                inner += `<circle cx="${svgW / 2}" cy="55" r="24" fill="#d1fae5" stroke="#059669" stroke-width="3"/><text x="${svgW / 2}" y="60" text-anchor="middle" font-size="14" font-weight="800" fill="#065f46">${fa(n)}</text>`;
              } else {
                nodes.forEach((nd, i) => {
                  const y = 34 + i * 56;
                  const ly = y + 56;
                  const lx = nd.x - 42;
                  const rx = nd.x + 42;
                  inner += `<line x1="${nd.x}" y1="${y + 18}" x2="${lx}" y2="${ly - 18}" stroke="#94a3b8" stroke-width="2.5"/>`;
                  inner += `<line x1="${nd.x}" y1="${y + 18}" x2="${rx}" y2="${ly - 18}" stroke="#94a3b8" stroke-width="2.5"/>`;
                  if (i === 0) {
                    inner += `<circle cx="${nd.x}" cy="${y}" r="20" fill="#eef2ff" stroke="#4f46e5" stroke-width="2.5"/><text x="${nd.x}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#312e81">${fa(nd.val)}</text>`;
                  }
                  inner += `<circle cx="${lx}" cy="${ly}" r="18" fill="#d1fae5" stroke="#059669" stroke-width="2.5"/><text x="${lx}" y="${ly + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#065f46">${fa(nd.left)}</text>`;
                  const rPrime = isPrime(nd.right);
                  inner += `<circle cx="${rx}" cy="${ly}" r="19" fill="${rPrime ? '#d1fae5' : '#eef2ff'}" stroke="${rPrime ? '#059669' : '#4f46e5'}" stroke-width="2.5"/><text x="${rx}" y="${ly + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="${rPrime ? '#065f46' : '#312e81'}">${fa(nd.right)}</text>`;
                });
              }

              box.querySelector('#pt-svg-wrap').innerHTML = `
                <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%; max-width:440px; height:auto; display:block; margin:0 auto;">${inner}</svg>
                <div style="font-size:0.86rem; color:#475569; margin-top:4px;" dir="rtl">🟢 دایره‌های سبز = عوامل اول | 🔵 دایره‌های آبی = اعداد مرکب</div>
              `;
              stepsList.push(`<strong>تجزیه نهایی:</strong> ${fa(n)} = <strong style="color:var(--emerald);">${pf.map(fa).join(' × ')}</strong>`);
              stepsList.push(`<strong>شمارنده‌های اول متفاوت:</strong> {${uniq.map(fa).join('، ')}} (${fa(uniq.length)} عدد) | <strong>همه شمارنده‌ها (${fa(divs.length)} عدد):</strong> {${divs.map(fa).join('، ')}}`);
              box.querySelector('#pt-steps').innerHTML = stepsBox('مراحل تجزیه و نتیجه', stepsList);
            };
            box.querySelector('#pt-n').addEventListener('input', update);
            box.querySelectorAll('.pt-pre').forEach((b) => b.addEventListener('click', () => { box.querySelector('#pt-n').value = b.dataset.v; update(); }));
            update();
          },
        },
        {
          id: 'gcdlcm',
          icon: '🔗',
          label: 'ب.م.م و ک.م.م (نمودار ون)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">محاسبه گام‌به‌گام ب.م.م و ک.م.م با نمودار ون عوامل اول</h4>
              <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:end; margin-bottom:12px;">
                <label class="field"><span>عدد اول (a):</span><input id="gl-a" type="number" min="2" max="999" value="24" class="input" style="width:100px" dir="ltr"/></label>
                <label class="field"><span>عدد دوم (b):</span><input id="gl-b" type="number" min="2" max="999" value="36" class="input" style="width:100px" dir="ltr"/></label>
                <button type="button" class="btn btn-outline btn-sm gl-pre" data-a="24" data-b="36">۲۴ و ۳۶</button>
                <button type="button" class="btn btn-outline btn-sm gl-pre" data-a="48" data-b="72">۴۸ و ۷۲</button>
                <button type="button" class="btn btn-outline btn-sm gl-pre" data-a="15" data-b="28">۱۵ و ۲۸</button>
              </div>
              <div id="gl-svg-wrap" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr"></div>
              <div id="gl-steps"></div>
            `;
            const update = () => {
              const rawA = parseStrictNum(box.querySelector('#gl-a').value);
              const rawB = parseStrictNum(box.querySelector('#gl-b').value);
              if (!Number.isInteger(rawA) || !Number.isInteger(rawB) || rawA < 2 || rawA > 999 || rawB < 2 || rawB > 999) {
                box.querySelector('#gl-svg-wrap').innerHTML = warnBox('لطفاً دو عدد طبیعی بین ۲ تا ۹۹۹ وارد کنید.');
                box.querySelector('#gl-steps').innerHTML = '';
                return;
              }
              const a = rawA, b = rawB;
              const faList = factorize(a), fbList = factorize(b);
              const shared = [], onlyA = [], bCopy = [...fbList];
              for (const x of faList) {
                const idx = bCopy.indexOf(x);
                if (idx >= 0) { shared.push(x); bCopy.splice(idx, 1); }
                else onlyA.push(x);
              }
              const onlyB = bCopy;
              const g = gcd(a, b), l = (a * b) / g;

              box.querySelector('#gl-svg-wrap').innerHTML = `
                <svg viewBox="0 0 360 175" style="width:100%; max-width:380px; height:auto; display:block; margin:0 auto;">
                  <circle cx="135" cy="92" r="68" fill="rgba(79,70,229,0.12)" stroke="#4f46e5" stroke-width="2.5"/>
                  <circle cx="225" cy="92" r="68" fill="rgba(16,185,129,0.12)" stroke="#059669" stroke-width="2.5"/>
                  <text x="105" y="20" text-anchor="middle" font-size="13" font-weight="800" fill="#312e81">عوامل ${fa(a)}</text>
                  <text x="255" y="20" text-anchor="middle" font-size="13" font-weight="800" fill="#065f46">عوامل ${fa(b)}</text>
                  <text x="98" y="96" text-anchor="middle" font-size="12" font-weight="800" fill="#4f46e5">${formatCompactFactors(onlyA)}</text>
                  <text x="180" y="86" text-anchor="middle" font-size="11" font-weight="700" fill="#b45309">مشترک (ب.م.م)</text>
                  <text x="180" y="108" text-anchor="middle" font-size="13" font-weight="800" fill="#b45309">${shared.length ? formatCompactFactors(shared) : '۱'}</text>
                  <text x="262" y="96" text-anchor="middle" font-size="12" font-weight="800" fill="#059669">${formatCompactFactors(onlyB)}</text>
                </svg>
              `;
              box.querySelector('#gl-steps').innerHTML = stepsBox('مراحل محاسبه ب.م.م و ک.م.م', [
                `<strong>گام ۱ (تجزیه دو عدد):</strong> ${fa(a)} = ${faList.map(fa).join(' × ')} &nbsp;|&nbsp; ${fa(b)} = ${fbList.map(fa).join(' × ')}.`,
                `<strong>گام ۲ (ب.م.م = ضرب بخش مشترک وسط نمودار):</strong> ${shared.length ? shared.map(fa).join(' × ') : '۱'} = <strong style="color:var(--indigo);">${fa(g)}</strong>.`,
                `<strong>گام ۳ (ک.م.م = ضرب کل اعداد داخل نمودار ون):</strong> ${[...onlyA, ...shared, ...onlyB].map(fa).join(' × ')} = <strong style="color:var(--emerald);">${fa(l)}</strong>.`,
                `<strong>گام ۴ (بررسی رابطه طلایی کتاب):</strong> ب.م.م × ک.م.م = ${fa(g)} × ${fa(l)} = <strong>${fa(g * l)}</strong> = ${fa(a)} × ${fa(b)} ✓`,
              ]);
            };
            box.querySelectorAll('input').forEach((i) => i.addEventListener('input', update));
            box.querySelectorAll('.gl-pre').forEach((btn) => btn.addEventListener('click', () => {
              box.querySelector('#gl-a').value = btn.dataset.a;
              box.querySelector('#gl-b').value = btn.dataset.b;
              update();
            }));
            update();
          },
        },
        {
          id: 'sieve',
          icon: '🔢',
          label: 'غربال گام‌به‌گام ۱ تا ۱۰۰',
          render(box) {
            let step = 5;
            const draw = () => {
              const stepNames = [
                'شروع (هیچ عددی خط نخورده)',
                'گام ۱: خط زدن عدد ۱',
                'گام ۲: خط زدن مضرب‌های ۲',
                'گام ۳: خط زدن مضرب‌های ۳',
                'گام ۴: خط زدن مضرب‌های ۵',
                'گام ۵: خط زدن مضرب‌های ۷ (پایان غربال!)',
              ];
              const crossed = (n) => {
                if (step >= 1 && n === 1) return true;
                if (step >= 2 && n > 2 && n % 2 === 0) return true;
                if (step >= 3 && n > 3 && n % 3 === 0) return true;
                if (step >= 4 && n > 5 && n % 5 === 0) return true;
                if (step >= 5 && n > 7 && n % 7 === 0) return true;
                return false;
              };
              const remaining = Array.from({ length: 100 }, (_, i) => i + 1).filter((n) => !crossed(n)).length;
              box.innerHTML = `
                <h4 style="margin:0 0 6px;">جدول تعاملی روش غربال کتاب درسی (۱ تا ۱۰۰)</h4>
                <p class="muted" style="margin:0 0 10px; font-size:0.86rem;">مراحل خط زدن مضرب‌ها را یکی‌یکی بزن تا دقیق ببینی چرا فقط با مضرب‌های ۲، ۳، ۵ و ۷ همه ۲۵ عدد اول پیدا می‌شوند!</p>
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
                  ${stepNames.map((lbl, idx) => `<button type="button" class="btn btn-sm ${step === idx ? 'btn-primary' : 'btn-outline'} sv-btn" data-s="${idx}">${lbl}</button>`).join('')}
                </div>
                <div class="sieve-grid">
                  ${Array.from({ length: 100 }, (_, i) => {
                    const n = i + 1;
                    const isX = crossed(n);
                    const cls = n === 1 && isX ? 'one' : !isX && step === 5 ? 'prime' : isX ? 'crossed' : '';
                    return `<div class="sieve-cell ${cls}" style="${isX ? 'opacity:0.32; text-decoration:line-through; background:#f1f5f9;' : ''}">${fa(n)}</div>`;
                  }).join('')}
                </div>
                ${stepsBox('توضیح مرحله فعلی', [
                  `<strong>وضعیت فعلی:</strong> ${stepNames[step]} — تعداد اعداد باقی‌مانده: <strong>${fa(remaining)} عدد</strong>.`,
                  `<strong>چرا بعد از ۷ متوقف می‌شویم؟</strong> عدد اول بعدی ۱۱ است و اولین مضرب جدید آن ۱۱×۱۱ = ۱۲۱ است که از ۱۰۰ بزرگ‌تر است؛ پس همه ۲۵ عدد باقی‌مانده قطعاً اول هستند!`,
                ])}
              `;
              box.querySelectorAll('.sv-btn').forEach((b) => b.addEventListener('click', () => { step = Number(b.dataset.s); draw(); }));
            };
            draw();
          },
        },
      ]
    );
  }

  // ==========================================================================
  // 3) G8-CH4: جبر و معادله (ترازوی معادله SVG، پخش پرانتز، مقدار عددی، فاکتورگیری مساحتی SVG)
  // ==========================================================================
  function renderAlgebraLab(stage) {
    renderTabs(
      stage,
      'آزمایشگاه جامع جبر و معادله (پایه هشتم — فصل ۴)',
      'معادله را روی ترازوی دوکفه‌ای حل کن، پرانتزها را گام‌به‌گام باز کن و فاکتورگیری را با مدل مستطیلی ببین!',
      [
        {
          id: 'balance',
          icon: '⚖️',
          label: 'ترازوی معادله (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">ترازوی تعاملی حل معادله ax + b = cx + d (همراه با امتحان جواب)</h4>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:end; margin-bottom:12px;">
                <label class="field"><span>a:</span><input id="alg-a" type="number" value="5" class="input" style="width:74px" dir="ltr"/></label>
                <label class="field"><span>b:</span><input id="alg-b" type="number" value="-3" class="input" style="width:74px" dir="ltr"/></label>
                <label class="field"><span>c:</span><input id="alg-c" type="number" value="2" class="input" style="width:74px" dir="ltr"/></label>
                <label class="field"><span>d:</span><input id="alg-d" type="number" value="9" class="input" style="width:74px" dir="ltr"/></label>
                <button type="button" class="btn btn-outline btn-sm eq-pre" data-v="5,-3,2,9">5x - 3 = 2x + 9</button>
                <button type="button" class="btn btn-outline btn-sm eq-pre" data-v="7,4,3,-8">7x + 4 = 3x - 8</button>
              </div>
              <div id="alg-svg-wrap" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr"></div>
              <div id="alg-steps"></div>
            `;
            const fmtSide = (k, m) => {
              if (k === 0) return fa(m);
              const xPart = k === 1 ? 'x' : k === -1 ? '−x' : `${fa(k)}x`;
              if (m === 0) return xPart;
              return `${xPart} ${m > 0 ? '+ ' + fa(m) : '− ' + fa(Math.abs(m))}`;
            };
            const update = () => {
              const a = parseStrictNum(box.querySelector('#alg-a').value);
              const b = parseStrictNum(box.querySelector('#alg-b').value);
              const c = parseStrictNum(box.querySelector('#alg-c').value);
              const d = parseStrictNum(box.querySelector('#alg-d').value);
              if (![a, b, c, d].every(Number.isFinite)) {
                box.querySelector('#alg-svg-wrap').innerHTML = warnBox('لطفاً برای همه ضرایب a، b، c و d عدد معتبر وارد کنید.');
                box.querySelector('#alg-steps').innerHTML = '';
                return;
              }
              const lhs = a - c, rhs = d - b;
              const leftTxt = fmtSide(a, b);
              const rightTxt = fmtSide(c, d);
              const lFs = leftTxt.length > 9 ? 11.5 : 13.5;
              const rFs = rightTxt.length > 9 ? 11.5 : 13.5;
              box.querySelector('#alg-svg-wrap').innerHTML = `
                <svg viewBox="0 0 360 140" style="width:100%; max-width:390px; height:auto; display:block; margin:0 auto;">
                  <polygon points="180,128 160,136 200,136" fill="#475569"/>
                  <line x1="180" y1="36" x2="180" y2="130" stroke="#475569" stroke-width="4"/>
                  <line x1="65" y1="42" x2="295" y2="42" stroke="#4f46e5" stroke-width="4" stroke-linecap="round"/>
                  <rect x="20" y="48" width="124" height="44" rx="10" fill="#eef2ff" stroke="#4f46e5" stroke-width="2"/>
                  <text x="82" y="75" text-anchor="middle" font-size="${lFs}" font-weight="800" fill="#312e81">${leftTxt}</text>
                  <rect x="216" y="48" width="124" height="44" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
                  <text x="278" y="75" text-anchor="middle" font-size="${rFs}" font-weight="800" fill="#065f46">${rightTxt}</text>
                  <circle cx="180" cy="42" r="7" fill="#f59e0b"/>
                  <text x="180" y="24" text-anchor="middle" font-size="16" font-weight="800" fill="#b45309">=</text>
                </svg>
              `;
              let st = [];
              if (lhs === 0) {
                st = [rhs === 0 ? 'دو طرف معادله دقیقاً یکسان‌اند ← معادله بی‌شمار جواب دارد.' : `به تساوی ناممکن ۰ = ${fa(rhs)} می‌رسیم ← معادله جواب ندارد.`];
              } else {
                const x = Math.round((rhs / lhs) * 1000) / 1000;
                const checkL = Math.round((a * x + b) * 100) / 100;
                const checkR = Math.round((c * x + d) * 100) / 100;
                st = [
                  `<strong>گام ۱ (انتقال مجهول‌ها به چپ و معلوم‌ها به راست با تغییر علامت):</strong> (${fa(a)} - ${fa(c)})x = ${fa(d)} - (${fa(b)})`,
                  `<strong>گام ۲ (ساده کردن دو طرف):</strong> ${fa(lhs)}x = ${fa(rhs)}`,
                  `<strong>گام ۳ (تقسیم دو طرف بر ضریب x یعنی ${fa(lhs)}):</strong> <strong style="color:var(--emerald);">x = ${fa(rhs)} ÷ ${fa(lhs)} = ${fa(x)} ✓</strong>`,
                  `<strong>گام ۴ (امتحان کردن جواب):</strong> طرف چپ = ${fa(a)}(${fa(x)}) + (${fa(b)}) = <strong>${fa(checkL)}</strong> &nbsp;|&nbsp; طرف راست = ${fa(c)}(${fa(x)}) + (${fa(d)}) = <strong>${fa(checkR)}</strong> ✓`,
                ];
              }
              box.querySelector('#alg-steps').innerHTML = stepsBox('مراحل حل معادله', st);
            };
            box.querySelectorAll('input').forEach((i) => i.addEventListener('input', update));
            box.querySelectorAll('.eq-pre').forEach((btn) => btn.addEventListener('click', () => {
              const [a, b, c, d] = btn.dataset.v.split(',');
              box.querySelector('#alg-a').value = a; box.querySelector('#alg-b').value = b;
              box.querySelector('#alg-c').value = c; box.querySelector('#alg-d').value = d;
              update();
            }));
            update();
          },
        },
        {
          id: 'factor',
          icon: '🧱',
          label: 'فاکتورگیری مساحتی (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">مدل مساحت مستطیل برای تجزیه (فاکتورگیری) عبارت Ax² + Bx</h4>
              <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:end; margin-bottom:12px;">
                <label class="field"><span>ضریب A (در Ax²):</span><input id="fac-a" type="number" min="1" max="100" value="12" class="input" style="width:95px" dir="ltr"/></label>
                <label class="field"><span>ضریب B (در Bx):</span><input id="fac-b" type="number" min="1" max="100" value="18" class="input" style="width:95px" dir="ltr"/></label>
                <button type="button" class="btn btn-outline btn-sm fc-pre" data-a="12" data-b="18">12x² + 18x</button>
                <button type="button" class="btn btn-outline btn-sm fc-pre" data-a="15" data-b="5">15x² + 5x</button>
              </div>
              <div id="fac-svg-wrap" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr"></div>
              <div id="fac-steps"></div>
            `;
            const update = () => {
              const rawA = parseStrictNum(box.querySelector('#fac-a').value);
              const rawB = parseStrictNum(box.querySelector('#fac-b').value);
              if (!Number.isInteger(rawA) || !Number.isInteger(rawB) || rawA < 1 || rawA > 100 || rawB < 1 || rawB > 100) {
                box.querySelector('#fac-svg-wrap').innerHTML = warnBox('لطفاً ضرایب A و B را به صورت اعداد صحیح مثبت بین ۱ تا ۱۰۰ وارد کنید.');
                box.querySelector('#fac-steps').innerHTML = '';
                return;
              }
              const A = rawA, B = rawB;
              const g = gcd(A, B);
              const q1 = A / g, q2 = B / g;
              box.querySelector('#fac-svg-wrap').innerHTML = `
                <svg viewBox="0 0 360 130" style="width:100%; max-width:390px; height:auto; display:block; margin:0 auto;">
                  <rect x="65" y="34" width="135" height="68" fill="rgba(79,70,229,0.14)" stroke="#4f46e5" stroke-width="2.5"/>
                  <rect x="200" y="34" width="125" height="68" fill="rgba(16,185,129,0.14)" stroke="#059669" stroke-width="2.5"/>
                  <text x="34" y="72" text-anchor="middle" font-size="14" font-weight="800" fill="#b45309">${fa(g)}x</text>
                  <text x="132" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="#4f46e5">${q1 === 1 ? 'x' : fa(q1) + 'x'}</text>
                  <text x="262" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="#059669">+ ${fa(q2)}</text>
                  <text x="132" y="72" text-anchor="middle" font-size="14" font-weight="800" fill="#312e81">${fa(A)}x²</text>
                  <text x="262" y="72" text-anchor="middle" font-size="14" font-weight="800" fill="#065f46">${fa(B)}x</text>
                </svg>
              `;
              box.querySelector('#fac-steps').innerHTML = stepsBox('مراحل فاکتورگیری', [
                `<strong>گام ۱ (ب.م.م ضرایب عددی):</strong> ب.م.م (${fa(A)}، ${fa(B)}) = <strong>${fa(g)}</strong>.`,
                `<strong>گام ۲ (عامل حرفی مشترک با کمترین توان):</strong> بین x² و x، عامل مشترک <strong>x</strong> است. پس کل عامل مشترک = <strong>${fa(g)}x</strong>.`,
                `<strong>گام ۳ (تقسیم هر جمله بر عامل مشترک):</strong> (${fa(A)}x² ÷ ${fa(g)}x) = <strong>${q1 === 1 ? 'x' : fa(q1) + 'x'}</strong> و (${fa(B)}x ÷ ${fa(g)}x) = <strong>${fa(q2)}</strong>.`,
                `<strong>گام ۴ (شکل تجزیه‌شده نهایی):</strong> <strong style="color:var(--emerald);">${fa(g)}x(${q1 === 1 ? 'x' : fa(q1) + 'x'} + ${fa(q2)}) ✓</strong>`,
              ]);
            };
            box.querySelectorAll('input').forEach((i) => i.addEventListener('input', update));
            box.querySelectorAll('.fc-pre').forEach((btn) => btn.addEventListener('click', () => {
              box.querySelector('#fac-a').value = btn.dataset.a; box.querySelector('#fac-b').value = btn.dataset.b; update();
            }));
            update();
          },
        },
        {
          id: 'eval',
          icon: '🎯',
          label: 'مقدار عددی و تله علامت',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">محاسبه گام‌به‌گام مقدار عددی عبارت ax² + bx + c</h4>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:end; margin-bottom:12px;">
                <label class="field"><span>a:</span><input id="ev-a" type="number" value="2" class="input" style="width:74px" dir="ltr"/></label>
                <label class="field"><span>b:</span><input id="ev-b" type="number" value="-3" class="input" style="width:74px" dir="ltr"/></label>
                <label class="field"><span>c:</span><input id="ev-c" type="number" value="5" class="input" style="width:74px" dir="ltr"/></label>
                <label class="field"><span>مقدار x:</span><input id="ev-x" type="number" value="-2" class="input" style="width:80px" dir="ltr"/></label>
              </div>
              <div id="ev-steps"></div>
            `;
            const update = () => {
              const a = parseStrictNum(box.querySelector('#ev-a').value);
              const b = parseStrictNum(box.querySelector('#ev-b').value);
              const c = parseStrictNum(box.querySelector('#ev-c').value);
              const x = parseStrictNum(box.querySelector('#ev-x').value);
              if (![a, b, c, x].every(Number.isFinite)) {
                box.querySelector('#ev-steps').innerHTML = warnBox('لطفاً برای a، b، c و x مقادیر عددی معتبر وارد کنید.');
                return;
              }
              const x2 = x * x, t1 = a * x2, t2 = b * x, total = t1 + t2 + c;
              const sqNote = x < 0
                ? `<strong>+${fa(x2)}</strong> (توان زوج همیشه عدد منفی را مثبت می‌کند!).`
                : `<strong>${fa(x2)}</strong>.`;
              box.querySelector('#ev-steps').innerHTML = stepsBox('مراحل جایگذاری دقیق (بدون خطای علامت)', [
                `<strong>گام ۱ (جایگذاری عدد داخل پرانتز):</strong> <span dir="ltr" style="display:inline-block;">${fa(a)}(${fa(x)})² + (${fa(b)})(${fa(x)}) + (${fa(c)})</span>`,
                `<strong>گام ۲ (اول توان ۲ را حساب کن!):</strong> (${fa(x)})² = ${sqNote}`,
                `<strong>گام ۳ (ضرب ضرایب):</strong> ${fa(a)}×${fa(x2)} = <strong>${fa(t1)}</strong> &nbsp;|&nbsp; (${fa(b)})×(${fa(x)}) = <strong>${fa(t2)}</strong>.`,
                `<strong>گام ۴ (جمع نهایی):</strong> ${fa(t1)} + (${fa(t2)}) + (${fa(c)}) = <strong style="color:var(--emerald);">${fa(total)} ✓</strong>`,
              ]);
            };
            box.querySelectorAll('input').forEach((i) => i.addEventListener('input', update));
            update();
          },
        },
      ]
    );
  }

  // ==========================================================================
  // 4) G9-CH4: توان و ریشه (شبیه‌ساز حرکت ممیز، توان منفی، ساده‌سازی رادیکال + محور، جمع رادیکال)
  // ==========================================================================
  function renderPowerLab(stage) {
    renderTabs(
      stage,
      'آزمایشگاه جامع توان و ریشه (پایه نهم — فصل ۴)',
      'حرکت ممیز در نماد علمی را زنده ببین، توان‌های منفی را مرحله‌به‌مرحله بشکن و رادیکال‌ها را ساده و روی محور اعداد مشاهده کن!',
      [
        {
          id: 'sci',
          icon: '🔬',
          label: 'شبیه‌ساز حرکت ممیز (نماد علمی)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">شبیه‌ساز بصری تبدیل عدد به نماد علمی (a × 10ⁿ)</h4>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:end; margin-bottom:12px;">
                <label class="field" style="flex:1; min-width:min(180px,100%);"><span>عدد دلخواه (بزرگ یا اعشاری کوچک):</span><input id="sc-in" type="text" value="0.00045" class="input" dir="ltr"/></label>
                <button type="button" class="btn btn-outline btn-sm sc-pre" data-v="0.00045">0.00045</button>
                <button type="button" class="btn btn-outline btn-sm sc-pre" data-v="32000000">32000000</button>
                <button type="button" class="btn btn-outline btn-sm sc-pre" data-v="0.0000078">0.0000078</button>
              </div>
              <div id="sc-vis" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:14px; text-align:center;" dir="ltr"></div>
              <div id="sc-steps"></div>
            `;
            const update = () => {
              const raw = toLatin(box.querySelector('#sc-in').value || '');
              const v = Number(raw);
              if (!raw || !Number.isFinite(v) || v === 0) {
                box.querySelector('#sc-vis').innerHTML = warnBox('لطفاً یک عدد غیرصفر معتبر (مثلاً ۰.۰۰۰۴۵ یا ۳۲۰۰۰۰۰۰) وارد کنید.');
                box.querySelector('#sc-steps').innerHTML = '';
                return;
              }
              let exp = Math.floor(Math.log10(Math.abs(v)));
              let coeff = Math.round((v / Math.pow(10, exp)) * 100000) / 100000;
              if (Math.abs(coeff) >= 10) {
                coeff = Math.round((coeff / 10) * 100000) / 100000;
                exp += 1;
              }
              const condStr = v < 0 ? '۱ ≤ |a| &lt; ۱۰' : '۱ ≤ a &lt; ۱۰';
              const dirText = exp > 0 ? `${fa(exp)} رقم به چپ (توان مثبت +${fa(exp)})` : exp < 0 ? `${fa(Math.abs(exp))} رقم به راست (توان منفی ${fa(exp)})` : '۰ رقم (عدد همین حالا بین ۱ و ۱۰ است!)';
              box.querySelector('#sc-vis').innerHTML = `
                <div style="font-size:1.15rem; font-weight:800; color:#475569;">${fa(raw)}</div>
                <div style="font-size:1.2rem; margin:6px 0; color:#4f46e5;">⬇️ <span style="font-size:0.88rem;" dir="rtl">${dirText}</span></div>
                <div style="font-size:1.45rem; font-weight:900; color:#059669;">${fa(coeff)} × ۱۰<sup>${fa(exp)}</sup></div>
              `;
              box.querySelector('#sc-steps').innerHTML = stepsBox('چطور به این نماد علمی رسیدیم؟', [
                `<strong>گام ۱ (پیدا کردن اولین رقم غیرصفر):</strong> ممیز را دقیقاً بعد از اولین رقم غیرصفر قرار می‌دهیم تا ضریب <strong dir="ltr" style="display:inline-block;">${fa(coeff)}</strong> شود (شرط ${condStr} برقرار است ✓).`,
                `<strong>گام ۲ (شمارش حرکت ممیز):</strong> ممیز ${dirText} جابه‌جا شد.`,
                `<strong>گام ۳ (نوشتن پاسخ نهایی):</strong> <strong style="color:var(--emerald); display:inline-block;" dir="ltr">${fa(coeff)} × ۱۰^(${fa(exp)}) ✓</strong>`,
              ]);
            };
            box.querySelector('#sc-in').addEventListener('input', update);
            box.querySelectorAll('.sc-pre').forEach((b) => b.addEventListener('click', () => { box.querySelector('#sc-in').value = b.dataset.v; update(); }));
            update();
          },
        },
        {
          id: 'radical',
          icon: '√',
          label: 'ساده‌سازی رادیکال و محور (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">ساده‌سازی رادیکال + موقعیت روی محور اعداد + گویا کردن مخرج</h4>
              <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:end; margin-bottom:12px;">
                <label class="field"><span>عدد زیر رادیکال (√n):</span><input id="rd-n" type="number" min="2" max="5000" value="72" class="input" style="width:110px" dir="ltr"/></label>
                <button type="button" class="btn btn-outline btn-sm rd-pre" data-v="72">√۷۲</button>
                <button type="button" class="btn btn-outline btn-sm rd-pre" data-v="48">√۴۸</button>
                <button type="button" class="btn btn-outline btn-sm rd-pre" data-v="75">√۷۵</button>
                <button type="button" class="btn btn-outline btn-sm rd-pre" data-v="50">√۵۰</button>
              </div>
              <div id="rd-svg-wrap" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr"></div>
              <div id="rd-steps"></div>
            `;
            const update = () => {
              const rawN = parseStrictNum(box.querySelector('#rd-n').value);
              if (!Number.isFinite(rawN) || !Number.isInteger(rawN)) {
                box.querySelector('#rd-svg-wrap').innerHTML = warnBox('لطفاً یک عدد صحیح بین ۰ تا ۵۰۰۰ وارد کنید.');
                box.querySelector('#rd-steps').innerHTML = '';
                return;
              }
              if (rawN < 0) {
                box.querySelector('#rd-svg-wrap').innerHTML = warnBox('عدد زیر رادیکال با فرجه زوج نمی‌تواند منفی باشد! عددی بین ۰ تا ۵۰۰۰ وارد کنید.');
                box.querySelector('#rd-steps').innerHTML = '';
                return;
              }
              if (rawN > 5000) {
                box.querySelector('#rd-svg-wrap').innerHTML = warnBox('حداکثر مقدار مجاز برای نمایش ۵۰۰۰ است.');
                box.querySelector('#rd-steps').innerHTML = '';
                return;
              }
              const n = rawN;
              if (n === 0 || n === 1) {
                box.querySelector('#rd-svg-wrap').innerHTML = `
                  <svg viewBox="0 0 360 90" style="width:100%; max-width:390px; height:auto; display:block; margin:0 auto;">
                    <line x1="35" y1="52" x2="325" y2="52" stroke="#475569" stroke-width="2.5"/>
                    <line x1="70" y1="44" x2="70" y2="60" stroke="#475569" stroke-width="2.5"/>
                    <line x1="290" y1="44" x2="290" y2="60" stroke="#475569" stroke-width="2.5"/>
                    <text x="70" y="78" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">۰ (√۰)</text>
                    <text x="290" y="78" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">۱ (√۱)</text>
                    <circle cx="${n === 0 ? 70 : 290}" cy="52" r="6" fill="#059669"/>
                    <text x="${n === 0 ? 70 : 290}" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#059669">√${fa(n)} = ${fa(n)}</text>
                  </svg>
                `;
                box.querySelector('#rd-steps').innerHTML = stepsBox('نتیجه رادیکال', [
                  `<strong>جذر دقیق:</strong> √${fa(n)} = <strong style="color:var(--emerald);">${fa(n)} ✓</strong> (عدد گویا و مربع کامل است).`,
                ]);
                return;
              }
              let out = 1, rem = n;
              for (let i = 2; i * i <= rem; i++) {
                while (rem % (i * i) === 0) { out *= i; rem /= (i * i); }
              }
              const approx = Math.sqrt(n);
              const lo = Math.floor(approx), hi = lo + 1;
              const frac = approx - lo;
              const px = 70 + frac * 220;
              const radLabel = rem === 1 ? `√${fa(n)} = ${fa(out)}` : `√${fa(n)} ≈ ${fa(approx.toFixed(2))}`;

              box.querySelector('#rd-svg-wrap').innerHTML = `
                <svg viewBox="0 0 360 90" style="width:100%; max-width:390px; height:auto; display:block; margin:0 auto;">
                  <line x1="35" y1="52" x2="325" y2="52" stroke="#475569" stroke-width="2.5"/>
                  <line x1="70" y1="44" x2="70" y2="60" stroke="#475569" stroke-width="2.5"/>
                  <line x1="290" y1="44" x2="290" y2="60" stroke="#475569" stroke-width="2.5"/>
                  <text x="70" y="78" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">${fa(lo)} (√${fa(lo * lo)})</text>
                  <text x="290" y="78" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">${fa(hi)} (√${fa(hi * hi)})</text>
                  <circle cx="${px.toFixed(1)}" cy="52" r="6" fill="#059669"/>
                  <text x="${px.toFixed(1)}" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="#059669">${radLabel}</text>
                </svg>
              `;
              const simpStr = rem === 1 ? `${fa(out)}` : out === 1 ? `√${fa(n)} (ساده‌ترین حالت)` : `${fa(out)}√${fa(rem)}`;
              box.querySelector('#rd-steps').innerHTML = stepsBox('مراحل ساده‌سازی و گویا کردن', [
                `<strong>گام ۱ (یافتن بزرگ‌ترین مربع کامل):</strong> ${fa(n)} = ${fa(out * out)} × ${fa(rem)} (عدد ${fa(out * out)} مربع کامل یعنی ${fa(out)}² است).`,
                `<strong>گام ۲ (خارج کردن مربع کامل از زیر رادیکال):</strong> √${fa(n)} = √${fa(out * out)} × √${fa(rem)} = <strong style="color:var(--emerald);">${simpStr} ✓</strong>`,
                `<strong>گام ۳ (محدوده روی محور اعداد):</strong> چون ${fa(lo * lo)} ≤ ${fa(n)} ≤ ${fa(hi * hi)} است، پس √${fa(n)} بین <strong>${fa(lo)}</strong> و <strong>${fa(hi)}</strong> قرار دارد (تقریباً ${fa(approx.toFixed(2))}).`,
                rem > 1
                  ? `<strong>گام ۴ (مثال گویا کردن مخرج):</strong> کسر ${fa(rem * 2)} / √${fa(rem)} با ضرب صورت و مخرج در √${fa(rem)} برابر <strong>۲√${fa(rem)}</strong> می‌شود.`
                  : `<strong>گام ۴:</strong> چون √${fa(n)} = ${fa(out)} یک عدد صحیح (گویا) است، اصلاً رادیکال باقی نمی‌ماند!`,
              ]);
            };
            box.querySelector('#rd-n').addEventListener('input', update);
            box.querySelectorAll('.rd-pre').forEach((b) => b.addEventListener('click', () => { box.querySelector('#rd-n').value = b.dataset.v; update(); }));
            update();
          },
        },
        {
          id: 'pow',
          icon: '⚡',
          label: 'توان منفی و صفر',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">آزمایشگاه توان صحیح (مثبت، صفر و منفی)</h4>
              <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:end; margin-bottom:12px;">
                <label class="field"><span>صورت پایه (a):</span><input id="pw-a" type="number" value="2" class="input" style="width:85px" dir="ltr"/></label>
                <label class="field"><span>مخرج پایه (b):</span><input id="pw-b" type="number" value="3" class="input" style="width:85px" dir="ltr"/></label>
                <label class="field"><span>توان (n):</span><input id="pw-n" type="number" min="-6" max="6" value="-2" class="input" style="width:85px" dir="ltr"/></label>
              </div>
              <div id="pw-steps"></div>
            `;
            const update = () => {
              const rawA = parseStrictNum(box.querySelector('#pw-a').value);
              const rawB = parseStrictNum(box.querySelector('#pw-b').value);
              const rawN = parseStrictNum(box.querySelector('#pw-n').value);
              if (![rawA, rawB, rawN].every((v) => Number.isInteger(v))) {
                box.querySelector('#pw-steps').innerHTML = warnBox('لطفاً برای صورت، مخرج و توان اعداد صحیح معتبر وارد کنید.');
                return;
              }
              if (rawB === 0) {
                box.querySelector('#pw-steps').innerHTML = warnBox('مخرج کسر (b) نمی‌تواند صفر باشد! تقسیم بر صفر تعریف نشده است.');
                return;
              }
              if (Math.abs(rawA) > 20 || Math.abs(rawB) > 20) {
                box.querySelector('#pw-steps').innerHTML = warnBox('برای نمایش خوانا، صورت و مخرج را بین ۲۰- تا ۲۰ انتخاب کنید.');
                return;
              }
              const a = rawA, b = rawB;
              const n = Math.max(-6, Math.min(6, rawN));
              if (a === 0 && n <= 0) {
                box.querySelector('#pw-steps').innerHTML = warnBox(n === 0
                  ? 'عبارت ۰⁰ (صفر به توان صفر) در ریاضی تعریف نشده است!'
                  : 'صفر به توان منفی تعریف نشده است (باعث تقسیم بر صفر می‌شود)!');
                return;
              }
              const fmtFrac = (num, den) => {
                if (den < 0) { num = -num; den = -den; }
                const g = gcd(num, den);
                num /= g; den /= g;
                return den === 1 ? fa(num) : `${fa(num)}/${fa(den)}`;
              };
              const baseStr = b === 1 ? (a < 0 ? `(${fa(a)})` : fa(a)) : `(${fa(a)}/${fa(b)})`;
              let st = [];
              if (n === 0) {
                st = [
                  `<strong>قانون توان صفر:</strong> هر عدد غیرصفر به توان صفر برابر <strong>۱</strong> است.`,
                  `<strong>پاسخ نهایی:</strong> <span dir="ltr" style="display:inline-block;">${baseStr}⁰</span> = <strong style="color:var(--emerald);">۱ ✓</strong>`,
                ];
              } else if (n < 0) {
                const pos = -n;
                const rn = Math.pow(b, pos), rd = Math.pow(a, pos);
                st = [
                  `<strong>گام ۱ (معکوس کردن پایه برای مثبت شدن توان منفی):</strong> <span dir="ltr" style="display:inline-block;">(${fa(a)}/${fa(b)})^(${fa(n)}) = (${fa(b)}/${fa(a)})^${fa(pos)}</span>`,
                  `<strong>گام ۲ (تله مهم!):</strong> توان منفی هرگز علامت عدد را منفی نمی‌کند؛ فقط کسر را وارونه می‌کند.`,
                  `<strong>گام ۳ (محاسبه و ساده‌سازی توان):</strong> <strong style="color:var(--emerald); display:inline-block;" dir="ltr">${fmtFrac(rn, rd)} ✓</strong>`,
                ];
              } else {
                const rn = Math.pow(a, n), rd = Math.pow(b, n);
                st = [
                  `<strong>گام ۱ (ضرب پایه در خودش ${fa(n)} بار):</strong> <span dir="ltr" style="display:inline-block;">${baseStr}^${fa(n)}</span>`,
                  `<strong>گام ۲ (پاسخ نهایی):</strong> <strong style="color:var(--emerald); display:inline-block;" dir="ltr">${fmtFrac(rn, rd)} ✓</strong>`,
                ];
              }
              box.querySelector('#pw-steps').innerHTML = stepsBox('مراحل محاسبه توان صحیح', st);
            };
            box.querySelectorAll('input').forEach((i) => i.addEventListener('input', update));
            update();
          },
        },
        {
          id: 'radsum',
          icon: '➕',
          label: 'جمع و تفریق رادیکال‌ها',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">آزمایشگاه جمع و تفریق دو رادیکال (√a ± √b)</h4>
              <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:end; margin-bottom:12px;">
                <label class="field"><span>عدد اول (a):</span><input id="rs-a" type="number" min="2" max="500" value="48" class="input" style="width:95px" dir="ltr"/></label>
                <label class="field"><span>عدد دوم (b):</span><input id="rs-b" type="number" min="2" max="500" value="27" class="input" style="width:95px" dir="ltr"/></label>
                <button type="button" class="btn btn-outline btn-sm rs-pre" data-a="48" data-b="27">√۴۸ و √۲۷</button>
                <button type="button" class="btn btn-outline btn-sm rs-pre" data-a="50" data-b="18">√۵۰ و √۱۸</button>
                <button type="button" class="btn btn-outline btn-sm rs-pre" data-a="12" data-b="20">√۱۲ و √۲۰ (نامتشابه)</button>
              </div>
              <div id="rs-steps"></div>
            `;
            const simp = (n) => {
              let out = 1, rem = n;
              for (let i = 2; i * i <= rem; i++) while (rem % (i * i) === 0) { out *= i; rem /= (i * i); }
              return [out, rem];
            };
            const update = () => {
              const rawA = parseStrictNum(box.querySelector('#rs-a').value);
              const rawB = parseStrictNum(box.querySelector('#rs-b').value);
              if (!Number.isInteger(rawA) || !Number.isInteger(rawB) || rawA < 1 || rawA > 500 || rawB < 1 || rawB > 500) {
                box.querySelector('#rs-steps').innerHTML = warnBox('لطفاً دو عدد صحیح مثبت بین ۱ تا ۵۰۰ وارد کنید.');
                return;
              }
              const a = rawA, b = rawB;
              const [oa, ra] = simp(a), [ob, rb] = simp(b);
              const sA = ra === 1 ? fa(oa) : `${oa === 1 ? '' : fa(oa)}√${fa(ra)}`;
              const sB = rb === 1 ? fa(ob) : `${ob === 1 ? '' : fa(ob)}√${fa(rb)}`;
              const same = ra === rb;
              const st = [
                `<strong>گام ۱ (ساده کردن هر رادیکال جداگانه):</strong> √${fa(a)} = <strong>${sA}</strong> &nbsp;|&nbsp; √${fa(b)} = <strong>${sB}</strong>.`,
                same
                  ? `<strong>گام ۲ (تشخیص متشابه بودن):</strong> هر دو زیررادیکال برابر <strong>${fa(ra)}</strong> هستند ← پس متشابه‌اند و ضرایبشان جمع/تفریق می‌شود!`
                  : `<strong>گام ۲ (تشخیص نامتشابه بودن):</strong> زیررادیکال‌ها (${fa(ra)} و ${fa(rb)}) متفاوت‌اند ← پس قابل جمع شدن نیستند و به صورت <strong>${sA} ± ${sB}</strong> باقی می‌مانند (هرگز ننویس √${fa(a + b)}!).`,
              ];
              if (same) {
                const sumC = oa + ob;
                const diffC = oa - ob;
                const fmtRad = (k, r) => (r === 1 ? fa(k) : k === 0 ? '۰' : k === 1 ? `√${fa(r)}` : k === -1 ? `−√${fa(r)}` : `${fa(k)}√${fa(r)}`);
                const sumStr = fmtRad(sumC, ra);
                const diffStr = fmtRad(diffC, ra);
                st.push(`<strong>گام ۳ (نتیجه نهایی):</strong> جمع = <strong style="color:var(--emerald);">${sumStr}</strong> &nbsp;|&nbsp; تفریق = <strong style="color:var(--indigo);">${diffStr}</strong> ✓`);
              }
              box.querySelector('#rs-steps').innerHTML = stepsBox('مراحل جمع و تفریق رادیکال‌ها', st);
            };
            box.querySelectorAll('input').forEach((i) => i.addEventListener('input', update));
            box.querySelectorAll('.rs-pre').forEach((btn) => btn.addEventListener('click', () => {
              box.querySelector('#rs-a').value = btn.dataset.a; box.querySelector('#rs-b').value = btn.dataset.b; update();
            }));
            update();
          },
        },
      ]
    );
  }

  // ==========================================================================
  // 5) NEW INTERACTIVE LABS FOR ALL 26 CHAPTERS (13 NEW LAB TYPES)
  // ==========================================================================

  function fmtDec(n, digits = 2) {
    if (!Number.isFinite(n)) return '—';
    const rounded = Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : Number(n.toFixed(digits)).toString();
    return fa(rounded.replace('-', '−').replace('.', '٫'));
  }

  // 5.1) problem-solving: Pattern & strategy explorer + guess-and-check
  function renderProblemSolvingLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه راهبردهای حل مسئله (${ch?.gradeLabel || 'پایه هفتم'} — ${ch?.title || ''})`,
      'الگوهای عددی (مثلثی، مربعی، فیبوناچی و حسابی) را بساز و راهبرد حدس و آزمایش را تمرین کن.',
      [
        {
          id: 'patterns',
          icon: '🔢',
          label: 'الگوساز عددی و هندسی',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">کاوشگر الگوهای عددی و شکل‌های مرحله‌ای</h4>
              <p class="muted" style="margin:0 0 12px; font-size:0.86rem;">نوع الگو و شماره جمله (n) را انتخاب کن تا دنباله، رابطه عمومی و نمایش تصویری آن رسم شود.</p>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:12px;">
                <label class="field"><span>نوع الگو</span>
                  <select id="ps-type">
                    <option value="tri">اعداد مثلثی: n(n+1)/2</option>
                    <option value="sq">اعداد مربعی: n²</option>
                    <option value="fib">دنباله فیبوناچی</option>
                    <option value="arith">الگوی خطی: 3n + 1</option>
                  </select>
                </label>
                <label class="field"><span>تعداد جمله‌ها (n): <strong id="ps-nv">۶</strong></span><input id="ps-n" type="range" min="1" max="10" value="6" /></label>
              </div>
              <div id="ps-out" style="margin-top:14px;"></div>
              <div id="ps-steps"></div>
            `;
            const update = () => {
              const type = box.querySelector('#ps-type').value;
              const n = Number(box.querySelector('#ps-n').value);
              box.querySelector('#ps-nv').textContent = fa(n);
              const seq = [];
              let formula = '';
              let desc = '';
              if (type === 'tri') {
                formula = 'aₙ = n(n + 1) ÷ 2';
                desc = 'هر جمله از جمع اعداد طبیعی ۱ تا n به‌دست می‌آید (تعداد نقطه‌های مثلث).';
                for (let i = 1; i <= n; i++) seq.push((i * (i + 1)) / 2);
              } else if (type === 'sq') {
                formula = 'aₙ = n²';
                desc = 'هر جمله مربع شماره مرحله است و اختلاف جمله‌های متوالی اعداد فرد (۳، ۵، ۷، ...) است.';
                for (let i = 1; i <= n; i++) seq.push(i * i);
              } else if (type === 'fib') {
                formula = 'aₙ = aₙ₋₁ + aₙ₋₂';
                desc = 'از جمله سوم به بعد، هر جمله برابر مجموع دو جمله قبلی است.';
                for (let i = 1; i <= n; i++) seq.push(i <= 2 ? 1 : seq[i - 2] + seq[i - 3]);
              } else {
                formula = 'aₙ = 3n + 1';
                desc = 'الگوی خطی با قدرنسبت ثابت ۳ (در هر مرحله ۳ واحد اضافه می‌شود).';
                for (let i = 1; i <= n; i++) seq.push(3 * i + 1);
              }
              const nth = seq[seq.length - 1];
              const maxVal = Math.max(...seq, 1);
              const barW = Math.floor(300 / Math.max(seq.length, 1));
              const bars = seq.map((v, idx) => {
                const h = Math.max(12, Math.round((v / maxVal) * 110));
                const x = 30 + idx * barW + 4;
                const y = 140 - h;
                return `<rect x="${x}" y="${y}" width="${Math.max(12, barW - 8)}" height="${h}" rx="5" fill="${idx === seq.length - 1 ? '#059669' : '#4f46e5'}" opacity="0.88"/>
                  <text x="${x + Math.max(12, barW - 8) / 2}" y="${y - 5}" text-anchor="middle" font-size="11" font-weight="800" fill="#1e293b">${fa(v)}</text>
                  <text x="${x + Math.max(12, barW - 8) / 2}" y="156" text-anchor="middle" font-size="10" fill="#64748b">${fa(idx + 1)}</text>`;
              }).join('');
              box.querySelector('#ps-out').innerHTML = `
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
                  ${seq.map((v, i) => `<span class="chip ${i === seq.length - 1 ? 'chip-emerald' : 'chip-indigo'}">جمله ${fa(i + 1)}: <strong>${fa(v)}</strong></span>`).join('')}
                </div>
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:10px; text-align:center;" dir="ltr">
                  <svg viewBox="0 0 360 170" style="width:100%; max-width:420px; height:auto;">
                    <line x1="24" y1="140" x2="342" y2="140" stroke="#94a3b8" stroke-width="1.5"/>
                    ${bars}
                  </svg>
                </div>
              `;
              box.querySelector('#ps-steps').innerHTML = stepsBox('تحلیل الگو و جمله عمومی', [
                `<strong>رابطه الگو:</strong> <span dir="ltr" style="font-weight:800; color:var(--indigo);">${formula}</span>`,
                `<strong>قاعده رشد:</strong> ${desc}`,
                `<strong>مقدار جمله ${fa(n)}ام:</strong> <strong style="color:var(--emerald);">${fa(nth)}</strong> ✓`,
              ]);
            };
            box.querySelector('#ps-type').addEventListener('change', update);
            box.querySelector('#ps-n').addEventListener('input', update);
            update();
          },
        },
        {
          id: 'guess-check',
          icon: '🎯',
          label: 'راهبرد حدس و آزمایش',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">آزمایشگاه حدس و آزمایش (مسئله دو عدد با جمع و ضرب معلوم)</h4>
              <p class="muted" style="margin:0 0 12px; font-size:0.86rem;">دو عدد پیدا کن که جمع آن‌ها برابر S و ضرب آن‌ها برابر P باشد. حدس اول را تنظیم کن تا سیستم حدس تو را بررسی کند.</p>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px;">
                <label class="field"><span>جمع هدف (S)</span><input id="gc-s" type="number" value="15" min="2" max="50" /></label>
                <label class="field"><span>ضرب هدف (P)</span><input id="gc-p" type="number" value="56" min="1" max="600" /></label>
                <label class="field"><span>حدس عدد اول (x): <strong id="gc-xv">۶</strong></span><input id="gc-x" type="range" min="1" max="25" value="6" /></label>
              </div>
              <div id="gc-out" style="margin-top:14px;"></div>
            `;
            const update = () => {
              const s = Math.max(2, Math.round(parseStrictNum(box.querySelector('#gc-s').value) || 15));
              const p = Math.max(1, Math.round(parseStrictNum(box.querySelector('#gc-p').value) || 56));
              const slider = box.querySelector('#gc-x');
              slider.max = String(Math.max(1, s - 1));
              const x = Math.min(s - 1, Math.max(1, Number(slider.value)));
              box.querySelector('#gc-xv').textContent = fa(x);
              const y = s - x;
              const prod = x * y;
              const diff = prod - p;
              const status = diff === 0
                ? `<strong style="color:var(--emerald);">آفرین! حدس دقیقاً درست است: ${fa(x)} و ${fa(y)} ✓</strong>`
                : diff < 0
                  ? `<strong style="color:#d97706;">حاصل‌ضرب (${fa(prod)}) از هدف (${fa(p)}) کمتر است؛ دو عدد را به هم نزدیک‌تر کن!</strong>`
                  : `<strong style="color:#dc2626;">حاصل‌ضرب (${fa(prod)}) از هدف (${fa(p)}) بیشتر است؛ دو عدد را از هم دورتر کن!</strong>`;
              box.querySelector('#gc-out').innerHTML = stepsBox('جدول بررسی حدس و آزمایش', [
                `<strong>حدس فعلی:</strong> عدد اول = ${fa(x)} ← پس عدد دوم = ${fa(s)} − ${fa(x)} = <strong>${fa(y)}</strong>`,
                `<strong>آزمایش ضرب:</strong> ${fa(x)} × ${fa(y)} = <strong>${fa(prod)}</strong> (هدف: ${fa(p)})`,
                `<strong>نتیجه آزمایش:</strong> ${status}`,
              ]);
            };
            box.querySelectorAll('input').forEach((el) => el.addEventListener('input', update));
            update();
          },
        },
      ]
    );
  }

  // 5.2) integers-line: Interactive integer number line (a + b, a - b, |x|, SVG jumps)
  function renderIntegersLineLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه محور اعداد صحیح (${ch?.gradeLabel || 'پایه هفتم'} — ${ch?.title || ''})`,
      'جمع و تفریق اعداد صحیح، قرینه و قدرمطلق را با پرش‌های زنده روی محور اعداد ببین.',
      [
        {
          id: 'ops',
          icon: '📏',
          label: 'جمع و تفریق روی محور (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">شبیه‌ساز حرکت روی محور اعداد صحیح</h4>
              <p class="muted" style="margin:0 0 12px; font-size:0.86rem;">عدد شروع (a)، عملگر و حرکت دوم (b) را تغییر بده تا پرش روی محور رسم شود.</p>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px;">
                <label class="field"><span>عدد اول (a): <strong id="il-av">−۳</strong></span><input id="il-a" type="range" min="-8" max="8" value="-3" /></label>
                <label class="field"><span>عملگر</span>
                  <select id="il-op">
                    <option value="+">جمع (a + b)</option>
                    <option value="-">تفریق (a − b)</option>
                  </select>
                </label>
                <label class="field"><span>عدد دوم (b): <strong id="il-bv">۵</strong></span><input id="il-b" type="range" min="-8" max="8" value="5" /></label>
              </div>
              <div id="il-svg" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr"></div>
              <div id="il-steps"></div>
            `;
            const update = () => {
              const a = Number(box.querySelector('#il-a').value);
              const b = Number(box.querySelector('#il-b').value);
              const op = box.querySelector('#il-op').value;
              const move = op === '+' ? b : -b;
              const res = a + move;
              const fmtS = (v) => (v < 0 ? `−${fa(Math.abs(v))}` : v > 0 ? `+${fa(v)}` : '۰');
              box.querySelector('#il-av').textContent = fmtS(a);
              box.querySelector('#il-bv').textContent = fmtS(b);

              const minV = Math.min(-10, a - 1, res - 1);
              const maxV = Math.max(10, a + 1, res + 1);
              const toX = (v) => 24 + ((v - minV) / (maxV - minV)) * 392;
              const x0 = toX(0), xa = toX(a), xr = toX(res);
              const ticks = [];
              for (let v = minV; v <= maxV; v++) {
                const x = toX(v);
                if (v % 2 === 0 || v === 0 || v === a || v === res) {
                  ticks.push(`<line x1="${x.toFixed(1)}" y1="92" x2="${x.toFixed(1)}" y2="104" stroke="${v === 0 ? '#1e293b' : '#94a3b8'}" stroke-width="${v === 0 ? 2.5 : 1.2}"/>`);
                  ticks.push(`<text x="${x.toFixed(1)}" y="120" text-anchor="middle" font-size="10" font-weight="${v === 0 ? '800' : '600'}" fill="${v === 0 ? '#1e293b' : '#64748b'}">${v < 0 ? '−' + fa(Math.abs(v)) : fa(v)}</text>`);
                }
              }
              const mid1 = (x0 + xa) / 2;
              const mid2 = (xa + xr) / 2;
              box.querySelector('#il-svg').innerHTML = `
                <svg viewBox="0 0 440 140" style="width:100%; max-width:520px; height:auto;">
                  <line x1="16" y1="98" x2="424" y2="98" stroke="#475569" stroke-width="2.5"/>
                  ${ticks.join('')}
                  <path d="M ${x0.toFixed(1)} 95 Q ${mid1.toFixed(1)} 52 ${xa.toFixed(1)} 95" fill="none" stroke="#4f46e5" stroke-width="2.8"/>
                  <path d="M ${xa.toFixed(1)} 92 Q ${mid2.toFixed(1)} 20 ${xr.toFixed(1)} 92" fill="none" stroke="#059669" stroke-width="3" stroke-dasharray="6 3"/>
                  <circle cx="${xa.toFixed(1)}" cy="98" r="5" fill="#4f46e5"/>
                  <circle cx="${xr.toFixed(1)}" cy="98" r="6" fill="#059669"/>
                  <text x="${mid1.toFixed(1)}" y="58" text-anchor="middle" font-size="11" font-weight="800" fill="#4f46e5">a = ${fmtS(a)}</text>
                  <text x="${mid2.toFixed(1)}" y="24" text-anchor="middle" font-size="11" font-weight="800" fill="#059669">${move >= 0 ? '→ ' : '← '}${fmtS(move)}</text>
                </svg>
              `;
              const steps = [
                `<strong>گام ۱ (شروع از مبدأ ۰):</strong> به اندازه ${fmtS(a)} حرکت می‌کنیم و به نقطه <strong>${fmtS(a)}</strong> می‌رسیم.`,
                op === '-'
                  ? `<strong>گام ۲ (تبدیل تفریق به جمع قرینه):</strong> تفریق (${fmtS(b)}) یعنی جمع با قرینه آن (${fmtS(-b)}) ← حرکت به سمت ${move >= 0 ? 'راست (+)' : 'چپ (−)'}.`
                  : `<strong>گام ۲ (حرکت دوم):</strong> از ${fmtS(a)} به اندازه ${fmtS(move)} به سمت ${move >= 0 ? 'راست' : 'چپ'} می‌رویم.`,
                `<strong>نتیجه نهایی:</strong> (${fmtS(a)}) ${op === '+' ? '+' : '−'} (${fmtS(b)}) = <strong style="color:var(--emerald);">${fmtS(res)}</strong> &nbsp;|&nbsp; قدرمطلق نتیجه: <strong>|${fmtS(res)}| = ${fa(Math.abs(res))}</strong> ✓`,
              ];
              box.querySelector('#il-steps').innerHTML = stepsBox('توضیح گام‌به‌گام محور اعداد', steps);
            };
            box.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', update));
            box.querySelector('#il-op').addEventListener('change', update);
            update();
          },
        },
      ]
    );
  }

  // 5.3) algebra-balance: Equation balance (ax + b = c) & algebraic identity expander
  function renderAlgebraBalanceLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه جبر، ترازو و اتحادها (${ch?.gradeLabel || 'پایه هفتم/نهم'} — ${ch?.title || ''})`,
      'معادله خطی ax + b = c را روی ترازوی دوکفه حل کن و اتحادهای مربع دوجمله‌ای و مزدوج را گام‌به‌گام باز کن.',
      [
        {
          id: 'balance',
          icon: '⚖️',
          label: 'ترازوی معادله ax + b = c',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">حل گام‌به‌گام معادله خطی با ترازو</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:12px;">
                <label class="field"><span>ضریب a (≠ ۰)</span><input id="ab-a" type="number" value="3" min="-15" max="15" /></label>
                <label class="field"><span>عدد ثابت b</span><input id="ab-b" type="number" value="-7" min="-40" max="40" /></label>
                <label class="field"><span>سمت راست c</span><input id="ab-c" type="number" value="14" min="-40" max="40" /></label>
              </div>
              <div id="ab-out" style="margin-top:14px;"></div>
            `;
            const update = () => {
              const a = parseStrictNum(box.querySelector('#ab-a').value);
              const b = parseStrictNum(box.querySelector('#ab-b').value);
              const c = parseStrictNum(box.querySelector('#ab-c').value);
              if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c) || a === 0) {
                box.querySelector('#ab-out').innerHTML = warnBox('ضریب a باید عددی غیرصفر باشد.');
                return;
              }
              const rhs = c - b;
              const x = rhs / a;
              const eqStr = `${fmtDec(a)}x ${b >= 0 ? '+ ' + fmtDec(b) : '− ' + fmtDec(Math.abs(b))} = ${fmtDec(c)}`;
              box.querySelector('#ab-out').innerHTML = `
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr">
                  <svg viewBox="0 0 360 120" style="width:100%; max-width:400px; height:auto;">
                    <polygon points="180,95 162,115 198,115" fill="#4f46e5"/>
                    <line x1="65" y1="65" x2="295" y2="65" stroke="#1e293b" stroke-width="4" stroke-linecap="round"/>
                    <rect x="42" y="32" width="108" height="30" rx="8" fill="#eef2ff" stroke="#4f46e5" stroke-width="2"/>
                    <rect x="210" y="32" width="108" height="30" rx="8" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
                    <text x="96" y="51" text-anchor="middle" font-size="13" font-weight="800" fill="#1e1b4b">${fmtDec(a)}x ${b >= 0 ? '+ ' + fmtDec(b) : '− ' + fmtDec(Math.abs(b))}</text>
                    <text x="264" y="51" text-anchor="middle" font-size="13" font-weight="800" fill="#065f46">${fmtDec(c)}</text>
                    <text x="180" y="24" text-anchor="middle" font-size="12" font-weight="800" fill="#059669">ترازو متعادل است (=)</text>
                  </svg>
                </div>
                ${stepsBox('مراحل حل معادله', [
                  `<strong>معادله اولیه:</strong> <span dir="ltr">${eqStr}</span>`,
                  `<strong>گام ۱ (انتقال عدد ثابت به سمت راست):</strong> <span dir="ltr">${fmtDec(a)}x = ${fmtDec(c)} ${b >= 0 ? '− ' + fmtDec(b) : '+ ' + fmtDec(Math.abs(b))} = ${fmtDec(rhs)}</span>`,
                  `<strong>گام ۲ (تقسیم دو طرف بر ضریب x):</strong> <span dir="ltr">x = ${fmtDec(rhs)} ÷ ${fmtDec(a)} = <strong style="color:var(--emerald);">${fmtDec(x, 3)}</strong></span> ✓`,
                ])}
              `;
            };
            box.querySelectorAll('input').forEach((el) => el.addEventListener('input', update));
            update();
          },
        },
        {
          id: 'identities',
          icon: '✨',
          label: 'بازکننده اتحادهای جبری',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">اتحادهای مربع دوجمله‌ای و مزدوج</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:12px;">
                <label class="field"><span>نوع اتحاد</span>
                  <select id="id-type">
                    <option value="plus">مربع مجموع: (ax + b)²</option>
                    <option value="minus">مربع تفاضل: (ax − b)²</option>
                    <option value="conj">مزدوج: (ax − b)(ax + b)</option>
                  </select>
                </label>
                <label class="field"><span>ضریب a</span><input id="id-a" type="number" value="2" min="1" max="12" /></label>
                <label class="field"><span>عدد b</span><input id="id-b" type="number" value="5" min="1" max="15" /></label>
              </div>
              <div id="id-out" style="margin-top:14px;"></div>
            `;
            const update = () => {
              const type = box.querySelector('#id-type').value;
              const a = Math.max(1, Math.round(parseStrictNum(box.querySelector('#id-a').value) || 2));
              const b = Math.max(1, Math.round(parseStrictNum(box.querySelector('#id-b').value) || 5));
              const a2 = a * a, ab2 = 2 * a * b, b2 = b * b;
              const ax = a === 1 ? 'x' : `${fa(a)}x`;
              const a2x2 = a2 === 1 ? 'x²' : `${fa(a2)}x²`;
              let expr = '', expanded = '', rule = '';
              if (type === 'plus') {
                expr = `(${ax} + ${fa(b)})²`;
                expanded = `${a2x2} + ${fa(ab2)}x + ${fa(b2)}`;
                rule = '(اول)² + ۲(اول)(دوم) + (دوم)²';
              } else if (type === 'minus') {
                expr = `(${ax} − ${fa(b)})²`;
                expanded = `${a2x2} − ${fa(ab2)}x + ${fa(b2)}`;
                rule = '(اول)² − ۲(اول)(دوم) + (دوم)²';
              } else {
                expr = `(${ax} − ${fa(b)})(${ax} + ${fa(b)})`;
                expanded = `${a2x2} − ${fa(b2)}`;
                rule = '(اول)² − (دوم)²';
              }
              box.querySelector('#id-out').innerHTML = stepsBox('بسط اتحاد جبری', [
                `<strong>قانون اتحاد:</strong> ${rule}`,
                `<strong>عبارت ورودی:</strong> <span dir="ltr" style="font-weight:800;">${expr}</span>`,
                `<strong>حاصل نهایی:</strong> <span dir="ltr" style="font-weight:800; color:var(--emerald); font-size:1.05rem;">${expanded}</span> ✓`,
              ]);
            };
            box.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', update));
            box.querySelector('#id-type').addEventListener('change', update);
            update();
          },
        },
      ]
    );
  }

  // 5.4) volume-surface: 3D prism, cylinder, cone, pyramid & sphere calculator + SVG
  function renderVolumeSurfaceLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه حجم و مساحت حجم‌های هندسی (${ch?.gradeLabel || ''} — ${ch?.title || ''})`,
      'حجم و مساحت کل منشور، استوانه، مخروط، هرم و کره را با اسلایدرها و شکل زنده محاسبه کن.',
      [
        {
          id: 'solids',
          icon: '🧊',
          label: 'محاسبه‌گر حجم و مساحت ۳بعدی',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">شبیه‌ساز حجم‌های هندسی (π ≈ ۳٫۱۴)</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px;">
                <label class="field"><span>انتخاب حجم</span>
                  <select id="vs-shape">
                    <option value="prism">منشور مستطیلی (مکعب‌مستطیل)</option>
                    <option value="cylinder">استوانه</option>
                    <option value="cone">مخروط</option>
                    <option value="pyramid">هرم با قاعده مربعی</option>
                    <option value="sphere">کره</option>
                  </select>
                </label>
                <label class="field"><span id="vs-l1">شعاع / طول (a): <strong id="vs-v1">۴</strong></span><input id="vs-p1" type="range" min="1" max="15" value="4" /></label>
                <label class="field"><span id="vs-l2">ارتفاع (h): <strong id="vs-v2">۶</strong></span><input id="vs-p2" type="range" min="1" max="18" value="6" /></label>
                <label class="field"><span id="vs-l3">عرض (b): <strong id="vs-v3">۳</strong></span><input id="vs-p3" type="range" min="1" max="15" value="3" /></label>
              </div>
              <div id="vs-svg" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:12px; text-align:center;" dir="ltr"></div>
              <div id="vs-steps"></div>
            `;
            const update = () => {
              const shape = box.querySelector('#vs-shape').value;
              const p1 = Number(box.querySelector('#vs-p1').value);
              const p2 = Number(box.querySelector('#vs-p2').value);
              const p3 = Number(box.querySelector('#vs-p3').value);
              box.querySelector('#vs-v1').textContent = fa(p1);
              box.querySelector('#vs-v2').textContent = fa(p2);
              box.querySelector('#vs-v3').textContent = fa(p3);
              const pi = 3.14;
              let vol = 0, area = 0, fVol = '', fArea = '', svg = '';

              if (shape === 'prism') {
                vol = p1 * p3 * p2;
                area = 2 * (p1 * p3 + p1 * p2 + p3 * p2);
                fVol = `V = a × b × h = ${fa(p1)} × ${fa(p3)} × ${fa(p2)}`;
                fArea = `S = 2(ab + ah + bh)`;
                svg = `<svg viewBox="0 0 280 155" style="width:100%;max-width:300px;"><polygon points="65,50 175,50 215,25 105,25" fill="rgba(79,70,229,0.16)" stroke="#4f46e5" stroke-width="2.5"/><rect x="65" y="50" width="110" height="80" fill="rgba(79,70,229,0.09)" stroke="#4f46e5" stroke-width="2.5"/><polygon points="175,50 215,25 215,105 175,130" fill="rgba(16,185,129,0.14)" stroke="#059669" stroke-width="2.5"/><text x="120" y="146" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">a=${fa(p1)} , b=${fa(p3)} , h=${fa(p2)}</text></svg>`;
              } else if (shape === 'cylinder') {
                vol = pi * p1 * p1 * p2;
                area = 2 * pi * p1 * (p1 + p2);
                fVol = `V = πr²h ≈ 3.14 × ${fa(p1)}² × ${fa(p2)}`;
                fArea = `S = 2πr² + 2πrh`;
                svg = `<svg viewBox="0 0 280 155" style="width:100%;max-width:300px;"><ellipse cx="140" cy="35" rx="56" ry="16" fill="rgba(79,70,229,0.18)" stroke="#4f46e5" stroke-width="2.5"/><path d="M 84 35 L 84 115 A 56 16 0 0 0 196 115 L 196 35" fill="rgba(79,70,229,0.08)" stroke="#4f46e5" stroke-width="2.5"/><ellipse cx="140" cy="115" rx="56" ry="16" fill="none" stroke="#4f46e5" stroke-dasharray="4 3" stroke-width="1.8"/><text x="140" y="148" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">r=${fa(p1)} , h=${fa(p2)}</text></svg>`;
              } else if (shape === 'cone') {
                const l = Math.sqrt(p1 * p1 + p2 * p2);
                vol = (pi * p1 * p1 * p2) / 3;
                area = pi * p1 * (p1 + l);
                fVol = `V = (1/3)πr²h`;
                fArea = `S = πr(r + l) , l = √(r²+h²) ≈ ${fmtDec(l)}`;
                svg = `<svg viewBox="0 0 280 155" style="width:100%;max-width:300px;"><polygon points="140,20 82,118 198,118" fill="rgba(79,70,229,0.12)" stroke="#4f46e5" stroke-width="2.5"/><ellipse cx="140" cy="118" rx="58" ry="15" fill="rgba(16,185,129,0.14)" stroke="#059669" stroke-width="2.2"/><line x1="140" y1="20" x2="140" y2="118" stroke="#dc2626" stroke-dasharray="4 3" stroke-width="2"/><text x="140" y="149" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">r=${fa(p1)} , h=${fa(p2)}</text></svg>`;
              } else if (shape === 'pyramid') {
                const slant = Math.sqrt((p1 / 2) * (p1 / 2) + p2 * p2);
                vol = (p1 * p1 * p2) / 3;
                area = p1 * p1 + 2 * p1 * slant;
                fVol = `V = (1/3) × مساحت قاعده × h = (1/3) × ${fa(p1)}² × ${fa(p2)}`;
                fArea = `S = a² + 2a·l`;
                svg = `<svg viewBox="0 0 280 155" style="width:100%;max-width:300px;"><polygon points="140,18 75,118 165,128 210,96" fill="rgba(79,70,229,0.12)" stroke="#4f46e5" stroke-width="2.5"/><line x1="140" y1="18" x2="165" y2="128" stroke="#059669" stroke-width="2.2"/><text x="140" y="148" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">ضلع قاعده=${fa(p1)} , h=${fa(p2)}</text></svg>`;
              } else {
                vol = (4 / 3) * pi * p1 * p1 * p1;
                area = 4 * pi * p1 * p1;
                fVol = `V = (4/3)πr³`;
                fArea = `S = 4πr²`;
                svg = `<svg viewBox="0 0 280 155" style="width:100%;max-width:300px;"><circle cx="140" cy="74" r="54" fill="rgba(79,70,229,0.12)" stroke="#4f46e5" stroke-width="2.8"/><ellipse cx="140" cy="74" rx="54" ry="18" fill="none" stroke="#059669" stroke-dasharray="5 3" stroke-width="2"/><line x1="140" y1="74" x2="194" y2="74" stroke="#dc2626" stroke-width="2.2"/><text x="140" y="146" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">شعاع r = ${fa(p1)}</text></svg>`;
              }
              box.querySelector('#vs-svg').innerHTML = svg;
              box.querySelector('#vs-steps').innerHTML = stepsBox('محاسبه حجم و مساحت کل', [
                `<strong>فرمول حجم:</strong> <span dir="ltr">${fVol}</span> ← <strong style="color:var(--emerald);">V ≈ ${fmtDec(vol)}</strong>`,
                `<strong>فرمول مساحت کل:</strong> <span dir="ltr">${fArea}</span> ← <strong style="color:var(--indigo);">S ≈ ${fmtDec(area)}</strong> ✓`,
              ]);
            };
            box.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', update));
            box.querySelector('#vs-shape').addEventListener('change', update);
            update();
          },
        },
      ]
    );
  }

  // 5.5) powers-roots: Power/radical simplifier & real number classifier
  function renderPowersRootsLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه توان، جذر و اعداد حقیقی (${ch?.gradeLabel || ''} — ${ch?.title || ''})`,
      'توان و رادیکال را ساده کن و نوع هر عدد حقیقی (طبیعی، صحیح، گویا یا گنگ) را تشخیص بده.',
      [
        {
          id: 'pow-rad',
          icon: '√',
          label: 'ساده‌ساز توان و رادیکال',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">محاسبه‌گر توان و ساده‌سازی √n</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px;">
                <label class="field"><span>پایه (a)</span><input id="pr-a" type="number" value="2" min="-12" max="12" /></label>
                <label class="field"><span>توان (m)</span><input id="pr-m" type="number" value="5" min="-4" max="8" /></label>
                <label class="field"><span>عدد زیر رادیکال (√n)</span><input id="pr-n" type="number" value="72" min="1" max="500" /></label>
              </div>
              <div id="pr-out" style="margin-top:14px;"></div>
            `;
            const update = () => {
              const a = parseStrictNum(box.querySelector('#pr-a').value);
              const m = Math.round(parseStrictNum(box.querySelector('#pr-m').value) || 0);
              const n = Math.max(1, Math.round(parseStrictNum(box.querySelector('#pr-n').value) || 1));
              let out = 1, rem = n;
              for (let d = 2; d * d <= rem; d++) {
                while (rem % (d * d) === 0) { out *= d; rem = Math.floor(rem / (d * d)); }
              }
              const radStr = rem === 1 ? fa(out) : out === 1 ? `√${fa(rem)}` : `${fa(out)}√${fa(rem)}`;
              const powVal = Number.isFinite(a) ? Math.pow(a, m) : NaN;
              const isRationalRad = rem === 1;
              box.querySelector('#pr-out').innerHTML = stepsBox('تحلیل توان و رادیکال', [
                `<strong>مقدار توان:</strong> <span dir="ltr">${fmtDec(a)}${toSup(m)} = <strong style="color:var(--indigo);">${fmtDec(powVal, 4)}</strong></span>`,
                `<strong>ساده‌سازی √${fa(n)}:</strong> √${fa(n)} = √(${fa(out * out)} × ${fa(rem)}) = <strong style="color:var(--emerald);">${radStr}</strong> (≈ ${fmtDec(Math.sqrt(n), 3)})`,
                `<strong>طبقه‌بندی √${fa(n)} در اعداد حقیقی:</strong> ${isRationalRad ? 'عدد <strong>گویا (طبیعی و مربع کامل)</strong> ✓' : 'عدد <strong>گنگ (اصم)</strong> چون زیر رادیکال مربع کامل نیست.'}`,
              ]);
            };
            box.querySelectorAll('input').forEach((el) => el.addEventListener('input', update));
            update();
          },
        },
        {
          id: 'classify',
          icon: '🔢',
          label: 'طبقه‌بندی اعداد حقیقی (N, W, Z, Q, Q\')',
          render(box) {
            const samples = [
              { label: '7', sets: ['N', 'W', 'Z', 'Q', 'R'], note: 'عدد طبیعی، حسابی، صحیح، گویا و حقیقی' },
              { label: '0', sets: ['W', 'Z', 'Q', 'R'], note: 'عدد حسابی، صحیح، گویا و حقیقی (طبیعی نیست!)' },
              { label: '−5', sets: ['Z', 'Q', 'R'], note: 'عدد صحیح منفی، گویا و حقیقی' },
              { label: '3/4', sets: ['Q', 'R'], note: 'کسری با مخرج غیرصفر: گویا و حقیقی' },
              { label: '√2', sets: ["Q'", 'R'], note: 'اعشاری نامختوم و غیرمتناوب: گنگ (اصم) و حقیقی' },
              { label: 'π', sets: ["Q'", 'R'], note: 'عدد پی مشهورترین عدد گنگ (اصم) است' },
            ];
            box.innerHTML = `
              <h4 style="margin:0 0 8px;">روی هر عدد کلیک کن تا مجموعه‌های شامل آن مشخص شوند</h4>
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
                ${samples.map((s, i) => `<button type="button" class="btn btn-outline btn-sm cls-btn" data-i="${i}" dir="ltr">${s.label}</button>`).join('')}
              </div>
              <div id="cls-out"></div>
            `;
            const show = (idx) => {
              const s = samples[idx];
              box.querySelector('#cls-out').innerHTML = stepsBox(`طبقه‌بندی عدد ${s.label}`, [
                `<strong>مجموعه‌ها:</strong> ${s.sets.map((x) => `<span class="chip chip-indigo" style="margin-left:4px;">${x}</span>`).join(' ')}`,
                `<strong>توضیح:</strong> ${s.note} ✓`,
              ]);
            };
            box.querySelectorAll('.cls-btn').forEach((b) => b.addEventListener('click', () => show(Number(b.dataset.i))));
            show(0);
          },
        },
      ]
    );
  }

  // 5.6) vectors-coords: Interactive Cartesian plane [-6..6] plotting u, v, u+v & midpoint
  function renderVectorsCoordsLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه بردار و مختصات (${ch?.gradeLabel || ''} — ${ch?.title || ''})`,
      'دو بردار u و v را روی صفحه مختصات رسم کن و برآیند (u + v) و مختصات نقطه وسط را زنده ببین.',
      [
        {
          id: 'vec-plane',
          icon: '🧭',
          label: 'جمع بردارها و نقطه وسط (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">صفحه مختصات برداری [−۶ تا +۶]</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(130px,1fr)); gap:10px;">
                <label class="field"><span>uₓ: <strong id="vc-uxv">۳</strong></span><input id="vc-ux" type="range" min="-5" max="5" value="3" /></label>
                <label class="field"><span>uᵧ: <strong id="vc-uyv">۲</strong></span><input id="vc-uy" type="range" min="-5" max="5" value="2" /></label>
                <label class="field"><span>vₓ: <strong id="vc-vxv">−۱</strong></span><input id="vc-vx" type="range" min="-5" max="5" value="-1" /></label>
                <label class="field"><span>vᵧ: <strong id="vc-vyv">۳</strong></span><input id="vc-vy" type="range" min="-5" max="5" value="3" /></label>
              </div>
              <div id="vc-svg" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:10px; text-align:center;" dir="ltr"></div>
              <div id="vc-steps"></div>
            `;
            const update = () => {
              const ux = Number(box.querySelector('#vc-ux').value);
              const uy = Number(box.querySelector('#vc-uy').value);
              const vx = Number(box.querySelector('#vc-vx').value);
              const vy = Number(box.querySelector('#vc-vy').value);
              const sx = ux + vx, sy = uy + vy;
              const mx = (ux + vx) / 2, my = (uy + vy) / 2;
              box.querySelector('#vc-uxv').textContent = fmtDec(ux);
              box.querySelector('#vc-uyv').textContent = fmtDec(uy);
              box.querySelector('#vc-vxv').textContent = fmtDec(vx);
              box.querySelector('#vc-vyv').textContent = fmtDec(vy);

              const cx = 160, cy = 160, step = 22;
              const px = (x) => cx + x * step;
              const py = (y) => cy - y * step;
              let grid = '';
              for (let i = -6; i <= 6; i++) {
                grid += `<line x1="${px(i)}" y1="${py(6)}" x2="${px(i)}" y2="${py(-6)}" stroke="${i === 0 ? '#334155' : '#e2e8f0'}" stroke-width="${i === 0 ? 2 : 1}"/>`;
                grid += `<line x1="${px(-6)}" y1="${py(i)}" x2="${px(6)}" y2="${py(i)}" stroke="${i === 0 ? '#334155' : '#e2e8f0'}" stroke-width="${i === 0 ? 2 : 1}"/>`;
              }
              box.querySelector('#vc-svg').innerHTML = `
                <svg viewBox="0 0 320 320" style="width:100%; max-width:330px; height:auto;">
                  <defs>
                    <marker id="arrI" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#4f46e5"/></marker>
                    <marker id="arrA" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#d97706"/></marker>
                    <marker id="arrE" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#059669"/></marker>
                  </defs>
                  ${grid}
                  <line x1="${px(0)}" y1="${py(0)}" x2="${px(ux)}" y2="${py(uy)}" stroke="#4f46e5" stroke-width="3" marker-end="url(#arrI)"/>
                  <line x1="${px(0)}" y1="${py(0)}" x2="${px(vx)}" y2="${py(vy)}" stroke="#d97706" stroke-width="3" marker-end="url(#arrA)"/>
                  <line x1="${px(ux)}" y1="${py(uy)}" x2="${px(sx)}" y2="${py(sy)}" stroke="#d97706" stroke-width="1.8" stroke-dasharray="4 3"/>
                  <line x1="${px(0)}" y1="${py(0)}" x2="${px(sx)}" y2="${py(sy)}" stroke="#059669" stroke-width="3.2" marker-end="url(#arrE)"/>
                  <circle cx="${px(mx)}" cy="${py(my)}" r="4.5" fill="#dc2626"/>
                </svg>
              `;
              box.querySelector('#vc-steps').innerHTML = stepsBox('نتایج برداری و مختصاتی', [
                `<strong>بردار u (آبی):</strong> [${fmtDec(ux)}, ${fmtDec(uy)}] &nbsp;|&nbsp; <strong>بردار v (نارنجی):</strong> [${fmtDec(vx)}, ${fmtDec(vy)}]`,
                `<strong>برآیند u + v (سبز):</strong> [${fmtDec(ux)} + ${fmtDec(vx)}, ${fmtDec(uy)} + ${fmtDec(vy)}] = <strong style="color:var(--emerald);">[${fmtDec(sx)}, ${fmtDec(sy)}]</strong>`,
                `<strong>نقطه وسط پاره‌خط متصل‌کننده انتهای u و v (نقطه قرمز):</strong> M = (${fmtDec(mx, 1)}, ${fmtDec(my, 1)}) ✓`,
              ]);
            };
            box.querySelectorAll('input').forEach((el) => el.addEventListener('input', update));
            update();
          },
        },
      ]
    );
  }

  // 5.7) stats-prob: Mean/median/mode + bar chart + dice/coin probability simulator
  function renderStatsProbLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه آمار و احتمال (${ch?.gradeLabel || ''} — ${ch?.title || ''})`,
      'میانگین، میانه و مد داده‌ها را با نمودار میله‌ای حساب کن و آزمایش تصادفی تاس و سکه را شبیه‌سازی کن.',
      [
        {
          id: 'stats',
          icon: '📊',
          label: 'میانگین، میانه، مد و نمودار',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">تحلیلگر داده‌های آماری</h4>
              <label class="field"><span>داده‌ها را با ویرگول (,) وارد کن</span>
                <input id="sp-data" type="text" value="12, 15, 18, 15, 20, 14, 18, 15" dir="ltr" />
              </label>
              <div id="sp-out" style="margin-top:14px;"></div>
            `;
            const update = () => {
              const raw = toLatin(box.querySelector('#sp-data').value);
              const nums = raw.split(/[,\s]+/).map(Number).filter((x) => Number.isFinite(x));
              if (!nums.length) { box.querySelector('#sp-out').innerHTML = warnBox('لطفاً حداقل یک عدد معتبر وارد کنید.'); return; }
              const sorted = [...nums].sort((a, b) => a - b);
              const sum = nums.reduce((a, b) => a + b, 0);
              const mean = sum / nums.length;
              const mid = Math.floor(sorted.length / 2);
              const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
              const freq = new Map();
              for (const x of nums) freq.set(x, (freq.get(x) || 0) + 1);
              const maxF = Math.max(...freq.values());
              const modes = [...freq.entries()].filter(([, f]) => f === maxF).map(([k]) => k);
              const maxVal = Math.max(...nums.map(Math.abs), 1);
              const bw = Math.floor(300 / nums.length);
              const bars = nums.map((v, i) => {
                const h = Math.max(8, Math.round((Math.abs(v) / maxVal) * 95));
                const x = 25 + i * bw + 3;
                return `<rect x="${x}" y="${115 - h}" width="${Math.max(10, bw - 6)}" height="${h}" rx="4" fill="#4f46e5" opacity="0.85"/>
                  <text x="${x + Math.max(10, bw - 6) / 2}" y="${110 - h}" text-anchor="middle" font-size="10" font-weight="700" fill="#1e293b">${fa(v)}</text>`;
              }).join('');
              box.querySelector('#sp-out').innerHTML = `
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:10px; text-align:center;" dir="ltr">
                  <svg viewBox="0 0 350 130" style="width:100%; max-width:420px; height:auto;">
                    <line x1="20" y1="115" x2="335" y2="115" stroke="#94a3b8" stroke-width="1.5"/>
                    ${bars}
                  </svg>
                </div>
                ${stepsBox('شاخص‌های آماری', [
                  `<strong>داده‌های مرتب‌شده (${fa(nums.length)} داده):</strong> ${sorted.map((x) => fmtDec(x)).join(' ، ')}`,
                  `<strong>میانگین:</strong> ${fmtDec(sum)} ÷ ${fa(nums.length)} = <strong style="color:var(--emerald);">${fmtDec(mean, 2)}</strong>`,
                  `<strong>میانه:</strong> <strong style="color:var(--indigo);">${fmtDec(median, 2)}</strong> &nbsp;|&nbsp; <strong>مد (نما):</strong> ${modes.map((x) => fmtDec(x)).join(' و ')} (فراوانی ${fa(maxF)}) ✓`,
                ])}
              `;
            };
            box.querySelector('#sp-data').addEventListener('input', update);
            update();
          },
        },
        {
          id: 'prob',
          icon: '🎲',
          label: 'شبیه‌ساز تاس و سکه',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">آزمایش تصادفی پرتاب تاس (احتمال تجربی در برابر نظری)</h4>
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
                <button type="button" class="btn btn-primary btn-sm" id="pr-roll-1">پرتاب ۱ بار</button>
                <button type="button" class="btn btn-outline btn-sm" id="pr-roll-60">پرتاب ۶۰ بار</button>
                <button type="button" class="btn btn-outline btn-sm" id="pr-reset">پاک کردن</button>
              </div>
              <div id="pr-sim-out"></div>
            `;
            let counts = [0, 0, 0, 0, 0, 0];
            const renderSim = () => {
              const total = counts.reduce((a, b) => a + b, 0);
              const even = counts[1] + counts[3] + counts[5];
              box.querySelector('#pr-sim-out').innerHTML = `
                <div style="display:grid; grid-template-columns:repeat(6,1fr); gap:6px; text-align:center; margin-bottom:10px;">
                  ${counts.map((c, i) => `<div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px;"><div style="font-weight:800; color:var(--indigo);">وجه ${fa(i + 1)}</div><div>${fa(c)} بار</div></div>`).join('')}
                </div>
                ${stepsBox('مقایسه احتمال تجربی و نظری', [
                  `<strong>تعداد کل پرتاب‌ها:</strong> ${fa(total)}`,
                  `<strong>احتمال نظری عدد زوج:</strong> ۳/۶ = ۵۰٪`,
                  `<strong>احتمال تجربی عدد زوج در این آزمایش:</strong> ${total ? `${fa(even)}/${fa(total)} ≈ ${fmtDec((even / total) * 100, 1)}٪` : 'هنوز پرتابی انجام نشده است.'}`,
                ])}
              `;
            };
            box.querySelector('#pr-roll-1').addEventListener('click', () => { counts[Math.floor(Math.random() * 6)]++; renderSim(); });
            box.querySelector('#pr-roll-60').addEventListener('click', () => { for (let i = 0; i < 60; i++) counts[Math.floor(Math.random() * 6)]++; renderSim(); });
            box.querySelector('#pr-reset').addEventListener('click', () => { counts = [0, 0, 0, 0, 0, 0]; renderSim(); });
            renderSim();
          },
        },
      ]
    );
  }

  // 5.8) rationals-fractions: Rational number & fraction simplifier (+ - × ÷, irreducible form, number line)
  function renderRationalsFractionsLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه اعداد گویا و کسرها (${ch?.gradeLabel || ''} — ${ch?.title || ''})`,
      'چهار عمل اصلی روی کسرها را انجام بده، کسر را به سادهترین شکل تبدیل کن و جایگاهش را روی محور ببین.',
      [
        {
          id: 'frac-calc',
          icon: '➗',
          label: 'محاسبه‌گر و ساده‌ساز کسرها',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">چهار عمل اصلی روی اعداد گویا</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(100px,1fr)); gap:10px;">
                <label class="field"><span>صورت ۱ (a)</span><input id="rf-a" type="number" value="3" /></label>
                <label class="field"><span>مخرج ۱ (b)</span><input id="rf-b" type="number" value="4" /></label>
                <label class="field"><span>عمل</span>
                  <select id="rf-op"><option value="+">+</option><option value="-">−</option><option value="*">×</option><option value="/">÷</option></select>
                </label>
                <label class="field"><span>صورت ۲ (c)</span><input id="rf-c" type="number" value="5" /></label>
                <label class="field"><span>مخرج ۲ (d)</span><input id="rf-d" type="number" value="6" /></label>
              </div>
              <div id="rf-out" style="margin-top:14px;"></div>
            `;
            const update = () => {
              const a = Math.round(parseStrictNum(box.querySelector('#rf-a').value) || 0);
              const b = Math.round(parseStrictNum(box.querySelector('#rf-b').value) || 0);
              const c = Math.round(parseStrictNum(box.querySelector('#rf-c').value) || 0);
              const d = Math.round(parseStrictNum(box.querySelector('#rf-d').value) || 0);
              const op = box.querySelector('#rf-op').value;
              if (b === 0 || d === 0 || (op === '/' && c === 0)) {
                box.querySelector('#rf-out').innerHTML = warnBox('مخرج کسر (و مقسوم‌علیه در تقسیم) نمی‌تواند صفر باشد!');
                return;
              }
              let rn = 0, rd = 1;
              if (op === '+') { rn = a * d + c * b; rd = b * d; }
              else if (op === '-') { rn = a * d - c * b; rd = b * d; }
              else if (op === '*') { rn = a * c; rd = b * d; }
              else { rn = a * d; rd = b * c; }
              if (rd < 0) { rn = -rn; rd = -rd; }
              const g = gcd(Math.abs(rn), Math.abs(rd));
              const sn = rn / g, sd = rd / g;
              const dec = sn / sd;
              box.querySelector('#rf-out').innerHTML = stepsBox('مراحل محاسبه و ساده‌سازی', [
                `<strong>حاصل اولیه:</strong> <span dir="ltr">${fmtDec(rn)} / ${fmtDec(rd)}</span>`,
                `<strong>ساده‌سازی با ب.م.م (${fa(g)}):</strong> <span dir="ltr" style="font-weight:800; color:var(--emerald);">${sd === 1 ? fmtDec(sn) : `${fmtDec(sn)} / ${fmtDec(sd)}`}</span>`,
                `<strong>مقدار اعشاری روی محور:</strong> ≈ <strong>${fmtDec(dec, 3)}</strong> ✓`,
              ]);
            };
            box.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', update));
            box.querySelector('#rf-op').addEventListener('change', update);
            update();
          },
        },
      ]
    );
  }

  // 5.9) primes-sieve: Sieve of Eratosthenes (1..100) + prime factorization & GCD/LCM
  function renderPrimesSieveLab(stage, ch) {
    renderPrimeLab(stage);
  }

  // 5.10) polygons-triangles: Regular n-gon angle calculator + Pythagoras / triangle congruence checker in SVG
  function renderPolygonsTrianglesLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه چندضلعی‌ها و مثلث‌ها (${ch?.gradeLabel || ''} — ${ch?.title || ''})`,
      'زاویه داخلی و خارجی چندضلعی منتظم و قضیه فیثاغورس را با رسم زنده SVG بررسی کن.',
      [
        {
          id: 'ngon',
          icon: '⬡',
          label: 'چندضلعی منتظم (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">محاسبه‌گر زاویه‌های چندضلعی منتظم n ضلعی</h4>
              <label class="field"><span>تعداد اضلاع (n): <strong id="pg-nv">۶</strong></span><input id="pg-n" type="range" min="3" max="12" value="6" /></label>
              <div id="pg-svg" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:10px; text-align:center;" dir="ltr"></div>
              <div id="pg-steps"></div>
            `;
            const update = () => {
              const n = Number(box.querySelector('#pg-n').value);
              box.querySelector('#pg-nv').textContent = fa(n);
              const sumInt = (n - 2) * 180;
              const eachInt = sumInt / n;
              const eachExt = 360 / n;
              const diags = (n * (n - 3)) / 2;
              const pts = [];
              for (let i = 0; i < n; i++) {
                const ang = (2 * Math.PI * i) / n - Math.PI / 2;
                pts.push(`${(150 + 68 * Math.cos(ang)).toFixed(1)},${(85 + 68 * Math.sin(ang)).toFixed(1)}`);
              }
              box.querySelector('#pg-svg').innerHTML = `
                <svg viewBox="0 0 300 170" style="width:100%; max-width:320px; height:auto;">
                  <polygon points="${pts.join(' ')}" fill="rgba(79,70,229,0.13)" stroke="#4f46e5" stroke-width="2.8"/>
                  <text x="150" y="90" text-anchor="middle" font-size="13" font-weight="800" fill="#1e1b4b">${fa(n)} ضلعی منتظم</text>
                </svg>
              `;
              box.querySelector('#pg-steps').innerHTML = stepsBox('روابط زاویه و قطر', [
                `<strong>مجموع زاویه‌های داخلی:</strong> (${fa(n)} − ۲) × ۱۸۰° = <strong style="color:var(--indigo);">${fa(sumInt)}°</strong>`,
                `<strong>هر زاویه داخلی:</strong> ${fa(sumInt)}° ÷ ${fa(n)} = <strong style="color:var(--emerald);">${fmtDec(eachInt, 1)}°</strong>`,
                `<strong>هر زاویه خارجی:</strong> ۳۶۰° ÷ ${fa(n)} = <strong>${fmtDec(eachExt, 1)}°</strong> &nbsp;|&nbsp; <strong>تعداد قطرها:</strong> ${fa(diags)} ✓`,
              ]);
            };
            box.querySelector('#pg-n').addEventListener('input', update);
            update();
          },
        },
        {
          id: 'pythagoras',
          icon: '📐',
          label: 'قضیه فیثاغورس (a² + b² = c²)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">شبیه‌ساز مثلث قائم‌الزاویه و فیثاغورس</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:12px;">
                <label class="field"><span>ضلع قائم a: <strong id="py-av">۳</strong></span><input id="py-a" type="range" min="1" max="15" value="3" /></label>
                <label class="field"><span>ضلع قائم b: <strong id="py-bv">۴</strong></span><input id="py-b" type="range" min="1" max="15" value="4" /></label>
              </div>
              <div id="py-out" style="margin-top:14px;"></div>
            `;
            const update = () => {
              const a = Number(box.querySelector('#py-a').value);
              const b = Number(box.querySelector('#py-b').value);
              const c2 = a * a + b * b;
              const c = Math.sqrt(c2);
              box.querySelector('#py-av').textContent = fa(a);
              box.querySelector('#py-bv').textContent = fa(b);
              const sc = 120 / Math.max(a, b, 1);
              const w = b * sc, h = a * sc;
              box.querySelector('#py-out').innerHTML = `
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:10px; text-align:center;" dir="ltr">
                  <svg viewBox="0 0 280 165" style="width:100%; max-width:300px; height:auto;">
                    <polygon points="60,${145 - h} 60,145 ${60 + w},145" fill="rgba(16,185,129,0.14)" stroke="#059669" stroke-width="2.8"/>
                    <rect x="60" y="133" width="12" height="12" fill="none" stroke="#4f46e5" stroke-width="1.8"/>
                    <text x="42" y="${145 - h / 2}" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">a=${fa(a)}</text>
                    <text x="${60 + w / 2}" y="160" text-anchor="middle" font-size="12" font-weight="800" fill="#1e293b">b=${fa(b)}</text>
                    <text x="${74 + w / 2}" y="${138 - h / 2}" text-anchor="middle" font-size="12" font-weight="800" fill="#4f46e5">c≈${fmtDec(c, 2)}</text>
                  </svg>
                </div>
                ${stepsBox('محاسبه وتر با فیثاغورس', [
                  `<strong>رابطه:</strong> c² = a² + b² = ${fa(a)}² + ${fa(b)}² = ${fa(a * a)} + ${fa(b * b)} = <strong>${fa(c2)}</strong>`,
                  `<strong>طول وتر:</strong> c = √${fa(c2)} ≈ <strong style="color:var(--emerald);">${fmtDec(c, 3)}</strong> ✓`,
                ])}
              `;
            };
            box.querySelectorAll('input').forEach((el) => el.addEventListener('input', update));
            update();
          },
        },
      ]
    );
  }

  // 5.11) circle-angles: Interactive circle SVG with central angle, inscribed angle, arc & sector
  function renderCircleAnglesLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه دایره و زاویه‌ها (${ch?.gradeLabel || ''} — ${ch?.title || ''})`,
      'زاویه مرکزی و زاویه محاطی روبه‌رو به یک کمان را زنده مقایسه کن و طول کمان و مساحت قطاع را ببین.',
      [
        {
          id: 'circle-main',
          icon: '⭕',
          label: 'زاویه مرکزی، محاطی و قطاع (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">شبیه‌ساز زاویه مرکزی و محاطی روی دایره</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px;">
                <label class="field"><span>زاویه مرکزی (θ): <strong id="ca-tv">۸۰°</strong></span><input id="ca-t" type="range" min="20" max="170" value="80" /></label>
                <label class="field"><span>شعاع دایره (r): <strong id="ca-rv">۵</strong></span><input id="ca-r" type="range" min="1" max="15" value="5" /></label>
              </div>
              <div id="ca-svg" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:10px; text-align:center;" dir="ltr"></div>
              <div id="ca-steps"></div>
            `;
            const update = () => {
              const deg = Number(box.querySelector('#ca-t').value);
              const r = Number(box.querySelector('#ca-r').value);
              box.querySelector('#ca-tv').textContent = `${fa(deg)}°`;
              box.querySelector('#ca-rv').textContent = fa(r);
              const rad = (deg * Math.PI) / 180;
              const cx = 150, cy = 110, R = 82;
              const a1 = Math.PI / 2 - rad / 2, a2 = Math.PI / 2 + rad / 2;
              const x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
              const x2 = cx + R * Math.cos(a2), y2 = cy + R * Math.sin(a2);
              const px = cx, py = cy - R;
              const arcLen = (deg / 360) * 2 * 3.14 * r;
              const sectorArea = (deg / 360) * 3.14 * r * r;
              box.querySelector('#ca-svg').innerHTML = `
                <svg viewBox="0 0 300 220" style="width:100%; max-width:320px; height:auto;">
                  <circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff" stroke="#cbd5e1" stroke-width="2.2"/>
                  <path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="rgba(79,70,229,0.14)" stroke="#4f46e5" stroke-width="2.5"/>
                  <path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="#dc2626" stroke-width="4"/>
                  <polyline points="${x1.toFixed(1)},${y1.toFixed(1)} ${px},${py} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="#059669" stroke-width="2.5"/>
                  <circle cx="${cx}" cy="${cy}" r="4" fill="#4f46e5"/>
                  <circle cx="${px}" cy="${py}" r="4.5" fill="#059669"/>
                  <text x="${cx}" y="${cy + 26}" text-anchor="middle" font-size="12" font-weight="800" fill="#4f46e5">مرکزی = ${fa(deg)}°</text>
                  <text x="${px}" y="${py + 22}" text-anchor="middle" font-size="12" font-weight="800" fill="#059669">محاطی = ${fmtDec(deg / 2, 1)}°</text>
                </svg>
              `;
              box.querySelector('#ca-steps').innerHTML = stepsBox('روابط دایره و کمان', [
                `<strong>اندازه کمان روبه‌رو (قرمز):</strong> برابر زاویه مرکزی = <strong>${fa(deg)}°</strong>`,
                `<strong>زاویه محاطی (سبز):</strong> نصف کمان روبه‌رو = ${fa(deg)}° ÷ ۲ = <strong style="color:var(--emerald);">${fmtDec(deg / 2, 1)}°</strong>`,
                `<strong>طول کمان:</strong> ≈ <strong>${fmtDec(arcLen, 2)}</strong> &nbsp;|&nbsp; <strong>مساحت قطاع:</strong> ≈ <strong>${fmtDec(sectorArea, 2)}</strong> ✓`,
              ]);
            };
            box.querySelectorAll('input').forEach((el) => el.addEventListener('input', update));
            update();
          },
        },
      ]
    );
  }

  // 5.12) sets-venn: Interactive 2-set Venn diagram computing A ∪ B, A ∩ B, A - B, B - A and n(...)
  function renderSetsVennLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه مجموعه‌ها و نمودار ون (${ch?.gradeLabel || 'پایه نهم'} — ${ch?.title || ''})`,
      'عضوهای دو مجموعه A و B را وارد کن تا اجتماع، اشتراک، تفاضل و نمودار ون زنده محاسبه شود.',
      [
        {
          id: 'venn',
          icon: '⭕',
          label: 'نمودار ون و اعمال روی مجموعه‌ها',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">محاسبه‌گر دو مجموعه A و B</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:12px;">
                <label class="field"><span>عضوهای مجموعه A (با ویرگول)</span><input id="sv-a" type="text" value="1, 2, 3, 4, 5" dir="ltr" /></label>
                <label class="field"><span>عضوهای مجموعه B (با ویرگول)</span><input id="sv-b" type="text" value="3, 4, 5, 6, 7" dir="ltr" /></label>
              </div>
              <div id="sv-svg" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:10px; text-align:center;" dir="ltr"></div>
              <div id="sv-steps"></div>
            `;
            const parseSet = (s) => [...new Set(toLatin(s).split(/[,\s]+/).map((x) => x.trim()).filter(Boolean))];
            const fmtSet = (arr) => (arr.length ? `{ ${arr.map(fa).join(' , ')} }` : '∅ (تهی)');
            const update = () => {
              const A = parseSet(box.querySelector('#sv-a').value);
              const B = parseSet(box.querySelector('#sv-b').value);
              const setA = new Set(A), setB = new Set(B);
              const inter = A.filter((x) => setB.has(x));
              const onlyA = A.filter((x) => !setB.has(x));
              const onlyB = B.filter((x) => !setA.has(x));
              const union = [...new Set([...A, ...B])];
              box.querySelector('#sv-svg').innerHTML = `
                <svg viewBox="0 0 340 175" style="width:100%; max-width:380px; height:auto;">
                  <circle cx="128" cy="92" r="64" fill="rgba(79,70,229,0.16)" stroke="#4f46e5" stroke-width="2.5"/>
                  <circle cx="212" cy="92" r="64" fill="rgba(16,185,129,0.16)" stroke="#059669" stroke-width="2.5"/>
                  <text x="95" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="#4f46e5">A (${fa(A.length)})</text>
                  <text x="245" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="#059669">B (${fa(B.length)})</text>
                  <text x="96" y="96" text-anchor="middle" font-size="11" font-weight="700" fill="#1e1b4b">${onlyA.slice(0, 5).map(fa).join(',') || '—'}</text>
                  <text x="170" y="96" text-anchor="middle" font-size="11" font-weight="800" fill="#b45309">${inter.slice(0, 5).map(fa).join(',') || '∅'}</text>
                  <text x="244" y="96" text-anchor="middle" font-size="11" font-weight="700" fill="#065f46">${onlyB.slice(0, 5).map(fa).join(',') || '—'}</text>
                </svg>
              `;
              box.querySelector('#sv-steps').innerHTML = stepsBox('نتایج اعمال روی مجموعه‌ها', [
                `<strong>اجتماع (A ∪ B):</strong> <span dir="ltr">${fmtSet(union)}</span> &nbsp; ← n(A ∪ B) = <strong>${fa(union.length)}</strong>`,
                `<strong>اشتراک (A ∩ B):</strong> <span dir="ltr">${fmtSet(inter)}</span> &nbsp; ← n(A ∩ B) = <strong>${fa(inter.length)}</strong>`,
                `<strong>تفاضل A − B:</strong> <span dir="ltr">${fmtSet(onlyA)}</span> &nbsp;|&nbsp; <strong>تفاضل B − A:</strong> <span dir="ltr">${fmtSet(onlyB)}</span>`,
                `<strong>تعداد زیرمجموعه‌های A:</strong> 2${toSup(A.length)} = <strong style="color:var(--emerald);">${fa(Math.pow(2, Math.min(A.length, 15)))}</strong> ✓`,
              ]);
            };
            box.querySelectorAll('input').forEach((el) => el.addEventListener('input', update));
            update();
          },
        },
      ]
    );
  }

  // 5.13) linear-graph: Interactive SVG coordinate plane graphing y = mx + b
  function renderLinearGraphLab(stage, ch) {
    renderTabs(
      stage,
      `آزمایشگاه خط و معادله خطی (${ch?.gradeLabel || 'پایه نهم'} — ${ch?.title || ''})`,
      'شیب (m) و عرض از مبدأ (b) خط y = mx + b را تغییر بده تا نمودار و محل برخورد با محورها زنده رسم شود.',
      [
        {
          id: 'line-plot',
          icon: '📈',
          label: 'رسم زنده خط y = mx + b (SVG)',
          render(box) {
            box.innerHTML = `
              <h4 style="margin:0 0 6px;">دستگاه مختصات و نمودار خط راست</h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px;">
                <label class="field"><span>شیب خط (m): <strong id="lg-mv">۲</strong></span><input id="lg-m" type="range" min="-5" max="5" step="0.5" value="2" /></label>
                <label class="field"><span>عرض از مبدأ (b): <strong id="lg-bv">−۱</strong></span><input id="lg-b" type="range" min="-5" max="5" step="0.5" value="-1" /></label>
              </div>
              <div id="lg-svg" style="margin-top:14px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:14px; padding:10px; text-align:center;" dir="ltr"></div>
              <div id="lg-steps"></div>
            `;
            const update = () => {
              const m = Number(box.querySelector('#lg-m').value);
              const b = Number(box.querySelector('#lg-b').value);
              box.querySelector('#lg-mv').textContent = fmtDec(m, 1);
              box.querySelector('#lg-bv').textContent = fmtDec(b, 1);
              const cx = 160, cy = 160, step = 22;
              const px = (x) => cx + x * step;
              const py = (y) => cy - y * step;
              let grid = '';
              for (let i = -6; i <= 6; i++) {
                grid += `<line x1="${px(i)}" y1="${py(6)}" x2="${px(i)}" y2="${py(-6)}" stroke="${i === 0 ? '#334155' : '#e2e8f0'}" stroke-width="${i === 0 ? 2 : 1}"/>`;
                grid += `<line x1="${px(-6)}" y1="${py(i)}" x2="${px(6)}" y2="${py(i)}" stroke="${i === 0 ? '#334155' : '#e2e8f0'}" stroke-width="${i === 0 ? 2 : 1}"/>`;
              }
              const x1 = -6, y1 = m * x1 + b, x2 = 6, y2 = m * x2 + b;
              const xInt = m !== 0 ? -b / m : null;
              const eq = `y = ${m === 0 ? '' : `${fmtDec(m, 1)}x `}${b === 0 && m !== 0 ? '' : b >= 0 && m !== 0 ? `+ ${fmtDec(b, 1)}` : fmtDec(b, 1)}`;
              box.querySelector('#lg-svg').innerHTML = `
                <svg viewBox="0 0 320 320" style="width:100%; max-width:330px; height:auto;">
                  <clipPath id="lgClip"><rect x="${px(-6)}" y="${py(6)}" width="${12 * step}" height="${12 * step}"/></clipPath>
                  ${grid}
                  <line x1="${px(x1)}" y1="${py(y1)}" x2="${px(x2)}" y2="${py(y2)}" stroke="#4f46e5" stroke-width="3.2" clip-path="url(#lgClip)"/>
                  <circle cx="${px(0)}" cy="${py(b)}" r="5" fill="#059669"/>
                  ${xInt !== null && Math.abs(xInt) <= 6 ? `<circle cx="${px(xInt)}" cy="${py(0)}" r="5" fill="#dc2626"/>` : ''}
                </svg>
              `;
              box.querySelector('#lg-steps').innerHTML = stepsBox('مشخصات خط راست', [
                `<strong>معادله خط:</strong> <span dir="ltr" style="font-weight:800; color:var(--indigo);">${eq}</span>`,
                `<strong>برخورد با محور y (عرض از مبدأ، نقطه سبز):</strong> (۰ , ${fmtDec(b, 1)})`,
                `<strong>برخورد با محور x (طول از مبدأ، نقطه قرمز):</strong> ${xInt !== null ? `(${fmtDec(xInt, 2)} , ۰)` : 'ندارد (خط افقی و موازی محور x است)'} ✓`,
              ]);
            };
            box.querySelectorAll('input').forEach((el) => el.addEventListener('input', update));
            update();
          },
        },
      ]
    );
  }

  window.MadarLabs = {
    render(stage, ch) {
      if (!ch) return renderGeometryLab(stage);
      if (ch.labType === 'prime-lab' || ch.key === 'g7-ch5') return renderPrimeLab(stage);
      if (ch.labType === 'algebra-lab' || ch.key === 'g8-ch4') return renderAlgebraLab(stage);
      if (ch.labType === 'power-lab' || ch.key === 'g9-ch4') return renderPowerLab(stage);
      if (ch.labType === 'geometry-lab' || ch.key === 'g7-ch4') return renderGeometryLab(stage);
      switch (ch.labType) {
        case 'problem-solving': return renderProblemSolvingLab(stage, ch);
        case 'integers-line': return renderIntegersLineLab(stage, ch);
        case 'algebra-balance': return renderAlgebraBalanceLab(stage, ch);
        case 'volume-surface': return renderVolumeSurfaceLab(stage, ch);
        case 'powers-roots': return renderPowersRootsLab(stage, ch);
        case 'vectors-coords': return renderVectorsCoordsLab(stage, ch);
        case 'stats-prob': return renderStatsProbLab(stage, ch);
        case 'rationals-fractions': return renderRationalsFractionsLab(stage, ch);
        case 'primes-sieve': return renderPrimesSieveLab(stage, ch);
        case 'polygons-triangles': return renderPolygonsTrianglesLab(stage, ch);
        case 'circle-angles': return renderCircleAnglesLab(stage, ch);
        case 'sets-venn': return renderSetsVennLab(stage, ch);
        case 'linear-graph': return renderLinearGraphLab(stage, ch);
        default: return renderGeometryLab(stage);
      }
    },
  };
})();
