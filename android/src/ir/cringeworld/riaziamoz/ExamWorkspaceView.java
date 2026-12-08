package ir.cringeworld.riaziamoz;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.CountDownTimer;
import android.os.Handler;
import android.os.Looper;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class ExamWorkspaceView {

    private final Activity activity;
    private final ApiClient api;
    private final Host host;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private CountDownTimer timer;

    public interface Host {
        void onCloseWorkspace(boolean refreshProfile);
        void requestCameraPhoto(PhotoCallback cb);
        void requestGalleryPhoto(PhotoCallback cb);
    }

    public interface PhotoCallback {
        void onPhotoUri(Uri uri);
    }

    public ExamWorkspaceView(Activity activity, ApiClient api, Host host) {
        this.activity = activity;
        this.api = api;
        this.host = host;
    }

    public View build(final JSONObject wsData) {
        stopTimer();
        final ScrollView scroll = new ScrollView(activity);
        scroll.setBackgroundColor(Fa.C_BG);
        scroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        final LinearLayout root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int pad = Fa.dp(activity, 14);
        root.setPadding(pad, pad, pad, Fa.dp(activity, 28));
        scroll.addView(root);

        if (wsData.optBoolean("submitted", false)) {
            renderSubmittedResult(root, wsData);
        } else {
            renderActiveWorkspace(root, wsData);
        }
        return scroll;
    }

    public void stopTimer() {
        if (timer != null) {
            timer.cancel();
            timer = null;
        }
    }

    private void renderActiveWorkspace(final LinearLayout root, final JSONObject wsData) {
        root.removeAllViews();
        final JSONObject session = wsData.optJSONObject("session");
        final JSONArray questions = wsData.optJSONArray("questions");
        final JSONArray answersArr = wsData.optJSONArray("answers");
        final JSONArray uploadsArr = wsData.optJSONArray("uploads");

        final Map<Integer, JSONObject> ansMap = new HashMap<>();
        if (answersArr != null) {
            for (int i = 0; i < answersArr.length(); i++) {
                JSONObject a = answersArr.optJSONObject(i);
                if (a != null) ansMap.put(a.optInt("question_id"), a);
            }
        }
        final Map<Integer, List<String>> uploadsMap = new HashMap<>();
        if (uploadsArr != null) {
            for (int i = 0; i < uploadsArr.length(); i++) {
                JSONObject u = uploadsArr.optJSONObject(i);
                if (u != null) {
                    int qid = u.optInt("question_id", 0);
                    if (!uploadsMap.containsKey(qid)) uploadsMap.put(qid, new ArrayList<String>());
                    uploadsMap.get(qid).add(u.optString("file_url"));
                }
            }
        }

        // Top Sticky Bar
        LinearLayout topCard = Fa.makeTintedCard(activity, Fa.C_SURFACE, Color.parseColor("#C7D2FE"));
        LinearLayout topRow = new LinearLayout(activity);
        topRow.setOrientation(LinearLayout.HORIZONTAL);
        topRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        topRow.setGravity(Gravity.CENTER_VERTICAL);

        Button backBtn = Fa.makeOutlineBtn(activity, "→ بازگشت");
        backBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                stopTimer();
                host.onCloseWorkspace(true);
            }
        });
        TextView titleTv = Fa.makeText(activity, session != null ? session.optString("title", "تمرین") : "تمرین", 14.5f, Fa.C_TEXT, true);
        titleTv.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        titleTv.setPadding(Fa.dp(activity, 8), 0, Fa.dp(activity, 8), 0);

        final TextView timerTv = Fa.makeChip(activity, "زمان آزاد", Fa.C_EMERALD_SOFT, Fa.C_EMERALD);
        topRow.addView(backBtn);
        topRow.addView(titleTv);
        topRow.addView(timerTv);
        topCard.addView(topRow);

        final TextView progressTv = Fa.makeText(activity, "", 12.5f, Fa.C_INDIGO, true);
        progressTv.setPadding(0, Fa.dp(activity, 8), 0, 0);
        topCard.addView(progressTv);
        root.addView(topCard);

        // Start timer if exam mode
        int remSec = session != null ? session.optInt("remaining_seconds", -1) : -1;
        if (session != null && "exam".equals(session.optString("mode")) && remSec > 0) {
            timer = new CountDownTimer(remSec * 1000L, 1000L) {
                @Override
                public void onTick(long ms) {
                    long sec = ms / 1000L;
                    long m = sec / 60, s = sec % 60;
                    timerTv.setText("⏳ " + Fa.fa(String.format("%02d:%02d", m, s)));
                    timerTv.setBackground(Fa.roundBg(sec < 120 ? Fa.C_ROSE_SOFT : Fa.C_AMBER_SOFT, 0, 0, Fa.dp(activity, 99)));
                    timerTv.setTextColor(sec < 120 ? Fa.C_ROSE : Fa.C_AMBER);
                }
                @Override
                public void onFinish() {
                    timerTv.setText("پایان زمان");
                }
            }.start();
        }

        final Runnable refreshProgress = new Runnable() {
            @Override
            public void run() {
                int total = questions != null ? questions.length() : 0;
                int done = 0;
                for (int i = 0; i < total; i++) {
                    JSONObject q = questions.optJSONObject(i);
                    if (q == null) continue;
                    int qid = q.optInt("id");
                    JSONObject a = ansMap.get(qid);
                    List<String> ups = uploadsMap.get(qid);
                    if ((a != null && a.has("selected_option") && !a.isNull("selected_option"))
                            || (a != null && !a.optString("text_answer", "").trim().isEmpty())
                            || (a != null && !a.optString("file_url", "").isEmpty())
                            || (ups != null && !ups.isEmpty())) {
                        done++;
                    }
                }
                progressTv.setText("پیشرفت: " + Fa.fa(done) + " از " + Fa.fa(total) + " سوال پاسخ داده شده (ذخیره خودکار)");
            }
        };
        refreshProgress.run();

        if (questions != null) {
            for (int i = 0; i < questions.length(); i++) {
                final JSONObject q = questions.optJSONObject(i);
                if (q == null) continue;
                final int qid = q.optInt("id");
                final String qType = q.optString("type", "mcq");
                final JSONObject existingAns = ansMap.get(qid);

                LinearLayout qCard = Fa.makeCard(activity);
                qCard.addView("mcq".equals(qType)
                        ? Fa.makeChip(activity, "سوال تستی " + Fa.fa(i + 1), Fa.C_INDIGO_SOFT, Fa.C_INDIGO)
                        : Fa.makeChip(activity, "تشریحی / ارسال برگه " + Fa.fa(i + 1), Fa.C_AMBER_SOFT, Fa.C_AMBER));

                TextView pTv = Fa.makeText(activity, q.optString("prompt"), 14.5f, Fa.C_TEXT, true);
                pTv.setPadding(0, Fa.dp(activity, 8), 0, Fa.dp(activity, 10));
                qCard.addView(pTv);

                if ("mcq".equals(qType)) {
                    final JSONArray opts = q.optJSONArray("options");
                    final List<Button> optButtons = new ArrayList<>();
                    final int[] currentSel = new int[]{
                            (existingAns != null && !existingAns.isNull("selected_option")) ? existingAns.optInt("selected_option", -1) : -1
                    };
                    if (opts != null) {
                        for (int oi = 0; oi < opts.length(); oi++) {
                            final int optIdx = oi;
                            boolean sel = (oi == currentSel[0]);
                            Button b = Fa.makeButton(activity,
                                    Fa.OPT_LETTERS[Math.min(oi, 3)] + ") " + opts.optString(oi),
                                    sel ? Fa.C_INDIGO_SOFT : Fa.C_SURFACE,
                                    sel ? Fa.C_INDIGO : Fa.C_TEXT,
                                    sel ? Fa.C_INDIGO : Fa.C_BORDER);
                            b.setGravity(Gravity.RIGHT | Gravity.CENTER_VERTICAL);
                            LinearLayout.LayoutParams oLp = new LinearLayout.LayoutParams(
                                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                            oLp.bottomMargin = Fa.dp(activity, 6);
                            b.setLayoutParams(oLp);
                            optButtons.add(b);
                            b.setOnClickListener(new View.OnClickListener() {
                                @Override
                                public void onClick(View v) {
                                    currentSel[0] = optIdx;
                                    for (int j = 0; j < optButtons.size(); j++) {
                                        boolean s = (j == optIdx);
                                        optButtons.get(j).setBackground(Fa.roundBg(
                                                s ? Fa.C_INDIGO_SOFT : Fa.C_SURFACE,
                                                s ? Fa.C_INDIGO : Fa.C_BORDER,
                                                Fa.dp(activity, s ? 1.5f : 1), Fa.dp(activity, 12)));
                                        optButtons.get(j).setTextColor(s ? Fa.C_INDIGO : Fa.C_TEXT);
                                    }
                                    try {
                                        JSONObject a = ansMap.containsKey(qid) ? ansMap.get(qid) : new JSONObject();
                                        a.put("question_id", qid);
                                        a.put("selected_option", optIdx);
                                        ansMap.put(qid, a);
                                    } catch (Exception ignored) {}
                                    refreshProgress.run();

                                    new Thread(new Runnable() {
                                        @Override
                                        public void run() {
                                            final ApiClient.ApiResult r = api.saveAnswer(qid, optIdx, null);
                                            if (!r.ok()) {
                                                mainHandler.post(new Runnable() {
                                                    @Override public void run() { Fa.toast(activity, r.error); }
                                                });
                                            }
                                        }
                                    }).start();
                                }
                            });
                            qCard.addView(b);
                        }
                    }
                } else {
                    // Descriptive: optional text + Camera + Gallery upload
                    if ("text".equals(qType)) {
                        EditText ta = Fa.makeInput(activity, "پاسخ متنی خود را اینجا بنویسید...",
                                android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE);
                        ta.setMinLines(3);
                        ta.setGravity(Gravity.TOP | Gravity.RIGHT);
                        if (existingAns != null) ta.setText(existingAns.optString("text_answer", ""));
                        LinearLayout.LayoutParams tLp = new LinearLayout.LayoutParams(
                                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                        tLp.bottomMargin = Fa.dp(activity, 10);
                        ta.setLayoutParams(tLp);
                        ta.addTextChangedListener(new TextWatcher() {
                            Runnable pending;
                            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
                            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
                            @Override public void afterTextChanged(Editable s) {
                                final String txt = s.toString();
                                try {
                                    JSONObject a = ansMap.containsKey(qid) ? ansMap.get(qid) : new JSONObject();
                                    a.put("question_id", qid);
                                    a.put("text_answer", txt);
                                    ansMap.put(qid, a);
                                } catch (Exception ignored) {}
                                refreshProgress.run();
                                if (pending != null) mainHandler.removeCallbacks(pending);
                                pending = new Runnable() {
                                    @Override public void run() {
                                        new Thread(new Runnable() {
                                            @Override public void run() { api.saveAnswer(qid, null, txt); }
                                        }).start();
                                    }
                                };
                                mainHandler.postDelayed(pending, 700);
                            }
                        });
                        qCard.addView(ta);
                    }

                    final LinearLayout uploadList = new LinearLayout(activity);
                    uploadList.setOrientation(LinearLayout.VERTICAL);
                    final Runnable renderUploadChips = new Runnable() {
                        @Override
                        public void run() {
                            uploadList.removeAllViews();
                            List<String> urls = uploadsMap.get(qid);
                            if (urls != null && !urls.isEmpty()) {
                                for (int idxU = 0; idxU < urls.size(); idxU++) {
                                    final String rel = urls.get(idxU);
                                    Button viewBtn = Fa.makeOutlineBtn(activity, "🖼️ مشاهده برگه ارسالی " + Fa.fa(idxU + 1) + " ↗");
                                    LinearLayout.LayoutParams vLp = new LinearLayout.LayoutParams(
                                            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                                    vLp.topMargin = Fa.dp(activity, 6);
                                    viewBtn.setLayoutParams(vLp);
                                    viewBtn.setOnClickListener(new View.OnClickListener() {
                                        @Override public void onClick(View v) {
                                            try {
                                                activity.startActivity(new Intent(Intent.ACTION_VIEW,
                                                        Uri.parse(api.getAbsoluteUploadUrl(rel))));
                                            } catch (Exception ignored) {}
                                        }
                                    });
                                    uploadList.addView(viewBtn);
                                }
                            }
                        }
                    };
                    renderUploadChips.run();

                    final TextView uploadStatus = Fa.makeText(activity, "", 12f, Fa.C_INDIGO, true);
                    uploadStatus.setVisibility(View.GONE);

                    final PhotoCallback uploadHandler = new PhotoCallback() {
                        @Override
                        public void onPhotoUri(final Uri uri) {
                            uploadStatus.setText("⏳ در حال فشرده‌سازی و ارسال فایل برگه...");
                            uploadStatus.setVisibility(View.VISIBLE);
                            new Thread(new Runnable() {
                                @Override
                                public void run() {
                                    final ApiClient.ApiResult res = api.uploadDocumentOrImage(qid, uri);
                                    mainHandler.post(new Runnable() {
                                        @Override
                                        public void run() {
                                            uploadStatus.setVisibility(View.GONE);
                                            if (res.ok() && res.json != null) {
                                                String url = res.json.optString("file_url");
                                                if (!uploadsMap.containsKey(qid)) uploadsMap.put(qid, new ArrayList<String>());
                                                uploadsMap.get(qid).add(url);
                                                renderUploadChips.run();
                                                refreshProgress.run();
                                                Fa.toast(activity, "عکس برگه با موفقیت ارسال شد ✓");
                                            } else {
                                                Fa.toast(activity, res.error.isEmpty() ? "خطا در ارسال عکس." : res.error);
                                            }
                                        }
                                    });
                                }
                            }).start();
                        }
                    };

                    LinearLayout picRow = new LinearLayout(activity);
                    picRow.setOrientation(LinearLayout.HORIZONTAL);
                    picRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
                    Button camBtn = Fa.makePrimaryBtn(activity, "📷 عکس با دوربین");
                    LinearLayout.LayoutParams cLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
                    cLp.setMarginEnd(Fa.dp(activity, 6));
                    camBtn.setLayoutParams(cLp);
                    camBtn.setOnClickListener(new View.OnClickListener() {
                        @Override public void onClick(View v) { host.requestCameraPhoto(uploadHandler); }
                    });

                    Button galBtn = Fa.makeEmeraldBtn(activity, "🖼️ گالری / PDF");
                    LinearLayout.LayoutParams gLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
                    gLp.setMarginStart(Fa.dp(activity, 6));
                    galBtn.setLayoutParams(gLp);
                    galBtn.setOnClickListener(new View.OnClickListener() {
                        @Override public void onClick(View v) { host.requestGalleryPhoto(uploadHandler); }
                    });

                    picRow.addView(camBtn);
                    picRow.addView(galBtn);
                    qCard.addView(picRow);
                    qCard.addView(uploadStatus);
                    qCard.addView(uploadList);
                }

                String hint = q.optString("hint");
                if (!hint.isEmpty()) {
                    TextView hTv = Fa.makeText(activity, "💡 راهنما: " + hint, 12.2f, Fa.C_MUTED, false);
                    hTv.setPadding(0, Fa.dp(activity, 6), 0, 0);
                    qCard.addView(hTv);
                }
                root.addView(qCard);
            }
        }

        // Final Submit Button
        final Button submitBtn = Fa.makeEmeraldBtn(activity, "✅ ثبت نهایی و مشاهده کارنامه");
        LinearLayout.LayoutParams sLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        sLp.topMargin = Fa.dp(activity, 8);
        submitBtn.setLayoutParams(sLp);
        submitBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                Fa.confirm(activity, "ثبت نهایی تمرین",
                        "پس از ثبت نهایی دیگر امکان تغییر پاسخ‌ها نیست. آیا مطمئن هستید؟",
                        "بله، ثبت نهایی شود",
                        new Runnable() {
                            @Override
                            public void run() {
                                submitBtn.setEnabled(false);
                                submitBtn.setText("در حال ثبت نهایی...");
                                new Thread(new Runnable() {
                                    @Override
                                    public void run() {
                                        final ApiClient.ApiResult res = api.finalizeSession();
                                        mainHandler.post(new Runnable() {
                                            @Override
                                            public void run() {
                                                submitBtn.setEnabled(true);
                                                submitBtn.setText("✅ ثبت نهایی و مشاهده کارنامه");
                                                if (res.ok() && res.json != null) {
                                                    stopTimer();
                                                    renderSubmittedResult(root, res.json);
                                                    Fa.toast(activity, "تمرین با موفقیت ثبت نهایی شد ✓");
                                                } else {
                                                    Fa.toast(activity, res.error);
                                                }
                                            }
                                        });
                                    }
                                }).start();
                            }
                        });
            }
        });
        root.addView(submitBtn);
    }

    private void renderSubmittedResult(LinearLayout root, JSONObject data) {
        root.removeAllViews();
        JSONObject r = data.optJSONObject("result");
        if (r == null) return;

        Button backBtn = Fa.makeOutlineBtn(activity, "→ بازگشت به پروفایل من");
        LinearLayout.LayoutParams bLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bLp.bottomMargin = Fa.dp(activity, 12);
        backBtn.setLayoutParams(bLp);
        backBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { host.onCloseWorkspace(true); }
        });
        root.addView(backBtn);

        LinearLayout sumCard = Fa.makeTintedCard(activity, Fa.C_EMERALD_SOFT, Fa.C_BORDER);
        sumCard.addView(Fa.makeText(activity, "کارنامه تمرین شما", 17f, Fa.C_EMERALD, true));
        sumCard.addView(Fa.makeText(activity,
                "تستی درست: " + Fa.fa(r.optInt("mcq_correct")) + " از " + Fa.fa(r.optInt("mcq_total"))
                        + " (" + Fa.fa(r.optInt("percentage")) + "٪) | نمره تستی: " + Fa.fa(r.opt("mcq_score_20")) + " از ۲۰",
                14f, Fa.C_TEXT, true));

        if (!r.isNull("descriptive_score")) {
            sumCard.addView(Fa.makeText(activity,
                    "نمره تشریحی معلم: " + Fa.fa(r.opt("descriptive_score")) + " از " + Fa.fa(r.optInt("descriptive_max", 20)),
                    14f, Fa.C_INDIGO, true));
        } else {
            sumCard.addView(Fa.makeText(activity, "بخش تشریحی در انتظار تصحیح معلم است.", 13f, Fa.C_AMBER, false));
        }
        String fb = r.optString("teacher_feedback", "");
        if (!fb.isEmpty()) {
            sumCard.addView(Fa.makeText(activity, "بازخورد معلم: " + fb, 13.5f, Fa.C_TEXT, false));
        }
        if (r.optBoolean("neatness_badge", false) || r.optInt("neatness_badge", 0) == 1) {
            sumCard.addView(Fa.makeChip(activity, "نشان نظم و تمیزی برگه", Fa.C_INDIGO_SOFT, Fa.C_INDIGO));
        }
        final String audioUrl = r.optString("teacher_audio_url", "");
        if (!audioUrl.isEmpty()) {
            Button audioBtn = Fa.makePrimaryBtn(activity, "🔊 پخش / دانلود ویس بازخورد معلم ↗");
            LinearLayout.LayoutParams aLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            aLp.topMargin = Fa.dp(activity, 8);
            audioBtn.setLayoutParams(aLp);
            audioBtn.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    try {
                        activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(api.getAbsoluteUploadUrl(audioUrl))));
                    } catch (Exception ignored) {}
                }
            });
            sumCard.addView(audioBtn);
        }
        root.addView(sumCard);

        JSONArray review = r.optJSONArray("review");
        if (review != null) {
            for (int i = 0; i < review.length(); i++) {
                JSONObject q = review.optJSONObject(i);
                if (q == null) continue;
                LinearLayout rc = Fa.makeCard(activity);
                rc.addView(Fa.makeText(activity, Fa.fa(i + 1) + ". " + q.optString("prompt"), 14f, Fa.C_TEXT, true));
                if ("mcq".equals(q.optString("type"))) {
                    boolean ok = q.optBoolean("is_correct", false);
                    JSONArray opts = q.optJSONArray("options");
                    int co = q.optInt("correct_option", 0);
                    String ansTxt = opts != null ? opts.optString(co) : "";
                    rc.addView(Fa.makeText(activity,
                            ok ? "✅ پاسخ شما درست بود" : "❌ پاسخ درست: " + ansTxt,
                            13.2f, ok ? Fa.C_EMERALD : Fa.C_ROSE, true));
                }
                String ca = q.optString("correct_answer", "");
                if (!ca.isEmpty()) {
                    rc.addView(Fa.makeText(activity, "راه‌حل: " + ca, 12.8f, Fa.C_MUTED, false));
                }
                root.addView(rc);
            }
        }
    }
}
