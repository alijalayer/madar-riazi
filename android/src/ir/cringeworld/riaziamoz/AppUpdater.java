package ir.cringeworld.riaziamoz;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * In-app version check, APK downloader with live progress, and Android 5-17 safe package installer.
 */
public final class AppUpdater {

    private static final String UPDATE_FILE_NAME = "riaziamoz-update.apk";
    private static int sessionDismissedVersion = -1;
    private static String pendingInstallFileName = null;

    public static class UpdateInfo {
        public final boolean hasUpdate;
        public final int currentCode;
        public final String currentName;
        public final int remoteCode;
        public final String remoteName;
        public final String notes;
        public final String apkUrl;

        public UpdateInfo(boolean hasUpdate, int currentCode, String currentName, int remoteCode,
                          String remoteName, String notes, String apkUrl) {
            this.hasUpdate = hasUpdate;
            this.currentCode = currentCode;
            this.currentName = currentName;
            this.remoteCode = remoteCode;
            this.remoteName = remoteName;
            this.notes = notes;
            this.apkUrl = apkUrl;
        }
    }

    private AppUpdater() {}

    public static int getInstalledVersionCode(Context ctx) {
        try {
            PackageInfo pi = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            if (Build.VERSION.SDK_INT >= 28) {
                return (int) pi.getLongVersionCode();
            }
            @SuppressWarnings("deprecation")
            int c = pi.versionCode;
            return c;
        } catch (Exception e) {
            return 0;
        }
    }

    public static String getInstalledVersionName(Context ctx) {
        try {
            PackageInfo pi = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
            return pi.versionName != null ? pi.versionName : "3.3.0";
        } catch (Exception e) {
            return "3.3.0";
        }
    }

    public static UpdateInfo readCachedUpdateInfo(Context ctx, LocalStore store) {
        int curCode = getInstalledVersionCode(ctx);
        String curName = getInstalledVersionName(ctx);
        try {
            String raw = store.getCachedSettingsJson();
            if (raw == null || raw.isEmpty()) {
                return new UpdateInfo(false, curCode, curName, 0, "", "", ApiClient.PRIMARY_BASE + "/downloads/riaziamoz.apk");
            }
            JSONObject cfg = new JSONObject(raw);
            int remoteCode = parseSafeInt(cfg.optString("app_version_code", "0"));
            String remoteName = cfg.optString("app_version_name", "");
            String notes = cfg.optString("app_release_notes", "");
            String url = cfg.optString("app_apk_url", ApiClient.PRIMARY_BASE + "/downloads/riaziamoz.apk");
            if (url.isEmpty()) url = ApiClient.PRIMARY_BASE + "/downloads/riaziamoz.apk";
            return new UpdateInfo(remoteCode > curCode, curCode, curName, remoteCode, remoteName, notes, url);
        } catch (Exception e) {
            return new UpdateInfo(false, curCode, curName, 0, "", "", ApiClient.PRIMARY_BASE + "/downloads/riaziamoz.apk");
        }
    }

    public static void handleStartupCheck(Activity activity, LocalStore store) {
        if (activity == null || activity.isFinishing()) return;
        UpdateInfo info = readCachedUpdateInfo(activity, store);
        if (info.hasUpdate && info.remoteCode != sessionDismissedVersion) {
            showUpdateAvailableDialog(activity, info);
        }
    }

    public static void checkManually(final Activity activity, final ApiClient api, final LocalStore store, final Runnable onDone) {
        final Handler h = new Handler(Looper.getMainLooper());
        new Thread(new Runnable() {
            @Override
            public void run() {
                final ApiClient.ApiResult res = api.fetchSiteSettings();
                h.post(new Runnable() {
                    @Override
                    public void run() {
                        if (onDone != null) onDone.run();
                        if (activity.isFinishing()) return;
                        if (!res.ok()) {
                            Fa.toast(activity, "خطا در ارتباط با سرور برای بررسی نسخه جدید.");
                            return;
                        }
                        UpdateInfo info = readCachedUpdateInfo(activity, store);
                        if (info.hasUpdate) {
                            showUpdateAvailableDialog(activity, info);
                        } else {
                            new AlertDialog.Builder(activity)
                                    .setTitle("برنامه به‌روز است")
                                    .setMessage("نسخه فعلی شما (" + Fa.fa(info.currentName) + ") جدیدترین نسخه منتشرشده است.")
                                    .setPositiveButton("باشه", null)
                                    .show();
                        }
                    }
                });
            }
        }).start();
    }

    public static void showUpdateAvailableDialog(final Activity activity, final UpdateInfo info) {
        if (activity == null || activity.isFinishing()) return;
        StringBuilder msg = new StringBuilder();
        msg.append("نسخه فعلی شما: ").append(Fa.fa(info.currentName));
        msg.append("\nنسخه جدید آماده نصب: ").append(Fa.fa(info.remoteName));
        if (info.notes != null && !info.notes.trim().isEmpty()) {
            msg.append("\n\nتغییرات این نسخه:\n").append(info.notes.trim());
        }

        new AlertDialog.Builder(activity)
                .setTitle("بروزرسانی جدید ریاضی‌آموز")
                .setMessage(msg.toString())
                .setPositiveButton("دانلود و نصب مستقیم", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        downloadAndInstall(activity, info.apkUrl);
                    }
                })
                .setNeutralButton("دانلود از مرورگر", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        try {
                            activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(info.apkUrl)));
                        } catch (Exception ignored) {
                            Fa.toast(activity, "مرورگر برای باز کردن لینک پیدا نشد.");
                        }
                    }
                })
                .setNegativeButton("بعداً", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        sessionDismissedVersion = info.remoteCode;
                    }
                })
                .show();
    }

    public static void resumePendingInstallIfAllowed(Activity activity) {
        if (pendingInstallFileName == null || activity == null || activity.isFinishing()) return;
        if (Build.VERSION.SDK_INT >= 26 && !activity.getPackageManager().canRequestPackageInstalls()) {
            return;
        }
        String name = pendingInstallFileName;
        pendingInstallFileName = null;
        File f = AppFileProvider.resolveUpdateFile(activity, name);
        if (f.exists() && isValidApk(f)) {
            launchPackageInstaller(activity, f);
        }
    }

    private static void downloadAndInstall(final Activity activity, final String primaryUrl) {
        LinearLayout box = new LinearLayout(activity);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int pad = Fa.dp(activity, 20);
        box.setPadding(pad, Fa.dp(activity, 14), pad, pad);

        final TextView statusTv = Fa.makeText(activity, "در حال اتصال و دانلود نسخه جدید...", 13.5f, Fa.C_TEXT, false);
        statusTv.setPadding(0, 0, 0, Fa.dp(activity, 12));
        final ProgressBar pb = new ProgressBar(activity, null, android.R.attr.progressBarStyleHorizontal);
        pb.setMax(100);
        pb.setIndeterminate(true);
        pb.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, Fa.dp(activity, 12)));

        final TextView pctTv = Fa.makeText(activity, "۰٪", 13f, Fa.C_INDIGO, true);
        pctTv.setGravity(Gravity.CENTER);
        pctTv.setPadding(0, Fa.dp(activity, 8), 0, 0);

        box.addView(statusTv);
        box.addView(pb);
        box.addView(pctTv);

        final boolean[] cancelled = {false};
        final AlertDialog dlg = new AlertDialog.Builder(activity)
                .setTitle("دریافت بروزرسانی")
                .setView(box)
                .setCancelable(false)
                .setNegativeButton("لغو", new DialogInterface.OnClickListener() {
                    @Override public void onClick(DialogInterface dialog, int which) { cancelled[0] = true; }
                })
                .show();

        final Handler h = new Handler(Looper.getMainLooper());
        new Thread(new Runnable() {
            @Override
            public void run() {
                File outFile = AppFileProvider.resolveUpdateFile(activity, UPDATE_FILE_NAME);
                String[] urls = {
                        primaryUrl,
                        ApiClient.FALLBACK_BASE + "/downloads/riaziamoz.apk"
                };
                boolean ok = false;
                String errMsg = "دانلود نسخه جدید با خطا مواجه شد.";

                for (String u : urls) {
                    if (cancelled[0]) break;
                    if (u == null || u.isEmpty()) continue;
                    HttpURLConnection conn = null;
                    try {
                        conn = (HttpURLConnection) new URL(u).openConnection();
                        conn.setRequestMethod("GET");
                        conn.setConnectTimeout(15000);
                        conn.setReadTimeout(30000);
                        conn.setInstanceFollowRedirects(true);
                        int code = conn.getResponseCode();
                        if (code < 200 || code >= 300) {
                            errMsg = "سرور کد وضعیت " + Fa.fa(code) + " برگرداند.";
                            continue;
                        }
                        final int total = conn.getContentLength();
                        File tmp = new File(outFile.getParentFile(), UPDATE_FILE_NAME + ".part");
                        try (InputStream is = conn.getInputStream();
                             FileOutputStream fos = new FileOutputStream(tmp)) {
                            byte[] buf = new byte[16384];
                            long readSum = 0;
                            int n;
                            while ((n = is.read(buf)) != -1) {
                                if (cancelled[0]) break;
                                fos.write(buf, 0, n);
                                readSum += n;
                                final long rNow = readSum;
                                h.post(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (total > 0) {
                                            int pct = (int) Math.min(100, (rNow * 100L) / total);
                                            pb.setIndeterminate(false);
                                            pb.setProgress(pct);
                                            pctTv.setText(Fa.fa(pct) + "٪ (" + Fa.fa(rNow / 1024) + " کیلوبایت)");
                                        } else {
                                            pctTv.setText(Fa.fa(rNow / 1024) + " کیلوبایت دریافت شد");
                                        }
                                    }
                                });
                            }
                        }
                        if (!cancelled[0]) {
                            if (outFile.exists()) outFile.delete();
                            if (tmp.renameTo(outFile) && isValidApk(outFile)) {
                                ok = true;
                                break;
                            } else {
                                errMsg = "فایل دریافت‌شده معتبر نیست.";
                            }
                        }
                    } catch (Exception e) {
                        errMsg = "خطا در ارتباط با سرور هنگام دانلود.";
                    } finally {
                        if (conn != null) conn.disconnect();
                    }
                }

                final boolean finalOk = ok;
                final String finalErr = errMsg;
                h.post(new Runnable() {
                    @Override
                    public void run() {
                        try { if (dlg.isShowing()) dlg.dismiss(); } catch (Exception ignored) {}
                        if (cancelled[0] || activity.isFinishing()) return;
                        if (!finalOk) {
                            new AlertDialog.Builder(activity)
                                    .setTitle("خطا در دریافت بروزرسانی")
                                    .setMessage(finalErr + "\nمی‌توانید فایل را از مرورگر نیز دریافت کنید.")
                                    .setPositiveButton("دانلود از مرورگر", new DialogInterface.OnClickListener() {
                                        @Override public void onClick(DialogInterface d, int w) {
                                            try {
                                                activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(primaryUrl)));
                                            } catch (Exception ignored) {}
                                        }
                                    })
                                    .setNegativeButton("بستن", null)
                                    .show();
                            return;
                        }
                        triggerInstall(activity, outFile);
                    }
                });
            }
        }).start();
    }

    private static void triggerInstall(final Activity activity, File apkFile) {
        if (Build.VERSION.SDK_INT >= 26 && !activity.getPackageManager().canRequestPackageInstalls()) {
            pendingInstallFileName = apkFile.getName();
            new AlertDialog.Builder(activity)
                    .setTitle("اجازه نصب بروزرسانی")
                    .setMessage("برای نصب مستقیم بروزرسانی‌ها، در صفحه بعدی گزینه «اجازه از این منبع» را برای ریاضی‌آموز فعال کنید و سپس به برنامه برگردید.")
                    .setPositiveButton("باز کردن تنظیمات", new DialogInterface.OnClickListener() {
                        @Override
                        public void onClick(DialogInterface dialog, int which) {
                            try {
                                Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                        Uri.parse("package:" + activity.getPackageName()));
                                activity.startActivity(i);
                            } catch (Exception e) {
                                pendingInstallFileName = null;
                                Fa.toast(activity, "باز کردن تنظیمات نصب انجام نشد.");
                            }
                        }
                    })
                    .setNegativeButton("انصراف", new DialogInterface.OnClickListener() {
                        @Override public void onClick(DialogInterface dialog, int which) { pendingInstallFileName = null; }
                    })
                    .show();
            return;
        }
        launchPackageInstaller(activity, apkFile);
    }

    private static void launchPackageInstaller(Activity activity, File apkFile) {
        try {
            Uri uri = Build.VERSION.SDK_INT >= 24
                    ? AppFileProvider.createUpdateOutputUri(activity, apkFile.getName())
                    : Uri.fromFile(apkFile);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            activity.startActivity(intent);
        } catch (Exception e) {
            Fa.toast(activity, "باز کردن نصب‌کننده اندروید با خطا مواجه شد.");
        }
    }

    private static boolean isValidApk(File f) {
        if (f == null || !f.exists() || f.length() < 100 * 1024L) return false;
        try (FileInputStream fis = new FileInputStream(f)) {
            byte[] hdr = new byte[2];
            return fis.read(hdr) == 2 && hdr[0] == 'P' && hdr[1] == 'K';
        } catch (Exception e) {
            return false;
        }
    }

    private static int parseSafeInt(String s) {
        try {
            return Integer.parseInt(Fa.toLatinDigits(s).trim());
        } catch (Exception e) {
            return 0;
        }
    }
}
