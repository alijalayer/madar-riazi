package ir.cringeworld.riaziamoz;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class CurriculumRepo {

    public static final String[] CHAPTER_ORDER = {
            "g7-ch1", "g7-ch2", "g7-ch3", "g7-ch4", "g7-ch5", "g7-ch6", "g7-ch7", "g7-ch8", "g7-ch9",
            "g8-ch1", "g8-ch2", "g8-ch3", "g8-ch4", "g8-ch5", "g8-ch6", "g8-ch7", "g8-ch8", "g8-ch9",
            "g9-ch1", "g9-ch2", "g9-ch3", "g9-ch4", "g9-ch5", "g9-ch6", "g9-ch7", "g9-ch8"
    };

    private final Context ctx;
    private final LocalStore store;
    private final Map<String, JSONObject> chapters = new LinkedHashMap<>();
    private boolean loaded = false;

    public CurriculumRepo(Context ctx, LocalStore store) {
        this.ctx = ctx.getApplicationContext();
        this.store = store;
    }

    public synchronized void reload() {
        loaded = false;
        chapters.clear();
        ensureLoaded();
    }

    public synchronized void ensureLoaded() {
        if (loaded) return;
        try (InputStream is = ctx.getAssets().open("curriculum_bundle.json")) {
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = is.read(buf)) != -1) {
                bos.write(buf, 0, n);
            }
            JSONObject root = new JSONObject(new String(bos.toByteArray(), StandardCharsets.UTF_8));
            for (String key : CHAPTER_ORDER) {
                if (root.has(key)) {
                    chapters.put(key, root.getJSONObject(key));
                }
            }
            Iterator<String> rootIt = root.keys();
            while (rootIt.hasNext()) {
                String k = rootIt.next();
                if (!chapters.containsKey(k)) {
                    JSONObject obj = root.optJSONObject(k);
                    if (obj != null) chapters.put(k, obj);
                }
            }

            // Merge live synced chapters from website cache if available
            String liveChRaw = store != null ? store.getLiveChaptersJson() : "";
            if (!liveChRaw.isEmpty()) {
                try {
                    JSONObject liveChs = new JSONObject(liveChRaw);
                    Iterator<String> it = liveChs.keys();
                    while (it.hasNext()) {
                        String k = it.next();
                        JSONObject liveObj = liveChs.optJSONObject(k);
                        if (liveObj != null) {
                            JSONObject existing = chapters.get(k);
                            if (existing != null) {
                                if (!liveObj.has("openPractice") || liveObj.optJSONArray("openPractice") == null || liveObj.optJSONArray("openPractice").length() == 0) {
                                    if (existing.has("openPractice")) liveObj.put("openPractice", existing.getJSONArray("openPractice"));
                                }
                                if (!liveObj.has("descriptivePractice") || liveObj.optJSONArray("descriptivePractice") == null || liveObj.optJSONArray("descriptivePractice").length() == 0) {
                                    if (existing.has("descriptivePractice")) liveObj.put("descriptivePractice", existing.getJSONArray("descriptivePractice"));
                                }
                                if (!liveObj.has("lessons") || liveObj.optJSONArray("lessons") == null || liveObj.optJSONArray("lessons").length() == 0) {
                                    if (existing.has("lessons")) liveObj.put("lessons", existing.getJSONArray("lessons"));
                                }
                            }
                            chapters.put(k, liveObj);
                        }
                    }
                } catch (Exception ignored) {}
            }

            // Merge live synced practice banks from website cache
            if (store != null) {
                for (String key : new ArrayList<>(chapters.keySet())) {
                    String lp = store.getLivePracticeJson(key);
                    if (!lp.isEmpty()) {
                        try {
                            JSONObject pObj = new JSONObject(lp);
                            JSONObject chObj = chapters.get(key);
                            if (chObj != null) {
                                JSONArray om = pObj.optJSONArray("openPractice");
                                JSONArray dm = pObj.optJSONArray("descriptivePractice");
                                if (om != null && om.length() > 0) chObj.put("openPractice", om);
                                if (dm != null && dm.length() > 0) chObj.put("descriptivePractice", dm);
                            }
                        } catch (Exception ignored) {}
                    }
                }
            }

            loaded = true;
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public List<JSONObject> getOrderedChapters() {
        ensureLoaded();
        List<JSONObject> out = new ArrayList<>();
        for (String key : CHAPTER_ORDER) {
            if (chapters.containsKey(key)) out.add(chapters.get(key));
        }
        for (Map.Entry<String, JSONObject> e : chapters.entrySet()) {
            boolean seen = false;
            for (String k : CHAPTER_ORDER) if (k.equals(e.getKey())) { seen = true; break; }
            if (!seen) out.add(e.getValue());
        }
        return out;
    }

    public List<JSONObject> getChaptersByGrade(int grade) {
        ensureLoaded();
        List<JSONObject> out = new ArrayList<>();
        for (JSONObject ch : getOrderedChapters()) {
            if (ch.optInt("grade", getGradeForChapter(ch.optString("key"))) == grade) {
                out.add(ch);
            }
        }
        return out;
    }

    public int getGradeForChapter(String key) {
        if (key == null) return 7;
        if (key.startsWith("g8-")) return 8;
        if (key.startsWith("g9-")) return 9;
        return 7;
    }

    public JSONObject getChapter(String key) {
        ensureLoaded();
        JSONObject ch = chapters.get(key);
        if (ch != null) return ch;
        return chapters.isEmpty() ? null : chapters.values().iterator().next();
    }

    public String getShortChapterLabel(String key) {
        ensureLoaded();
        JSONObject ch = chapters.get(key);
        if (ch != null) {
            int g = ch.optInt("grade", getGradeForChapter(key));
            int num = ch.optInt("chapterNum", 0);
            String gLbl = g == 7 ? "هفتم" : g == 8 ? "هشتم" : g == 9 ? "نهم" : ("پایه " + Fa.fa(g));
            if (num > 0) return gLbl + " • فصل " + Fa.fa(num);
            return ch.optString("title", key);
        }
        return key;
    }

    public String getCompactChapterLabel(String key) {
        ensureLoaded();
        JSONObject ch = chapters.get(key);
        if (ch == null) return key;
        String title = ch.optString("title", key);
        // Strip "(کل فصل)" suffix for cleaner mobile chips
        title = title.replace(" (کل فصل)", "").trim();
        return title;
    }

    public int getTotalChapterCount() {
        ensureLoaded();
        return chapters.size();
    }

    public int getTotalLessonCount() {
        ensureLoaded();
        int sum = 0;
        for (JSONObject ch : chapters.values()) {
            JSONArray ls = ch.optJSONArray("lessons");
            if (ls != null) sum += ls.length();
        }
        return sum;
    }

    public int getTotalQuestionCount() {
        ensureLoaded();
        int sum = 0;
        for (JSONObject ch : chapters.values()) {
            JSONArray m = ch.optJSONArray("openPractice");
            JSONArray d = ch.optJSONArray("descriptivePractice");
            if (m != null) sum += m.length();
            if (d != null) sum += d.length();
        }
        return sum;
    }

    public int getTotalLabCount() {
        ensureLoaded();
        Set<String> labs = new HashSet<>();
        for (JSONObject ch : chapters.values()) {
            String lt = ch.optString("labType", "").trim();
            if (!lt.isEmpty()) labs.add(lt);
        }
        return labs.size();
    }
}
