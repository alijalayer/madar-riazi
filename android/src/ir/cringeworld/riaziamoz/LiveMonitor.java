package ir.cringeworld.riaziamoz;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class LiveMonitor {

    private static final String CHANNEL_ID = "riaziamoz_live_alerts";
    private final Context ctx;

    public LiveMonitor(Context ctx) {
        this.ctx = ctx.getApplicationContext();
        ensureChannel();
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "اعلان کلاس زنده و تمرین جدید",
                    NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("اطلاع‌رسانی شروع کلاس زنده استاد و تمرین‌های جدید");
            nm.createNotificationChannel(ch);
        }
    }

    public void notify(int id, String title, String body, String targetTab) {
        try {
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            Intent intent = new Intent(ctx, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            intent.putExtra("open_tab", targetTab);

            int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) piFlags |= PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pi = PendingIntent.getActivity(ctx, id, intent, piFlags);

            Notification.Builder b = Build.VERSION.SDK_INT >= 26
                    ? new Notification.Builder(ctx, CHANNEL_ID)
                    : new Notification.Builder(ctx);

            b.setSmallIcon(R.mipmap.ic_launcher)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setAutoCancel(true)
                    .setContentIntent(pi);

            if (Build.VERSION.SDK_INT >= 16) {
                b.setStyle(new Notification.BigTextStyle().bigText(body));
            }
            nm.notify(id, b.build());
        } catch (Exception ignored) {}
    }
}
