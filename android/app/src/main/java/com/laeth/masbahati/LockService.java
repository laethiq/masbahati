package com.laeth.masbahati;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.MediaMetadata;
import android.media.VolumeProvider;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.tts.TextToSpeech;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextDirectionHeuristics;
import android.text.TextPaint;
import android.view.KeyEvent;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Locale;

/**
 * «التسبيح من شاشة القفل»: the tasbih shows on the lock screen like a music player (a media session with a
 * MediaStyle notification), so it is there without opening the app or pulling down the notifications.
 * Its big picture is the whole dhikr written out (read at ease, not a line running past); the beads button
 * counts one, ■ stops. With «أزرار الصوت» on, each press of a volume button is one tasbih, also with the
 * screen off. When the app was counting by itself («تلقائي»), it goes on here with the screen locked,
 * with the app's sound, vibration, «نطق الذكر» and «ذكّرني بالذكر الجاي» as the person set them.
 * «بالخلفية» in the app starts it together with auto; it then goes away when the session is finished.
 * Counts go to TasbihState (same as the bubble), and the app takes them when it comes back.
 */
public class LockService extends Service {

    static LockService instance;
    /** Asked to start, and not up yet. */
    static volatile boolean starting;

    private static final String CHANNEL = "lock_tasbih";
    private static final int NOTIFICATION_ID = 7303;
    static final String ACTION_TAP = "com.laeth.masbahati.LOCK_TAP";
    static final String ACTION_STOP = "com.laeth.masbahati.LOCK_STOP";
    private static final String CUSTOM_STOP = "stop";
    private static final String CUSTOM_TAP = "tap";

    private final Handler main = new Handler(Looper.getMainLooper());
    private MediaSession session;
    private boolean remoteVolume;

    // The big picture: drawn again only when the dhikr changes.
    private String artText;
    private Bitmap art;

    // «تلقائي» with the screen locked (0 = off). A partial wake lock keeps it going with the screen off.
    private int autoMs;
    private PowerManager.WakeLock wake;
    private final Runnable autoTick = new Runnable() {
        @Override
        public void run() {
            if (autoMs <= 0 || FloatingService.appVisible) return;
            // «نطق الذكر»: the next one waits until this one has been said (as in the app).
            if (speakOn() && tts != null && tts.isSpeaking()) {
                main.postDelayed(this, 150);
                return;
            }
            tapOnce(true);
        }
    };

    // One steady stream carries every tap sound while the app is away (the screen off cuts short sounds),
    // and with «أزرار الصوت» it also keeps the buttons coming here with the screen off. In auto with the
    // sound on, each beat of it counts.
    private final TapStream stream = new TapStream();
    private final Runnable beat = () -> {
        if (autoMs > 0 && !FloatingService.appVisible) tapOnce(false);
    };

    // Left alone for long with nothing counted: the silent stream rests, so it does not use up the battery.
    private static final long REST_AFTER = 30 * 60_000L;
    private boolean resting;
    private final Runnable rest = () -> {
        if (autoMs > 0) return;
        resting = true;
        scheduleAuto();
    };

    // «نطق الذكر»
    private TextToSpeech tts;
    private boolean ttsOk;

    // «ذكّرني بالذكر الجاي»: the next dhikr, said once.
    private NextVoice next;
    // «بالخلفية»: the session is finished, and the player goes away once the last words have been said.
    private boolean leaving;
    private final Runnable leave = new Runnable() {
        @Override
        public void run() {
            if (!leaving) return;
            if (next.busy() || (tts != null && tts.isSpeaking())) main.postDelayed(this, 200);
            else stopSelf();
        }
    };
    private SoundFocus focus;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        starting = false;
        focus = new SoundFocus(this, AudioAttributes.CONTENT_TYPE_MUSIC);
        next = new NextVoice(this, stream, () -> { });
        createChannel();
        createSession();
        applyVolumeButtons();
        updateSession();
        Notification n = build();
        // It plays sound (the auto tasbih heard with the screen off), so it is also a media-playback service.
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIFICATION_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE | ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else if (Build.VERSION.SDK_INT >= 29) {
            startForeground(NOTIFICATION_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(NOTIFICATION_ID, n);
        }
        awake();
        // Ready before the first tap, or that one would not be heard.
        if (TasbihState.soundOn(this)) TapSound.preload(this, TasbihState.tapSound(this));
        applyAuto();
        keepSound();
        next.prepare();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String a = intent == null ? null : intent.getAction();
        if (ACTION_STOP.equals(a)) {
            stopByHand();
            return START_NOT_STICKY;
        }
        if (ACTION_TAP.equals(a)) tapOnce(true);
        else refresh();
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        if (instance == this) instance = null;
        main.removeCallbacksAndMessages(null);
        next.release();
        stopSound();
        releaseWake();
        if (tts != null) {
            try { tts.stop(); tts.shutdown(); } catch (Exception ignored) { }
            tts = null;
        }
        if (FloatingService.instance == null) TapSound.release();
        if (session != null) {
            try { session.setActive(false); session.release(); } catch (Exception ignored) { }
            session = null;
        }
        super.onDestroy();
        // An update that came between the stop and now has put the player up again, with nothing behind it.
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(NOTIFICATION_ID);
    }

    /** New session or settings from the app (called from the plugin's thread too). */
    void refresh() {
        if (Looper.myLooper() != Looper.getMainLooper()) {
            main.post(this::refresh);
            return;
        }
        if (instance != this) return; // stopped meanwhile
        applyVolumeButtons();
        applyAuto();
        keepSound();
        next.prepare();
        update();
    }

    /** The app came to the front (it counts by itself then) or went away (auto goes on here). */
    void appShown(boolean visible) {
        main.post(() -> {
            if (instance != this) return; // stopped meanwhile
            awake();
            scheduleAuto();
        });
    }

    /** One tasbih by hand: the beads button, a volume button, a headset. */
    private void tapOnce() {
        tapOnce(true);
    }

    /** One tasbih. sound = play the tap sound here (false when the steady stream already carries it). */
    private void tapOnce(boolean sound) {
        SharedPreferences p = FloatingPlugin.prefs(this);
        if (TasbihState.items(p).length() == 0) return;
        String said = TasbihState.currentText(this);
        boolean ends = TasbihState.nextTapEndsSession(p);
        String after = TasbihState.nextTapEndsDhikr(p) ? TasbihState.sayAfter(p) : null;
        boolean big = TasbihState.tap(this);
        awake();
        if (sound) {
            keepSound();
            if (stream.running()) stream.tap(); // silent with «الصوت» off, and starts the beat again
            else if (TasbihState.soundOn(this)) TapSound.play(this, TasbihState.tapSound(this));
        }
        if (TasbihState.vibrateOn(this)) TasbihState.buzz(this, big);
        if (speakOn()) speak(said);
        else if (after != null && NextVoice.on(this)) next.say(after);
        if (FloatingService.instance != null) FloatingService.instance.reload();
        update();
        if (autoMs > 0) {
            if (ends) stopAuto();
            else scheduleAuto();
        }
    }

    // ---------- «تلقائي» with the screen locked ----------

    private void applyAuto() {
        int ms = Math.max(0, FloatingPlugin.prefs(this).getInt("autoMs", 0));
        if (ms > 0 && ms < 300) ms = 300;
        if (ms == autoMs) return;
        autoMs = ms;
        if (autoMs > 0) leaving = false;
        if (autoMs > 0 && speakOn()) ensureTts();
        scheduleAuto();
    }

    /**
     * The next auto tap. The steady stream keeps the beat and counts when it is playing anyway (see
     * streamCounts); otherwise a timer does, a full beat from now (a tap by hand starts the beat again, as in the app).
     */
    private void scheduleAuto() {
        main.removeCallbacks(autoTick);
        keepSound();
        if (autoMs > 0 && !FloatingService.appVisible && !streamCounts()) main.postDelayed(autoTick, autoMs);
    }

    /**
     * The steady stream keeps the beat of auto: for the tap sound, and (silent if that is off) for the next
     * dhikr to be heard. Not when the dhikr is spoken at every tasbih: that takes its own time.
     */
    private boolean streamCounts() {
        return autoMs > 0 && !speakOn() && (TasbihState.soundOn(this) || NextVoice.on(this));
    }

    /**
     * The steady stream and the wake lock, on only while they are needed: the app away, and either auto
     * counting or the volume buttons waiting for a press.
     */
    private void keepSound() {
        boolean away = !FloatingService.appVisible;
        boolean buttons = remoteVolume && !resting;
        boolean sound = TasbihState.soundOn(this);
        if (away && (buttons || streamCounts() || (autoMs > 0 && sound))) {
            // Other sound gets quieter only for auto's own sound, not for the silent wait for a button.
            if (streamCounts() && sound) focus.take();
            else focus.drop();
            stream.start(sound ? TasbihState.tapSound(this) : null, streamCounts() ? autoMs : 0, main, beat);
        } else {
            stopSound();
        }
        if (away && (buttons || autoMs > 0)) holdWake();
        else releaseWake();
    }

    /** Something happened (a tasbih, the app opened or left): the rest is counted again from now. */
    private void awake() {
        resting = false;
        main.removeCallbacks(rest);
        if (remoteVolume) main.postDelayed(rest, REST_AFTER);
    }

    /** The session is finished: auto stops (as in the app), and the app stops its own when it comes back. */
    private void stopAuto() {
        autoMs = 0;
        scheduleAuto();
        SharedPreferences p = FloatingPlugin.prefs(this);
        p.edit().putInt("autoMs", 0).putBoolean("autoEnded", true).apply();
        if (p.getBoolean("lockOnce", false)) {
            leaving = true;
            holdWake();
            main.postDelayed(leave, 600); // the last words have begun by then
        }
    }

    /** ✕ was pressed: auto stops with the player, in the app too (at once, or when it is back). */
    private void stopByHand() {
        SharedPreferences.Editor e = FloatingPlugin.prefs(this).edit().putInt("autoMs", 0);
        if (!FloatingService.appVisible) e.putBoolean("autoEnded", true);
        else if (FloatingPlugin.instance != null) FloatingPlugin.instance.emitLockStopped();
        e.apply();
        if (FloatingService.instance != null) FloatingService.instance.reload();
        stopSelf();
    }

    private void holdWake() {
        try {
            if (wake == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "masbahati:auto");
                wake.setReferenceCounted(false);
            }
            // Renewed at every tap; if something goes wrong it lets go by itself.
            wake.acquire(autoMs > 0 ? Math.max(60_000L, autoMs * 4L) : REST_AFTER + 60_000L);
        } catch (Exception ignored) { }
    }

    private void releaseWake() {
        try { if (wake != null && wake.isHeld()) wake.release(); } catch (Exception ignored) { }
    }

    private void stopSound() {
        stream.stop();
        focus.drop();
    }

    // ---------- «نطق الذكر» ----------

    private boolean speakOn() {
        return FloatingPlugin.prefs(this).getBoolean("speak", false);
    }

    private void ensureTts() {
        if (tts != null) return;
        tts = new TextToSpeech(this, (status) -> {
            if (status != TextToSpeech.SUCCESS || tts == null) return;
            Locale ar = new Locale("ar");
            ttsOk = tts.isLanguageAvailable(ar) >= TextToSpeech.LANG_AVAILABLE;
            if (ttsOk) tts.setLanguage(ar);
        });
        tts.setAudioAttributes(new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build());
    }

    private void speak(String text) {
        ensureTts();
        if (!ttsOk || text == null || text.isEmpty()) return;
        try {
            tts.setSpeechRate(FloatingPlugin.prefs(this).getFloat("speakRate", 1f));
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "tasbih");
        } catch (Exception ignored) { }
    }

    // ---------- the player ----------

    private PendingIntent openApp() {
        Intent open = new Intent(this, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(this, 10, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /**
     * The "music player": its buttons are the tasbih's own (beads = +1, ■ = stop), not ⏮ ⏭. They are
     * custom actions: Android 13+ puts them where ⏮ and ⏭ would be. A headset's next button counts too.
     */
    private void createSession() {
        try {
            session = new MediaSession(this, "masbahati-tasbih");
            session.setCallback(new MediaSession.Callback() {
                @Override public void onSkipToNext() { tapOnce(); }
                @Override public void onCustomAction(String action, Bundle extras) {
                    if (CUSTOM_TAP.equals(action)) tapOnce();
                    else if (CUSTOM_STOP.equals(action)) stopByHand();
                }
                @SuppressWarnings("deprecation")
                @Override public boolean onMediaButtonEvent(Intent i) {
                    KeyEvent k = i.getParcelableExtra(Intent.EXTRA_KEY_EVENT);
                    if (k != null && k.getAction() == KeyEvent.ACTION_DOWN && k.getKeyCode() == KeyEvent.KEYCODE_MEDIA_NEXT) {
                        tapOnce();
                        return true;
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
        boolean on = FloatingPlugin.prefs(this).getBoolean("lockVolume", false);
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

    /**
     * What the lock-screen player shows: the big picture is the whole dhikr, written out; under it the
     * session's name and the count (short, so nothing runs past).
     */
    private void updateSession() {
        if (session == null) return;
        SharedPreferences p = FloatingPlugin.prefs(this);
        JSONArray items = TasbihState.items(p);
        int[] pos = TasbihState.position(p, items);
        JSONObject it = items.optJSONObject(pos[0]);
        String dhikr = it == null ? "" : it.optString("text", "");
        int target = TasbihState.target(items, pos[0]);
        String countText = target > 0 ? "⁦" + pos[1] + " / " + target + "⁩" : String.valueOf(pos[1]); // «6 / 33» in that order on an Arabic phone
        String name = p.getString("name", "");
        try {
            session.setMetadata(new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, name.isEmpty() ? "مسبحتي" : name)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, countText)
                .putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art(dhikr))
                .build());
            session.setPlaybackState(new PlaybackState.Builder()
                .setState(PlaybackState.STATE_PLAYING, 0, 0f)
                .setActions(0)
                .addCustomAction(new PlaybackState.CustomAction.Builder(CUSTOM_TAP, "سبّح", R.drawable.ic_stat_masbaha).build())
                .addCustomAction(new PlaybackState.CustomAction.Builder(CUSTOM_STOP, "إيقاف", R.drawable.ic_tasbih_stop).build())
                .build());
        } catch (Exception ignored) { }
    }

    /**
     * The whole dhikr on a calm dark-green square, as large as fits, in several lines. The lower part is
     * left plain: phones write the name and the count over it.
     */
    private Bitmap art(String dhikr) {
        if (art != null && dhikr.equals(artText)) return art;
        final int s = 720;
        Bitmap b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        Paint bg = new Paint();
        bg.setShader(new LinearGradient(0, 0, 0, s, Color.parseColor("#26392d"), Color.parseColor("#0d140f"), Shader.TileMode.CLAMP));
        c.drawRect(0, 0, s, s, bg);
        Paint frame = new Paint(Paint.ANTI_ALIAS_FLAG);
        frame.setStyle(Paint.Style.STROKE);
        frame.setStrokeWidth(3);
        frame.setColor(Color.parseColor("#55E9C46A"));
        c.drawRoundRect(new RectF(26, 26, s - 26, s - 26), 40, 40, frame);

        TextPaint tp = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        tp.setColor(Color.parseColor("#F6EEDC"));
        tp.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD));
        int width = s - 130;
        int boxTop = 70;
        int boxH = 400; // the upper part; the rest is left for the name and the count
        StaticLayout layout = null;
        for (float size = 66; size >= 22; size -= 2) {
            tp.setTextSize(size);
            layout = StaticLayout.Builder.obtain(dhikr, 0, dhikr.length(), tp, width)
                .setAlignment(Layout.Alignment.ALIGN_CENTER)
                .setTextDirection(TextDirectionHeuristics.RTL)
                .setLineSpacing(0, 1.18f)
                .build();
            if (layout.getHeight() <= boxH) break;
        }
        if (layout != null) {
            c.save();
            c.translate((s - width) / 2f, boxTop + Math.max(0, (boxH - layout.getHeight()) / 2f));
            layout.draw(c);
            c.restore();
        }
        art = b;
        artText = dhikr;
        return b;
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
        String countText = target > 0 ? "⁦" + pos[1] + " / " + target + "⁩" : String.valueOf(pos[1]); // «6 / 33» in that order on an Arabic phone
        String name = p.getString("name", "");
        boolean volume = p.getBoolean("lockVolume", false);

        Notification.MediaStyle style = new Notification.MediaStyle();
        if (session != null) style.setMediaSession(session.getSessionToken());
        // Older phones show the notification's own buttons: «سبّح +1» and «إيقاف» stay visible when it is small.
        style.setShowActionsInCompactView(0, 1);

        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat_masbaha)
            .setLargeIcon(art(dhikr))
            .setContentTitle(dhikr)
            .setContentText(countText + (name.isEmpty() ? "" : "  ·  " + name) + (volume ? "  ·  أزرار الصوت = تسبيحة" : ""))
            .setContentIntent(openApp())
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setCategory(Notification.CATEGORY_TRANSPORT)
            .setStyle(style)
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
