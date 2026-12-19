package com.laeth.masbahati;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Handler;

/**
 * «تلقائي» with the screen off, heard: one steady audio stream (like a metronome or a music app) that
 * carries the chosen tap sound once every beat, with silence between. Phones keep a playing stream going
 * with the screen off, where a short sound played now and then from the background can be cut off.
 * Each beat calls onBeat (on the given handler) as its sound starts, so the count follows the sound.
 */
final class Metronome {

    private static final int SR = 44100;

    private Thread thread;
    private volatile boolean running;
    private AudioTrack track;
    private String kind;
    private int ms;

    boolean running() {
        return running;
    }

    /** Already playing this sound at this pace. */
    boolean playing(String kind, int ms) {
        return running && ms == this.ms && kind.equals(this.kind);
    }

    /** Playing silence only (see startSilent). */
    boolean silent() {
        return running && kind == null;
    }

    /**
     * A steady stream of silence, nothing heard. While it plays the phone treats the app as playing sound:
     * it does not put it to sleep with the screen off, the volume buttons keep coming to its media session,
     * and a tap sound played over it is heard in full.
     */
    void startSilent() {
        stop();
        kind = null;
        ms = 0;
        if (!open()) return;
        running = true;
        final AudioTrack t = track;
        final short[] silence = new short[SR / 10];
        thread = new Thread(() -> {
            while (running) {
                if (t.write(silence, 0, silence.length) < 0) break;
            }
        }, "masbahati-silence");
        thread.start();
    }

    private boolean open() {
        int min = AudioTrack.getMinBufferSize(SR, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
        try {
            track = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build())
                .setAudioFormat(new AudioFormat.Builder()
                    .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                    .setSampleRate(SR)
                    .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                    .build())
                .setBufferSizeInBytes(Math.max(min, SR / 5) * 2)
                .setTransferMode(AudioTrack.MODE_STREAM)
                .build();
            track.play();
            return true;
        } catch (Exception e) {
            if (track != null) { try { track.release(); } catch (Exception ignored) { } }
            track = null;
            return false;
        }
    }

    void start(String kind, int ms, Handler handler, Runnable onBeat) {
        stop();
        this.kind = kind;
        this.ms = ms;
        float[] f = TapSound.render(TapSound.norm(kind));
        short[] click = new short[f.length];
        for (int i = 0; i < f.length; i++) click[i] = (short) Math.round(Math.max(-1f, Math.min(1f, f[i])) * 32767);
        int beat = Math.max(click.length + SR / 50, Math.round(ms * (SR / 1000f)));
        short[] silence = new short[beat - click.length];

        if (!open()) return;
        running = true;
        final AudioTrack t = track;
        thread = new Thread(() -> {
            while (running) {
                // The sound of this beat goes in, then the count; then silence until the next beat
                // (writing waits while the stream plays, so this keeps the pace by itself).
                if (t.write(click, 0, click.length) < 0) break;
                if (!running) break;
                handler.post(onBeat);
                if (t.write(silence, 0, silence.length) < 0) break;
            }
        }, "masbahati-metronome");
        thread.start();
    }

    void stop() {
        running = false;
        AudioTrack t = track;
        track = null;
        if (t != null) {
            try { t.pause(); t.flush(); } catch (Exception ignored) { }
            try { t.release(); } catch (Exception ignored) { }
        }
        if (thread != null) {
            thread.interrupt();
            thread = null;
        }
    }
}
