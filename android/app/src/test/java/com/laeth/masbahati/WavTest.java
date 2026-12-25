package com.laeth.masbahati;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.Arrays;

/** The phone's text-to-speech writes the words as a WAV file; its rate and channels depend on the phone. */
public class WavTest {

    private static byte[] wav(int rate, int channels, int bits, boolean extra, short... samples) {
        int size = samples.length * 2;
        ByteBuffer b = ByteBuffer.allocate(200 + size).order(ByteOrder.LITTLE_ENDIAN);
        b.put("RIFF".getBytes()).putInt(36 + size).put("WAVE".getBytes());
        b.put("fmt ".getBytes()).putInt(16).putShort((short) 1).putShort((short) channels)
            .putInt(rate).putInt(rate * channels * bits / 8).putShort((short) (channels * bits / 8)).putShort((short) bits);
        if (extra) b.put("LIST".getBytes()).putInt(5).put(new byte[] {1, 2, 3, 4, 5, 0}); // odd size: padded to even
        b.put("data".getBytes()).putInt(size);
        for (short s : samples) b.putShort(s);
        return Arrays.copyOf(b.array(), b.position());
    }

    @Test
    public void theSameRateIsKeptAsItIs() {
        assertArrayEquals(new short[] {1, -2, 3}, Wav.mono(wav(44100, 1, 16, false, (short) 1, (short) -2, (short) 3), 44100));
    }

    @Test
    public void aLowerRateLastsAsLongAsBefore() {
        short[] in = new short[22050];
        for (int i = 0; i < in.length; i++) in[i] = (short) (i % 100);
        short[] out = Wav.mono(wav(22050, 1, 16, false, in), 44100);
        assertEquals(44100, out.length);
        assertEquals(10, out[20]);
        assertEquals(10.5, out[21], 0.5); // between two samples
        assertEquals(11, out[22]);
    }

    @Test
    public void twoChannelsBecomeOne() {
        assertArrayEquals(new short[] {15, -5}, Wav.mono(wav(44100, 2, 16, false, (short) 10, (short) 20, (short) 0, (short) -10), 44100));
    }

    @Test
    public void otherPartsOfTheFileAreSkipped() {
        assertArrayEquals(new short[] {8, 9}, Wav.mono(wav(44100, 1, 16, true, (short) 8, (short) 9), 44100));
    }

    @Test
    public void aSizeNeverFilledInMeansTheRestOfTheFile() {
        byte[] f = wav(44100, 1, 16, false, (short) 8, (short) 9);
        Arrays.fill(f, 40, 44, (byte) 0xff);
        assertArrayEquals(new short[] {8, 9}, Wav.mono(f, 44100));
        Arrays.fill(f, 40, 44, (byte) 0);
        assertArrayEquals(new short[] {8, 9}, Wav.mono(f, 44100));
    }

    @Test
    public void whatIsNotSuchASoundGivesNothing() {
        assertNull(Wav.mono(new byte[0], 44100));
        assertNull(Wav.mono(new byte[] {'R', 'I', 'F', 'F', 0, 0}, 44100));
        assertNull(Wav.mono(wav(44100, 1, 8, false, (short) 1), 44100));
        assertNull(Wav.mono(wav(44100, 1, 16, false), 44100));
    }
}
