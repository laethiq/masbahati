package com.laeth.masbahati;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.text.TextUtils;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Keeps the floating tasbih bubble on screen while the app is in the background.
 * Tap = +1 (same rules as the app: move to the next dhikr at its target, start again after the last),
 * drag = move, × = close, long press = open the app.
 */
public class FloatingService extends Service {

    static FloatingService instance;
    static boolean appVisible = true;

    private static final String TAG = "Masbahati";
    private static final String CHANNEL = "floating";
    private static final int NOTIFICATION_ID = 7301;

    private WindowManager wm;
    private FrameLayout bubble;
    private boolean added;
    private WindowManager.LayoutParams lp;
    private TextView dhikrView;
    private TextView countView;
    private TextView autoView;
    private final Handler main = new Handler(Looper.getMainLooper());

    private JSONArray items = new JSONArray();
    private int index;
    private int count;

    // «ذكّرني بالذكر الجاي»: the next dhikr, said once.
    private NextVoice next;

    // «تلقائي»: when the app was counting by itself, the bubble goes on at the same pace (0 = off).
    private int autoMs;
    private final Runnable autoTick = () -> {
        if (autoMs <= 0 || bubble == null || appVisible) return;
        // Lock-screen tasbih is on: it counts by itself (also with the screen off), not twice.
        if (LockService.instance != null) { scheduleAuto(); return; }
        if (next.busy()) return; // goes on a full beat after the words (see onCreate)
        tap();
    };

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    /** A short record of what the bubble did, shown in the app when it did not appear (for a screenshot). */
    static void trace(android.content.Context ctx, String msg) {
        Log.i(TAG, "bubble: " + msg);
        try {
            SharedPreferences p = FloatingPlugin.prefs(ctx);
            String time = new java.text.SimpleDateFormat("HH:mm:ss.SSS", java.util.Locale.ROOT).format(new java.util.Date());
            String all = p.getString("floatTrace", "") + time + " " + msg + "\n";
            String[] lines = all.split("\n");
            if (lines.length > 30) {
                StringBuilder b = new StringBuilder();
                for (int i = lines.length - 30; i < lines.length; i++) b.append(lines[i]).append('\n');
                all = b.toString();
            }
            p.edit().putString("floatTrace", all).apply();
        } catch (Exception ignored) { }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        trace(this, "start: Android " + Build.VERSION.RELEASE + " (" + Build.VERSION.SDK_INT + "), "
            + Build.MANUFACTURER + " " + Build.MODEL + ", appVisible=" + appVisible
            + ", overlay=" + android.provider.Settings.canDrawOverlays(this));
        try {
            startInForeground();
        } catch (Exception e) {
            trace(this, "startForeground failed: " + e);
            instance = null;
            stopSelf();
            return;
        }
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        next = new NextVoice(this, stream, this::scheduleAuto);
        buildBubble();
        reload();
        // Added now, while the app is still on screen: Xiaomi refuses new pop-up windows from the background.
        bubble.setVisibility(View.GONE);
        attach();
        setBubbleVisible(!appVisible);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        trace(this, "stop");
        if (instance == this) instance = null;
        main.removeCallbacks(autoTick);
        if (next != null) next.release();
        stream.stop();
        releaseWake();
        if (LockService.instance == null) TapSound.release();
        if (bubble != null && added) {
            try { wm.removeView(bubble); } catch (Exception ignored) { }
        }
        added = false;
        bubble = null;
        super.onDestroy();
    }

    private int dp(float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    private void startInForeground() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "المسبحة العائمة", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        Notification n = b.setSmallIcon(R.drawable.ic_stat_masbaha)
            .setContentTitle("المسبحة العائمة")
            .setContentText("اضغط على المسبحة للتسبيح · اضغط هنا لفتح التطبيق")
            .setContentIntent(pi)
            .setOngoing(true)
            .build();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIFICATION_ID, n);
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    private void buildBubble() {
        bubble = new FrameLayout(this);
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        card.setPadding(dp(12), dp(10), dp(12), dp(10));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#F8F4EC"));
        bg.setCornerRadius(dp(22));
        bg.setStroke(dp(2), Color.parseColor("#7E9472"));
        card.setBackground(bg);
        card.setElevation(dp(6));

        dhikrView = new TextView(this);
        dhikrView.setTextColor(Color.parseColor("#3E342B"));
        dhikrView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        dhikrView.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD));
        dhikrView.setGravity(Gravity.CENTER);
        dhikrView.setMaxLines(2);
        dhikrView.setEllipsize(TextUtils.TruncateAt.END);
        card.addView(dhikrView, new LinearLayout.LayoutParams(dp(132), LinearLayout.LayoutParams.WRAP_CONTENT));

        countView = new TextView(this);
        countView.setTextColor(Color.parseColor("#5F7556"));
        countView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 26);
        countView.setTypeface(Typeface.DEFAULT_BOLD);
        countView.setGravity(Gravity.CENTER);
        // «6 / 33» stays in that order on an Arabic phone (not «33 / 6»).
        countView.setTextDirection(View.TEXT_DIRECTION_LTR);
        card.addView(countView, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        // «تلقائي · كل ٢ ث» while it counts by itself.
        autoView = new TextView(this);
        autoView.setTextColor(Color.parseColor("#8A7A5E"));
        autoView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        autoView.setGravity(Gravity.CENTER);
        autoView.setVisibility(View.GONE);
        card.addView(autoView, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        FrameLayout.LayoutParams cardLp = new FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT);
        cardLp.setMargins(dp(6), dp(10), dp(6), dp(6));
        bubble.addView(card, cardLp);

        TextView close = new TextView(this);
        close.setText("×");
        close.setTextColor(Color.WHITE);
        close.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        close.setGravity(Gravity.CENTER);
        GradientDrawable cbg = new GradientDrawable();
        cbg.setShape(GradientDrawable.OVAL);
        cbg.setColor(Color.parseColor("#A5574A"));
        close.setBackground(cbg);
        close.setElevation(dp(8));
        FrameLayout.LayoutParams closeLp = new FrameLayout.LayoutParams(dp(26), dp(26), Gravity.TOP | Gravity.LEFT);
        bubble.addView(close, closeLp);
        close.setOnClickListener(v -> {
            FloatingPlugin.prefs(this).edit().putBoolean("closed", true).apply();
            stopSelf();
        });

        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;
        lp = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.LEFT;
        SharedPreferences p = FloatingPlugin.prefs(this);
        // Kept on the screen: a place saved from a drag to the edge (or another screen size) could leave it outside.
        android.util.DisplayMetrics dm = getResources().getDisplayMetrics();
        lp.x = Math.max(0, Math.min(p.getInt("x", dp(16)), dm.widthPixels - dp(90)));
        lp.y = Math.max(dp(24), Math.min(p.getInt("y", dp(160)), dm.heightPixels - dp(140)));

        final int slop = ViewConfiguration.get(this).getScaledTouchSlop();
        final long longPress = ViewConfiguration.getLongPressTimeout() + 200L;
        card.setOnTouchListener(new View.OnTouchListener() {
            float downX, downY;
            int startX, startY;
            boolean dragging;
            final Runnable openApp = () -> {
                dragging = true; // swallow the release
                Intent i = new Intent(FloatingService.this, MainActivity.class);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
                startActivity(i);
            };

            @Override
            public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        downX = e.getRawX();
                        downY = e.getRawY();
                        startX = lp.x;
                        startY = lp.y;
                        dragging = false;
                        main.postDelayed(openApp, longPress);
                        card.setScaleX(0.94f);
                        card.setScaleY(0.94f);
                        return true;
                    case MotionEvent.ACTION_MOVE: {
                        float dx = e.getRawX() - downX;
                        float dy = e.getRawY() - downY;
                        if (!dragging && Math.hypot(dx, dy) > slop) {
                            dragging = true;
                            main.removeCallbacks(openApp);
                        }
                        if (dragging && bubble != null && bubble.isAttachedToWindow()) {
                            lp.x = startX + Math.round(dx);
                            lp.y = startY + Math.round(dy);
                            wm.updateViewLayout(bubble, lp);
                        }
                        return true;
                    }
                    case MotionEvent.ACTION_UP:
                        main.removeCallbacks(openApp);
                        card.setScaleX(1f);
                        card.setScaleY(1f);
                        if (dragging) {
                            FloatingPlugin.prefs(FloatingService.this).edit().putInt("x", lp.x).putInt("y", lp.y).apply();
                        } else {
                            tap();
                        }
                        return true;
                    case MotionEvent.ACTION_CANCEL:
                        main.removeCallbacks(openApp);
                        card.setScaleX(1f);
                        card.setScaleY(1f);
                        return true;
                    default:
                        return false;
                }
            }
        });
    }

    /** Reads the session and progress (shared with voice counting, see TasbihState). */
    void reload() {
        // The app calls this from its plugin thread; the bubble's views may only be touched on the main thread
        // (touching them elsewhere crashed the whole app as soon as it went to the background).
        if (Looper.myLooper() != Looper.getMainLooper()) {
            main.post(this::reload);
            return;
        }
        SharedPreferences p = FloatingPlugin.prefs(this);
        items = TasbihState.items(p);
        int[] pos = TasbihState.position(p, items);
        index = pos[0];
        count = pos[1];
        if (TasbihState.soundOn(this)) TapSound.preload(this, TasbihState.tapSound(this));
        int ms = Math.max(0, p.getInt("autoMs", 0));
        if (ms > 0 && ms < 300) ms = 300;
        if (ms != autoMs) {
            autoMs = ms;
            scheduleAuto();
        }
        next.prepare();
        render();
    }

    /** The next auto tap, a full beat from now (a tap by hand also starts the beat again, as in the app). */
    private void scheduleAuto() {
        main.removeCallbacks(autoTick);
        if (autoMs > 0 && !appVisible && bubble != null) {
            // Goes on with the screen off too (the phone would otherwise sleep between taps).
            holdWake();
            // Its sounds go through one steady stream: short ones are cut off with the screen off.
            boolean sound = TasbihState.soundOn(this);
            if ((sound || NextVoice.on(this)) && LockService.instance == null) stream.start(sound ? TasbihState.tapSound(this) : null, 0, main, () -> { });
            else stream.stop();
            main.postDelayed(autoTick, autoMs);
        } else {
            stream.stop();
            releaseWake();
        }
    }

    private final TapStream stream = new TapStream();

    private android.os.PowerManager.WakeLock wake;

    private void holdWake() {
        try {
            if (wake == null) {
                android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE);
                wake = pm.newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "masbahati:bubble-auto");
                wake.setReferenceCounted(false);
            }
            // Renewed at every tap; if something goes wrong it lets go by itself.
            wake.acquire(Math.max(60_000L, autoMs * 4L));
        } catch (Exception ignored) { }
    }

    private void releaseWake() {
        try { if (wake != null && wake.isHeld()) wake.release(); } catch (Exception ignored) { }
    }

    /** Auto stops: the session is finished (as in the app). The app stops its own auto when it comes back. */
    private void stopAuto() {
        autoMs = 0;
        scheduleAuto();
        FloatingPlugin.prefs(this).edit().putInt("autoMs", 0).putBoolean("autoEnded", true).apply();
        render();
    }

    /** Puts the bubble's window on the screen once; after that it is only shown or hidden. */
    private boolean attach() {
        if (added) return true;
        try {
            wm.addView(bubble, lp);
            added = true;
            trace(this, "addView ok at " + lp.x + "," + lp.y);
        } catch (Exception e) {
            // Permission was taken away, or the phone refuses the window now.
            Log.w(TAG, "bubble: addView failed", e);
            trace(this, "addView failed: " + e);
            added = false;
        }
        return added;
    }

    private void detach() {
        if (!added) return;
        try { wm.removeViewImmediate(bubble); } catch (Exception e) { Log.w(TAG, "bubble: removeView failed", e); }
        added = false;
    }

    /** The bubble is on the screen with a size (some phones take the window and never show it). */
    private boolean showing() {
        return bubble != null && added && bubble.isAttachedToWindow() && bubble.getWidth() > 0;
    }

    /** What the bubble's window looks like now, for the trace. */
    private String state() {
        if (bubble == null) return "no bubble";
        int[] at = new int[2];
        if (bubble.isAttachedToWindow()) bubble.getLocationOnScreen(at);
        return "added=" + added + " attached=" + bubble.isAttachedToWindow() + " shown=" + bubble.isShown()
            + " size=" + bubble.getWidth() + "x" + bubble.getHeight() + " at=" + at[0] + "," + at[1]
            + " screen=" + getResources().getDisplayMetrics().widthPixels + "x" + getResources().getDisplayMetrics().heightPixels;
    }

    void setBubbleVisible(boolean visible) {
        if (bubble == null) return;
        trace(this, visible ? "show (app hidden)" : "hide (app open)");
        if (visible) {
            attach();
            bubble.setVisibility(View.VISIBLE);
            FloatingPlugin.prefs(this).edit().putBoolean("addFailed", false).apply();
            scheduleAuto();
            main.postDelayed(() -> {
                if (bubble == null || appVisible) return;
                if (showing()) { trace(this, "check: " + state()); return; }
                // The window added while the app was open was not shown (seen on Samsung): add it again now,
                // from the background, where these phones allow it.
                trace(this, "not shown, adding again: " + state());
                detach();
                attach();
                bubble.setVisibility(View.VISIBLE);
                main.postDelayed(() -> {
                    if (bubble == null || appVisible) return;
                    trace(this, "check 2: " + state());
                    if (!showing()) FloatingPlugin.prefs(this).edit().putBoolean("addFailed", true).apply();
                }, 900);
            }, 700);
        } else {
            // Hidden while the app is open (the window stays, so the phone lets it come back).
            // The app counts by itself then (its own auto), not the bubble.
            main.removeCallbacks(autoTick);
            stream.stop();
            releaseWake();
            bubble.setVisibility(View.GONE);
        }
    }

    private void render() {
        if (dhikrView == null) return;
        JSONObject it = items.optJSONObject(index);
        dhikrView.setText(it == null ? "" : it.optString("text", ""));
        int t = TasbihState.target(items, index);
        countView.setText(t > 0 ? count + " / " + t : String.valueOf(count));
        if (autoMs > 0) {
            String secs = autoMs % 1000 == 0 ? String.valueOf(autoMs / 1000)
                : String.format(java.util.Locale.ROOT, "%.1f", autoMs / 1000f);
            autoView.setText("تلقائي · كل " + secs + " ث");
            autoView.setVisibility(View.VISIBLE);
        } else {
            autoView.setVisibility(View.GONE);
        }
    }

    /** One tasbih (a tap on the bubble, or auto): the same rules, vibration and sound as in the app. */
    private void tap() {
        if (items.length() == 0) return;
        SharedPreferences p = FloatingPlugin.prefs(this);
        boolean ends = TasbihState.nextTapEndsSession(p);
        String after = TasbihState.nextTapEndsDhikr(p) ? TasbihState.sayAfter(p) : null;
        boolean big = TasbihState.tap(this);
        if (after != null && NextVoice.on(this)) next.say(after);
        reload();
        if (TasbihState.soundOn(this)) {
            if (stream.running()) stream.tap();
            else TapSound.play(this, TasbihState.tapSound(this));
        }
        if (TasbihState.vibrateOn(this)) TasbihState.buzz(this, big);
        if (LockService.instance != null) LockService.instance.refresh();
        if (autoMs > 0) {
            if (ends) stopAuto();
            else scheduleAuto();
        }
    }
}
