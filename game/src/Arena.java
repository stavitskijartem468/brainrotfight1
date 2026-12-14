package game.brainrot.arena;
import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;
public class Arena extends Activity {
 private Updates updates;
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
  game.setWebViewClient(new android.webkit.WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView view,android.webkit.WebResourceRequest request){
    return true;
   }
   @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view,android.webkit.WebResourceRequest request){
    android.net.Uri uri=request.getUrl();
    if(!"arena.invalid".equals(uri.getHost())) return new android.webkit.WebResourceResponse("text/plain","utf-8",403,"Forbidden",null,null);
    String path=uri.getPath().substring(1);
    String type=path.endsWith(".webp")?"image/webp":path.endsWith(".css")?"text/css":path.endsWith(".js")?"application/javascript":path.endsWith(".html")?"text/html":path.endsWith(".png")?"image/png":"application/octet-stream";
    try{return new android.webkit.WebResourceResponse(type,null,getAssets().open(path));}
    catch(java.io.IOException e){return new android.webkit.WebResourceResponse("text/plain","utf-8",404,"Missing",null,null);}
   }
  });
  updates=new Updates(this,game);
  game.addJavascriptInterface(updates,"ArenaUpdates");
  setContentView(game);
  game.loadUrl("https://arena.invalid/index.html");
 }
}

