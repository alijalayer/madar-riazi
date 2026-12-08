package ir.cringeworld.riaziamoz;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import org.json.JSONObject;

public class LiveClassView {

    private static final String VOICE_BASE = "https://voice-test.cringeworld.ir";

    private final Activity activity;
    private final LocalStore store;
    private final ApiClient api;
    private final HostCallbacks callbacks;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private WebView webView;
    private boolean joinedWebView = false;
    private PermissionRequest pendingPerm;

    public interface HostCallbacks {
        void onPickFileForWebView(ValueCallback<Uri[]> cb);
        void onRequestAudioPermission(Runnable onGranted);
    }

    public LiveClassView(Activity activity, LocalStore store, ApiClient api, HostCallbacks callbacks) {
        this.activity = activity;
        this.store = store;
        this.api = api;
        this.callbacks = callbacks;
    }

    public View build() {
        final FrameLayout root = new FrameLayout(activity);
        root.setBackgroundColor(Fa.C_BG);
        if (joinedWebView && webView != null) {
            attachWebView(root);
            return root;
        }
        renderLobby(root);
        return root;
    }

    private String getLoggedInStudentName() {
        String raw = store.getCachedProfileJson();
        if (raw.isEmpty()) return "";
        try {
            JSONObject prof = new JSONObject(raw);
            JSONObject acc = prof.optJSONObject("account");
            return acc != null ? acc.optString("full_name", "") : "";
        } catch (Exception e) {
            return "";
        }
    }

    private void renderLobby(final FrameLayout root) {
        root.removeAllViews();
        LinearLayout box = new LinearLayout(activity);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        int pad = Fa.dp(activity, 16);
        box.setPadding(pad, pad, pad, pad);

        final LinearLayout statusCard = Fa.makeTintedCard(activity, Fa.C_SURFACE, Fa.C_BORDER);
        final TextView titleTv = Fa.makeText(activity, "🎙️ کلاس زنده و تخته سفید تعاملی", 16.5f, Fa.C_TEXT, true);
        final TextView stateTv = Fa.makeText(activity, "در حال بررسی وضعیت کلاس زنده...", 13.5f, Fa.C_MUTED, false);
        stateTv.setPadding(0, Fa.dp(activity, 6), 0, Fa.dp(activity, 12));
        statusCard.addView(titleTv);
        statusCard.addView(stateTv);

        final String stuName = getLoggedInStudentName();
        final Button joinBtn = Fa.makePrimaryBtn(activity,
                stuName.isEmpty() ? "ورود به کلاس زنده" : "ورود سریع با نام «" + stuName + "» ←");
        joinBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                startLiveWebView(root, stuName);
            }
        });

        Button refreshBtn = Fa.makeOutlineBtn(activity, "🔄 بروزرسانی وضعیت کلاس");
        LinearLayout.LayoutParams rLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        rLp.topMargin = Fa.dp(activity, 8);
        refreshBtn.setLayoutParams(rLp);
        refreshBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                renderLobby(root);
            }
        });

        statusCard.addView(joinBtn);
        statusCard.addView(refreshBtn);
        box.addView(statusCard);

        LinearLayout infoCard = Fa.makeTintedCard(activity, Fa.C_INDIGO_SOFT, android.graphics.Color.parseColor("#C7D2FE"));
        infoCard.addView(Fa.makeText(activity, "امکانات کلاس زنده:", 14f, Fa.C_INDIGO, true));
        infoCard.addView(Fa.makeText(activity,
                "• شنیدن صدای زنده استاد و اجازه صحبت با بالا بردن دست (✋)\n" +
                "• مشاهده تخته سفید زنده، صفحه نمایش استاد و فایل‌های اشتراکی\n" +
                "• شرکت در چت کلاس و نظرسنجی‌های لحظه‌ای",
                13f, Fa.C_TEXT, false));
        box.addView(infoCard);

        root.addView(box);

        new Thread(new Runnable() {
            @Override
            public void run() {
                final JSONObject st = api.fetchLiveRoomState();
                mainHandler.post(new Runnable() {
                    @Override
                    public void run() {
                        if (st == null) {
                            stateTv.setText("⚠️ وضعیت کلاس قابل دریافت نیست؛ اتصال اینترنت را بررسی کنید.");
                            return;
                        }
                        boolean teacherIn = st.optBoolean("teacherPresent", false);
                        String roomStatus = st.optString("roomStatus", "open");
                        JSONObject counts = st.optJSONObject("counts");
                        int total = counts != null ? counts.optInt("total", 0) : 0;
                        if (teacherIn && "open".equals(roomStatus)) {
                            stateTv.setText("🟢 کلاس هم‌اکنون باز و در حال برگزاری است! (" + Fa.fa(total) + " نفر در اتاق)");
                            stateTv.setTextColor(Fa.C_EMERALD);
                            joinBtn.setBackground(Fa.roundBg(Fa.C_EMERALD, 0, 0, Fa.dp(activity, 12)));
                        } else if ("ended".equals(roomStatus)) {
                            stateTv.setText("🔴 کلاس توسط استاد بسته شده است. به محض شروع جلسه جدید اعلان دریافت می‌کنید.");
                            stateTv.setTextColor(Fa.C_ROSE);
                        } else if ("locked".equals(roomStatus)) {
                            stateTv.setText("🔒 ورود به کلاس توسط معلم قفل شده است (" + Fa.fa(total) + " نفر حاضر).");
                            stateTv.setTextColor(Fa.C_AMBER);
                        } else {
                            stateTv.setText("🟡 اتاق آماده است؛ در انتظار ورود استاد (" + Fa.fa(total) + " نفر).");
                            stateTv.setTextColor(Fa.C_MUTED);
                        }
                    }
                });
            }
        }).start();
    }

    private void startLiveWebView(final FrameLayout root, String studentName) {
        joinedWebView = true;
        if (webView == null) {
            webView = new WebView(activity);
            WebSettings s = webView.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setDatabaseEnabled(true);
            s.setMediaPlaybackRequiresUserGesture(false);
            s.setUseWideViewPort(true);
            s.setLoadWithOverviewMode(true);
            if (Build.VERSION.SDK_INT >= 21) {
                CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);
            }
            CookieManager.getInstance().setAcceptCookie(true);

            webView.setWebViewClient(new WebViewClient() {
                @Override
                public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                    if (Build.VERSION.SDK_INT >= 23 && request.isForMainFrame()) {
                        joinedWebView = false;
                        Fa.toast(activity, "خطا در اتصال به سرور کلاس زنده.");
                        renderLobby(root);
                    }
                }
            });

            webView.setWebChromeClient(new WebChromeClient() {
                @Override
                public boolean onShowFileChooser(WebView wv, ValueCallback<Uri[]> cb, FileChooserParams params) {
                    callbacks.onPickFileForWebView(cb);
                    return true;
                }

                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    if (Build.VERSION.SDK_INT >= 23) {
                        if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                            request.grant(request.getResources());
                        } else {
                            pendingPerm = request;
                            callbacks.onRequestAudioPermission(new Runnable() {
                                @Override
                                public void run() {
                                    if (pendingPerm != null) {
                                        pendingPerm.grant(pendingPerm.getResources());
                                        pendingPerm = null;
                                    }
                                }
                            });
                        }
                    } else {
                        request.grant(request.getResources());
                    }
                }
            });
        }
        String url = VOICE_BASE;
        if (studentName != null && !studentName.isEmpty()) {
            url = VOICE_BASE + "/?studentName=" + Uri.encode(studentName) + "&autoJoin=1";
        }
        webView.loadUrl(url);
        attachWebView(root);
    }

    private void attachWebView(final FrameLayout root) {
        root.removeAllViews();
        LinearLayout wrap = new LinearLayout(activity);
        wrap.setOrientation(LinearLayout.VERTICAL);

        LinearLayout miniBar = new LinearLayout(activity);
        miniBar.setOrientation(LinearLayout.HORIZONTAL);
        miniBar.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        miniBar.setBackgroundColor(Fa.C_SURFACE);
        miniBar.setPadding(Fa.dp(activity, 12), Fa.dp(activity, 6), Fa.dp(activity, 12), Fa.dp(activity, 6));
        miniBar.setGravity(Gravity.CENTER_VERTICAL);

        TextView label = Fa.makeText(activity, "🔴 متصل به کلاس زنده", 12.5f, Fa.C_EMERALD, true);
        label.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        Button exitLive = Fa.makeOutlineBtn(activity, "خروج به لابی");
        exitLive.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                joinedWebView = false;
                if (webView != null) webView.loadUrl("about:blank");
                renderLobby(root);
            }
        });
        miniBar.addView(label);
        miniBar.addView(exitLive);
        wrap.addView(miniBar);

        ViewGroup p = (ViewGroup) webView.getParent();
        if (p != null) p.removeView(webView);
        wrap.addView(webView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        root.addView(wrap, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    public boolean canWebViewGoBack() {
        return joinedWebView && webView != null && webView.canGoBack();
    }

    public void goBackWebView() {
        if (webView != null) webView.goBack();
    }
}
