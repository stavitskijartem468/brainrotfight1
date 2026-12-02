package game.brainrot.arena;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

public final class UpdateProvider extends ContentProvider {
 public boolean onCreate(){return true;}
 private File apk(){return new File(getContext().getCacheDir(),"update.apk");}
 private boolean valid(Uri uri){return "/update.apk".equals(uri.getPath());}
 public String getType(Uri uri){return valid(uri)?"application/vnd.android.package-archive":null;}
 public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException {
  if(!valid(uri)||!"r".equals(mode))throw new FileNotFoundException();
  return ParcelFileDescriptor.open(apk(),ParcelFileDescriptor.MODE_READ_ONLY);
 }
 public Cursor query(Uri uri,String[] columns,String selection,String[] args,String sort){
  if(!valid(uri))return null;
  if(columns==null)columns=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
  MatrixCursor cursor=new MatrixCursor(columns);
  MatrixCursor.RowBuilder row=cursor.newRow();
  for(String column:columns){
   if(OpenableColumns.DISPLAY_NAME.equals(column))row.add("BrainrotArena.apk");
   else if(OpenableColumns.SIZE.equals(column))row.add(apk().length());
   else row.add(null);
  }
  return cursor;
 }
 public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
 public int update(Uri uri,ContentValues values,String selection,String[] args){throw new UnsupportedOperationException();}
 public int delete(Uri uri,String selection,String[] args){throw new UnsupportedOperationException();}
}
