package ir.cringeworld.riaziamoz;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class ProfileView {

    private final Activity activity;
    private final LocalStore store;
    private final ApiClient api;
    private final CurriculumRepo repo;
    private final Actions actions;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private int swSeconds = 0;
    private boolean swRunning = false;
    private Runnable swTick;
    private TextView swTimerTv;
    private int tipIndex = 0;

    public interface Actions {
        void onOpenSessionWorkspace(JSONObject wsData);
        void onOpenLessons();
        void onOpenPractice();
        void onOpenLabs();
        void onOpenLiveClass();
        void onOpenSpeedGame();
        void onOpenFlashcards();
        void onProfileChanged(JSONObject profileOrNull);
    }

    public ProfileView(Activity activity, LocalStore store, ApiClient api, CurriculumRepo repo, Actions actions) {
        this.activity = activity;
        this.store = store;
        this.api = api;
        this.repo = repo;
        this.actions = actions;
    }

    public void stopStopwatch() {
        swRunning = false;
        if (swTick != null) {
            mainHandler.removeCallbacks(swTick);
            swTick = null;
        }
    }

    public View build() {
        final ScrollView scroll = new ScrollView(activity);
        scroll.setBackgroundColor(Fa.C_BG);
        scroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        final LinearLayout root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        root.setPadding(0, 0, 0, Fa.dp(activity, 24));
        scroll.addView(root);

        render(root, scroll);
        return scroll;
    }

    private void render(final LinearLayout root, final ScrollView scroll) {
        root.removeAllViews();
        String cached = store.getCachedProfileJson();
        if (cached.isEmpty()) {
            renderGuestAndLogin(root, scroll);
            return;
        }
        try {
            JSONObject profile = new JSONObject(cached);
            renderStudentDashboard(root, scroll, profile);
        } catch (Exception e) {
            store.clearAuth();
            renderGuestAndLogin(root, scroll);
        }
    }

    private void renderGuestAndLogin(final LinearLayout root, final ScrollView scroll) {
        JSONObject cfg = readCfg();
        String siteTitle = cfg != null && !cfg.optString("site_title").isEmpty() ? cfg.optString("site_title") : "مدار ریاضی";

        // 1. Website-Synced Hero Backdrop (madar.css Indigo -> Emerald) + Floating Login Card
        FrameLayout heroWrap = new FrameLayout(activity);
        LinearLayout backdrop = new LinearLayout(activity);
        backdrop.setOrientation(LinearLayout.VERTICAL);
        backdrop.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        backdrop.setBackground(Fa.makeMathBackdrop(activity, Color.parseColor("#4F46E5"), Color.parseColor("#047857"), 28f));
        backdrop.setPadding(Fa.dp(activity, 18), Fa.dp(activity, 16), Fa.dp(activity, 18), Fa.dp(activity, 56));
        backdrop.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        backdrop.addView(Fa.makeText(activity, "سلام به کلاس ریاضی!", 18.5f, Color.WHITE, true));
        TextView heroSub = Fa.makeText(activity,
                Fa.fa(repo.getTotalChapterCount()) + " فصل • " + Fa.faNum(repo.getTotalQuestionCount()) + " سوال • " + Fa.fa(repo.getTotalLabCount()) + " آزمایشگاه تعاملی",
                12.5f, Color.parseColor("#EEF2FF"), false);
        heroSub.setPadding(0, Fa.dp(activity, 4), 0, 0);
        backdrop.addView(heroSub);
        heroWrap.addView(backdrop);

        LinearLayout innerPad = new LinearLayout(activity);
        innerPad.setOrientation(LinearLayout.VERTICAL);
        innerPad.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        FrameLayout.LayoutParams ipLp = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        ipLp.topMargin = Fa.dp(activity, 78);
        ipLp.leftMargin = Fa.dp(activity, 14);
        ipLp.rightMargin = Fa.dp(activity, 14);
        innerPad.setLayoutParams(ipLp);

        // Single Focal Elevated Card on the screen (4dp lift, warm paper surface)
        LinearLayout loginCard = Fa.makeCard(activity);
        loginCard.setElevation(Fa.dp(activity, 4));
        LinearLayout.LayoutParams lcLp = (LinearLayout.LayoutParams) loginCard.getLayoutParams();
        lcLp.bottomMargin = Fa.dp(activity, 14);

        TextView lTitle = Fa.makeText(activity, "ورود به پروفایل دانش‌آموز", 15.2f, Fa.C_TEXT, true);
        loginCard.addView(lTitle);
        TextView lHint = Fa.makeText(activity, "فقط کد مدرسه و کد ملی ۱۰ رقمی را وارد کنید", 12f, Fa.C_MUTED, false);
        lHint.setPadding(0, Fa.dp(activity, 2), 0, Fa.dp(activity, 10));
        loginCard.addView(lHint);

        LinearLayout fieldsRow = new LinearLayout(activity);
        fieldsRow.setOrientation(LinearLayout.HORIZONTAL);
        fieldsRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout.LayoutParams frLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        frLp.bottomMargin = Fa.dp(activity, 12);
        fieldsRow.setLayoutParams(frLp);

        final EditText schoolIn = Fa.makeInput(activity, "کد مدرسه", InputType.TYPE_CLASS_NUMBER);
        schoolIn.setGravity(Gravity.CENTER);
        schoolIn.setMinimumHeight(Fa.dp(activity, 48));
        schoolIn.setBackground(Fa.roundBg(Fa.C_SLATE_SOFT, Fa.C_BORDER, Fa.dp(activity, 1), Fa.dp(activity, 13)));
        LinearLayout.LayoutParams iLp1 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 0.38f);
        iLp1.setMarginEnd(Fa.dp(activity, 8));
        schoolIn.setLayoutParams(iLp1);

        final EditText nidIn = Fa.makeInput(activity, "کد ملی ۱۰ رقمی", InputType.TYPE_CLASS_NUMBER);
        nidIn.setGravity(Gravity.CENTER);
        nidIn.setMinimumHeight(Fa.dp(activity, 48));
        nidIn.setBackground(Fa.roundBg(Fa.C_SLATE_SOFT, Fa.C_BORDER, Fa.dp(activity, 1), Fa.dp(activity, 13)));
        LinearLayout.LayoutParams iLp2 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 0.62f);
        nidIn.setLayoutParams(iLp2);

        fieldsRow.addView(schoolIn);
        fieldsRow.addView(nidIn);
        loginCard.addView(fieldsRow);

        final TextView errTv = Fa.makeText(activity, "", 12.4f, Fa.C_ROSE, true);
        errTv.setVisibility(View.GONE);
        errTv.setPadding(0, 0, 0, Fa.dp(activity, 8));
        loginCard.addView(errTv);

        final Button loginBtn = Fa.makeAccentBtn(activity, "ورود به حساب و شروع تمرین");
        loginBtn.setMinimumHeight(Fa.dp(activity, 48));
        loginBtn.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        loginBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                final String sc = Fa.toLatinDigits(schoolIn.getText().toString()).trim();
                final String nid = Fa.toLatinDigits(nidIn.getText().toString()).trim();
                if (sc.isEmpty()) {
                    errTv.setText("لطفاً کد مدرسه را وارد کنید.");
                    errTv.setVisibility(View.VISIBLE);
                    return;
                }
                if (nid.length() != 10) {
                    errTv.setText("کد ملی باید دقیقاً ۱۰ رقم باشد.");
                    errTv.setVisibility(View.VISIBLE);
                    return;
                }
                errTv.setVisibility(View.GONE);
                loginBtn.setEnabled(false);
                loginBtn.setText("در حال ورود...");

                new Thread(new Runnable() {
                    @Override
                    public void run() {
                        final ApiClient.ApiResult res = api.login(sc, nid);
                        if (res.ok()) {
                            api.flushOfflineQueues();
                            api.fetchProfile();
                        }
                        mainHandler.post(new Runnable() {
                            @Override
                            public void run() {
                                loginBtn.setEnabled(true);
                                loginBtn.setText("ورود به حساب و شروع تمرین");
                                if (res.ok()) {
                                    Fa.toast(activity, "خوش آمدید! ورود با موفقیت انجام شد ✓");
                                    try {
                                        JSONObject prof = new JSONObject(store.getCachedProfileJson());
                                        int grade = prof.optJSONObject("account") != null ? prof.optJSONObject("account").optInt("grade", 7) : 7;
                                        store.saveSelectedChapter(grade == 9 ? "g9-ch4" : grade == 8 ? "g8-ch4" : "g7-ch5");
                                        actions.onProfileChanged(prof);
                                    } catch (Exception ignored) {}
                                    render(root, scroll);
                                } else {
                                    errTv.setText(res.error);
                                    errTv.setVisibility(View.VISIBLE);
                                }
                            }
                        });
                    }
                }).start();
            }
        });
        loginCard.addView(loginBtn);
        innerPad.addView(loginCard);
        heroWrap.addView(innerPad);
        root.addView(heroWrap);

        // Rest of Guest Content inside cleanly padded column
        LinearLayout bodyCol = new LinearLayout(activity);
        bodyCol.setOrientation(LinearLayout.VERTICAL);
        bodyCol.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        bodyCol.setPadding(Fa.dp(activity, 14), Fa.dp(activity, 2), Fa.dp(activity, 14), 0);

        // 2. Asymmetric Studio Section (RHYTHM 3: Hero Challenge Strip + Two Utility Columns)
        addEditorialStudioLayout(bodyCol);

        // 3. Interactive Daily Golden Tip Card (alive, useful, fills space warmly!)
        addDailyTipCard(bodyCol);

        // 4. Clean Warm Support Footer with BiDi-Safe Phone Number
        addFooterCard(bodyCol);
        root.addView(bodyCol);
    }

    private void renderStudentDashboard(final LinearLayout root, final ScrollView scroll, final JSONObject profile) {
        final JSONObject acc = profile.optJSONObject("account");
        final JSONObject rewards = profile.optJSONObject("rewards");
        final JSONObject studyStats = profile.optJSONObject("study_stats");
        final JSONArray sessions = profile.optJSONArray("sessions");
        final JSONArray leaderboard = profile.optJSONArray("classmates_leaderboard");

        LinearLayout bodyCol = new LinearLayout(activity);
        bodyCol.setOrientation(LinearLayout.VERTICAL);
        bodyCol.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int pad = Fa.dp(activity, 14);
        bodyCol.setPadding(pad, pad, pad, 0);

        // 1. Live Class Alert Banner (shown automatically ONLY while teacher is live)
        final LinearLayout liveBanner = Fa.makeTintedCard(activity, Fa.C_ROSE_SOFT, Color.parseColor("#FDA4AF"));
        liveBanner.setVisibility(View.GONE);
        final TextView liveBannerTv = Fa.makeText(activity, "کلاس زنده استاد هم‌اکنون در حال برگزاری است!", 14f, Fa.C_ROSE, true);
        Button joinLiveBtn = Fa.makeRoseBtn(activity, "ورود سریع به کلاس زنده");
        LinearLayout.LayoutParams jlLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        jlLp.topMargin = Fa.dp(activity, 8);
        joinLiveBtn.setLayoutParams(jlLp);
        joinLiveBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { actions.onOpenLiveClass(); }
        });
        liveBanner.addView(liveBannerTv);
        liveBanner.addView(joinLiveBtn);
        bodyCol.addView(liveBanner);

        // 2. Unified Brand Hero Card (Student Identity + Bonus Progress Ring)
        LinearLayout heroCard = Fa.makeCard(activity);
        heroCard.setBackground(Fa.makeMathBackdrop(activity, Color.parseColor("#4F46E5"), Color.parseColor("#047857"), 20f));
        heroCard.setElevation(Fa.dp(activity, 4));

        LinearLayout topFlex = new LinearLayout(activity);
        topFlex.setOrientation(LinearLayout.HORIZONTAL);
        topFlex.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        topFlex.setGravity(Gravity.CENTER_VERTICAL);

        LinearLayout infoCol = new LinearLayout(activity);
        infoCol.setOrientation(LinearLayout.VERTICAL);
        infoCol.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        if (acc != null) {
            infoCol.addView(Fa.makeText(activity, acc.optString("school_short_name", acc.optString("school_name", "")), 11.8f, Color.parseColor("#ECFDF5"), false));
            infoCol.addView(Fa.makeText(activity, acc.optString("full_name", "دانش‌آموز"), 17.5f, Color.WHITE, true));
            infoCol.addView(Fa.makeText(activity, "پایه " + Fa.fa(acc.optInt("grade", 7)) + " • کلاس " + Fa.fa(acc.optString("class_code")), 12.2f, Color.parseColor("#EEF2FF"), false));
        }

        int stepCount = rewards != null ? rewards.optInt("step_count", 10) : 10;
        int step = rewards != null ? rewards.optInt("progress_in_step", 0) : 0;
        double bonus = rewards != null ? rewards.optDouble("bonus_grade", 0) : 0;
        int totalCorrect = rewards != null ? rewards.optInt("correct_count", 0) : 0;

        Fa.ProgressRingView ring = new Fa.ProgressRingView(activity, Color.WHITE, Color.argb(65, 255, 255, 255), Color.WHITE);
        ring.setData(stepCount > 0 ? (float) step / stepCount : 0f, Fa.fa(step) + "/" + Fa.fa(stepCount));
        LinearLayout.LayoutParams ringLp = new LinearLayout.LayoutParams(Fa.dp(activity, 68), Fa.dp(activity, 68));
        ringLp.setMarginStart(Fa.dp(activity, 10));
        ring.setLayoutParams(ringLp);

        topFlex.addView(infoCol);
        topFlex.addView(ring);
        heroCard.addView(topFlex);

        TextView rwLine = Fa.makeText(activity,
                "نمره تشویقی: +" + Fa.fa(String.valueOf(bonus).replace('.', '/')) + "  |  تست درست: " + Fa.fa(totalCorrect) + "  |  زنجیره: " + Fa.fa(store.getDailyStreak()) + " روز",
                12f, Color.WHITE, true);
        rwLine.setPadding(0, Fa.dp(activity, 10), 0, Fa.dp(activity, 10));
        heroCard.addView(rwLine);

        LinearLayout heroBtns = new LinearLayout(activity);
        heroBtns.setOrientation(LinearLayout.HORIZONTAL);
        heroBtns.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        Button syncBtn = Fa.makeButton(activity, "بروزرسانی حساب", Color.argb(48, 255, 255, 255), Color.WHITE, Color.TRANSPARENT);
        LinearLayout.LayoutParams b1 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        b1.setMarginEnd(Fa.dp(activity, 6));
        syncBtn.setLayoutParams(b1);
        syncBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                Fa.toast(activity, "در حال همگام‌سازی...");
                new Thread(new Runnable() {
                    @Override public void run() {
                        api.flushOfflineQueues();
                        api.fetchSiteSettings();
                        final ApiClient.ApiResult res = api.fetchProfile();
                        mainHandler.post(new Runnable() {
                            @Override public void run() {
                                if (res.ok()) { Fa.toast(activity, "بروزرسانی شد ✓"); render(root, scroll); }
                                else { Fa.toast(activity, res.error); if (res.status == 401) render(root, scroll); }
                            }
                        });
                    }
                }).start();
            }
        });

        Button outBtn = Fa.makeButton(activity, "خروج", Color.argb(36, 0, 0, 0), Color.WHITE, Color.TRANSPARENT);
        outBtn.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        outBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                Fa.confirm(activity, "خروج از حساب", "آیا از حساب دانش‌آموزی خود خارج می‌شوید؟", "خروج", new Runnable() {
                    @Override public void run() {
                        stopStopwatch();
                        new Thread(new Runnable() { @Override public void run() { api.logout(); } }).start();
                        store.clearAuth();
                        actions.onProfileChanged(null);
                        render(root, scroll);
                    }
                });
            }
        });
        heroBtns.addView(syncBtn);
        heroBtns.addView(outBtn);
        heroCard.addView(heroBtns);
        bodyCol.addView(heroCard);

        // 3. Assigned Sessions / Exams
        LinearLayout sessHead = Fa.makeCard(activity);
        sessHead.addView(Fa.makeText(activity, "تکالیف و آزمون‌های کلاسی من", 15f, Fa.C_TEXT, true));
        if (sessions == null || sessions.length() == 0) {
            sessHead.addView(Fa.makeText(activity,
                    "تمرین باز جدیدی برای کلاس ثبت نشده؛ می‌توانید در چالش ۶۰ ثانیه یا بانک تمرین تمرین کنید.",
                    12.5f, Fa.C_MUTED, false));
            bodyCol.addView(sessHead);
        } else {
            bodyCol.addView(sessHead);
            for (int i = 0; i < sessions.length(); i++) {
                final JSONObject s = sessions.optJSONObject(i);
                if (s == null) continue;
                boolean submitted = !s.isNull("submitted_at") && !s.optString("submitted_at", "").isEmpty();
                boolean entered = !s.isNull("entered_at") && !s.optString("entered_at", "").isEmpty();

                LinearLayout sc = Fa.makeCard(activity);
                TextView statusChip = submitted
                        ? Fa.makeChip(activity, "ارسال‌شده ✓", Fa.C_EMERALD_SOFT, Fa.C_EMERALD)
                        : entered
                            ? Fa.makeChip(activity, "در حال انجام (" + Fa.fa(s.optInt("answered_count")) + " از " + Fa.fa(s.optInt("total_questions")) + ")", Fa.C_AMBER_SOFT, Fa.C_AMBER)
                            : Fa.makeChip(activity, "جدید • آماده شروع", Fa.C_INDIGO_SOFT, Fa.C_INDIGO);
                sc.addView(statusChip);

                TextView st = Fa.makeText(activity, s.optString("title"), 15f, Fa.C_TEXT, true);
                st.setPadding(0, Fa.dp(activity, 8), 0, Fa.dp(activity, 4));
                sc.addView(st);
                String desc = s.optString("description", "");
                if (!desc.isEmpty()) sc.addView(Fa.makeText(activity, desc, 12.5f, Fa.C_MUTED, false));
                if (submitted && !s.isNull("descriptive_score")) {
                    sc.addView(Fa.makeText(activity,
                            "نمره معلم: " + Fa.fa(s.opt("descriptive_score")) + " از " + Fa.fa(s.optInt("descriptive_max", 20)),
                            13.2f, Fa.C_EMERALD, true));
                }

                final Button openBtn = submitted
                        ? Fa.makeOutlineBtn(activity, "مشاهده کارنامه و پاسخنامه")
                        : Fa.makePrimaryBtn(activity, entered ? "ادامه حل تمرین" : "شروع تمرین");
                LinearLayout.LayoutParams oLp = new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                oLp.topMargin = Fa.dp(activity, 10);
                openBtn.setLayoutParams(oLp);
                final int sid = s.optInt("id");
                openBtn.setOnClickListener(new View.OnClickListener() {
                    @Override public void onClick(View v) {
                        openBtn.setEnabled(false);
                        openBtn.setText("در حال باز کردن...");
                        new Thread(new Runnable() {
                            @Override public void run() {
                                final ApiClient.ApiResult res = api.enterSession(sid);
                                mainHandler.post(new Runnable() {
                                    @Override public void run() {
                                        openBtn.setEnabled(true);
                                        openBtn.setText("باز کردن تمرین");
                                        if (res.ok() && res.json != null) actions.onOpenSessionWorkspace(res.json);
                                        else Fa.toast(activity, res.error);
                                    }
                                });
                            }
                        }).start();
                    }
                });
                sc.addView(openBtn);
                bodyCol.addView(sc);
            }
        }

        // 4. Asymmetric Studio Shortcuts
        addEditorialStudioLayout(bodyCol);

        // 5. Study Stopwatch Card
        LinearLayout swCard = Fa.makeCard(activity);
        int todayMin = studyStats != null ? studyStats.optInt("today_minutes", 0) : 0;
        int totalMin = studyStats != null ? studyStats.optInt("total_minutes", 0) : 0;
        swCard.addView(Fa.makeText(activity, "کرنومتر مطالعه ریاضی", 14.5f, Fa.C_TEXT, true));
        swCard.addView(Fa.makeText(activity,
                "امروز: " + Fa.fa(todayMin) + " دقیقه • کل: " + Fa.fa(totalMin) + " دقیقه",
                12f, Fa.C_MUTED, false));

        swTimerTv = Fa.makeText(activity, formatSec(swSeconds), 24f, Fa.C_INDIGO, true);
        swTimerTv.setGravity(Gravity.CENTER);
        swTimerTv.setPadding(0, Fa.dp(activity, 6), 0, Fa.dp(activity, 8));
        swCard.addView(swTimerTv);

        final EditText topicIn = Fa.makeInput(activity, "موضوع مطالعه (مثلاً: فصل ۵)", InputType.TYPE_CLASS_TEXT);
        LinearLayout.LayoutParams tLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        tLp.bottomMargin = Fa.dp(activity, 8);
        topicIn.setLayoutParams(tLp);
        swCard.addView(topicIn);

        LinearLayout swRow = new LinearLayout(activity);
        swRow.setOrientation(LinearLayout.HORIZONTAL);
        swRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        final Button swStartBtn = Fa.makePrimaryBtn(activity, swRunning ? "توقف" : "شروع");
        LinearLayout.LayoutParams sb1 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        sb1.setMarginEnd(Fa.dp(activity, 6));
        swStartBtn.setLayoutParams(sb1);
        swStartBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                if (swRunning) { stopStopwatch(); swStartBtn.setText("ادامه"); }
                else {
                    swRunning = true; swStartBtn.setText("توقف");
                    swTick = new Runnable() {
                        @Override public void run() {
                            if (!swRunning) return;
                            swSeconds++;
                            if (swTimerTv != null) swTimerTv.setText(formatSec(swSeconds));
                            mainHandler.postDelayed(this, 1000L);
                        }
                    };
                    mainHandler.postDelayed(swTick, 1000L);
                }
            }
        });

        final Button swSaveBtn = Fa.makeEmeraldBtn(activity, "ثبت مطالعه");
        LinearLayout.LayoutParams sb2 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        sb2.setMarginStart(Fa.dp(activity, 6));
        swSaveBtn.setLayoutParams(sb2);
        swSaveBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                final int mins = Math.max(1, Math.round(swSeconds / 60f));
                final String topic = topicIn.getText().toString().trim().isEmpty() ? "مطالعه و تمرین ریاضی" : topicIn.getText().toString().trim();
                stopStopwatch(); swSeconds = 0;
                if (swTimerTv != null) swTimerTv.setText(formatSec(0));
                swStartBtn.setText("شروع");
                String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
                final long localId = store.addLocalStudyLog(mins, topic, today, false);
                Fa.toast(activity, "ثبت شد (" + Fa.fa(mins) + " دقیقه) ✓");
                new Thread(new Runnable() {
                    @Override public void run() {
                        ApiClient.ApiResult r = api.submitStudyLog(mins, topic);
                        if (r.ok()) { store.markStudyLogSynced(localId); api.fetchProfile(); }
                        mainHandler.post(new Runnable() { @Override public void run() { render(root, scroll); } });
                    }
                }).start();
            }
        });
        swRow.addView(swStartBtn);
        swRow.addView(swSaveBtn);
        swCard.addView(swRow);
        bodyCol.addView(swCard);

        addMasteryChartCard(bodyCol);

        if (leaderboard != null && leaderboard.length() > 0) {
            LinearLayout lbCard = Fa.makeCard(activity);
            lbCard.addView(Fa.makeText(activity, "رتبه‌بندی برترهای کلاس", 14.5f, Fa.C_TEXT, true));
            for (int i = 0; i < Math.min(8, leaderboard.length()); i++) {
                JSONObject row = leaderboard.optJSONObject(i);
                if (row == null) continue;
                TextView lt = Fa.makeText(activity,
                        Fa.fa(i + 1) + ". " + row.optString("full_name") + ": " + Fa.fa(row.optInt("correct_count", 0)) + " تست • " + Fa.fa(row.optInt("total_minutes", 0)) + " دقیقه",
                        12.8f, row.optBoolean("is_self", false) ? Fa.C_INDIGO : Fa.C_MUTED, row.optBoolean("is_self", false));
                lt.setPadding(0, Fa.dp(activity, 5), 0, 0);
                lbCard.addView(lt);
            }
            bodyCol.addView(lbCard);
        }

        addFooterCard(bodyCol);
        root.addView(bodyCol);

        new Thread(new Runnable() {
            @Override public void run() {
                final JSONObject live = api.fetchLiveRoomState();
                if (live != null && live.optBoolean("teacherPresent", false) && "open".equals(live.optString("roomStatus"))) {
                    final JSONObject counts = live.optJSONObject("counts");
                    final int total = counts != null ? counts.optInt("total", 1) : 1;
                    mainHandler.post(new Runnable() {
                        @Override public void run() {
                            liveBanner.setVisibility(View.VISIBLE);
                            liveBannerTv.setText("کلاس زنده استاد هم‌اکنون در حال برگزاری است! (" + Fa.fa(total) + " نفر حاضر)");
                        }
                    });
                }
            }
        }).start();
    }

    private void addEditorialStudioLayout(LinearLayout root) {
        // Full-width Horizontal Challenge Showcase (Asymmetric contrast vs card grid)
        LinearLayout speedHero = new LinearLayout(activity);
        speedHero.setOrientation(LinearLayout.HORIZONTAL);
        speedHero.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        speedHero.setGravity(Gravity.CENTER_VERTICAL);
        speedHero.setPadding(Fa.dp(activity, 14), Fa.dp(activity, 14), Fa.dp(activity, 14), Fa.dp(activity, 14));
        speedHero.setMinimumHeight(Fa.dp(activity, 64));
        GradientDrawable sg = new GradientDrawable(GradientDrawable.Orientation.RIGHT_LEFT,
                new int[]{Color.parseColor("#4F46E5"), Color.parseColor("#4338CA")});
        sg.setCornerRadius(Fa.dp(activity, 18));
        speedHero.setBackground(sg);
        LinearLayout.LayoutParams sLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        sLp.bottomMargin = Fa.dp(activity, 10);
        speedHero.setLayoutParams(sLp);

        ImageView sIco = new ImageView(activity);
        sIco.setImageDrawable(Icons.of(activity, Icons.BOLT, Color.parseColor("#4F46E5"), 20f));
        sIco.setScaleType(ImageView.ScaleType.CENTER);
        sIco.setBackground(Fa.roundBg(Color.parseColor("#EEF2FF"), 0, 0, Fa.dp(activity, 12)));
        LinearLayout.LayoutParams siLp = new LinearLayout.LayoutParams(Fa.dp(activity, 44), Fa.dp(activity, 44));
        siLp.setMarginEnd(Fa.dp(activity, 12));
        sIco.setLayoutParams(siLp);

        LinearLayout sTxt = new LinearLayout(activity);
        sTxt.setOrientation(LinearLayout.VERTICAL);
        sTxt.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        sTxt.addView(Fa.makeText(activity, "چالش ۶۰ ثانیه ریاضی", 14.5f, Color.WHITE, true));
        sTxt.addView(Fa.makeText(activity, "بهترین رکورد ثبت‌شده: " + Fa.fa(store.getBestSpeedScore()) + " امتیاز", 11.8f, Color.parseColor("#E0E7FF"), false));

        TextView playPill = Fa.makeChip(activity, "شروع رقابت", Color.parseColor("#047857"), Color.WHITE);
        playPill.setPadding(Fa.dp(activity, 12), Fa.dp(activity, 8), Fa.dp(activity, 12), Fa.dp(activity, 8));

        speedHero.addView(sIco);
        speedHero.addView(sTxt);
        speedHero.addView(playPill);
        speedHero.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { actions.onOpenSpeedGame(); }
        });
        root.addView(speedHero);

        // Two-Column Flat Tactile Shortcuts below (Distinct surface + border, no floating shadow)
        LinearLayout row = new LinearLayout(activity);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout.LayoutParams rLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rLp.bottomMargin = Fa.dp(activity, 12);
        row.setLayoutParams(rLp);

        View t1 = makeFlatUtilityTile(Icons.CARDS, "فلش‌کارت ۳بعدی", "مرور فرمول و نکات",
                Fa.C_SURFACE, Fa.C_BORDER, Fa.C_INDIGO, Fa.C_INDIGO_SOFT, new View.OnClickListener() {
            @Override public void onClick(View v) { actions.onOpenFlashcards(); }
        });
        LinearLayout.LayoutParams p1 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        p1.setMarginEnd(Fa.dp(activity, 5));
        t1.setLayoutParams(p1);

        View t2 = makeFlatUtilityTile(Icons.TARGET, "بانک " + Fa.faNum(repo.getTotalQuestionCount()) + " سوال",
                Fa.fa(repo.getTotalChapterCount()) + " فصل • " + Fa.fa(repo.getTotalLabCount()) + " آزمایشگاه",
                Fa.C_INDIGO_SOFT, Fa.C_BORDER, Fa.C_INDIGO, Fa.C_SURFACE, new View.OnClickListener() {
            @Override public void onClick(View v) { actions.onOpenPractice(); }
        });
        LinearLayout.LayoutParams p2 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        p2.setMarginStart(Fa.dp(activity, 5));
        t2.setLayoutParams(p2);

        row.addView(t1);
        row.addView(t2);
        root.addView(row);
    }

    private View makeFlatUtilityTile(int iconKind, String title, String sub, int bg, int border, int iconTint, int iconBoxBg, View.OnClickListener click) {
        LinearLayout tile = new LinearLayout(activity);
        tile.setOrientation(LinearLayout.HORIZONTAL);
        tile.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        tile.setGravity(Gravity.CENTER_VERTICAL);
        tile.setMinimumHeight(Fa.dp(activity, 58));
        tile.setPadding(Fa.dp(activity, 11), Fa.dp(activity, 11), Fa.dp(activity, 11), Fa.dp(activity, 11));
        tile.setBackground(Fa.rippleBg(bg, border, Fa.dp(activity, 1), Fa.dp(activity, 16)));

        ImageView ico = new ImageView(activity);
        ico.setImageDrawable(Icons.of(activity, iconKind, iconTint, 19f));
        ico.setScaleType(ImageView.ScaleType.CENTER);
        ico.setBackground(Fa.roundBg(iconBoxBg, 0, 0, Fa.dp(activity, 11)));
        LinearLayout.LayoutParams iLp = new LinearLayout.LayoutParams(Fa.dp(activity, 38), Fa.dp(activity, 38));
        iLp.setMarginEnd(Fa.dp(activity, 9));
        ico.setLayoutParams(iLp);

        LinearLayout txt = new LinearLayout(activity);
        txt.setOrientation(LinearLayout.VERTICAL);
        txt.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        txt.addView(Fa.makeText(activity, title, 12.8f, Fa.C_TEXT, true));
        txt.addView(Fa.makeText(activity, sub, 11f, Fa.C_MUTED, false));

        tile.addView(ico);
        tile.addView(txt);
        tile.setOnClickListener(click);
        return tile;
    }

    private void addDailyTipCard(LinearLayout root) {
        final List<String[]> tips = new ArrayList<>();
        for (JSONObject ch : repo.getOrderedChapters()) {
            String chKey = ch.optString("key");
            String chTitle = repo.getShortChapterLabel(chKey);
            JSONArray lessons = ch.optJSONArray("lessons");
            if (lessons == null) continue;
            for (int i = 0; i < lessons.length(); i++) {
                JSONObject l = lessons.optJSONObject(i);
                if (l == null) continue;
                String g = l.optString("goldenRule", "");
                if (!g.isEmpty()) tips.add(new String[]{chKey, chTitle + " • " + l.optString("title"), g});
            }
        }
        if (tips.isEmpty()) return;

        LinearLayout card = Fa.makeTintedCard(activity, Fa.C_AMBER_SOFT, Color.parseColor("#FDE68A"));
        LinearLayout hRow = new LinearLayout(activity);
        hRow.setOrientation(LinearLayout.HORIZONTAL);
        hRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        hRow.setGravity(Gravity.CENTER_VERTICAL);

        ImageView tipIco = new ImageView(activity);
        tipIco.setImageDrawable(Icons.of(activity, Icons.IDEA, Fa.C_AMBER, 19f));
        LinearLayout.LayoutParams tiLp = new LinearLayout.LayoutParams(Fa.dp(activity, 22), Fa.dp(activity, 22));
        tiLp.setMarginEnd(Fa.dp(activity, 6));
        tipIco.setLayoutParams(tiLp);

        final TextView titleTv = Fa.makeText(activity, "نکته طلایی امروز", 14.2f, Fa.C_AMBER, true);
        titleTv.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        hRow.addView(tipIco);
        hRow.addView(titleTv);
        card.addView(hRow);

        final TextView subTv = Fa.makeText(activity, "", 11.8f, Fa.C_MUTED, true);
        subTv.setPadding(0, Fa.dp(activity, 6), 0, Fa.dp(activity, 4));
        final TextView bodyTv = Fa.makeText(activity, "", 13.2f, Fa.C_TEXT, false);
        bodyTv.setPadding(0, 0, 0, Fa.dp(activity, 10));
        card.addView(subTv);
        card.addView(bodyTv);

        LinearLayout btnRow = new LinearLayout(activity);
        btnRow.setOrientation(LinearLayout.HORIZONTAL);
        btnRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        Button nextBtn = Fa.makeButton(activity, "نکته بعدی", Fa.C_SURFACE, Fa.C_AMBER, Color.parseColor("#FCD34D"));
        LinearLayout.LayoutParams nbLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        nbLp.setMarginEnd(Fa.dp(activity, 6));
        nextBtn.setLayoutParams(nbLp);

        Button studyBtn = Fa.makeButton(activity, "مرور درس مربوطه", Fa.C_INDIGO_SOFT, Fa.C_INDIGO, Color.TRANSPARENT);
        LinearLayout.LayoutParams stLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        stLp.setMarginStart(Fa.dp(activity, 6));
        studyBtn.setLayoutParams(stLp);

        final Runnable updateTip = new Runnable() {
            @Override public void run() {
                String[] t = tips.get(tipIndex % tips.size());
                subTv.setText(t[1]);
                bodyTv.setText(t[2]);
            }
        };
        updateTip.run();
        nextBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                tipIndex = (tipIndex + 1) % tips.size();
                bodyTv.setAlpha(0.2f);
                updateTip.run();
                bodyTv.animate().alpha(1f).setDuration(180).start();
            }
        });
        studyBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                String[] t = tips.get(tipIndex % tips.size());
                store.saveSelectedChapter(t[0]);
                actions.onOpenLessons();
            }
        });
        btnRow.addView(nextBtn);
        btnRow.addView(studyBtn);
        card.addView(btnRow);
        root.addView(card);
    }

    private void addMasteryChartCard(LinearLayout root) {
        LinearLayout cCard = Fa.makeCard(activity);
        cCard.addView(Fa.makeText(activity, "پیشرفت حل تمرین به تفکیک پایه (" + Fa.fa(repo.getTotalChapterCount()) + " فصل)", 14.5f, Fa.C_TEXT, true));
        int[] grades = {7, 8, 9};
        String[] labels = {"پایه هفتم", "پایه هشتم", "پایه نهم"};
        float[] vals = new float[grades.length];
        String[] vTexts = new String[grades.length];
        for (int i = 0; i < grades.length; i++) {
            int total = 0;
            int solved = 0;
            for (JSONObject ch : repo.getChaptersByGrade(grades[i])) {
                String k = ch.optString("key");
                int t = (ch.optJSONArray("openPractice") != null) ? ch.optJSONArray("openPractice").length() : 0;
                total += t;
                int local = store.getPracticeSelections(k).size();
                int srv = store.getServerCompletions(k).size();
                solved += Math.max(local, srv);
            }
            vals[i] = Math.min(1f, (float) solved / Math.max(1, total));
            vTexts[i] = Fa.fa(solved);
        }
        Fa.ChapterBarChartView chart = new Fa.ChapterBarChartView(activity, labels, vals, vTexts);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Fa.dp(activity, 125));
        lp.topMargin = Fa.dp(activity, 8);
        chart.setLayoutParams(lp);
        cCard.addView(chart);
        root.addView(cCard);
    }

    private void addUpdateBar(LinearLayout root) {
        final AppUpdater.UpdateInfo info = AppUpdater.readCachedUpdateInfo(activity, store);
        LinearLayout uCard = info.hasUpdate
                ? Fa.makeTintedCard(activity, Fa.C_INDIGO_SOFT, Fa.C_INDIGO)
                : Fa.makeCard(activity);
        uCard.setPadding(Fa.dp(activity, 12), Fa.dp(activity, 10), Fa.dp(activity, 12), Fa.dp(activity, 10));

        LinearLayout row = new LinearLayout(activity);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        row.setGravity(Gravity.CENTER_VERTICAL);

        ImageView ico = new ImageView(activity);
        ico.setImageDrawable(Icons.of(activity, Icons.DOWNLOAD, Fa.C_INDIGO, 18f));
        ico.setScaleType(ImageView.ScaleType.CENTER);
        ico.setBackground(Fa.roundBg(info.hasUpdate ? Fa.C_SURFACE : Fa.C_INDIGO_SOFT, 0, 0, Fa.dp(activity, 10)));
        LinearLayout.LayoutParams iLp = new LinearLayout.LayoutParams(Fa.dp(activity, 36), Fa.dp(activity, 36));
        iLp.setMarginEnd(Fa.dp(activity, 10));
        ico.setLayoutParams(iLp);

        LinearLayout txt = new LinearLayout(activity);
        txt.setOrientation(LinearLayout.VERTICAL);
        txt.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        if (info.hasUpdate) {
            txt.addView(Fa.makeText(activity, "نسخه جدید " + Fa.fa(info.remoteName) + " آماده نصب است", 12.8f, Fa.C_TEXT, true));
            txt.addView(Fa.makeText(activity, "نسخه فعلی: " + Fa.fa(info.currentName), 11.2f, Fa.C_MUTED, false));
        } else {
            txt.addView(Fa.makeText(activity, "بروزرسانی برنامه", 12.8f, Fa.C_TEXT, true));
            txt.addView(Fa.makeText(activity, "نسخه فعلی: " + Fa.fa(info.currentName), 11.2f, Fa.C_MUTED, false));
        }

        final Button actionBtn = info.hasUpdate
                ? Fa.makePrimaryBtn(activity, "دریافت و نصب")
                : Fa.makeOutlineBtn(activity, "بررسی نسخه جدید");
        LinearLayout.LayoutParams bLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bLp.setMarginStart(Fa.dp(activity, 8));
        actionBtn.setLayoutParams(bLp);
        actionBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (info.hasUpdate) {
                    AppUpdater.showUpdateAvailableDialog(activity, info);
                    return;
                }
                actionBtn.setEnabled(false);
                actionBtn.setText("در حال بررسی...");
                AppUpdater.checkManually(activity, api, store, new Runnable() {
                    @Override
                    public void run() {
                        actionBtn.setEnabled(true);
                        actionBtn.setText("بررسی نسخه جدید");
                    }
                });
            }
        });

        row.addView(ico);
        row.addView(txt);
        row.addView(actionBtn);
        uCard.addView(row);
        root.addView(uCard);
    }

    private void addFooterCard(LinearLayout root) {
        addUpdateBar(root);
        JSONObject cfg = readCfg();
        String footerText = "طراحی و پشتیبانی: جلایری (پیام‌رسان شاد و تماس)";
        String phoneDisplay = "0903 203 7807";
        if (cfg != null && !cfg.optString("footer_text").isEmpty()) {
            String raw = cfg.optString("footer_text");
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("(09[0-9۰-۹]{2}[\\s\\-]?[0-9۰-۹]{3}[\\s\\-]?[0-9۰-۹]{4})").matcher(raw);
            if (m.find()) {
                phoneDisplay = Fa.toLatinDigits(m.group(1)).replaceAll("\\s+", " ").trim();
                footerText = raw.replace(m.group(1), "").replace("—", "").trim();
                if (footerText.endsWith("-") || footerText.endsWith(":")) {
                    footerText = footerText.substring(0, footerText.length() - 1).trim();
                }
            } else {
                footerText = raw.replace("—", "").trim();
            }
        }

        LinearLayout fCard = Fa.makeCard(activity);
        fCard.setPadding(Fa.dp(activity, 12), Fa.dp(activity, 10), Fa.dp(activity, 12), Fa.dp(activity, 10));
        LinearLayout row = new LinearLayout(activity);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        row.setGravity(Gravity.CENTER_VERTICAL);

        TextView labelTv = Fa.makeText(activity, footerText, 11.6f, Fa.C_MUTED, false);
        labelTv.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

        // Explicit LTR Container + TextDirection so 0903 203 7807 ALWAYS reads left-to-right!
        LinearLayout phonePill = new LinearLayout(activity);
        phonePill.setOrientation(LinearLayout.HORIZONTAL);
        phonePill.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
        phonePill.setGravity(Gravity.CENTER_VERTICAL);
        phonePill.setMinimumHeight(Fa.dp(activity, 44));
        phonePill.setPadding(Fa.dp(activity, 12), Fa.dp(activity, 6), Fa.dp(activity, 12), Fa.dp(activity, 6));
        phonePill.setBackground(Fa.rippleBg(Fa.C_EMERALD_SOFT, 0, 0, Fa.dp(activity, 99)));
        LinearLayout.LayoutParams pLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        pLp.setMarginStart(Fa.dp(activity, 8));
        phonePill.setLayoutParams(pLp);

        ImageView pIco = new ImageView(activity);
        pIco.setImageDrawable(Icons.of(activity, Icons.PHONE, Fa.C_EMERALD, 15f));
        LinearLayout.LayoutParams piLp = new LinearLayout.LayoutParams(Fa.dp(activity, 16), Fa.dp(activity, 16));
        piLp.setMarginEnd(Fa.dp(activity, 6));
        pIco.setLayoutParams(piLp);

        TextView phoneTv = new TextView(activity);
        phoneTv.setText(phoneDisplay);
        phoneTv.setTextDirection(View.TEXT_DIRECTION_LTR);
        phoneTv.setLayoutDirection(View.LAYOUT_DIRECTION_LTR);
        phoneTv.setTextColor(Fa.C_EMERALD);
        phoneTv.setTextSize(12.2f);
        phoneTv.setTypeface(Fa.font(activity, true));

        phonePill.addView(pIco);
        phonePill.addView(phoneTv);

        final String dialNum = Fa.toLatinDigits(phoneDisplay).replaceAll("[^0-9]", "");
        phonePill.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                try {
                    activity.startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + dialNum)));
                } catch (Exception ignored) {}
            }
        });

        row.addView(labelTv);
        row.addView(phonePill);
        fCard.addView(row);
        root.addView(fCard);
    }

    private JSONObject readCfg() {
        try {
            String raw = store.getCachedSettingsJson();
            return raw.isEmpty() ? null : new JSONObject(raw);
        } catch (Exception e) {
            return null;
        }
    }

    private String formatSec(int sec) {
        int m = (sec % 3600) / 60;
        int s = sec % 60;
        int h = sec / 3600;
        return Fa.fa(String.format(Locale.US, "%02d:%02d:%02d", h, m, s));
    }
}
