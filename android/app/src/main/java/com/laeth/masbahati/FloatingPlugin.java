package com.laeth.masbahati;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PermissionState;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * The floating tasbih ("المسبحة العائمة"): a small bubble over other apps.
 * The web app hands over the current session; taps made in the bubble are kept here
 * until the app comes back and calls consume().
 * Also «صوتي» (VoiceService): counting by voice, with the app hidden or the screen off too.
 */
@CapacitorPlugin(
    name = "Floating",
    permissions = { @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "microphone") }
)
public class FloatingPlugin extends Plugin {

    static final String PREFS = "masbahati_floating";
    static FloatingPlugin instance;

    @Override
    public void load() {
        instance = this;
        // A fresh start of the app: «تلقائي» is off until the app turns it on again.
        if (FloatingService.instance == null && LockService.instance == null) {
            prefs(getContext()).edit().putInt("autoMs", 0).putBoolean("lockByAuto", false).apply();
        }
    }

    /**
     * «تلقائي» turned on (autoMs > 0) or off in the app. While it is on, leaving the app or turning the
     * screen off does not stop it: the phone goes on counting by itself (handleOnPause).
     */
    @PluginMethod
    public void autoReady(PluginCall call) {
        SharedPreferences p = prefs(getContext());
        writeSettings(call);
        if (p.getInt("pending", 0) == 0) writeSession(call, false);
        p.edit().putBoolean("lockVolume", Boolean.TRUE.equals(call.getBoolean("volume", false))).apply();
        if (LockService.instance != null) LockService.instance.refresh();
        if (FloatingService.instance != null) FloatingService.instance.reload();
        // «تلقائي» goes on with the screen off: the phone should not stop it to save battery.
        if (p.getInt("autoMs", 0) > 0) askBatteryExemption();
        call.resolve();
    }

    private static boolean batteryAsked;

    /**
     * Asks once each time the app is opened (and only if not already allowed) to leave the app out of
     * battery saving, so the phone does not stop the tasbih a while after the screen goes off.
     */
    private void askBatteryExemption() {
        if (batteryAsked || Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return;
        try {
            PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
            if (pm == null || pm.isIgnoringBatteryOptimizations(getContext().getPackageName())) return;
            batteryAsked = true;
            Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName()));
            if (getActivity() != null) getActivity().startActivity(i);
            else getContext().startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception e) {
            FloatingService.trace(getContext(), "battery exemption not asked: " + e);
        }
    }

    /**
     * The screen goes off (or another app comes up) while «تلقائي» is on and nothing else counts: the
     * lock-screen player starts and counts on, with the sound and vibration, the screen off. Started here,
     * while the app is still on screen, as phones allow it then.
     */
    private void startAutoAway() {
        SharedPreferences p = prefs(getContext());
        if (p.getInt("autoMs", 0) <= 0 || FloatingService.instance != null || LockService.instance != null) return;
        p.edit().putBoolean("lockByAuto", true).putBoolean("autoEnded", false).apply();
        Intent i = new Intent(getContext(), LockService.class);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(i);
            else getContext().startService(i);
        } catch (Exception e) {
            p.edit().putBoolean("lockByAuto", false).apply();
            FloatingService.trace(getContext(), "auto with the screen off could not start: " + e);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (instance == this) instance = null;
        if (tts != null) { try { tts.shutdown(); } catch (Exception ignored) { } tts = null; }
    }

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Keeps the screen on while the app is open («إبقاء الشاشة مضاءة»). */
    @PluginMethod
    public void keepAwake(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            call.resolve();
        });
    }

    /** «مشاركة التطبيق»: the phone's share sheet with a line of text. */
    @PluginMethod
    public void share(PluginCall call) {
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/plain");
        send.putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
        Intent chooser = Intent.createChooser(send, call.getString("title", ""));
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(chooser);
        call.resolve();
    }

    @PluginMethod
    public void canDrawOverlays(PluginCall call) {
        JSObject r = new JSObject();
        r.put("value", Settings.canDrawOverlays(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getContext().getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    /** Whether the bubble could not be put on screen last time, and whether this is a Xiaomi phone. */
    @PluginMethod
    public void floatStatus(PluginCall call) {
        SharedPreferences p = prefs(getContext());
        JSObject r = new JSObject();
        r.put("addFailed", p.getBoolean("addFailed", false));
        r.put("closed", p.getBoolean("closed", true));
        r.put("xiaomi", isXiaomi());
        r.put("trace", p.getString("floatTrace", ""));
        r.put("crash", p.getString("lastCrash", ""));
        call.resolve(r);
    }

    static boolean isXiaomi() {
        String m = (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase(java.util.Locale.ROOT);
        return m.contains("xiaomi") || m.contains("redmi") || m.contains("poco");
    }

    /**
     * The app's own permission page. On Xiaomi this is «أذونات أخرى», where «عرض النوافذ المنبثقة
     * أثناء التشغيل في الخلفية» must be on for the bubble to show over other apps.
     */
    @PluginMethod
    public void openAppPermissions(PluginCall call) {
        Context ctx = getContext();
        if (isXiaomi()) {
            Intent miui = new Intent("miui.intent.action.APP_PERM_EDITOR")
                .setClassName("com.miui.securitycenter", "com.miui.permcenter.permissions.PermissionsEditorActivity")
                .putExtra("extra_pkgname", ctx.getPackageName())
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                ctx.startActivity(miui);
                call.resolve();
                return;
            } catch (Exception ignored) {
                // older or newer MIUI: fall back to the app's settings page
            }
        }
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { ctx.startActivity(i); } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void isRunning(PluginCall call) {
        JSObject r = new JSObject();
        r.put("value", FloatingService.instance != null);
        call.resolve(r);
    }

    /** Starts the bubble with this session and progress. */
    @PluginMethod
    public void show(PluginCall call) {
        if (!Settings.canDrawOverlays(getContext())) {
            call.reject("no-permission");
            return;
        }
        writeSession(call, true);
        writeSettings(call);
        prefs(getContext()).edit().putBoolean("closed", false).putBoolean("autoEnded", false).remove("floatTrace").remove("lastCrash").apply();
        FloatingService.trace(getContext(), "button: running=" + (FloatingService.instance != null));
        if (FloatingService.instance != null) {
            FloatingService.instance.reload();
        } else {
            Intent i = new Intent(getContext(), FloatingService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(i);
            else getContext().startService(i);
        }
        call.resolve();
    }

    /** Gives the bubble and voice the app's latest progress (ignored while their taps are still waiting). */
    @PluginMethod
    public void sync(PluginCall call) {
        // Written even with nothing running yet: the counting that starts when the screen goes off
        // (handleOnPause) may come up a moment before or after this, and must count from here.
        // Sound and auto always follow the app; the progress only when no taps are waiting.
        writeSettings(call);
        if (prefs(getContext()).getInt("pending", 0) == 0) {
            writeSession(call, false);
            if (VoiceService.instance != null) VoiceService.instance.refresh();
        }
        if (FloatingService.instance != null) FloatingService.instance.reload();
        if (LockService.instance != null) LockService.instance.refresh();
        call.resolve();
    }

    // ---------- «صوتي» ----------

    @PluginMethod
    public void voiceStart(PluginCall call) {
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("unavailable");
            return;
        }
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "micPermission");
            return;
        }
        startVoiceService(call);
    }

    @PermissionCallback
    private void micPermission(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) startVoiceService(call);
        else call.reject("denied");
    }

    private void startVoiceService(PluginCall call) {
        if (prefs(getContext()).getInt("pending", 0) == 0) writeSession(call, false);
        if (VoiceService.instance == null) {
            Intent i = new Intent(getContext(), VoiceService.class);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(i);
                else getContext().startService(i);
            } catch (Exception e) {
                call.reject("unavailable");
                return;
            }
        } else {
            VoiceService.instance.refresh();
        }
        call.resolve();
    }

    @PluginMethod
    public void voiceStop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), VoiceService.class));
        call.resolve();
    }

    @PluginMethod
    public void voiceRunning(PluginCall call) {
        JSObject r = new JSObject();
        r.put("value", VoiceService.instance != null);
        call.resolve(r);
    }

    /** Hands what was heard to the app while it is on screen. False when nobody is listening. */
    boolean emitVoice(String dhikr, int taps) {
        if (!hasListeners("voice")) return false;
        JSObject ev = new JSObject();
        ev.put("text", dhikr);
        ev.put("taps", taps);
        notifyListeners("voice", ev);
        return true;
    }

    // ---------- «شاشة القفل» ----------

    @PluginMethod
    public void lockStart(PluginCall call) {
        SharedPreferences p = prefs(getContext());
        // Taps still waiting for the app are ahead of the app's progress: keep counting from them.
        if (p.getInt("pending", 0) == 0) writeSession(call, false);
        // Sound, vibration, «نطق الذكر» and the auto pace go on with the screen locked.
        writeSettings(call);
        p.edit().putBoolean("lockVolume", Boolean.TRUE.equals(call.getBoolean("volume", false))).putBoolean("autoEnded", false).apply();
        if (LockService.instance != null) {
            LockService.instance.refresh();
        } else {
            Intent i = new Intent(getContext(), LockService.class);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(i);
                else getContext().startService(i);
            } catch (Exception e) {
                call.reject("failed");
                return;
            }
        }
        askBatteryExemption();
        call.resolve();
    }

    @PluginMethod
    public void lockStop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), LockService.class));
        call.resolve();
    }

    @PluginMethod
    public void lockRunning(PluginCall call) {
        JSObject r = new JSObject();
        r.put("value", LockService.instance != null);
        call.resolve(r);
    }

    // ---------- «نطق الذكر» (the phone's text-to-speech) ----------

    private TextToSpeech tts;
    private int ttsStatus = 0; // 0 = starting, 1 = ready, -1 = failed
    private final Map<String, PluginCall> speaking = new HashMap<>();
    private PluginCall waitingForTts;
    private int utterances;

    private void ensureTts(Runnable then) {
        if (tts != null && ttsStatus == 1) { then.run(); return; }
        if (tts != null && ttsStatus == 0) { new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> ensureTts(then), 150); return; }
        ttsStatus = 0;
        tts = new TextToSpeech(getContext(), (status) -> {
            ttsStatus = status == TextToSpeech.SUCCESS ? 1 : -1;
            if (ttsStatus == 1) {
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { }
                    @Override public void onDone(String id) { finish(id, null); }
                    @Override public void onError(String id) { finish(id, "error"); }
                    @Override public void onStop(String id, boolean interrupted) { finish(id, null); }
                });
            }
            then.run();
        });
    }

    private void finish(String id, String err) {
        PluginCall c;
        synchronized (speaking) { c = speaking.remove(id); }
        if (c == null) return;
        if (err == null) c.resolve(); else c.reject(err);
    }

    /** 1 = Arabic voice ready, 0 = needs the Arabic voice data, -1 = no speech engine. */
    private int arabicState() {
        if (ttsStatus != 1) return -1;
        int r = tts.isLanguageAvailable(new Locale("ar"));
        if (r == TextToSpeech.LANG_MISSING_DATA) return 0;
        if (r == TextToSpeech.LANG_NOT_SUPPORTED) return 0;
        return 1;
    }

    @PluginMethod
    public void speechStatus(PluginCall call) {
        ensureTts(() -> {
            JSObject r = new JSObject();
            r.put("state", arabicState());
            call.resolve(r);
        });
    }

    @PluginMethod(returnType = PluginMethod.RETURN_PROMISE)
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        Double rate = call.getDouble("rate", 1.0);
        ensureTts(() -> {
            if (arabicState() != 1) { call.reject("no-arabic"); return; }
            tts.setLanguage(new Locale("ar"));
            tts.setSpeechRate(rate == null ? 1f : rate.floatValue());
            String id = "u" + (++utterances);
            synchronized (speaking) { speaking.put(id, call); }
            int ok = tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id);
            if (ok != TextToSpeech.SUCCESS) finish(id, "error");
        });
    }

    @PluginMethod
    public void stopSpeak(PluginCall call) {
        if (tts != null) tts.stop();
        call.resolve();
    }

    /** The phone's speech settings (to download the Arabic voice). */
    @PluginMethod
    public void openSpeechSettings(PluginCall call) {
        Intent i = new Intent("com.android.settings.TTS_SETTINGS");
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
        } catch (Exception e) {
            Intent install = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
            install.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { getContext().startActivity(install); } catch (Exception ignored) { }
        }
        call.resolve();
    }

    @PluginMethod
    public void hide(PluginCall call) {
        prefs(getContext()).edit().putBoolean("closed", true).apply();
        getContext().stopService(new Intent(getContext(), FloatingService.class));
        call.resolve();
    }

    /** The app has shown the last crash; forget it. */
    @PluginMethod
    public void floatClear(PluginCall call) {
        prefs(getContext()).edit().remove("lastCrash").apply();
        call.resolve();
    }

    /** Returns the taps made in the bubble since last time, and for which session. */
    @PluginMethod
    public void consume(PluginCall call) {
        SharedPreferences p = prefs(getContext());
        JSObject r = new JSObject();
        r.put("taps", p.getInt("pending", 0));
        r.put("sessionId", p.getString("sessionId", ""));
        r.put("running", FloatingService.instance != null);
        r.put("lock", LockService.instance != null);
        // The bubble finished the session while counting by itself: the app stops its own auto too.
        r.put("autoEnded", p.getBoolean("autoEnded", false));
        p.edit().putInt("pending", 0).putBoolean("autoEnded", false).apply();
        call.resolve(r);
    }

    /** The app's sound, tap sound, vibration and auto pace, for the bubble (only the ones the call has). */
    private void writeSettings(PluginCall call) {
        SharedPreferences.Editor e = prefs(getContext()).edit();
        JSObject d = call.getData();
        if (d.has("vibrate")) e.putBoolean("vibrate", Boolean.TRUE.equals(call.getBoolean("vibrate", true)));
        if (d.has("sound")) e.putBoolean("sound", Boolean.TRUE.equals(call.getBoolean("sound", false)));
        if (d.has("tapSound")) e.putString("tapSound", call.getString("tapSound", "wood"));
        if (d.has("autoMs")) {
            Integer ms = call.getInt("autoMs", 0);
            e.putInt("autoMs", ms == null ? 0 : Math.max(0, ms));
        }
        if (d.has("speak")) e.putBoolean("speak", Boolean.TRUE.equals(call.getBoolean("speak", false)));
        if (d.has("speakRate")) e.putFloat("speakRate", (float) d.optDouble("speakRate", 1.0));
        e.apply();
    }

    private void writeSession(PluginCall call, boolean resetPending) {
        JSArray items = call.getArray("items", new JSArray());
        Integer index = call.getInt("index", 0);
        Integer count = call.getInt("count", 0);
        SharedPreferences.Editor e = prefs(getContext()).edit()
            .putString("sessionId", call.getString("sessionId", ""))
            .putString("name", call.getString("sessionName", ""))
            .putString("items", items.toString())
            .putInt("index", index == null ? 0 : index)
            .putInt("count", count == null ? 0 : count)
            .putBoolean("vibrate", Boolean.TRUE.equals(call.getBoolean("vibrate", true)));
        if (resetPending) e.putInt("pending", 0);
        e.apply();
    }

    @Override
    protected void handleOnResume() {
        FloatingService.appVisible = true;
        if (FloatingService.instance != null) FloatingService.instance.setBubbleVisible(false);
        if (LockService.instance != null) LockService.instance.appShown(true);
        // The app is back: the counting it started by itself when the screen went off stops; the app goes on.
        SharedPreferences p = prefs(getContext());
        if (p.getBoolean("lockByAuto", false)) {
            p.edit().putBoolean("lockByAuto", false).apply();
            getContext().stopService(new Intent(getContext(), LockService.class));
        }
    }

    @Override
    protected void handleOnPause() {
        FloatingService.appVisible = false;
        startAutoAway();
        if (LockService.instance != null) LockService.instance.appShown(false);
        if (FloatingService.instance != null) FloatingService.instance.setBubbleVisible(true);
        else if (!prefs(getContext()).getBoolean("closed", true)) FloatingService.trace(getContext(), "app hidden, bubble service not running");
    }
}
