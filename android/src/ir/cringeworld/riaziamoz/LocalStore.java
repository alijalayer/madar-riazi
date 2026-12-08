package ir.cringeworld.riaziamoz;

import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

public class LocalStore extends SQLiteOpenHelper {

    private static final String DB_NAME = "riaziamoz_local.db";
    private static final int DB_VER = 3;
    private static final String PREF_NAME = "riaziamoz_prefs";

    private final SharedPreferences prefs;

    public LocalStore(Context ctx) {
        super(ctx.getApplicationContext(), DB_NAME, null, DB_VER);
        this.prefs = ctx.getApplicationContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE IF NOT EXISTS practice_answers (" +
                "chapter_key TEXT NOT NULL, " +
                "question_id TEXT NOT NULL, " +
                "selected_option INTEGER NOT NULL, " +
                "is_correct INTEGER NOT NULL, " +
                "synced INTEGER NOT NULL DEFAULT 0, " +
                "updated_at INTEGER NOT NULL, " +
                "PRIMARY KEY (chapter_key, question_id))");

        db.execSQL("CREATE TABLE IF NOT EXISTS server_completions (" +
                "chapter_key TEXT NOT NULL, " +
                "question_id TEXT NOT NULL, " +
                "is_correct INTEGER NOT NULL, " +
                "PRIMARY KEY (chapter_key, question_id))");

        db.execSQL("CREATE TABLE IF NOT EXISTS bookmarks (" +
                "chapter_key TEXT NOT NULL, " +
                "question_id TEXT NOT NULL, " +
                "saved_at INTEGER NOT NULL, " +
                "PRIMARY KEY (chapter_key, question_id))");

        db.execSQL("CREATE TABLE IF NOT EXISTS study_logs (" +
                "id INTEGER PRIMARY KEY AUTOINCREMENT, " +
                "minutes INTEGER NOT NULL, " +
                "topic TEXT NOT NULL, " +
                "study_date TEXT NOT NULL, " +
                "synced INTEGER NOT NULL DEFAULT 0, " +
                "created_at INTEGER NOT NULL)");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        onCreate(db);
    }

    public String getAccountCookie() {
        return prefs.getString("account_cookie", "");
    }

    public void setAccountCookie(String cookie) {
        prefs.edit().putString("account_cookie", cookie == null ? "" : cookie).apply();
    }

    public String getStudentSessionCookie() {
        return prefs.getString("student_session_cookie", "");
    }

    public void setStudentSessionCookie(String cookie) {
        prefs.edit().putString("student_session_cookie", cookie == null ? "" : cookie).apply();
    }

    public void saveProfileJson(String json) {
        prefs.edit().putString("cached_profile_json", json == null ? "" : json).apply();
    }

    public String getCachedProfileJson() {
        return prefs.getString("cached_profile_json", "");
    }

    public void saveSettingsJson(String json) {
        prefs.edit().putString("cached_settings_json", json == null ? "" : json).apply();
    }

    public String getCachedSettingsJson() {
        return prefs.getString("cached_settings_json", "");
    }

    public boolean isDarkMode() {
        return prefs.getBoolean("dark_mode", false);
    }

    public void setDarkMode(boolean dark) {
        prefs.edit().putBoolean("dark_mode", dark).apply();
    }

    public int getBestSpeedScore() {
        return prefs.getInt("best_speed_score", 0);
    }

    public void updateBestSpeedScore(int score) {
        if (score > getBestSpeedScore()) {
            prefs.edit().putInt("best_speed_score", score).apply();
        }
    }

    public int getFlashcardMasteredCount() {
        return prefs.getInt("flashcard_mastered_count", 0);
    }

    public void incrementFlashcardMastered() {
        prefs.edit().putInt("flashcard_mastered_count", getFlashcardMasteredCount() + 1).apply();
    }

    public int getDailyStreak() {
        return prefs.getInt("daily_streak", 1);
    }

    public void recordDailyActivity(String todayYmd) {
        String last = prefs.getString("last_active_date", "");
        if (todayYmd.equals(last)) return;
        int cur = prefs.getInt("daily_streak", 0);
        prefs.edit().putString("last_active_date", todayYmd).putInt("daily_streak", Math.max(1, cur + 1)).apply();
    }

    public boolean toggleBookmark(String chapterKey, String questionId) {
        SQLiteDatabase db = getWritableDatabase();
        boolean exists = false;
        try (Cursor c = db.rawQuery("SELECT 1 FROM bookmarks WHERE chapter_key=? AND question_id=?", new String[]{chapterKey, questionId})) {
            exists = c.moveToFirst();
        }
        if (exists) {
            db.delete("bookmarks", "chapter_key=? AND question_id=?", new String[]{chapterKey, questionId});
            return false;
        } else {
            ContentValues cv = new ContentValues();
            cv.put("chapter_key", chapterKey);
            cv.put("question_id", questionId);
            cv.put("saved_at", System.currentTimeMillis());
            db.insertWithOnConflict("bookmarks", null, cv, SQLiteDatabase.CONFLICT_REPLACE);
            return true;
        }
    }

    public Set<String> getBookmarkedIds(String chapterKey) {
        Set<String> out = new HashSet<>();
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor c = db.rawQuery("SELECT question_id FROM bookmarks WHERE chapter_key=?", new String[]{chapterKey})) {
            while (c.moveToNext()) out.add(c.getString(0));
        } catch (Exception ignored) {}
        return out;
    }

    public void setLiveChaptersJson(String json) { saveLiveChaptersJson(json); }

    public void saveLiveChaptersJson(String json) {
        prefs.edit().putString("live_chapters_json", json == null ? "" : json).apply();
    }

    public String getLiveChaptersJson() {
        return prefs.getString("live_chapters_json", "");
    }

    public void saveLivePracticeJson(String chapterKey, String json) {
        prefs.edit().putString("live_practice_" + chapterKey, json == null ? "" : json).apply();
    }

    public String getLivePracticeJson(String chapterKey) {
        return prefs.getString("live_practice_" + chapterKey, "");
    }

    public void replaceServerCompletions(JSONArray arr) {
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            db.delete("server_completions", null, null);
            if (arr != null) {
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject o = arr.optJSONObject(i);
                    if (o == null) continue;
                    ContentValues cv = new ContentValues();
                    cv.put("chapter_key", o.optString("chapter_key"));
                    cv.put("question_id", o.optString("question_key"));
                    cv.put("is_correct", o.optInt("is_correct", 0) == 1 ? 1 : 0);
                    db.insertWithOnConflict("server_completions", null, cv, SQLiteDatabase.CONFLICT_REPLACE);
                }
            }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
    }

    public Map<String, Integer> getServerCompletions(String chapterKey) {
        Map<String, Integer> map = new HashMap<>();
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor c = db.rawQuery("SELECT question_id, is_correct FROM server_completions WHERE chapter_key=?", new String[]{chapterKey})) {
            while (c.moveToNext()) {
                map.put(c.getString(0), c.getInt(1));
            }
        } catch (Exception ignored) {}
        return map;
    }

    public void saveSelectedChapter(String key) {
        prefs.edit().putString("selected_chapter", key).apply();
    }

    public String getSelectedChapter() {
        return prefs.getString("selected_chapter", "g7-ch5");
    }

    public void saveActiveBaseUrl(String baseUrl) {
        prefs.edit().putString("active_base_url", baseUrl).apply();
    }

    public String getActiveBaseUrl() {
        return prefs.getString("active_base_url", "https://riazi.cringeworld.ir");
    }

    public boolean wasLiveNotifiedRecently() {
        long last = prefs.getLong("last_live_notified_at", 0);
        return (System.currentTimeMillis() - last) < 10 * 60 * 1000L;
    }

    public void markLiveNotifiedNow() {
        prefs.edit().putLong("last_live_notified_at", System.currentTimeMillis()).apply();
    }

    public Set<String> getKnownSessionIds() {
        return new HashSet<>(prefs.getStringSet("known_session_ids", new HashSet<String>()));
    }

    public void saveKnownSessionIds(Set<String> ids) {
        prefs.edit().putStringSet("known_session_ids", ids).apply();
    }

    public void clearAuth() {
        prefs.edit()
                .remove("account_cookie")
                .remove("student_session_cookie")
                .remove("cached_profile_json")
                .apply();
        try {
            SQLiteDatabase db = getWritableDatabase();
            db.delete("server_completions", null, null);
        } catch (Exception ignored) {}
    }

    // --- Offline + Online Practice Answers ---
    public void savePracticeAnswer(String chapterKey, String questionId, int selectedOption, boolean isCorrect, boolean synced) {
        SQLiteDatabase db = getWritableDatabase();
        ContentValues cv = new ContentValues();
        cv.put("chapter_key", chapterKey);
        cv.put("question_id", questionId);
        cv.put("selected_option", selectedOption);
        cv.put("is_correct", isCorrect ? 1 : 0);
        cv.put("synced", synced ? 1 : 0);
        cv.put("updated_at", System.currentTimeMillis());
        db.insertWithOnConflict("practice_answers", null, cv, SQLiteDatabase.CONFLICT_REPLACE);
    }

    public void markPracticeSynced(String chapterKey, String questionId) {
        SQLiteDatabase db = getWritableDatabase();
        ContentValues cv = new ContentValues();
        cv.put("synced", 1);
        db.update("practice_answers", cv, "chapter_key=? AND question_id=?", new String[]{chapterKey, questionId});
    }

    public Map<String, Integer> getPracticeSelections(String chapterKey) {
        Map<String, Integer> map = new HashMap<>();
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor c = db.rawQuery("SELECT question_id, selected_option FROM practice_answers WHERE chapter_key=?", new String[]{chapterKey})) {
            while (c.moveToNext()) {
                map.put(c.getString(0), c.getInt(1));
            }
        }
        return map;
    }

    public int getTotalOfflineCorrectCount() {
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor c = db.rawQuery("SELECT COUNT(*) FROM practice_answers WHERE is_correct=1", null)) {
            if (c.moveToFirst()) return c.getInt(0);
        }
        return 0;
    }

    public JSONArray getUnsyncedPracticeAnswers() {
        JSONArray arr = new JSONArray();
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor c = db.rawQuery("SELECT chapter_key, question_id, is_correct FROM practice_answers WHERE synced=0 LIMIT 30", null)) {
            while (c.moveToNext()) {
                JSONObject o = new JSONObject();
                try {
                    o.put("chapter_key", c.getString(0));
                    o.put("question_id", c.getString(1));
                    o.put("is_correct", c.getInt(2) == 1);
                    arr.put(o);
                } catch (Exception ignored) {}
            }
        }
        return arr;
    }

    // --- Offline Study Logs ---
    public long addLocalStudyLog(int minutes, String topic, String studyDate, boolean synced) {
        SQLiteDatabase db = getWritableDatabase();
        ContentValues cv = new ContentValues();
        cv.put("minutes", minutes);
        cv.put("topic", topic);
        cv.put("study_date", studyDate);
        cv.put("synced", synced ? 1 : 0);
        cv.put("created_at", System.currentTimeMillis());
        return db.insert("study_logs", null, cv);
    }

    public int getUnsyncedStudyMinutes() {
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor c = db.rawQuery("SELECT COALESCE(SUM(minutes), 0) FROM study_logs WHERE synced=0", null)) {
            if (c.moveToFirst()) return c.getInt(0);
        }
        return 0;
    }

    public JSONArray getUnsyncedStudyLogs() {
        JSONArray arr = new JSONArray();
        SQLiteDatabase db = getReadableDatabase();
        try (Cursor c = db.rawQuery("SELECT id, minutes, topic FROM study_logs WHERE synced=0 ORDER BY id ASC LIMIT 20", null)) {
            while (c.moveToNext()) {
                JSONObject o = new JSONObject();
                try {
                    o.put("id", c.getLong(0));
                    o.put("minutes", c.getInt(1));
                    o.put("topic", c.getString(2));
                    arr.put(o);
                } catch (Exception ignored) {}
            }
        }
        return arr;
    }

    public void markStudyLogSynced(long id) {
        SQLiteDatabase db = getWritableDatabase();
        ContentValues cv = new ContentValues();
        cv.put("synced", 1);
        db.update("study_logs", cv, "id=?", new String[]{String.valueOf(id)});
    }
}
