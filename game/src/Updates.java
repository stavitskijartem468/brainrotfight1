package game.brainrot.arena;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.*;
import java.net.URL;
import java.security.MessageDigest;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

public final class Updates {
 private static final String HOST="brainrot-arena.oldpizzeria.ru";
 private final Activity activity;
 private final WebView game;
 @JavascriptInterface public String version(){
  try{return activity.getPackageManager().getPackageInfo(activity.getPackageName(),0).versionName;}
  catch(Exception ignored){return "";}
 }
 private JSONObject release;
 private boolean checking, downloading, awaitingPermission;

 Updates(Activity activity,WebView game){this.activity=activity;this.game=game;}

 @JavascriptInterface public void check(){activity.runOnUiThread(()->{
  if(checking)return;
  checking=true;
  new Thread(()->{
   JSONObject found=null;
   try(InputStream input=open("https://"+HOST+"/latest.json");ByteArrayOutputStream data=new ByteArrayOutputStream()){
    byte[] buffer=new byte[4096];
    int count;
    while((count=input.read(buffer))!=-1){
     if(data.size()+count>65536)throw new IOException();
     data.write(buffer,0,count);
    }
    JSONObject candidate=new JSONObject(data.toString("UTF-8"));
    int installed=activity.getPackageManager().getPackageInfo(activity.getPackageName(),0).versionCode;
    if(candidate.getInt("versionCode")>installed && candidate.getString("sha256").matches("[a-fA-F0-9]{64}")){
     checkedUrl(candidate.getString("apkUrl"));
     found=candidate;
    }
   }catch(Exception ignored){}
   JSONObject result=found;
   activity.runOnUiThread(()->{
    checking=false;
    release=result;
    if(release!=null)game.evaluateJavascript("window.showUpdate && window.showUpdate("+JSONObject.quote(release.optString("versionName"))+")",null);
   });
  },"ota-check").start();
 });}

 @JavascriptInterface public void prompt(){activity.runOnUiThread(()->{
  if(release==null||downloading)return;
  JSONObject selected=release;
  new AlertDialog.Builder(activity).setTitle("Обновление "+selected.optString("versionName"))
    .setMessage(selected.optString("releaseNotes"))
    .setNegativeButton("Позже",null)
    .setPositiveButton("Скачать",(dialog,which)->download(selected)).show();
 });}

 private static URL checkedUrl(String value)throws IOException{
  URL url=new URL(value);
  if(!"https".equals(url.getProtocol())||!HOST.equals(url.getHost())||
    (url.getPort()!=-1&&url.getPort()!=443)||url.getUserInfo()!=null)throw new IOException();
  return url;
 }
 private static InputStream open(String value)throws IOException{
  HttpsURLConnection connection=(HttpsURLConnection)checkedUrl(value).openConnection();
  connection.setInstanceFollowRedirects(false);
  connection.setConnectTimeout(5000);
  connection.setReadTimeout(15000);
  if(connection.getResponseCode()!=200){connection.disconnect();throw new IOException();}
  return new FilterInputStream(connection.getInputStream()){
   public void close()throws IOException{try{super.close();}finally{connection.disconnect();}}
  };
 }
 private void download(JSONObject selected){
  if(downloading)return;
  downloading=true;
  AlertDialog progress=new AlertDialog.Builder(activity)
    .setTitle("Скачивание обновления")
    .setMessage("Подключение к серверу…").setCancelable(false).show();
  new Thread(()->{
   boolean verified=false;
   File partial=new File(activity.getCacheDir(),"update.part");
   try{
    MessageDigest digest=MessageDigest.getInstance("SHA-256");
    try(InputStream input=open(selected.getString("apkUrl"));OutputStream output=new FileOutputStream(partial)){
     byte[] buffer=new byte[65536];
     int count;
     long total=0;
     long reported=0;
     while((count=input.read(buffer))!=-1){
      total+=count;
      if(total>256L*1024*1024)throw new IOException();
      output.write(buffer,0,count);
      digest.update(buffer,0,count);
      if(total-reported>=1024*1024){
       reported=total;
       long megabytes=total/(1024*1024);
       activity.runOnUiThread(()->progress.setMessage("Скачано "+megabytes+" МБ"));
      }
     }
    }
    StringBuilder hex=new StringBuilder();
    for(byte b:digest.digest())hex.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
    verified=hex.toString().equalsIgnoreCase(selected.getString("sha256")) &&
       partial.renameTo(new File(activity.getCacheDir(),"update.apk"));
   }catch(Exception ignored){}finally{partial.delete();}
   boolean success=verified;
   activity.runOnUiThread(()->{
    downloading=false;
    progress.dismiss();
    if(success)requestInstall();
    else new AlertDialog.Builder(activity).setTitle("Обновление не скачано")
      .setMessage("Проверьте подключение и свободное место. Можно повторить загрузку или скачать APK с сайта.")
      .setPositiveButton("Повторить",(dialog,which)->download(selected))
      .setNegativeButton("Закрыть",null).show();
   });
  },"ota-download").start();
 }
 private void requestInstall(){
  try{
   if(android.os.Build.VERSION.SDK_INT>=26&&!activity.getPackageManager().canRequestPackageInstalls()){
    awaitingPermission=true;
    activity.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
       Uri.parse("package:"+activity.getPackageName())),529);
   }else{
    Intent install=new Intent(Intent.ACTION_VIEW);
    install.setDataAndType(Uri.parse("content://"+activity.getPackageName()+".updates/update.apk"),
       "application/vnd.android.package-archive");
    install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    activity.startActivity(install);
   }
  }catch(android.content.ActivityNotFoundException e){
   Toast.makeText(activity,"Системный установщик недоступен",Toast.LENGTH_LONG).show();
  }
 }
 void onResult(int code){
  if(code!=529||!awaitingPermission)return;
  awaitingPermission=false;
  if(android.os.Build.VERSION.SDK_INT>=26&&activity.getPackageManager().canRequestPackageInstalls())requestInstall();
  else Toast.makeText(activity,"Установка обновления отменена",Toast.LENGTH_SHORT).show();
 }
}
