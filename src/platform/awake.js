/** «إبقاء الشاشة مضاءة»: Android keeps the window on; the browser uses a wake lock while the page is shown. */
import { Capacitor } from '@capacitor/core';
import { Floating } from './floating.js';

let lock = null;

export async function setAwake(on) {
  if (Capacitor.getPlatform() === 'android') {
    try { await Floating.keepAwake({ on }); } catch { /* older app build */ }
    return;
  }
  try {
    if (on && !lock && globalThis.navigator?.wakeLock && !document.hidden) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener?.('release', () => { lock = null; });
    } else if (!on && lock) {
      const l = lock;
      lock = null;
      await l.release();
    }
  } catch {
    // Not supported here: the screen may dim as usual.
  }
}
