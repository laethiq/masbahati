package com.laeth.masbahati;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.MediaMetadata;
import android.media.VolumeProvider;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.view.KeyEvent;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * «التسبيح من شاشة القفل»: the tasbih shows on the lock screen like a music player (a media session with a
 * MediaStyle notification), so it is there without opening the app or pulling down the notifications:
 * «التالي ⏭» = +1, «السابق ⏮» = back one. On Samsung it shows where music shows (and in the Now Bar).
 * With «أزرار الصوت» on, each press of a volume button is one tasbih, also with the screen off.
 * Counts go to TasbihState (same as the bubble), and the app takes them when it comes back.
 */
public class LockService extends Service {

    static LockService instance;

    private static final String CHANNEL = "lock_tasbih";
    private static final int NOTIFICATION_ID = 7303;
    static final String ACTION_TAP = "com.laeth.masbahati.LOCK_TAP";
    static final String ACTION_UNDO = "com.laeth.masbahati.LOCK_UNDO";
    static final String ACTION_STOP = "com.laeth.masbahati.LOCK_STOP";
    private static final String CUSTOM_STOP = "stop";
    private static final String CUSTOM_TAP = "tap";
    private static final String CUSTOM_UNDO = "undo";

    private MediaSession session;
    private boolean remoteVolume;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        createChannel();
        createSession();
        applyVolumeButtons();
        updateSession();
        Notification n = build();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIFICATION_ID, n);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String a = intent == null ? null : intent.getAction();
        if (ACTION_STOP.equals(a)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_TAP.equals(a)) tapOnce();
        else if (ACTION_UNDO.equals(a)) undoOnce();
        else refresh();
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        instance = null;
        if (session != null) {
            try { session.setActive(false); session.release(); } catch (Exception ignored) { }
            session = null;
        }
        super.onDestroy();
    }

    /** New session or settings from the app. */
    void refresh() {
        applyVolumeButtons();
        update();
    }

    private void tapOnce() {
        boolean big = TasbihState.tap(this);
        if (TasbihState.vibrateOn(this)) TasbihState.buzz(this, big);
        update();
    }

    /** One back (only taps not yet taken by the app). */
    private void undoOnce() {
        SharedPreferences p = FloatingPlugin.prefs(this);
        int pending = p.getInt("pending", 0);
        if (pending <= 0) return;
        JSONArray items = TasbihState.items(p);
        int[] pos = TasbihState.position(p, items);
        int index = pos[0];
        int count = pos[1];
        if (count > 0) {
            count -= 1;
        } else {
            index = index > 0 ? index - 1 : Math.max(0, items.length() - 1);
            int t = TasbihState.target(items, index);
            count = t > 0 ? t - 1 : 0;
        }
        p.edit().putInt("index", index).putInt("count", count).putInt("pending", pending - 1).apply();
        update();
    }

    private PendingIntent openApp() {
        Intent open = new Intent(this, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(this, 10, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /**
     * The "music player": its buttons are the tasbih's own (beads = +1, ↶ = back one, ■ = stop), not ⏮ ⏭.
     * They are custom actions: Android 13+ puts the first two where ⏮ and ⏭ would be. A headset's
     * next / previous buttons still count and go back.
     */
    private void createSession() {
        try {
            session = new MediaSession(this, "masbahati-tasbih");
            session.setCallback(new MediaSession.Callback() {
                @Override public void onSkipToNext() { tapOnce(); }
                @Override public void onSkipToPrevious() { undoOnce(); }
                @Override public void onCustomAction(String action, Bundle extras) {
                    if (CUSTOM_TAP.equals(action)) tapOnce();
                    else if (CUSTOM_UNDO.equals(action)) undoOnce();
                    else if (CUSTOM_STOP.equals(action)) stopSelf();
                }
                @SuppressWarnings("deprecation")
                @Override public boolean onMediaButtonEvent(Intent i) {
                    KeyEvent k = i.getParcelableExtra(Intent.EXTRA_KEY_EVENT);
                    if (k != null && k.getAction() == KeyEvent.ACTION_DOWN) {
                        if (k.getKeyCode() == KeyEvent.KEYCODE_MEDIA_NEXT) { tapOnce(); return true; }
                        if (k.getKeyCode() == KeyEvent.KEYCODE_MEDIA_PREVIOUS) { undoOnce(); return true; }
                    }
                    return super.onMediaButtonEvent(i);
                }
            });
            session.setSessionActivity(openApp());
            session.setActive(true);
        } catch (Exception e) {
            session = null;
        }
    }

    /** «أزرار الصوت»: the volume buttons talk to this "remote" volume instead of the phone's sound. */
    private void applyVolumeButtons() {
        if (session == null) return;
        boolean on = FloatingPlugin.prefs(this).getBoolean("lockVolume", true);
        if (on == remoteVolume) return;
        try {
            if (on) {
                session.setPlaybackToRemote(new VolumeProvider(VolumeProvider.VOLUME_CONTROL_RELATIVE, 100, 50) {
                    @Override
                    public void onAdjustVolume(int direction) {
                        if (direction != 0) tapOnce();
                    }
                });
            } else {
                session.setPlaybackToLocal(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).build());
            }
            remoteVolume = on;
        } catch (Exception ignored) { }
    }

    /** What the lock-screen player shows: the dhikr as the title, the count under it. */
    private void updateSession() {
        if (session == null) return;
        SharedPreferences p = FloatingPlugin.prefs(this);
        JSONArray items = TasbihState.items(p);
        int[] pos = TasbihState.position(p, items);
        JSONObject it = items.optJSONObject(pos[0]);
        String dhikr = it == null ? "" : it.optString("text", "");
        int target = TasbihState.target(items, pos[0]);
        String countText = target > 0 ? "\u2066" + pos[1] + " / " + target + "\u2069" : String.valueOf(pos[1]); // «6 / 33» in that order on an Arabic phone
        String name = p.getString("name", "");
        try {
            session.setMetadata(new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, dhikr)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, countText)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, name)
                .build());
            session.setPlaybackState(new PlaybackState.Builder()
                .setState(PlaybackState.STATE_PLAYING, 0, 0f)
                .setActions(0)
                .addCustomAction(new PlaybackState.CustomAction.Builder(CUSTOM_UNDO, "تراجع", R.drawable.ic_tasbih_undo).build())
                .addCustomAction(new PlaybackState.CustomAction.Builder(CUSTOM_TAP, "سبّح", R.drawable.ic_stat_masbaha).build())
                .addCustomAction(new PlaybackState.CustomAction.Builder(CUSTOM_STOP, "إيقاف", R.drawable.ic_tasbih_stop).build())
                .build());
        } catch (Exception ignored) { }
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "التسبيح من شاشة القفل", NotificationManager.IMPORTANCE_DEFAULT);
        ch.setShowBadge(false);
        ch.setSound(null, null);
        ch.enableVibration(false);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }

    private PendingIntent self(String action, int code) {
        Intent i = new Intent(this, LockService.class).setAction(action);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification.Action action(int icon, String label, PendingIntent pi) {
        Notification.Action.Builder b = new Notification.Action.Builder(Icon.createWithResource(this, icon), label, pi);
        // Works on the lock screen without unlocking.
        if (Build.VERSION.SDK_INT >= 31) b.setAuthenticationRequired(false);
        return b.build();
    }

    private Notification build() {
        SharedPreferences p = FloatingPlugin.prefs(this);
        JSONArray items = TasbihState.items(p);
        int[] pos = TasbihState.position(p, items);
        JSONObject it = items.optJSONObject(pos[0]);
        String dhikr = it == null ? "" : it.optString("text", "");
        int target = TasbihState.target(items, pos[0]);
        String countText = target > 0 ? "\u2066" + pos[1] + " / " + target + "\u2069" : String.valueOf(pos[1]); // «6 / 33» in that order on an Arabic phone
        String name = p.getString("name", "");
        boolean volume = p.getBoolean("lockVolume", true);

        Notification.MediaStyle style = new Notification.MediaStyle();
        if (session != null) style.setMediaSession(session.getSessionToken());
        // Older phones show the notification's own buttons: «تراجع» and «سبّح +1» stay visible when it is small.
        style.setShowActionsInCompactView(0, 1);

        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat_masbaha)
            .setContentTitle(dhikr.length() > 60 ? dhikr.substring(0, 60) + "…" : dhikr)
            .setContentText(countText + (name.isEmpty() ? "" : "  ·  " + name) + (volume ? "  ·  أزرار الصوت = تسبيحة" : ""))
            .setContentIntent(openApp())
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setCategory(Notification.CATEGORY_TRANSPORT)
            .setStyle(style)
            .addAction(action(R.drawable.ic_tasbih_undo, "تراجع", self(ACTION_UNDO, 12)))
            .addAction(action(R.drawable.ic_stat_masbaha, "سبّح +1", self(ACTION_TAP, 11)))
            .addAction(action(R.drawable.ic_tasbih_stop, "إيقاف", self(ACTION_STOP, 13)));
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }

    private void update() {
        updateSession();
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        try { nm.notify(NOTIFICATION_ID, build()); } catch (Exception ignored) { }
    }
}
