package ir.cringeworld.riaziamoz;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

public class ApiClient {

    public static final String PRIMARY_BASE = "https://riazi.cringeworld.ir";
    public static final String FALLBACK_BASE = "http://91.220.113.69";
    public static final String VOICE_STATE_URL = "https://voice-test.cringeworld.ir/api/state";

    private final Context ctx;
    private final LocalStore store;

    public static class ApiResult {
        public final int status;
        public final JSONObject json;
        public final String error;

        public ApiResult(int status, JSONObject json, String error) {
            this.status = status;
            this.json = json;
            this.error = error;
        }

        public boolean ok() {
            return status >= 200 && status < 300 && json != null;
        }
    }

    public ApiClient(Context ctx, LocalStore store) {
        this.ctx = ctx.getApplicationContext();
        this.store = store;
    }

    private String buildCookieHeader() {
        String acc = store.getAccountCookie();
        String stu = store.getStudentSessionCookie();
        StringBuilder sb = new StringBuilder();
        if (!acc.isEmpty()) sb.append(acc);
        if (!stu.isEmpty()) {
            if (sb.length() > 0) sb.append("; ");
            sb.append(stu);
        }
        return sb.toString();
    }

    private void saveCookiesFromHeaders(Map<String, List<String>> headers) {
        if (headers == null) return;
        for (Map.Entry<String, List<String>> entry : headers.entrySet()) {
            if (entry.getKey() == null || !entry.getKey().equalsIgnoreCase("Set-Cookie")) continue;
            for (String raw : entry.getValue()) {
                String pair = raw.split(";", 2)[0].trim();
                if (pair.startsWith("madar_account_token=")) {
                    String val = pair.substring("madar_account_token=".length());
                    store.setAccountCookie(val.isEmpty() ? "" : pair);
                } else if (pair.startsWith("student_token=") || pair.startsWith("student_session=")) {
                    int eq = pair.indexOf('=');
                    String val = eq >= 0 ? pair.substring(eq + 1) : "";
                    store.setStudentSessionCookie(val.isEmpty() ? "" : pair);
                }
            }
        }
    }

    private String readAll(InputStream is) throws IOException {
        if (is == null) return "";
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = is.read(buf)) != -1) {
            bos.write(buf, 0, n);
        }
        return new String(bos.toByteArray(), StandardCharsets.UTF_8);
    }

    public ApiResult requestJson(String path, String method, JSONObject body) {
        String[] bases = store.getActiveBaseUrl().equals(FALLBACK_BASE)
                ? new String[]{FALLBACK_BASE, PRIMARY_BASE}
                : new String[]{PRIMARY_BASE, FALLBACK_BASE};

        Exception lastErr = null;
        for (String base : bases) {
            try {
                ApiResult res = singleJsonRequest(base + path, method, body);
                store.saveActiveBaseUrl(base);
                return res;
            } catch (Exception e) {
                lastErr = e;
            }
        }
        return new ApiResult(0, null, "اتصال به اینترنت یا سرور برقرار نشد. در حالت آفلاین می‌توانید از درسنامه، آزمایشگاه و بانک تمرین استفاده کنید.");
    }

    private ApiResult singleJsonRequest(String fullUrl, String method, JSONObject body) throws Exception {
        HttpURLConnection conn = (HttpURLConnection) new URL(fullUrl).openConnection();
        conn.setRequestMethod(method);
        conn.setConnectTimeout(12000);
        conn.setReadTimeout(18000);
        conn.setInstanceFollowRedirects(false);
        conn.setRequestProperty("Accept", "application/json");
        String cookie = buildCookieHeader();
        if (!cookie.isEmpty()) {
            conn.setRequestProperty("Cookie", cookie);
        }

        if (body != null) {
            byte[] data = body.toString().getBytes(StandardCharsets.UTF_8);
            conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            conn.setFixedLengthStreamingMode(data.length);
            try (OutputStream os = conn.getOutputStream()) {
                os.write(data);
            }
        }

        int code = conn.getResponseCode();
        saveCookiesFromHeaders(conn.getHeaderFields());
        String raw = readAll(code >= 400 ? conn.getErrorStream() : conn.getInputStream());
        conn.disconnect();

        JSONObject json = null;
        try {
            if (!raw.isEmpty()) json = new JSONObject(raw);
        } catch (Exception ignored) {}

        String errMsg = "";
        if (code < 200 || code >= 300) {
            errMsg = (json != null && json.has("error"))
                    ? json.optString("error", "")
                    : translateHttpStatus(code);
        }
        return new ApiResult(code, json, errMsg);
    }

    public static String translateHttpStatus(int status) {
        switch (status) {
            case 400: return "اطلاعات ارسالی نامعتبر است.";
            case 401: return "نشست شما منقضی شده است؛ لطفاً دوباره وارد شوید.";
            case 403: return "دسترسی مجاز نیست یا مهلت تمرین تمام شده است.";
            case 404: return "مورد درخواستی یافت نشد.";
            case 429: return "تعداد درخواست‌ها زیاد است؛ چند دقیقه بعد تلاش کنید.";
            default: return status >= 500 ? "سرور موقتاً در دسترس نیست؛ لطفاً لحظاتی دیگر تلاش کنید." : "خطا در ارتباط با سرور.";
        }
    }

    public ApiResult login(String schoolCode, String nationalId) {
        try {
            JSONObject body = new JSONObject();
            body.put("school_code", Fa.toLatinDigits(schoolCode).trim());
            body.put("national_id", Fa.toLatinDigits(nationalId).trim());
            ApiResult res = requestJson("/api/auth/student-login", "POST", body);
            if (res.ok() && res.json.has("profile")) {
                JSONObject p = res.json.optJSONObject("profile");
                if (p != null) {
                    store.saveProfileJson(p.toString());
                    store.replaceServerCompletions(p.optJSONArray("practice_completions"));
                }
            }
            return res;
        } catch (Exception e) {
            return new ApiResult(0, null, "خطا در آماده‌سازی اطلاعات ورود.");
        }
    }

    public ApiResult fetchProfile() {
        ApiResult res = requestJson("/api/student/profile", "GET", null);
        if (res.ok() && res.json.has("profile")) {
            JSONObject p = res.json.optJSONObject("profile");
            if (p != null) {
                store.saveProfileJson(p.toString());
                store.replaceServerCompletions(p.optJSONArray("practice_completions"));
            }
        } else if (res.status == 401) {
            store.clearAuth();
        }
        return res;
    }

    public ApiResult fetchSiteSettings() {
        ApiResult res = requestJson("/api/public/settings", "GET", null);
        if (res.ok() && res.json.has("settings")) {
            JSONObject st = res.json.optJSONObject("settings");
            if (st != null) store.saveSettingsJson(st.toString());
        }
        return res;
    }

    public boolean syncCatalogAndBanks(CurriculumRepo repo) {
        boolean updated = false;
        ApiResult chRes = requestJson("/api/public/chapters", "GET", null);
        if (chRes.ok() && chRes.json.has("chapters")) {
            JSONObject chs = chRes.json.optJSONObject("chapters");
            if (chs != null) {
                store.saveLiveChaptersJson(chs.toString());
                updated = true;
            }
        }
        String activeKey = store.getSelectedChapter();
        if (activeKey != null && !activeKey.isEmpty()) {
            ApiResult pRes = requestJson("/api/public/practice/" + activeKey, "GET", null);
            if (pRes.ok() && pRes.json != null) {
                store.saveLivePracticeJson(activeKey, pRes.json.toString());
                updated = true;
            }
        }
        if (updated && repo != null) repo.reload();
        return updated;
    }

    public void logout() {
        try {
            requestJson("/api/auth/student-logout", "POST", new JSONObject());
        } catch (Exception ignored) {}
        store.clearAuth();
    }

    public ApiResult enterSession(int sessionId) {
        try {
            JSONObject body = new JSONObject();
            body.put("session_id", sessionId);
            return requestJson("/api/student/session/enter", "POST", body);
        } catch (Exception e) {
            return new ApiResult(0, null, "خطا در باز کردن تمرین.");
        }
    }

    public ApiResult saveAnswer(int questionId, Integer selectedOption, String textAnswer) {
        try {
            JSONObject body = new JSONObject();
            body.put("questionId", questionId);
            body.put("question_id", questionId);
            if (selectedOption != null) {
                body.put("selectedOption", selectedOption);
                body.put("selected_option", selectedOption);
            }
            if (textAnswer != null) {
                body.put("textAnswer", textAnswer);
                body.put("text_answer", textAnswer);
            }
            return requestJson("/api/student/answer", "POST", body);
        } catch (Exception e) {
            return new ApiResult(0, null, "خطا در ذخیره پاسخ.");
        }
    }

    public ApiResult finalizeSession() {
        return requestJson("/api/student/submit", "POST", new JSONObject());
    }

    public ApiResult syncPracticeAnswer(String chapterKey, String questionKey, boolean isCorrect) {
        try {
            JSONObject body = new JSONObject();
            body.put("chapter_key", chapterKey);
            body.put("question_key", questionKey);
            body.put("is_correct", isCorrect);
            return requestJson("/api/student/practice-answer", "POST", body);
        } catch (Exception e) {
            return new ApiResult(0, null, "خطا در ثبت تمرین.");
        }
    }

    public ApiResult submitStudyLog(int minutes, String topic) {
        try {
            JSONObject body = new JSONObject();
            body.put("minutes", minutes);
            body.put("topic", topic);
            return requestJson("/api/student/study-log", "POST", body);
        } catch (Exception e) {
            return new ApiResult(0, null, "خطا در ثبت ساعت مطالعه.");
        }
    }

    public void flushOfflineQueues() {
        if (store.getAccountCookie().isEmpty()) return;
        JSONArray pArr = store.getUnsyncedPracticeAnswers();
        for (int i = 0; i < pArr.length(); i++) {
            try {
                JSONObject o = pArr.getJSONObject(i);
                ApiResult r = syncPracticeAnswer(o.getString("chapter_key"), o.getString("question_id"), o.getBoolean("is_correct"));
                if (r.ok()) store.markPracticeSynced(o.getString("chapter_key"), o.getString("question_id"));
                else if (r.status == 0) break;
            } catch (Exception ignored) {}
        }
        JSONArray sArr = store.getUnsyncedStudyLogs();
        for (int i = 0; i < sArr.length(); i++) {
            try {
                JSONObject o = sArr.getJSONObject(i);
                ApiResult r = submitStudyLog(o.getInt("minutes"), o.getString("topic"));
                if (r.ok()) store.markStudyLogSynced(o.getLong("id"));
                else if (r.status == 0) break;
            } catch (Exception ignored) {}
        }
    }

    public ApiResult uploadDocumentOrImage(int questionId, Uri fileUri) {
        String mime = ctx.getContentResolver().getType(fileUri);
        boolean isPdf = mime != null && mime.toLowerCase().contains("pdf");
        byte[] fileBytes;
        String fileName = "sheet.jpg";
        String partMime = "image/jpeg";

        if (isPdf) {
            try (InputStream is = ctx.getContentResolver().openInputStream(fileUri)) {
                if (is == null) return new ApiResult(0, null, "امکان خواندن فایل PDF وجود ندارد.");
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                int total = 0;
                while ((n = is.read(buf)) != -1) {
                    total += n;
                    if (total > 12 * 1024 * 1024) {
                        return new ApiResult(0, null, "حجم فایل PDF نباید بیش از ۱۲ مگابایت باشد.");
                    }
                    bos.write(buf, 0, n);
                }
                fileBytes = bos.toByteArray();
                fileName = "sheet.pdf";
                partMime = "application/pdf";
            } catch (Exception e) {
                return new ApiResult(0, null, "خطا در خواندن فایل PDF انتخاب‌شده.");
            }
        } else {
            try {
                fileBytes = compressImageUri(fileUri);
            } catch (Exception e) {
                return new ApiResult(0, null, "امکان خواندن یا فشرده‌سازی تصویر انتخاب‌شده وجود ندارد.");
            }
        }

        if (fileBytes == null || fileBytes.length == 0) {
            return new ApiResult(0, null, "فایل انتخاب‌شده خالی یا نامعتبر است.");
        }

        String path = "/api/student/upload?questionId=" + questionId + "&append=1";
        String[] bases = store.getActiveBaseUrl().equals(FALLBACK_BASE)
                ? new String[]{FALLBACK_BASE, PRIMARY_BASE}
                : new String[]{PRIMARY_BASE, FALLBACK_BASE};

        for (String base : bases) {
            try {
                ApiResult res = singleMultipartUpload(base + path, fileBytes, fileName, partMime);
                store.saveActiveBaseUrl(base);
                return res;
            } catch (Exception ignored) {}
        }
        return new ApiResult(0, null, "آپلود فایل ناموفق بود؛ لطفاً اتصال اینترنت را بررسی کنید.");
    }

    private byte[] compressImageUri(Uri uri) throws IOException {
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        try (InputStream is = ctx.getContentResolver().openInputStream(uri)) {
            if (is == null) return null;
            BitmapFactory.decodeStream(is, null, bounds);
        }
        int sample = 1;
        int maxSide = Math.max(bounds.outWidth, bounds.outHeight);
        while (maxSide / sample > 2000) {
            sample *= 2;
        }
        BitmapFactory.Options opts = new BitmapFactory.Options();
        opts.inSampleSize = sample;
        Bitmap bmp;
        try (InputStream is = ctx.getContentResolver().openInputStream(uri)) {
            if (is == null) return null;
            bmp = BitmapFactory.decodeStream(is, null, opts);
        }
        if (bmp == null) return null;

        int rotation = 0;
        try (InputStream exifIs = ctx.getContentResolver().openInputStream(uri)) {
            if (exifIs != null && android.os.Build.VERSION.SDK_INT >= 24) {
                ExifInterface exif = new ExifInterface(exifIs);
                int ori = exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                if (ori == ExifInterface.ORIENTATION_ROTATE_90) rotation = 90;
                else if (ori == ExifInterface.ORIENTATION_ROTATE_180) rotation = 180;
                else if (ori == ExifInterface.ORIENTATION_ROTATE_270) rotation = 270;
            }
        } catch (Exception ignored) {}

        int w = bmp.getWidth(), h = bmp.getHeight();
        int maxDim = 1400;
        if (w > maxDim || h > maxDim || rotation != 0) {
            Matrix m = new Matrix();
            if (w > maxDim || h > maxDim) {
                float scale = (float) maxDim / Math.max(w, h);
                m.postScale(scale, scale);
            }
            if (rotation != 0) {
                m.postRotate(rotation);
            }
            Bitmap transformed = Bitmap.createBitmap(bmp, 0, 0, w, h, m, true);
            if (transformed != bmp) bmp.recycle();
            bmp = transformed;
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        bmp.compress(Bitmap.CompressFormat.JPEG, 78, out);
        bmp.recycle();
        return out.toByteArray();
    }

    private ApiResult singleMultipartUpload(String fullUrl, byte[] fileBytes, String filename, String partMime) throws Exception {
        String boundary = "----MadarBoundary" + System.currentTimeMillis();
        byte[] head = ("--" + boundary + "\r\n" +
                "Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\n" +
                "Content-Type: " + partMime + "\r\n\r\n").getBytes(StandardCharsets.UTF_8);
        byte[] tail = ("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8);

        HttpURLConnection conn = (HttpURLConnection) new URL(fullUrl).openConnection();
        conn.setRequestMethod("POST");
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(45000);
        conn.setDoOutput(true);
        conn.setRequestProperty("Accept", "application/json");
        conn.setRequestProperty("Content-Type", "multipart/form-data; boundary=" + boundary);
        String cookie = buildCookieHeader();
        if (!cookie.isEmpty()) conn.setRequestProperty("Cookie", cookie);
        conn.setFixedLengthStreamingMode(head.length + fileBytes.length + tail.length);

        try (OutputStream os = conn.getOutputStream()) {
            os.write(head);
            os.write(fileBytes);
            os.write(tail);
        }

        int code = conn.getResponseCode();
        saveCookiesFromHeaders(conn.getHeaderFields());
        String raw = readAll(code >= 400 ? conn.getErrorStream() : conn.getInputStream());
        conn.disconnect();

        JSONObject json = null;
        try { if (!raw.isEmpty()) json = new JSONObject(raw); } catch (Exception ignored) {}
        String err = (code < 200 || code >= 300)
                ? ((json != null && json.has("error")) ? json.optString("error", "") : translateHttpStatus(code))
                : "";
        return new ApiResult(code, json, err);
    }

    public JSONObject fetchLiveRoomState() {
        try {
            HttpURLConnection conn = (HttpURLConnection) new URL(VOICE_STATE_URL).openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(6000);
            conn.setReadTimeout(8000);
            int code = conn.getResponseCode();
            if (code == 200) {
                String raw = readAll(conn.getInputStream());
                conn.disconnect();
                return new JSONObject(raw);
            }
            conn.disconnect();
        } catch (Exception ignored) {}
        return null;
    }

    public String getAbsoluteUploadUrl(String relativeOrFull) {
        if (relativeOrFull == null) return "";
        if (relativeOrFull.startsWith("http")) return relativeOrFull;
        return store.getActiveBaseUrl() + relativeOrFull;
    }
}
