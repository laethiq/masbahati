import { describe, it, expect } from 'vitest';
import { payload } from '../src/platform/floating.js';
import { DEFAULT_SESSIONS, DONE_SAY } from '../src/data/adhkar.js';

const START = { index: 0, count: 0 };
const session = (id) => DEFAULT_SESSIONS.find((s) => s.id === id);

describe('what the phone gets to count with the screen off', () => {
  it('whether to say the next dhikr, and the words for the end', () => {
    expect(payload(session('zahra'), START, { nextVoice: true })).toMatchObject({ nextVoice: true, endSay: DONE_SAY });
    expect(payload(session('zahra'), START, {}).nextVoice).toBe(false);
  });

  it('the spoken name of a long dhikr, next to its full text', () => {
    const items = payload(session('morning'), START, {}).items;
    expect(items[1].say).toBe('سورة الإخلاص');
    expect(items[1].text).toContain('قُلْ هُوَ اللَّهُ أَحَدٌ');
  });

  it('nothing extra for a dhikr said in its own words', () => {
    expect(payload(session('zahra'), START, {}).items).toEqual([
      { text: 'اللَّهُ أَكْبَرُ', target: 34 },
      { text: 'الْحَمْدُ لِلَّهِ', target: 33 },
      { text: 'سُبْحَانَ اللَّهِ', target: 33 },
    ]);
  });
});
