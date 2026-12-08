package ir.cringeworld.riaziamoz;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

public class AppFileProvider extends ContentProvider {

    public static final String AUTHORITY = "ir.cringeworld.riaziamoz.fileprovider";

    public static Uri createCameraOutputUri(Context context, String fileName) {
        File dir = new File(context.getCacheDir(), "camera");
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return Uri.parse("content://" + AUTHORITY + "/camera/" + fileName);
    }

    public static File resolveCameraFile(Context context, String fileName) {
        File dir = new File(context.getCacheDir(), "camera");
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return new File(dir, fileName);
    }

    public static Uri createUpdateOutputUri(Context context, String fileName) {
        File dir = new File(context.getCacheDir(), "updates");
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return Uri.parse("content://" + AUTHORITY + "/updates/" + fileName);
    }

    public static File resolveUpdateFile(Context context, String fileName) {
        File dir = new File(context.getCacheDir(), "updates");
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return new File(dir, fileName);
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    private File resolveFile(Uri uri) throws FileNotFoundException {
        Context ctx = getContext();
        if (ctx == null || uri == null || uri.getPath() == null) {
            throw new FileNotFoundException("مسیر فایل نامعتبر است.");
        }
        String path = uri.getPath();
        String clean = uri.getLastPathSegment();
        if (clean == null || clean.contains("..") || clean.contains("/")) {
            throw new FileNotFoundException("نام فایل نامعتبر است.");
        }
        String sub = path.startsWith("/updates/") ? "updates" : "camera";
        File dir = new File(ctx.getCacheDir(), sub);
        if (!dir.exists()) {
            dir.mkdirs();
        }
        return new File(dir, clean);
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File file = resolveFile(uri);
        int flags = ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_READ_WRITE;
        if ("r".equals(mode)) {
            flags = ParcelFileDescriptor.MODE_READ_ONLY;
        }
        return ParcelFileDescriptor.open(file, flags);
    }

    @Override
    public String getType(Uri uri) {
        if (uri != null && uri.getPath() != null && uri.getPath().startsWith("/updates/")) {
            return "application/vnd.android.package-archive";
        }
        return "image/jpeg";
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        MatrixCursor cursor = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        try {
            File f = resolveFile(uri);
            cursor.addRow(new Object[]{f.getName(), f.exists() ? f.length() : 0L});
        } catch (Exception ignored) {
        }
        return cursor;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }
}
