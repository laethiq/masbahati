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
}
