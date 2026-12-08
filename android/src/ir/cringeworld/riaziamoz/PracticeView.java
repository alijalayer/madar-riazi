package ir.cringeworld.riaziamoz;

import android.content.Context;
import android.graphics.Color;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public class PracticeView {

    private static final int PAGE_SIZE = 12;

    private final Context ctx;
    private final CurriculumRepo repo;
    private final LocalStore store;
    private final ApiClient api;
    private final Runnable onRewardUpdated;

    private String typeFilter = "all"; // all | mcq | desc | saved
    private String lessonFilter = "all"; // all | l1 | l2 | l3 | l4
    private String levelFilter = "all"; // all | ساده | متوسط | پیشرفته | امتحانی
    private int page = 1;
    private final Map<String, Boolean> openDescSolutions = new HashMap<>();

    private static class ItemWrap {
        final String kind; // mcq | desc
        final JSONObject q;
        ItemWrap(String kind, JSONObject q) { this.kind = kind; this.q = q; }
    }

    public PracticeView(Context ctx, CurriculumRepo repo, LocalStore store, ApiClient api, Runnable onRewardUpdated) {
        this.ctx = ctx;
        this.repo = repo;
        this.store = store;
        this.api = api;
        this.onRewardUpdated = onRewardUpdated;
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
        final String chKey = store.getSelectedChapter();
        final JSONObject ch = repo.getChapter(chKey);
        if (ch == null) return;
        final String resolvedKey = ch.optString("key", chKey);

        // 1. Chapter selector
        HorizontalScrollView chScroll = new HorizontalScrollView(ctx);
        chScroll.setHorizontalScrollBarEnabled(false);
        chScroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout chRow = new LinearLayout(ctx);
        chRow.setOrientation(LinearLayout.HORIZONTAL);
        chRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        for (JSONObject item : repo.getOrderedChapters()) {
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
                    page = 1;
                    renderContent(root, scroll);
                }
            });
            chRow.addView(btn);
        }
        chScroll.addView(chRow);
        LinearLayout.LayoutParams csLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        csLp.bottomMargin = Fa.dp(ctx, 12);
        chScroll.setLayoutParams(csLp);
        root.addView(chScroll);

        JSONArray mcqs = ch.optJSONArray("openPractice");
        JSONArray descs = ch.optJSONArray("descriptivePractice");
        int mcqLen = mcqs != null ? mcqs.length() : 0;
        int descLen = descs != null ? descs.length() : 0;

        // 2. Banner + Filters Card
        LinearLayout filterCard = Fa.makeTintedCard(ctx, Fa.C_SURFACE, Fa.C_BORDER);
        filterCard.addView(Fa.makeText(ctx,
                "بانک تمرین " + ch.optString("title") + " (" + Fa.fa(mcqLen + descLen) + " سوال آفلاین و آنلاین)",
                14.8f, Fa.C_TEXT, true));
        TextView subTv = Fa.makeText(ctx,
                "سوالات استاندارد کتاب درسی و آزمون‌های آزمایشی، قابل استفاده حتی بدون اینترنت. با اتصال اینترنت پاسخ‌های درست روی جایزه +۰/۲۵ ذخیره می‌شوند.",
                12.3f, Fa.C_MUTED, false);
        subTv.setPadding(0, Fa.dp(ctx, 4), 0, Fa.dp(ctx, 10));
        filterCard.addView(subTv);

        final Set<String> bookmarked = store.getBookmarkedIds(resolvedKey);

        // Type filter
        filterCard.addView(makeFilterRow(new String[][]{
                {"all", "همه (" + Fa.fa(mcqLen + descLen) + ")"},
                {"mcq", "تستی (" + Fa.fa(mcqLen) + ")"},
                {"desc", "تشریحی (" + Fa.fa(descLen) + ")"},
                {"saved", "نشان‌شده (" + Fa.fa(bookmarked.size()) + ")"}
        }, typeFilter, new OnPick() {
            @Override public void pick(String v) { typeFilter = v; page = 1; renderContent(root, scroll); }
        }));

        // Lesson filter
        filterCard.addView(makeFilterRow(new String[][]{
                {"all", "همه درس‌ها"}, {"l1", "درس ۱"}, {"l2", "درس ۲"}, {"l3", "درس ۳"}, {"l4", "درس ۴"}
        }, lessonFilter, new OnPick() {
            @Override public void pick(String v) { lessonFilter = v; page = 1; renderContent(root, scroll); }
        }));

        // Level filter
        filterCard.addView(makeFilterRow(new String[][]{
                {"all", "همه سطوح"}, {"ساده", "ساده"}, {"متوسط", "متوسط"}, {"پیشرفته", "پیشرفته"}, {"امتحانی", "امتحانی"}
        }, levelFilter, new OnPick() {
            @Override public void pick(String v) { levelFilter = v; page = 1; renderContent(root, scroll); }
        }));
        root.addView(filterCard);

        // Build filtered list
        List<ItemWrap> combined = new ArrayList<>();
        if ("all".equals(typeFilter) || "mcq".equals(typeFilter) || "saved".equals(typeFilter)) {
            for (int i = 0; i < mcqLen; i++) {
                JSONObject q = mcqs.optJSONObject(i);
                if (q != null && matchesFilter(q) && (!"saved".equals(typeFilter) || bookmarked.contains(q.optString("id")))) {
                    combined.add(new ItemWrap("mcq", q));
                }
            }
        }
        if ("all".equals(typeFilter) || "desc".equals(typeFilter) || "saved".equals(typeFilter)) {
            for (int i = 0; i < descLen; i++) {
                JSONObject q = descs.optJSONObject(i);
                if (q != null && matchesFilter(q) && (!"saved".equals(typeFilter) || bookmarked.contains(q.optString("id")))) {
                    combined.add(new ItemWrap("desc", q));
                }
            }
        }

        int totalFiltered = combined.size();
        final int totalPages = Math.max(1, (int) Math.ceil((double) totalFiltered / PAGE_SIZE));
        if (page > totalPages) page = totalPages;
        if (page < 1) page = 1;
        int start = (page - 1) * PAGE_SIZE;
        int end = Math.min(start + PAGE_SIZE, totalFiltered);

        if (totalPages > 1) {
            root.addView(buildPager(root, scroll, start, end, totalFiltered, totalPages));
        }

        if (combined.isEmpty()) {
            LinearLayout empty = Fa.makeCard(ctx);
            empty.addView(Fa.makeText(ctx, "با این فیلترها سوالی یافت نشد. فیلترها را روی «همه» بگذارید.", 14f, Fa.C_MUTED, false));
            root.addView(empty);
            return;
        }

        final Map<String, Integer> localSelections = store.getPracticeSelections(resolvedKey);
        final Map<String, Integer> serverDone = store.getServerCompletions(resolvedKey);

        for (int idx = start; idx < end; idx++) {
            final ItemWrap item = combined.get(idx);
            final JSONObject q = item.q;
            final int globalNum = idx + 1;

            final LinearLayout qCard = Fa.makeCard(ctx);
            LinearLayout chips = new LinearLayout(ctx);
            chips.setOrientation(LinearLayout.HORIZONTAL);
            chips.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            chips.setPadding(0, 0, 0, Fa.dp(ctx, 8));

            TextView typeChip = "mcq".equals(item.kind)
                    ? Fa.makeChip(ctx, "تستی " + Fa.fa(globalNum), Fa.C_INDIGO_SOFT, Fa.C_INDIGO)
                    : Fa.makeChip(ctx, "تشریحی " + Fa.fa(globalNum), Fa.C_AMBER_SOFT, Fa.C_AMBER);
            chips.addView(typeChip);

            String lesName = lessonName(q.optString("cat"));
            if (!lesName.isEmpty()) {
                TextView lc = Fa.makeChip(ctx, lesName, Fa.C_SLATE_SOFT, Fa.C_MUTED);
                LinearLayout.LayoutParams lLp = new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                lLp.setMarginStart(Fa.dp(ctx, 6));
                lc.setLayoutParams(lLp);
                chips.addView(lc);
            }
            TextView lvChip = Fa.makeChip(ctx, q.optString("level", "متوسط"), Fa.C_EMERALD_SOFT, Fa.C_EMERALD);
            LinearLayout.LayoutParams lvLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lvLp.setMarginStart(Fa.dp(ctx, 6));
            lvChip.setLayoutParams(lvLp);
            chips.addView(lvChip);

            if ("mcq".equals(item.kind) && serverDone.containsKey(q.optString("id"))) {
                boolean scOk = Integer.valueOf(1).equals(serverDone.get(q.optString("id")));
                TextView scChip = Fa.makeChip(ctx,
                        scOk ? "✓ ثبت‌شده در حساب" : "مرورشده در حساب",
                        scOk ? Fa.C_EMERALD_SOFT : Fa.C_SLATE_SOFT,
                        scOk ? Fa.C_EMERALD : Fa.C_MUTED);
                LinearLayout.LayoutParams sLp = new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                sLp.setMarginStart(Fa.dp(ctx, 6));
                scChip.setLayoutParams(sLp);
                chips.addView(scChip);
            }

            final String qKey = q.optString("id");
            final boolean isSaved = bookmarked.contains(qKey);
            final TextView bmChip = Fa.makeChip(ctx,
                    isSaved ? "نشان‌شده" : "نشان کردن",
                    isSaved ? Fa.C_AMBER_SOFT : Fa.C_SLATE_SOFT,
                    isSaved ? Fa.C_AMBER : Fa.C_MUTED);
            LinearLayout.LayoutParams bmLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            bmLp.setMarginStart(Fa.dp(ctx, 6));
            bmChip.setLayoutParams(bmLp);
            bmChip.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    boolean now = store.toggleBookmark(resolvedKey, qKey);
                    if (now) bookmarked.add(qKey); else bookmarked.remove(qKey);
                    bmChip.setText(now ? "نشان‌شده" : "نشان کردن");
                    bmChip.setBackground(Fa.roundBg(now ? Fa.C_AMBER_SOFT : Fa.C_SLATE_SOFT, 0, 0, Fa.dp(ctx, 99)));
                    bmChip.setTextColor(now ? Fa.C_AMBER : Fa.C_MUTED);
                }
            });
            chips.addView(bmChip);
            HorizontalScrollView chipsScroll = new HorizontalScrollView(ctx);
            chipsScroll.setHorizontalScrollBarEnabled(false);
            chipsScroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            chipsScroll.addView(chips);
            qCard.addView(chipsScroll);

            TextView promptTv = Fa.makeText(ctx, q.optString("prompt"), 14.5f, Fa.C_TEXT, true);
            promptTv.setPadding(0, 0, 0, Fa.dp(ctx, 10));
            qCard.addView(promptTv);

            if ("mcq".equals(item.kind)) {
                final String qid = q.optString("id");
                final int correctOpt = q.optInt("correct", 0);
                final JSONArray opts = q.optJSONArray("options");
                Integer pickedObj = localSelections.get(qid);
                final boolean answered = pickedObj != null;
                final int picked = pickedObj != null ? pickedObj : -1;

                if (opts != null) {
                    for (int oi = 0; oi < opts.length(); oi++) {
                        final int optIdx = oi;
                        String label = Fa.OPT_LETTERS[Math.min(oi, 3)] + ") " + opts.optString(oi);
                        int bg = Fa.C_SURFACE;
                        int fg = Fa.C_TEXT;
                        int stroke = Fa.C_BORDER;
                        if (answered) {
                            if (oi == correctOpt) {
                                bg = Fa.C_EMERALD_SOFT; fg = Fa.C_EMERALD; stroke = Fa.C_EMERALD;
                            } else if (oi == picked) {
                                bg = Fa.C_ROSE_SOFT; fg = Fa.C_ROSE; stroke = Fa.C_ROSE;
                            }
                        }
                        Button optBtn = Fa.makeButton(ctx, label, bg, fg, stroke);
                        optBtn.setGravity(android.view.Gravity.RIGHT | android.view.Gravity.CENTER_VERTICAL);
                        LinearLayout.LayoutParams oLp = new LinearLayout.LayoutParams(
                                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                        oLp.bottomMargin = Fa.dp(ctx, 6);
                        optBtn.setLayoutParams(oLp);
                        optBtn.setOnClickListener(new View.OnClickListener() {
                            @Override
                            public void onClick(View v) {
                                final boolean isCorrect = (optIdx == correctOpt);
                                store.savePracticeAnswer(resolvedKey, qid, optIdx, isCorrect, false);
                                store.recordDailyActivity(new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()));
                                renderContent(root, scroll);
                                new Thread(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (!store.getAccountCookie().isEmpty()) {
                                            ApiClient.ApiResult r = api.syncPracticeAnswer(resolvedKey, qid, isCorrect);
                                            if (r.ok()) {
                                                store.markPracticeSynced(resolvedKey, qid);
                                                if (r.json != null && r.json.has("rewards")) {
                                                    try {
                                                        String cached = store.getCachedProfileJson();
                                                        if (!cached.isEmpty()) {
                                                            JSONObject prof = new JSONObject(cached);
                                                            prof.put("rewards", r.json.getJSONObject("rewards"));
                                                            store.saveProfileJson(prof.toString());
                                                        }
                                                    } catch (Exception ignored) {}
                                                }
                                                if (onRewardUpdated != null) onRewardUpdated.run();
                                            }
                                        }
                                    }
                                }).start();
                            }
                        });
                        qCard.addView(optBtn);
                    }
                }

                if (answered) {
                    boolean ok = (picked == correctOpt);
                    LinearLayout solBox = Fa.makeTintedCard(ctx, ok ? Fa.C_EMERALD_SOFT : Fa.C_ROSE_SOFT, ok ? Fa.C_EMERALD : Fa.C_ROSE);
                    LinearLayout.LayoutParams sLp = (LinearLayout.LayoutParams) solBox.getLayoutParams();
                    sLp.topMargin = Fa.dp(ctx, 6);
                    sLp.bottomMargin = 0;
                    solBox.addView(Fa.makeText(ctx,
                            (ok ? "آفرین! پاسخ درست: " : "راه‌حل درست: ") + q.optString("solution"),
                            13.2f, Fa.C_TEXT, false));
                    qCard.addView(solBox);
                }
            } else {
                final String did = q.optString("id");
                final boolean isOpen = Boolean.TRUE.equals(openDescSolutions.get(did));
                final LinearLayout solBox = Fa.makeTintedCard(ctx, Fa.C_SLATE_SOFT, Fa.C_BORDER);
                LinearLayout.LayoutParams sLp = (LinearLayout.LayoutParams) solBox.getLayoutParams();
                sLp.topMargin = Fa.dp(ctx, 8);
                sLp.bottomMargin = 0;
                solBox.addView(Fa.makeText(ctx, "پاسخنامه تشریحی:\n" + q.optString("solution"), 13.3f, Fa.C_TEXT, false));
                solBox.setVisibility(isOpen ? View.VISIBLE : View.GONE);

                final Button togBtn = Fa.makeOutlineBtn(ctx, isOpen ? "🙈 پنهان کردن پاسخنامه" : "👁️ مشاهده پاسخنامه تشریحی");
                togBtn.setOnClickListener(new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        boolean next = solBox.getVisibility() != View.VISIBLE;
                        openDescSolutions.put(did, next);
                        solBox.setVisibility(next ? View.VISIBLE : View.GONE);
                        togBtn.setText(next ? "🙈 پنهان کردن پاسخنامه" : "👁️ مشاهده پاسخنامه تشریحی");
                    }
                });
                qCard.addView(togBtn);
                qCard.addView(solBox);
            }
            root.addView(qCard);
        }

        if (totalPages > 1) {
            root.addView(buildPager(root, scroll, start, end, totalFiltered, totalPages));
        }
    }

    private LinearLayout buildPager(final LinearLayout root, final ScrollView scroll, int start, int end, int total, final int totalPages) {
        LinearLayout pCard = Fa.makeCard(ctx);
        pCard.setPadding(Fa.dp(ctx, 12), Fa.dp(ctx, 10), Fa.dp(ctx, 12), Fa.dp(ctx, 10));
        LinearLayout row = new LinearLayout(ctx);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        row.setGravity(android.view.Gravity.CENTER_VERTICAL);

        Button prev = Fa.makeOutlineBtn(ctx, "◀ قبلی");
        prev.setEnabled(page > 1);
        prev.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                if (page > 1) { page--; renderContent(root, scroll); scroll.smoothScrollTo(0, 0); }
            }
        });

        TextView info = Fa.makeText(ctx,
                "صفحه " + Fa.fa(page) + " از " + Fa.fa(totalPages) + " (" + Fa.fa(start + 1) + "-" + Fa.fa(end) + " از " + Fa.fa(total) + ")",
                12.5f, Fa.C_INDIGO, true);
        info.setGravity(android.view.Gravity.CENTER);
        info.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        Button next = Fa.makeOutlineBtn(ctx, "بعدی ▶");
        next.setEnabled(page < totalPages);
        next.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                if (page < totalPages) { page++; renderContent(root, scroll); scroll.smoothScrollTo(0, 0); }
            }
        });

        row.addView(prev);
        row.addView(info);
        row.addView(next);
        pCard.addView(row);
        return pCard;
    }

    private interface OnPick { void pick(String value); }

    private HorizontalScrollView makeFilterRow(String[][] items, String current, final OnPick onPick) {
        HorizontalScrollView hs = new HorizontalScrollView(ctx);
        hs.setHorizontalScrollBarEnabled(false);
        hs.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout row = new LinearLayout(ctx);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        for (final String[] it : items) {
            boolean active = it[0].equals(current);
            Button b = active ? Fa.makePrimaryBtn(ctx, it[1]) : Fa.makeOutlineBtn(ctx, it[1]);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.setMarginStart(Fa.dp(ctx, 6));
            b.setLayoutParams(lp);
            b.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { onPick.pick(it[0]); }
            });
            row.addView(b);
        }
        hs.addView(row);
        LinearLayout.LayoutParams hLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hLp.bottomMargin = Fa.dp(ctx, 8);
        hs.setLayoutParams(hLp);
        return hs;
    }

    private boolean matchesFilter(JSONObject q) {
        if (!"all".equals(lessonFilter) && !lessonFilter.equals(q.optString("cat"))) return false;
        String lv = q.optString("level", "متوسط");
        if (!"all".equals(levelFilter) && !levelFilter.equals(lv)) return false;
        return true;
    }

    private String lessonName(String cat) {
        switch (cat) {
            case "l1": return "درس ۱";
            case "l2": return "درس ۲";
            case "l3": return "درس ۳";
            case "l4": return "درس ۴";
            default: return "";
        }
    }
}
