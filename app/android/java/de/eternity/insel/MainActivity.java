package de.eternity.insel;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.AssetManager;
import android.graphics.Insets;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Base64;
import android.util.Log;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Hülle um die Webseite der Insel. Alle Dateien liegen in der App (assets) und werden unter einer festen https-Adresse
 * ausgeliefert, damit Module, IndexedDB, WebGL2 und Ton wie im Browser laufen. Ins Netz geht nichts.
 */
public final class MainActivity extends Activity {
    private static final String LOG = "Eternity";
    private static final int SICHERN = 11, LADEN = 12, WEBVIEW_AB = 102;
    private static final String RICHTLINIE = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
            + "img-src 'self' data: blob:; connect-src 'self' blob:; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'";

    private final Handler haupt = new Handler(Looper.getMainLooper());
    private final ArrayDeque<Long> abstuerze = new ArrayDeque<>();
    private FrameLayout rahmen;
    private WebView web;
    private Sprecher sprecher;
    private AlertDialog frage;
    private ValueCallback<Uri[]> dateiwahl;
    private Runnable nachSichern;
    private volatile boolean vorn;
    private int[] rand = {0, 0, 0, 0};
    private volatile boolean eigeneSeite;

    // ---------- Aufbau ----------
    @Override protected void onCreate(Bundle alt) {
        super.onCreate(alt);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = w.getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(p);
        }
        rahmen = new FrameLayout(this);
        rahmen.setBackgroundColor(0xff04070a);
        rahmen.setOnApplyWindowInsetsListener((v, in) -> raender(in));
        setContentView(rahmen);
        immersiv();
        if (Build.VERSION.SDK_INT >= 33) Ab33.zurueck(this);
        sprecher = new Sprecher(this, (art, id) -> haupt.post(() -> js("stimme('" + art + "'," + id + ")")));
        // Hat Android die App im Hintergrund beendet, geht es mit dem letzten Stand weiter
        pruefeWebansicht(alt != null);
    }

    private static final class Ab33 {
        static void zurueck(MainActivity a) { a.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, a::zurueck); }
    }

    private void pruefeWebansicht(boolean weiter) {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        int fassung = 0;
        if (p != null && p.versionName != null) try { fassung = Integer.parseInt(p.versionName.split("\\.")[0].trim()); } catch (NumberFormatException e) { fassung = WEBVIEW_AB; }
        if (p != null && fassung >= WEBVIEW_AB) { starte(weiter, false); return; }
        AlertDialog.Builder b = dialog().setCancelable(false).setTitle("Webansicht zu alt").setMessage("Eternity braucht eine neuere „Android System WebView“" + (fassung > 0 ? " (gefunden: " + fassung + ", nötig: " + WEBVIEW_AB + ")" : "") + ". Aktualisiere sie oder Chrome im Play Store und starte Eternity danach neu.")
                .setNegativeButton("Beenden", (d, n) -> finish());
        if (p != null) b.setPositiveButton("Trotzdem starten", (d, n) -> starte(weiter, false));
        b.show();
    }

    private AlertDialog.Builder dialog() { return new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert); }

    private void starte(boolean weiter, boolean sparsam) {
        try { web = neueAnsicht(); } catch (RuntimeException e) {
            Log.e(LOG, "Webansicht fehlt", e);
            dialog().setCancelable(false).setTitle("Eternity kann nicht starten").setMessage("Die „Android System WebView“ fehlt, ist ausgeschaltet oder wird gerade aktualisiert. Versuche es in ein paar Minuten noch einmal.").setPositiveButton("Beenden", (d, n) -> finish()).show();
            return;
        }
        rahmen.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.requestFocus();
        eigeneSeite = true;      // geladen wird nur das eigene Haus
        web.loadUrl(Dateien.BASIS + (weiter ? "?weiter=1" : sparsam ? "?" : "") + (sparsam ? (weiter ? "&" : "") + "sparsam=1" : ""));
    }

    private WebView neueAnsicht() {
        WebView a = new WebView(this);
        a.setBackgroundColor(0xff04070a);
        a.setOverScrollMode(View.OVER_SCROLL_NEVER);
        a.setVerticalScrollBarEnabled(false);
        a.setHorizontalScrollBarEnabled(false);
        // Langes Drücken soll nichts markieren, außer im Textfeld
        a.setOnLongClickListener(v -> ((WebView) v).getHitTestResult().getType() != WebView.HitTestResult.EDIT_TEXT_TYPE);
        a.setHapticFeedbackEnabled(false);
        WebSettings s = a.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);      // nach einem Absturz klingt es ohne Tippen weiter
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);      // große Systemschrift würde die Bedienung auseinanderdrücken
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);
        else if (Build.VERSION.SDK_INT >= 29) s.setForceDark(WebSettings.FORCE_DARK_OFF);
        a.addJavascriptInterface(new Bruecke(), "EternityBruecke");
        a.setWebViewClient(new Haus());
        a.setWebChromeClient(new Fenster());
        return a;
    }

    /** Führt einen Aufruf an window.eternityApp aus (public/app.js). */
    private void js(String aufruf) { if (web != null) web.evaluateJavascript("window.eternityApp&&eternityApp." + aufruf, null); }

    // ---------- Vollbild, Aussparung, Tastatur ----------
    private void immersiv() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else {
            w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean da) { super.onWindowFocusChanged(da); if (da) immersiv(); }

    private WindowInsets raender(WindowInsets in) {
        float dichte = getResources().getDisplayMetrics().density;
        int tastatur = Build.VERSION.SDK_INT >= 30 ? in.getInsets(WindowInsets.Type.ime()).bottom : in.getSystemWindowInsetBottom();
        if (tastatur < 120 * dichte) tastatur = 0;      // das ist nur die Navigationsleiste
        rahmen.setPadding(0, 0, 0, tastatur);
        int[] neu = {0, 0, 0, 0};
        if (Build.VERSION.SDK_INT >= 28) {
            DisplayCutout c = in.getDisplayCutout();
            if (c != null) neu = new int[]{c.getSafeInsetTop(), c.getSafeInsetRight(), tastatur > 0 ? 0 : c.getSafeInsetBottom(), c.getSafeInsetLeft()};
        }
        for (int i = 0; i < 4; i++) neu[i] = Math.round(neu[i] / dichte);
        rand = neu;
        sageRand();
        // Die Tastatur ist hier schon eingerechnet, die Webansicht soll nicht noch einmal ausweichen
        if (Build.VERSION.SDK_INT >= 30) return new WindowInsets.Builder(in).setInsets(WindowInsets.Type.ime(), Insets.NONE).build();
        return in.consumeSystemWindowInsets();
    }

    private void sageRand() { js(String.format(Locale.ROOT, "rand(%d,%d,%d,%d)", rand[0], rand[1], rand[2], rand[3])); }

    // ---------- Weglegen, wiederkommen, beenden ----------
    @Override protected void onResume() {
        super.onResume();
        vorn = true;
        if (web == null) { if (abstuerze.size() > 0 && frage == null) starte(true, false); } else { web.onResume(); js("aufwachen()"); }
        immersiv();
    }

    @Override protected void onPause() {
        vorn = false;
        sprecher.stille();
        // Erst sichern lassen, dann anhalten: onPause der Webansicht stoppt Bilder und damit die Simulation
        sichere(() -> { if (!vorn && web != null) web.onPause(); });
        super.onPause();
    }

    @Override protected void onDestroy() {
        haupt.removeCallbacksAndMessages(null);
        if (frage != null) frage.dismiss();
        sprecher.ende();
        if (web != null) { rahmen.removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    /** Lässt die Seite sichern und macht danach weiter, spätestens nach 2,5 Sekunden. */
    private void sichere(Runnable danach) {
        Runnable davor = nachSichern;
        Runnable einmal = new Runnable() { @Override public void run() { if (nachSichern != this) return; nachSichern = null; if (davor != null) davor.run(); danach.run(); } };
        nachSichern = einmal;
        haupt.postDelayed(einmal, 2500);
        js("schlafen()");
    }

    private void zurueck() {
        if (web == null) { finish(); return; }
        boolean[] beantwortet = {false};
        haupt.postDelayed(() -> { if (!beantwortet[0]) { beantwortet[0] = true; frageEnde(); } }, 900);
        web.evaluateJavascript("!!(window.eternityApp&&eternityApp.zurueck())", v -> { if (beantwortet[0]) return; beantwortet[0] = true; if (!"true".equals(v)) frageEnde(); });
    }

    @SuppressWarnings("deprecation") @Override public void onBackPressed() { zurueck(); }

    private void frageEnde() {
        if (isFinishing() || (frage != null && frage.isShowing())) return;
        frage = dialog().setTitle("Eternity beenden?").setMessage("Deine Welt wird gesichert und wartet auf dich.")
                .setPositiveButton("Beenden", (d, n) -> sichere(this::finish)).setNegativeButton("Weiterspielen", null)
                .setOnDismissListener(d -> { frage = null; immersiv(); }).show();
    }

    // ---------- Dateien ausliefern ----------
    private final class Haus extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !Dateien.eigen(r.getUrl().getScheme(), r.getUrl().getHost()); }

        @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap b) { eigeneSeite = url != null && url.startsWith(Dateien.BASIS); }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String s = u.getScheme();
            if (!"https".equalsIgnoreCase(s) && !"http".equalsIgnoreCase(s)) return null;
            if (!Dateien.eigen(s, u.getHost())) return leer(403, "Gesperrt");
            String d = Dateien.datei(u.getPath());
            if (d == null) return leer(403, "Gesperrt");
            try {
                InputStream in = getAssets().open(d, AssetManager.ACCESS_STREAMING);
                String typ = Dateien.typ(d);
                Map<String, String> kopf = new HashMap<>();
                kopf.put("Cache-Control", "no-cache");      // nach einem Update nie alte Dateien
                if (typ.equals("text/html")) kopf.put("Content-Security-Policy", RICHTLINIE);
                return new WebResourceResponse(typ, Dateien.istText(typ) ? "utf-8" : null, 200, "OK", kopf, in);
            } catch (IOException e) { return leer(404, "Nicht gefunden"); }
        }

        private WebResourceResponse leer(int code, String grund) { return new WebResourceResponse("text/plain", "utf-8", code, grund, new HashMap<>(), new ByteArrayInputStream(new byte[0])); }

        // Der Zeichenprozess ist abgestürzt oder wurde für Speicher beendet: neue Ansicht mit dem letzten Stand
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail wie) {
            Log.w(LOG, "Webansicht beendet, Absturz: " + wie.didCrash());
            if (v != web) return true;
            rahmen.removeView(web);
            web.destroy();
            web = null;
            long jetzt = System.currentTimeMillis();
            while (!abstuerze.isEmpty() && jetzt - abstuerze.peekFirst() > 180000) abstuerze.removeFirst();
            abstuerze.addLast(jetzt);
            if (!vorn) return true;      // onResume baut sie wieder auf
            if (abstuerze.size() < 4) { starte(true, abstuerze.size() > 1); return true; }
            abstuerze.clear();
            frage = dialog().setCancelable(false).setTitle("Die Grafik ist mehrmals abgestürzt").setMessage("Deine Welt ist gesichert. Schließe andere Apps oder starte das Gerät neu.")
                    .setPositiveButton("Noch einmal", (d, n) -> { frage = null; starte(false, true); }).setNegativeButton("Beenden", (d, n) -> finish()).show();
            return true;
        }
    }

    private final class Fenster extends WebChromeClient {
        @Override public boolean onConsoleMessage(ConsoleMessage m) {
            if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR || m.messageLevel() == ConsoleMessage.MessageLevel.WARNING) Log.w(LOG, m.message() + " (" + m.sourceId() + ":" + m.lineNumber() + ")");
            return true;
        }

        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> antwort, FileChooserParams p) {
            if (dateiwahl != null) dateiwahl.onReceiveValue(null);
            dateiwahl = antwort;
            // Viele Dateiverwalter kennen den Typ von .json nicht, deshalb sind alle Dateien wählbar
            return oeffne(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), LADEN);
        }
    }

    @SuppressWarnings("deprecation") private boolean oeffne(Intent i, int nr) {
        try { startActivityForResult(i, nr); return true; } catch (ActivityNotFoundException e) {
            if (nr == LADEN) dateiwahl = null; else js("datei('fehler')");
            return false;
        }
    }

    @Override protected void onActivityResult(int nr, int wie, Intent i) {
        Uri u = wie == RESULT_OK && i != null ? i.getData() : null;
        if (nr == LADEN) { if (dateiwahl != null) dateiwahl.onReceiveValue(u == null ? null : new Uri[]{u}); dateiwahl = null; return; }
        if (nr != SICHERN) { super.onActivityResult(nr, wie, i); return; }
        if (u == null) { ablage().delete(); js("datei('abbruch')"); return; }
        new Thread(() -> {
            boolean gut = false;
            try (InputStream in = new FileInputStream(ablage()); OutputStream aus = getContentResolver().openOutputStream(u, "wt")) {
                if (aus != null) { byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) aus.write(b, 0, n); aus.flush(); gut = true; }
            } catch (IOException | RuntimeException e) { Log.e(LOG, "Sichern", e); }
            ablage().delete();
            String text = gut ? "gut" : "fehler";
            haupt.post(() -> js("datei('" + text + "')"));
        }, "sichern").start();
    }

    /** Zwischenablage im eigenen Speicher, bis feststeht, wohin die Datei soll. Überlebt auch, wenn Android die App dabei beendet. */
    private File ablage() { return new File(getCacheDir(), "sicherung.tmp"); }

    // ---------- Was die Seite aufrufen darf (public/app.js, public/ui/bruecke.js). Läuft auf einem eigenen Faden. ----------
    private final class Bruecke {
        private OutputStream aus;
        private String name, typ;

        @JavascriptInterface public void bereit() { if (eigeneSeite) haupt.post(MainActivity.this::sageRand); }
        @JavascriptInterface public void gespeichert() { if (eigeneSeite) haupt.post(() -> { if (nachSichern != null) nachSichern.run(); }); }
        @JavascriptInterface public void wach(boolean an) {
            if (eigeneSeite) haupt.post(() -> { if (an) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
        }

        @JavascriptInterface public String stimmen() { return eigeneSeite ? sprecher.liste() : "[]"; }
        @JavascriptInterface public void sprich(int id, String text, String stimme, float hoehe, float tempo, float laut) { if (eigeneSeite && vorn) sprecher.sprich(id, text, stimme, hoehe, tempo, laut); }
        @JavascriptInterface public void stille() { if (eigeneSeite) sprecher.stille(); }

        @JavascriptInterface public void vibriere(int ms) {
            if (!eigeneSeite || !vorn) return;
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            int dauer = Math.max(5, Math.min(200, ms));
            v.vibrate(VibrationEffect.createOneShot(dauer, v.hasAmplitudeControl() ? (dauer > 60 ? 130 : 70) : VibrationEffect.DEFAULT_AMPLITUDE), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).build());
        }

        @JavascriptInterface public synchronized boolean dateiAnfang(String vorschlag, String art) {
            if (!eigeneSeite) return false;
            try { zu(); name = Dateien.name(vorschlag); typ = art == null || art.isEmpty() ? "application/octet-stream" : art.split(";")[0]; aus = new FileOutputStream(ablage()); return true; } catch (IOException e) { return false; }
        }
        @JavascriptInterface public synchronized boolean dateiTeil(String base64) {
            if (!eigeneSeite || aus == null) return false;
            try { aus.write(Base64.decode(base64, Base64.DEFAULT)); return true; } catch (IOException | IllegalArgumentException e) { return false; }
        }
        @JavascriptInterface public synchronized void dateiEnde() {
            if (!eigeneSeite || aus == null) return;
            try { zu(); } catch (IOException e) { haupt.post(() -> js("datei('fehler')")); return; }
            Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(typ).putExtra(Intent.EXTRA_TITLE, name);
            haupt.post(() -> oeffne(i, SICHERN));
        }
        private void zu() throws IOException { if (aus != null) { OutputStream a = aus; aus = null; a.close(); } }
    }
}
