// The app's languages. The adhkar themselves always stay in Arabic; everything around them follows the language.
import ar from './ar.js';
import en from './en.js';
import fa from './fa.js';
import ur from './ur.js';
import tr from './tr.js';
import fr from './fr.js';

export const LANGS = [
  { id: 'ar', name: 'العربية', en: 'Arabic', dir: 'rtl' },
  { id: 'en', name: 'English', en: 'English', dir: 'ltr' },
  { id: 'fa', name: 'فارسی', en: 'Persian', dir: 'rtl' },
  { id: 'ur', name: 'اردو', en: 'Urdu', dir: 'rtl' },
  { id: 'tr', name: 'Türkçe', en: 'Turkish', dir: 'ltr' },
  { id: 'fr', name: 'Français', en: 'French', dir: 'ltr' },
];

export const DICTS = { ar, en, fa, ur, tr, fr };

let current = 'ar';

export const lang = () => current;
export const isRtl = (id = current) => (LANGS.find((l) => l.id === id)?.dir ?? 'rtl') === 'rtl';
/** Locale for Intl (dates, weekdays); digits stay Latin like the rest of the app. */
export const locale = (id = current) => `${id}-u-nu-latn`;

export function setLang(id) {
  current = DICTS[id] ? id : 'ar';
  const root = globalThis.document?.documentElement;
  if (root) {
    root.lang = current;
    root.dir = isRtl() ? 'rtl' : 'ltr';
  }
  return current;
}

/** The phone's language if the app has it, else English (an Arabic phone gets Arabic). */
export function detectLang(langs = globalThis.navigator?.languages ?? [globalThis.navigator?.language]) {
  for (const l of langs || []) {
    const id = String(l || '').toLowerCase().split(/[-_]/)[0];
    if (DICTS[id]) return id;
  }
  return 'en';
}

/** Text for key in the current language ({x} filled from vars); falls back to English, then Arabic. */
export function t(key, vars) {
  let s = DICTS[current][key] ?? en[key] ?? ar[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return s;
}

/** "1 dhikr", "ذكران", "5 adhkar". */
export function tDhikrs(n) {
  if (n === 1) return t('dhikrs1');
  if (n === 2 && DICTS[current].dhikrs2) return t('dhikrs2');
  return t('dhikrsN', { n });
}
