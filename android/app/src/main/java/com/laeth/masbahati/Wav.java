package com.laeth.masbahati;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * The sound in a WAV file (the phone's text-to-speech writes one), as one channel at the rate it will be
 * played at. Plain arithmetic (no Android), so it can be tested.
 */
final class Wav {

    private Wav() {}

    /** Null when the file is not 16-bit sound, or has none. */
    static short[] mono(byte[] file, int rate) {
        ByteBuffer b = ByteBuffer.wrap(file).order(ByteOrder.LITTLE_ENDIAN);
        if (file.length < 12 || !is(file, 0, "RIFF") || !is(file, 8, "WAVE")) return null;
        int channels = 0;
        int from = 0;
        for (int at = 12; at + 8 <= file.length; ) {
            int size = b.getInt(at + 4);
            int left = file.length - at - 8;
            if (is(file, at, "fmt ") && left >= 16) {
                if (b.getShort(at + 22) != 16) return null;
                channels = b.getShort(at + 10);
                from = b.getInt(at + 12);
            } else if (is(file, at, "data")) {
                // A size not filled in (0 or -1): the sound goes on to the end of the file.
                int bytes = size <= 0 || size > left ? left : size;
                return channels > 0 && from > 0 ? resample(mix(b, at + 8, bytes / (2 * channels), channels), from, rate) : null;
            }
            if (size < 0 || size > left) return null;
            at += 8 + size + (size & 1);
        }
        return null;
    }

    private static boolean is(byte[] file, int at, String name) {
        for (int i = 0; i < 4; i++) if (file[at + i] != name.charAt(i)) return false;
        return true;
    }

    private static short[] mix(ByteBuffer b, int at, int frames, int channels) {
        short[] s = new short[frames];
        for (int i = 0; i < frames; i++) {
            int sum = 0;
            for (int c = 0; c < channels; c++) sum += b.getShort(at + 2 * (i * channels + c));
            s[i] = (short) (sum / channels);
        }
        return s;
    }

    /** The same length in seconds at another rate, drawing straight lines between the samples. */
    private static short[] resample(short[] s, int from, int to) {
        if (s.length == 0) return null;
        if (from == to) return s;
        short[] out = new short[(int) ((long) s.length * to / from)];
        for (int i = 0; i < out.length; i++) {
            double at = (double) i * from / to;
            int k = (int) at;
            int next = s[Math.min(k + 1, s.length - 1)];
            out[i] = (short) Math.round(s[k] + (next - s[k]) * (at - k));
        }
        return out;
    }
}
