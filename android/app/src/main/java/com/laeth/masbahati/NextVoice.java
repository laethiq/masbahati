package com.laeth.masbahati;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import java.io.File;
import java.nio.file.Files;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * «ذكّرني بالذكر الجاي» while the app is away (in the app: src/core/next.js): a dhikr is finished, and the next
 * one is said once, so that with the screen off the person knows where he has got to.
 * The phone's text-to-speech makes the words into sound ahead of time, and they are played in the steady
 * stream (TapStream): with the screen off, phones cut off a short sound of its own. With no Arabic voice on
 * the phone, a chime tells that the dhikr has changed.
 * Used on the main thread only.
 */
final class NextVoice {

    private static final int SR = TapStream.SR;
    /** Silence before the words: the last tap is heard out, and a speaker just waking up misses none of them. */
    private static final int LEAD = SR * 3 / 10;
    /** Words not made after this long (ms): the chime is heard in their place, and the count goes on. */
    private static final long TOO_LATE = 4000;

    private final Context ctx;
    private final TapStream stream;
    private final Runnable onEnd;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final SoundFocus focus;
    private PowerManager.WakeLock wake;

    private TextToSpeech tts;
    private int voice; // 0 = starting, 1 = ready, -1 = no Arabic voice on this phone
    private boolean restarted;
    private float rate = 1f;
    private int utterances;

    private final Map<String, String> making = new HashMap<>(); // being made into sound: utterance → words
    private String madeWords; // ready for when their turn comes
    private short[] made;
    private String wanted; // their turn has come, and they are not ready yet
    private boolean saying;
    private short[] chime;
    private boolean released;

    /** The words are said in `stream`; onEnd runs each time they have been said, with no more to come. */
    NextVoice(Context ctx, TapStream stream, Runnable onEnd) {
        this.ctx = ctx;
        this.stream = stream;
        this.onEnd = onEnd;
        focus = new SoundFocus(ctx, AudioAttributes.CONTENT_TYPE_SPEECH);
    }

    /** Whether it is turned on («نطق الذكر» already says the dhikr at every tasbih). */
    static boolean on(Context ctx) {
        SharedPreferences p = FloatingPlugin.prefs(ctx);
        return p.getBoolean("nextVoice", false) && !p.getBoolean("speak", false);
    }

    /** Words are being said, or about to be: the next tasbih of «تلقائي» waits for onEnd. */
    boolean busy() {
        return saying || wanted != null;
    }

    /** Gets ready what comes after the dhikr being counted now. */
    void prepare() {
        if (released || !on(ctx)) return;
        SharedPreferences p = FloatingPlugin.prefs(ctx);
        float r = p.getFloat("speakRate", 1f);
        if (r != rate) {
            rate = r;
            madeWords = null;
        }
        make(TasbihState.sayAfter(p));
    }

    /** Says these words, once: their dhikr begins now. */
    void say(String words) {
        if (released || words.isEmpty()) return;
        if (words.equals(madeWords)) {
            madeWords = null;
            wanted = null;
            play(made);
        } else {
            wanted = words;
            stream.waitForWords();
            main.removeCallbacks(tooLate);
            main.postDelayed(tooLate, TOO_LATE);
            make(words);
        }
        prepare();
    }

    /** The service is closing: silent at once, and for good. */
    void release() {
        released = true;
        main.removeCallbacksAndMessages(null);
        stream.hush();
        if (saying) {
            saying = false;
            VoiceService.ownVoice(false);
        }
        focus.drop();
        letSleep();
        if (tts != null) {
            try { tts.stop(); tts.shutdown(); } catch (Exception ignored) { }
            tts = null;
        }
        for (String id : making.keySet()) file(id).delete();
        making.clear();
        wanted = null;
    }

    // ---------- making the words into sound ----------

    private void make(String words) {
        if (words.isEmpty() || words.equals(madeWords) || making.containsValue(words)) return;
        if (tts == null) {
            start();
            return; // goes on from started()
        }
        if (voice == 0) return;
        if (voice < 0) {
            keep(words, null);
            return;
        }
        String id = "next_" + Integer.toHexString(hashCode()) + "_" + (++utterances); // the bubble may be making its own
        making.put(id, words);
        int r = TextToSpeech.ERROR;
        try {
            tts.setSpeechRate(rate);
            r = tts.synthesizeToFile(words, null, file(id), id);
        } catch (Exception ignored) { }
        if (r == TextToSpeech.SUCCESS) return;
        making.remove(id);
        if (restarted) {
            keep(words, null);
        } else {
            // The phone closed its speech engine meanwhile: started again, once.
            restarted = true;
            try { tts.shutdown(); } catch (Exception ignored) { }
            start();
        }
    }

    private void start() {
        voice = 0;
        tts = new TextToSpeech(ctx, (status) -> main.post(() -> started(status)));
    }

    private void started(int status) {
        if (tts == null) return;
        Locale ar = new Locale("ar");
        voice = status == TextToSpeech.SUCCESS && tts.isLanguageAvailable(ar) >= TextToSpeech.LANG_AVAILABLE ? 1 : -1;
        if (voice > 0) {
            tts.setLanguage(ar);
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { main.post(() -> finished(id, true)); }
                @Override public void onError(String id) { main.post(() -> finished(id, false)); }
                @Override public void onStop(String id, boolean interrupted) { main.post(() -> finished(id, false)); }
            });
        }
        if (wanted != null) make(wanted);
        prepare();
    }

    private void finished(String id, boolean ok) {
        String words = making.remove(id);
        File f = file(id);
        short[] sound = words != null && ok ? read(f) : null;
        f.delete();
        if (sound != null) restarted = false;
        if (words != null) keep(words, sound);
    }

    /** sound = null: these words cannot be said on this phone. */
    private void keep(String words, short[] sound) {
        if (sound == null) {
            if (chime == null) chime = TapStream.pcm(TapSound.chime());
            sound = chime;
        }
        if (words.equals(wanted)) {
            wanted = null;
            play(sound);
        } else {
            madeWords = words;
            made = sound;
        }
    }

    private File file(String id) {
        return new File(ctx.getCacheDir(), id + ".wav");
    }

    private static short[] read(File f) {
        try {
            short[] words = Wav.mono(Files.readAllBytes(f.toPath()), SR);
            if (words == null) return null;
            short[] s = new short[LEAD + words.length];
            System.arraycopy(words, 0, s, LEAD, words.length);
            return s;
        } catch (Exception e) {
            return null;
        }
    }

    // ---------- saying them ----------

    private final Runnable tooLate = () -> {
        if (wanted == null) return;
        making.values().remove(wanted);
        keep(wanted, null);
    };

    private final Runnable ended = this::ended;
    /** The words should be over by now: once they are, and what the phone still has to play. */
    private final Runnable end = new Runnable() {
        @Override
        public void run() {
            if (stream.speaking()) main.postDelayed(this, 50);
            else main.postDelayed(ended, 200);
        }
    };

    private void play(short[] sound) {
        long ms = sound.length * 1000L / SR;
        main.removeCallbacks(tooLate);
        main.removeCallbacks(end);
        main.removeCallbacks(ended);
        focus.take();
        stayAwake(ms);
        saying = true;
        VoiceService.ownVoice(true);
        stream.say(sound);
        main.postDelayed(end, ms);
    }

    private void ended() {
        saying = false;
        VoiceService.ownVoice(false);
        focus.drop();
        letSleep();
        if (!busy()) onEnd.run();
    }

    private void stayAwake(long ms) {
        try {
            if (wake == null) {
                PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "masbahati:next");
                wake.setReferenceCounted(false);
            }
            wake.acquire(ms + 5000);
        } catch (Exception ignored) { }
    }

    private void letSleep() {
        try { if (wake != null && wake.isHeld()) wake.release(); } catch (Exception ignored) { }
    }
}
