/**
 * «نطق الذكر»: the app says the dhikr aloud. Android: the phone's own text-to-speech (Arabic voice);
 * in the browser: speechSynthesis.
 */
import { Capacitor } from '@capacitor/core';
import { Floating } from './floating.js';

const android = () => Capacitor.getPlatform() === 'android';
let busy = 0;
let watcher = null;

/** fn(true) when the app starts speaking, fn(false) when it has finished (null = nobody needs to know). */
export const onSpeaking = (fn) => { watcher = fn; };

export const speechSupported = () => android() || 'speechSynthesis' in globalThis;
export const isSpeaking = () => busy > 0;

/** Says `text`; resolves when it is said (or cut by the next one). Rejects 'no-arabic' when the phone has no Arabic voice. */
export async function speak(text, rate = 1) {
  busy++;
  if (busy === 1) watcher?.(true);
  try {
    if (android()) {
      await Floating.speak({ text, rate });
    } else if ('speechSynthesis' in globalThis) {
      await new Promise((resolve) => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ar';
        u.rate = rate;
        u.onend = u.onerror = resolve;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      });
    }
  } finally {
    busy = Math.max(0, busy - 1);
    if (!busy) watcher?.(false);
  }
}

export function stopSpeaking() {
  if (android()) Floating.stopSpeak().catch(() => {});
  else globalThis.speechSynthesis?.cancel();
}

/** 1 = ready, 0 = the Arabic voice must be downloaded, -1 = no speech engine. */
export async function speechState() {
  if (!android()) return 'speechSynthesis' in globalThis ? 1 : -1;
  try { return (await Floating.speechStatus()).state; } catch { return -1; }
}

export const openSpeechSettings = () => Floating.openSpeechSettings().catch(() => {});
