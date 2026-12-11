'use strict';

(function () {
  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const OPT_LETTERS = ['الف', 'ب', 'ج', 'د'];

  function fa(val) {
    return String(val ?? '').replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
  }

  function toLatinDigits(str) {
    return String(str ?? '')
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hasPersian(str) {
    return /[\u0600-\u06FF]/.test(String(str || ''));
  }

  function statusFallbackPersian(status) {
    if (status === 400) return 'اطلاعات واردشده معتبر نیست. لطفاً ورودی‌ها را بررسی کنید.';
    if (status === 401) return 'اطلاعات ورود نادرست است یا نشست شما منقضی شده است.';
    if (status === 403) return 'شما اجازه دسترسی به این بخش را ندارید.';
    if (status === 404) return 'اطلاعات مورد نظر یافت نشد.';
    if (status === 413) return 'حجم فایل انتخابی بیش از حد مجاز است. لطفاً تصویر کوچک‌تری انتخاب کنید.';
    if (status === 429) return 'تعداد درخواست‌ها زیاد است. لطفاً کمی صبر کرده و دوباره تلاش کنید.';
    if (status >= 500) return 'خطای موقت در سرور رخ داد. لطفاً لحظاتی دیگر دوباره تلاش کنید.';
    return 'خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.';
  }

  function translateErrorToPersian(err, status) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return 'اتصال اینترنت شما قطع است. لطفاً پس از برقراری اینترنت دوباره تلاش کنید.';
    }
    const raw = typeof err === 'string' ? err : (err && err.message) ? String(err.message) : '';
    const code = status || (err && err.status) || 0;
    if (err && err.name === 'AbortError') {
      return 'پاسخ سرور بیش از حد طول کشید. لطفاً اتصال اینترنت خود را بررسی کرده و دوباره تلاش کنید.';
    }
    if (/failed to fetch|networkerror|load failed|network request failed|fetch|cors|err_network/i.test(raw)) {
      return 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کرده و دوباره تلاش کنید.';
    }
    if (/unexpected token|json|syntaxerror/i.test(raw)) {
      return 'پاسخ دریافتی از سرور معتبر نبود. لطفاً صفحه را یک‌بار تازه‌سازی کنید.';
    }
    if (raw && hasPersian(raw)) {
      return raw;
    }
    return statusFallbackPersian(code);
  }

  async function api(url, opts = {}) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutMs = opts.timeoutMs || 25000;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const { timeoutMs: _ignored, ...fetchOpts } = opts;

    let res;
    try {
      res = await fetch(url, {
        credentials: 'same-origin',
        signal: controller ? controller.signal : undefined,
        headers: fetchOpts.body && !(fetchOpts.body instanceof FormData)
          ? { 'Content-Type': 'application/json', ...(fetchOpts.headers || {}) }
          : (fetchOpts.headers || {}),
        ...fetchOpts,
      });
    } catch (networkErr) {
      if (timer) clearTimeout(timer);
      const err = new Error(translateErrorToPersian(networkErr));
      err.isNetwork = true;
      throw err;
    }
    if (timer) clearTimeout(timer);

    let data = {};
    try {
      const text = await res.text();
      if (text) {
        data = JSON.parse(text);
      }
    } catch (parseErr) {
      if (!res.ok) {
        const err = new Error(statusFallbackPersian(res.status));
        err.status = res.status;
        throw err;
      }
      const err = new Error(translateErrorToPersian(parseErr, res.status));
      err.status = res.status;
      throw err;
    }

    if (!res.ok) {
      const msg = data && data.error && hasPersian(data.error)
        ? data.error
        : statusFallbackPersian(res.status);
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  // ==================== IN-APP PERSIAN TOAST & CONFIRM MODAL ====================
  const TOAST_ICONS = {
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
  };

  function showToast(message, type = 'info', duration = 3800) {
    const container = document.getElementById('madar-toast-container');
    if (!container) return;
    const safeMsg = hasPersian(message) ? String(message) : translateErrorToPersian(message);
    const tone = TOAST_ICONS[type] ? type : 'info';

    while (container.children.length >= 3) {
      container.firstElementChild.remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${tone}`;
    toast.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    toast.innerHTML = `
      <span class="toast-icon" aria-hidden="true">${TOAST_ICONS[tone]}</span>
      <span class="toast-text">${esc(safeMsg)}</span>
      <button type="button" class="toast-close" aria-label="بستن اعلان">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
      </button>
    `;

    const dismiss = () => {
      if (toast._dismissed) return;
      toast._dismissed = true;
      clearTimeout(toast._timer);
      toast.classList.add('toast-leaving');
      setTimeout(() => toast.remove(), 220);
    };

    toast.querySelector('.toast-close').addEventListener('click', dismiss);
    container.appendChild(toast);
    toast._timer = setTimeout(dismiss, duration);
  }

  let activeConfirmResolver = null;

  function dismissConfirmIfOpen() {
    if (activeConfirmResolver) {
      activeConfirmResolver(false);
    }
  }

  function showConfirm({
    title = 'تأیید عملیات',
    message = '',
    confirmText = 'تأیید',
    cancelText = 'انصراف',
    tone = 'emerald',
  } = {}) {
    const overlay = document.getElementById('madar-confirm-modal');
    if (!overlay) return Promise.resolve(false);
    if (activeConfirmResolver) activeConfirmResolver(false);

    const titleEl = document.getElementById('confirm-modal-title');
    const descEl = document.getElementById('confirm-modal-desc');
    const okBtn = document.getElementById('confirm-modal-ok');
    const cancelBtn = document.getElementById('confirm-modal-cancel');
    const iconEl = document.getElementById('confirm-modal-icon');

    titleEl.textContent = title;
    descEl.textContent = message;
    okBtn.textContent = confirmText;
    cancelBtn.textContent = cancelText;

    okBtn.className = `btn ${tone === 'danger' ? 'btn-danger' : tone === 'indigo' ? 'btn-primary' : 'btn-emerald'}`;
    iconEl.className = `modal-icon ${tone === 'danger' ? 'tone-danger' : tone === 'indigo' ? 'tone-indigo' : ''}`;

    overlay.classList.remove('hidden');
    const prevFocus = document.activeElement;
    okBtn.focus();

    return new Promise((resolve) => {
      const cleanup = (result) => {
        overlay.classList.add('hidden');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        overlay.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        activeConfirmResolver = null;
        if (prevFocus && typeof prevFocus.focus === 'function') {
          try { prevFocus.focus(); } catch {}
        }
        resolve(result);
      };
      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onBackdrop = (ev) => { if (ev.target === overlay) cleanup(false); };
      const onKey = (ev) => { if (ev.key === 'Escape') cleanup(false); };

      activeConfirmResolver = cleanup;
      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      overlay.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);
    });
  }

  function setButtonLoading(btn, isLoading, loadingText) {
    if (!btn) return;
    if (isLoading) {
      if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
      btn.disabled = true;
      btn.classList.add('btn-loading');
      btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${esc(loadingText || 'در حال انجام...')}</span>`;
    } else {
      btn.disabled = false;
      btn.classList.remove('btn-loading');
      if (btn.dataset.origHtml) {
        btn.innerHTML = btn.dataset.origHtml;
        delete btn.dataset.origHtml;
      }
    }
  }

  // Built-in Grade 7 Ch.4 summary chapter (for the bright Lesson Hub alongside Ch.5, G8 Ch.4, G9 Ch.4)
  const G7_CH4_CHAPTER = {
    key: 'g7-ch4',
    grade: 7,
    gradeLabel: 'پایه هفتم',
    chapterNum: 4,
    title: 'فصل ۴: هندسه و استدلال',
    subtitle: 'ریاضی هفتم — صفحات ۴۱ تا ۵۴ (پاره‌خط، نامساوی مثلث، زاویه‌ها، تبدیلات و هم‌نهشتی)',
    accent: 'sky',
    labType: 'geometry-lab',
    videos: [
      { uid: 'k54mmop', title: 'آموزش کامل ریاضی هفتم فصل ۴ | هندسه و استدلال (جدید)', duration: '۱:۱۳:۳۳', tag: 'کل فصل ۴ • آموزش‌آباد' },
      { uid: 'ptp6eab', title: 'با کدام سه عدد می‌توان مثلث رسم کرد (نامساوی مثلث)', duration: '۰۲:۱۵', tag: 'درس ۱ • آموزش‌آباد' },
      { uid: 'tqs4x38', title: 'زاویه بین عقربه ساعت‌شمار و دقیقه‌شمار', duration: '۰۵:۰۸', tag: 'درس ۲ • آموزش‌آباد' },
      { uid: 'vxwjjd7', title: 'روابط بین زاویه‌ها', duration: '۰۳:۳۴', tag: 'درس ۲ • آموزش‌آباد' },
      { uid: 'kgohciw', title: 'مفهوم متمم و مکمل', duration: '۰۱:۳۶', tag: 'درس ۲ • آموزش‌آباد' },
      { uid: 'ccd3v5y', title: 'شکل مقعر، محدب و منتظم', duration: '۰۳:۱۵', tag: 'درس ۲ • آموزش‌آباد' },
    ],
    lessons: [
      {
        id: 'l1',
        num: 'درس ۱',
        title: 'روابط بین پاره‌خط‌ها و نامساوی مثلث',
        summary: 'محاسبه تعداد پاره‌خط‌ها، نقطه وسط و شرط تشکیل مثلث (نامساوی مثلث).',
        goldenRule: 'شرط تشکیل مثلث: در هر مثلث، مجموع طول هر دو ضلع باید اکیداً بزرگ‌تر از ضلع سوم باشد! برای بررسی سریع کافی است مجموع دو ضلع کوتاه‌تر را با بزرگ‌ترین ضلع مقایسه کنید.',
        keyPoints: [
          'تعداد پاره‌خط‌های ساخته‌شده از n نقطه روی یک خط راست برابر n(n-1)/2 است.',
          'تعداد نیم‌خط‌های ساخته‌شده از n نقطه روی یک خط راست برابر 2n است.',
          'کوتاه‌ترین مسیر بین دو نقطه، پاره‌خط وصل‌کننده آن دو نقطه است.'
        ],
        examples: [
          {
            q: 'آیا با سه پاره‌خط به طول‌های ۴، ۵ و ۹ سانتی‌متر می‌توان مثلث ساخت؟',
            steps: [
              'دو ضلع کوتاه‌تر ۴ و ۵ هستند.',
              'مجموع دو ضلع کوتاه‌تر: ۴ + ۵ = ۹',
              'چون ۹ بزرگ‌تر از ۹ نیست (مساوی است)، مثلث تشکیل نمی‌شود و سه نقطه روی یک خط قرار می‌گیرند ✗'
            ]
          }
        ],
        traps: [
          'اگر مجموع دو ضلع کوتاه‌تر برابر ضلع سوم شد، مثلث ساخته نمی‌شود! حتماً باید «بزرگ‌تر» باشد.'
        ]
      },
      {
        id: 'l2',
        num: 'درس ۲',
        title: 'روابط بین زاویه‌ها و زاویه عقربه‌های ساعت',
        summary: 'زاویه‌های متمم، مکمل، متقابل به رأس، نیمساز و فرمول زاویه ساعت.',
        goldenRule: 'دو زاویه متمم مجموعشان ۹۰° و دو زاویه مکمل مجموعشان ۱۸۰° است. دو زاویه متقابل به رأس همیشه با هم برابرند.',
        keyPoints: [
          'نیمساز، زاویه را به دو قسمت مساوی تقسیم می‌کند.',
          'مجموع زوایای داخلی مثلث ۱۸۰° و مجموع زوایای داخلی n ضلعی برابر (n-2)×180° است.',
          'زاویه بین عقربه‌های ساعت و دقیقه‌شمار در ساعت h:m برابر |30h - 5.5m| است (اگر از ۱۸۰° بیشتر شد از ۳۶۰° کم می‌کنیم).'
        ],
        examples: [
          {
            q: 'زاویه بین دو عقربه ساعت در ساعت ۳:۲۰ چقدر است؟',
            steps: [
              'h = 3 و m = 20',
              '|30×3 - 5.5×20| = |90 - 110| = |-20| = 20 درجه ✓'
            ]
          }
        ],
        traps: [
          'فراموش نکنید عقربه ساعت‌شمار هم با گذشت دقیقه کمی جلو می‌رود (هر دقیقه ۰/۵ درجه)!'
        ]
      },
      {
        id: 'l3',
        num: 'درس ۳',
        title: 'تبدیلات هندسی (انتقال، تقارن، دوران)',
        summary: 'شناخت ویژگی‌های انتقال، تقارن محوری، تقارن مرکزی و دوران.',
        goldenRule: 'در هر سه تبدیل انتقال، تقارن و دوران، اندازه اضلاع و زاویه‌های شکل کاملاً حفظ می‌شود و شکل تصویر با شکل اصلی هم‌نهشت است.',
        keyPoints: [
          'انتقال با یک بردار (جهت و اندازه) مشخص می‌شود و جهت شکل عوض نمی‌شود.',
          'تقارن مرکزی نسبت به یک نقطه دقیقاً معادل ۱۸۰° دوران حول آن نقطه است.',
          'مربع ۴ محور تقارن، مستطیل ۲ محور تقارن و مثلث متساوی‌الاضلاع ۳ محور تقارن دارد.'
        ],
        examples: [
          {
            q: 'مختصات نقطه A(2, -3) پس از انتقال با بردار (4, 5) چیست؟',
            steps: [
              'طول جدید: 2 + 4 = 6',
              'عرض جدید: -3 + 5 = 2',
              'پاسخ: A\'(6, 2) ✓'
            ]
          }
        ],
        traps: [
          'متوازی‌الاضلاع (عمومی) محور تقارن ندارد ولی مرکز تقارن دارد!'
        ]
      },
      {
        id: 'l4',
        num: 'درس ۴',
        title: 'شکل‌های هم‌نهشت (مساوی)',
        summary: 'اجزای متناظر در شکل‌های هم‌نهشت و سه حالت هم‌نهشتی مثلث‌ها.',
        goldenRule: 'دو مثلث هم‌نهشت‌اند اگر: ۱) سه ضلع برابر (ض‌ض‌ض) ۲) دو ضلع و زاویه بین آن‌ها برابر (ض‌ز‌ض) ۳) دو زاویه و ضلع بین آن‌ها برابر (ز‌ض‌ز) باشد.',
        keyPoints: [
          'نماد هم‌نهشتی ≅ است و ترتیب نوشتن رئوس بسیار مهم است.',
          'در مثلث‌های هم‌نهشت، اضلاع متناظر برابر و زاویه‌های متناظر برابرند.',
          'حالت ز‌ز‌ز (فقط سه زاویه برابر) برای هم‌نهشتی کافی نیست!'
        ],
        examples: [
          {
            q: 'اگر ΔABC ≅ ΔDEF باشد و AB = 6 و ∠C = 50°، اندازه DE و ∠F چقدر است؟',
            steps: [
              'طبق ترتیب رئوس: A↔D ، B↔E ، C↔F',
              'پس DE = AB = 6 و ∠F = ∠C = 50° ✓'
            ]
          }
        ],
        traps: [
          'در حالت ض‌ز‌ض حتماً زاویه باید «بین» دو ضلع باشد!'
        ]
      }
    ],
    openPractice: [
      { id: 'p1', cat: 'l1', prompt: 'با کدام سه پاره‌خط می‌توان مثلث ساخت؟', options: ['۳، ۴، ۷', '۲، ۵، ۸', '۴، ۵، ۸', '۱، ۲، ۴'], correct: 2, solution: '۴ + ۵ = ۹ > ۸، پس فقط گزینه ۴، ۵ و ۸ مثلث می‌سازد.' },
      { id: 'p2', cat: 'l1', prompt: 'با ۵ نقطه روی یک خط راست چند پاره‌خط ساخته می‌شود؟', options: ['۵', '۱۰', '۱۵', '۲۰'], correct: 1, solution: '5×4 ÷ 2 = 10 پاره‌خط.' },
      { id: 'p3', cat: 'l2', prompt: 'مکمل زاویه ۶۵ درجه کدام است؟', options: ['۲۵ درجه', '۱۱۵ درجه', '۱۲۵ درجه', '۳۵ درجه'], correct: 1, solution: '۱۸۰ - ۶۵ = ۱۱۵ درجه.' },
      { id: 'p4', cat: 'l2', prompt: 'مجموع زوایای داخلی یک پنج‌ضلعی چند درجه است؟', options: ['۳۶۰', '۵۴۰', '۷۲۰', '۱۸۰'], correct: 1, solution: '(5 - 2) × 180 = 540 درجه.' },
      { id: 'p5', cat: 'l2', prompt: 'زاویه بین عقربه‌های ساعت در ساعت ۴:۰۰ چند درجه است؟', options: ['۹۰ درجه', '۱۲۰ درجه', '۱۵۰ درجه', '۱۰۰ درجه'], correct: 1, solution: '۴ × ۳۰ = ۱۲۰ درجه.' },
      { id: 'p6', cat: 'l3', prompt: 'تقارن مرکزی نسبت به یک نقطه معادل چند درجه دوران است؟', options: ['۹۰ درجه', '۱۸۰ درجه', '۲۷۰ درجه', '۳۶۰ درجه'], correct: 1, solution: 'تقارن مرکزی دقیقاً معادل ۱۸۰ درجه دوران است.' },
      { id: 'p7', cat: 'l3', prompt: 'مستطیل چند محور تقارن دارد؟', options: ['۱', '۲', '۴', '۰'], correct: 1, solution: 'مستطیل ۲ محور تقارن (عمودمنصف اضلاع) دارد.' },
      { id: 'p8', cat: 'l4', prompt: 'کدام حالت برای هم‌نهشتی دو مثلث کافی نیست؟', options: ['ض‌ض‌ض', 'ض‌ز‌ض', 'ز‌ض‌ز', 'ز‌ز‌ز'], correct: 3, solution: 'سه زاویه برابر (ز‌ز‌ز) فقط تشابه می‌دهد نه هم‌نهشتی.' }
    ],
    descriptivePractice: [
      { id: 'd1', level: 'ساده', prompt: 'با ذکر دلیل توضیح دهید آیا با سه پاره‌خط به طول‌های ۵، ۷ و ۱۲ سانتی‌متر می‌توان مثلث رسم کرد یا نه؟', solution: 'خیر؛ مجموع دو ضلع کوتاه‌تر ۵ + ۷ = ۱۲ است که برابر ضلع سوم (۱۲) است و اکیداً بزرگ‌تر از آن نیست.' },
      { id: 'd2', level: 'متوسط', prompt: 'روی یک خط راست ۶ نقطه متمایز قرار دارد. تعداد کل پاره‌خط‌ها و نیم‌خط‌هایی که با این نقاط ساخته می‌شود را حساب کنید.', solution: 'تعداد پاره‌خط‌ها = 6×5 ÷ 2 = ۱۵ پاره‌خط. تعداد نیم‌خط‌ها = 2×6 = ۱۲ نیم‌خط.' },
      { id: 'd3', level: 'متوسط', prompt: 'زاویه بین عقربه‌های ساعت‌شمار و دقیقه‌شمار در ساعت ۳:۳۰ چند درجه است؟', solution: '|30×3 - 5.5×30| = |90 - 165| = ۷۵ درجه.' },
      { id: 'd4', level: 'امتحانی', prompt: 'مجموع زوایای داخلی یک هفت‌ضلعی را با فرمول حساب کنید.', solution: '(7 - 2) × 180 = 5 × 180 = ۹۰۰ درجه.' },
      { id: 'd5', level: 'متوسط', prompt: 'مختصات نقطه A(-3, 4) پس از انتقال با بردار (5, -2) و سپس قرینه نسبت به مبدأ مختصات چیست؟', solution: 'پس از انتقال: A\'(2, 2). قرینه نسبت به مبدأ (۱۸۰° دوران): A\"(-2, -2).' },
      { id: 'd6', level: 'امتحانی', prompt: 'اگر دو مثلث ΔABC و ΔDEF هم‌نهشت باشند (ΔABC ≅ ΔDEF) و AB = 8، ∠B = 60° و ∠F = 40° باشد، اندازه DE و ∠A را بیابید.', solution: 'چون رئوس متناظرند: DE = AB = 8 و ∠C = ∠F = 40°. مجموع زوایای مثلث ۱۸۰° است ← ∠A = 180 - (60 + 40) = ۸۰°.' }
    ]
  };

  // ==================== APP STATE ====================
  const state = {
    view: 'home',
    profile: null,
    teacher: null,
    isTeacherLoggedIn: false,
    chapters: {},
    activeSubject: 'math',
    activeChapterKey: 'g6-math-ch1',
    activeStepId: 'l1', // l1..l4 | lab | practice
    practiceLocalAnswers: {}, // { `${chapterKey}:${qid}`: selectedIdx }
    practiceCounts: {},
    practiceCache: {},
    practiceFilter: 'all',
    practiceLessonFilter: 'all',
    practiceLevelFilter: 'all',
    practiceStyleFilter: 'all',
    practicePage: 1,
    openDescSolutions: new Set(),
    ws: null, // active workspace data
    swInterval: null,
    swSeconds: 0,
  };

  function isAuthenticated() {
    return Boolean(state.profile || state.isTeacherLoggedIn);
  }

  function getChapterSubject(ch) {
    return (ch && ch.subject) ? ch.subject : 'math';
  }

  // ==================== DOM & HISTORY HELPERS ====================
  const $ = (id) => document.getElementById(id);

  function buildHistorySnapshot() {
    const inWorkspace = !$('exercise-workspace').classList.contains('hidden');
    const activePtabBtn = $('profile-tabs') && $('profile-tabs').querySelector('.pill-tab.active');
    const ptab = activePtabBtn ? activePtabBtn.dataset.ptab : 'exercises';
    return {
      madar: true,
      view: state.view,
      ptab,
      inWorkspace,
      chapterKey: state.activeChapterKey,
      stepId: state.activeStepId,
    };
  }

  function snapshotHash(snap) {
    if (snap.view === 'lesson-hub') return `#lessons/${snap.chapterKey}/${snap.stepId}`;
    if (snap.view === 'profile' && snap.inWorkspace) return '#workspace';
    if (snap.view === 'profile' && snap.ptab === 'study') return '#profile/study';
    return `#${snap.view}`;
  }

  function pushNavHistory(replace = false) {
    try {
      const snap = buildHistorySnapshot();
      const hash = snapshotHash(snap);
      if (replace) {
        window.history.replaceState(snap, '', hash);
      } else {
        const cur = window.history.state;
        if (cur && cur.madar && snapshotHash(cur) === hash) return;
        window.history.pushState(snap, '', hash);
      }
    } catch {}
  }

  function setProfileTab(tab, { push = true } = {}) {
    $('profile-tabs').querySelectorAll('.pill-tab').forEach((b) => b.classList.toggle('active', b.dataset.ptab === tab));
    $('ptab-exercises').classList.toggle('hidden', tab !== 'exercises');
    $('ptab-study').classList.toggle('hidden', tab !== 'study');
    if (push) pushNavHistory(false);
  }

  function closeExerciseWorkspace({ push = false } = {}) {
    $('exercise-workspace').classList.add('hidden');
    $('pf-sessions-list').classList.remove('hidden');
    if (push) pushNavHistory(false);
  }

  function showView(viewName, { push = true, replace = false } = {}) {
    state.view = viewName;
    ['home-view', 'login-view', 'profile-view', 'lesson-hub-view'].forEach((id) => {
      $(id).classList.toggle('hidden', id !== `${viewName}-view`);
    });
    if (viewName === 'profile' && state.profile) {
      pollLiveClassBanner();
    }
    if (viewName !== 'profile') {
      closeExerciseWorkspace({ push: false });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    updateTopbar();
    if (replace) pushNavHistory(true);
    else if (push) pushNavHistory(false);
  }

  window.addEventListener('popstate', (ev) => {
    dismissConfirmIfOpen();
    const snap = ev.state;
    if (!snap || !snap.madar) {
      // Never accidentally leave the app on first back press from a sub-view
      const fallback = state.profile ? 'profile' : 'home';
      if (state.view !== fallback || !$('exercise-workspace').classList.contains('hidden')) {
        closeExerciseWorkspace({ push: false });
        showView(fallback, { push: false, replace: true });
      }
      return;
    }

    const targetView = snap.view === 'profile' && !state.profile ? 'home' : snap.view;
    showView(targetView, { push: false });

    if (targetView === 'profile') {
      setProfileTab(snap.ptab || 'exercises', { push: false });
      if (snap.inWorkspace && state.ws) {
        $('pf-sessions-list').classList.add('hidden');
        $('exercise-workspace').classList.remove('hidden');
      } else {
        closeExerciseWorkspace({ push: false });
      }
    } else if (targetView === 'lesson-hub') {
      if (snap.chapterKey && state.chapters[snap.chapterKey]) {
        state.activeChapterKey = snap.chapterKey;
      }
      if (snap.stepId) state.activeStepId = snap.stepId;
      renderLessonHub();
    }
  });

  function updateTopbar() {
    const btn = $('nav-profile-btn');
    const teacherBtn = $('nav-teacher-btn');
    if (state.profile) {
      if (state.profile.is_preview) {
        btn.textContent = 'پروفایل پیش‌نمایش';
        if (teacherBtn) {
          teacherBtn.classList.remove('hidden');
          teacherBtn.textContent = 'بازگشت به پنل معلم';
        }
      } else {
        btn.textContent = `پروفایل ${state.profile.account.full_name.split(' ')[0]}`;
        if (teacherBtn) teacherBtn.classList.add('hidden');
      }
    } else if (state.isTeacherLoggedIn) {
      btn.textContent = 'ورود دانش‌آموز';
      if (teacherBtn) {
        teacherBtn.classList.remove('hidden');
        const tFirst = (state.teacher && state.teacher.full_name) ? state.teacher.full_name.split(' ')[0] : 'فعال';
        teacherBtn.textContent = `پنل معلم (${tFirst})`;
      }
    } else {
      btn.textContent = 'ورود دانش‌آموز';
      if (teacherBtn) {
        teacherBtn.classList.remove('hidden');
        teacherBtn.textContent = 'پنل معلم';
      }
    }
  }

  // ==================== PROFILE & REWARDS RENDER ====================
  function renderProfile() {
    const p = state.profile;
    if (!p) return;
    const acc = p.account;
    const rw = p.rewards;
    const st = p.study_stats;

    $('pf-avatar').textContent = (acc.full_name || 'د').trim().charAt(0);
    $('pf-school-name').textContent = acc.school_name;
    $('pf-full-name').textContent = acc.full_name;
    $('pf-grade-chip').textContent = `پایه ${fa(acc.grade)}`;
    $('pf-class-chip').textContent = `کلاس ${fa(acc.class_code)}`;

    // Rewards
    const bonusStr = rw.bonus_grade > 0 ? `+${fa(rw.bonus_grade.toString().replace('.', '/'))}` : '۰';
    $('pf-bonus-grade').textContent = bonusStr;
    $('pf-reward-fill').style.width = `${(rw.progress_in_step / 10) * 100}%`;
    $('pf-reward-step-text').textContent = `${fa(rw.progress_in_step)} از ۱۰ تمرین درست تا +۰/۲۵ نمره بعدی (${fa(rw.remaining_for_next)} تمرین مانده)`;
    $('pf-total-correct-text').textContent = `مجموع تمرین درست: ${fa(rw.total_correct)}`;

    const badgesEl = $('pf-badges-row');
    if (rw.badges && rw.badges.length > 0) {
      badgesEl.innerHTML = rw.badges
        .map((b) => `<span class="award-badge" title="${esc(b.desc)}">${b.icon} ${esc(b.title)}</span>`)
        .join('');
    } else {
      badgesEl.innerHTML = `<span class="award-badge">اولین تمرین درست را حل کنید تا اولین نشان تشویقی باز شود</span>`;
    }

    // Sessions list
    renderProfileSessions();

    // Study stats & Leaderboard
    renderStudyAndLeaderboard();
  }

  function renderProfileSessions() {
    const listEl = $('pf-sessions-list');
    const sessions = (state.profile && state.profile.sessions) || [];
    if (!sessions.length) {
      listEl.innerHTML = `<div class="card"><p>در حال حاضر تمرین کلاسی فعالی برای کلاس شما ثبت نشده است.</p></div>`;
      return;
    }

    listEl.innerHTML = sessions.map((s) => {
      const isSubmitted = Boolean(s.submitted_at);
      const statusChip = isSubmitted
        ? `<span class="chip chip-emerald">ارسال‌شده ✓</span>`
        : s.entered_at
          ? `<span class="chip chip-amber">در حال انجام (${fa(s.answered_count)} از ${fa(s.total_questions)})</span>`
          : `<span class="chip chip-indigo">جدید • آماده شروع</span>`;

      const scoreChip = isSubmitted
        ? `<span class="chip chip-slate">تستی: ${fa(s.mcq_correct)} از ${fa(s.mcq_total)}</span>`
        : '';

      const descScoreChip = s.descriptive_score !== null && s.descriptive_score !== undefined
        ? `<span class="chip chip-emerald">نمره معلم: ${fa(s.descriptive_score)} از ${fa(s.descriptive_max)}</span>`
        : '';

      return `
        <div class="card session-card">
          <div class="session-meta-row">
            ${statusChip}
            ${scoreChip}
            ${descScoreChip}
          </div>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.description || '')}</p>
          <div class="session-card-action">
            <button type="button" class="btn ${isSubmitted ? 'btn-outline' : 'btn-primary'} btn-block open-session-btn" data-sid="${s.id}">
              ${isSubmitted ? 'مشاهده کارنامه و پاسخنامه ←' : s.entered_at ? 'ادامه حل تمرین ←' : 'شروع تمرین اختصاصی ←'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.open-session-btn').forEach((btn) => {
      btn.addEventListener('click', () => openAssignedSession(Number(btn.dataset.sid), btn));
    });

    pollLiveClassBanner();
  }

  function openStudentLiveClass() {
    const launchUrl = `/api/student/live-launch?t=${Date.now()}`;
    const win = window.open(launchUrl, '_blank');
    if (!win) {
      window.location.assign(launchUrl);
    }
  }

  let liveBannerInterval = null;
  async function pollLiveClassBanner() {
    const banner = $('pf-live-banner');
    if (!banner || !state.profile) return;
    const check = async () => {
      if (!state.profile || state.view !== 'profile') return;
      try {
        const res = await fetch('/api/student/live-status', { credentials: 'same-origin', cache: 'no-store' });
        if (!res.ok) { banner.classList.add('hidden'); return; }
        const data = await res.json();
        const isLive = Boolean(data && data.ok && data.active);
        banner.classList.toggle('hidden', !isLive);
        if (isLive) {
          const name = state.profile.account?.full_name || '';
          const sub = $('pf-live-sub');
          if (sub && data.counts) {
            sub.textContent = `هم‌اکنون ${fa(data.counts.total || 1)} نفر در کلاس «${data.roomTitle || ''}» حضور دارند • ورود مستقیم با نام «${name}»`;
          }
        }
      } catch {
        banner.classList.add('hidden');
      }
    };
    check();
    if (!liveBannerInterval) {
      liveBannerInterval = setInterval(check, 25000);
    }
  }

  function renderStudyAndLeaderboard() {
    const p = state.profile;
    if (!p) return;
    const st = p.study_stats;
    $('st-today-min').textContent = fa(st.today_minutes);
    $('st-week-min').textContent = fa(st.week_minutes);
    $('st-total-min').textContent = fa(st.total_minutes);

    const recentEl = $('study-recent-list');
    if (st.recent_logs && st.recent_logs.length) {
      recentEl.innerHTML = st.recent_logs.slice(0, 6).map((l) => `
        <div class="log-row">
          <span>${esc(l.topic)}</span>
          <strong>${fa(l.minutes)} دقیقه</strong>
        </div>
      `).join('');
    } else {
      recentEl.innerHTML = `<div style="font-size:0.84rem; color:var(--muted);">هنوز ساعتی ثبت نکرده‌اید. همین امروز شروع کنید!</div>`;
    }

    $('lb-class-label').textContent = `کلاس ${fa(p.account.class_code)} • ${p.account.school_short_name}`;
    const lbEl = $('lb-list');
    const lb = p.classmates_leaderboard || [];
    lbEl.innerHTML = lb.map((r) => {
      const rankCls = r.rank <= 3 ? `rank-${r.rank}` : '';
      return `
        <div class="lb-row ${r.is_me ? 'is-me' : ''}">
          <div class="lb-left">
            <span class="lb-rank ${rankCls}">${fa(r.rank)}</span>
            <strong>${esc(r.full_name)} ${r.is_me ? '<span class="chip chip-indigo" style="font-size:0.7rem;">شما</span>' : ''}</strong>
          </div>
          <div class="lb-metrics">
            <span class="chip chip-emerald">${fa(r.total_correct)} درست</span>
            <span class="chip chip-amber">${fa(r.week_minutes)} دقیقه</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // ==================== ASSIGNED EXERCISE WORKSPACE ====================
  async function openAssignedSession(sessionId, triggerBtn) {
    setButtonLoading(triggerBtn, true, 'در حال بارگذاری تمرین...');
    try {
      const data = await api('/api/student/session/enter', {
        method: 'POST',
        body: JSON.stringify({ session_id: sessionId }),
      });
      state.ws = data;
      $('pf-sessions-list').classList.add('hidden');
      $('exercise-workspace').classList.remove('hidden');
      $('ws-title-badge').textContent = data.session?.title || 'تمرین اختصاصی';

      if (data.submitted) {
        $('ws-active-box').classList.add('hidden');
        $('ws-result-box').classList.remove('hidden');
        renderSubmittedResult(data.result);
      } else {
        $('ws-result-box').classList.add('hidden');
        $('ws-active-box').classList.remove('hidden');
        renderWorkspaceQuestions(data);
      }
      pushNavHistory(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showToast(translateErrorToPersian(err), 'error');
    } finally {
      setButtonLoading(triggerBtn, false);
    }
  }

  function renderWorkspaceQuestions(data) {
    const qs = data.questions || [];
    const ansMap = new Map((data.answers || []).map((a) => [a.question_id, a]));
    const uploadsByQ = new Map();
    for (const u of (data.uploads || [])) {
      const k = u.question_id || 0;
      if (!uploadsByQ.has(k)) uploadsByQ.set(k, []);
      uploadsByQ.get(k).push(u);
    }

    const updateProgress = () => {
      let done = 0;
      qs.forEach((q) => {
        const a = ansMap.get(q.id);
        const u = uploadsByQ.get(q.id) || [];
        if ((a && (a.selected_option !== null && a.selected_option !== undefined)) || (a && a.text_answer && a.text_answer.trim()) || (a && a.file_path) || u.length > 0) {
          done++;
        }
      });
      $('ws-progress-label').textContent = `${fa(done)} از ${fa(qs.length)} سوال پاسخ داده شده`;
      $('ws-progress-fill').style.width = `${qs.length ? Math.round((done / qs.length) * 100) : 0}%`;

      $('ws-q-pills').innerHTML = qs.map((q, idx) => {
        const a = ansMap.get(q.id);
        const u = uploadsByQ.get(q.id) || [];
        const isDone = (a && a.selected_option !== null && a.selected_option !== undefined) || (a && a.text_answer && a.text_answer.trim()) || (a && a.file_path) || u.length > 0;
        return `<button type="button" class="q-pill ${isDone ? 'done' : ''}" data-qid="${q.id}">${fa(idx + 1)}</button>`;
      }).join('');

      $('ws-q-pills').querySelectorAll('.q-pill').forEach((b) => {
        b.addEventListener('click', () => {
          const el = document.getElementById(`q-card-${b.dataset.qid}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });
    };

    const flashSaved = () => {
      const pill = $('ws-save-pill');
      pill.classList.remove('hidden');
      clearTimeout(pill._t);
      pill._t = setTimeout(() => pill.classList.add('hidden'), 1800);
    };

    const listEl = $('ws-questions-list');
    listEl.innerHTML = qs.map((q, idx) => {
      const a = ansMap.get(q.id) || {};
      const typeChip = q.type === 'mcq'
        ? `<span class="chip chip-indigo">سوال تستی ${fa(idx + 1)}</span>`
        : `<span class="chip chip-amber">تشریحی / ارسال برگه ${fa(idx + 1)}</span>`;

      let bodyHtml = '';
      if (q.type === 'mcq') {
        bodyHtml = `<div class="options-grid">
          ${(q.options || []).map((opt, oi) => `
            <button type="button" class="opt-btn ${a.selected_option === oi ? 'selected' : ''}" data-qid="${q.id}" data-oi="${oi}">
              <span class="opt-letter">${OPT_LETTERS[oi] || fa(oi + 1)}</span>
              <span>${esc(opt)}</span>
            </button>
          `).join('')}
        </div>`;
      } else if (q.type === 'text') {
        const qUploads = uploadsByQ.get(q.id) || [];
        bodyHtml = `
          <div class="upload-box">
            <textarea class="input ws-text-input" data-qid="${q.id}" rows="3" placeholder="پاسخ تشریحی خود را اینجا بنویسید (یا عکس برگه را بارگذاری کنید)..." style="width:100%; margin-bottom:10px;">${esc(a.text_answer || '')}</textarea>
            <input type="file" accept="image/*,.pdf" class="ws-file-input" data-qid="${q.id}" style="display:none;" id="file-in-${q.id}" />
            <label for="file-in-${q.id}" class="btn btn-outline btn-sm" style="cursor:pointer;">انتخاب و ارسال عکس برگه (اختیاری)</label>
            <div class="upload-preview-list" id="uploads-q-${q.id}">
              ${qUploads.map((u) => `<a href="${u.file_url}" target="_blank"><img src="${u.file_url}" class="upload-thumb" alt="برگه ارسالی" /></a>`).join('')}
              ${a.file_url && !qUploads.some((u) => u.file_url === a.file_url) ? `<a href="${a.file_url}" target="_blank"><img src="${a.file_url}" class="upload-thumb" alt="برگه ارسالی" /></a>` : ''}
            </div>
          </div>
        `;
      } else {
        const qUploads = uploadsByQ.get(q.id) || [];
        bodyHtml = `
          <div class="upload-box">
            <p style="margin:0 0 10px; font-size:0.86rem; color:var(--muted);">راه‌حل را در دفتر بنویسید و عکس واضح آن را اینجا بارگذاری کنید:</p>
            <input type="file" accept="image/*,.pdf" class="ws-file-input" data-qid="${q.id}" style="display:none;" id="file-in-${q.id}" />
            <label for="file-in-${q.id}" class="btn btn-outline btn-sm" style="cursor:pointer;">انتخاب و ارسال عکس برگه</label>
            <div class="upload-preview-list" id="uploads-q-${q.id}">
              ${qUploads.map((u) => `<a href="${u.file_url}" target="_blank"><img src="${u.file_url}" class="upload-thumb" alt="برگه ارسالی" /></a>`).join('')}
              ${a.file_url && !qUploads.some((u) => u.file_url === a.file_url) ? `<a href="${a.file_url}" target="_blank"><img src="${a.file_url}" class="upload-thumb" alt="برگه ارسالی" /></a>` : ''}
            </div>
          </div>
        `;
      }

      const hintHtml = q.hint ? `<div class="q-hint">راهنما: ${esc(q.hint)}</div>` : '';
      return `<div class="card question-card" id="q-card-${q.id}">
        <div class="q-header">${typeChip}</div>
        <p class="q-prompt">${esc(q.prompt)}</p>
        ${bodyHtml}
        ${hintHtml}
      </div>`;
    }).join('');

    // Wire MCQ clicks
    listEl.querySelectorAll('.opt-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const qid = Number(btn.dataset.qid);
        const oi = Number(btn.dataset.oi);
        const card = document.getElementById(`q-card-${qid}`);
        card.querySelectorAll('.opt-btn').forEach((b) => b.classList.toggle('selected', Number(b.dataset.oi) === oi));
        ansMap.set(qid, { ...(ansMap.get(qid) || {}), question_id: qid, selected_option: oi });
        updateProgress();
        if (state.ws && state.ws.is_preview) {
          flashSaved();
          return;
        }
        try {
          await api('/api/student/answer', {
            method: 'POST',
            body: JSON.stringify({ questionId: qid, question_id: qid, selectedOption: oi, selected_option: oi }),
          });
          flashSaved();
        } catch (err) {
          showToast(translateErrorToPersian(err), 'error');
        }
      });
    });

    // Wire text answer auto-save
    listEl.querySelectorAll('.ws-text-input').forEach((ta) => {
      let debounceT = null;
      ta.addEventListener('input', () => {
        const qid = Number(ta.dataset.qid);
        const val = ta.value;
        ansMap.set(qid, { ...(ansMap.get(qid) || {}), question_id: qid, text_answer: val });
        updateProgress();
        if (state.ws && state.ws.is_preview) return;
        clearTimeout(debounceT);
        debounceT = setTimeout(async () => {
          try {
            await api('/api/student/answer', {
              method: 'POST',
              body: JSON.stringify({ questionId: qid, question_id: qid, textAnswer: val, text_answer: val }),
            });
            flashSaved();
          } catch (err) {
            showToast(translateErrorToPersian(err), 'error');
          }
        }, 650);
      });
    });

    // Wire image upload with client-side compression
    listEl.querySelectorAll('.ws-file-input').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        if (state.ws && state.ws.is_preview) {
          showToast('در حالت پیش‌نمایش معلم، فایل آزمایشی در سرور ذخیره نمی‌شود.', 'info');
          inp.value = '';
          return;
        }
        const qid = Number(inp.dataset.qid);
        const labelBtn = listEl.querySelector(`label[for="file-in-${qid}"]`);
        const origLabel = labelBtn ? labelBtn.textContent : '';
        if (labelBtn) {
          labelBtn.classList.add('btn-loading');
          labelBtn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span><span>در حال بارگذاری تصویر...</span>';
        }
        try {
          const compressed = await compressImage(file);
          const fd = new FormData();
          fd.append('question_id', String(qid));
          fd.append('file', compressed, 'sheet.jpg');
          const res = await api(`/api/student/upload?questionId=${encodeURIComponent(qid)}&append=1`, { method: 'POST', body: fd, timeoutMs: 45000 });
          const url = res.file_url || (res.upload && res.upload.file_url);
          if (url) {
            if (!uploadsByQ.has(qid)) uploadsByQ.set(qid, []);
            uploadsByQ.get(qid).push({ file_url: url });
            const wrap = $(`uploads-q-${qid}`);
            wrap.insertAdjacentHTML('beforeend', `<a href="${url}" target="_blank"><img src="${url}" class="upload-thumb" alt="برگه ارسالی" /></a>`);
            updateProgress();
            flashSaved();
            showToast('تصویر برگه با موفقیت بارگذاری شد ✓', 'success');
          }
        } catch (err) {
          showToast('خطا در ارسال تصویر: ' + translateErrorToPersian(err), 'error');
        } finally {
          if (labelBtn) {
            labelBtn.classList.remove('btn-loading');
            labelBtn.textContent = origLabel || 'انتخاب و ارسال عکس برگه';
          }
          inp.value = '';
        }
      });
    });

    updateProgress();
  }

  function compressImage(file) {
    return new Promise((resolve) => {
      if (!file.type.startsWith('image/')) return resolve(file);
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxDim = 1400;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob((blob) => resolve(blob || file), 'image/jpeg', 0.78);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  function renderSubmittedResult(r) {
    if (!r) return;
    $('ws-result-summary').innerHTML = `
      <h2 style="margin-bottom:8px;">کارنامه تمرین شما ✓</h2>
      <div class="session-meta-row" style="margin-bottom:12px;">
        <span class="chip chip-emerald">تستی درست: ${fa(r.mcq_correct)} از ${fa(r.mcq_total)} (${fa(r.percentage)}٪)</span>
        <span class="chip chip-indigo">نمره تستی: ${fa(r.mcq_score_20)} از ۲۰</span>
        ${r.descriptive_score !== null && r.descriptive_score !== undefined
          ? `<span class="chip chip-amber">نمره تشریحی معلم: ${fa(r.descriptive_score)} از ${fa(r.descriptive_max)}</span>`
          : `<span class="chip chip-slate">تشریحی: در انتظار تصحیح معلم</span>`}
      </div>
      ${r.teacher_feedback ? `<div class="alert alert-success">💬 بازخورد معلم: ${esc(r.teacher_feedback)}</div>` : ''}
    `;

    const review = r.review || [];
    $('ws-answer-key-card').innerHTML = `
      <h3 style="margin-bottom:14px;">پاسخنامه اختصاصی</h3>
      <div class="questions-stack">
        ${review.map((q, i) => `
          <div class="review-item">
            <div style="font-weight:700; margin-bottom:6px;">${fa(i + 1)}. ${esc(q.prompt)}</div>
            ${q.type === 'mcq' ? `
              <div style="font-size:0.86rem; color:${q.is_correct ? 'var(--emerald)' : 'var(--rose)'}; font-weight:700;">
                ${q.is_correct ? '✓ پاسخ شما درست بود' : `✗ پاسخ درست: ${esc((q.options || [])[q.correct_option] || '')}`}
              </div>
            ` : ''}
            ${q.correct_answer ? `<div style="font-size:0.84rem; color:var(--muted); margin-top:4px;">راه‌حل: ${esc(q.correct_answer)}</div>` : ''}
          </div>
        `).join('')}
      </div>
    `;
  }

  // ==================== BRIGHT, UNCLUTTERED LESSON HUB ====================
  const SUBJECT_DEFS = [
    { id: 'math', icon: '📐', title: 'ریاضی', grades: [6, 7, 8, 9], icoCls: 'ico-math', active: true },
    { id: 'science6', icon: '🔬', title: 'علوم تجربی', grades: [6], icoCls: 'ico-science', active: true },
    { id: 'farsi6', icon: '📖', title: 'فارسی', grades: [6], icoCls: 'ico-farsi', active: true },
    { id: 'negaresh6', icon: '✍️', title: 'نگارش', grades: [6], icoCls: 'ico-negaresh', active: true },
    { id: 'social6', icon: '🌍', title: 'مطالعات اجتماعی', grades: [6], icoCls: 'ico-social', active: true },
    { id: 'physics', icon: '⚡', title: 'فیزیک', grades: [7, 8, 9], subPrefix: 'متوسطه اول', icoCls: 'ico-physics', active: false },
    { id: 'chemistry', icon: '🧪', title: 'شیمی', grades: [7, 8, 9], subPrefix: 'متوسطه اول', icoCls: 'ico-chemistry', active: false },
    { id: 'teacher_lessons', icon: '👨‍🏫', title: 'درسنامه معلم', grades: [6, 7, 8, 9], icoCls: 'ico-teacher', active: true },
  ];

  function getSubjectsForGrade(grade) {
    const g = Number(grade) || 6;
    return SUBJECT_DEFS.filter((sd) => sd.grades.includes(g));
  }

  function renderGradeAndSubjectBars(activeGrade, activeSubject, authed) {
    const gradeNames = { 6: 'پایه ششم', 7: 'پایه هفتم', 8: 'پایه هشتم', 9: 'پایه نهم' };
    const allKeys = getSortedChapterKeys();
    const availableGrades = [6, 7, 8, 9].filter((g) => allKeys.some((k) => Number(state.chapters[k].grade) === g));

    const gradeEl = $('grade-switcher');
    if (gradeEl) {
      gradeEl.innerHTML = `
        <span class="grade-switcher-label">۱. انتخاب پایه:</span>
        ${availableGrades.map((g) => {
          const cnt = allKeys.filter((k) => Number(state.chapters[k].grade) === g).length;
          const isAct = Number(activeGrade) === g;
          return `<button type="button" role="tab" aria-selected="${isAct ? 'true' : 'false'}" class="grade-pill-main ${isAct ? 'active' : ''}" data-grade="${g}">
            <span>${gradeNames[g]}</span>
            <span class="grade-tab-count">${fa(cnt)} فصل</span>
          </button>`;
        }).join('')}
      `;
      gradeEl.querySelectorAll('.grade-pill-main').forEach((btn) => {
        btn.addEventListener('click', () => {
          const g = Number(btn.dataset.grade);
          state.activeGrade = g;
          if (state.activeSubject === 'teacher_lessons') {
            renderTeacherLessonsCategory();
            return;
          }
          const allowedSubjs = getSubjectsForGrade(g).filter((s) => s.active && s.id !== 'teacher_lessons').map((s) => s.id);
          const nextSubj = allowedSubjs.includes(state.activeSubject) ? state.activeSubject : 'math';
          const gSubjKeys = getSortedChapterKeys(nextSubj).filter((k) => Number(state.chapters[k].grade) === g);
          const remembered = state.lastChapterByGrade?.[g];
          let targetKey = (remembered && gSubjKeys.includes(remembered)) ? remembered : gSubjKeys[0];
          if (!authed && targetKey && Number(state.chapters[targetKey]?.chapterNum) !== 1) {
            targetKey = gSubjKeys.find((k) => Number(state.chapters[k].chapterNum) === 1) || gSubjKeys[0];
          }
          if (targetKey) {
            state.activeChapterKey = targetKey;
            state.activeSubject = nextSubj;
          }
          state.activeStepId = 'l1';
          state.practicePage = 1;
          renderLessonHub();
          pushNavHistory(false);
        });
      });
    }

    const subjectEl = $('subject-switcher');
    if (subjectEl) {
      const gradeSubjs = getSubjectsForGrade(activeGrade);
      subjectEl.innerHTML = gradeSubjs.map((sd) => {
        if (!sd.active) {
          return `
            <button type="button" role="tab" aria-selected="false" class="subject-card subject-locked" data-subject="${sd.id}" aria-label="${esc(sd.title)} — به‌زودی">
              <span class="subject-card-content">
                <span class="subject-ico ${sd.icoCls}" aria-hidden="true">${sd.icon}</span>
                <span class="subject-text">
                  <strong class="subject-title">${esc(sd.title)}</strong>
                  <small class="subject-sub">${esc(gradeNames[activeGrade] || sd.subPrefix)}</small>
                </span>
              </span>
              <span class="subject-lock-badge">🔒 به‌زودی</span>
            </button>
          `;
        }
        const subjKeys = sd.id === 'teacher_lessons'
          ? []
          : getSortedChapterKeys(sd.id).filter((k) => Number(state.chapters[k].grade) === Number(activeGrade));
        const isAct = activeSubject === sd.id;
        const subText = sd.id === 'teacher_lessons'
          ? 'جزوه و ویس دبیر'
          : `${fa(subjKeys.length)} فصل • ${gradeNames[activeGrade]}`;
        return `
          <button type="button" role="tab" aria-selected="${isAct ? 'true' : 'false'}" class="subject-card ${isAct ? 'active' : ''}" data-subject="${sd.id}">
            ${isAct ? '<span class="subject-active-dot" aria-hidden="true"></span>' : ''}
            <span class="subject-card-content">
              <span class="subject-ico ${sd.icoCls}" aria-hidden="true">${sd.icon}</span>
              <span class="subject-text">
                <strong class="subject-title">${esc(sd.title)}</strong>
                <small class="subject-sub">${subText}</small>
              </span>
            </span>
          </button>
        `;
      }).join('');

      subjectEl.querySelectorAll('.subject-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          const subj = btn.dataset.subject;
          if (subj === 'physics') {
            showToast(`بخش فیزیک ${gradeNames[activeGrade] || ''} به‌زودی فعال می‌شود 🔒`, 'info', 3500);
            return;
          }
          if (subj === 'chemistry') {
            showToast(`بخش شیمی ${gradeNames[activeGrade] || ''} به‌زودی فعال می‌شود 🔒`, 'info', 3500);
            return;
          }
          if (subj === 'teacher_lessons') {
            state.activeSubject = 'teacher_lessons';
            renderTeacherLessonsCategory();
            return;
          }
          const subjKeys = getSortedChapterKeys(subj).filter((k) => Number(state.chapters[k].grade) === Number(activeGrade));
          if (!subjKeys.length) {
            showToast('محتوای این درس در حال بارگذاری است.', 'info', 2500);
            return;
          }
          state.activeSubject = subj;
          const remembered = state.lastChapterBySubject?.[subj];
          let targetKey = (remembered && subjKeys.includes(remembered)) ? remembered : subjKeys[0];
          if (!authed && Number(state.chapters[targetKey]?.chapterNum) !== 1) {
            targetKey = subjKeys.find((k) => Number(state.chapters[k].chapterNum) === 1) || subjKeys[0];
          }
          state.activeChapterKey = targetKey;
          state.activeStepId = 'l1';
          state.practicePage = 1;
          renderLessonHub();
          pushNavHistory(false);
        });
      });
    }
  }

  async function renderTeacherLessonsCategory() {
    const activeGrade = state.activeGrade || state.chapters[state.activeChapterKey]?.grade || 6;
    renderGradeAndSubjectBars(activeGrade, 'teacher_lessons', isAuthenticated());
    const chSw = $('chapter-switcher');
    const stepEl = $('lesson-stepper');
    const stageEl = $('lesson-stage');
    if (chSw) chSw.innerHTML = '';
    if (stepEl) stepEl.innerHTML = '';
    if ($('ch-grade-pill')) $('ch-grade-pill').textContent = 'دسته‌بندی اختصاصی دبیران';
    if ($('ch-title')) $('ch-title').textContent = '👨‍🏫 درسنامه معلم';
    if ($('ch-subtitle')) $('ch-subtitle').textContent = 'جزوه‌ها، نکات طلایی، تصاویر تخته و ویس‌های آموزشی منتشرشده توسط معلم کلاس شما';
    if (!stageEl) return;

    if (!isAuthenticated()) {
      stageEl.innerHTML = `
        <div style="background:#fff;border:1.5px solid #c7d2fe;border-radius:20px;padding:28px 24px;text-align:center;max-width:620px;margin:18px auto;">
          <div style="font-size:2.2rem;margin-bottom:8px;">🔒</div>
          <h3 style="margin:0 0 8px;color:#1e1b4b;">درسنامه‌های اختصاصی معلم ویژه اعضای پروفایل است</h3>
          <p style="margin:0 0 18px;color:#475569;line-height:1.8;">برای مشاهده جزوه‌ها، تصاویر و ویس‌های آموزشی معلم مدرسه خود، با کد مدرسه و کد ملی وارد پروفایل شوید.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button type="button" id="tl-guest-login-btn" class="btn-primary" style="padding:10px 22px;border-radius:12px;border:none;background:linear-gradient(135deg,#4f46e5,#047857);color:#fff;font-weight:800;cursor:pointer;">ورود به پروفایل دانش‌آموز</button>
            <a href="/teacher.html" style="padding:10px 20px;border-radius:12px;border:1px solid #cbd5e1;background:#f8fafc;color:#1e293b;font-weight:700;text-decoration:none;">ورود معلم</a>
          </div>
        </div>`;
      const btn = $('tl-guest-login-btn');
      if (btn) btn.addEventListener('click', () => showView('home'));
      return;
    }

    stageEl.innerHTML = '<div style="text-align:center;padding:30px;color:#64748b;">در حال بارگذاری درسنامه‌های معلم...</div>';
    try {
      const r = await fetch('/api/student/teacher-lessons', { credentials: 'same-origin' });
      const d = await r.json().catch(() => ({}));
      const items = (d && d.lessons) || [];
      if (!items.length) {
        stageEl.innerHTML = `
          <div style="background:#fff;border:1px dashed #cbd5e1;border-radius:18px;padding:30px 20px;text-align:center;color:#64748b;max-width:640px;margin:14px auto;">
            <div style="font-size:2rem;margin-bottom:8px;">📝</div>
            <strong style="color:#1e293b;display:block;margin-bottom:6px;">هنوز درسنامه‌ای توسط معلم مدرسه شما منتشر نشده است</strong>
            <div style="font-size:0.9rem;">به محض اینکه معلم شما از پنل معلم پست یا ویس جدیدی منتشر کند، اینجا نمایش داده می‌شود.</div>
          </div>`;
        return;
      }
      stageEl.innerHTML = `<div style="display:flex;flex-direction:column;gap:16px;max-width:860px;margin:0 auto;">${items.map((p) => `
        <article style="background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:20px 24px;box-shadow:0 4px 16px rgba(15,23,42,0.05);">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #f1f5f9;">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="width:42px;height:42px;border-radius:12px;background:linear-gradient(135deg,#4f46e5,#047857);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:1.2rem;">👨‍🏫</span>
              <div>
                <strong style="display:block;color:#0f172a;font-size:0.98rem;">${esc(p.teacher_name || 'معلم کلاس')}</strong>
                <small style="color:#64748b;">🏫 ${esc(p.school_name || '')}</small>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span style="background:#eef2ff;color:#4338ca;padding:4px 11px;border-radius:999px;font-size:0.78rem;font-weight:800;">${esc(p.subject_label || 'درسنامه')}</span>
              <span style="background:#ecfdf5;color:#047857;padding:4px 11px;border-radius:999px;font-size:0.78rem;font-weight:800;">${esc(p.kind_label || 'درسنامه کامل')}</span>
              ${p.chapter_label ? `<span style="background:#f1f5f9;color:#334155;padding:4px 11px;border-radius:999px;font-size:0.78rem;font-weight:700;">${esc(p.chapter_label)}</span>` : ''}
            </div>
          </div>
          <h2 style="margin:0 0 10px;color:#1e1b4b;font-size:1.18rem;">${esc(p.title)}</h2>
          ${p.image_url ? `<div style="margin:12px 0;"><img src="${esc(p.image_url)}" alt="${esc(p.title)}" style="max-width:100%;max-height:420px;border-radius:14px;border:1px solid #e2e8f0;display:block;" /></div>` : ''}
          ${p.audio_url ? `<div style="margin:12px 0;padding:10px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;"><div style="font-size:0.82rem;font-weight:700;color:#4338ca;margin-bottom:6px;">🎙️ توضیح صوتی معلم:</div><audio controls src="${esc(p.audio_url)}" style="width:100%;height:38px;"></audio></div>` : ''}
          <div style="color:#1e293b;line-height:1.95;font-size:0.96rem;white-space:pre-line;">${esc(p.caption)}</div>
          ${p.golden_note ? `<div style="margin-top:14px;padding:12px 16px;background:#fefce8;border-right:4px solid #eab308;border-radius:10px;color:#713f12;font-weight:700;line-height:1.8;">💡 نکته طلایی: ${esc(p.golden_note)}</div>` : ''}
          ${p.link_url ? `<div style="margin-top:12px;"><a href="${esc(p.link_url)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;background:#eef2ff;color:#4338ca;padding:8px 14px;border-radius:10px;font-weight:800;text-decoration:none;font-size:0.86rem;">🔗 مشاهده یا دانلود فایل پیوست</a></div>` : ''}
          ${p.tags_text ? `<div style="margin-top:12px;font-size:0.82rem;color:#4f46e5;font-weight:700;">${esc(p.tags_text)}</div>` : ''}
        </article>
      `).join('')}</div>`;
    } catch {
      stageEl.innerHTML = '<div style="text-align:center;padding:24px;color:#dc2626;">خطا در بارگذاری درسنامه‌های معلم.</div>';
    }
  }

  function openLessonHub(preferredChapterKey) {
    const chKeys = getSortedChapterKeys();
    if (preferredChapterKey && state.chapters[preferredChapterKey]) {
      state.activeChapterKey = preferredChapterKey;
      state.activeSubject = getChapterSubject(state.chapters[preferredChapterKey]);
    } else if (state.profile) {
      const g = state.profile.account.grade;
      const gKeys = chKeys.filter((k) => getChapterSubject(state.chapters[k]) === 'math' && state.chapters[k].grade === g);
      state.activeSubject = 'math';
      if (g === 9 && state.chapters['g9-ch4']) state.activeChapterKey = 'g9-ch4';
      else if (g === 8 && state.chapters['g8-ch4']) state.activeChapterKey = 'g8-ch4';
      else if (g === 7 && state.chapters['g7-ch5']) state.activeChapterKey = 'g7-ch5';
      else if (gKeys.length) state.activeChapterKey = gKeys[0];
    } else if (!state.chapters[state.activeChapterKey] || (!isAuthenticated() && Number(state.chapters[state.activeChapterKey]?.chapterNum) !== 1)) {
      const mathKeys = chKeys.filter((k) => getChapterSubject(state.chapters[k]) === 'math');
      const firstOpen = mathKeys.find((k) => Number(state.chapters[k].chapterNum) === 1) || chKeys[0];
      if (firstOpen) {
        state.activeChapterKey = firstOpen;
        state.activeSubject = getChapterSubject(state.chapters[firstOpen]);
      }
    }
    state.activeStepId = 'l1';
    showView('lesson-hub');
    renderLessonHub();
  }

  function getSortedChapterKeys(subjectFilter) {
    return Object.keys(state.chapters)
      .filter((k) => !subjectFilter || getChapterSubject(state.chapters[k]) === subjectFilter)
      .sort((a, b) => {
        const ca = state.chapters[a];
        const cb = state.chapters[b];
        if ((ca.grade || 0) !== (cb.grade || 0)) return (ca.grade || 0) - (cb.grade || 0);
        return (ca.chapterNum || 0) - (cb.chapterNum || 0);
      });
  }

  function renderLessonHub() {
    const allKeys = getSortedChapterKeys();
    const authed = isAuthenticated();
    let ch = state.chapters[state.activeChapterKey];
    if (!ch) {
      ch = state.chapters[allKeys[0]];
      if (!ch) return;
      state.activeChapterKey = ch.key;
    }
    const activeSubject = getChapterSubject(ch);
    const activeGrade = Number(ch.grade) || 6;
    state.activeSubject = activeSubject;
    state.activeGrade = activeGrade;

    if (!state.lastChapterByGrade) state.lastChapterByGrade = {};
    if (!state.lastChapterBySubject) state.lastChapterBySubject = {};
    state.lastChapterBySubject[activeSubject] = ch.key;
    state.lastChapterByGrade[activeGrade] = ch.key;

    // Reward pill / Teacher access pill
    const rwPill = $('hub-reward-pill');
    const goProfBtn = $('hub-go-profile-btn');
    if (state.profile) {
      const rw = state.profile.rewards;
      rwPill.textContent = `نمره تشویقی: +${fa(rw.bonus_grade.toString().replace('.', '/'))} (${fa(rw.progress_in_step)}/۱۰)`;
      rwPill.classList.remove('hidden');
      goProfBtn.textContent = 'پروفایل من ←';
    } else if (state.isTeacherLoggedIn) {
      rwPill.textContent = '👨‍🏫 دسترسی کامل معلم (تمام ۵۸ فصل باز)';
      rwPill.classList.remove('hidden');
      goProfBtn.textContent = 'پنل معلم ←';
    } else {
      rwPill.classList.add('hidden');
      goProfBtn.textContent = 'ورود به پروفایل ←';
    }

    // 1. Grade Switcher + 2. Grade-Scoped Subject Switcher
    renderGradeAndSubjectBars(activeGrade, activeSubject, authed);

    // 3. Chapter Switcher (filtered strictly by activeGrade + activeSubject!)
    const gradeNames = { 6: 'پایه ششم', 7: 'پایه هفتم', 8: 'پایه هشتم', 9: 'پایه نهم' };
    const visibleChapters = getSortedChapterKeys(activeSubject).filter(
      (k) => Number(state.chapters[k].grade) === activeGrade
    );

    $('chapter-switcher').innerHTML = `
      <div class="chapter-switcher-box">
        <div class="chapter-pills-row">
          <span class="switcher-row-label" style="padding-top:7px;">۳. انتخاب فصل:</span>
          <div class="chapter-pills-grid">
            ${visibleChapters.map((k) => {
              const c = state.chapters[k];
              const isLockedForGuest = !authed && Number(c.chapterNum) >= 2;
              return `<button type="button" class="chapter-pill-btn ${k === ch.key ? 'active' : ''} ${isLockedForGuest ? 'is-locked' : ''}" data-ck="${k}">
                <span>${esc(c.shortTitle || c.title)}</span>
                ${isLockedForGuest ? '<span class="pill-lock" aria-label="قفل مهمان">🔒</span>' : ''}
              </button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
    $('chapter-switcher').querySelectorAll('.chapter-pill-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.activeChapterKey = b.dataset.ck;
        state.activeStepId = 'l1';
        state.practicePage = 1;
        renderLessonHub();
        pushNavHistory(false);
      });
    });

    // Banner
    const banner = $('chapter-banner');
    banner.className = `chapter-banner accent-${ch.accent || ch.color || 'indigo'}`;
    const subjDef = SUBJECT_DEFS.find((s) => s.id === activeSubject);
    $('ch-grade-pill').textContent = `${gradeNames[activeGrade] || ch.gradeLabel} • ${subjDef ? subjDef.title : ''}`;
    $('ch-title').textContent = ch.title;
    $('ch-subtitle').textContent = ch.subtitle;

    // Guest 1-Chapter Gate: chapterNum >= 2 is locked for guests!
    const isChapterLocked = !authed && Number(ch.chapterNum) >= 2;
    if (isChapterLocked) {
      $('lesson-stepper').innerHTML = '';
      const stage = $('lesson-stage');
      const pracCount = (state.practiceCounts[ch.key]?.mcq || 0) + (state.practiceCounts[ch.key]?.desc || 0);
      stage.innerHTML = buildGuestLockHtml(
        `${ch.title} — مخصوص دانش‌آموزان و معلمان عضو`,
        'برای مشاهده تمام فصل‌ها و بانک سوال کامل، وارد پروفایل دانش‌آموز یا معلم شوید',
        `<strong style="display:block;margin-bottom:8px;">${esc(ch.title)}</strong>
         <p style="margin:0 0 6px;">شامل ${fa((ch.lessons || []).length)} درس گام‌به‌گام، آزمایشگاه تعاملی، ${fa((ch.videos || []).length)} ویدئوی آموزشی و ${fa(pracCount)} سوال استاندارد تستی و تشریحی.</p>
         <p style="margin:0;">در حالت مهمان، فصل ۱ هر درس برای آشنایی آزاد است؛ با ورود به حساب کاربری تمام ۵۸ فصل به‌طور کامل باز می‌شوند.</p>`
      );
      wireGuestUnlockButtons(stage);
      return;
    }

    // Premium Structured Chapter Deck (Zero hidden overflow, zero cut-off!)
    const hasVideos = Array.isArray(ch.videos) && ch.videos.length > 0;
    const isLessonView = !['lab', 'videos', 'practice'].includes(state.activeStepId);
    const activeLessonId = isLessonView ? state.activeStepId : (ch.lessons[0]?.id || 'l1');

    const modeDeckHtml = `
      <div class="hub-mode-deck">
        <button type="button" class="hub-mode-card mode-indigo ${isLessonView ? 'active' : ''}" data-sid="${activeLessonId}">
          <span class="hub-mode-ico">📘</span>
          <span class="hub-mode-body">
            <strong>درسنامه‌های فصل</strong>
            <small>${fa(ch.lessons.length)} درس گام‌به‌گام</small>
          </span>
        </button>
        <button type="button" class="hub-mode-card mode-emerald ${state.activeStepId === 'lab' ? 'active' : ''}" data-sid="lab">
          <span class="hub-mode-ico">🧪</span>
          <span class="hub-mode-body">
            <strong>آزمایشگاه تعاملی</strong>
            <small>محاسبه و بررسی زنده</small>
          </span>
        </button>
        ${hasVideos ? `
        <button type="button" class="hub-mode-card mode-rose ${state.activeStepId === 'videos' ? 'active' : ''}" data-sid="videos">
          <span class="hub-mode-ico">🎬</span>
          <span class="hub-mode-body">
            <strong>ویدئوهای آموزشی</strong>
            <small>${fa(ch.videos.length)} ویدئو • آموزش‌آباد</small>
          </span>
        </button>` : ''}
        <button type="button" class="hub-mode-card mode-amber ${state.activeStepId === 'practice' ? 'active' : ''}" data-sid="practice">
          <span class="hub-mode-ico">🎯</span>
          <span class="hub-mode-body">
            <strong>بانک تمرین آزاد</strong>
            <small>${fa((state.practiceCounts[ch.key]?.mcq) || (ch.openPractice || []).length)} تستی + ${fa((state.practiceCounts[ch.key]?.desc) || (ch.descriptivePractice || []).length)} تشریحی</small>
          </span>
        </button>
      </div>
    `;

    const lessonsGridHtml = isLessonView ? `
      <div class="lesson-cards-grid">
        ${ch.lessons.map((l, idx) => `
          <button type="button" class="lesson-mini-card ${l.id === state.activeStepId ? 'active' : ''}" data-sid="${l.id}">
            <span class="lesson-mini-num">${fa(String(idx + 1).padStart(2, '0'))}</span>
            <span class="lesson-mini-text">
              <small>${esc(l.num)}</small>
              <strong>${esc(l.title)}</strong>
            </span>
          </button>
        `).join('')}
      </div>
    ` : '';

    $('lesson-stepper').innerHTML = `<div class="hub-nav-wrapper">${modeDeckHtml}${lessonsGridHtml}</div>`;
    $('lesson-stepper').querySelectorAll('[data-sid]').forEach((b) => {
      b.addEventListener('click', () => {
        state.activeStepId = b.dataset.sid;
        renderLessonHub();
        pushNavHistory(false);
      });
    });

    // Stage
    const stage = $('lesson-stage');
    if (state.activeStepId === 'lab') {
      renderInteractiveLab(stage, ch);
    } else if (state.activeStepId === 'videos') {
      renderChapterVideos(stage, ch);
    } else if (state.activeStepId === 'practice') {
      renderOpenPractice(stage, ch);
    } else {
      const lIdx = Math.max(0, ch.lessons.findIndex((x) => x.id === state.activeStepId));
      const lesson = ch.lessons[lIdx];
      renderSingleLesson(stage, ch, lesson, lIdx);
    }
  }

  function buildGuestLockHtml(title, desc, blurredPreviewHtml) {
    return `
      <div class="guest-lock-wrap">
        <div class="guest-lock-blur" aria-hidden="true">${blurredPreviewHtml}</div>
        <div class="guest-lock-overlay">
          <div class="guest-lock-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
          <h4>${esc(title)}</h4>
          <p>${esc(desc)}</p>
          <div class="guest-lock-actions">
            <button type="button" class="btn btn-primary btn-sm guest-unlock-login-btn">ورود دانش‌آموز</button>
            <a href="/teacher.html" class="btn btn-outline btn-sm">ورود معلم</a>
          </div>
        </div>
      </div>
    `;
  }

  function wireGuestUnlockButtons(container) {
    container.querySelectorAll('.guest-unlock-login-btn').forEach((btn) => {
      btn.addEventListener('click', () => showView('login'));
    });
  }

  function renderSingleLesson(stage, ch, lesson, lIdx) {
    const isLoggedIn = isAuthenticated();
    const nextStep = lIdx + 1 < ch.lessons.length ? ch.lessons[lIdx + 1].id : 'lab';
    const nextLabel = lIdx + 1 < ch.lessons.length ? `درس بعدی: ${ch.lessons[lIdx + 1].num} ←` : 'برو به آزمایشگاه تعاملی ←';
    const prevStep = lIdx > 0 ? ch.lessons[lIdx - 1].id : null;
    const g6VisualHtml =
      ch.grade === 6 && window.MadarG6Visuals && typeof window.MadarG6Visuals.renderLessonVisual === 'function'
        ? (window.MadarG6Visuals.renderLessonVisual(ch, lesson) || '')
        : '';

    // Guest visitors see balanced preview: summary + first 2 sections + goldenRule + 1st worked example + compact blurred lock
    if (!isLoggedIn) {
      const previewSecs = Array.isArray(lesson.sections) ? lesson.sections.slice(0, 2) : [];
      const firstEx = Array.isArray(lesson.examples) && lesson.examples.length ? lesson.examples[0] : null;
      const tryItArr = Array.isArray(lesson.tryIt) ? lesson.tryIt : (lesson.tryIt && lesson.tryIt.q ? [lesson.tryIt] : []);
      const teaserItem =
        (lesson.examples && lesson.examples[1] && `مثال حل‌شده ۲: ${lesson.examples[1].q}`) ||
        (tryItArr[0] && `تمرین فوری: ${tryItArr[0].q}`) ||
        (lesson.traps && lesson.traps[0]) ||
        'ادامه مثال‌های حل‌شده، تمرین‌های فوری و تله‌های امتحانی این درس';

      stage.innerHTML = `
        <div class="lesson-reader">
          <div class="card lesson-header-card">
            <span class="chip chip-indigo">${esc(lesson.num)} • پیش‌نمایش مهمان</span>
            <h2>${esc(lesson.title)}</h2>
            <p>${esc(lesson.summary)}</p>
          </div>
          ${g6VisualHtml}

          ${previewSecs.length ? `
            <div class="card" style="display:flex; flex-direction:column; gap:14px;">
              <h3 style="font-size:1.08rem; color:var(--indigo); margin:0;">آموزش مفهومی درس</h3>
              ${previewSecs.map((sec) => `
                <div style="padding:14px 16px; border-radius:14px; background:var(--surface-soft); border-right:3px solid var(--indigo);">
                  <strong style="display:block; margin-bottom:6px; color:var(--text); font-size:0.96rem;">${esc(sec.heading)}</strong>
                  <p style="margin:0; color:#334155; font-size:0.93rem; line-height:1.95;">${esc(sec.body)}</p>
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${lesson.goldenRule ? `
            <div class="golden-box">
              <strong>نکته طلایی این درس</strong>
              <div>${esc(lesson.goldenRule)}</div>
            </div>
          ` : ''}

          ${firstEx ? `
            <div class="example-card">
              <div class="example-q">مثال حل‌شده ۱: ${esc(firstEx.q)}</div>
              <ol class="example-steps">
                ${firstEx.steps.map((st) => `<li>${esc(st)}</li>`).join('')}
              </ol>
            </div>
          ` : ''}

          ${buildGuestLockHtml(
            'برای مشاهده ادامه درسنامه و تمرین‌های فوری وارد پروفایل شوید',
            'مثال‌های تکمیلی، بخش «خودت امتحان کن» و تله‌های امتحانی این درس مخصوص دانش‌آموزان عضو است.',
            `<strong style="display:block;margin-bottom:6px;">ادامه درس و تله‌های امتحانی</strong><p style="margin:0;line-height:1.85;">${esc(teaserItem)}</p>`
          )}
        </div>
      `;
      wireGuestUnlockButtons(stage);
      return;
    }

    stage.innerHTML = `
      <div class="lesson-reader">
        <div class="card lesson-header-card">
          <span class="chip chip-indigo">${esc(lesson.num)}</span>
          <h2>${esc(lesson.title)}</h2>
          <p>${esc(lesson.summary)}</p>
        </div>
        ${g6VisualHtml}

        ${lesson.sections && lesson.sections.length ? `
          <div class="card" style="display:flex; flex-direction:column; gap:14px;">
            <h3 style="font-size:1.12rem; color:var(--indigo); margin:0;">📖 آموزش کامل و مفهومی درس</h3>
            ${lesson.sections.map((sec) => `
              <div style="padding:14px 16px; border-radius:14px; background:var(--surface-soft); border-right:3px solid var(--indigo);">
                <strong style="display:block; margin-bottom:6px; color:var(--text); font-size:0.96rem;">${esc(sec.heading)}</strong>
                <p style="margin:0; color:#334155; font-size:0.93rem; line-height:1.95;">${esc(sec.body)}</p>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <div class="golden-box">
          <strong>نکته طلایی این درس</strong>
          <div>${esc(lesson.goldenRule)}</div>
        </div>

        <div class="card keypoints-card">
          <h3>نکات کلیدی</h3>
          <ul class="keypoints-list">
            ${(lesson.keyPoints || []).map((kp) => `<li>${esc(kp)}</li>`).join('')}
          </ul>
        </div>

        ${(lesson.examples || []).map((ex, ei) => `
          <div class="example-card">
            <div class="example-q">مثال حل‌شده ${fa(ei + 1)}: ${esc(ex.q)}</div>
            <ol class="example-steps">
              ${(ex.steps || []).map((st) => `<li>${esc(st)}</li>`).join('')}
            </ol>
          </div>
        `).join('')}

        ${(() => {
          const tryList = Array.isArray(lesson.tryIt) ? lesson.tryIt : (lesson.tryIt && lesson.tryIt.q ? [lesson.tryIt] : []);
          return tryList.length ? `
          <div class="card" style="border-color:#a7f3d0; background:linear-gradient(180deg, #ffffff, #f0fdf4);">
            <h3 style="font-size:1.12rem; color:var(--emerald); margin:0 0 12px;">✏️ خودت امتحان کن! (تمرین فوری همین درس)</h3>
            <div style="display:flex; flex-direction:column; gap:12px;">
              ${tryList.map((t, ti) => `
                <div style="padding:14px 16px; border-radius:14px; background:#fff; border:1px solid #d1fae5;">
                  <div style="font-weight:700; color:var(--text); margin-bottom:8px;">سوال ${fa(ti + 1)}: ${esc(t.q)}</div>
                  <button type="button" class="btn btn-outline btn-sm reveal-tryit-btn" data-ti="${ti}">👁️ نمایش پاسخ و راه‌حل</button>
                  <div class="tryit-answer hidden" id="tryit-ans-${ti}" style="margin-top:10px; padding:10px 12px; border-radius:10px; background:var(--emerald-soft); color:#065f46; font-size:0.9rem; font-weight:700;">
                    ✅ پاسخ: ${esc(t.a)}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : '';
        })()}

        ${lesson.traps && lesson.traps.length ? `
          <div class="trap-box">
            <strong>تله‌های امتحانی</strong>
            <ul>
              ${lesson.traps.map((t) => `<li>${esc(t)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        <div class="lesson-nav-footer">
          ${prevStep ? `<button type="button" class="btn btn-outline" id="les-prev-btn">→ درس قبلی</button>` : '<span></span>'}
          <button type="button" class="btn btn-primary" id="les-next-btn">${esc(nextLabel)}</button>
        </div>
      </div>
    `;

    stage.querySelectorAll('.reveal-tryit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const box = document.getElementById(`tryit-ans-${btn.dataset.ti}`);
        if (!box) return;
        const hidden = box.classList.toggle('hidden');
        btn.textContent = hidden ? '👁️ نمایش پاسخ و راه‌حل' : '🙈 مخفی کردن پاسخ';
      });
    });

    if (prevStep) {
      $('les-prev-btn').addEventListener('click', () => {
        state.activeStepId = prevStep;
        renderLessonHub();
        pushNavHistory(false);
        window.scrollTo({ top: 120, behavior: 'smooth' });
      });
    }
    $('les-next-btn').addEventListener('click', () => {
      state.activeStepId = nextStep;
      renderLessonHub();
      pushNavHistory(false);
      window.scrollTo({ top: 120, behavior: 'smooth' });
    });
  }

  function renderInteractiveLab(stage, ch) {
    const authed = isAuthenticated();
    if (!authed && Number(ch.chapterNum) !== 1) {
      stage.innerHTML = buildGuestLockHtml(
        'آزمایشگاه این فصل مخصوص کاربران عضو است',
        'برای مشاهده تمام فصل‌ها و بانک سوال کامل، وارد پروفایل دانش‌آموز یا معلم شوید',
        `<strong style="display:block;margin-bottom:8px;">آزمایشگاه تعاملی ${esc(ch.title)}</strong><p style="margin:0;">محیط آزمایشگاهی تعاملی برای درک عمیق مفاهیم فصل با نمودارهای زنده و کنترل‌های عددی.</p>`
      );
      wireGuestUnlockButtons(stage);
      return;
    }
    if (window.MadarLabs && typeof window.MadarLabs.render === 'function') {
      if (!authed) {
        stage.innerHTML = `
          <div class="card" style="margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; background:var(--emerald-soft); border-color:#a7f3d0;">
            <span style="font-size:0.86rem; color:#065f46; font-weight:700;">پیش‌نمایش آزاد آزمایشگاه فصل ۱ • برای دسترسی به آزمایشگاه تمام ۵۸ فصل وارد پروفایل شوید.</span>
            <button type="button" class="btn btn-primary btn-sm guest-unlock-login-btn">ورود دانش‌آموز</button>
          </div>
          <div id="guest-lab-mount"></div>
        `;
        wireGuestUnlockButtons(stage);
        return window.MadarLabs.render(document.getElementById('guest-lab-mount'), ch);
      }
      return window.MadarLabs.render(stage, ch);
    }
    stage.innerHTML = '<div class="card">آزمایشگاه در حال بارگذاری است...</div>';
  }

  function renderChapterVideos(stage, ch) {
    if (!isAuthenticated()) {
      stage.innerHTML = buildGuestLockHtml(
        'ویدئوهای آموزشی مخصوص کاربران عضو است',
        `برای تماشای ویدئوهای تدریس ${ch.title} با ترافیک نیم‌بها وارد پروفایل دانش‌آموز یا معلم شوید.`,
        `<strong style="display:block;margin-bottom:8px;">ویدئوهای آموزشی ${esc(ch.title)}</strong><p style="margin:0;">مجموعه ویدئوهای حل تمرین و آموزش مفهومی فصل به تفکیک هر درس.</p>`
      );
      wireGuestUnlockButtons(stage);
      return;
    }
    const vids = ch.videos || [];
    stage.innerHTML = `
      <div class="card" style="margin-bottom:16px; background:var(--indigo-soft); border-color:#c7d2fe;">
        <strong style="color:var(--indigo);">🎬 ویدئوهای آموزشی ${esc(ch.title)} (کانال آموزش‌آباد — آپارات)</strong>
        <p style="margin:4px 0 0; font-size:0.88rem; color:var(--muted);">برای تماشای هر ویدئو داخل همین صفحه روی «پخش ویدئو» کلیک کنید (کاملاً داخلی با ترافیک نیم‌بهای آپارات).</p>
      </div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr)); gap:16px;">
        ${vids.map((v) => `
          <div class="card" style="display:flex; flex-direction:column; gap:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <span class="chip chip-indigo">${esc(v.tag || 'ویدئوی آموزشی')}</span>
              <span class="chip chip-slate">⏱️ ${esc(v.duration || '')}</span>
            </div>
            <h3 style="font-size:1.02rem; line-height:1.55;">${esc(v.title)}</h3>
            <div class="video-embed-slot" data-uid="${esc(v.uid)}" style="border-radius:14px; overflow:hidden; background:#f1f5f9; border:1px solid var(--border); aspect-ratio:16/9; display:grid; place-items:center;">
              <button type="button" class="btn btn-primary play-aparat-btn" data-uid="${esc(v.uid)}">▶ پخش ویدئو در همین صفحه</button>
            </div>
            <div style="display:flex; justify-content:flex-end;">
              <a href="https://www.aparat.com/v/${encodeURIComponent(v.uid)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">باز کردن در آپارات ↗</a>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    stage.querySelectorAll('.play-aparat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.uid;
        const slot = btn.closest('.video-embed-slot');
        if (!slot || !uid) return;
        slot.innerHTML = `<iframe src="https://www.aparat.com/video/video/embed/videohash/${encodeURIComponent(uid)}/vt/frame" allowFullScreen="true" webkitallowfullscreen="true" mozallowfullscreen="true" style="width:100%; height:100%; border:0;"></iframe>`;
      });
    });
  }

  function renderOpenPractice(stage, ch) {
    const isGuest = !isAuthenticated();
    if (!state.practiceCache[ch.key]) {
      stage.innerHTML = `
        <div class="card practice-banner-card" style="text-align:center; padding:28px;">
          <strong>در حال بارگذاری بانک تمرین استاندارد ${esc(ch.title)}...</strong>
          <p class="muted" style="margin-top:6px;">بیش از ۲۰۰ سوال استاندارد تستی و تشریحی با پاسخنامه</p>
        </div>
      `;
      api(`/api/public/practice/${encodeURIComponent(ch.key)}`)
        .then((res) => {
          state.practiceCache[ch.key] = {
            openPractice: res.openPractice || ch.openPractice || [],
            descriptivePractice: res.descriptivePractice || ch.descriptivePractice || [],
          };
          state.practicePage = 1;
          if (state.activeChapterKey === ch.key && state.activeStepId === 'practice') {
            renderOpenPractice(stage, ch);
          }
        })
        .catch(() => {
          state.practiceCache[ch.key] = {
            openPractice: ch.openPractice || [],
            descriptivePractice: ch.descriptivePractice || [],
          };
          if (state.activeChapterKey === ch.key && state.activeStepId === 'practice') {
            renderOpenPractice(stage, ch);
          }
        });
      return;
    }

    const bank = state.practiceCache[ch.key];
    const allMcqs = bank.openPractice || [];
    const allDescs = bank.descriptivePractice || [];
    const filter = state.practiceFilter || 'all';
    const lessonFilter = state.practiceLessonFilter || 'all';
    const levelFilter = state.practiceLevelFilter || 'all';
    let styleFilter = state.practiceStyleFilter || 'all';
    const PAGE_SIZE = 15;

    const styleGroups = [
      { id: 'all', label: 'همه منابع', test: () => true },
      { id: 'gaj', label: 'گاج و گاج IQ', test: (s) => s.includes('گاج') },
      { id: 'kheili', label: 'خیلی سبز', test: (s) => s.includes('خیلی سبز') },
      { id: 'ghalamchi', label: 'کانون قلم‌چی', test: (s) => s.includes('قلم‌چی') },
      { id: 'mobtakeran_mehromah', label: 'مبتکران و مهروماه', test: (s) => s.includes('مبتکران') || s.includes('مهروماه') || s.includes('مهر و ماه') },
      { id: 'sampad', label: 'تیزهوشان سمپاد', test: (s) => s.includes('سمپاد') || s.includes('تیزهوشان') || s.includes('مالتیپل') || s.includes('IQ') || s.includes('کمپلکس') || s.includes('مرشد') },
      { id: 'standard', label: 'کتاب درسی و امتحانی', test: (s) => !s || s.includes('کتاب درسی') || s.includes('امتحانی') || s === 'تستی' || s === 'تشریحی' },
    ];

    const allCombinedPool = [...allMcqs, ...allDescs];
    const styleCounts = {};
    styleGroups.forEach((g) => {
      styleCounts[g.id] = g.id === 'all'
        ? allCombinedPool.length
        : allCombinedPool.filter((q) => g.test(String(q.style || ''))).length;
    });
    if (styleFilter !== 'all' && !styleCounts[styleFilter]) {
      styleFilter = 'all';
      state.practiceStyleFilter = 'all';
    }
    const activeStyleGroup = styleGroups.find((g) => g.id === styleFilter) || styleGroups[0];

    const matchLesson = (q) => lessonFilter === 'all' || q.cat === lessonFilter;
    const matchLevel = (q) => levelFilter === 'all' || (q.level || 'متوسط') === levelFilter;
    const matchStyle = (q) => activeStyleGroup.test(String(q.style || ''));

    const combined = [];
    if (filter === 'all' || filter === 'mcq') {
      allMcqs.forEach((q) => {
        if (matchLesson(q) && matchLevel(q) && matchStyle(q)) combined.push({ kind: 'mcq', q });
      });
    }
    if (filter === 'all' || filter === 'desc') {
      allDescs.forEach((q) => {
        if (matchLesson(q) && matchLevel(q) && matchStyle(q)) combined.push({ kind: 'desc', q });
      });
    }

    const totalFiltered = combined.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
    const page = isGuest ? 1 : Math.min(Math.max(1, state.practicePage || 1), totalPages);
    state.practicePage = page;
    const startIdx = (page - 1) * PAGE_SIZE;
    const pageItems = isGuest
      ? allMcqs.slice(0, 5).map((q) => ({ kind: 'mcq', q }))
      : combined.slice(startIdx, startIdx + PAGE_SIZE);

    const lessonLabels = { l1: 'درس ۱', l2: 'درس ۲', l3: 'درس ۳', l4: 'درس ۴' };

    const itemsHtml = pageItems.length ? pageItems.map((item, localIdx) => {
      const globalNum = startIdx + localIdx + 1;
      const q = item.q;
      const lesLabel = lessonLabels[q.cat] || '';
      const lvlLabel = q.level || 'متوسط';
      const styleLabel = q.style || '';

      if (item.kind === 'mcq') {
        const key = `${ch.key}:${q.id}`;
        const picked = state.practiceLocalAnswers[key];
        const answered = picked !== undefined;
        const srvDone = Array.isArray(state.profile?.practice_completions)
          ? state.profile.practice_completions.find((pc) => pc.chapter_key === ch.key && pc.question_key === q.id)
          : null;
        return `
          <div class="card question-card" data-qkey="${key}">
            <div class="q-header" style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              <span class="chip chip-indigo">تستی ${fa(globalNum)}</span>
              ${lesLabel ? `<span class="chip chip-slate">${lesLabel}</span>` : ''}
              <span class="chip chip-emerald">${esc(lvlLabel)}</span>
              ${styleLabel ? `<span class="chip chip-slate">${esc(styleLabel)}</span>` : ''}
              ${srvDone ? `<span class="chip ${srvDone.is_correct ? 'chip-emerald' : 'chip-slate'}">${srvDone.is_correct ? '✓ ثبت‌شده در حساب' : 'مرورشده در حساب'}</span>` : ''}
            </div>
            <p class="q-prompt">${esc(q.prompt)}</p>
            <div class="options-grid">
              ${q.options.map((opt, oi) => {
                let cls = '';
                if (answered) {
                  if (oi === q.correct) cls = 'correct';
                  else if (oi === picked) cls = 'wrong';
                }
                return `<button type="button" class="opt-btn ${cls}" data-qid="${esc(q.id)}" data-oi="${oi}">
                  <span class="opt-letter">${OPT_LETTERS[oi]}</span>
                  <span>${esc(opt)}</span>
                </button>`;
              }).join('')}
            </div>
            ${answered ? `<div class="solution-box">${picked === q.correct ? '✅ آفرین! درست بود — ' : '❌ راه‌حل درست: '}${esc(q.solution)}</div>` : ''}
          </div>
        `;
      }

      const descKey = `${ch.key}:${q.id}`;
      const isSolOpen = state.openDescSolutions.has(descKey);
      return `
        <div class="card question-card">
          <div class="q-header" style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <span class="chip chip-amber">تشریحی ${fa(globalNum)}</span>
            ${lesLabel ? `<span class="chip chip-slate">${lesLabel}</span>` : ''}
            <span class="chip chip-emerald">${esc(lvlLabel)}</span>
            ${styleLabel ? `<span class="chip chip-slate">${esc(styleLabel)}</span>` : ''}
          </div>
          <p class="q-prompt">${esc(q.prompt)}</p>
          <div>
            <button type="button" class="btn btn-outline btn-sm toggle-desc-sol-btn" data-did="${esc(q.id)}">${isSolOpen ? '🙈 پنهان کردن پاسخنامه' : '👁️ مشاهده پاسخنامه تشریحی'}</button>
          </div>
          <div class="solution-box ${isSolOpen ? '' : 'hidden'}" id="desc-sol-${esc(q.id)}" style="margin-top:12px; line-height:1.9;">
            <strong>✅ پاسخنامه تشریحی:</strong><br>${esc(q.solution)}
          </div>
        </div>
      `;
    }).join('') : `
      <div class="card" style="text-align:center; padding:24px;">
        <strong>با این فیلترها سوالی یافت نشد.</strong>
        <p class="muted" style="margin-top:6px;">فیلتر درس، سطح دشواری یا منبع را روی «همه» بگذارید.</p>
      </div>
    `;

    const pagerHtml = totalPages > 1 ? `
      <div class="card prac-pager-card">
        <span class="prac-pager-info">
          صفحه ${fa(page)} از ${fa(totalPages)} (نمایش ${fa(startIdx + 1)} تا ${fa(Math.min(startIdx + PAGE_SIZE, totalFiltered))} از ${fa(totalFiltered)} سوال)
        </span>
        <button type="button" class="btn btn-outline btn-sm prac-page-btn prac-prev" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>◀ صفحه قبلی</button>
        <button type="button" class="btn btn-outline btn-sm prac-page-btn prac-next" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>صفحه بعدی ▶</button>
      </div>
    ` : '';

    stage.innerHTML = `
      <div class="card practice-banner-card">
        <div class="practice-head-row">
          <div class="practice-head-info">
            <strong>بانک تمرین جامع ${esc(ch.title)} (${fa(allMcqs.length + allDescs.length)} سوال استاندارد)</strong>
            <p class="practice-head-desc">
              ${state.profile
                ? (state.profile.is_preview
                  ? 'حالت پیش‌نمایش معلم: پاسخ‌ها جهت بررسی نمایش داده می‌شوند و روی نمره دانش‌آموز ذخیره نمی‌شوند.'
                  : 'پاسخ درست سوالات تستی روی جایزه +۰/۲۵ نمره تشویقی حساب می‌شود؛ پاسخنامه سوالات تشریحی برای تمرین در دفتر پنهان است.')
                : state.isTeacherLoggedIn
                  ? 'حالت دسترسی کامل معلم: تمام سوالات تستی و تشریحی و پاسخنامه‌های این فصل بدون محدودیت باز هستند.'
                  : 'مجموعه استاندارد تستی و تشریحی (برگرفته از سبک کتاب درسی، قلم‌چی، خیلی سبز، گاج و مهر و ماه).'}
            </p>
            <p class="muted practice-head-sources">
              ${Number(ch.grade) === 6 || String(ch.key).startsWith('g6-')
                ? 'منابع و سبک‌های مرجع پایه ششم: استاندارد کتاب درسی و امتحانی نوبت • کانون قلم‌چی • خیلی سبز (و هوش مالتیپل) • گاج و گاج IQ • مرشد مبتکران • کمپلکس مهروماه • تیزهوشان سمپاد'
                : 'منابع و سبک‌های مرجع: استاندارد کتاب درسی و امتحانی • کانون قلم‌چی • خیلی سبز • گاج و گاج IQ • مهر و ماه'}
            </p>
          </div>
          <div class="prac-type-tabs">
            <button type="button" class="prac-chip ${filter === 'all' ? 'active' : ''} prac-filter-btn" data-pf="all">همه (${fa(allMcqs.length + allDescs.length)})</button>
            <button type="button" class="prac-chip ${filter === 'mcq' ? 'active' : ''} prac-filter-btn" data-pf="mcq">تستی (${fa(allMcqs.length)})</button>
            <button type="button" class="prac-chip ${filter === 'desc' ? 'active' : ''} prac-filter-btn" data-pf="desc">تشریحی (${fa(allDescs.length)})</button>
          </div>
        </div>
        <div class="practice-filters-panel">
          <div class="prac-filter-group">
            <span class="prac-filter-lbl">فیلتر درس:</span>
            <div class="prac-chip-row prac-row-5">
              ${['all', 'l1', 'l2', 'l3', 'l4'].map((lid) => `
                <button type="button" class="prac-chip ${lessonFilter === lid ? 'active' : ''} prac-les-btn" data-les="${lid}">
                  ${lid === 'all' ? 'همه' : lessonLabels[lid]}
                </button>
              `).join('')}
            </div>
          </div>
          <div class="prac-filter-group">
            <span class="prac-filter-lbl">سطح:</span>
            <div class="prac-chip-row prac-row-5">
              ${['all', 'ساده', 'متوسط', 'پیشرفته', 'امتحانی'].map((lv) => `
                <button type="button" class="prac-chip ${levelFilter === lv ? 'active' : ''} prac-lvl-btn" data-lvl="${lv}">
                  ${lv === 'all' ? 'همه' : lv}
                </button>
              `).join('')}
            </div>
          </div>
          <div class="prac-filter-group prac-filter-group-wide">
            <span class="prac-filter-lbl">منبع / سبک:</span>
            <div class="prac-style-grid">
              ${styleGroups.filter((g) => g.id === 'all' || styleCounts[g.id] > 0).map((g) => `
                <button type="button" class="prac-chip ${styleFilter === g.id ? 'active' : ''} prac-style-btn" data-style="${g.id}">
                  <span>${esc(g.label)}</span>
                  <small>(${fa(styleCounts[g.id] || 0)})</small>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
      ${isGuest ? '' : pagerHtml}
      <div class="questions-stack" id="open-prac-list" style="margin-top:14px;">
        ${itemsHtml}
      </div>
      ${isGuest ? `
        <div style="margin-top:14px;">
          ${buildGuestLockHtml(
            `برای دسترسی به ${fa(Math.max(0, allMcqs.length + allDescs.length - 5))} سوال دیگر این فصل وارد پروفایل شوید`,
            'با ورود به پروفایل دانش‌آموزی، تمام سوالات تستی و تشریحی باز می‌شوند و پاسخ‌های درست روی نمره تشویقی شما ثبت می‌گردد.',
            `<strong style="display:block;margin-bottom:6px;">سوال ۶: ادامه بانک تمرین استاندارد ${esc(ch.title)}</strong><p style="margin:0;">سوالات پیشرفته، امتحانی و تشریحی همراه با پاسخنامه کامل و پیگیری پیشرفت هر فصل.</p>`
          )}
        </div>
      ` : pagerHtml}
    `;

    if (isGuest) {
      wireGuestUnlockButtons(stage);
      const filterBar = stage.querySelector('.practice-banner-card');
      if (filterBar) {
        filterBar.innerHTML = `
          <strong style="color:var(--text);">پیش‌نمایش بانک تمرین ${esc(ch.title)} (۵ سوال نمونه با پاسخنامه)</strong>
          <p class="muted" style="margin:4px 0 0; font-size:0.86rem;">پنج سوال اول این فصل برای آشنایی شما باز است (طراحی‌شده بر اساس سبک کتاب درسی، کانون قلم‌چی، خیلی سبز، گاج IQ، مبتکران و مهروماه). برای دسترسی به تمام سوالات و دریافت نمره تشویقی وارد پروفایل شوید.</p>
        `;
      }
    }

    stage.querySelectorAll('.prac-filter-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.practiceFilter = b.dataset.pf;
        state.practicePage = 1;
        renderOpenPractice(stage, ch);
      });
    });

    stage.querySelectorAll('.prac-les-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.practiceLessonFilter = b.dataset.les;
        state.practicePage = 1;
        renderOpenPractice(stage, ch);
      });
    });

    stage.querySelectorAll('.prac-lvl-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.practiceLevelFilter = b.dataset.lvl;
        state.practicePage = 1;
        renderOpenPractice(stage, ch);
      });
    });

    stage.querySelectorAll('.prac-style-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.practiceStyleFilter = b.dataset.style;
        state.practicePage = 1;
        renderOpenPractice(stage, ch);
      });
    });

    stage.querySelectorAll('.prac-page-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const nextP = Number(b.dataset.page);
        if (nextP >= 1 && nextP <= totalPages) {
          state.practicePage = nextP;
          renderOpenPractice(stage, ch);
          stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    stage.querySelectorAll('.toggle-desc-sol-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const box = document.getElementById(`desc-sol-${b.dataset.did}`);
        if (!box) return;
        const hidden = box.classList.toggle('hidden');
        const descKey = `${ch.key}:${b.dataset.did}`;
        if (hidden) state.openDescSolutions.delete(descKey);
        else state.openDescSolutions.add(descKey);
        b.textContent = hidden ? '👁️ مشاهده پاسخنامه تشریحی' : '🙈 پنهان کردن پاسخنامه';
      });
    });

    stage.querySelectorAll('.opt-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const qid = btn.dataset.qid;
        const oi = Number(btn.dataset.oi);
        const q = allMcqs.find((x) => x.id === qid);
        if (!q) return;
        const key = `${ch.key}:${qid}`;
        state.practiceLocalAnswers[key] = oi;
        const isCorrect = oi === q.correct;
        renderOpenPractice(stage, ch);

        if (state.profile && !state.profile.is_preview) {
          try {
            const res = await api('/api/student/practice-answer', {
              method: 'POST',
              body: JSON.stringify({ chapter_key: ch.key, question_key: qid, is_correct: isCorrect }),
            });
            if (res.rewards) {
              state.profile.rewards = res.rewards;
              const rw = res.rewards;
              $('hub-reward-pill').textContent = `نمره تشویقی: +${fa(rw.bonus_grade.toString().replace('.', '/'))} (${fa(rw.progress_in_step)}/۱۰)`;
            }
          } catch {}
        }
      });
    });
  }

  // ==================== STOPWATCH & STUDY LOG ====================
  function formatSec(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function showStudyInlineMessage(text, isError = false) {
    const msg = $('study-msg');
    if (!msg) return;
    msg.classList.toggle('alert-danger', isError);
    msg.classList.toggle('alert-success', !isError);
    msg.textContent = text;
    msg.classList.remove('hidden');
    clearTimeout(msg._t);
    msg._t = setTimeout(() => msg.classList.add('hidden'), isError ? 4200 : 3500);
  }

  async function submitStudyMinutes(minutes, topic, triggerBtn) {
    const msg = $('study-msg');
    msg.classList.add('hidden');
    if (state.profile && state.profile.is_preview) {
      showStudyInlineMessage('در حالت پیش‌نمایش معلم، ساعت مطالعه در سرور ذخیره نمی‌شود.', false);
      showToast('در حالت پیش‌نمایش معلم، ساعت مطالعه در سرور ذخیره نمی‌شود.', 'info');
      return false;
    }
    setButtonLoading(triggerBtn, true, 'در حال ثبت...');
    try {
      const res = await api('/api/student/study-log', {
        method: 'POST',
        body: JSON.stringify({ minutes, topic }),
      });
      state.profile.study_stats = res.study_stats;
      state.profile.rewards = res.rewards;
      state.profile.classmates_leaderboard = res.classmates_leaderboard;
      renderProfile();
      showStudyInlineMessage(`${fa(minutes)} دقیقه مطالعه ثبت شد! آفرین به پشتکارت! ✓`, false);
      showToast(`${fa(minutes)} دقیقه مطالعه با موفقیت ثبت شد ✓`, 'success');
      return true;
    } catch (err) {
      const friendly = translateErrorToPersian(err);
      showStudyInlineMessage(friendly, true);
      showToast(friendly, 'error');
      return false;
    } finally {
      setButtonLoading(triggerBtn, false);
    }
  }

  // ==================== WIRE EVENTS ====================
  function wireEvents() {
    $('brand-home-btn').addEventListener('click', () => showView(state.profile ? 'profile' : 'home'));
    $('nav-lessons-btn').addEventListener('click', () => openLessonHub());
    $('nav-profile-btn').addEventListener('click', () => showView(state.profile ? 'profile' : 'login'));
    $('hero-login-btn').addEventListener('click', () => showView(state.profile ? 'profile' : 'login'));
    $('hero-lessons-btn').addEventListener('click', () => openLessonHub());
    $('card-student-login').addEventListener('click', () => showView(state.profile ? 'profile' : 'login'));
    $('card-lesson-hub').addEventListener('click', () => openLessonHub());
    $('login-back-btn').addEventListener('click', () => showView('home'));
    $('hub-back-btn').addEventListener('click', () => showView(state.profile ? 'profile' : 'home'));
    $('hub-go-profile-btn').addEventListener('click', () => {
      if (state.profile) showView('profile');
      else if (state.isTeacherLoggedIn) window.location.href = '/teacher.html';
      else showView('login');
    });
    $('pf-open-lessons-btn').addEventListener('click', () => openLessonHub());
    const liveClassBtn = $('pf-live-class-btn');
    if (liveClassBtn) {
      liveClassBtn.addEventListener('click', () => openStudentLiveClass(liveClassBtn));
    }
    const liveJoinBtn = $('pf-live-join-btn');
    if (liveJoinBtn) {
      liveJoinBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openStudentLiveClass(liveJoinBtn);
      });
    }

    // Login Form with Persian inline validation
    const schoolInput = $('school-code-input');
    const nidInput = $('national-id-input');
    const clearLoginValidation = () => {
      schoolInput.classList.remove('input-error');
      nidInput.classList.remove('input-error');
      $('login-error-box').classList.add('hidden');
    };
    schoolInput.addEventListener('input', clearLoginValidation);
    nidInput.addEventListener('input', clearLoginValidation);

    $('student-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = $('login-error-box');
      clearLoginValidation();

      const schoolCode = toLatinDigits(schoolInput.value).trim();
      const nationalId = toLatinDigits(nidInput.value).trim();

      const showLoginError = (msg, inputEl) => {
        errBox.textContent = msg;
        errBox.classList.remove('hidden');
        if (inputEl) {
          inputEl.classList.add('input-error');
          inputEl.focus();
        }
      };

      if (!schoolCode) {
        showLoginError('لطفاً کد مدرسه را وارد کنید.', schoolInput);
        return;
      }
      if (!/^\d+$/.test(schoolCode)) {
        showLoginError('کد مدرسه باید فقط شامل اعداد باشد.', schoolInput);
        return;
      }
      if (!nationalId) {
        showLoginError('لطفاً کد ملی خود را وارد کنید.', nidInput);
        return;
      }
      if (!/^\d+$/.test(nationalId)) {
        showLoginError('کد ملی باید فقط شامل اعداد باشد.', nidInput);
        return;
      }
      if (nationalId.length < 8) {
        showLoginError('کد ملی واردشده کوتاه است. لطفاً آن را به‌درستی وارد کنید.', nidInput);
        return;
      }

      const btn = $('login-submit-btn');
      setButtonLoading(btn, true, 'در حال ورود به پروفایل...');
      try {
        const res = await api('/api/auth/student-login', {
          method: 'POST',
          body: JSON.stringify({
            school_code: schoolCode,
            national_id: nationalId,
          }),
        });
        state.profile = res.profile;
        showView('profile');
        renderProfile();
        showToast(`خوش آمدی ${res.profile.account.full_name.split(' ')[0]}!`, 'success');
      } catch (err) {
        errBox.textContent = translateErrorToPersian(err);
        errBox.classList.remove('hidden');
      } finally {
        setButtonLoading(btn, false);
      }
    });

    // Logout
    $('pf-logout-btn').addEventListener('click', async () => {
      await api('/api/auth/student-logout', { method: 'POST' }).catch(() => {});
      state.profile = null;
      state.ws = null;
      showView('home');
      showToast('با موفقیت از حساب کاربری خارج شدید.', 'info');
    });

    // Profile Tabs
    $('profile-tabs').querySelectorAll('.pill-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        setProfileTab(btn.dataset.ptab, { push: true });
      });
    });

    // Workspace back & final submit
    $('ws-back-sessions-btn').addEventListener('click', async () => {
      closeExerciseWorkspace({ push: true });
      // Refresh profile so rewards/status update
      try {
        const res = await api('/api/student/profile');
        state.profile = res.profile;
        renderProfile();
      } catch {}
    });

    $('ws-submit-final-btn').addEventListener('click', async () => {
      if (state.ws && state.ws.is_preview) {
        showToast('شما در حالت پیش‌نمایش معلم هستید؛ پاسخ‌های آزمایشی ثبت نهایی نمی‌شوند.', 'info');
        return;
      }
      const totalQ = (state.ws && state.ws.questions) ? state.ws.questions.length : 0;
      const doneQ = $('ws-q-pills') ? $('ws-q-pills').querySelectorAll('.q-pill.done').length : 0;
      const unanswered = Math.max(0, totalQ - doneQ);
      const confirmMsg = unanswered > 0
        ? `هنوز ${fa(unanswered)} سوال بدون پاسخ مانده است. آیا مطمئن هستید که می‌خواهید تمرین را ثبت نهایی کنید؟ پس از ثبت نهایی، پاسخ‌ها قفل و کارنامه شما صادر می‌شود.`
        : 'آیا از ثبت نهایی تمرین مطمئن هستید؟ پس از ثبت نهایی، پاسخ‌ها قفل شده و کارنامه و پاسخنامه شما نمایش داده می‌شود.';

      const ok = await showConfirm({
        title: 'ثبت نهایی و ارسال تمرین',
        message: confirmMsg,
        confirmText: 'بله، ثبت نهایی شود',
        cancelText: 'بازگشت به تمرین',
        tone: 'emerald',
      });
      if (!ok) return;

      const btn = $('ws-submit-final-btn');
      setButtonLoading(btn, true, 'در حال ثبت نهایی و محاسبه نمره...');
      try {
        const res = await api('/api/student/submit', { method: 'POST' });
        $('ws-active-box').classList.add('hidden');
        $('ws-result-box').classList.remove('hidden');
        renderSubmittedResult(res.result);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast('تمرین با موفقیت ثبت نهایی شد! کارنامه شما آماده است ✓', 'success');
        // Refresh profile rewards in background
        api('/api/student/profile').then((r) => { state.profile = r.profile; renderProfile(); }).catch(() => {});
      } catch (err) {
        showToast(translateErrorToPersian(err), 'error');
      } finally {
        setButtonLoading(btn, false);
      }
    });

    // Stopwatch
    $('sw-toggle-btn').addEventListener('click', () => {
      if (state.swInterval) {
        clearInterval(state.swInterval);
        state.swInterval = null;
        $('sw-toggle-btn').textContent = '▶ ادامه مطالعه';
      } else {
        state.swInterval = setInterval(() => {
          state.swSeconds++;
          $('stopwatch-display').textContent = formatSec(state.swSeconds);
          if (state.swSeconds >= 60) $('sw-save-btn').classList.remove('hidden');
        }, 1000);
        $('sw-toggle-btn').textContent = '⏸ توقف';
      }
    });

    $('sw-save-btn').addEventListener('click', async () => {
      const mins = Math.max(1, Math.round(state.swSeconds / 60));
      clearInterval(state.swInterval);
      state.swInterval = null;
      state.swSeconds = 0;
      $('stopwatch-display').textContent = '00:00:00';
      $('sw-toggle-btn').textContent = '▶ شروع مطالعه';
      $('sw-save-btn').classList.add('hidden');
      await submitStudyMinutes(mins, 'مطالعه با زمان‌سنج مدار ریاضی');
    });

    const studyMinInput = $('study-min-input');
    studyMinInput.addEventListener('input', () => {
      studyMinInput.classList.remove('input-error');
    });

    document.querySelectorAll('.quick-min-btn').forEach((b) => {
      b.addEventListener('click', () => {
        studyMinInput.value = b.dataset.min;
        studyMinInput.classList.remove('input-error');
      });
    });

    $('study-log-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      studyMinInput.classList.remove('input-error');
      const rawMin = toLatinDigits(studyMinInput.value).trim();
      const topic = $('study-topic-input').value.trim();

      if (!rawMin) {
        studyMinInput.classList.add('input-error');
        studyMinInput.focus();
        showStudyInlineMessage('لطفاً مدت زمان مطالعه را به دقیقه وارد کنید.', true);
        return;
      }
      if (!/^\d+$/.test(rawMin)) {
        studyMinInput.classList.add('input-error');
        studyMinInput.focus();
        showStudyInlineMessage('مدت زمان مطالعه باید یک عدد صحیح (به دقیقه) باشد.', true);
        return;
      }
      const mins = Number(rawMin);
      if (mins < 1) {
        studyMinInput.classList.add('input-error');
        studyMinInput.focus();
        showStudyInlineMessage('مدت زمان مطالعه باید حداقل ۱ دقیقه باشد.', true);
        return;
      }
      if (mins > 360) {
        studyMinInput.classList.add('input-error');
        studyMinInput.focus();
        showStudyInlineMessage('حداکثر مدت قابل ثبت در هر نوبت ۳۶۰ دقیقه است.', true);
        return;
      }

      const saved = await submitStudyMinutes(mins, topic || 'مطالعه ریاضی', $('study-submit-btn'));
      if (saved) {
        studyMinInput.value = '';
        $('study-topic-input').value = '';
      }
    });
  }

  // ==================== BOOTSTRAP ====================
  async function init() {
    wireEvents();
    // Apply dynamic Super-Admin site settings
    try {
      const sRes = await api('/api/public/settings');
      const st = sRes && sRes.settings;
      if (st) {
        if (st.site_name) {
          document.title = `${st.site_name} | ${st.site_tagline || ''}`.trim();
          const bStrong = document.querySelector('.brand-text strong');
          if (bStrong) bStrong.textContent = st.site_name;
          const bLogo = document.querySelector('.brand-logo');
          if (bLogo) bLogo.textContent = st.site_name.trim().charAt(0);
          const gText = document.querySelector('.hero-title .gradient-text');
          if (gText) gText.textContent = st.site_name;
          const fBrand = document.querySelector('.footer-inner strong');
          if (fBrand) fBrand.textContent = st.site_name;
        }
        if (st.site_tagline) {
          const bSmall = document.querySelector('.brand-text small');
          if (bSmall) bSmall.textContent = st.site_tagline;
        }
        if (st.hero_subtitle) {
          const hSub = document.querySelector('.hero-sub');
          if (hSub) hSub.textContent = st.hero_subtitle;
        }
        if (st.footer_text) {
          const fCredit = $('footer-credit-text');
          if (fCredit) {
            fCredit.innerHTML = esc(st.footer_text).replace(
              /(09\d{2}\s?\d{3}\s?\d{4})/g,
              (m) => `<a href="tel:${m.replace(/\s+/g, '')}" dir="ltr" class="tel-link">${m}</a>`
            );
          }
        }
        if (st.reward_step_count && st.reward_step_bonus) {
          const rEl = document.querySelector('.rewards-rule');
          if (rEl) {
            rEl.innerHTML = `هر <strong>${fa(st.reward_step_count)} تمرین درست</strong> = <strong>+${fa(String(st.reward_step_bonus).replace('.', '/'))} نمره تشویقی</strong>`;
          }
        }
      }
    } catch {}
    // Load live public site stats in footer (non-blocking)
    api('/api/public/stats?hit=1')
      .then((res) => {
        const s = res && res.stats;
        if (!s) return;
        const setTxt = (id, val) => {
          const el = $(id);
          if (el) el.textContent = fa(val);
        };
        setTxt('fstat-today', s.today_visits || 0);
        setTxt('fstat-unique', s.today_unique || 0);
        setTxt('fstat-total', s.total_visits || 0);
        setTxt('fstat-online', s.online_now || 1);
        setTxt('fstat-answers', s.total_practice_answers || 0);
      })
      .catch(() => {});

    // Load chapters catalog
    try {
      const chRes = await api('/api/public/chapters');
      state.chapters = { 'g7-ch4': G7_CH4_CHAPTER, ...(chRes.chapters || {}) };
      state.practiceCounts = chRes.practiceCounts || {};
      const totalChapters = Object.keys(state.chapters).length;
      const totalQuestions = Object.values(state.practiceCounts).reduce(
        (acc, c) => acc + (c?.mcq || 0) + (c?.desc || 0),
        0
      );
      const heroPill = document.querySelector('.hero-pill');
      if (heroPill && totalChapters > 0) {
        heroPill.innerHTML = `<span class="pill-dot" aria-hidden="true"></span> ویژه پایه‌های ششم، هفتم، هشتم و نهم • ${fa(totalChapters)} فصل کامل${totalQuestions > 0 ? ` • ${fa(totalQuestions.toLocaleString('en-US'))} سوال استاندارد` : ''}`;
      }
      const lessonCardP = document.querySelector('#card-lesson-hub p');
      if (lessonCardP && totalChapters > 0) {
        lessonCardP.textContent = `درسنامه‌های کامل ${fa(totalChapters)} فصل ششم تا نهم (ریاضی، علوم، فارسی، نگارش و مطالعات ششم) با آزمایشگاه تعاملی و بانک ${totalQuestions > 0 ? fa(totalQuestions.toLocaleString('en-US')) + ' سوال' : 'تمرین آزاد'}.`;
      }
    } catch {
      state.chapters = { 'g7-ch4': G7_CH4_CHAPTER };
    }

    // Check if student OR teacher is already logged in (silent=1 avoids noisy 401 console error for guests)
    try {
      const pRes = await api('/api/student/profile?silent=1');
      if (pRes && pRes.authenticated) {
        if (pRes.isTeacher) {
          state.isTeacherLoggedIn = true;
          state.teacher = pRes.teacher || null;
          updateTopbar();
        } else if (pRes.profile) {
          state.profile = pRes.profile;
          showView('profile', { replace: true });
          renderProfile();
          return;
        }
      }
    } catch {}

    showView('home', { replace: true });
  }

  (function initStudentMotivations() {
    const tips = [
      'موفقیت نتیجه قدم‌های کوچک و پیوسته هر روز است؛ روزی ۱۵ دقیقه تمرین هدفمند معجزه می‌کند!',
      'هیچ شاگرد برتری بدون اشتباه به نمره ۲۰ نرسیده؛ هر غلط در تمرین یعنی یک نمره بیشتر در امتحان!',
      'اگر مفهومی را نفهمیدی، نشانه ضعف نیست؛ نشانه این است که مغزت آماده یادگیری یک مهارت جدید است.',
      'به جای حفظ کردن فرمول‌ها، سعی کن یک بار با زبان خودت توضیحش بدهی؛ آن‌وقت هرگز فراموشت نمی‌شود.',
      'آینده بزرگ از همین تمرین‌های ساده امروز ساخته می‌شود — ادامه بده، فوق‌العاده‌ای!',
      'قبل از دیدن پاسخ تشریحی، فقط ۲ دقیقه خودت فکر کن؛ همین ۲ دقیقه ذهن را قوی‌تر می‌کند.',
      'نظم در مطالعه از هوش بالا مهم‌تر است؛ هر روز کمی بهتر از دیروز باش!',
      'مسئله‌های سخت فقط چند مسئله ساده هستند که کنار هم چیده شده‌اند — مرحله‌به‌مرحله بازشان کن.',
      'یادگیری عمیق یعنی در آزمایشگاه تعاملی تغییر بدهی، ببینی و کشف کنی!',
      'به خودت اعتماد کن؛ هر فصلی که کامل می‌کنی، یک پله به هدف بزرگت نزدیک‌تر می‌شوی.'
    ];
    let idx = Math.floor(Date.now() / 60000) % tips.length;
    const textEl = document.getElementById('footer-motivation-text');
    const nextBtn = document.getElementById('footer-motivation-next');
    if (textEl) textEl.textContent = tips[idx];
    if (nextBtn && textEl) {
      nextBtn.addEventListener('click', () => {
        idx = (idx + 1) % tips.length;
        textEl.textContent = tips[idx];
      });
    }
  })();

  init();
})();
