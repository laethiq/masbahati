package com.laeth.masbahati;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import java.util.ArrayList;

/**
 * «صوتي» on the phone: keeps listening (also with the app in the background or the screen off)
 * and counts every time the current dhikr is said.
 * - App on screen: sends the count to the web app (it draws the gold text, sound, scene).
 * - App hidden / screen off: counts here (TasbihState, kept as "pending" until the app comes back).
 */
public class VoiceService extends Service {

    static VoiceService instance;

    private static final String CHANNEL = "voice";
    private static final int NOTIFICATION_ID = 7302;
    static final String ACTION_STOP = "com.laeth.masbahati.VOICE_STOP";

    private final Handler main = new Handler(Looper.getMainLooper());
    private final VoiceMatcher matcher = new VoiceMatcher();
    private SpeechRecognizer recognizer;
    private PowerManager.WakeLock wakeLock;
    private boolean stopped;
    private boolean started;
    private long listenAt;
    private int seg;
    private int errorsInRow;
    private Notification.Builder note;
    // The phone's own (on-device) recogniser answers much faster than the online one. It is tried
    // first; if it has no Arabic, or hears speech but never gives words, the online one takes over.
    private boolean onDevice;
    private boolean onDeviceHeard;
    private boolean speechInSeg;
    private int onDeviceMisses;
    // «ذكّرني بالذكر الجاي»: the next dhikr, said once.
    private NextVoice next;
    // The phone itself is speaking until then («نطق الذكر», «ذكّرني بالذكر الجاي»).
    private static volatile long ownVoiceUntil;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // «إيقاف» in the notification (never starts listening, even if the service was not running).
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopped = true;
            stopSelf();
            return START_NOT_STICKY;
        }
        if (started) return START_NOT_STICKY;
        started = true;
        onDevice = Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(this);
        if (!startInForeground()) {
            stopped = true;
            stopSelf();
            return START_NOT_STICKY;
        }
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "masbahati:voice");
            wakeLock.setReferenceCounted(false);
            wakeLock.acquire(6 * 60 * 60 * 1000L);
        }
        next = new NextVoice(this, new TapStream(), () -> { });
        next.prepare();
        listen();
        return START_NOT_STICKY;
    }

    @Override
    public void onDestroy() {
        stopped = true;
        instance = null;
        main.removeCallbacksAndMessages(null);
        if (next != null) next.release();
        if (recognizer != null) {
            try { recognizer.destroy(); } catch (Exception ignored) { }
            recognizer = null;
        }
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        super.onDestroy();
        // An update that came between the stop and now has put the notification up again: «صوتي» would look on.
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(NOTIFICATION_ID);
    }

    private boolean startInForeground() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "التسبيح بالصوت", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            ch.setSound(null, null);
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Intent stop = new Intent(this, VoiceService.class).setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 1, stop, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        note = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        note.setSmallIcon(R.drawable.ic_stat_masbaha)
            .setContentTitle("التسبيح بالصوت")
            .setContentText(TasbihState.summary(this))
            .setContentIntent(pi)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .addAction(new Notification.Action.Builder(null, "إيقاف", stopPi).build());
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                startForeground(NOTIFICATION_ID, note.build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            } else {
                startForeground(NOTIFICATION_ID, note.build());
            }
            return true;
        } catch (Exception e) {
            // No microphone permission, or started from the background: cannot listen.
            return false;
        }
    }

    private void updateNotification() {
        if (note == null) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        note.setContentText(TasbihState.summary(this));
        try { nm.notify(NOTIFICATION_ID, note.build()); } catch (Exception ignored) { }
    }

    // ---------- listening ----------

    private void listen() {
        if (stopped) return;
        if (recognizer == null) {
            try {
                recognizer = onDevice && Build.VERSION.SDK_INT >= 31
                    ? SpeechRecognizer.createOnDeviceSpeechRecognizer(this)
                    : SpeechRecognizer.createSpeechRecognizer(this);
                recognizer.setRecognitionListener(listener);
            } catch (Exception e) {
                again(3000);
                return;
            }
        }
        seg++;
        speechInSeg = false;
        listenAt = SystemClock.elapsedRealtime();
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-SA");
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 3000L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 3000L);
        if (onDevice) i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        try {
            recognizer.startListening(i);
        } catch (Exception e) {
            dropRecognizer();
            again(1000);
        }
    }

    private void again(long delay) {
        if (stopped) return;
        main.removeCallbacks(listenRunnable);
        main.postDelayed(listenRunnable, Math.max(delay, ownVoiceUntil - SystemClock.elapsedRealtime()));
    }

    /**
     * The phone starts saying something by itself (on), or has said it: what the microphone hears of it must
     * not be counted, so listening stops meanwhile. (At most half a minute, if its end is never told.)
     */
    static void ownVoice(boolean on) {
        ownVoiceUntil = SystemClock.elapsedRealtime() + (on ? 30_000 : 300);
        VoiceService v = instance;
        if (v == null) return;
        v.main.post(() -> {
            if (v.stopped || !v.started) return;
            if (v.recognizer != null) {
                try { v.recognizer.cancel(); } catch (Exception ignored) { }
            }
            v.again(0);
        });
    }

    private final Runnable listenRunnable = this::listen;

    private void dropRecognizer() {
        if (recognizer == null) return;
        try { recognizer.destroy(); } catch (Exception ignored) { }
        recognizer = null;
    }

    private final RecognitionListener listener = new RecognitionListener() {
        @Override public void onReadyForSpeech(Bundle params) { }
        @Override public void onBeginningOfSpeech() { errorsInRow = 0; speechInSeg = true; }
        @Override public void onRmsChanged(float rmsdB) { }
        @Override public void onBufferReceived(byte[] buffer) { }
        @Override public void onEndOfSpeech() { }
        @Override public void onEvent(int eventType, Bundle params) { }

        @Override
        public void onPartialResults(Bundle b) {
            heard(b);
        }

        @Override
        public void onResults(Bundle b) {
            heard(b);
            errorsInRow = 0;
            missedSpeech();
            again(60);
        }

        @Override
        public void onError(int error) {
            if (stopped) return;
            if (onDevice && (error == 12 || error == 13 || error == SpeechRecognizer.ERROR_CLIENT && !onDeviceHeard)) {
                // 12/13: no Arabic on this phone's own recogniser — use the online one from now on.
                useOnline();
                return;
            }
            if (error == SpeechRecognizer.ERROR_NO_MATCH) missedSpeech();
            switch (error) {
                case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                    stopSelf();
                    return;
                case SpeechRecognizer.ERROR_NO_MATCH:
                case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                    // Silence: just listen again (slower if the recogniser gives up at once, to spare the battery).
                    if (SystemClock.elapsedRealtime() - listenAt < 1500) {
                        errorsInRow++;
                        again(Math.min(30000L, 250L << Math.min(errorsInRow, 7)));
                    } else {
                        again(120);
                    }
                    return;
                case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                case SpeechRecognizer.ERROR_CLIENT:
                    dropRecognizer();
                    again(600);
                    return;
                default:
                    // Network, server, language… wait longer each time so the battery is spared.
                    errorsInRow++;
                    dropRecognizer();
                    again(Math.min(30000L, 1000L << Math.min(errorsInRow, 5)));
            }
        }
    };

    /** Speech was heard but no words came: three times in a row on the phone's recogniser → go online. */
    private void missedSpeech() {
        if (!onDevice || onDeviceHeard || !speechInSeg) return;
        if (++onDeviceMisses >= 3) useOnline();
    }

    private void useOnline() {
        onDevice = false;
        dropRecognizer();
        again(80);
    }

    private void heard(Bundle b) {
        if (b == null || SystemClock.elapsedRealtime() < ownVoiceUntil) return;
        ArrayList<String> texts = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        if (texts == null || texts.isEmpty() || texts.get(0) == null) return;
        if (onDevice && !texts.get(0).trim().isEmpty()) onDeviceHeard = true;
        String dhikr = TasbihState.currentText(this);
        String key = VoiceMatcher.key(dhikr);
        int n = matcher.feed(String.valueOf(seg), texts.get(0), key);
        if (n > 0) deliver(dhikr, key, n);
    }

    private void deliver(String dhikr, String key, int n) {
        FloatingPlugin plugin = FloatingPlugin.instance;
        if (FloatingService.appVisible && plugin != null && plugin.emitVoice(dhikr, n)) return;
        // The app is not on screen: count here; the app takes these taps when it comes back.
        for (int i = 0; i < n; i++) {
            // Stop when the dhikr changes (its target was reached): the rest belongs to the old one.
            if (!VoiceMatcher.key(TasbihState.currentText(this)).equals(key)) break;
            SharedPreferences p = FloatingPlugin.prefs(this);
            String after = TasbihState.nextTapEndsDhikr(p) ? TasbihState.sayAfter(p) : null;
            boolean big = TasbihState.tap(this);
            if (after != null && NextVoice.on(this)) next.say(after);
            if (TasbihState.vibrateOn(this)) TasbihState.buzz(this, big);
        }
        if (FloatingService.instance != null) FloatingService.instance.reload();
        updateNotification();
    }

    /** The app handed over new progress (called from the plugin's thread, see FloatingPlugin.sync). */
    void refresh() {
        main.post(() -> {
            if (stopped) return;
            updateNotification();
            if (next != null) next.prepare();
        });
    }
}
