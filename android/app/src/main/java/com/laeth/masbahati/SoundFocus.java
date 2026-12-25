package com.laeth.masbahati;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;

/** The phone's sound, asked for politely: other sound only gets quieter, and comes back when it is dropped. */
final class SoundFocus {

    private final AudioManager audio;
    private final AudioFocusRequest request;
    private boolean held;

    /** content = AudioAttributes.CONTENT_TYPE_… */
    SoundFocus(Context ctx, int content) {
        audio = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        request = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            .setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(content)
                .build())
            .setWillPauseWhenDucked(false)
            // Android tells requests apart by this object: without one, dropping one would drop them all.
            .setOnAudioFocusChangeListener(new AudioManager.OnAudioFocusChangeListener() {
                @Override public void onAudioFocusChange(int change) { }
            })
            .build();
    }

    void take() {
        if (held) return;
        try {
            audio.requestAudioFocus(request);
            held = true;
        } catch (Exception ignored) { }
    }

    void drop() {
        if (!held) return;
        held = false;
        try { audio.abandonAudioFocusRequest(request); } catch (Exception ignored) { }
    }
}
