package ir.cringeworld.riaziamoz;

import android.app.AlertDialog;
import android.content.Context;
import android.text.InputType;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.List;

public final class MathToolsDialog {

    private MathToolsDialog() {}

    public static void showFormulas(Context ctx) {
        ScrollView sv = new ScrollView(ctx);
        sv.setBackgroundColor(Fa.C_BG);
        sv.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout box = new LinearLayout(ctx);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int p = Fa.dp(ctx, 14);
        box.setPadding(p, p, p, p);

        String[][] groups = {
                {"هفتم، فصل ۴: هندسه و استدلال",
                        "• تعداد پاره‌خط با n نقطه روی خط: n(n - 1) ÷ 2\n" +
                        "• تعداد نیم‌خط با n نقطه روی خط: 2n\n" +
                        "• شرط تشکیل مثلث: جمع دو ضلع کوتاه‌تر > بزرگ‌ترین ضلع\n" +
                        "• مجموع دو زاویه متمم: ۹۰° | مکمل: ۱۸۰°\n" +
                        "• مجموع زوایای داخلی n ضلعی: (n - 2) × 180°\n" +
                        "• زاویه عقربه‌های ساعت: |30h - 5.5m|\n" +
                        "• حالات هم‌نهشتی مثلث‌ها: ض‌ض‌ض | ض‌ز‌ض | ز‌ض‌ز"},
                {"هفتم، فصل ۵: شمارنده‌ها و اعداد اول",
                        "• ۱ نه اول است نه مرکب؛ ۲ تنها عدد اول زوج است.\n" +
                        "• تشخیص اول بودن زیر ۱۰۰: امتحان بخش‌پذیری بر ۲، ۳، ۵، ۷\n" +
                        "• ب.م.م: عوامل اول مشترک با کمترین توان\n" +
                        "• ک.م.م: همه عوامل اول با بیشترین توان\n" +
                        "• رابطه طلایی: ب.م.م (a,b) × ک.م.م [a,b] = a × b"},
                {"هشتم، فصل ۴: جبر و معادله",
                        "• جملات متشابه: قسمت حرفی و توان متغیرها دقیقاً یکسان باشد.\n" +
                        "• تله علامت: منفی پشت پرانتز قرینه همه جملات داخل پرانتز است!\n" +
                        "• فاکتورگیری: بیرون آوردن ب.م.م ضرایب و کمترین توان حروف مشترک\n" +
                        "• حل معادله کسری: ضرب کل معادله در ک.م.م مخرج‌ها"},
                {"نهم، فصل ۴: توان و ریشه",
                        "• توان منفی پایه را معکوس می‌کند: a⁻ⁿ = 1/aⁿ (علامت عوض نمی‌شود!)\n" +
                        "• هر عدد غیرصفر به توان صفر برابر ۱ است: a⁰ = 1\n" +
                        "• نماد علمی: a × 10ⁿ با شرط مهم 1 ≤ |a| < 10\n" +
                        "• جذر مربع: √(a²) = |a|  |  ریشه سوم: ∛(-8) = -2\n" +
                        "• گویا کردن: صورت و مخرج کسر 1/√a را در √a ضرب کنید."}
        };

        for (String[] g : groups) {
            LinearLayout c = Fa.makeCard(ctx);
            c.addView(Fa.makeText(ctx, g[0], 14.5f, Fa.C_INDIGO, true));
            TextView b = Fa.makeText(ctx, g[1], 13f, Fa.C_TEXT, false);
            b.setPadding(0, Fa.dp(ctx, 6), 0, 0);
            c.addView(b);
            box.addView(c);
        }
        sv.addView(box);

        new AlertDialog.Builder(ctx)
                .setTitle("فرمول‌نامه مجاز ریاضی")
                .setView(sv)
                .setPositiveButton("بستن", null)
                .show();
    }

    public static void showQuickHelper(final Context ctx) {
        ScrollView sv = new ScrollView(ctx);
        sv.setBackgroundColor(Fa.C_BG);
        sv.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout box = new LinearLayout(ctx);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int p = Fa.dp(ctx, 14);
        box.setPadding(p, p, p, p);

        box.addView(Fa.makeText(ctx, "دو عدد وارد کن (یا برای تک‌عدد دومی را خالی بگذار) تا بلافاصله تجزیه، ب.م.م، ک.م.م و ساده رادیکال را ببینی:", 13f, Fa.C_MUTED, false));

        LinearLayout inRow = new LinearLayout(ctx);
        inRow.setOrientation(LinearLayout.HORIZONTAL);
        inRow.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        inRow.setPadding(0, Fa.dp(ctx, 10), 0, Fa.dp(ctx, 10));

        final EditText n1In = Fa.makeInput(ctx, "عدد اول (مثلاً ۷۲)", InputType.TYPE_CLASS_NUMBER);
        LinearLayout.LayoutParams l1 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        l1.setMarginEnd(Fa.dp(ctx, 6));
        n1In.setLayoutParams(l1);

        final EditText n2In = Fa.makeInput(ctx, "عدد دوم (مثلاً ۴۸)", InputType.TYPE_CLASS_NUMBER);
        LinearLayout.LayoutParams l2 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        l2.setMarginStart(Fa.dp(ctx, 6));
        n2In.setLayoutParams(l2);

        inRow.addView(n1In);
        inRow.addView(n2In);
        box.addView(inRow);

        Button calcBtn = Fa.makePrimaryBtn(ctx, "🧮 محاسبه و نمایش راه‌حل");
        box.addView(calcBtn);

        final TextView outTv = Fa.makeText(ctx, "", 13.5f, Fa.C_TEXT, false);
        outTv.setPadding(0, Fa.dp(ctx, 12), 0, 0);
        box.addView(outTv);

        calcBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                int a = parseSafe(n1In.getText().toString(), 72);
                int b = parseSafe(n2In.getText().toString(), 48);
                a = Math.max(2, Math.min(100000, a));
                b = Math.max(2, Math.min(100000, b));
                int g = gcd(a, b);
                long l = ((long) a * b) / g;

                StringBuilder sb = new StringBuilder();
                sb.append("• تجزیه ").append(Fa.fa(a)).append(": ").append(factorsStr(a))
                        .append(isPrime(a) ? " (عدد اول ✓)\n" : "\n");
                sb.append("• تجزیه ").append(Fa.fa(b)).append(": ").append(factorsStr(b))
                        .append(isPrime(b) ? " (عدد اول ✓)\n" : "\n");
                sb.append("• ب.م.م (").append(Fa.fa(a)).append("، ").append(Fa.fa(b)).append(") = ").append(Fa.fa(g)).append("\n");
                sb.append("• ک.م.م [").append(Fa.fa(a)).append("، ").append(Fa.fa(b)).append("] = ").append(Fa.fa(l)).append("\n\n");
                sb.append("• ساده شده √").append(Fa.fa(a)).append(" = ").append(simpRad(a)).append("\n");
                sb.append("• ساده شده √").append(Fa.fa(b)).append(" = ").append(simpRad(b));
                outTv.setText(sb.toString());
            }
        });
        sv.addView(box);

        new AlertDialog.Builder(ctx)
                .setTitle("🧮 کمک‌یار جیبی ریاضی")
                .setView(sv)
                .setPositiveButton("بستن", null)
                .show();
    }

    private static int parseSafe(String s, int def) {
        try {
            String clean = Fa.toLatinDigits(s).replaceAll("[^0-9]", "");
            return clean.isEmpty() ? def : Integer.parseInt(clean);
        } catch (Exception e) {
            return def;
        }
    }

    private static int gcd(int a, int b) {
        while (b != 0) { int t = b; b = a % b; a = t; }
        return a == 0 ? 1 : a;
    }

    private static boolean isPrime(int n) {
        if (n < 2) return false;
        for (int i = 2; i * i <= n; i++) if (n % i == 0) return false;
        return true;
    }

    private static String factorsStr(int n) {
        List<String> list = new ArrayList<>();
        int x = n;
        for (int p = 2; p * p <= x; p++) {
            while (x % p == 0) { list.add(Fa.fa(p)); x /= p; }
        }
        if (x > 1) list.add(Fa.fa(x));
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(" × ");
            sb.append(list.get(i));
        }
        return sb.toString();
    }

    private static String simpRad(int n) {
        int out = 1, rem = n;
        for (int i = 2; i * i <= rem; i++) {
            while (rem % (i * i) == 0) { out *= i; rem /= (i * i); }
        }
        if (rem == 1) return Fa.fa(out);
        if (out == 1) return "√" + Fa.fa(rem);
        return Fa.fa(out) + "√" + Fa.fa(rem);
    }
}
