package com.laeth.masbahati;

/**
 * What TapStream plays: silence, with the tap sound added at each beat of «تلقائي» and at each tap by hand, and
 * over it the words said once («ذكّرني بالذكر الجاي»), which the beat waits for.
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
    // The words being said, and how far they are.
    private short[] words;
    private int wordsAt;
    private boolean waiting; // for words still being made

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

    /** Says these words, in place of any being said. The beat stands still, and comes a full beat after them. */
    synchronized void say(short[] words) {
        this.words = words.length == 0 ? null : words;
        wordsAt = 0;
        waiting = false;
    }

    /** The beat stands still from now, until words come (say). */
    synchronized void waitForWords() {
        waiting = true;
    }

    /** Stops the words at once. */
    synchronized void hush() {
        words = null;
        waiting = false;
        toBeat = period;
    }

    /** No more beats: what is being heard is only finished. */
    synchronized void lastSounds() {
        period = 0;
    }

    synchronized boolean speaking() {
        return words != null;
    }

    synchronized boolean sounding() {
        if (queued > 0 || words != null) return true;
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
            int sum = 0;
            if (words != null) {
                sum = words[wordsAt++];
                if (wordsAt >= words.length) {
                    words = null;
                    toBeat = period;
                }
            } else if (period > 0 && !waiting) {
                if (toBeat <= 0) {
                    play();
                    beats++;
                    toBeat = period;
                }
                toBeat--;
            }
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
