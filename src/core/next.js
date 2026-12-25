/**
 * «ذكّرني بالذكر الجاي»: when a dhikr is finished, the next one is said aloud, once, so whoever is not
 * looking at the screen (it is off, the phone is in a pocket) knows where he has got to.
 * The phone does the same with the screen off (NextVoice.java); it gets the words from here.
 */
import { DONE_SAY } from '../data/adhkar.js';
import { normalizeDhikr } from './text.js';

/** Above this many letters a dhikr that has a name is called by it («آية الكرسي»). */
const LONG = 40;

/**
 * What is said for a dhikr: its own words, or its name when it is long and has one. A long one without
 * a name is said whole, never cut: the first words of a dhikr can mean something else («لا إله…»).
 */
export function sayOf(item) {
  const name = String(item.ref || '').split('—')[0].trim();
  return name && normalizeDhikr(item.text).length > LONG ? name : item.text;
}

/** What to say after this tap (`r` = tap()'s result): the dhikr that comes now, the end, or null. */
export function nextCue(session, r, settings) {
  // «نطق الذكر» already says the dhikr at every tasbih.
  if (!settings.nextVoice || settings.speak || !r.events.includes('dhikrComplete')) return null;
  return r.events.includes('sessionComplete') ? DONE_SAY : sayOf(session.items[r.progress.index]);
}
