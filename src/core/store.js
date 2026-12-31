import { DEFAULT_SESSIONS } from '../data/adhkar.js';
import { emptyStats } from './stats.js';
import { clampProgress } from './session.js';
import { normMemo } from './memorize.js';
import { detectLang, DICTS } from '../i18n/index.js';
import { normSections, dropLostSections } from './sections.js';
import { normPaces } from './auto.js';

export const STORAGE_KEY = 'masbahati:v1';

function defaults(lang = 'ar') {
  return {
    sessions: structuredClone(DEFAULT_SESSIONS),
    sections: [],
    progress: {},
    stats: emptyStats(),
    reminders: [],
    settings: { sound: true, vibration: true, voice: false, tapSound: 'wood', autoMs: 2000, lang, gloss: true, awake: false, scenes: true, theme: 'light', speak: false, speakRate: 1, fontScale: 1, font: 'default', hijriAdjust: 0, volumeTap: false, nextVoice: false, paces: [] },
    duas: [],
    place: null,
    prayer: normPrayer(),
    lastSessionId: DEFAULT_SESSIONS[0].id,
    sky: { level: 0, at: 0 },
    lastDone: null,
    seeded: DEFAULT_SESSIONS.map((s) => s.id),
    namesMemo: normMemo(),
    namesCount: 0,
  };
}

/** Built-in sessions that existed before `seeded` was saved. */
const FIRST_SEEDED = ['after-prayer', 'morning', 'evening', 'free'];

/** Adds built-in sessions that are newer than this person's saved data (each only once, so deleting sticks). */
function addNewDefaults(sessions, seeded) {
  const out = [...sessions];
  DEFAULT_SESSIONS.forEach((d, i) => {
    if (seeded.includes(d.id) || out.some((s) => s.id === d.id)) return;
    out.splice(Math.min(i, out.length), 0, structuredClone(d));
  });
  return out;
}

// Hadith-book names that older versions showed under some adhkar; only Quran references are kept now.
const BOOK_SOURCE = /رواه|متفق عليه|حصن المسلم|البخاري|مسلم|الترمذي|أبو داود/;

/** Drops those sources from saved adhkar ("سيد الاستغفار — رواه البخاري" keeps "سيد الاستغفار"). */
function withoutBookSources(sessions) {
  return sessions.map((s) => ({
    ...s,
    items: (s.items || []).map((it) => {
      if (!it.ref || !BOOK_SOURCE.test(it.ref)) return it;
      const name = it.ref.split('—')[0].trim();
      const { ref, ...rest } = it;
      return name && !BOOK_SOURCE.test(name) ? { ...rest, ref: name } : rest;
    }),
  }));
}

/** أسماء الله الحسنى was once a tasbih (items marked `names`); memorising them has its own section now. */
function withoutNamesTasbih(sessions) {
  return sessions
    .map((s) => ({ ...s, items: (s.items || []).filter((it) => !it.names) }))
    .filter((s) => s.items.length);
}

function storageOrNull() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/** Reads the saved state; anything missing or broken falls back to defaults.
 * A new install takes the phone's language; saved data from before languages existed stays Arabic. */
export function loadState(storage = storageOrNull(), phoneLang = detectLang) {
  const base = defaults();
  let saved = null;
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    saved = raw ? JSON.parse(raw) : null;
  } catch {
    saved = null;
  }
  if (!saved || typeof saved !== 'object') return defaults(phoneLang());

  const seeded = Array.isArray(saved.seeded) ? saved.seeded : FIRST_SEEDED;
  const kept = Array.isArray(saved.sessions) && saved.sessions.length ? saved.sessions : base.sessions;
  const cleaned = withoutNamesTasbih(withoutBookSources(addNewDefaults(kept, seeded)));
  const sections = normSections(saved.sections);
  const sessions = dropLostSections(cleaned.length ? cleaned : base.sessions, sections);
  const progress = {};
  for (const s of sessions) progress[s.id] = clampProgress(s, saved.progress?.[s.id]);

  return {
    sessions,
    sections,
    progress,
    stats: saved.stats && saved.stats.days ? saved.stats : base.stats,
    reminders: Array.isArray(saved.reminders) ? saved.reminders.filter((r) => sessions.some((s) => s.id === r.sessionId)) : [],
    settings: withLang({ ...base.settings, ...(saved.settings || {}) }),
    lastSessionId: sessions.some((s) => s.id === saved.lastSessionId) ? saved.lastSessionId : sessions[0].id,
    seeded: base.seeded,
    sky: saved.sky && typeof saved.sky.level === 'number' ? saved.sky : base.sky,
    lastDone: saved.lastDone && typeof saved.lastDone.sessionId === 'string' ? saved.lastDone : null,
    namesMemo: normMemo(saved.namesMemo),
    duas: Array.isArray(saved.duas) ? saved.duas.filter((d) => d && typeof d.id === 'string' && typeof d.text === 'string').map((d) => ({ id: d.id, title: String(d.title || ''), text: d.text })) : [],
    place: normPlace(saved.place),
    prayer: normPrayer(saved.prayer),
    namesCount: Number.isInteger(saved.namesCount) ? Math.min(99, Math.max(0, saved.namesCount)) : 0,
  };
}

/** Where prayer times are worked out: { name, lat, lng, tz (time zone name, or null = the phone's) }. */
export function normPlace(p) {
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng) || Math.abs(p.lat) > 90 || Math.abs(p.lng) > 180) return null;
  return { name: String(p.name || ''), lat: p.lat, lng: p.lng, tz: typeof p.tz === 'string' && p.tz ? p.tz : null, auto: !!p.auto };
}

const PRAYER_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'sunset', 'maghrib', 'isha', 'midnight'];

/** Prayer settings: method, minutes added to each time, adhan on/off per prayer, the adhan sound. */
export function normPrayer(p = {}) {
  const offsets = {};
  for (const k of PRAYER_KEYS) {
    const v = Math.round(Number(p?.offsets?.[k]) || 0);
    offsets[k] = Math.max(-60, Math.min(60, v));
  }
  const def = { fajr: true, dhuhr: true, asr: false, maghrib: true, isha: false };
  const adhan = {};
  for (const k of Object.keys(def)) adhan[k] = typeof p?.adhan?.[k] === 'boolean' ? p.adhan[k] : def[k];
  return {
    method: p?.method === 'tehran' ? 'tehran' : 'jafari',
    offsets,
    adhan,
    adhanOn: p?.adhanOn !== false,
    adhanSound: typeof p?.adhanSound === 'string' ? p.adhanSound : '',
    whenSilent: p?.whenSilent !== false,
    h24: !!p?.h24,
  };
}

function withLang(settings) {
  const s = { ...settings, paces: normPaces(settings.paces) };
  return DICTS[s.lang] ? s : { ...s, lang: 'ar' };
}

/** «تصفير كل الأرقام»: every count, the history and the streaks go back to zero; sessions and settings stay. */
export function resetNumbers(state) {
  const progress = {};
  for (const s of state.sessions) progress[s.id] = clampProgress(s, undefined);
  return { ...state, progress, stats: emptyStats(), sky: { level: 0, at: 0 }, lastDone: null, namesCount: 0 };
}

export function saveState(state, storage = storageOrNull()) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable: keep running with in-memory state.
  }
}
