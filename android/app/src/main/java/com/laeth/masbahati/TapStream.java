package com.laeth.masbahati;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Handler;
import android.os.Process;

import java.util.Objects;

/**
 * The tasbih heard with the screen off: one steady audio stream (like a music app), silent but for the tap
 * sound at each beat of «تلقائي» and at each tap by hand. Phones keep a playing stream going with the screen
 * off, where a short sound played now and then is cut off; and many send the volume buttons to an app with the
 * screen off only while it is playing.
 * Each beat calls onBeat (on the given handler) as its sound starts, so the count follows the sound.
 * The words of «ذكّرني بالذكر الجاي» are said in it too, and the beat waits for them.
 */
final class TapStream {

    static final int SR = 44100;

    private TapMixer mixer = new TapMixer();
    private Player player;
    private String kind;
    private int ms = -1;
    private TapMixer saying; // what carries the words being said

    boolean running() {
        return player != null && player.on;
    }

    /** Plays (or goes on playing) with this tap sound (null = silent). ms = the beat, 0 = only taps by hand. */
    void start(String kind, int ms, Handler handler, Runnable onBeat) {
        boolean fresh = !running();
        if (fresh || !Objects.equals(kind, this.kind) || ms != this.ms) {
            if (fresh) mixer = new TapMixer(); // the old one may still be finishing its last sound
            mixer.set(kind == null ? new short[0] : pcm(TapSound.render(TapSound.norm(kind))), Math.round(ms * (SR / 1000f)));
            this.kind = kind;
            this.ms = ms;
        }
        if (fresh) {
            player = new Player(mixer, handler, onBeat, true);
            player.start();
        }
    }

    void tap() {
        mixer.tap();
    }

    /** Says these words once (sound at SR). With the stream not running, one runs just until they end. */
    void say(short[] words) {
        hush();
        saying = running() ? mixer : new TapMixer();
        saying.say(words);
        if (!running()) new Player(saying, null, null, false).start();
    }

    /** Whether the words are still being said: a busy phone may take longer over them than they are long. */
    boolean speaking() {
        return saying != null && saying.speaking();
    }

    /** The words come in a moment: the beat waits for them. */
    void waitForWords() {
        if (running()) mixer.waitForWords();
    }

    /** Stops the words at once. */
    void hush() {
        if (saying != null) saying.hush();
        saying = null;
    }

    /** Stops after the sound being heard (and the words being said) have finished. */
    void stop() {
        if (player != null) player.on = false;
        player = null;
    }

    static short[] pcm(float[] f) {
        short[] s = new short[f.length];
        for (int i = 0; i < f.length; i++) s[i] = (short) Math.round(Math.max(-1f, Math.min(1f, f[i])) * 32767);
        return s;
    }

    private static final class Player extends Thread {
        private static final int CHUNK = SR / 100;
        private static final int BUFFER = SR * 12 / 100; // samples: short enough that a tap is heard at once

        volatile boolean on;
        private final TapMixer mixer;
        private final Handler handler;
        private final Runnable onBeat;

        /** on = false: only plays what is already in the mixer, to its end. */
        Player(TapMixer mixer, Handler handler, Runnable onBeat, boolean on) {
            super("masbahati-sound");
            this.on = on;
            this.mixer = mixer;
            this.handler = handler;
            this.onBeat = onBeat;
        }

        @Override
        public void run() {
            Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO);
            short[] chunk = new short[CHUNK];
            AudioTrack t = null;
            int retry = 0;
            try {
                while (on) {
                    if (t == null && retry-- <= 0) {
                        t = open();
                        retry = 50;
                    }
                    int beats = mixer.fill(chunk);
                    for (int i = 0; i < beats; i++) handler.post(() -> { if (on) onBeat.run(); });
                    // Writing waits while the stream plays, so this keeps the pace by itself.
                    if (t == null || t.write(chunk, 0, CHUNK) < 0) {
                        // The sound was lost (headphones taken off, the phone's audio restarted): the count
                        // goes on at its pace, and a new stream is tried (every half second).
                        if (t != null) t.release();
                        t = null;
                        sleep(10);
                    }
                }
                // The last sound, and the words being said, are heard to their end.
                mixer.lastSounds();
                if (t == null && mixer.sounding()) t = open();
                while (t != null && mixer.sounding()) {
                    mixer.fill(chunk);
                    if (t.write(chunk, 0, CHUNK) < 0) break;
                }
                // Silence behind them, until none of them is left waiting in the phone's buffer.
                for (int left = t == null ? 0 : t.getBufferSizeInFrames(); left > 0; left -= CHUNK) {
                    mixer.fill(chunk);
                    if (t.write(chunk, 0, CHUNK) < 0) break;
                }
            } catch (Exception ignored) {
            } finally {
                on = false;
                mixer.hush(); // nothing more is heard from it (see speaking())
                if (t != null) t.release();
            }
        }

        private static AudioTrack open() {
            try {
                int min = AudioTrack.getMinBufferSize(SR, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
                AudioTrack t = new AudioTrack.Builder()
                    .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build())
                    .setAudioFormat(new AudioFormat.Builder()
                        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                        .setSampleRate(SR)
                        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                        .build())
                    .setBufferSizeInBytes(Math.max(min, BUFFER * 2))
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .build();
                t.play();
                return t;
            } catch (Exception e) {
                return null;
            }
        }
    }
}
