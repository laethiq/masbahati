import { describe, it, expect } from 'vitest';
import { sayOf, nextCue } from '../src/core/next.js';
import { tap } from '../src/core/session.js';
import { DEFAULT_SESSIONS, DONE_SAY } from '../src/data/adhkar.js';

const SHORT = {
  id: 's',
  items: [
    { text: 'سُبْحَانَ اللَّهِ', target: 2 },
    { text: 'الْحَمْدُ لِلَّهِ', target: 1 },
    { text: 'اللَّهُ أَكْبَرُ', target: 2 },
  ],
};
const ON = { nextVoice: true, speak: false };

/** What is said at each tap of a whole round. */
function round(session, settings, taps) {
  let p = { index: 0, count: 0 };
  return Array.from({ length: taps }, () => {
    const r = tap(session, p);
    p = r.progress;
    return nextCue(session, r, settings);
  });
}

describe('what is said for a dhikr', () => {
  it('its own words', () => {
    expect(sayOf({ text: 'الْحَمْدُ لِلَّهِ' })).toBe('الْحَمْدُ لِلَّهِ');
  });

  it('a long one that has a name is called by it, not read in full', () => {
    const morning = DEFAULT_SESSIONS.find((s) => s.id === 'morning').items;
    expect(morning.slice(0, 5).map(sayOf)).toEqual(['آية الكرسي', 'سورة الإخلاص', 'سورة الفلق', 'سورة الناس', 'سيد الاستغفار']);
  });

  it('a long one without a name is said whole: half of a dhikr can mean something else', () => {
    const tahlil = DEFAULT_SESSIONS[0].items[3];
    expect(tahlil.text.length).toBeGreaterThan(60);
    expect(sayOf(tahlil)).toBe(tahlil.text);
  });
});

describe('«ذكّرني بالذكر الجاي»', () => {
  it('says the next dhikr once, when the one before it is finished, and the end once', () => {
    expect(round(SHORT, ON, 5)).toEqual([null, 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ', null, DONE_SAY]);
  });

  it('says nothing while it is off', () => {
    expect(round(SHORT, { nextVoice: false, speak: false }, 5)).toEqual([null, null, null, null, null]);
  });

  it('says nothing more when the dhikr is already said at every tasbih', () => {
    expect(round(SHORT, { nextVoice: true, speak: true }, 5)).toEqual([null, null, null, null, null]);
  });

  it('a full round of 33 in an unlimited dhikr is not a new dhikr', () => {
    const free = { id: 'f', items: [{ text: 'سُبْحَانَ اللَّهِ', target: null }] };
    expect(round(free, ON, 40).every((x) => x === null)).toBe(true);
  });
});
