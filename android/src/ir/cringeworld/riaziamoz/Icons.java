package ir.cringeworld.riaziamoz;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.drawable.Drawable;

public final class Icons {

    public static final int HOME = 1;
    public static final int BOOK = 2;
    public static final int TARGET = 3;
    public static final int FLASK = 4;
    public static final int LIVE = 5;
    public static final int BOLT = 6;
    public static final int CARDS = 7;
    public static final int FORMULA = 8;
    public static final int CALC = 9;
    public static final int MOON = 10;
    public static final int SUN = 11;
    public static final int LOGO = 12;
    public static final int PHONE = 13;
    public static final int IDEA = 14;
    public static final int DOWNLOAD = 15;
    public static final int LOCK = 16;

    private Icons() {}

    public static Drawable of(final Context ctx, final int kind, final int color, final float sizeDp) {
        final int px = Fa.dp(ctx, sizeDp);
        return new Drawable() {
            private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);

            @Override
            public int getIntrinsicWidth() { return px; }

            @Override
            public int getIntrinsicHeight() { return px; }

            @Override
            public void draw(Canvas canvas) {
                Rect b = getBounds();
                float w = b.width() > 0 ? b.width() : px;
                float h = b.height() > 0 ? b.height() : px;
                float s = Math.min(w, h) / 24f;
                canvas.save();
                canvas.translate(b.left + (w - 24f * s) / 2f, b.top + (h - 24f * s) / 2f);
                canvas.scale(s, s);

                p.setColor(color);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(2.1f);
                p.setStrokeCap(Paint.Cap.ROUND);
                p.setStrokeJoin(Paint.Join.ROUND);

                Path path = new Path();
                switch (kind) {
                    case HOME:
                        path.moveTo(3, 10.5f);
                        path.lineTo(12, 3.5f);
                        path.lineTo(21, 10.5f);
                        path.moveTo(5.5f, 9.5f);
                        path.lineTo(5.5f, 20);
                        path.lineTo(18.5f, 20);
                        path.lineTo(18.5f, 9.5f);
                        path.moveTo(9.5f, 20);
                        path.lineTo(9.5f, 14);
                        path.lineTo(14.5f, 14);
                        path.lineTo(14.5f, 20);
                        canvas.drawPath(path, p);
                        break;
                    case BOOK:
                        path.moveTo(4, 5);
                        path.quadTo(8, 3.5f, 12, 6);
                        path.quadTo(16, 3.5f, 20, 5);
                        path.lineTo(20, 19);
                        path.quadTo(16, 17.5f, 12, 20);
                        path.quadTo(8, 17.5f, 4, 19);
                        path.close();
                        path.moveTo(12, 6);
                        path.lineTo(12, 20);
                        canvas.drawPath(path, p);
                        break;
                    case TARGET:
                        canvas.drawCircle(12, 12, 9, p);
                        canvas.drawCircle(12, 12, 5, p);
                        p.setStyle(Paint.Style.FILL);
                        canvas.drawCircle(12, 12, 2f, p);
                        break;
                    case FLASK:
                        path.moveTo(9.5f, 3.5f);
                        path.lineTo(14.5f, 3.5f);
                        path.moveTo(10.5f, 3.5f);
                        path.lineTo(10.5f, 9.5f);
                        path.lineTo(5.2f, 18.2f);
                        path.quadTo(4.6f, 19.5f, 6f, 20);
                        path.lineTo(18, 20);
                        path.quadTo(19.4f, 19.5f, 18.8f, 18.2f);
                        path.lineTo(13.5f, 9.5f);
                        path.lineTo(13.5f, 3.5f);
                        canvas.drawPath(path, p);
                        break;
                    case LIVE:
                        canvas.drawRoundRect(new RectF(9, 3, 15, 13.5f), 3, 3, p);
                        path.moveTo(5.5f, 11.5f);
                        path.arcTo(new RectF(5.5f, 5.5f, 18.5f, 17.5f), 180, -180, false);
                        path.moveTo(12, 17.5f);
                        path.lineTo(12, 21);
                        path.moveTo(9, 21);
                        path.lineTo(15, 21);
                        canvas.drawPath(path, p);
                        break;
                    case BOLT:
                        path.moveTo(13, 2.5f);
                        path.lineTo(5, 13.5f);
                        path.lineTo(11.5f, 13.5f);
                        path.lineTo(10.5f, 21.5f);
                        path.lineTo(19, 10.5f);
                        path.lineTo(12.5f, 10.5f);
                        path.close();
                        canvas.drawPath(path, p);
                        break;
                    case CARDS:
                        canvas.drawRoundRect(new RectF(6, 6.5f, 19, 20), 2.5f, 2.5f, p);
                        path.moveTo(4, 16);
                        path.lineTo(4, 5.5f);
                        path.quadTo(4, 4, 5.5f, 4);
                        path.lineTo(15, 4);
                        canvas.drawPath(path, p);
                        break;
                    case FORMULA:
                        canvas.drawRoundRect(new RectF(4, 3.5f, 20, 20.5f), 2.5f, 2.5f, p);
                        path.moveTo(8, 8.5f); path.lineTo(16, 8.5f);
                        path.moveTo(8, 12.5f); path.lineTo(16, 12.5f);
                        path.moveTo(8, 16.5f); path.lineTo(13, 16.5f);
                        canvas.drawPath(path, p);
                        break;
                    case CALC:
                        canvas.drawRoundRect(new RectF(5, 3, 19, 21), 2.5f, 2.5f, p);
                        canvas.drawRect(new RectF(8, 6, 16, 9.5f), p);
                        p.setStyle(Paint.Style.FILL);
                        canvas.drawCircle(9, 13, 1.1f, p);
                        canvas.drawCircle(12, 13, 1.1f, p);
                        canvas.drawCircle(15, 13, 1.1f, p);
                        canvas.drawCircle(9, 16.5f, 1.1f, p);
                        canvas.drawCircle(12, 16.5f, 1.1f, p);
                        canvas.drawCircle(15, 16.5f, 1.1f, p);
                        break;
                    case MOON:
                        path.moveTo(19.2f, 14.4f);
                        path.cubicTo(17.9f, 15.0f, 16.5f, 15.3f, 15.0f, 15.3f);
                        path.cubicTo(10.4f, 15.3f, 6.7f, 11.6f, 6.7f, 7.0f);
                        path.cubicTo(6.7f, 5.5f, 7.0f, 4.1f, 7.6f, 2.8f);
                        path.cubicTo(4.3f, 4.3f, 2.0f, 7.6f, 2.0f, 11.5f);
                        path.cubicTo(2.0f, 16.7f, 6.3f, 21.0f, 11.5f, 21.0f);
                        path.cubicTo(15.4f, 21.0f, 18.7f, 18.7f, 20.2f, 15.4f);
                        path.close();
                        canvas.drawPath(path, p);
                        break;
                    case SUN:
                        canvas.drawCircle(12, 12, 4.2f, p);
                        for (int a = 0; a < 360; a += 45) {
                            double r = Math.toRadians(a);
                            float x1 = 12f + (float) Math.cos(r) * 6.8f;
                            float y1 = 12f + (float) Math.sin(r) * 6.8f;
                            float x2 = 12f + (float) Math.cos(r) * 9.2f;
                            float y2 = 12f + (float) Math.sin(r) * 9.2f;
                            canvas.drawLine(x1, y1, x2, y2, p);
                        }
                        break;
                    case LOGO:
                        p.setStrokeWidth(2.4f);
                        path.moveTo(5.5f, 7.5f);
                        path.lineTo(18.5f, 7.5f);
                        path.moveTo(9, 7.5f);
                        path.lineTo(8.5f, 18);
                        path.moveTo(15, 7.5f);
                        path.lineTo(15.5f, 16.5f);
                        path.quadTo(15.7f, 18.5f, 17.5f, 18);
                        canvas.drawPath(path, p);
                        break;
                    case PHONE:
                        path.moveTo(6.6f, 4.2f);
                        path.lineTo(9.4f, 4.2f);
                        path.lineTo(10.5f, 8.0f);
                        path.lineTo(8.4f, 9.6f);
                        path.quadTo(10.2f, 13.4f, 14.4f, 15.6f);
                        path.lineTo(16.0f, 13.5f);
                        path.lineTo(19.8f, 14.6f);
                        path.lineTo(19.8f, 17.4f);
                        path.quadTo(19.8f, 19.8f, 17.4f, 19.8f);
                        path.quadTo(8.2f, 19.2f, 4.2f, 6.6f);
                        path.quadTo(4.2f, 4.2f, 6.6f, 4.2f);
                        path.close();
                        canvas.drawPath(path, p);
                        break;
                    case IDEA:
                        path.addArc(new RectF(6.5f, 3.5f, 17.5f, 14.5f), 140, 260);
                        path.lineTo(14.5f, 17.5f);
                        path.lineTo(9.5f, 17.5f);
                        path.close();
                        path.moveTo(10f, 20.3f);
                        path.lineTo(14f, 20.3f);
                        canvas.drawPath(path, p);
                        break;
                    case DOWNLOAD:
                        path.moveTo(12, 3.5f);
                        path.lineTo(12, 14.5f);
                        path.moveTo(7.8f, 10.6f);
                        path.lineTo(12, 14.8f);
                        path.lineTo(16.2f, 10.6f);
                        path.moveTo(4.5f, 15.8f);
                        path.lineTo(4.5f, 19.2f);
                        path.lineTo(19.5f, 19.2f);
                        path.lineTo(19.5f, 15.8f);
                        canvas.drawPath(path, p);
                        break;
                    case LOCK:
                        canvas.drawRoundRect(new RectF(5.5f, 11f, 18.5f, 20.5f), 2.5f, 2.5f, p);
                        path.moveTo(8.5f, 11f);
                        path.lineTo(8.5f, 7.8f);
                        path.arcTo(new RectF(8.5f, 4.3f, 15.5f, 11.3f), 180, 180, false);
                        path.lineTo(15.5f, 11f);
                        canvas.drawPath(path, p);
                        p.setStyle(Paint.Style.FILL);
                        canvas.drawCircle(12f, 15.6f, 1.3f, p);
                        break;
                }
                canvas.restore();
            }

            @Override public void setAlpha(int alpha) { p.setAlpha(alpha); }
            @Override public void setColorFilter(ColorFilter cf) { p.setColorFilter(cf); }
            @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
        };
    }
}
