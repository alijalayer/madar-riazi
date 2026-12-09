package ir.cringeworld.riaziamoz;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.ValueCallback;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.HashSet;
import java.util.Set;

public class MainActivity extends Activity {

    private static final int REQ_CAMERA = 2001;
    private static final int REQ_GALLERY = 2002;
    private static final int REQ_WEBVIEW_FILE = 2003;
    private static final int PERM_CAMERA = 3001;
    private static final int PERM_AUDIO = 3002;

    private LocalStore store;
    private ApiClient api;
    private CurriculumRepo repo;
    private LiveMonitor monitor;

    private ProfileView profileView;
    private LessonView lessonView;
    private PracticeView practiceView;
    private LabsView labsView;
    private LiveClassView liveClassView;
    private ExamWorkspaceView workspaceView;
    private SpeedGameView speedGameView;
    private FlashcardsView flashcardsView;

    private FrameLayout contentContainer;
    private LinearLayout bottomNav;
    private TextView appTitleTv;
    private TextView topSubtitleTv;
    private TextView topLiveDotTv;
    private Object backInvokedCallback;

    private String activeTab = "profile"; // profile | lessons | practice | labs | live | game | flashcards
    private JSONObject activeWorkspaceData = null;

    private ExamWorkspaceView.PhotoCallback pendingPhotoCb;
    private Uri pendingCameraUri;
    private ValueCallback<Uri[]> pendingWebViewFileCb;
    private Runnable pendingCameraPermAction;
    private Runnable pendingAudioPermAction;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private long lastBackPress = 0;

    private final Runnable bgMonitorRunnable = new Runnable() {
        @Override
        public void run() {
            runBackgroundSyncAndAlerts();
            handler.postDelayed(this, 35000L);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        store = new LocalStore(this);
        Fa.initFonts(this);
        Fa.applyTheme(store.isDarkMode());
        api = new ApiClient(this, store);
        repo = new CurriculumRepo(this, store);
        monitor = new LiveMonitor(this);

        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 3099);
            }
        }

        buildShellUi();
        initSubViews();

        String tabExtra = getIntent() != null ? getIntent().getStringExtra("open_tab") : null;
        if (tabExtra != null && !tabExtra.isEmpty()) {
            activeTab = tabExtra;
        }
        renderActiveScreen();

        // Register Predictive Back callback for Android 13, 14, 15, 16, 17 (API 33+)
        if (Build.VERSION.SDK_INT >= 33) {
            OnBackInvokedCallback cb = new OnBackInvokedCallback() {
                @Override
                public void onBackInvoked() {
                    if (!handleBackStep()) {
                        finish();
                    }
                }
            };
            backInvokedCallback = cb;
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, cb);
        }

        // Warm bundle & full bidirectional sync with website (settings + catalog + banks + profile)
        syncAllWithWebsite(true);

        handler.postDelayed(bgMonitorRunnable, 5000L);
    }

    @Override
    protected void onResume() {
        super.onResume();
        AppUpdater.resumePendingInstallIfAllowed(this);
        syncAllWithWebsite(false);
    }

    private void syncAllWithWebsite(final boolean syncCatalog) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                repo.ensureLoaded();
                api.fetchSiteSettings();
                if (syncCatalog) {
                    api.syncCatalogAndBanks(repo);
                }
                api.flushOfflineQueues();
                if (!store.getAccountCookie().isEmpty()) {
                    api.fetchProfile();
                }
                handler.post(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            String rawCfg = store.getCachedSettingsJson();
                            if (!rawCfg.isEmpty()) {
                                JSONObject cfg = new JSONObject(rawCfg);
                                if (appTitleTv != null && !cfg.optString("site_title").isEmpty()) {
                                    appTitleTv.setText(cfg.optString("site_title"));
                                }
                            }
                            String cachedP = store.getCachedProfileJson();
                            updateTopBarForProfile(cachedP.isEmpty() ? null : new JSONObject(cachedP));
                        } catch (Exception ignored) {}
                        if ("profile".equals(activeTab) && activeWorkspaceData == null) {
                            renderActiveScreen();
                        }
                        if (syncCatalog) {
                            AppUpdater.handleStartupCheck(MainActivity.this, store);
                        }
                    }
                });
            }
        }).start();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent != null && intent.hasExtra("open_tab")) {
            activeTab = intent.getStringExtra("open_tab");
            activeWorkspaceData = null;
            renderActiveScreen();
        }
    }

    private void buildShellUi() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Fa.C_BG);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        // Website-Synced Top Bar (madar.css exact Indigo gradient)
        final LinearLayout topBar = new LinearLayout(this);
        topBar.setOrientation(LinearLayout.HORIZONTAL);
        topBar.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        topBar.setBackground(new android.graphics.drawable.GradientDrawable(
                android.graphics.drawable.GradientDrawable.Orientation.RIGHT_LEFT,
                new int[]{Color.parseColor("#4F46E5"), Color.parseColor("#4338CA")}));
        final int hPad = Fa.dp(this, 14), vPad = Fa.dp(this, 10);
        topBar.setPadding(hPad, vPad, hPad, vPad);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        topBar.setElevation(0);

        ImageView logoBox = new ImageView(this);
        logoBox.setImageDrawable(Icons.of(this, Icons.LOGO, Color.WHITE, 20f));
        logoBox.setScaleType(ImageView.ScaleType.CENTER);
        logoBox.setBackground(Fa.roundBg(Color.argb(46, 255, 255, 255), 0, 0, Fa.dp(this, 11)));
        LinearLayout.LayoutParams logoLp = new LinearLayout.LayoutParams(Fa.dp(this, 36), Fa.dp(this, 36));
        logoLp.setMarginEnd(Fa.dp(this, 10));
        logoBox.setLayoutParams(logoLp);

        LinearLayout brandText = new LinearLayout(this);
        brandText.setOrientation(LinearLayout.VERTICAL);
        brandText.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        appTitleTv = Fa.makeText(this, "ریاضی‌آموز", 15.5f, Color.WHITE, true);
        appTitleTv.setMaxLines(1);
        appTitleTv.setEllipsize(TextUtils.TruncateAt.END);
        topSubtitleTv = Fa.makeText(this, "پایه هفتم تا نهم", 11.5f, Color.parseColor("#E0E7FF"), false);
        topSubtitleTv.setMaxLines(1);
        topSubtitleTv.setEllipsize(TextUtils.TruncateAt.END);
        brandText.addView(appTitleTv);
        brandText.addView(topSubtitleTv);

        topLiveDotTv = Fa.makeChip(this, "زنده", Color.parseColor("#FFF1F2"), Fa.C_ROSE);
        topLiveDotTv.setVisibility(View.GONE);
        LinearLayout.LayoutParams ldLp = (LinearLayout.LayoutParams) topLiveDotTv.getLayoutParams();
        ldLp.setMarginEnd(Fa.dp(this, 6));
        topLiveDotTv.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                activeWorkspaceData = null;
                activeTab = "live";
                renderActiveScreen();
            }
        });

        topBar.addView(logoBox);
        topBar.addView(brandText);
        topBar.addView(topLiveDotTv);

        // Crisp 44dp Tap-Target Circular Vector Icon Buttons (R-03)
        ImageButton formulaBtn = Fa.makeIconButton(this, Icons.FORMULA, Color.WHITE, Color.argb(38, 255, 255, 255), 18f, 44f);
        LinearLayout.LayoutParams tbLp1 = (LinearLayout.LayoutParams) formulaBtn.getLayoutParams();
        tbLp1.setMarginStart(Fa.dp(this, 6));
        formulaBtn.setContentDescription("فرمول‌نامه");
        formulaBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { MathToolsDialog.showFormulas(MainActivity.this); }
        });

        ImageButton calcBtn = Fa.makeIconButton(this, Icons.CALC, Color.WHITE, Color.argb(38, 255, 255, 255), 18f, 44f);
        LinearLayout.LayoutParams tbLp2 = (LinearLayout.LayoutParams) calcBtn.getLayoutParams();
        tbLp2.setMarginStart(Fa.dp(this, 6));
        calcBtn.setContentDescription("کمک‌یار محاسبات");
        calcBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { MathToolsDialog.showQuickHelper(MainActivity.this); }
        });

        ImageButton themeBtn = Fa.makeIconButton(this, Fa.isDark() ? Icons.SUN : Icons.MOON, Color.WHITE, Color.argb(38, 255, 255, 255), 18f, 44f);
        LinearLayout.LayoutParams tbLp3 = (LinearLayout.LayoutParams) themeBtn.getLayoutParams();
        tbLp3.setMarginStart(Fa.dp(this, 6));
        themeBtn.setContentDescription("تغییر حالت شب و روز");
        themeBtn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                boolean next = !store.isDarkMode();
                store.setDarkMode(next);
                Fa.applyTheme(next);
                buildShellUi();
                renderActiveScreen();
            }
        });

        topBar.addView(formulaBtn);
        topBar.addView(calcBtn);
        topBar.addView(themeBtn);
        root.addView(topBar);

        // Multi-Subject Bar: ریاضی (active) | فیزیک (🔒 به‌زودی) | شیمی (🔒 به‌زودی)
        root.addView(buildSubjectBar());

        // Main Content Container
        contentContainer = new FrameLayout(this);
        contentContainer.setLayoutParams(new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        root.addView(contentContainer);

        // Native 5-Tab Bottom Navigation Bar
        bottomNav = new LinearLayout(this);
        bottomNav.setOrientation(LinearLayout.HORIZONTAL);
        bottomNav.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        bottomNav.setBackgroundColor(Fa.C_SURFACE);
        bottomNav.setElevation(Fa.dp(this, 8));
        bottomNav.setPadding(Fa.dp(this, 4), Fa.dp(this, 6), Fa.dp(this, 4), Fa.dp(this, 6));
        View divider = new View(this);
        divider.setBackgroundColor(Fa.C_BORDER);
        root.addView(divider, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Fa.dp(this, 1)));
        root.addView(bottomNav);

        // Handle Edge-to-Edge WindowInsets cleanly across Android 5..17 (status bar, cutouts, gesture nav, IME)
        if (Build.VERSION.SDK_INT >= 20) {
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override
                public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                    int topInset = insets.getSystemWindowInsetTop();
                    int bottomInset = insets.getSystemWindowInsetBottom();
                    int leftInset = insets.getSystemWindowInsetLeft();
                    int rightInset = insets.getSystemWindowInsetRight();
                    topBar.setPadding(hPad + leftInset, vPad + topInset, hPad + rightInset, vPad);
                    bottomNav.setPadding(Fa.dp(MainActivity.this, 4) + leftInset,
                            Fa.dp(MainActivity.this, 6),
                            Fa.dp(MainActivity.this, 4) + rightInset,
                            Fa.dp(MainActivity.this, 6) + bottomInset);
                    return insets;
                }
            });
        }

        setContentView(root);
    }

    private LinearLayout buildSubjectBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(Fa.C_SURFACE);
        bar.setPadding(Fa.dp(this, 10), Fa.dp(this, 6), Fa.dp(this, 10), Fa.dp(this, 6));

        // 1. Active Math pill
        LinearLayout mathPill = new LinearLayout(this);
        mathPill.setOrientation(LinearLayout.HORIZONTAL);
        mathPill.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        mathPill.setGravity(Gravity.CENTER);
        mathPill.setPadding(Fa.dp(this, 12), Fa.dp(this, 6), Fa.dp(this, 12), Fa.dp(this, 6));
        mathPill.setBackground(Fa.roundBg(Fa.C_INDIGO, Color.TRANSPARENT, 0, Fa.dp(this, 12)));
        LinearLayout.LayoutParams mLp = new LinearLayout.LayoutParams(0, Fa.dp(this, 36), 1f);
        mLp.setMarginEnd(Fa.dp(this, 6));
        mathPill.setLayoutParams(mLp);
        TextView mathTv = Fa.makeText(this, "ریاضی", 12.6f, Color.WHITE, true);
        mathTv.setGravity(Gravity.CENTER);
        mathPill.addView(mathTv);
        bar.addView(mathPill);

        // 2 & 3. Coming-Soon Locked Subjects (lightly frosted/blurred text + crisp lock & به‌زودی badge)
        String[][] lockedSubjects = {
                {"فیزیک", "بخش فیزیک متوسطه اول به‌زودی با درسنامه، تمرین و آزمایشگاه تعاملی اضافه می‌شود!"},
                {"شیمی", "بخش شیمی متوسطه اول به‌زودی با درسنامه، تمرین و آزمایشگاه تعاملی اضافه می‌شود!"}
        };
        for (int i = 0; i < lockedSubjects.length; i++) {
            final String sName = lockedSubjects[i][0];
            final String sMsg = lockedSubjects[i][1];

            LinearLayout pill = new LinearLayout(this);
            pill.setOrientation(LinearLayout.HORIZONTAL);
            pill.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            pill.setGravity(Gravity.CENTER);
            pill.setPadding(Fa.dp(this, 6), Fa.dp(this, 4), Fa.dp(this, 6), Fa.dp(this, 4));
            pill.setBackground(Fa.rippleBg(Fa.C_SLATE_SOFT, Fa.C_BORDER, Fa.dp(this, 1), Fa.dp(this, 12)));
            LinearLayout.LayoutParams pLp = new LinearLayout.LayoutParams(0, Fa.dp(this, 36), 1f);
            if (i == 0) pLp.setMarginEnd(Fa.dp(this, 6));
            pill.setLayoutParams(pLp);

            // Lightly frosted/blurred subject label (text remains clearly readable!)
            TextView lbl = Fa.makeText(this, sName, 12.2f, Fa.C_MUTED, true);
            lbl.setAlpha(0.68f);
            lbl.setLayerType(View.LAYER_TYPE_SOFTWARE, null);
            lbl.getPaint().setMaskFilter(new android.graphics.BlurMaskFilter(1.1f, android.graphics.BlurMaskFilter.Blur.NORMAL));
            LinearLayout.LayoutParams lLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lLp.setMarginEnd(Fa.dp(this, 4));
            lbl.setLayoutParams(lLp);

            // Crisp unblurred lock icon + «به‌زودی» badge
            LinearLayout badge = new LinearLayout(this);
            badge.setOrientation(LinearLayout.HORIZONTAL);
            badge.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            badge.setGravity(Gravity.CENTER_VERTICAL);
            badge.setPadding(Fa.dp(this, 5), Fa.dp(this, 2), Fa.dp(this, 5), Fa.dp(this, 2));
            badge.setBackground(Fa.roundBg(Fa.C_AMBER_SOFT, Color.TRANSPARENT, 0, Fa.dp(this, 99)));

            ImageView lockIco = new ImageView(this);
            lockIco.setImageDrawable(Icons.of(this, Icons.LOCK, Fa.C_AMBER, 11f));
            LinearLayout.LayoutParams liLp = new LinearLayout.LayoutParams(Fa.dp(this, 11), Fa.dp(this, 11));
            liLp.setMarginEnd(Fa.dp(this, 2));
            lockIco.setLayoutParams(liLp);

            TextView soonTv = Fa.makeText(this, "به‌زودی", 9.6f, Fa.C_AMBER, true);
            soonTv.setMaxLines(1);

            badge.addView(lockIco);
            badge.addView(soonTv);

            pill.addView(lbl);
            pill.addView(badge);
            pill.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) { Fa.toast(MainActivity.this, sMsg); }
            });
            bar.addView(pill);
        }

        LinearLayout wrap = new LinearLayout(this);
        wrap.setOrientation(LinearLayout.VERTICAL);
        wrap.addView(bar);
        View hairline = new View(this);
        hairline.setBackgroundColor(Fa.C_BORDER);
        wrap.addView(hairline, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, Fa.dp(this, 1)));
        return wrap;
    }

    private void initSubViews() {
        profileView = new ProfileView(this, store, api, repo, new ProfileView.Actions() {
            @Override
            public void onOpenSessionWorkspace(JSONObject wsData) {
                activeWorkspaceData = wsData;
                renderActiveScreen();
            }
            @Override public void onOpenLessons() { switchTab("lessons"); }
            @Override public void onOpenPractice() { switchTab("practice"); }
            @Override public void onOpenLabs() { switchTab("labs"); }
            @Override public void onOpenLiveClass() { switchTab("live"); }
            @Override public void onOpenSpeedGame() { switchTab("game"); }
            @Override public void onOpenFlashcards() { switchTab("flashcards"); }
            @Override public void onProfileChanged(JSONObject profileOrNull) {
                updateTopBarForProfile(profileOrNull);
            }
        });

        lessonView = new LessonView(this, repo, store, new LessonView.Navigator() {
            @Override public void openLabsForChapter(String chapterKey) {
                store.saveSelectedChapter(chapterKey);
                switchTab("labs");
            }
            @Override public void openPracticeForChapter(String chapterKey) {
                store.saveSelectedChapter(chapterKey);
                switchTab("practice");
            }
        });

        practiceView = new PracticeView(this, repo, store, api, null);
        labsView = new LabsView(this, store);
        speedGameView = new SpeedGameView(this, repo, store, api, new Runnable() {
            @Override public void run() { switchTab("profile"); }
        });
        flashcardsView = new FlashcardsView(this, repo, store, new Runnable() {
            @Override public void run() { switchTab("profile"); }
        });
        liveClassView = new LiveClassView(this, store, api, new LiveClassView.HostCallbacks() {
            @Override
            public void onPickFileForWebView(ValueCallback<Uri[]> cb) {
                if (pendingWebViewFileCb != null) pendingWebViewFileCb.onReceiveValue(null);
                pendingWebViewFileCb = cb;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(intent, "انتخاب فایل برای کلاس"), REQ_WEBVIEW_FILE);
                } catch (Exception e) {
                    pendingWebViewFileCb = null;
                    Fa.toast(MainActivity.this, "امکان باز کردن انتخاب فایل نیست.");
                }
            }
            @Override
            public void onRequestAudioPermission(Runnable onGranted) {
                pendingAudioPermAction = onGranted;
                if (Build.VERSION.SDK_INT >= 23) {
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, PERM_AUDIO);
                }
            }
        });

        workspaceView = new ExamWorkspaceView(this, api, new ExamWorkspaceView.Host() {
            @Override
            public void onCloseWorkspace(boolean refreshProfile) {
                activeWorkspaceData = null;
                renderActiveScreen();
                if (refreshProfile) {
                    new Thread(new Runnable() {
                        @Override public void run() {
                            ApiClient.ApiResult r = api.fetchProfile();
                            if (r.ok()) {
                                handler.post(new Runnable() {
                                    @Override public void run() {
                                        if ("profile".equals(activeTab) && activeWorkspaceData == null) renderActiveScreen();
                                    }
                                });
                            }
                        }
                    }).start();
                }
            }

            @Override
            public void requestCameraPhoto(ExamWorkspaceView.PhotoCallback cb) {
                pendingPhotoCb = cb;
                if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                    pendingCameraPermAction = new Runnable() {
                        @Override public void run() { launchCamera(); }
                    };
                    requestPermissions(new String[]{Manifest.permission.CAMERA}, PERM_CAMERA);
                    return;
                }
                launchCamera();
            }

            @Override
            public void requestGalleryPhoto(ExamWorkspaceView.PhotoCallback cb) {
                pendingPhotoCb = cb;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "application/pdf"});
                try {
                    startActivityForResult(Intent.createChooser(intent, "انتخاب تصویر یا PDF از گالری و فایل‌ها"), REQ_GALLERY);
                } catch (Exception e) {
                    pendingPhotoCb = null;
                    Fa.toast(MainActivity.this, "امکان باز کردن گالری نیست.");
                }
            }
        });

        // Initial top bar subtitle from cached profile
        String cached = store.getCachedProfileJson();
        if (!cached.isEmpty()) {
            try { updateTopBarForProfile(new JSONObject(cached)); } catch (Exception ignored) {}
        }
    }

    private void launchCamera() {
        try {
            String fname = "sheet_" + System.currentTimeMillis() + ".jpg";
            pendingCameraUri = AppFileProvider.createCameraOutputUri(this, fname);
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, pendingCameraUri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(intent, REQ_CAMERA);
        } catch (Exception e) {
            pendingPhotoCb = null;
            Fa.toast(this, "دوربین در دسترس نیست؛ از گزینه گالری استفاده کنید.");
        }
    }

    private void updateTopBarForProfile(JSONObject prof) {
        if (prof == null) {
            topSubtitleTv.setText("پایه هفتم تا نهم");
            return;
        }
        JSONObject acc = prof.optJSONObject("account");
        if (acc != null) {
            topSubtitleTv.setText(acc.optString("full_name", "") + " • کلاس " + Fa.fa(acc.optString("class_code", "")));
        }
    }

    private void switchTab(String tab) {
        activeWorkspaceData = null;
        activeTab = tab;
        renderActiveScreen();
        if ("profile".equals(tab) || "practice".equals(tab)) {
            syncAllWithWebsite(false);
        }
    }

    private void renderActiveScreen() {
        contentContainer.removeAllViews();
        if (speedGameView != null) speedGameView.stopTimer();
        if (activeWorkspaceData != null) {
            bottomNav.setVisibility(View.GONE);
            contentContainer.addView(workspaceView.build(activeWorkspaceData));
            return;
        }
        bottomNav.setVisibility(View.VISIBLE);
        refreshBottomNav();

        switch (activeTab) {
            case "lessons":
                contentContainer.addView(lessonView.build());
                break;
            case "practice":
                contentContainer.addView(practiceView.build());
                break;
            case "labs":
                contentContainer.addView(labsView.build());
                break;
            case "live":
                contentContainer.addView(liveClassView.build());
                break;
            case "game":
                contentContainer.addView(speedGameView.build());
                break;
            case "flashcards":
                contentContainer.addView(flashcardsView.build());
                break;
            default:
                contentContainer.addView(profileView.build());
                break;
        }
        contentContainer.setAlpha(0f);
        contentContainer.animate().alpha(1f).setDuration(180).start();
    }

    private void refreshBottomNav() {
        bottomNav.removeAllViews();
        Object[][] tabs = {
                {"profile", Icons.HOME, "پروفایل"},
                {"lessons", Icons.BOOK, "درسنامه"},
                {"practice", Icons.TARGET, "تمرین"},
                {"labs", Icons.FLASK, "آزمایشگاه"},
                {"live", Icons.LIVE, "کلاس زنده"}
        };
        for (final Object[] t : tabs) {
            final String key = (String) t[0];
            final int iconKind = (Integer) t[1];
            final String label = (String) t[2];
            boolean active = key.equals(activeTab);

            LinearLayout item = new LinearLayout(this);
            item.setOrientation(LinearLayout.VERTICAL);
            item.setGravity(Gravity.CENTER);
            item.setMinimumHeight(Fa.dp(this, 50));
            item.setContentDescription(label);
            item.setPadding(Fa.dp(this, 2), Fa.dp(this, 5), Fa.dp(this, 2), Fa.dp(this, 5));
            item.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

            ImageView ico = new ImageView(this);
            ico.setImageDrawable(Icons.of(this, iconKind, active ? Fa.C_INDIGO : Fa.C_MUTED, 20f));
            ico.setScaleType(ImageView.ScaleType.CENTER);
            if (active) {
                ico.setBackground(Fa.roundBg(Fa.C_INDIGO_SOFT, 0, 0, Fa.dp(this, 14)));
            }
            LinearLayout.LayoutParams iLp = new LinearLayout.LayoutParams(Fa.dp(this, 48), Fa.dp(this, 28));
            iLp.bottomMargin = Fa.dp(this, 2);
            ico.setLayoutParams(iLp);

            TextView lbl = new TextView(this);
            lbl.setText(label);
            lbl.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f);
            lbl.setTextColor(active ? Fa.C_INDIGO : Fa.C_MUTED);
            lbl.setTypeface(Fa.font(this, active));
            lbl.setGravity(Gravity.CENTER);
            lbl.setMaxLines(1);

            item.addView(ico);
            item.addView(lbl);
            item.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    if (!activeTab.equals(key)) {
                        switchTab(key);
                    }
                }
            });
            bottomNav.addView(item);
        }
    }

    private void runBackgroundSyncAndAlerts() {
        new Thread(new Runnable() {
            @Override
            public void run() {
                // 1. Check live class status
                JSONObject live = api.fetchLiveRoomState();
                final boolean isLive = live != null && live.optBoolean("teacherPresent", false) && "open".equals(live.optString("roomStatus"));
                handler.post(new Runnable() {
                    @Override public void run() {
                        if (topLiveDotTv != null) topLiveDotTv.setVisibility(isLive ? View.VISIBLE : View.GONE);
                    }
                });
                if (isLive && !store.wasLiveNotifiedRecently()) {
                    store.markLiveNotifiedNow();
                    monitor.notify(101, "کلاس زنده ریاضی شروع شد!", "استاد هم‌اکنون در کلاس حضور دارد. برای ورود کلیک کنید.", "live");
                }

                // 2. Check new assignments if logged in
                if (!store.getAccountCookie().isEmpty()) {
                    api.flushOfflineQueues();
                    ApiClient.ApiResult res = api.fetchProfile();
                    if (res.ok() && res.json != null && res.json.has("profile")) {
                        JSONObject prof = res.json.optJSONObject("profile");
                        JSONArray sess = prof != null ? prof.optJSONArray("sessions") : null;
                        if (sess != null && sess.length() > 0) {
                            Set<String> prev = store.getKnownSessionIds();
                            Set<String> cur = new HashSet<>();
                            String newestNewTitle = null;
                            for (int i = 0; i < sess.length(); i++) {
                                JSONObject s = sess.optJSONObject(i);
                                if (s == null) continue;
                                String id = String.valueOf(s.optInt("id"));
                                cur.add(id);
                                if (!prev.isEmpty() && !prev.contains(id) && newestNewTitle == null) {
                                    newestNewTitle = s.optString("title", "تمرین جدید");
                                }
                            }
                            store.saveKnownSessionIds(cur);
                            if (newestNewTitle != null) {
                                monitor.notify(102, "تمرین یا آزمون جدید ثبت شد!", newestNewTitle, "profile");
                            }
                        }
                    }
                }
            }
        }).start();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_CAMERA) {
            ExamWorkspaceView.PhotoCallback cb = pendingPhotoCb;
            Uri camUri = pendingCameraUri;
            pendingPhotoCb = null;
            pendingCameraUri = null;
            if (resultCode == RESULT_OK && cb != null && camUri != null) {
                cb.onPhotoUri(camUri);
            }
        } else if (requestCode == REQ_GALLERY) {
            ExamWorkspaceView.PhotoCallback cb = pendingPhotoCb;
            pendingPhotoCb = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null && cb != null) {
                cb.onPhotoUri(data.getData());
            }
        } else if (requestCode == REQ_WEBVIEW_FILE) {
            if (pendingWebViewFileCb != null) {
                Uri[] res = (resultCode == RESULT_OK && data != null && data.getData() != null)
                        ? new Uri[]{data.getData()}
                        : null;
                pendingWebViewFileCb.onReceiveValue(res);
                pendingWebViewFileCb = null;
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == PERM_CAMERA) {
            Runnable r = pendingCameraPermAction;
            pendingCameraPermAction = null;
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED && r != null) {
                r.run();
            } else {
                pendingPhotoCb = null;
                Fa.toast(this, "اجازه دسترسی به دوربین داده نشد.");
            }
        } else if (requestCode == PERM_AUDIO) {
            Runnable r = pendingAudioPermAction;
            pendingAudioPermAction = null;
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED && r != null) {
                r.run();
            }
        }
    }

    private boolean handleBackStep() {
        if (speedGameView != null) speedGameView.stopTimer();
        if (activeWorkspaceData != null) {
            workspaceView.stopTimer();
            activeWorkspaceData = null;
            renderActiveScreen();
            return true;
        }
        if ("live".equals(activeTab) && liveClassView.canWebViewGoBack()) {
            liveClassView.goBackWebView();
            return true;
        }
        if (!"profile".equals(activeTab)) {
            switchTab("profile");
            return true;
        }
        long now = System.currentTimeMillis();
        if (now - lastBackPress < 2000) {
            return false;
        }
        lastBackPress = now;
        Fa.toast(this, "برای خروج دوباره دکمه بازگشت را بزنید");
        return true;
    }

    @Override
    public void onBackPressed() {
        if (!handleBackStep()) {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backInvokedCallback instanceof OnBackInvokedCallback) {
            try {
                getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback((OnBackInvokedCallback) backInvokedCallback);
            } catch (Exception ignored) {}
        }
        handler.removeCallbacks(bgMonitorRunnable);
        if (profileView != null) profileView.stopStopwatch();
        if (speedGameView != null) speedGameView.stopTimer();
        if (workspaceView != null) workspaceView.stopTimer();
        super.onDestroy();
    }
}
