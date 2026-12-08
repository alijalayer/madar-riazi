package ir.cringeworld.riaziamoz;

import android.content.Context;
import android.net.Uri;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

public class LabsView {

    private static final String VIRTUAL_HOST = "labs.riazi.local";

    private final Context ctx;
    private final LocalStore store;
    private WebView webView;
    private String loadedChapter = "";

    public LabsView(Context ctx, LocalStore store) {
        this.ctx = ctx;
        this.store = store;
    }

    public View build() {
        FrameLayout wrap = new FrameLayout(ctx);
        wrap.setBackgroundColor(Fa.C_BG);
        if (webView == null) {
            webView = new WebView(ctx);
            WebSettings s = webView.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setAllowFileAccess(true);
            webView.setBackgroundColor(Fa.C_BG);
            webView.setWebViewClient(new WebViewClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    Uri u = request.getUrl();
                    if (u != null && VIRTUAL_HOST.equals(u.getHost())) {
                        String path = u.getPath();
                        if (path != null) {
                            while (path.startsWith("/")) path = path.substring(1);
                            try {
                                InputStream is = ctx.getAssets().open(path);
                                String mime = "application/octet-stream";
                                if (path.endsWith(".html")) mime = "text/html";
                                else if (path.endsWith(".js")) mime = "application/javascript";
                                else if (path.endsWith(".css")) mime = "text/css";
                                else if (path.endsWith(".woff2")) mime = "font/woff2";
                                else if (path.endsWith(".ttf")) mime = "font/ttf";
                                Map<String, String> headers = new HashMap<>();
                                headers.put("Access-Control-Allow-Origin", "*");
                                return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, is);
                            } catch (Exception ignored) {}
                        }
                    }
                    return super.shouldInterceptRequest(view, request);
                }
            });
            loadedChapter = store.getSelectedChapter();
            webView.loadUrl("https://" + VIRTUAL_HOST + "/labs/labs_offline.html?chapter="
                    + Uri.encode(loadedChapter) + "&dark=" + (Fa.isDark() ? "1" : "0"));
        } else {
            ViewGroup parent = (ViewGroup) webView.getParent();
            if (parent != null) parent.removeView(webView);
            webView.setBackgroundColor(Fa.C_BG);
            webView.evaluateJavascript("if(window.setLabTheme)window.setLabTheme(" + Fa.isDark() + ");", null);
            String cur = store.getSelectedChapter();
            if (!cur.equals(loadedChapter)) {
                loadedChapter = cur;
                webView.evaluateJavascript("if(window.setLabChapter)window.setLabChapter('" + cur + "');", null);
            }
        }
        wrap.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        return wrap;
    }
}
