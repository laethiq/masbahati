import { describe, it, expect } from 'vitest';
import { loadState, saveState, resetNumbers, STORAGE_KEY } from '../src/core/store.js';
import { addCount } from '../src/core/stats.js';
import { DEFAULT_SESSIONS, verseFor, GENERIC_VERSE } from '../src/data/adhkar.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    data,
  };
}

describe('loadState', () => {
  it('gives the default sessions when empty', () => {
    const s = loadState(fakeStorage());
    expect(s.sessions.map((x) => x.id)).toEqual(['after-prayer', 'zahra', 'morning', 'evening', 'free']);
    expect(s.lastSessionId).toBe('after-prayer');
    expect(s.settings).toEqual({ sound: true, vibration: true, voice: false, tapSound: 'wood', autoMs: 2000, lang: expect.any(String), gloss: true, awake: false, scenes: true, theme: 'light', speak: false, speakRate: 1, fontScale: 1, font: 'default', hijriAdjust: 0, volumeTap: false, nextVoice: false, paces: [] });
    expect(s.reminders).toEqual([]);
    expect(s.place).toBeNull();
    expect(s.prayer.method).toBe('jafari');
    expect(s.prayer.adhanOn).toBe(true);
    expect(s.prayer.whenSilent).toBe(true); // a chosen muezzin is heard on a silent phone too
    expect(s.prayer.adhan).toEqual({ fajr: true, dhuhr: true, asr: false, maghrib: true, isha: false });
  });

  it('falls back to defaults on corrupt JSON', () => {
    const s = loadState(fakeStorage({ [STORAGE_KEY]: '{not json' }));
    expect(s.sessions).toHaveLength(5);
  });

  it('adds new built-in sessions for people who already have saved data, once', () => {
    const old = { sessions: [{ id: 'after-prayer', name: 'x', scene: 'garden', items: [{ text: 'سبحان الله', target: 33 }] }], progress: {} };
    const st = fakeStorage({ [STORAGE_KEY]: JSON.stringify(old) });
    const s = loadState(st);
    expect(s.sessions.map((x) => x.id)).toContain('zahra');
    expect(s.sessions[0].name).toBe('x');
    // Deleting it afterwards must stick.
    s.sessions = s.sessions.filter((x) => x.id !== 'zahra');
    saveState(s, st);
    expect(loadState(st).sessions.map((x) => x.id)).not.toContain('zahra');
  });

  it('drops the old أسماء الله الحسنى tasbih (memorising the names has its own section now)', () => {
    const before = { sessions: [
      { id: 'after-prayer', name: 'x', scene: 'garden', items: [{ text: 'سبحان الله', target: 33 }] },
      { id: 'names', name: 'أسماء الله الحسنى', scene: 'names', items: [{ text: 'أسماء الله الحسنى', target: 99, names: true }] },
      { id: 'quick', name: 'تسبيح سريع', scene: 'garden', items: [{ text: 'أسماء الله الحسنى', target: 33, names: true }] },
    ], progress: {}, seeded: ['after-prayer', 'zahra', 'names', 'morning', 'evening', 'free'] };
    const s = loadState(fakeStorage({ [STORAGE_KEY]: JSON.stringify(before) }));
    expect(s.sessions.map((x) => x.id)).toEqual(['after-prayer']);
  });

  it('keeps what was memorised of the names', () => {
    const st = fakeStorage();
    const s = loadState(st);
    expect(s.namesMemo).toEqual({ learned: [], best: {} });
    s.namesMemo = { learned: [0, 4], best: { 0: 9, 4: 8, 5: 3 } };
    saveState(s, st);
    expect(loadState(st).namesMemo).toEqual({ learned: [0, 4], best: { 0: 9, 4: 8, 5: 3 } });
  });

  it('clamps progress that points past the items', () => {
    const st = fakeStorage();
    const s = loadState(st);
    s.progress['after-prayer'] = { index: 9, count: 2 };
    saveState(s, st);
    expect(loadState(st).progress['after-prayer']).toEqual({ index: 0, count: 0 });
  });

  it('round-trips progress and stats', () => {
    const st = fakeStorage();
    const s = loadState(st);
    s.progress.free = { index: 0, count: 42 };
    s.stats = addCount(s.stats, '2026-12-04', 'سبحان الله', 42);
    saveState(s, st);
    const back = loadState(st);
    expect(back.progress.free).toEqual({ index: 0, count: 42 });
    expect(back.stats.days['2026-12-04']['سبحان الله']).toBe(42);
  });

  it('keeps the sky and the last finished session', () => {
    const st = fakeStorage();
    const s = loadState(st);
    expect(s.sky).toEqual({ level: 0, at: 0 });
    s.sky = { level: 0.7, at: 123 };
    s.lastDone = { sessionId: 'after-prayer', at: 99 };
    saveState(s, st);
    const back = loadState(st);
    expect(back.sky).toEqual({ level: 0.7, at: 123 });
    expect(back.lastDone).toEqual({ sessionId: 'after-prayer', at: 99 });
  });

  it('falls back to the first session when lastSessionId is gone', () => {
    const st = fakeStorage();
    const s = loadState(st);
    s.lastSessionId = 'deleted';
    saveState(s, st);
    expect(loadState(st).lastSessionId).toBe('after-prayer');
  });
});

describe('default content', () => {
  it('after-prayer is 33/33/33/1', () => {
    expect(DEFAULT_SESSIONS[0].items.map((i) => i.target)).toEqual([33, 33, 33, 1]);
  });
  it('free tasbih is unlimited', () => {
    expect(DEFAULT_SESSIONS.find((x) => x.id === 'free').items[0].target).toBeNull();
  });
  it('tasbih al-Zahra is takbir 34, tahmid 33, tasbih 33', () => {
    const z = DEFAULT_SESSIONS.find((x) => x.id === 'zahra');
    expect(z.items.map((i) => i.target)).toEqual([34, 33, 33]);
    expect(z.items.map((i) => i.text)).toEqual(['اللَّهُ أَكْبَرُ', 'الْحَمْدُ لِلَّهِ', 'سُبْحَانَ اللَّهِ']);
  });
  it('a typed dhikr gets the generic verse', () => {
    expect(verseFor({ text: 'يا رب', target: 5 }).text).toBe(GENERIC_VERSE.text);
  });
  it('a typed dhikr gets the verse of the dhikr it is, with or without tashkeel', () => {
    expect(verseFor({ text: 'استغفر الله واتوب اليه', target: 5 }).ref).toBe('سورة المزمل ٢٠');
    expect(verseFor({ text: 'اللهم صل على محمد وآل محمد', target: 5 }).ref).toBe('سورة الأحزاب ٥٦');
    expect(verseFor({ text: 'سبحان الله وبحمده', target: 5 }).ref).toBe('سورة الحجر ٩٨');
    expect(verseFor({ text: 'الحمد لله رب العالمين', target: 5 }).ref).toBe('سورة إبراهيم ٧');
    expect(verseFor({ text: 'الله اكبر', target: 5 }).ref).toBe('سورة البقرة ١٨٥');
    expect(verseFor({ text: 'لا حول ولا قوة الا بالله', target: 5 }).ref).toBe('سورة الكهف ٣٩');
    expect(verseFor({ text: 'لَا إِلَٰهَ إِلَّا اللَّهُ', target: 5 }).ref).toBe('سورة محمد ١٩');
  });
});

describe('sources shown under the adhkar', () => {
  it('built-in adhkar carry no hadith-book sources (Quran references stay)', () => {
    const refs = DEFAULT_SESSIONS.flatMap((s) => s.items).map((it) => it.ref || '').filter(Boolean);
    for (const r of refs) expect(r).not.toMatch(/رواه|متفق عليه|حصن المسلم|البخاري|مسلم|الترمذي|أبو داود/);
    expect(refs).toContain('آية الكرسي — سورة البقرة ٢٥٥');
  });

  it('removes those sources from sessions saved before', () => {
    const old = {
      sessions: [{ id: 'after-prayer', name: 'x', scene: 'garden', items: [
        { text: 'لا إله إلا الله', target: 1, ref: 'رواه مسلم' },
        { text: 'سيد', target: 1, ref: 'سيد الاستغفار — رواه البخاري' },
        { text: 'حسبي', target: 7, ref: 'رواه أبو داود' },
        { text: 'آية', target: 1, ref: 'سورة الإخلاص' },
      ] }],
      progress: {},
    };
    const s = loadState(fakeStorage({ [STORAGE_KEY]: JSON.stringify(old) }));
    const items = s.sessions.find((x) => x.id === 'after-prayer').items;
    expect(items[0].ref).toBeUndefined();
    expect(items[1].ref).toBe('سيد الاستغفار');
    expect(items[2].ref).toBeUndefined();
    expect(items[3].ref).toBe('سورة الإخلاص');
    expect(verseFor(items[0]).ref).toBe('سورة محمد ١٩');
  });
});

describe('language and starting from zero', () => {
  it('a new install takes the phone language, saved data from before stays Arabic', () => {
    expect(loadState(fakeStorage(), () => 'fr').settings.lang).toBe('fr');
    const old = { sessions: [{ id: 'free', name: 'x', scene: 'garden', items: [{ text: 'سبحان الله', target: 33 }] }], settings: { sound: false } };
    const s = loadState(fakeStorage({ [STORAGE_KEY]: JSON.stringify(old) }), () => 'en');
    expect(s.settings.lang).toBe('ar');
    expect(s.settings.sound).toBe(false);
  });

  it('a new install starts with every number at zero', () => {
    const s = loadState(fakeStorage());
    expect(s.stats.days).toEqual({});
    expect(Object.values(s.progress).every((p) => p.index === 0 && p.count === 0)).toBe(true);
    expect(s.namesCount).toBe(0);
  });

  it('resetNumbers clears counts, history and progress but keeps sessions and settings', () => {
    let s = loadState(fakeStorage());
    s.stats = addCount(s.stats, '2026-12-01', 'سبحان الله', 40);
    s.progress['zahra'] = { index: 1, count: 10, round: 0 };
    s.namesCount = 30;
    s.settings.sound = false;
    s.lastDone = { sessionId: 'zahra', at: 1 };
    const r = resetNumbers(s);
    expect(r.stats.days).toEqual({});
    expect(r.progress.zahra.count).toBe(0);
    expect(r.progress.zahra.index).toBe(0);
    expect(r.namesCount).toBe(0);
    expect(r.lastDone).toBe(null);
    expect(r.sessions).toBe(s.sessions);
    expect(r.settings.sound).toBe(false);
  });
});

describe('user duas', () => {
  it('keeps the user\'s own duas and drops broken ones', () => {
    const mem = { v: JSON.stringify({ duas: [{ id: 'd1', title: 'لأهلي', text: 'اللهم احفظهم' }, { id: 5 }, null] }) };
    const storage = { getItem: () => mem.v, setItem: () => {} };
    const s = loadState(storage, () => 'ar');
    expect(s.duas).toEqual([{ id: 'd1', title: 'لأهلي', text: 'اللهم احفظهم' }]);
    expect(s.settings.theme).toBe('light');
  });
});

import { normPlace, normPrayer } from '../src/core/store.js';

describe('place and prayer settings', () => {
  it('drops a broken place and keeps a good one', () => {
    expect(normPlace(null)).toBeNull();
    expect(normPlace({ lat: 'x', lng: 2 })).toBeNull();
    expect(normPlace({ name: 'كربلاء', lat: 32.6, lng: 44.03, tz: 'Asia/Baghdad' })).toEqual({ name: 'كربلاء', lat: 32.6, lng: 44.03, tz: 'Asia/Baghdad', auto: false });
  });
  it('limits minute corrections and keeps known methods only', () => {
    const p = normPrayer({ method: 'other', offsets: { fajr: 500, isha: -3 } });
    expect(p.method).toBe('jafari');
    expect(p.offsets.fajr).toBe(60);
    expect(p.offsets.isha).toBe(-3);
  });
});
