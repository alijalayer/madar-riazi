<div dir="rtl" align="center">

# مدار ریاضی (ریاضی‌آموز)

### پلتفرم یکپارچه آموزش ریاضی، تمرین آفلاین و کلاس زنده آنلاین (پایه هفتم تا نهم)

ساخته‌شده در سه بخش هماهنگ: **پرتال وب و پنل معلم**، **کلاس صوتی زنده و تخته سفید تعاملی**، و **اپلیکیشن بومی اندروید «ریاضی‌آموز»** با همگام‌سازی خودکار و قابلیت کار در حالت بدون اینترنت.

![License: MIT](https://img.shields.io/badge/license-MIT-4f46e5?style=flat-square)
![Android](https://img.shields.io/badge/Android-5.0%20to%2017-059669?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-HTTP%20%2B%20SQLite-0284c7?style=flat-square)
![LiveKit](https://img.shields.io/badge/Live%20Class-LiveKit%20WebRTC-e11d48?style=flat-square)
![Questions](https://img.shields.io/badge/Question%20Bank-917%20Offline%20%26%20Online-d97706?style=flat-square)

**طراحی و توسعه: [علی جلایری](https://github.com/alijalayer)**

**[دانلود آخرین نسخه اپلیکیشن اندروید (APK v3.3.1)](https://github.com/alijalayer/madar-riazi/releases/latest)**

<br>

<img src="docs/screenshots/web-portal.png" width="440" alt="پرتال وب مدار ریاضی">&nbsp;
<img src="docs/screenshots/android-home.png" width="165" alt="صفحه اصلی اپلیکیشن ریاضی‌آموز">&nbsp;
<img src="docs/screenshots/android-labs.png" width="165" alt="آزمایشگاه تعاملی آفلاین ریاضی‌آموز">

</div>

<div dir="rtl">

## معماری سیستم

```mermaid
flowchart RL
    A["اپلیکیشن بومی اندروید (ریاضی‌آموز)<br>جاوا خالص · کار آفلاین و آنلاین · اندروید ۵ تا ۱۷"] <-->|"API همگام‌سازی و دریافت آپدیت"| B["پرتال وب و هسته مرکزی (web-portal)<br>Node.js · node:sqlite · پنل معلم و دانش‌آموز"]
    A <-->|"ورود به کلاس تعاملی"| C["سرویس کلاس زنده (live-class)<br>LiveKit WebRTC · تخته سفید · چت · نظرسنجی"]
    D["مرورگر دانش‌آموز و پنل معلم"] <-->|"وب اپلیکیشن هم‌رنگ"| B
    D <-->|"اتصال مستقیم و لینک مهمان"| C
```

## بخش‌های پروژه

### ۱. اپلیکیشن بومی اندروید (`android/`)
اپلیکیشن سبک اندروید (حجم خروجی حدود ۴۶۰ کیلوبایت) بدون وابستگی سنگین خارجی و سازگار با **اندروید ۵.۰ تا ۱۷ (`minSdk 21`, `targetSdk 35`)**:
- **بانک جامع ۹۱۷ سوال تستی و تشریحی** برای فصل‌های هفتم، هشتم و نهم با پاسخنامه تشریحی و نشان‌کردن سوال‌ها (قابل استفاده بدون اینترنت).
- **درسنامه طبقه‌بندی‌شده** همراه با نکات طلایی، خودآزمایی، تله‌های امتحانی و پخش ویدئوهای آموزشی.
- **آزمایشگاه تعاملی آفلاین ریاضی** (غربال اعداد اول، هندسه، جبر، توان و ریشه) با پشتیبانی حالت شب و روز.
- **چالش سرعت ۶۰ ثانیه‌ای**، **فلش‌کارت سه‌بعدی**، **فرمول‌نامه جیبی** و **کمک‌یار محاسبات** (تجزیه، ب.م.م، ک.م.م، ساده کردن رادیکال).
- **همگام‌سازی دوطرفه با سایت:** ورود با کد مدرسه و کد ملی، حل تمرین‌های کلاسی معلم، ارسال عکس برگه تمرین، ثبت مطالعه و دریافت نمره تشویقی.
- **بروزرسانی مستقیم داخل برنامه (`AppUpdater`):** بررسی خودکار نسخه جدید از سرور، نمایش درصد دانلود و راه‌اندازی امن نصاب اندروید با `AppFileProvider`.

### ۲. پرتال وب و پنل معلم (`web-portal/`)
سرور سبک با Node.js و دیتابیس `node:sqlite`:
- مدیریت کلاس‌ها، مدارس، آزمون‌ها و تمرین‌های اختصاصی یا تصحیح برگه‌های تشریحی.
- بازبینی کارنامه، امتیاز تشویقی پلکانی، ثبت زمان مطالعه و جدول رتبه‌بندی کلاس.
- سرو فایل دانلود مستقیم اپلیکیشن و تنظیمات زنده از جدول `site_settings`.

### ۳. کلاس صوتی زنده و تخته سفید (`live-class/`)
سرویس مستقل ارتباط زنده بر پایه **LiveKit WebRTC**:
- برگزاری کلاس صوتی زنده، مدیریت دسترسی میکروفون دانش‌آموزان، دست بالابردن و چت کلاسی.
- تخته سفید تعاملی چندصفحه‌ای، اشتراک صفحه، ارسال فایل، نظرسنجی زنده و امکان ورود مهمان با لینک اختصاصی.

---

## راه‌اندازی و اجرا

### پیش‌نیاز پرتال وب (`web-portal`)
> در مخزن عمومی، فهرست دانش‌آموزان و اطلاعات واقعی مدارس حذف شده و یک نمونه آزمایشی در `rosters_data.js` قرار دارد.

```bash
cd web-portal
export TEACHER_PASSCODE="your-passcode"
node server.js
```

### سرویس کلاس زنده (`live-class`)
```bash
cd live-class
export TEACHER_PASSCODE="your-passcode"
export LIVEKIT_API_KEY="your-key"
export LIVEKIT_API_SECRET="your-secret"
node server.js
```

### ساخت APK اندروید (`android`)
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

## English Overview

**Madar Riazi (Riaziamoz)** is a self-hosted Persian math education platform for middle-school students (grades 7–9), built as three synchronized modules:

- **`android/`:** Lightweight (~460 KB) zero-dependency native Java Android app supporting **Android 5.0 through Android 17** (`minSdk 21`, `targetSdk 35`). Includes an offline 917-question bank, interactive math labs served over a local virtual origin, 60-second speed challenges, 3D flashcards, bidirectional sync with the web portal, and an in-app APK updater (`AppUpdater` + `AppFileProvider`).
- **`web-portal/`:** Minimal `Node.js` + `node:sqlite` backend and teacher/student web app for managing classes, homework assignments, descriptive photo grading, study logs, and live app settings.
- **`live-class/`:** Isolated **LiveKit WebRTC** voice classroom with a multi-page interactive whiteboard, screen sharing, chat, polls, and guest join links.

Download the latest signed Android release from [GitHub Releases](https://github.com/alijalayer/madar-riazi/releases/latest) or visit the live web portal at [riazi.cringeworld.ir](https://riazi.cringeworld.ir).

