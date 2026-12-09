package ir.cringeworld.riaziamoz;

import android.app.AlertDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.content.res.ColorStateList;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.Build;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

public final class Fa {

    public static int C_BG = Color.parseColor("#F8FAFC");
    public static int C_SURFACE = Color.parseColor("#FFFFFF");
    public static int C_BORDER = Color.parseColor("#E2E8F0");
    public static int C_TEXT = Color.parseColor("#0F172A");
    public static int C_MUTED = Color.parseColor("#334155");
    public static int C_INDIGO = Color.parseColor("#4F46E5");
    public static int C_INDIGO_SOFT = Color.parseColor("#EEF2FF");
    public static int C_EMERALD = Color.parseColor("#047857");
    public static int C_EMERALD_SOFT = Color.parseColor("#ECFDF5");
    public static int C_AMBER = Color.parseColor("#B45309");
    public static int C_AMBER_SOFT = Color.parseColor("#FFFBEB");
    public static int C_ROSE = Color.parseColor("#E11D48");
    public static int C_ROSE_SOFT = Color.parseColor("#FFF1F2");
    public static int C_SLATE_SOFT = Color.parseColor("#F1F5F9");

    private static Typeface tfRegular;
    private static Typeface tfBold;
    private static boolean darkMode = false;

    private static final char[] PERSIAN_DIGITS = {'۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'};
    public static final String[] OPT_LETTERS = {"الف", "ب", "ج", "د"};

    private Fa() {}

    public static void initFonts(Context ctx) {
        if (tfRegular == null) {
            try {
                tfRegular = Typeface.createFromAsset(ctx.getAssets(), "fonts/Vazirmatn-Regular.ttf");
            } catch (Exception e) {
                tfRegular = Typeface.DEFAULT;
            }
        }
        if (tfBold == null) {
            try {
                tfBold = Typeface.createFromAsset(ctx.getAssets(), "fonts/Vazirmatn-Bold.ttf");
            } catch (Exception e) {
                tfBold = Typeface.DEFAULT_BOLD;
            }
        }
    }

    public static void applyTheme(boolean dark) {
        darkMode = dark;
        if (dark) {
            C_BG = Color.parseColor("#0B1120");
            C_SURFACE = Color.parseColor("#162033");
            C_BORDER = Color.parseColor("#27354D");
            C_TEXT = Color.parseColor("#F1F5F9");
            C_MUTED = Color.parseColor("#94A3B8");
            C_INDIGO = Color.parseColor("#4F46E5");
            C_INDIGO_SOFT = Color.parseColor("#1E264D");
            C_EMERALD = Color.parseColor("#34D399");
            C_EMERALD_SOFT = Color.parseColor("#0D332B");
            C_AMBER = Color.parseColor("#FBBF24");
            C_AMBER_SOFT = Color.parseColor("#3B280D");
            C_ROSE = Color.parseColor("#FDA4AF");
            C_ROSE_SOFT = Color.parseColor("#3F1523");
            C_SLATE_SOFT = Color.parseColor("#1E293B");
        } else {
            C_BG = Color.parseColor("#F8FAFC");
            C_SURFACE = Color.parseColor("#FFFFFF");
            C_BORDER = Color.parseColor("#E2E8F0");
            C_TEXT = Color.parseColor("#0F172A");
            C_MUTED = Color.parseColor("#334155");
            C_INDIGO = Color.parseColor("#4F46E5");
            C_INDIGO_SOFT = Color.parseColor("#EEF2FF");
            C_EMERALD = Color.parseColor("#047857");
            C_EMERALD_SOFT = Color.parseColor("#ECFDF5");
            C_AMBER = Color.parseColor("#B45309");
            C_AMBER_SOFT = Color.parseColor("#FFFBEB");
            C_ROSE = Color.parseColor("#E11D48");
            C_ROSE_SOFT = Color.parseColor("#FFF1F2");
            C_SLATE_SOFT = Color.parseColor("#F1F5F9");
        }
    }

    public static boolean isDark() {
        return darkMode;
    }

    public static Typeface font(Context ctx, boolean bold) {
        initFonts(ctx);
        return bold ? tfBold : tfRegular;
    }

    public static String fa(Object input) {
        if (input == null) return "";
        String s = String.valueOf(input);
        StringBuilder sb = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c >= '0' && c <= '9') sb.append(PERSIAN_DIGITS[c - '0']);
            else sb.append(c);
        }
        return sb.toString();
    }

    public static String faNum(int n) {
        String s = String.valueOf(Math.abs(n));
        StringBuilder grouped = new StringBuilder();
        int len = s.length();
        for (int i = 0; i < len; i++) {
            if (i > 0 && (len - i) % 3 == 0) grouped.append('٬');
            grouped.append(s.charAt(i));
        }
        if (n < 0) grouped.insert(0, '-');
        return fa(grouped.toString());
    }

    public static String toLatinDigits(String input) {
        if (input == null) return "";
        StringBuilder sb = new StringBuilder(input.length());
        for (int i = 0; i < input.length(); i++) {
            char c = input.charAt(i);
            if (c >= '۰' && c <= '۹') sb.append((char) ('0' + (c - '۰')));
            else if (c >= '٠' && c <= '٩') sb.append((char) ('0' + (c - '٠')));
            else sb.append(c);
        }
        return sb.toString();
    }

    public static int dp(Context ctx, float dpVal) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, dpVal, ctx.getResources().getDisplayMetrics()));
    }

    public static Drawable roundBg(int fillColor, int strokeColor, int strokePx, float radiusPx) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(fillColor);
        d.setCornerRadius(radiusPx);
        if (strokePx > 0) d.setStroke(strokePx, strokeColor);
        return d;
    }

    public static Drawable rippleBg(int fillColor, int strokeColor, int strokePx, float radiusPx) {
        Drawable base = roundBg(fillColor, strokeColor, strokePx, radiusPx);
        if (Build.VERSION.SDK_INT >= 21) {
            int ripple = Color.argb(38, 128, 128, 128);
            return new RippleDrawable(ColorStateList.valueOf(ripple), base, null);
        }
        return base;
    }

    public static Drawable makeMathBackdrop(final Context ctx, final int startColor, final int endColor, final float bottomCornerDp) {
        final int cornerPx = dp(ctx, bottomCornerDp);
        return new Drawable() {
            private final Paint bgPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            private final Paint artPaint = new Paint(Paint.ANTI_ALIAS_FLAG);

            @Override
            public void draw(Canvas canvas) {
                int w = getBounds().width();
                int h = getBounds().height();
                if (w <= 0 || h <= 0) return;

                bgPaint.setShader(new android.graphics.LinearGradient(0, 0, w, h, startColor, endColor, android.graphics.Shader.TileMode.CLAMP));
                Path clip = new Path();
                float[] radii = {0, 0, 0, 0, cornerPx, cornerPx, cornerPx, cornerPx};
                clip.addRoundRect(new RectF(0, 0, w, h), radii, Path.Direction.CW);
                canvas.save();
                canvas.clipPath(clip);
                canvas.drawRect(0, 0, w, h, bgPaint);

                // Subtle playful math geometry watermarks
                artPaint.setColor(Color.argb(26, 255, 255, 255));
                artPaint.setStyle(Paint.Style.STROKE);
                artPaint.setStrokeWidth(dp(ctx, 2));
                canvas.drawCircle(w * 0.14f, h * 0.25f, dp(ctx, 48), artPaint);
                canvas.drawCircle(w * 0.88f, h * 0.72f, dp(ctx, 64), artPaint);

                Path tri = new Path();
                tri.moveTo(w * 0.25f, h * 0.82f);
                tri.lineTo(w * 0.34f, h * 0.56f);
                tri.lineTo(w * 0.42f, h * 0.85f);
                tri.close();
                canvas.drawPath(tri, artPaint);

                artPaint.setStyle(Paint.Style.FILL);
                artPaint.setColor(Color.argb(30, 255, 255, 255));
                artPaint.setTypeface(font(ctx, true));
                artPaint.setTextSize(dp(ctx, 28));
                canvas.drawText("π", w * 0.10f, h * 0.76f, artPaint);
                canvas.drawText("√", w * 0.78f, h * 0.32f, artPaint);
                artPaint.setTextSize(dp(ctx, 20));
                canvas.drawText("∑", w * 0.52f, h * 0.28f, artPaint);
                canvas.restore();
            }

            @Override public void setAlpha(int alpha) {}
            @Override public void setColorFilter(android.graphics.ColorFilter cf) {}
            @Override public int getOpacity() { return android.graphics.PixelFormat.TRANSLUCENT; }
        };
    }

    public static String formatLtrPhoneInRtl(String text) {
        if (text == null) return "";
        // Isolate Latin/Persian phone numbers in LTR mark so BiDi never reverses digit groups (e.g. 0903 203 7807)
        return text.replaceAll("(09[0-9۰-۹]{2}[\\s\\-]?[0-9۰-۹]{3}[\\s\\-]?[0-9۰-۹]{4})", "\u202A$1\u202C");
    }

    public static LinearLayout makeCard(Context ctx) {
        LinearLayout card = new LinearLayout(ctx);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int p = dp(ctx, 16);
        card.setPadding(p, p, p, p);
        card.setBackground(roundBg(C_SURFACE, C_BORDER, dp(ctx, 1), dp(ctx, 18)));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.bottomMargin = dp(ctx, 12);
        card.setLayoutParams(lp);
        card.setElevation(0);
        return card;
    }

    public static LinearLayout makeTintedCard(Context ctx, int fill, int border) {
        LinearLayout card = makeCard(ctx);
        card.setBackground(roundBg(fill, border, dp(ctx, 1.2f), dp(ctx, 18)));
        return card;
    }

    public static LinearLayout makeGradientCard(Context ctx, int startColor, int endColor) {
        LinearLayout card = makeCard(ctx);
        GradientDrawable gd = new GradientDrawable(
                GradientDrawable.Orientation.TL_BR, new int[]{startColor, endColor});
        gd.setCornerRadius(dp(ctx, 20));
        card.setBackground(gd);
        card.setElevation(dp(ctx, 4));
        return card;
    }

    public static TextView makeText(Context ctx, String text, float spSize, int color, boolean bold) {
        TextView tv = new TextView(ctx);
        tv.setText(text);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, spSize);
        tv.setTextColor(color);
        tv.setTypeface(font(ctx, bold));
        tv.setTextDirection(View.TEXT_DIRECTION_RTL);
        tv.setGravity(Gravity.RIGHT);
        tv.setLineSpacing(dp(ctx, 3.5f), 1.05f);
        return tv;
    }

    public static TextView makeChip(Context ctx, String text, int fill, int textColor) {
        TextView tv = new TextView(ctx);
        tv.setText(text);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.2f);
        tv.setTextColor(textColor);
        tv.setTypeface(font(ctx, true));
        tv.setPadding(dp(ctx, 10), dp(ctx, 4), dp(ctx, 10), dp(ctx, 4));
        tv.setBackground(roundBg(fill, Color.TRANSPARENT, 0, dp(ctx, 99)));
        tv.setMaxLines(1);
        tv.setEllipsize(TextUtils.TruncateAt.END);
        tv.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        return tv;
    }

    public static Button makeButton(Context ctx, String label, int bgColor, int textColor, int strokeColor) {
        Button btn = new Button(ctx);
        btn.setText(label);
        btn.setAllCaps(false);
        btn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f);
        btn.setTextColor(textColor);
        btn.setTypeface(font(ctx, true));
        btn.setPadding(dp(ctx, 14), dp(ctx, 9), dp(ctx, 14), dp(ctx, 9));
        btn.setMinWidth(0);
        btn.setMinimumWidth(0);
        btn.setMinHeight(dp(ctx, 44));
        btn.setMinimumHeight(dp(ctx, 44));
        btn.setStateListAnimator(null);
        btn.setBackground(rippleBg(bgColor, strokeColor, strokeColor == Color.TRANSPARENT ? 0 : dp(ctx, 1), dp(ctx, 13)));
        return btn;
    }

    public static android.widget.ImageButton makeIconButton(Context ctx, int iconKind, int iconColor, int bgColor, float sizeDp, float boxDp) {
        android.widget.ImageButton ib = new android.widget.ImageButton(ctx);
        ib.setImageDrawable(Icons.of(ctx, iconKind, iconColor, sizeDp));
        ib.setScaleType(android.widget.ImageView.ScaleType.CENTER);
        ib.setBackground(rippleBg(bgColor, Color.TRANSPARENT, 0, dp(ctx, boxDp / 2f)));
        int s = dp(ctx, boxDp);
        ib.setLayoutParams(new LinearLayout.LayoutParams(s, s));
        ib.setPadding(0, 0, 0, 0);
        return ib;
    }

    public static Button makePrimaryBtn(Context ctx, String label) {
        return makeButton(ctx, label, C_INDIGO, Color.WHITE, Color.TRANSPARENT);
    }

    public static Button makeAccentBtn(Context ctx, String label) {
        return makeButton(ctx, label, C_INDIGO, Color.WHITE, Color.TRANSPARENT);
    }

    public static Button makeEmeraldBtn(Context ctx, String label) {
        return makeButton(ctx, label, Color.parseColor("#047857"), Color.WHITE, Color.TRANSPARENT);
    }

    public static Button makeOutlineBtn(Context ctx, String label) {
        return makeButton(ctx, label, C_SURFACE, C_TEXT, C_BORDER);
    }

    public static Button makeRoseBtn(Context ctx, String label) {
        return makeButton(ctx, label, Color.parseColor("#E11D48"), Color.WHITE, Color.TRANSPARENT);
    }

    public static EditText makeInput(Context ctx, String hint, int inputType) {
        EditText et = new EditText(ctx);
        et.setHint(hint);
        et.setInputType(inputType);
        et.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14.5f);
        et.setTypeface(font(ctx, false));
        et.setTextColor(C_TEXT);
        et.setHintTextColor(Color.parseColor("#94A3B8"));
        et.setPadding(dp(ctx, 14), dp(ctx, 12), dp(ctx, 14), dp(ctx, 12));
        et.setBackground(roundBg(C_SURFACE, C_BORDER, dp(ctx, 1.2f), dp(ctx, 13)));
        return et;
    }

    public static void toast(Context ctx, String msg) {
        Toast.makeText(ctx, msg, Toast.LENGTH_SHORT).show();
    }

    public interface OnChapterPick {
        void onPick(String chapterKey);
    }

    /**
     * Reusable 2-level Grade (هفتم | هشتم | نهم) -> Chapter picker for all 26 chapters.
     */
    public static LinearLayout buildGradeChapterPicker(
            final Context ctx,
            final CurriculumRepo repo,
            final String selectedKey,
            final boolean includeAllOption,
            final OnChapterPick onPick) {
        final LinearLayout wrap = new LinearLayout(ctx);
        wrap.setOrientation(LinearLayout.VERTICAL);
        wrap.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout.LayoutParams wLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        wLp.bottomMargin = dp(ctx, 12);
        wrap.setLayoutParams(wLp);

        final int activeGrade = "all".equals(selectedKey) ? 7 : repo.getGradeForChapter(selectedKey);

        // Row 1: Grade segmented tabs (هفتم | هشتم | نهم)
        LinearLayout gradeRow = new LinearLayout(ctx);
        gradeRow.setOrientation(LinearLayout.HORIZONTAL);
        gradeRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout.LayoutParams gRowLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        gRowLp.bottomMargin = dp(ctx, 8);
        gradeRow.setLayoutParams(gRowLp);

        int[] grades = {7, 8, 9};
        String[] gradeNames = {"هفتم", "هشتم", "نهم"};
        for (int i = 0; i < grades.length; i++) {
            final int g = grades[i];
            java.util.List<org.json.JSONObject> gChs = repo.getChaptersByGrade(g);
            boolean isAct = (g == activeGrade && !"all".equals(selectedKey));
            String label = gradeNames[i] + " (" + fa(gChs.size()) + " فصل)";
            Button gb = isAct
                    ? makeButton(ctx, label, C_INDIGO, Color.WHITE, Color.TRANSPARENT)
                    : makeButton(ctx, label, C_SURFACE, C_TEXT, C_BORDER);
            gb.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.2f);
            gb.setPadding(dp(ctx, 8), dp(ctx, 7), dp(ctx, 8), dp(ctx, 7));
            gb.setMinHeight(dp(ctx, 40));
            gb.setMinimumHeight(dp(ctx, 40));
            LinearLayout.LayoutParams gLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
            if (i < grades.length - 1) gLp.setMarginEnd(dp(ctx, 6));
            gb.setLayoutParams(gLp);
            gb.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    java.util.List<org.json.JSONObject> list = repo.getChaptersByGrade(g);
                    if (!list.isEmpty()) {
                        onPick.onPick(list.get(0).optString("key"));
                    }
                }
            });
            gradeRow.addView(gb);
        }
        wrap.addView(gradeRow);

        // Row 2: Horizontal scrollable chapter pills for the active grade
        android.widget.HorizontalScrollView chScroll = new android.widget.HorizontalScrollView(ctx);
        chScroll.setHorizontalScrollBarEnabled(false);
        chScroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout chRow = new LinearLayout(ctx);
        chRow.setOrientation(LinearLayout.HORIZONTAL);
        chRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        if (includeAllOption) {
            boolean allAct = "all".equals(selectedKey);
            Button allBtn = allAct
                    ? makeEmeraldBtn(ctx, "همه ۲۶ فصل (ترکیبی)")
                    : makeOutlineBtn(ctx, "همه ۲۶ فصل (ترکیبی)");
            allBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.2f);
            allBtn.setPadding(dp(ctx, 12), dp(ctx, 7), dp(ctx, 12), dp(ctx, 7));
            allBtn.setMinHeight(dp(ctx, 38));
            allBtn.setMinimumHeight(dp(ctx, 38));
            LinearLayout.LayoutParams aLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            aLp.setMarginEnd(dp(ctx, 6));
            allBtn.setLayoutParams(aLp);
            allBtn.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { onPick.onPick("all"); }
            });
            chRow.addView(allBtn);
        }

        java.util.List<org.json.JSONObject> gradeChapters = repo.getChaptersByGrade(activeGrade);
        for (int i = 0; i < gradeChapters.size(); i++) {
            final org.json.JSONObject item = gradeChapters.get(i);
            final String k = item.optString("key");
            boolean active = k.equals(selectedKey);
            String label = repo.getCompactChapterLabel(k);
            Button btn = active
                    ? makePrimaryBtn(ctx, label)
                    : makeOutlineBtn(ctx, label);
            btn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.2f);
            btn.setPadding(dp(ctx, 12), dp(ctx, 7), dp(ctx, 12), dp(ctx, 7));
            btn.setMinHeight(dp(ctx, 38));
            btn.setMinimumHeight(dp(ctx, 38));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.setMarginEnd(dp(ctx, 6));
            btn.setLayoutParams(lp);
            btn.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { onPick.onPick(k); }
            });
            chRow.addView(btn);
        }
        chScroll.addView(chRow);
        wrap.addView(chScroll);
        return wrap;
    }

    public static void confirm(Context ctx, String title, String message, String okLabel, final Runnable onConfirm) {
        new AlertDialog.Builder(ctx)
                .setTitle(title)
                .setMessage(message)
                .setPositiveButton(okLabel, new DialogInterface.OnClickListener() {
                    @Override public void onClick(DialogInterface dialog, int which) {
                        if (onConfirm != null) onConfirm.run();
                    }
                })
                .setNegativeButton("انصراف", null)
                .show();
    }

    // Custom Canvas Circular Progress Ring View
    public static class ProgressRingView extends View {
        private final Paint trackPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint arcPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RectF oval = new RectF();
        private float progress = 0f; // 0..1
        private String centerText = "۰٪";

        public ProgressRingView(Context ctx, int ringColor, int trackColor, int textColor) {
            super(ctx);
            trackPaint.setStyle(Paint.Style.STROKE);
            trackPaint.setStrokeWidth(dp(ctx, 7));
            trackPaint.setColor(trackColor);

            arcPaint.setStyle(Paint.Style.STROKE);
            arcPaint.setStrokeWidth(dp(ctx, 7));
            arcPaint.setStrokeCap(Paint.Cap.ROUND);
            arcPaint.setColor(ringColor);

            textPaint.setColor(textColor);
            textPaint.setTypeface(font(ctx, true));
            textPaint.setTextSize(dp(ctx, 14));
            textPaint.setTextAlign(Paint.Align.CENTER);
        }

        public void setData(float progress01, String label) {
            this.progress = Math.max(0f, Math.min(1f, progress01));
            this.centerText = label;
            invalidate();
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            float pad = trackPaint.getStrokeWidth() / 2f + 4f;
            oval.set(pad, pad, getWidth() - pad, getHeight() - pad);
            canvas.drawArc(oval, 0, 360, false, trackPaint);
            canvas.drawArc(oval, -90, 360 * progress, false, arcPaint);
            float yPos = (getHeight() / 2f) - ((textPaint.descent() + textPaint.ascent()) / 2f);
            canvas.drawText(centerText, getWidth() / 2f, yPos, textPaint);
        }
    }

    // Custom Canvas Multi-Bar Progress Chart
    public static class ChapterBarChartView extends View {
        private final Paint barBg = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint barFill = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint labelPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final String[] labels;
        private final float[] values; // 0..1
        private final String[] valueTexts;

        public ChapterBarChartView(Context ctx, String[] labels, float[] values, String[] valueTexts) {
            super(ctx);
            this.labels = labels;
            this.values = values;
            this.valueTexts = valueTexts;
            barBg.setColor(C_SLATE_SOFT);
            barFill.setColor(C_INDIGO);
            labelPaint.setColor(C_TEXT);
            labelPaint.setTypeface(font(ctx, true));
            labelPaint.setTextSize(dp(ctx, 11.5f));
            labelPaint.setTextAlign(Paint.Align.CENTER);
        }

        @Override
        protected void onDraw(Canvas canvas) {
            super.onDraw(canvas);
            if (labels == null || labels.length == 0) return;
            int n = labels.length;
            float w = getWidth();
            float h = getHeight();
            float colW = w / n;
            float barW = Math.min(colW * 0.42f, dp(getContext(), 28));
            float topSpace = dp(getContext(), 20);
            float bottomSpace = dp(getContext(), 24);
            float maxBarH = Math.max(20f, h - topSpace - bottomSpace);
            int[] palette = {Color.parseColor("#0284C7"), Color.parseColor("#059669"), Color.parseColor("#4F46E5"), Color.parseColor("#D97706")};

            for (int i = 0; i < n; i++) {
                float cx = colW * i + colW / 2f;
                float left = cx - barW / 2f;
                float right = cx + barW / 2f;
                RectF bgR = new RectF(left, topSpace, right, topSpace + maxBarH);
                canvas.drawRoundRect(bgR, dp(getContext(), 8), dp(getContext(), 8), barBg);

                float fillH = Math.max(dp(getContext(), 6), maxBarH * Math.max(0f, Math.min(1f, values[i])));
                RectF fgR = new RectF(left, topSpace + maxBarH - fillH, right, topSpace + maxBarH);
                barFill.setColor(palette[i % palette.length]);
                canvas.drawRoundRect(fgR, dp(getContext(), 8), dp(getContext(), 8), barFill);

                labelPaint.setColor(C_MUTED);
                canvas.drawText(valueTexts[i], cx, topSpace - dp(getContext(), 5), labelPaint);
                labelPaint.setColor(C_TEXT);
                canvas.drawText(labels[i], cx, h - dp(getContext(), 6), labelPaint);
            }
        }
    }
}
