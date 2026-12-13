package game.brainrot.arena;
import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;
public class Arena extends Activity {
 private Updates updates;
 private volatile java.util.zip.ZipFile content;
 protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(updates!=null)updates.onResult(request);
 }
 public void onCreate(Bundle state){
  super.onCreate(state);
  getWindow().getDecorView().setSystemUiVisibility(5894);
  WebView game=new WebView(this);
  game.getSettings().setJavaScriptEnabled(true);
  game.getSettings().setDomStorageEnabled(true);
  game.getSettings().setCacheMode(android.webkit.WebSettings.LOAD_NO_CACHE);
  game.setWebViewClient(new android.webkit.WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView view,android.webkit.WebResourceRequest request){
    return true;
   }
   @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view,android.webkit.WebResourceRequest request){
    android.net.Uri uri=request.getUrl();
    if(!"arena.invalid".equals(uri.getHost())) return new android.webkit.WebResourceResponse("text/plain","utf-8",403,"Forbidden",null,null);
    String path=uri.getPath().substring(1);
    String type=path.endsWith(".js")?"application/javascript":path.endsWith(".html")?"text/html":path.endsWith(".png")?"image/png":"application/octet-stream";
    try{
     java.util.zip.ZipFile loaded=content;
     if(loaded==null)return new android.webkit.WebResourceResponse(type,null,getAssets().open(path));
     java.util.zip.ZipEntry entry=loaded.getEntry("assets/"+path);
     if(entry==null)throw new java.io.FileNotFoundException(path);
     return new android.webkit.WebResourceResponse(type,null,loaded.getInputStream(entry));
    }
    catch(java.io.IOException e){return new android.webkit.WebResourceResponse("text/plain","utf-8",404,"Missing",null,null);}
   }
  });
  updates=new Updates(this,game);
  game.addJavascriptInterface(updates,"ArenaUpdates");
  android.widget.TextView loading=new android.widget.TextView(this);
  loading.setGravity(android.view.Gravity.CENTER);
  loading.setText("Brainrot Arena\nПроверка обновлений…");
  setContentView(loading);
  new Thread(()->{
   java.util.zip.ZipFile next=null;
   try {
    int version=getPackageManager().getPackageInfo(getPackageName(),0).versionCode;
    next=new GameContent(getFilesDir(),version).refresh();
   } catch(Exception e) {android.util.Log.w("BrainrotContent","Opening bundled game",e);}
   java.util.zip.ZipFile result=next;
   runOnUiThread(()->{
    if(isDestroyed()||isFinishing()){
     if(result!=null)try{result.close();}catch(java.io.IOException ignored){}
     return;
    }
    content=result;
    setContentView(game);
    game.loadUrl("https://arena.invalid/index.html");
   });
  },"game-content-update").start();
 }
 @Override protected void onDestroy(){
  if(content!=null)try{content.close();}catch(java.io.IOException ignored){}
  super.onDestroy();
 }
}

