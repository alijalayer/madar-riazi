<div dir="rtl" align="center">

# مدار ریاضی (ریاضی‌آموز) — نسخه ۳.۵.۰

### پلتفرم یکپارچه آموزش پایه ششم تا نهم، بانک ۵٬۶۵۱+ سوال و استودیوی کلاس زنده آنلاین

ساخته‌شده در سه ماژول هماهنگ: **پرتال وب و پنل چندمعلمه**، **کلاس صوتی زنده و تخته سفید تعاملی (LiveKit WebRTC)**، و **اپلیکیشن بومی اندروید «ریاضی‌آموز»** با همگام‌سازی دوطرفه و کارکرد بدون اینترنت.

![Version](https://img.shields.io/badge/version-v3.5.0-4f46e5?style=flat-square)
![License: MIT](https://img.shields.io/badge/license-MIT-059669?style=flat-square)
![Grades](https://img.shields.io/badge/Grades-6%20to%209-0284c7?style=flat-square)
![Questions](https://img.shields.io/badge/Question%20Bank-5%2C651%2B%20Verified-d97706?style=flat-square)
![LiveKit](https://img.shields.io/badge/Live%20Class-LiveKit%20WebRTC-e11d48?style=flat-square)

**طراحی و توسعه: [علی جلایری](https://github.com/alijalayer)** · **[مشاهده سایت زنده](https://riazi.cringeworld.ir)**

**[مشاهده آخرین انتشار (v3.5.0) در گیت‌هاب](https://github.com/alijalayer/madar-riazi/releases/latest)**

<br>

<img src="docs/screenshots/web-portal.png" width="380" alt="پرتال وب مدار ریاضی">&nbsp;
<img src="docs/screenshots/live-share-modal.png" width="380" alt="انتخاب نوع اشتراک‌گذاری در کلاس زنده">&nbsp;
<img src="docs/screenshots/live-doc-stage.png" width="380" alt="نمایش فایل و پاورپوینت روی صحنه کلاس">

</div>

<div dir="rtl">

## قابلیت‌های جدید در نسخه ۳.۵.۰ (آپدیت بزرگ دسکتاپ و موبایل)

### ۱. پوشش کامل پایه ششم + بانک سوال تفکیک‌شده مؤسسات (۵۸ فصل و ۵٬۶۵۱+ سوال)
- افزوده‌شدن کامل دروس **پایه ششم ابتدایی** شامل ریاضی، علوم، فارسی، نگارش و مطالعات اجتماعی با آموزش تصویرمحور و **آزمایشگاه‌های بصری**.
- طراحی و دسته‌بندی **۲٬۲۴۱ سوال استاندارد و طبقه‌بندی‌شده برای پایه ششم** با برچسب و فیلتر مستقیم منابع معتبر (**گاج IQ**، **خیلی سبز**، **قلم‌چی**، **مرشد مبتکران**، **کمپلکس مهروماه**، **سمپاد** و **استاندارد کتاب درسی**) در کنار بانک کامل متوسطه اول (پایه‌های هفتم تا نهم) و پیش‌نمایش بخش‌های آینده **فیزیک و شیمی**.

### ۲. استودیوی جدید کلاس زنده و اشتراک‌گذاری هوشمند (`live-class/`)
- **منوی انتخاب ۳ حالته اشتراک‌گذاری (`#ac-share-modal`):**
  1. **اشتراک کل صفحه نمایش (دسکتاپ):** پخش زنده کل مانیتور همراه با صدای سیستم (`displaySurface: 'monitor'`) تا معلم بتواند آزادانه پنجره‌ها و فایل‌ها را ببندد یا عوض کند بدون اینکه اشتراک دانش‌آموز قطع شود.
  2. **اشتراک تب مرورگر یا یک پنجره مشخص** برای نمایش متمرکز.
  3. **اشتراک مستقیم فایل روی صحنه کلاس (`#ac-doc-stage`):** نمایش درون‌صفحه‌ای **PDF** (به همراه دکمه بازکردن کامل در سافاری آیفون)، تصویر، ویدئو (`playsinline`)، فایل صوتی و **کارت آماده دریافت و بازشدن فوری برای Word، PowerPoint و Excel** برای همه دانش‌آموزان.
- **حفظ نشست هنگام رفرش صفحه (`POST /api/resume`):** اگر معلم یا دانش‌آموز حین کلاس صفحه مرورگر را رفرش کنند (`F5` یا رفرش لمسی موبایل)، تا زمانی که معلم دکمه **«پایان کلاس»** را نزده باشد، بدون بیرون افتادن فوراً با حفظ تاریخچه چت، فایل‌ها، تخته سفید و وضعیت میکروفون به کلاس بازمی‌گردند.
- **اتاق ایزوله اختصاصی هر معلم + ورود مستقیم بدون `about:blank`:** هر معلم و کلاس اتاق مستقل خود را دارد (`room-<school>-<class>-t<id>`)، معلم در **حالت سکوت** وارد می‌شود، دانش‌آموز با بالابردن دست به‌صورت خودکار اجازه میکروفون می‌گیرد، و ورود یک‌کلیکی از پورتال (`/api/teacher/live-launch` و `/api/student/live-launch`) بدون توقف روی `about:blank` انجام می‌شود.
- **ضبط هم‌زمان کلاس (دسکتاپ و موبایل):** ضبط تخته سفید/اشتراک صفحه + صدا با نوار آماده دانلود، اشتراک‌گذاری مستقیم در گوشی (`navigator.share`) و ذخیره پشتیبان سمت سرور.

### ۳. پنل چندمدرسه‌ای معلمان و طراحی واکنش‌گرای موبایل (اندروید، آیفون و ویندوز)
- معماری چندمدرسه‌ای و **تفکیک کامل دسترسی معلمان (`RBAC`)** با بخش اختصاصی درسنامه و ویس صوتی معلم.
- بازطراحی کامل موبایل با شبکه‌های هم‌اندازه، فوتر شیشه‌ای گرادیانت پایین صفحه، مرتب‌سازی الفبایی فصل‌ها و تست‌شده در ویندوز، اندروید و آیفون بدون اسکرول افقی.

---

## معماری سیستم

```mermaid
flowchart RL
    A["اپلیکیشن بومی اندروید (ریاضی‌آموز v3.4.1)<br>جاوا خالص · کار آفلاین و آنلاین · اندروید ۵ تا ۱۷"] <-->|"API همگام‌سازی و دریافت آپدیت"| B["پرتال وب و پنل چندمعلمه (web-portal v3.5.0)<br>Node.js · node:sqlite · ۵٬۶۵۱+ سوال ششم تا نهم"]
    B <-->|"ورود یک‌کلیکی SSO و لانچر بدون about:blank"| C["استودیوی کلاس زنده (live-class)<br>LiveKit WebRTC · اشتراک ۳گانه · رفرش‌محور (/api/resume)"]
    D["مرورگر ویندوز، اندروید و آیفون"] <-->|"رابط واکنش‌گرا"| B
    D <-->|"اتاق ایزوله معلم و دانش‌آموز"| C
```

---

## راه‌اندازی و اجرا

### ۱. پرتال وب (`web-portal/`)
> در مخزن عمومی، فهرست دانش‌آموزان و مدارس واقعی برای حفظ حریم خصوصی حذف شده و یک مدرسه نمونه (`1001`) در `rosters_data.js` قرار دارد.

```bash
cd web-portal
export TEACHER_PASSCODE="demo-teacher-passcode"
node server.js
```

### ۲. سرویس کلاس زنده (`live-class/`)
```bash
cd live-class
export TEACHER_PASSCODE="demo-teacher-passcode"
export LIVEKIT_API_KEY="your-key"
export LIVEKIT_API_SECRET="your-secret"
node server.js
```

### ۳. ساخت APK اندروید (`android/`)
با نصب بودن Java JDK 8+ و Android SDK (`build-tools 34.0.0` و `android-34`):
```powershell
cd android
.\build.ps1
```
خروجی نهایی در مسیر `android\dist\riaziamoz.apk` تولید و امضا می‌شود.

## مجوز
منتشرشده تحت مجوز [MIT](LICENSE).

</div>

---

## English Overview (v3.5.0)

**Madar Riazi (Riaziamoz)** is a self-hosted Persian K–9 education platform built across three synchronized modules:

- **`web-portal/` (v3.5.0):** Lightweight `Node.js` + `node:sqlite` LMS featuring **58 chapters and 5,651+ verified questions** across Grades 6–9 (including **2,241 institute-tagged Grade 6 questions**: Gaj IQ, Kheyly Sabz, Ghalamchi, Mobtakeran, Mehromah, and SAMPAD), multi-school teacher RBAC, student mastery analytics, and instant single-click SSO classroom launchers.
- **`live-class/` (v3.5.0):** Isolated **LiveKit WebRTC** classroom studio with per-teacher room isolation, **3-mode screen/document sharing** (Entire Screen desktop capture, Browser Tab/Window, or Direct Stage Sharing for PDF, Video, Audio, Images, Word, PowerPoint, and Excel), **seamless browser-refresh session recovery (`POST /api/resume`)**, silent teacher join + hand-raise auto-unmute, multi-page whiteboard, and Web/Mobile recording.
- **`android/`:** Zero-dependency native Java Android app (`Android 5.0–17`, `minSdk 21`, `targetSdk 35`) with offline labs and in-app updates.

Visit the live portal at [riazi.cringeworld.ir](https://riazi.cringeworld.ir) or check [GitHub Releases](https://github.com/alijalayer/madar-riazi/releases/latest).
