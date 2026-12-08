package ir.cringeworld.riaziamoz;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class LessonView {

    private final Context ctx;
    private final CurriculumRepo repo;
    private final LocalStore store;
    private final Navigator nav;

    private String activeLessonId = "l1"; // l1..l4 | videos
    private final Map<String, Boolean> revealedTryIts = new HashMap<>();

    public interface Navigator {
        void openLabsForChapter(String chapterKey);
        void openPracticeForChapter(String chapterKey);
    }

    public LessonView(Context ctx, CurriculumRepo repo, LocalStore store, Navigator nav) {
        this.ctx = ctx;
        this.repo = repo;
        this.store = store;
        this.nav = nav;
    }

    public View build() {
        final ScrollView scroll = new ScrollView(ctx);
        scroll.setBackgroundColor(Fa.C_BG);
        scroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        final LinearLayout root = new LinearLayout(ctx);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int pad = Fa.dp(ctx, 14);
        root.setPadding(pad, pad, pad, Fa.dp(ctx, 24));
        scroll.addView(root);

        renderContent(root, scroll);
        return scroll;
    }

    private void renderContent(final LinearLayout root, final ScrollView scroll) {
        root.removeAllViews();
        String chKey = store.getSelectedChapter();
        final JSONObject ch = repo.getChapter(chKey);
        if (ch == null) {
            root.addView(Fa.makeText(ctx, "در حال آماده‌سازی درسنامه‌ها...", 15, Fa.C_MUTED, false));
            return;
        }
        final String resolvedKey = ch.optString("key", chKey);

        // 1. Chapter Selector Strip
        HorizontalScrollView chScroll = new HorizontalScrollView(ctx);
        chScroll.setHorizontalScrollBarEnabled(false);
        chScroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout chRow = new LinearLayout(ctx);
        chRow.setOrientation(LinearLayout.HORIZONTAL);
        chRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        List<JSONObject> chapters = repo.getOrderedChapters();
        for (final JSONObject item : chapters) {
            final String k = item.optString("key");
            boolean active = k.equals(resolvedKey);
            Button btn = active
                    ? Fa.makePrimaryBtn(ctx, repo.getShortChapterLabel(k))
                    : Fa.makeOutlineBtn(ctx, repo.getShortChapterLabel(k));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.setMarginStart(Fa.dp(ctx, 8));
            btn.setLayoutParams(lp);
            btn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    store.saveSelectedChapter(k);
                    activeLessonId = "l1";
                    renderContent(root, scroll);
                }
            });
            chRow.addView(btn);
        }
        chScroll.addView(chRow);
        LinearLayout.LayoutParams chScrollLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        chScrollLp.bottomMargin = Fa.dp(ctx, 12);
        chScroll.setLayoutParams(chScrollLp);
        root.addView(chScroll);

        // 2. Website-Synced Illustrated Chapter Header Card (madar.css tokens)
        int cStart = Color.parseColor("#4F46E5"), cEnd = Color.parseColor("#4338CA");
        if ("g7-ch4".equals(resolvedKey)) { cStart = Color.parseColor("#0369A1"); cEnd = Color.parseColor("#075985"); }
        else if ("g7-ch5".equals(resolvedKey)) { cStart = Color.parseColor("#047857"); cEnd = Color.parseColor("#065F46"); }
        else if ("g9-ch4".equals(resolvedKey)) { cStart = Color.parseColor("#B45309"); cEnd = Color.parseColor("#92400E"); }

        LinearLayout headCard = Fa.makeCard(ctx);
        headCard.setBackground(Fa.makeMathBackdrop(ctx, cStart, cEnd, 18f));
        headCard.setElevation(Fa.dp(ctx, 4));
        TextView hTitle = Fa.makeText(ctx, ch.optString("title"), 16f, Color.WHITE, true);
        TextView hSub = Fa.makeText(ctx, ch.optString("subtitle"), 12f, Color.parseColor("#F1F5F9"), false);
        hSub.setPadding(0, Fa.dp(ctx, 4), 0, Fa.dp(ctx, 10));
        headCard.addView(hTitle);
        headCard.addView(hSub);

        LinearLayout quickRow = new LinearLayout(ctx);
        quickRow.setOrientation(LinearLayout.HORIZONTAL);
        quickRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        Button goLab = Fa.makeButton(ctx, "آزمایشگاه این فصل", Color.argb(46, 255, 255, 255), Color.WHITE, Color.TRANSPARENT);
        LinearLayout.LayoutParams qLp1 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        qLp1.setMarginEnd(Fa.dp(ctx, 6));
        goLab.setLayoutParams(qLp1);
        goLab.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { nav.openLabsForChapter(resolvedKey); }
        });

        int qCount = (ch.optJSONArray("openPractice") != null ? ch.optJSONArray("openPractice").length() : 0)
                + (ch.optJSONArray("descriptivePractice") != null ? ch.optJSONArray("descriptivePractice").length() : 0);
        Button goPrac = Fa.makeButton(ctx, "بانک تمرین (" + Fa.fa(qCount) + ")", Color.WHITE, cStart, Color.TRANSPARENT);
        LinearLayout.LayoutParams qLp2 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        qLp2.setMarginStart(Fa.dp(ctx, 6));
        goPrac.setLayoutParams(qLp2);
        goPrac.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { nav.openPracticeForChapter(resolvedKey); }
        });
        quickRow.addView(goLab);
        quickRow.addView(goPrac);
        headCard.addView(quickRow);
        root.addView(headCard);

        // 3. Lesson Stepper Tabs (Lesson 1..4 + Videos)
        JSONArray lessons = ch.optJSONArray("lessons");
        JSONArray videos = ch.optJSONArray("videos");
        HorizontalScrollView tabScroll = new HorizontalScrollView(ctx);
        tabScroll.setHorizontalScrollBarEnabled(false);
        tabScroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout tabRow = new LinearLayout(ctx);
        tabRow.setOrientation(LinearLayout.HORIZONTAL);
        tabRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        if (lessons != null) {
            for (int i = 0; i < lessons.length(); i++) {
                JSONObject les = lessons.optJSONObject(i);
                if (les == null) continue;
                final String lid = les.optString("id");
                boolean active = lid.equals(activeLessonId);
                Button b = active
                        ? Fa.makePrimaryBtn(ctx, les.optString("num", "درس " + Fa.fa(i + 1)))
                        : Fa.makeOutlineBtn(ctx, les.optString("num", "درس " + Fa.fa(i + 1)));
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                lp.setMarginStart(Fa.dp(ctx, 6));
                b.setLayoutParams(lp);
                b.setOnClickListener(new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        activeLessonId = lid;
                        renderContent(root, scroll);
                    }
                });
                tabRow.addView(b);
            }
        }
        if (videos != null && videos.length() > 0) {
            boolean active = "videos".equals(activeLessonId);
            Button vb = active
                    ? Fa.makeEmeraldBtn(ctx, "🎬 ویدئوها (" + Fa.fa(videos.length()) + ")")
                    : Fa.makeOutlineBtn(ctx, "🎬 ویدئوها (" + Fa.fa(videos.length()) + ")");
            vb.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    activeLessonId = "videos";
                    renderContent(root, scroll);
                }
            });
            tabRow.addView(vb);
        }
        tabScroll.addView(tabRow);
        LinearLayout.LayoutParams tsLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        tsLp.bottomMargin = Fa.dp(ctx, 12);
        tabScroll.setLayoutParams(tsLp);
        root.addView(tabScroll);

        // 4. Render either Videos or Selected Rich Lesson
        if ("videos".equals(activeLessonId) && videos != null) {
            renderVideos(root, videos);
            return;
        }

        JSONObject activeLesson = null;
        int activeIdx = 0;
        if (lessons != null) {
            for (int i = 0; i < lessons.length(); i++) {
                JSONObject les = lessons.optJSONObject(i);
                if (les != null && les.optString("id").equals(activeLessonId)) {
                    activeLesson = les;
                    activeIdx = i;
                    break;
                }
            }
            if (activeLesson == null && lessons.length() > 0) {
                activeLesson = lessons.optJSONObject(0);
                activeIdx = 0;
            }
        }
        if (activeLesson == null) return;

        // Summary Header
        LinearLayout sumCard = Fa.makeCard(ctx);
        sumCard.addView(Fa.makeChip(ctx, activeLesson.optString("num") + " • مطالعه آفلاین", Fa.C_EMERALD_SOFT, Fa.C_EMERALD));
        TextView lt = Fa.makeText(ctx, activeLesson.optString("title"), 16f, Fa.C_TEXT, true);
        lt.setPadding(0, Fa.dp(ctx, 8), 0, Fa.dp(ctx, 4));
        sumCard.addView(lt);
        sumCard.addView(Fa.makeText(ctx, activeLesson.optString("summary"), 13.5f, Fa.C_MUTED, false));
        root.addView(sumCard);

        // Conceptual Sections
        JSONArray sections = activeLesson.optJSONArray("sections");
        if (sections != null) {
            for (int i = 0; i < sections.length(); i++) {
                JSONObject sec = sections.optJSONObject(i);
                if (sec == null) continue;
                LinearLayout sc = Fa.makeCard(ctx);
                sc.addView(Fa.makeText(ctx, "📘 " + sec.optString("heading"), 14.5f, Fa.C_INDIGO, true));
                TextView body = Fa.makeText(ctx, sec.optString("body"), 13.8f, Fa.C_TEXT, false);
                body.setPadding(0, Fa.dp(ctx, 6), 0, 0);
                sc.addView(body);
                if (sec.has("note") && !sec.optString("note").isEmpty()) {
                    LinearLayout noteBox = Fa.makeTintedCard(ctx, Fa.C_SLATE_SOFT, Fa.C_BORDER);
                    noteBox.setPadding(Fa.dp(ctx, 10), Fa.dp(ctx, 8), Fa.dp(ctx, 10), Fa.dp(ctx, 8));
                    LinearLayout.LayoutParams nLp = (LinearLayout.LayoutParams) noteBox.getLayoutParams();
                    nLp.topMargin = Fa.dp(ctx, 8);
                    nLp.bottomMargin = 0;
                    noteBox.addView(Fa.makeText(ctx, "💡 " + sec.optString("note"), 12.8f, Fa.C_MUTED, false));
                    sc.addView(noteBox);
                }
                root.addView(sc);
            }
        }

        // Golden Rule
        String golden = activeLesson.optString("goldenRule");
        if (!golden.isEmpty()) {
            LinearLayout gc = Fa.makeTintedCard(ctx, Fa.C_AMBER_SOFT, Color.parseColor("#FDE68A"));
            gc.addView(Fa.makeText(ctx, "⭐ نکته طلایی درس", 14.5f, Fa.C_AMBER, true));
            TextView gt = Fa.makeText(ctx, golden, 13.8f, Fa.C_TEXT, false);
            gt.setPadding(0, Fa.dp(ctx, 6), 0, 0);
            gc.addView(gt);
            root.addView(gc);
        }

        // Key Points
        JSONArray kp = activeLesson.optJSONArray("keyPoints");
        if (kp != null && kp.length() > 0) {
            LinearLayout kCard = Fa.makeCard(ctx);
            kCard.addView(Fa.makeText(ctx, "📌 نکات کلیدی و امتحانی", 14.5f, Fa.C_TEXT, true));
            for (int i = 0; i < kp.length(); i++) {
                TextView p = Fa.makeText(ctx, "• " + kp.optString(i), 13.4f, Fa.C_MUTED, false);
                p.setPadding(0, Fa.dp(ctx, 5), 0, 0);
                kCard.addView(p);
            }
            root.addView(kCard);
        }

        // Solved Examples
        JSONArray examples = activeLesson.optJSONArray("examples");
        if (examples != null) {
            for (int i = 0; i < examples.length(); i++) {
                JSONObject ex = examples.optJSONObject(i);
                if (ex == null) continue;
                LinearLayout ec = Fa.makeTintedCard(ctx, Color.parseColor("#F0F9FF"), Color.parseColor("#BAE6FD"));
                ec.addView(Fa.makeText(ctx, "✏️ مثال حل‌شده " + Fa.fa(i + 1) + ": " + ex.optString("q"), 14.2f, Color.parseColor("#0369A1"), true));
                JSONArray st = ex.optJSONArray("steps");
                if (st != null) {
                    for (int j = 0; j < st.length(); j++) {
                        TextView stepTv = Fa.makeText(ctx, Fa.fa(j + 1) + ". " + st.optString(j), 13.4f, Fa.C_TEXT, false);
                        stepTv.setPadding(0, Fa.dp(ctx, 5), 0, 0);
                        ec.addView(stepTv);
                    }
                }
                root.addView(ec);
            }
        }

        // Interactive Try-It Questions
        JSONArray tryIts = activeLesson.optJSONArray("tryIt");
        if (tryIts != null && tryIts.length() > 0) {
            for (int i = 0; i < tryIts.length(); i++) {
                final JSONObject ti = tryIts.optJSONObject(i);
                if (ti == null) continue;
                final String key = resolvedKey + ":" + activeLesson.optString("id") + ":" + i;
                final boolean revealed = Boolean.TRUE.equals(revealedTryIts.get(key));

                LinearLayout tc = Fa.makeTintedCard(ctx, Fa.C_EMERALD_SOFT, Color.parseColor("#A7F3D0"));
                tc.addView(Fa.makeText(ctx, "🧠 خودت امتحان کن " + Fa.fa(i + 1) + ": " + ti.optString("q"), 14f, Fa.C_TEXT, true));

                final TextView ansTv = Fa.makeText(ctx, "✅ پاسخ و راه‌حل: " + ti.optString("a"), 13.4f, Fa.C_EMERALD, true);
                ansTv.setPadding(0, Fa.dp(ctx, 8), 0, 0);
                ansTv.setVisibility(revealed ? View.VISIBLE : View.GONE);

                final Button tog = Fa.makeOutlineBtn(ctx, revealed ? "🙈 مخفی کردن پاسخ" : "👁️ نمایش پاسخ و راه‌حل");
                LinearLayout.LayoutParams tLp = new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                tLp.topMargin = Fa.dp(ctx, 8);
                tog.setLayoutParams(tLp);
                tog.setOnClickListener(new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        boolean now = ansTv.getVisibility() != View.VISIBLE;
                        revealedTryIts.put(key, now);
                        ansTv.setVisibility(now ? View.VISIBLE : View.GONE);
                        tog.setText(now ? "🙈 مخفی کردن پاسخ" : "👁️ نمایش پاسخ و راه‌حل");
                    }
                });
                tc.addView(tog);
                tc.addView(ansTv);
                root.addView(tc);
            }
        }

        // Exam Traps
        JSONArray traps = activeLesson.optJSONArray("traps");
        if (traps != null && traps.length() > 0) {
            LinearLayout trCard = Fa.makeTintedCard(ctx, Fa.C_ROSE_SOFT, Color.parseColor("#FECDD3"));
            trCard.addView(Fa.makeText(ctx, "⚠️ تله‌های امتحانی مهم", 14.2f, Fa.C_ROSE, true));
            for (int i = 0; i < traps.length(); i++) {
                TextView trTv = Fa.makeText(ctx, "• " + traps.optString(i), 13.3f, Fa.C_TEXT, false);
                trTv.setPadding(0, Fa.dp(ctx, 5), 0, 0);
                trCard.addView(trTv);
            }
            root.addView(trCard);
        }

        // Next Lesson Footer Button
        if (lessons != null && activeIdx + 1 < lessons.length()) {
            final String nextId = lessons.optJSONObject(activeIdx + 1).optString("id");
            Button nextBtn = Fa.makePrimaryBtn(ctx, "درس بعدی (" + lessons.optJSONObject(activeIdx + 1).optString("num") + ") ←");
            nextBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    activeLessonId = nextId;
                    renderContent(root, scroll);
                    scroll.smoothScrollTo(0, 0);
                }
            });
            root.addView(nextBtn);
        } else {
            Button goBankBtn = Fa.makeEmeraldBtn(ctx, "پایان درس‌های این فصل: رفتن به بانک تمرین");
            goBankBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) { nav.openPracticeForChapter(resolvedKey); }
            });
            root.addView(goBankBtn);
        }
    }

    private void renderVideos(LinearLayout root, JSONArray videos) {
        LinearLayout info = Fa.makeTintedCard(ctx, Fa.C_INDIGO_SOFT, Fa.C_BORDER);
        info.addView(Fa.makeText(ctx, "ویدئوهای آموزشی (آپارات، ترافیک نیم‌بها)", 14.5f, Fa.C_INDIGO, true));
        info.addView(Fa.makeText(ctx, "برای تماشای هر ویدئو داخل برنامه روی «پخش ویدئو» بزنید (نیازمند اتصال اینترنت).", 12.5f, Fa.C_MUTED, false));
        root.addView(info);

        for (int i = 0; i < videos.length(); i++) {
            JSONObject v = videos.optJSONObject(i);
            if (v == null) continue;
            final String uid = v.optString("uid");
            final LinearLayout vc = Fa.makeCard(ctx);
            vc.addView(Fa.makeChip(ctx, v.optString("tag") + " • " + v.optString("duration"), Fa.C_SLATE_SOFT, Fa.C_MUTED));
            TextView vt = Fa.makeText(ctx, v.optString("title"), 14.5f, Fa.C_TEXT, true);
            vt.setPadding(0, Fa.dp(ctx, 8), 0, Fa.dp(ctx, 8));
            vc.addView(vt);

            final LinearLayout playerSlot = new LinearLayout(ctx);
            playerSlot.setOrientation(LinearLayout.VERTICAL);

            Button playBtn = Fa.makePrimaryBtn(ctx, "▶ پخش ویدئو در برنامه");
            playBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View view) {
                    playerSlot.removeAllViews();
                    WebView wv = new WebView(ctx);
                    WebSettings ws = wv.getSettings();
                    ws.setJavaScriptEnabled(true);
                    ws.setDomStorageEnabled(true);
                    wv.setWebViewClient(new WebViewClient());
                    wv.setLayoutParams(new LinearLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT, Fa.dp(ctx, 210)));
                    wv.loadUrl("https://www.aparat.com/video/video/embed/videohash/" + Uri.encode(uid) + "/vt/frame");
                    playerSlot.addView(wv);
                }
            });

            Button extBtn = Fa.makeOutlineBtn(ctx, "باز کردن در مرورگر / آپارات ↗");
            LinearLayout.LayoutParams eLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            eLp.topMargin = Fa.dp(ctx, 8);
            extBtn.setLayoutParams(eLp);
            extBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View view) {
                    try {
                        ctx.startActivity(new Intent(Intent.ACTION_VIEW,
                                Uri.parse("https://www.aparat.com/v/" + Uri.encode(uid)))
                                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    } catch (Exception ignored) {}
                }
            });

            vc.addView(playerSlot);
            vc.addView(playBtn);
            vc.addView(extBtn);
            root.addView(vc);
        }
    }
}
