/**
 * «صوتي»: say the dhikr and it counts, no tap needed.
 * - PC (Chrome): the browser's speech recogniser.
 * - Android: VoiceService.java listens (also with the app in the background or the screen off);
 *   while the app is open it sends the counts here, and in the background it counts by itself
 *   (those taps come back through consumeFloating()). The app keeps it in step with syncFloating().
 * Listening stops while the app itself speaks, or its own words would be counted (on Android: VoiceService.ownVoice).
 * Matching rules: core/voice.js.
 */
import { Capacitor } from '@capacitor/core';
import { voiceKey, createVoiceCounter } from '../core/voice.js';
import { Floating, payload } from './floating.js';
import { isSpeaking, onSpeaking } from './speech.js';

const isNative = () => Capacitor.getPlatform() === 'android';
const WebRecognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export const voiceSupported = () => isNative() || !!WebRecognition;

let running = null;
const counter = createVoiceCounter();

/**
 * hooks.key() → text of the dhikr to listen for now (or null);
 * hooks.tap() → counts one tasbih;
 * hooks.state('on' | 'off' | 'denied' | 'unavailable').
 */
export function heard(hooks, seg, text) {
  const dhikr = hooks.key();
  if (!dhikr) return;
  const key = voiceKey(dhikr);
  let n = counter.feed(seg, text, key);
  // Stop when the dhikr changes (its target was reached): the rest belongs to the old one.
  while (n-- > 0 && voiceKey(hooks.key() || '') === key) hooks.tap();
}

function startWeb(hooks) {
  let stopped = false;
  let round = 0;
  const rec = new WebRecognition();
  rec.lang = 'ar-SA';
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) heard(hooks, `w${round}-${i}`, e.results[i][0].transcript);
  };
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') {
      stopped = true;
      hooks.state('denied');
    }
  };
  const again = () => setTimeout(() => { if (!stopped && !isSpeaking()) try { rec.start(); } catch { /* already started */ } }, 250);
  // The browser stops after a pause in speech: start listening again.
  rec.onend = () => {
    if (stopped) return;
    round++;
    again();
  };
  onSpeaking((on) => { if (on) rec.abort(); else again(); });
  rec.start();
  return { stop() { stopped = true; onSpeaking(null); try { rec.abort(); } catch { /* not running */ } } };
}

/**
 * Android: VoiceService matches the speech itself (so nothing is counted twice when the screen
 * goes off in the middle of a sentence) and sends { text: the dhikr it heard, taps }.
 */
async function startNative(hooks, session, progress, settings) {
  const handle = await Floating.addListener('voice', (ev) => {
    const key = voiceKey(ev.text || '');
    let n = ev.taps | 0;
    while (key && n-- > 0 && voiceKey(hooks.key() || '') === key) hooks.tap();
  });
  try {
    await Floating.voiceStart(payload(session, progress, settings));
  } catch (err) {
    handle.remove();
    throw err;
  }
  return {
    release() { handle.remove(); },
    stop() { handle.remove(); Floating.voiceStop().catch(() => {}); },
  };
}

export function voiceOn() {
  return !!running;
}

/** True while the phone listens for us (so it needs the latest progress). */
export const voiceNative = () => !!running && isNative();

/** False when the phone stopped listening by itself (the «إيقاف» button in the notification). */
export async function voiceAlive() {
  if (!running || !isNative()) return true;
  try {
    if ((await Floating.voiceRunning()).value) return true;
  } catch {
    return true;
  }
  running.release();
  running = null;
  return false;
}

/** Starts listening. Resolves true when listening. */
export async function startVoice(hooks, session, progress, settings) {
  if (running) return true;
  if (!voiceSupported()) { hooks.state('unavailable'); return false; }
  try {
    running = isNative() ? await startNative(hooks, session, progress, settings) : startWeb(hooks);
    hooks.state('on');
    return true;
  } catch (err) {
    running = null;
    hooks.state(String(err?.message || err).includes('denied') ? 'denied' : 'unavailable');
    return false;
  }
}

export function stopVoice() {
  running?.stop();
  running = null;
}
