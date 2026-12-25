package com.laeth.masbahati;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.SoundPool;

import java.io.File;
import java.io.FileOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Random;
import java.util.Set;

/**
 * The app's tap sounds (src/audio/sounds.js) made again here for the floating bubble, from the same
 * recipes: wooden bead, heavy wood, wood and a drop, water drop, counter click, soft note. Each is drawn
 * once into a short WAV in the cache and played with SoundPool (quick, and taps may overlap).
 */
final class TapSound {

    private static final int SR = 44100;
    private static SoundPool pool;
    private static final Map<String, Integer> ids = new HashMap<>();
    private static final Set<Integer> loaded = new HashSet<>();

    private TapSound() {}

    /** Gets the sound ready, so the first tap is heard. */
    static synchronized void preload(Context ctx, String kind) {
        id(ctx, norm(kind));
    }

    static synchronized void play(Context ctx, String kind) {
        Integer id = id(ctx, norm(kind));
        if (id != null && loaded.contains(id)) pool.play(id, 1f, 1f, 1, 0, 1f);
    }

    static synchronized void release() {
        if (pool != null) pool.release();
        pool = null;
        ids.clear();
        loaded.clear();
    }

    static String norm(String kind) {
        if (kind == null) return "wood";
        switch (kind) {
            case "wood2": case "woodwater": case "drop": case "click": case "soft": return kind;
            default: return "wood";
        }
    }

    private static Integer id(Context ctx, String kind) {
        if (pool == null) {
            pool = new SoundPool.Builder()
                .setMaxStreams(4)
                .setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build())
                .build();
            pool.setOnLoadCompleteListener((p, sampleId, status) -> {
                if (status == 0) synchronized (TapSound.class) { loaded.add(sampleId); }
            });
        }
        Integer id = ids.get(kind);
        if (id != null) return id;
        try {
            File f = new File(ctx.getCacheDir(), "tap_" + kind + "_v1.wav");
            if (!f.exists()) writeWav(f, render(kind));
            id = pool.load(f.getPath(), 1);
            ids.put(kind, id);
            return id;
        } catch (Exception e) {
            return null;
        }
    }

    // ---------- the sounds (as in sounds.js) ----------

    static float[] render(String kind) {
        float[] b = new float[(int) (SR * 0.6)];
        Random rnd = new Random(7);
        switch (kind) {
            case "wood2": wood(b, 0, 0.74, 1, 1.15, rnd); break; // heavier wood: lower and fuller
            case "woodwater": wood(b, 0, 1, 1, 0.85, rnd); drop(b, 0.012, 0.7, 0.85); break;
            case "drop": drop(b, 0, 1.4, 1.1); break;
            case "click": click(b, 0.8, rnd); break;
            case "soft": soft(b, 0.9); break;
            default: wood(b, 0, 1, 1, 1.05, rnd);
        }
        int end = b.length;
        while (end > SR / 50 && Math.abs(b[end - 1]) < 1e-4f) end--;
        return Arrays.copyOf(b, end);
    }

    /** WebAudio's env(): up to peak in `attack`, then down to almost nothing over `release` (both exponential). */
    private static double env(double t, double peak, double attack, double release) {
        if (t < 0) return 0;
        if (t < attack) return 0.0001 * Math.pow(peak / 0.0001, t / attack);
        double r = t - attack;
        return r < release ? peak * Math.pow(0.0001 / peak, r / release) : 0;
    }

    /** A frequency gliding (exponentially) from f0 to f1 over `dur`, then staying at f1. */
    private static double glide(double t, double f0, double f1, double dur) {
        return t < dur ? f0 * Math.pow(f1 / f0, t / dur) : f1;
    }

    private static double tri(double ph) {
        return (2 / Math.PI) * Math.asin(Math.sin(ph));
    }

    /** A hard wooden bead: a sharp click, the short ring of the wood, and a low knock. */
    private static void wood(float[] b, double at, double pitch, double level, double out, Random rnd) {
        int s0 = (int) (at * SR);
        Biquad bp = Biquad.bandpass(3200 * pitch, 0.9);
        for (int i = 0; i < 0.03 * SR && s0 + i < b.length; i++) {
            double t = (double) i / SR;
            b[s0 + i] += (float) (bp.next(rnd.nextDouble() * 2 - 1) * env(t, 0.5 * level, 0.0008, 0.012) * out);
        }
        double f0 = 1180 * pitch;
        double[][] partials = {{1, 0.42, 0.07}, {2.43, 0.2, 0.04}, {3.97, 0.09, 0.025}};
        for (double[] p : partials) {
            double ph = 0;
            for (int i = 0; i < (p[2] + 0.05) * SR && s0 + i < b.length; i++) {
                double t = (double) i / SR;
                ph += 2 * Math.PI * glide(t, f0 * p[0] * 1.015, f0 * p[0], 0.02) / SR;
                b[s0 + i] += (float) (Math.sin(ph) * env(t, p[1] * level, 0.0015, p[2]) * out);
            }
        }
        double ph = 0;
        for (int i = 0; i < 0.08 * SR && s0 + i < b.length; i++) {
            double t = (double) i / SR;
            ph += 2 * Math.PI * glide(t, 380 * pitch, 240 * pitch, 0.04) / SR;
            b[s0 + i] += (float) (tri(ph) * env(t, 0.28 * level, 0.002, 0.045) * out);
        }
    }

    /** A water drop: a sine that glides upward. */
    private static void drop(float[] b, double at, double level, double out) {
        int s0 = (int) (at * SR);
        double ph = 0;
        for (int i = 0; i < 0.2 * SR && s0 + i < b.length; i++) {
            double t = (double) i / SR;
            ph += 2 * Math.PI * glide(t, 650, 1500, 0.07) / SR;
            b[s0 + i] += (float) (Math.sin(ph) * env(t, 0.2 * level, 0.008, 0.16) * out);
        }
    }

    /** A hand counter's click: a dry high tick and a small thump. */
    private static void click(float[] b, double out, Random rnd) {
        Biquad hp = Biquad.highpass(2400, 1.12);
        for (int i = 0; i < 0.03 * SR; i++) {
            double t = (double) i / SR;
            b[i] += (float) (hp.next(rnd.nextDouble() * 2 - 1) * env(t, 0.7, 0.001, 0.012) * out);
        }
        double ph = 0;
        for (int i = 0; i < 0.05 * SR; i++) {
            double t = (double) i / SR;
            ph += 2 * Math.PI * glide(t, 190, 90, 0.03) / SR;
            b[i] += (float) ((Math.sin(ph) >= 0 ? 1 : -1) * env(t, 0.12, 0.001, 0.03) * out);
        }
    }

    /** A soft, round note (like a small bowl). */
    private static void soft(float[] b, double out) {
        double[][] notes = {{784, 0.22}, {1568, 0.06}, {2352, 0.025}};
        for (double[] n : notes) {
            for (int i = 0; i < 0.5 * SR; i++) {
                double t = (double) i / SR;
                b[i] += (float) (Math.sin(2 * Math.PI * n[0] * t) * env(t, n[1], 0.006, 0.42) * out);
            }
        }
    }

    /** The app's chime when a dhikr is finished (playComplete(), without its shimmer). */
    static float[] chime() {
        float[] b = new float[(int) (SR * 1.8)];
        double[] notes = {880, 1318.5, 1760, 2637};
        for (int n = 0; n < notes.length; n++) {
            int s0 = (int) (n * 0.06 * SR);
            for (int i = 0; s0 + i < b.length; i++) {
                double t = (double) i / SR;
                b[s0 + i] += (float) (Math.sin(2 * Math.PI * notes[n] * t) * env(t, 0.3 / (n + 1) + 0.05, 0.01, 1.6) * 0.45);
            }
        }
        return b;
    }

    /** A two-pole filter (the same shapes as WebAudio's BiquadFilterNode). */
    private static final class Biquad {
        final double b0, b1, b2, a1, a2;
        double x1, x2, y1, y2;

        private Biquad(double b0, double b1, double b2, double a0, double a1, double a2) {
            this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
        }

        static Biquad bandpass(double f, double q) {
            double w = 2 * Math.PI * f / SR, alpha = Math.sin(w) / (2 * q), c = Math.cos(w);
            return new Biquad(alpha, 0, -alpha, 1 + alpha, -2 * c, 1 - alpha);
        }

        static Biquad highpass(double f, double q) {
            double w = 2 * Math.PI * f / SR, alpha = Math.sin(w) / (2 * q), c = Math.cos(w);
            return new Biquad((1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + alpha, -2 * c, 1 - alpha);
        }

        double next(double x) {
            double y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
            x2 = x1; x1 = x; y2 = y1; y1 = y;
            return y;
        }
    }

    private static void writeWav(File f, float[] s) throws Exception {
        int data = s.length * 2;
        ByteBuffer bb = ByteBuffer.allocate(44 + data).order(ByteOrder.LITTLE_ENDIAN);
        bb.put("RIFF".getBytes("US-ASCII")).putInt(36 + data).put("WAVE".getBytes("US-ASCII"));
        bb.put("fmt ".getBytes("US-ASCII")).putInt(16).putShort((short) 1).putShort((short) 1)
            .putInt(SR).putInt(SR * 2).putShort((short) 2).putShort((short) 16);
        bb.put("data".getBytes("US-ASCII")).putInt(data);
        for (float v : s) bb.putShort((short) Math.round(Math.max(-1f, Math.min(1f, v)) * 32767));
        File tmp = new File(f.getPath() + ".tmp");
        try (FileOutputStream o = new FileOutputStream(tmp)) { o.write(bb.array()); }
        if (!tmp.renameTo(f)) tmp.delete();
    }
}
