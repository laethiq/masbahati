package com.laeth.masbahati;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class TapMixerTest {

    private static final short[] CLICK = {100, 50, 25};

    private static short[] run(TapMixer m, int frames, int[] beats) {
        short[] all = new short[frames];
        short[] chunk = new short[4];
        for (int i = 0; i < frames; i += 4) {
            beats[0] += m.fill(chunk);
            System.arraycopy(chunk, 0, all, i, 4);
        }
        return all;
    }

    @Test
    public void silentUntilATap() {
        TapMixer m = new TapMixer();
        m.set(CLICK, 0);
        int[] beats = {0};
        for (short s : run(m, 40, beats)) assertEquals(0, s);
        assertEquals(0, beats[0]);
    }

    @Test
    public void aTapIsHeardInTheNextChunkAndIsNotABeat() {
        TapMixer m = new TapMixer();
        m.set(CLICK, 0);
        m.tap();
        int[] beats = {0};
        short[] out = run(m, 8, beats);
        assertEquals(100, out[0]);
        assertEquals(50, out[1]);
        assertEquals(25, out[2]);
        assertEquals(0, out[3]);
        assertEquals(0, beats[0]);
    }

    @Test
    public void beatsKeepTheirPaceAcrossChunks() {
        TapMixer m = new TapMixer();
        m.set(CLICK, 10);
        int[] beats = {0};
        short[] out = run(m, 40, beats);
        for (int i = 0; i < out.length; i++) assertEquals("at " + i, i % 10 == 0, out[i] == 100);
        assertEquals(4, beats[0]);
    }

    @Test
    public void aTapByHandStartsTheBeatAgain() {
        TapMixer m = new TapMixer();
        m.set(CLICK, 10);
        int[] beats = {0};
        run(m, 8, beats);
        m.tap(); // at 8: the next beat is at 18, not 10
        short[] out = run(m, 12, beats);
        assertEquals(100, out[0]);
        assertEquals(0, out[2 + 1]);
        assertEquals(100, out[10]);
        assertEquals(2, beats[0]);
    }

    @Test
    public void overlappingTapsDoNotOverflow() {
        TapMixer m = new TapMixer();
        m.set(new short[] {30000, 30000, 30000, 30000, 30000, 30000}, 0);
        m.tap();
        m.tap();
        short[] out = new short[4];
        m.fill(out);
        for (short s : out) assertTrue(s == Short.MAX_VALUE);
    }

    @Test
    public void theLastSoundIsFinishedAfterTheBeatStops() {
        TapMixer m = new TapMixer();
        m.set(new short[] {9, 9, 9, 9, 9, 9}, 100);
        short[] out = new short[4];
        assertEquals(1, m.fill(out));
        m.set(new short[] {9, 9, 9, 9, 9, 9}, 0);
        assertTrue(m.sounding());
        m.fill(out);
        assertEquals(9, out[1]);
        assertEquals(0, out[2]);
        assertTrue(!m.sounding());
    }

    // ---------- «ذكّرني بالذكر الجاي»: words said over the taps ----------

    private static short[] words(int frames) {
        short[] w = new short[frames];
        java.util.Arrays.fill(w, (short) 7);
        return w;
    }

    @Test
    public void wordsAreHeardOnce() {
        TapMixer m = new TapMixer();
        m.say(words(6));
        int[] beats = {0};
        short[] out = run(m, 20, beats);
        for (int i = 0; i < out.length; i++) assertEquals("at " + i, i < 6 ? 7 : 0, out[i]);
    }

    @Test
    public void theBeatWaitsForTheWordsAndComesAFullBeatAfterThem() {
        TapMixer m = new TapMixer();
        m.set(CLICK, 10);
        int[] beats = {0};
        run(m, 4, beats);
        assertEquals(1, beats[0]);
        m.say(words(24)); // longer than two beats
        short[] out = run(m, 40, beats);
        assertEquals(2, beats[0]);
        for (int i = 0; i < out.length; i++) assertEquals("at " + i, i == 24 + 10, out[i] == 100);
    }

    @Test
    public void theBeatAlsoWaitsWhileTheWordsAreStillBeingMade() {
        TapMixer m = new TapMixer();
        m.set(CLICK, 10);
        int[] beats = {0};
        run(m, 4, beats);
        m.waitForWords();
        run(m, 60, beats);
        assertEquals(1, beats[0]);
        m.say(words(4));
        short[] out = run(m, 16, beats);
        assertEquals(100, out[4 + 10]);
        assertEquals(2, beats[0]);
    }

    @Test
    public void tellsWhetherTheWordsAreStillBeingSaid() {
        TapMixer m = new TapMixer();
        int[] beats = {0};
        assertTrue(!m.speaking());
        m.say(words(6));
        run(m, 4, beats);
        assertTrue(m.speaking());
        run(m, 4, beats);
        assertTrue(!m.speaking());
        m.say(words(6));
        m.hush();
        assertTrue(!m.speaking());
    }

    @Test
    public void aTapByHandIsHeardOverTheWords() {
        TapMixer m = new TapMixer();
        m.set(CLICK, 0);
        m.say(words(8));
        m.tap();
        int[] beats = {0};
        short[] out = run(m, 8, beats);
        assertEquals(107, out[0]);
        assertEquals(7, out[4]);
    }

    @Test
    public void newWordsTakeThePlaceOfTheOldOnes() {
        TapMixer m = new TapMixer();
        m.say(words(40));
        int[] beats = {0};
        run(m, 4, beats);
        m.say(new short[] {3, 3});
        short[] out = run(m, 8, beats);
        assertEquals(3, out[1]);
        assertEquals(0, out[2]);
    }

    @Test
    public void wordsAreFinishedAfterTheStreamStopsAndNoBeatFollowsThem() {
        TapMixer m = new TapMixer();
        m.set(CLICK, 10);
        m.say(words(12));
        m.lastSounds();
        int[] beats = {0};
        short[] out = run(m, 12, beats);
        assertEquals(7, out[11]);
        assertTrue(!m.sounding());
        run(m, 40, beats);
        assertEquals(0, beats[0]);
    }

    @Test
    public void hushStopsTheWordsAtOnce() {
        TapMixer m = new TapMixer();
        m.say(words(40));
        assertTrue(m.sounding());
        m.hush();
        assertTrue(!m.sounding());
        short[] out = new short[4];
        m.fill(out);
        assertEquals(0, out[0]);
    }

    @Test
    public void withTheTapSoundOffTheBeatIsStillCounted() {
        TapMixer m = new TapMixer();
        m.set(new short[0], 10);
        int[] beats = {0};
        for (short s : run(m, 40, beats)) assertEquals(0, s);
        assertEquals(4, beats[0]);
    }
}
