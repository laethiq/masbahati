/**
 * «المسبحة العائمة» (Android only): a small bubble over other apps.
 * Native side: android/.../FloatingPlugin.java + FloatingService.java.
 * The bubble counts by itself; when the app comes back, consumeFloating() returns those taps
 * so they are replayed through the same tap() rules (progress and «مجموعي» stay correct).
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { DONE_SAY } from '../data/adhkar.js';
import { sayOf } from '../core/next.js';

export const Floating = registerPlugin('Floating');

export const floatingSupported = () => Capacitor.getPlatform() === 'android';

/** autoMs: the pace while the app counts by itself («تلقائي»), so the bubble goes on with it (0 = off). */
export function payload(session, progress, settings, autoMs = 0) {
  return {
    sessionId: session.id,
    sessionName: session.name,
    // -1 = «بلا حد» (plain JSON for the Java side); say = its name, when it is not said in its own words
    items: session.items.map((i) => {
      const say = sayOf(i);
      return { text: i.text, target: i.target ?? -1, ...(say !== i.text && { say }) };
    }),
    index: progress.index,
    count: progress.count,
    vibrate: !!settings.vibration,
    sound: !!settings.sound,
    tapSound: settings.tapSound || 'wood',
    autoMs: autoMs > 0 ? Math.round(autoMs) : 0,
    // «نطق الذكر»: said aloud also with the screen locked
    speak: !!settings.speak,
    speakRate: Number(settings.speakRate) || 1,
    // «ذكّرني بالذكر الجاي»: the next dhikr said once when the one before it is finished
    nextVoice: !!settings.nextVoice,
    endSay: DONE_SAY,
  };
}

export async function floatingRunning() {
  if (!floatingSupported()) return false;
  try { return (await Floating.isRunning()).value; } catch { return false; }
}

export async function canFloat() {
  try { return (await Floating.canDrawOverlays()).value; } catch { return false; }
}

export function requestFloatPermission() {
  return Floating.requestPermission();
}

/** Starts the bubble with this session, then sends the app to the background. */
export async function startFloating(session, progress, settings, autoMs = 0) {
  await Floating.show(payload(session, progress, settings, autoMs));
  // Let the bubble's window be added while the app is still on screen (Xiaomi blocks it from the background).
  await new Promise((r) => setTimeout(r, 600));
  await App.minimizeApp();
}

/**
 * { addFailed, closed, xiaomi, trace, crash }: the bubble could not show last time; it was closed on purpose;
 * a Xiaomi phone (needs one more permission); what the bubble did; the last crash (both for a screenshot).
 */
export async function floatStatus() {
  try { return await Floating.floatStatus(); } catch { return { addFailed: false, closed: true, xiaomi: false, trace: '', crash: '' }; }
}

/** Forgets the last crash once the app has shown it. */
export function floatClear() {
  return Floating.floatClear().catch(() => {});
}

/** The phone's share sheet with some text. */
export function shareText(text, title) {
  return Floating.share({ text, title }).catch(() => {});
}

export function openAppPermissions() {
  return Floating.openAppPermissions().catch(() => {});
}

export function stopFloating() {
  return Floating.hide();
}

/** Hands the bubble the latest progress (called when the app goes to the background). */
export async function syncFloating(session, progress, settings, autoMs = 0) {
  if (!floatingSupported()) return;
  try { await Floating.sync(payload(session, progress, settings, autoMs)); } catch { /* bubble not running */ }
}

/** { taps, sessionId, running, autoEnded } — taps made in the bubble since the last call
 * (autoEnded: it finished the session while counting by itself). */
export async function consumeFloating() {
  if (!floatingSupported()) return null;
  try { return await Floating.consume(); } catch { return null; }
}

// ---------- «شاشة القفل»: tasbih from the lock screen and the volume buttons ----------

export async function lockRunning() {
  if (!floatingSupported()) return false;
  try { return (await Floating.lockRunning()).value; } catch { return false; }
}

/**
 * autoMs: «تلقائي» goes on with the screen locked at this pace (0 = off).
 * once: it came on with auto in one go («بالخلفية»), so it goes away by itself when the session is finished.
 */
export function startLock(session, progress, settings, autoMs = 0, once = false) {
  return Floating.lockStart({ ...payload(session, progress, settings, autoMs), volume: settings.volumeTap === true, once });
}

export function stopLock() {
  return Floating.lockStop().catch(() => {});
}

/** ✕ was pressed in the phone's player while the app is on screen (away from it, consumeFloating() tells: autoEnded). */
export function onLockStopped(fn) {
  Floating.addListener('lockStopped', fn);
}

/**
 * «تلقائي» is on (autoMs > 0) or off (0): the phone then goes on counting by itself when the screen goes off
 * or the app is left (the lock-screen player comes up for it), and stops when the app is back.
 */
export function readyAuto(session, progress, settings, autoMs) {
  if (!floatingSupported()) return Promise.resolve();
  return Floating.autoReady({ ...payload(session, progress, settings, autoMs), volume: settings.volumeTap === true }).catch(() => {});
}
