package ir.cringeworld.riaziamoz;

import android.app.Activity;
import android.graphics.Color;
import android.os.CountDownTimer;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class SpeedGameView {

    private final Activity activity;
    private final CurriculumRepo repo;
    private final LocalStore store;
    private final ApiClient api;
    private final Runnable onBack;
    private final Handler handler = new Handler(Looper.getMainLooper());

    private CountDownTimer timer;
    private String selectedScope = "g7-ch5";

    private static class ChallengeQ {
        final String chapterKey;
        final JSONObject q;
        ChallengeQ(String ck, JSONObject q) { this.chapterKey = ck; this.q = q; }
    }

    public SpeedGameView(Activity activity, CurriculumRepo repo, LocalStore store, ApiClient api, Runnable onBack) {
        this.activity = activity;
        this.repo = repo;
        this.store = store;
        this.api = api;
        this.onBack = onBack;
        this.selectedScope = store.getSelectedChapter();
    }

    public void stopTimer() {
        if (timer != null) {
            timer.cancel();
            timer = null;
        }
    }

    public View build() {
        stopTimer();
        final ScrollView scroll = new ScrollView(activity);
        scroll.setBackgroundColor(Fa.C_BG);
        scroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        final LinearLayout root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int p = Fa.dp(activity, 14);
        root.setPadding(p, p, p, Fa.dp(activity, 28));
        scroll.addView(root);
        renderLobby(root);
        return scroll;
    }

    private void renderLobby(final LinearLayout root) {
        stopTimer();
        root.removeAllViews();

        Button backBtn = Fa.makeOutlineBtn(activity, "بازگشت به خانه");
        LinearLayout.LayoutParams bLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bLp.bottomMargin = Fa.dp(activity, 12);
        backBtn.setLayoutParams(bLp);
        backBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { onBack.run(); }
        });
        root.addView(backBtn);

        LinearLayout hero = Fa.makeGradientCard(activity, Color.parseColor("#4F46E5"), Color.parseColor("#4338CA"));
        hero.addView(Fa.makeText(activity, "چالش ۶۰ ثانیه‌ای سرعت ریاضی", 18.5f, Color.WHITE, true));
        TextView hSub = Fa.makeText(activity,
                "در ۶۰ ثانیه بیشترین تعداد تست را درست بزن! با پاسخ‌های پشت‌سرهم امتیاز ضریب‌دار (×۲ و ×۳) می‌گیری و پاسخ‌های درست روی نمره تشویقی حساب می‌شوند.",
                13.2f, Color.parseColor("#E0E7FF"), false);
        hSub.setPadding(0, Fa.dp(activity, 6), 0, Fa.dp(activity, 10));
        hero.addView(hSub);
        hero.addView(Fa.makeChip(activity, "بهترین رکورد شما: " + Fa.fa(store.getBestSpeedScore()) + " امتیاز", Color.WHITE, Color.parseColor("#4338CA")));
        root.addView(hero);

        LinearLayout pickCard = Fa.makeCard(activity);
        pickCard.addView(Fa.makeText(activity, "انتخاب فصل چالش:", 14.5f, Fa.C_TEXT, true));

        HorizontalScrollView hs = new HorizontalScrollView(activity);
        hs.setHorizontalScrollBarEnabled(false);
        hs.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout row = new LinearLayout(activity);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        List<String[]> scopes = new ArrayList<>();
        scopes.add(new String[]{"all", "همه فصل‌ها (ترکیبی)"});
        for (JSONObject ch : repo.getOrderedChapters()) {
            String k = ch.optString("key");
            scopes.add(new String[]{k, repo.getShortChapterLabel(k)});
        }
        for (final String[] sc : scopes) {
            boolean act = sc[0].equals(selectedScope);
            Button b = act ? Fa.makePrimaryBtn(activity, sc[1]) : Fa.makeOutlineBtn(activity, sc[1]);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.setMarginStart(Fa.dp(activity, 6));
            b.setLayoutParams(lp);
            b.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { selectedScope = sc[0]; renderLobby(root); }
            });
            row.addView(b);
        }
        hs.addView(row);
        LinearLayout.LayoutParams hsLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hsLp.topMargin = Fa.dp(activity, 10);
        hsLp.bottomMargin = Fa.dp(activity, 14);
        hs.setLayoutParams(hsLp);
        pickCard.addView(hs);

        Button startBtn = Fa.makeAccentBtn(activity, "شروع چالش ۶۰ ثانیه");
        startBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { startGame(root); }
        });
        pickCard.addView(startBtn);
        root.addView(pickCard);
    }

    private void startGame(final LinearLayout root) {
        final List<ChallengeQ> deck = new ArrayList<>();
        for (JSONObject ch : repo.getOrderedChapters()) {
            String k = ch.optString("key");
            if (!"all".equals(selectedScope) && !selectedScope.equals(k)) continue;
            JSONArray mcqs = ch.optJSONArray("openPractice");
            if (mcqs != null) {
                for (int i = 0; i < mcqs.length(); i++) {
                    JSONObject q = mcqs.optJSONObject(i);
                    if (q != null) deck.add(new ChallengeQ(k, q));
                }
            }
        }
        if (deck.isEmpty()) {
            Fa.toast(activity, "سوالی برای شروع چالش یافت نشد.");
            return;
        }
        Collections.shuffle(deck);

        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        store.recordDailyActivity(today);

        final int[] idx = {0};
        final int[] score = {0};
        final int[] streak = {0};
        final int[] hearts = {3};
        final int[] correctTotal = {0};
        final int[] askedTotal = {0};

        root.removeAllViews();

        // HUD Bar
        LinearLayout hud = Fa.makeTintedCard(activity, Fa.C_SURFACE, Fa.C_INDIGO);
        LinearLayout hudTop = new LinearLayout(activity);
        hudTop.setOrientation(LinearLayout.HORIZONTAL);
        hudTop.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        hudTop.setGravity(Gravity.CENTER_VERTICAL);

        final TextView heartsTv = Fa.makeText(activity, "❤️❤️❤️", 15f, Fa.C_ROSE, true);
        final TextView scoreTv = Fa.makeText(activity, "امتیاز: ۰", 15f, Fa.C_EMERALD, true);
        scoreTv.setGravity(Gravity.CENTER);
        scoreTv.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        final TextView timeTv = Fa.makeChip(activity, "زمان: ۶۰ ثانیه", Fa.C_INDIGO_SOFT, Fa.C_INDIGO);

        hudTop.addView(heartsTv);
        hudTop.addView(scoreTv);
        hudTop.addView(timeTv);
        hud.addView(hudTop);

        final TextView comboTv = Fa.makeText(activity, "آماده شو!", 12.5f, Fa.C_AMBER, true);
        comboTv.setPadding(0, Fa.dp(activity, 6), 0, Fa.dp(activity, 6));
        hud.addView(comboTv);

        final ProgressBar timeBar = new ProgressBar(activity, null, android.R.attr.progressBarStyleHorizontal);
        timeBar.setMax(60);
        timeBar.setProgress(60);
        hud.addView(timeBar);
        root.addView(hud);

        final LinearLayout qStage = Fa.makeCard(activity);
        root.addView(qStage);

        Button quitBtn = Fa.makeOutlineBtn(activity, "توقف چالش");
        quitBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                stopTimer();
                renderLobby(root);
            }
        });
        root.addView(quitBtn);

        final Runnable[] showNext = new Runnable[1];
        showNext[0] = new Runnable() {
            @Override
            public void run() {
                if (hearts[0] <= 0) {
                    stopTimer();
                    renderResult(root, score[0], correctTotal[0], askedTotal[0], "تمام شدن جان‌ها");
                    return;
                }
                if (idx[0] >= deck.size()) {
                    Collections.shuffle(deck);
                    idx[0] = 0;
                }
                final ChallengeQ cq = deck.get(idx[0]++);
                final JSONObject q = cq.q;
                final int correctOpt = q.optInt("correct", 0);
                final JSONArray opts = q.optJSONArray("options");
                askedTotal[0]++;

                qStage.removeAllViews();
                qStage.addView(Fa.makeChip(activity, repo.getShortChapterLabel(cq.chapterKey), Fa.C_SLATE_SOFT, Fa.C_MUTED));
                TextView pTv = Fa.makeText(activity, q.optString("prompt"), 15.5f, Fa.C_TEXT, true);
                pTv.setPadding(0, Fa.dp(activity, 8), 0, Fa.dp(activity, 12));
                qStage.addView(pTv);

                final boolean[] locked = {false};
                if (opts != null) {
                    for (int oi = 0; oi < opts.length(); oi++) {
                        final int pick = oi;
                        final Button ob = Fa.makeOutlineBtn(activity, Fa.OPT_LETTERS[Math.min(oi, 3)] + ") " + opts.optString(oi));
                        ob.setGravity(Gravity.RIGHT | Gravity.CENTER_VERTICAL);
                        LinearLayout.LayoutParams oLp = new LinearLayout.LayoutParams(
                                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                        oLp.bottomMargin = Fa.dp(activity, 8);
                        ob.setLayoutParams(oLp);
                        ob.setOnClickListener(new View.OnClickListener() {
                            @Override
                            public void onClick(View v) {
                                if (locked[0]) return;
                                locked[0] = true;
                                boolean ok = (pick == correctOpt);
                                if (ok) {
                                    streak[0]++;
                                    correctTotal[0]++;
                                    int mult = streak[0] >= 6 ? 3 : streak[0] >= 3 ? 2 : 1;
                                    score[0] += 10 * mult;
                                    ob.setBackground(Fa.roundBg(Fa.C_EMERALD_SOFT, Fa.C_EMERALD, Fa.dp(activity, 2), Fa.dp(activity, 12)));
                                    ob.setTextColor(Fa.C_EMERALD);
                                    comboTv.setText("🔥 زنجیره " + Fa.fa(streak[0]) + " (ضریب ×" + Fa.fa(mult) + ") • +" + Fa.fa(10 * mult) + " امتیاز!");
                                    store.savePracticeAnswer(cq.chapterKey, q.optString("id"), pick, true, false);
                                    new Thread(new Runnable() {
                                        @Override public void run() {
                                            if (!store.getAccountCookie().isEmpty()) {
                                                ApiClient.ApiResult r = api.syncPracticeAnswer(cq.chapterKey, q.optString("id"), true);
                                                if (r.ok()) store.markPracticeSynced(cq.chapterKey, q.optString("id"));
                                            }
                                        }
                                    }).start();
                                } else {
                                    streak[0] = 0;
                                    hearts[0]--;
                                    ob.setBackground(Fa.roundBg(Fa.C_ROSE_SOFT, Fa.C_ROSE, Fa.dp(activity, 2), Fa.dp(activity, 12)));
                                    ob.setTextColor(Fa.C_ROSE);
                                    comboTv.setText("❌ اشتباه بود! پاسخ درست: " + (opts.optString(correctOpt)));
                                    StringBuilder hStr = new StringBuilder();
                                    for (int h = 0; h < Math.max(0, hearts[0]); h++) hStr.append("❤️");
                                    for (int h = Math.max(0, hearts[0]); h < 3; h++) hStr.append("🤍");
                                    heartsTv.setText(hStr.toString());
                                }
                                scoreTv.setText("امتیاز: " + Fa.fa(score[0]));
                                handler.postDelayed(showNext[0], ok ? 380L : 850L);
                            }
                        });
                        qStage.addView(ob);
                    }
                }
            }
        };

        timer = new CountDownTimer(60000L, 1000L) {
            @Override
            public void onTick(long ms) {
                int s = (int) (ms / 1000L);
                timeTv.setText("⏱️ " + Fa.fa(s) + " ثانیه");
                timeBar.setProgress(s);
                if (s <= 10) {
                    timeTv.setBackground(Fa.roundBg(Fa.C_ROSE_SOFT, 0, 0, Fa.dp(activity, 99)));
                    timeTv.setTextColor(Fa.C_ROSE);
                }
            }
            @Override
            public void onFinish() {
                renderResult(root, score[0], correctTotal[0], askedTotal[0], "پایان ۶۰ ثانیه");
            }
        }.start();

        showNext[0].run();
    }

    private void renderResult(final LinearLayout root, int score, int correct, int total, String reason) {
        stopTimer();
        boolean isNewRecord = score > store.getBestSpeedScore();
        store.updateBestSpeedScore(score);
        root.removeAllViews();

        LinearLayout resCard = Fa.makeGradientCard(activity,
                Color.parseColor("#059669"), Color.parseColor("#0D9488"));
        resCard.addView(Fa.makeText(activity, isNewRecord ? "🏆 رکورد جدید ثبت شد!" : "⏱️ پایان چالش (" + reason + ")", 18.5f, Color.WHITE, true));
        TextView scTv = Fa.makeText(activity, "امتیاز نهایی شما: " + Fa.fa(score), 22f, Color.WHITE, true);
        scTv.setPadding(0, Fa.dp(activity, 8), 0, Fa.dp(activity, 4));
        resCard.addView(scTv);
        resCard.addView(Fa.makeText(activity,
                "تعداد پاسخ درست: " + Fa.fa(correct) + " از " + Fa.fa(total) + " سوال • بهترین رکورد: " + Fa.fa(store.getBestSpeedScore()),
                13.5f, Color.parseColor("#CCFBF1"), false));
        root.addView(resCard);

        Button againBtn = Fa.makePrimaryBtn(activity, "🔁 بازی دوباره");
        LinearLayout.LayoutParams aLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        aLp.bottomMargin = Fa.dp(activity, 8);
        againBtn.setLayoutParams(aLp);
        againBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { startGame(root); }
        });

        Button backBtn = Fa.makeOutlineBtn(activity, "بازگشت به انتخاب فصل / خانه");
        backBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { onBack.run(); }
        });
        root.addView(againBtn);
        root.addView(backBtn);
    }
}
