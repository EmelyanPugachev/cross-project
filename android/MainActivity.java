package com.emelyanpugachev.zachetka;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;

public final class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> pending;
    private static final int PICK = 17;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            web.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                    android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout()
                    | android.view.WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                Uri url = request.getUrl();
                if ("https".equals(url.getScheme()) || "http".equals(url.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, url)); }
                    catch (android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = callback;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,
                    new String[]{"image/png", "image/jpeg", "application/pdf"});
                if (params.isCaptureEnabled()) {
                    Intent photo = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
                    try { startActivityForResult(photo, PICK); return true; }
                    catch (android.content.ActivityNotFoundException ignored) {}
                }
                try { startActivityForResult(pick, PICK); }
                catch (android.content.ActivityNotFoundException e) { pending = null; return false; }
                return true;
            }
        });
        web.loadUrl("file:///android_asset/Zachetka.html");
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK && pending != null) {
            Uri[] files = WebChromeClient.FileChooserParams.parseResult(result, data);
            pending.onReceiveValue(files);
            pending = null;
            if (result == RESULT_OK && files == null && data != null && data.hasExtra("data")) {
                // The demo records only a placeholder name, never the captured image.
                web.evaluateJavascript("(()=>{const el=document.querySelector('input[capture]');if(el){const dt=new DataTransfer();dt.items.add(new File([], 'photo.jpg',{type:'image/jpeg'}));el.files=dt.files;el.dispatchEvent(new Event('change',{bubbles:true}))}})()", null);
            }
        }
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(()=>{const el=document.querySelector('.sheet .close, .toolbar > button');if(!el)return false;el.click();return true})()",
            handled -> { if (!"true".equals(handled)) moveTaskToBack(true); });
    }
}
