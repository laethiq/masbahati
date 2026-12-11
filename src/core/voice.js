/**
 * Counting by voice: the speech recogniser gives a growing transcript; every time the
 * current dhikr appears in it once more, that is one tasbih.
 * The same rules are ported to Java for counting with the screen off (VoiceService.java).
 */

const DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** Plain letters only: no tashkeel, one alef, ه for ة, ي for ى. */
export function normalizeSpeech(text) {
  return String(text)
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/[^\u0621-\u064A0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** What to listen for: the dhikr (its first three words when longer), spaces removed. */
export function voiceKey(text) {
  const words = normalizeSpeech(text).split(' ').filter(Boolean);
  return words.slice(0, words.length > 3 ? 3 : words.length).join('');
}

/** How many times `key` was said in the transcript. */
export function countMatches(transcript, key) {
  if (!key) return 0;
  return normalizeSpeech(transcript).replace(/ /g, '').split(key).length - 1;
}

/** Remembers what was already counted in each piece of speech (seg), per dhikr. */
export function createVoiceCounter() {
  const applied = new Map();
  return {
    feed(seg, transcript, key) {
      const id = `${seg}|${key}`;
      const n = countMatches(transcript, key);
      const before = applied.get(id) || 0;
      if (n <= before) return 0;
      applied.set(id, n);
      if (applied.size > 200) applied.delete(applied.keys().next().value);
      return n - before;
    },
  };
}
