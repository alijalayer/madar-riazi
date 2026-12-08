package ir.cringeworld.riaziamoz;

import android.app.Activity;
import android.graphics.Color;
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

import java.util.ArrayList;
import java.util.List;

public class FlashcardsView {

    private final Activity activity;
    private final CurriculumRepo repo;
    private final LocalStore store;
    private final Runnable onBack;

    private static class CardItem {
        final String tag;
        final String front;
        final String back;
        CardItem(String tag, String front, String back) {
            this.tag = tag; this.front = front; this.back = back;
        }
    }

    public FlashcardsView(Activity activity, CurriculumRepo repo, LocalStore store, Runnable onBack) {
        this.activity = activity;
        this.repo = repo;
        this.store = store;
        this.onBack = onBack;
    }

    public View build() {
        final ScrollView scroll = new ScrollView(activity);
        scroll.setBackgroundColor(Fa.C_BG);
        scroll.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        final LinearLayout root = new LinearLayout(activity);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int p = Fa.dp(activity, 14);
        root.setPadding(p, p, p, Fa.dp(activity, 28));
        scroll.addView(root);
        renderDeck(root);
        return scroll;
    }

    private List<CardItem> buildDeckForChapter(String chKey) {
        List<CardItem> out = new ArrayList<>();
        JSONObject ch = repo.getChapter(chKey);
        if (ch == null) return out;
        JSONArray lessons = ch.optJSONArray("lessons");
        if (lessons == null) return out;
        for (int i = 0; i < lessons.length(); i++) {
            JSONObject les = lessons.optJSONObject(i);
            if (les == null) continue;
            String num = les.optString("num", "درس") + ": " + les.optString("title");
            String golden = les.optString("goldenRule", "");
            if (!golden.isEmpty()) {
                out.add(new CardItem("نکته طلایی • " + num, "قاعده طلایی " + les.optString("title") + " چیست؟", golden));
            }
            JSONArray tryIt = les.optJSONArray("tryIt");
            if (tryIt != null) {
                for (int j = 0; j < tryIt.length(); j++) {
                    JSONObject ti = tryIt.optJSONObject(j);
                    if (ti != null) {
                        out.add(new CardItem("خودآزمایی • " + num, ti.optString("q"), ti.optString("a")));
                    }
                }
            }
            JSONArray traps = les.optJSONArray("traps");
            if (traps != null) {
                for (int j = 0; j < traps.length(); j++) {
                    out.add(new CardItem("تله امتحانی • " + num, "مراقب چه اشتباه رایجی در «" + les.optString("title") + "» باشیم؟", traps.optString(j)));
                }
            }
        }
        return out;
    }

    private void renderDeck(final LinearLayout root) {
        root.removeAllViews();
        final String chKey = store.getSelectedChapter();
        final List<CardItem> deck = buildDeckForChapter(chKey);
        final int[] pos = {0};
        final int[] mastered = {0};
        final boolean[] isFlipped = {false};

        Button backBtn = Fa.makeOutlineBtn(activity, "بازگشت به خانه");
        LinearLayout.LayoutParams bLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bLp.bottomMargin = Fa.dp(activity, 10);
        backBtn.setLayoutParams(bLp);
        backBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { onBack.run(); }
        });
        root.addView(backBtn);

        // Chapter switcher
        HorizontalScrollView hs = new HorizontalScrollView(activity);
        hs.setHorizontalScrollBarEnabled(false);
        hs.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout chRow = new LinearLayout(activity);
        chRow.setOrientation(LinearLayout.HORIZONTAL);
        chRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        for (JSONObject ch : repo.getOrderedChapters()) {
            final String k = ch.optString("key");
            boolean act = k.equals(chKey);
            Button cb = act ? Fa.makePrimaryBtn(activity, repo.getShortChapterLabel(k)) : Fa.makeOutlineBtn(activity, repo.getShortChapterLabel(k));
            LinearLayout.LayoutParams cLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            cLp.setMarginStart(Fa.dp(activity, 6));
            cb.setLayoutParams(cLp);
            cb.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { store.saveSelectedChapter(k); renderDeck(root); }
            });
            chRow.addView(cb);
        }
        hs.addView(chRow);
        LinearLayout.LayoutParams hsLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hsLp.bottomMargin = Fa.dp(activity, 12);
        hs.setLayoutParams(hsLp);
        root.addView(hs);

        if (deck.isEmpty()) return;

        final TextView countTv = Fa.makeText(activity, "", 13f, Fa.C_INDIGO, true);
        root.addView(countTv);

        final ProgressBar pb = new ProgressBar(activity, null, android.R.attr.progressBarStyleHorizontal);
        pb.setMax(deck.size());
        LinearLayout.LayoutParams pbLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, Fa.dp(activity, 10));
        pbLp.topMargin = Fa.dp(activity, 6);
        pbLp.bottomMargin = Fa.dp(activity, 14);
        pb.setLayoutParams(pbLp);
        root.addView(pb);

        // 3D Flippable Flashcard Container (Focal 4dp Elevation, Website-Synced Indigo / Emerald)
        final LinearLayout cardBox = Fa.makeGradientCard(activity, Color.parseColor("#4F46E5"), Color.parseColor("#4338CA"));
        cardBox.setMinimumHeight(Fa.dp(activity, 230));
        cardBox.setGravity(Gravity.CENTER);
        cardBox.setPadding(Fa.dp(activity, 20), Fa.dp(activity, 24), Fa.dp(activity, 20), Fa.dp(activity, 24));
        cardBox.setCameraDistance(8000 * activity.getResources().getDisplayMetrics().density);

        final TextView tagTv = Fa.makeChip(activity, "", Color.argb(40, 255, 255, 255), Color.WHITE);
        final TextView mainTv = Fa.makeText(activity, "", 16.5f, Color.WHITE, true);
        mainTv.setGravity(Gravity.CENTER);
        mainTv.setPadding(0, Fa.dp(activity, 16), 0, Fa.dp(activity, 16));
        final TextView hintTapTv = Fa.makeText(activity, "برای چرخاندن کارت و دیدن جواب ضربه بزنید", 12f, Color.parseColor("#E0E7FF"), false);
        hintTapTv.setGravity(Gravity.CENTER);

        cardBox.addView(tagTv);
        cardBox.addView(mainTv);
        cardBox.addView(hintTapTv);
        root.addView(cardBox);

        final Runnable paintCard = new Runnable() {
            @Override
            public void run() {
                if (pos[0] >= deck.size()) pos[0] = 0;
                CardItem item = deck.get(pos[0]);
                countTv.setText("فلش‌کارت " + Fa.fa(pos[0] + 1) + " از " + Fa.fa(deck.size()) + " • یادگرفته‌شده: " + Fa.fa(mastered[0]));
                pb.setProgress(pos[0] + 1);
                tagTv.setText(item.tag);
                if (isFlipped[0]) {
                    cardBox.setBackground(Fa.roundBg(Color.parseColor("#047857"), 0, 0, Fa.dp(activity, 20)));
                    mainTv.setText(item.back);
                    hintTapTv.setText("برای بازگشت به سوال دوباره ضربه بزنید");
                } else {
                    cardBox.setBackground(Fa.roundBg(Color.parseColor("#4F46E5"), 0, 0, Fa.dp(activity, 20)));
                    mainTv.setText(item.front);
                    hintTapTv.setText("برای دیدن جواب روی کارت ضربه بزنید");
                }
            }
        };
        paintCard.run();

        cardBox.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                cardBox.animate().rotationY(90f).setDuration(140).withEndAction(new Runnable() {
                    @Override
                    public void run() {
                        isFlipped[0] = !isFlipped[0];
                        paintCard.run();
                        cardBox.setRotationY(-90f);
                        cardBox.animate().rotationY(0f).setDuration(140).start();
                    }
                }).start();
            }
        });

        LinearLayout btnRow = new LinearLayout(activity);
        btnRow.setOrientation(LinearLayout.HORIZONTAL);
        btnRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout.LayoutParams rLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rLp.topMargin = Fa.dp(activity, 14);
        btnRow.setLayoutParams(rLp);

        Button reviewBtn = Fa.makeOutlineBtn(activity, "مرور دوباره");
        LinearLayout.LayoutParams l1 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        l1.setMarginEnd(Fa.dp(activity, 6));
        reviewBtn.setLayoutParams(l1);
        reviewBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                CardItem cur = deck.remove(pos[0]);
                deck.add(cur);
                isFlipped[0] = false;
                paintCard.run();
            }
        });

        Button okBtn = Fa.makeEmeraldBtn(activity, "کامل بلدم");
        LinearLayout.LayoutParams l2 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        l2.setMarginStart(Fa.dp(activity, 6));
        okBtn.setLayoutParams(l2);
        okBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                mastered[0]++;
                store.incrementFlashcardMastered();
                pos[0] = (pos[0] + 1) % deck.size();
                isFlipped[0] = false;
                paintCard.run();
            }
        });

        btnRow.addView(reviewBtn);
        btnRow.addView(okBtn);
        root.addView(btnRow);
    }
}
