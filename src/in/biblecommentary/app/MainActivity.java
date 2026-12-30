package in.biblecommentary.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;
import java.util.zip.GZIPInputStream;

/**
 * Bible Commentary Android app (offline edition).
 *
 * Hosts the bundled web app (assets/index.html + app.js) in a full-screen
 * WebView served from the synthetic origin https://biblecommentary.local/
 * via shouldInterceptRequest, the same proven pattern as the Assignment
 * Checker. Verse text (Malayalam IRV + English BSB) and all 20 in-app
 * commentaries are bundled as per-chapter gzipped JSON assets under
 * assets/data/<source>/<BOOK>/<chapter>.json.z and served gunzipped, so
 * lookup works with no internet. Only the "Open online" links (opened in
 * the tablet browser) and the OTA update check need internet.
 *
 * OTA updates: daily throttled check of GitHub Releases for
 * abrahamkarun208-png/bible-commentary plus a manual "Check for app
 * updates" button in About. A downloaded APK is verified (package id,
 * newer versionCode, signing certificate match) before it is handed to
 * the Android installer; installing over the existing app keeps
 * settings and the last reference.
 */
public class MainActivity extends Activity {

    private static final String LOCAL_HOST = "biblecommentary.local";
    private static final String START_URL = "https://" + LOCAL_HOST + "/index.html";
    private static final String UPDATE_API =
            "https://api.github.com/repos/abrahamkarun208-png/bible-commentary/releases/latest";
    private static final long UPDATE_CHECK_INTERVAL_MS = 24L * 60 * 60 * 1000;
    private static final long UPDATE_SNOOZE_MS = 24L * 60 * 60 * 1000;

    private WebView webView;
    private boolean updateCheckRunning = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);      // localStorage: settings, last reference
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);       // assets served via intercept
        s.setAllowContentAccess(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.addJavascriptInterface(new Bridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view,
                                                              WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (LOCAL_HOST.equals(uri.getHost())) {
                    return serveAsset(uri.getPath());
                }
                return null;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("https://" + LOCAL_HOST + "/")
                        || url.startsWith("about:")
                        || url.startsWith("data:")
                        || url.startsWith("blob:")) {
                    return false;
                }
                // "Open online" commentary links open in the browser.
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(START_URL);
        }

        // Quiet OTA update check at most once a day; manual check is in
        // the page footer ("Check for app updates"). Needs internet;
        // failure is silent. Core lookup stays fully offline.
        maybeCheckForUpdates(false);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    private WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                new HashMap<String, String>(),
                new ByteArrayInputStream(new byte[0]));
    }

    private WebResourceResponse serveAsset(String path) {
        String assetPath = (path == null || path.equals("/")) ? "index.html"
                : path.startsWith("/") ? path.substring(1) : path;
        if (assetPath.contains("..")) {
            return notFound();
        }
        try {
            // Bundled offline data: data/<source>/<BOOK>/<chapter>.json
            // is stored gzipped as <chapter>.json.z and served gunzipped.
            if (assetPath.startsWith("data/") && assetPath.endsWith(".json")) {
                InputStream gz = getAssets().open(assetPath + ".z");
                return new WebResourceResponse("application/json", "UTF-8",
                        new GZIPInputStream(gz));
            }
            InputStream in = getAssets().open(assetPath);
            String mime = mimeFor(assetPath);
            String encoding = (mime.startsWith("text/")
                    || mime.contains("javascript")
                    || mime.contains("json")
                    || mime.contains("css")) ? "UTF-8" : null;
            return new WebResourceResponse(mime, encoding, in);
        } catch (IOException e) {
            return notFound();
        }
    }

    private String mimeFor(String path) {
        String p = path.toLowerCase();
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    private void toast(final String msg) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show();
            }
        });
    }

    private String appVersion() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "0";
        }
    }

    /* ---------------- in-app update check (GitHub Releases) ---------------- */

    private synchronized void maybeCheckForUpdates(final boolean manual) {
        if (updateCheckRunning) return;
        final SharedPreferences prefs = getSharedPreferences("updates", MODE_PRIVATE);
        long now = System.currentTimeMillis();
        if (!manual && now - prefs.getLong("last_check", 0) < UPDATE_CHECK_INTERVAL_MS) {
            return;
        }
        updateCheckRunning = true;
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    prefs.edit().putLong("last_check", System.currentTimeMillis()).apply();
                    HttpURLConnection conn = (HttpURLConnection) new URL(UPDATE_API).openConnection();
                    conn.setConnectTimeout(10000);
                    conn.setReadTimeout(15000);
                    conn.setRequestProperty("Accept", "application/vnd.github+json");
                    conn.setRequestProperty("User-Agent", "BibleCommentary-Android");
                    if (conn.getResponseCode() != 200) {
                        if (manual) toast("Update check failed. Try again later.");
                        return;
                    }
                    StringBuilder sb = new StringBuilder();
                    BufferedReader reader = new BufferedReader(
                            new InputStreamReader(conn.getInputStream(), "UTF-8"));
                    String line;
                    while ((line = reader.readLine()) != null) sb.append(line);
                    reader.close();
                    JSONObject release = new JSONObject(sb.toString());
                    String tag = release.optString("tag_name", "");
                    String latest = tag.startsWith("v") ? tag.substring(1) : tag;
                    String apkUrl = null;
                    long apkSize = 0;
                    JSONArray assets = release.optJSONArray("assets");
                    if (assets != null) {
                        for (int i = 0; i < assets.length(); i++) {
                            JSONObject asset = assets.optJSONObject(i);
                            if (asset != null
                                    && asset.optString("name", "").toLowerCase().endsWith(".apk")) {
                                apkUrl = asset.optString("browser_download_url", null);
                                apkSize = asset.optLong("size", 0);
                                break;
                            }
                        }
                    }
                    if (latest.isEmpty() || apkUrl == null) {
                        if (manual) toast("No update found.");
                        return;
                    }
                    if (compareVersions(latest, appVersion()) > 0) {
                        // Respect a recent "Later" for this version on
                        // automatic checks; manual check always prompts.
                        if (!manual
                                && latest.equals(prefs.getString("snoozed_version", ""))
                                && System.currentTimeMillis()
                                        < prefs.getLong("snooze_until", 0)) {
                            return;
                        }
                        promptUpdate(latest, apkUrl, apkSize);
                    } else if (manual) {
                        toast("You have the latest version (" + appVersion() + ").");
                    }
                } catch (Exception e) {
                    // Offline / no release yet: stay silent unless manual.
                    if (manual) toast("Update check failed. Check internet and try again.");
                } finally {
                    synchronized (MainActivity.this) {
                        updateCheckRunning = false;
                    }
                }
            }
        }).start();
    }

    private static int compareVersions(String a, String b) {
        String[] pa = a.split("\\.");
        String[] pb = b.split("\\.");
        int len = Math.max(pa.length, pb.length);
        for (int i = 0; i < len; i++) {
            int va = i < pa.length ? parseIntSafe(pa[i]) : 0;
            int vb = i < pb.length ? parseIntSafe(pb[i]) : 0;
            if (va != vb) return va < vb ? -1 : 1;
        }
        return 0;
    }

    private static int parseIntSafe(String s) {
        try {
            return Integer.parseInt(s.replaceAll("[^0-9].*$", ""));
        } catch (Exception e) {
            return 0;
        }
    }

    private void promptUpdate(final String latest, final String apkUrl,
                              final long apkSize) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle("Update available: v" + latest
                                + " · പുതിയ അപ്‌ഡേറ്റ്")
                        .setMessage("A new Bible Commentary version is ready. "
                                + "Updating keeps your settings and last verse. "
                                + "Install it over the current app - do not uninstall first.\n\n"
                                + "ക്രമീകരണങ്ങളും അവസാനം നോക്കിയ വാക്യവും നിലനിൽക്കും.")
                        .setPositiveButton("Update now · ഇപ്പോൾ",
                                new DialogInterface.OnClickListener() {
                            @Override
                            public void onClick(DialogInterface dialog, int which) {
                                downloadAndInstall(apkUrl, latest, apkSize);
                            }
                        })
                        .setNegativeButton("Later · പിന്നീട്",
                                new DialogInterface.OnClickListener() {
                            @Override
                            public void onClick(DialogInterface dialog, int which) {
                                getSharedPreferences("updates", MODE_PRIVATE).edit()
                                        .putString("snoozed_version", latest)
                                        .putLong("snooze_until",
                                                System.currentTimeMillis() + UPDATE_SNOOZE_MS)
                                        .apply();
                            }
                        })
                        .show();
            }
        });
    }

    private void downloadAndInstall(final String apkUrl, final String latest,
                                    final long expectedSize) {
        final ProgressDialog progress = new ProgressDialog(this);
        progress.setTitle("Downloading update v" + latest);
        progress.setMessage("Please wait… ദയവായി കാത്തിരിക്കൂ…");
        progress.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        progress.setMax(100);
        progress.setCancelable(false);
        progress.show();
        new Thread(new Runnable() {
            @Override
            public void run() {
                File file = new File(ShareFileProvider.sharedDir(MainActivity.this),
                        "bible-commentary-update.apk");
                try {
                    HttpURLConnection conn = (HttpURLConnection) new URL(apkUrl).openConnection();
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(60000);
                    conn.setRequestProperty("User-Agent", "BibleCommentary-Android");
                    conn.setInstanceFollowRedirects(true);
                    if (conn.getResponseCode() != 200) {
                        throw new IOException("HTTP " + conn.getResponseCode());
                    }
                    long total = conn.getContentLength();
                    if (total <= 0) total = expectedSize;
                    InputStream in = conn.getInputStream();
                    FileOutputStream out = new FileOutputStream(file);
                    byte[] buf = new byte[16384];
                    int n;
                    long done = 0;
                    int lastPct = -1;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n);
                        done += n;
                        if (total > 0) {
                            final int pct = (int) Math.min(100, done * 100 / total);
                            if (pct != lastPct) {
                                lastPct = pct;
                                runOnUiThread(new Runnable() {
                                    @Override
                                    public void run() {
                                        progress.setProgress(pct);
                                    }
                                });
                            }
                        }
                    }
                    out.close();
                    in.close();
                    if (expectedSize > 0 && file.length() != expectedSize) {
                        throw new IOException("Download incomplete ("
                                + file.length() + "/" + expectedSize + " bytes)");
                    }
                    // Never hand an unverified file to the installer:
                    // package, newer versionCode and signing certificate
                    // must all match the installed app.
                    final String problem = verifyUpdateApk(file);
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            progress.dismiss();
                            if (problem == null) {
                                installApk(file);
                            } else {
                                file.delete();
                                updateFailedDialog(apkUrl, latest, expectedSize,
                                        "Update file did not verify: " + problem);
                            }
                        }
                    });
                } catch (final Exception e) {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            progress.dismiss();
                            updateFailedDialog(apkUrl, latest, expectedSize,
                                    "Update download failed: " + e.getMessage());
                        }
                    });
                }
            }
        }).start();
    }

    private void updateFailedDialog(final String apkUrl, final String latest,
                                    final long expectedSize, String message) {
        new AlertDialog.Builder(this)
                .setTitle("Update failed")
                .setMessage(message + "\n\nYour settings and last verse are safe. "
                        + "Check internet and try again.")
                .setPositiveButton("Retry", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        downloadAndInstall(apkUrl, latest, expectedSize);
                    }
                })
                .setNegativeButton("Later", null)
                .show();
    }

    /** Null when the downloaded APK is a genuine newer build of this app. */
    private String verifyUpdateApk(File file) {
        try {
            PackageManager pm = getPackageManager();
            int flags = Build.VERSION.SDK_INT >= 28
                    ? PackageManager.GET_SIGNING_CERTIFICATES
                    : PackageManager.GET_SIGNATURES;
            PackageInfo archive = pm.getPackageArchiveInfo(file.getAbsolutePath(), flags);
            if (archive == null) return "not a valid APK";
            if (!getPackageName().equals(archive.packageName)) {
                return "wrong app (" + archive.packageName + ")";
            }
            PackageInfo installed = pm.getPackageInfo(getPackageName(), flags);
            long archiveCode = Build.VERSION.SDK_INT >= 28
                    ? archive.getLongVersionCode() : archive.versionCode;
            long installedCode = Build.VERSION.SDK_INT >= 28
                    ? installed.getLongVersionCode() : installed.versionCode;
            if (archiveCode <= installedCode) {
                return "not newer than installed version";
            }
            Set<String> archiveCerts = certDigests(archive);
            Set<String> installedCerts = certDigests(installed);
            if (archiveCerts.isEmpty() || !archiveCerts.equals(installedCerts)) {
                return "signing certificate does not match";
            }
            return null;
        } catch (Exception e) {
            return String.valueOf(e.getMessage());
        }
    }

    private static Set<String> certDigests(PackageInfo info) throws Exception {
        Set<String> digests = new HashSet<String>();
        Signature[] signatures = null;
        if (Build.VERSION.SDK_INT >= 28) {
            SigningInfo signingInfo = info.signingInfo;
            if (signingInfo != null) signatures = signingInfo.getApkContentsSigners();
        } else {
            signatures = info.signatures;
        }
        if (signatures == null) return digests;
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        for (Signature signature : signatures) {
            byte[] hash = md.digest(signature.toByteArray());
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) hex.append(String.format("%02x", b & 0xff));
            digests.add(hex.toString());
        }
        return digests;
    }

    private void installApk(File file) {
        Uri uri = ShareFileProvider.uriForFile(file);
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(uri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(intent);
        } catch (Exception e) {
            toast("Cannot open installer: " + e.getMessage());
        }
    }

    /** JS bridge: window.AndroidBridge.shareText(text), openUrl(url),
     *  checkForUpdates(manual), appVersion(). */
    public class Bridge {
        @JavascriptInterface
        public void shareText(final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("text/plain");
                    send.putExtra(Intent.EXTRA_TEXT, text);
                    startActivity(Intent.createChooser(send, "Share"));
                }
            });
        }

        @JavascriptInterface
        public void openUrl(final String url) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public void checkForUpdates(boolean manual) {
            maybeCheckForUpdates(manual);
        }

        @JavascriptInterface
        public String appVersion() {
            return MainActivity.this.appVersion();
        }
    }
}
