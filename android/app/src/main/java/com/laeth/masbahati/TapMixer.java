package com.laeth.masbahati;

/**
 * What TapStream plays: silence, with the tap sound added at each beat of «تلقائي» and at each tap by hand.
 * Plain arithmetic (no Android), so it can be tested.
 */
final class TapMixer {

    private static final int VOICES = 6;

    private short[] click = new short[0];
    private int period; // samples from one beat to the next (0 = no beat)
    private int toBeat;
    private int queued;
    // The sounds being played now, and how far each one is (taps may overlap).
    private final short[][] voice = new short[VOICES][];
    private final int[] at = new int[VOICES];
    private int next;

    /** The tap sound and the beat (0 = only taps by hand). A new beat starts at once; the same one goes on. */
    synchronized void set(short[] click, int period) {
        this.click = click;
        if (period != this.period) toBeat = 0;
        this.period = period;
    }

    /** One tap by hand: heard in the next piece, and the next beat is a full beat from it. */
    synchronized void tap() {
        queued++;
    }

    synchronized boolean sounding() {
        if (queued > 0) return true;
        for (short[] v : voice) if (v != null) return true;
        return false;
    }

    /** The next piece of sound. Returns how many beats started in it. */
    synchronized int fill(short[] out) {
        int beats = 0;
        for (; queued > 0; queued--) {
            play();
            toBeat = period;
        }
        for (int i = 0; i < out.length; i++) {
            if (period > 0) {
                if (toBeat <= 0) {
                    play();
                    beats++;
                    toBeat = period;
                }
                toBeat--;
            }
            int sum = 0;
            for (int v = 0; v < VOICES; v++) {
                if (voice[v] == null) continue;
                sum += voice[v][at[v]++];
                if (at[v] >= voice[v].length) voice[v] = null;
            }
            out[i] = (short) Math.max(Short.MIN_VALUE, Math.min(Short.MAX_VALUE, sum));
        }
        return beats;
    }

    private void play() {
        if (click.length == 0) return;
        voice[next] = click;
        at[next] = 0;
        next = (next + 1) % VOICES;
    }
}
