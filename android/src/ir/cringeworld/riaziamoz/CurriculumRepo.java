package ir.cringeworld.riaziamoz;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class CurriculumRepo {

    public static final String[] CHAPTER_ORDER = {"g7-ch4", "g7-ch5", "g8-ch4", "g9-ch4"};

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
                                // Keep bundled openPractice/descriptivePractice if live catalog doesn't embed the full 220+ bank
                                if (!liveObj.has("openPractice") || liveObj.optJSONArray("openPractice") == null || liveObj.optJSONArray("openPractice").length() == 0) {
                                    if (existing.has("openPractice")) liveObj.put("openPractice", existing.getJSONArray("openPractice"));
                                }
                                if (!liveObj.has("descriptivePractice") || liveObj.optJSONArray("descriptivePractice") == null || liveObj.optJSONArray("descriptivePractice").length() == 0) {
                                    if (existing.has("descriptivePractice")) liveObj.put("descriptivePractice", existing.getJSONArray("descriptivePractice"));
                                }
                            }
                            chapters.put(k, liveObj);
                        }
                    }
                } catch (Exception ignored) {}
            }

            // Merge live synced practice banks (917+ questions) from website cache
            if (store != null) {
                for (String key : new ArrayList<>(chapters.keySet())) {
                    String lp = store.getLivePracticeJson(key);
                    if (!lp.isEmpty()) {
                        try {
                            JSONObject pObj = new JSONObject(lp);
                            JSONObject chObj = chapters.get(key);
                            if (chObj != null) {
                                if (pObj.has("openPractice")) chObj.put("openPractice", pObj.getJSONArray("openPractice"));
                                if (pObj.has("descriptivePractice")) chObj.put("descriptivePractice", pObj.getJSONArray("descriptivePractice"));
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

    public JSONObject getChapter(String key) {
        ensureLoaded();
        JSONObject ch = chapters.get(key);
        if (ch != null) return ch;
        return chapters.isEmpty() ? null : chapters.values().iterator().next();
    }

    public String getShortChapterLabel(String key) {
        switch (key) {
            case "g7-ch4": return "هفتم • فصل ۴";
            case "g7-ch5": return "هفتم • فصل ۵";
            case "g8-ch4": return "هشتم • فصل ۴";
            case "g9-ch4": return "نهم • فصل ۴";
            default: {
                JSONObject ch = chapters.get(key);
                return ch != null ? ch.optString("title", key) : key;
            }
        }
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
}
