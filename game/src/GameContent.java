package game.brainrot.arena;

import java.io.*;
import java.net.HttpURLConnection;
import java.security.MessageDigest;
import java.util.zip.ZipFile;
import org.json.JSONObject;

final class GameContent {
 private final File cache;
 private final int bundledVersion;

 GameContent(File cache, int bundledVersion) {
  this.cache=cache;
  this.bundledVersion=bundledVersion;
 }

 ZipFile refresh() {
  File partial=new File(cache,"game-content.part");
  File metadata=new File(cache,"game-content.json");
  JSONObject saved=null;
  try(FileInputStream input=new FileInputStream(metadata)) {
   saved=readManifest(input);
  } catch(Exception ignored) {}
  try {
   JSONObject latest;
   try(InputStream input=open("https://"+Updates.HOST+"/latest.json")) {
    latest=readManifest(input);
   }
   int savedVersion=saved==null?0:saved.getInt("versionCode");
   if(latest.optBoolean("autoContent") && latest.optInt("minShellVersion",108)<=bundledVersion
     && latest.getInt("versionCode")>bundledVersion
     && (latest.getInt("versionCode")>savedVersion || (latest.getInt("versionCode")==savedVersion && !usable(contentFile(saved),saved)))) {
    download(latest,partial);
    File next=contentFile(latest);
    if(!partial.renameTo(next))throw new IOException("Cannot install game content");
    File staged=new File(cache,"game-content.json.part");
    try(FileOutputStream output=new FileOutputStream(staged)) {
     output.write(latest.toString().getBytes("UTF-8"));
    }
    if(!staged.renameTo(metadata))throw new IOException("Cannot save game content version");
    if(saved!=null && !next.equals(contentFile(saved)))contentFile(saved).delete();
    saved=latest;
   }
  } catch(Exception e) {
   android.util.Log.w("BrainrotContent","Using local game content",e);
  } finally { partial.delete(); }
  try {
   if(saved!=null && saved.getInt("versionCode")>bundledVersion && usable(contentFile(saved),saved))
    return new ZipFile(contentFile(saved));
  } catch(Exception ignored) {}
  return null;
 }

 private File contentFile(JSONObject manifest)throws Exception {
  String hash=manifest.getString("sha256");
  if(!hash.matches("[a-fA-F0-9]{64}"))throw new IOException("Invalid content hash");
  return new File(cache,"game-content-"+manifest.getInt("versionCode")+"-"+hash+".apk");
 }

 private static boolean usable(File file,JSONObject manifest) {
  try {
   if(!file.isFile())return false;
   try(InputStream input=new FileInputStream(file)) {
    return manifest.getString("sha256").equalsIgnoreCase(copyHash(input,null));
   }
  } catch(Exception ignored) {return false;}
 }

 private static void download(JSONObject manifest,File partial)throws Exception {
  try(InputStream input=open(manifest.getString("apkUrl"));OutputStream output=new FileOutputStream(partial)) {
   if(!manifest.getString("sha256").equalsIgnoreCase(copyHash(input,output)))
    throw new IOException("Content hash mismatch");
  }
  try(ZipFile zip=new ZipFile(partial)) {
   if(zip.getEntry("assets/index.html")==null || zip.getEntry("assets/game.js")==null)
    throw new IOException("Incomplete game content");
  }
 }

 private static String copyHash(InputStream input,OutputStream output)throws Exception {
  MessageDigest hash=MessageDigest.getInstance("SHA-256");
  byte[] buffer=new byte[65536];
  long total=0, deadline=System.nanoTime()+180_000_000_000L;
  for(int count;(count=input.read(buffer))!=-1;) {
   total+=count;
   if(total>256L*1024*1024 || System.nanoTime()>deadline)throw new IOException("Content download limit");
   if(output!=null)output.write(buffer,0,count);
   hash.update(buffer,0,count);
  }
  StringBuilder hex=new StringBuilder();
  for(byte b:hash.digest())hex.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
  return hex.toString();
 }

 private static JSONObject readManifest(InputStream input)throws Exception {
  ByteArrayOutputStream data=new ByteArrayOutputStream();
  byte[] buffer=new byte[4096];
  for(int n;(n=input.read(buffer))!=-1;) {
   if(data.size()+n>65536)throw new IOException("Manifest too large");
   data.write(buffer,0,n);
  }
  return new JSONObject(data.toString("UTF-8"));
 }

 private static InputStream open(String url)throws IOException {
  HttpURLConnection connection=(HttpURLConnection)Updates.checkedUrl(url).openConnection();
  connection.setInstanceFollowRedirects(false);
  connection.setConnectTimeout(3500);
  connection.setReadTimeout(6000);
  try {
   if(connection.getResponseCode()!=200)throw new IOException("Update HTTP error");
   return new FilterInputStream(connection.getInputStream()) {
    public void close()throws IOException {try{super.close();}finally{connection.disconnect();}}
   };
  } catch(IOException e) {connection.disconnect();throw e;}
 }
}
