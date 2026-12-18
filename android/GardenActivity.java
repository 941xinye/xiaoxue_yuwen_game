package com.bunnygarden.literacy;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Color;
import android.webkit.*;
import android.view.*;
import android.net.Uri;
import java.io.*;
import java.util.Collections;

public final class GardenActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private WebView view;
    private static final int PICK_WORKBOOK = 1;
    private ValueCallback<Uri[]> pendingFile;

    private void finishPicker(Uri uri){
        ValueCallback<Uri[]> callback=pendingFile;
        pendingFile=null;
        if(callback!=null)callback.onReceiveValue(uri==null?null:new Uri[]{uri});
    }

    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=PICK_WORKBOOK)return;
        Uri uri=result==RESULT_OK && data!=null?data.getData():null;
        finishPicker(uri!=null && "content".equals(uri.getScheme())?uri:null);
    }

    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(54,119,102));
        getWindow().setNavigationBarColor(Color.rgb(54,119,102));
        view=new WebView(this);
        if(Build.VERSION.SDK_INT>=35) {
            view.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets pad=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                v.setPadding(pad.left,pad.top,pad.right,pad.bottom);
                return insets;
            });
        }
        setContentView(view);
        WebSettings prefs=view.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setMediaPlaybackRequiresUserGesture(false);
        prefs.setTextZoom(100);
        view.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(pendingFile!=null || !ORIGIN.equals(v.getUrl()))return false;
                pendingFile=callback;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*")
                    .putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","text/plain","application/octet-stream"});
                try{startActivityForResult(pick,PICK_WORKBOOK);}
                catch(ActivityNotFoundException e){finishPicker(null);}
                return true;
            }
        });
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){
                return !req.getUrl().toString().startsWith(ORIGIN);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req){
                Uri url=req.getUrl();
                String path=url.getPath();
                if(!url.toString().startsWith(ORIGIN)||path==null||path.contains(".."))return missing();
                String file=path.equals("/")?"index.html":path.substring(1);
                String mime=file.endsWith(".js")?"application/javascript":file.endsWith(".css")?"text/css":
                    file.endsWith(".html")?"text/html":file.endsWith(".json")?"application/json":
                    file.endsWith(".webp")?"image/webp":file.endsWith(".wav")?"audio/wav":"text/plain";
                try {
                    InputStream stream=getAssets().open(file);
                    return new WebResourceResponse(mime,(file.endsWith(".wav")||file.endsWith(".webp"))?null:"UTF-8",200,"OK",
                        Collections.singletonMap("Content-Length",Integer.toString(stream.available())),stream);
                } catch(IOException e){return missing();}
            }
            private WebResourceResponse missing(){
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        view.loadUrl(ORIGIN);
    }
    @Override public void onBackPressed(){
        if(view.canGoBack()){view.goBack();return;}
        view.evaluateJavascript("(function(){var b=document.querySelector('header > button:not(.who)');if(!b)return false;b.click();return true})()",value->{
            if(!"true".equals(value))moveTaskToBack(true);
        });
    }
    @Override protected void onPause(){view.onPause();view.evaluateJavascript("window.dispatchEvent(new Event('gardenpause'))",null);super.onPause();}
    @Override protected void onResume(){super.onResume();view.onResume();}
    @Override protected void onDestroy(){finishPicker(null);view.destroy();super.onDestroy();}
}
