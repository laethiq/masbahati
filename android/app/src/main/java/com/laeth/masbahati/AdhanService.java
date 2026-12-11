package com.laeth.masbahati;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

import java.io.File;

/**
 * Plays the adhan with a notification «حان الآن وقت صلاة …» and a stop button.
 * The person's chosen recording if there is one, else the phone's notification sound.
 * Phone on silent or vibrate: the notification and a vibration only, no sound.
 */
public class AdhanService extends Service {

    private static final String CHANNEL = "adhan";
    private static final int NOTIFICATION_ID = 7304;
    static final String ACTION_STOP = "com.laeth.masbahati.ADHAN_STOP";

    private MediaPlayer player;
    private PowerManager.WakeLock wakeLock;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopAll(true);
            return START_NOT_STICKY;
        }
        String title = intent == null ? null : intent.getStringExtra("title");
        String text = intent == null ? null : intent.getStringExtra("text");
        if (title == null) title = "الأذان";
        if (text == null) text = "";
        Notification n = build(title, text);
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIFICATION_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(NOTIFICATION_ID, n);
        } catch (Exception e) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            try { nm.notify(NOTIFICATION_ID, n); } catch (Exception ignored) { }
            stopSelf();
            return START_NOT_STICKY;
        }
        play();
        return START_NOT_STICKY;
    }

    private void play() {
        release();
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        boolean silent = am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL;
        if (silent) {
            vibrate();
            stopAll(false);
            return;
        }
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "masbahati:adhan");
            wakeLock.acquire(10 * 60 * 1000L);
        }
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build());
            File f = AdhanPlugin.soundFile(this);
            if (f.exists() && f.length() > 0) {
                player.setDataSource(f.getAbsolutePath());
            } else {
                Uri u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                player.setDataSource(this, u);
            }
            player.setOnCompletionListener((mp) -> stopAll(false));
            player.setOnErrorListener((mp, what, extra) -> { stopAll(false); return true; });
            player.prepare();
            player.start();
        } catch (Exception e) {
            stopAll(false);
        }
    }

    private void vibrate() {
        Vibrator v;
        if (Build.VERSION.SDK_INT >= 31) {
            VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
            v = vm == null ? null : vm.getDefaultVibrator();
        } else {
            v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        }
        if (v == null || !v.hasVibrator()) return;
        if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(new long[] {0, 400, 250, 400, 250, 700}, -1));
        else v.vibrate(1200);
    }

    private Notification build(String title, String text) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "الأذان", NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(null, null); // the adhan itself is played by this service
            ch.enableVibration(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MainActivity.class);
        open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPi = PendingIntent.getActivity(this, 20, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stopPi = PendingIntent.getService(this, 21, new Intent(this, AdhanService.class).setAction(ACTION_STOP),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat_masbaha)
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(openPi)
            .setDeleteIntent(stopPi)
            .setAutoCancel(true)
            .setCategory(Notification.CATEGORY_ALARM)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(new Notification.Action.Builder(null, "إيقاف الأذان", stopPi).build());
        return b.build();
    }

    /** Stops the sound; the notification stays (unless `dismiss`). */
    private void stopAll(boolean dismiss) {
        release();
        if (Build.VERSION.SDK_INT >= 24) stopForeground(dismiss ? STOP_FOREGROUND_REMOVE : STOP_FOREGROUND_DETACH);
        else stopForeground(dismiss);
        if (dismiss) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            try { nm.cancel(NOTIFICATION_ID); } catch (Exception ignored) { }
        }
        stopSelf();
    }

    private void release() {
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) { }
            try { player.release(); } catch (Exception ignored) { }
            player = null;
        }
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        wakeLock = null;
    }

    @Override
    public void onDestroy() {
        release();
        super.onDestroy();
    }
}
