import { readdirSync, readFileSync } from 'node:fs';
import { describe, it, expect, afterEach } from 'vitest';
import { LANGS, DICTS, t, setLang, detectLang, tDhikrs, isRtl } from '../src/i18n/index.js';
import { glossFor, refFor, verseMeaning, sessionName } from '../src/i18n/gloss.js';
import { NAMES_I18N, nameGloss, NAMES_HADITH_TR } from '../src/i18n/names.js';
import { NAMES } from '../src/data/names.js';
import { CATALOG, DEFAULT_SESSIONS } from '../src/data/adhkar.js';
import { kindOf, endFor, endMeaning, ENDS } from '../src/data/ends.js';

afterEach(() => setLang('ar'));

describe('end cards for more adhkar', () => {
  it('knows the four of al-Khiṣāl, the planting hadith and the basmala', async () => {
    const { kindOf, endFor } = await import('../src/data/ends.js');
    expect(kindOf('سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ')).toBe('baqiyat');
    expect(kindOf('حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ')).toBe('hasbala');
    expect(kindOf('لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ')).toBe('yunus');
    expect(kindOf('مَا شَاءَ اللَّهُ لَا قُوَّةَ إِلَّا بِاللَّهِ')).toBe('mashallah');
    expect(kindOf('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')).toBe('basmala');
    expect(kindOf('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ')).toBe('tasbih');
    expect(endFor({ id: 'x', items: [{ text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ' }] }).ref).toContain('الخصال');
  });
});

describe('languages', () => {
  it('has six languages, each with every key of the English file', () => {
    expect(LANGS.map((l) => l.id)).toEqual(['ar', 'en', 'fa', 'ur', 'tr', 'fr']);
    const keys = Object.keys(DICTS.en);
    for (const l of LANGS) {
      const d = DICTS[l.id];
      expect(keys.filter((k) => !(k in d)), l.id).toEqual([]);
      expect(Object.values(d).every((v) => typeof v === 'string' && v.length > 0), l.id).toBe(true);
    }
  });

  it('has every text the app asks for (a missing one would show its key on the screen)', () => {
    const files = readdirSync('src', { recursive: true }).map(String).filter((f) => f.endsWith('.js') && !f.startsWith('i18n'));
    // t('key') and t(on ? 'key' : 'other')
    const asked = files.flatMap((f) => [...readFileSync(`src/${f}`, 'utf8').matchAll(/\bt\((?:[^'()]{0,40}\?\s*'([\w.]+)'\s*:\s*)?'([\w.]+)'/g)].flatMap((m) => [m[1], m[2]]));
    const keys = [...new Set(asked.filter(Boolean))];
    expect(keys.length).toBeGreaterThan(200);
    expect(keys.filter((k) => !(k in DICTS.en))).toEqual([]);
  });

  it('keeps the same {placeholders} in every language', () => {
    const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
    for (const l of LANGS) {
      for (const [k, v] of Object.entries(DICTS.en)) expect(vars(DICTS[l.id][k]), `${l.id} ${k}`).toBe(vars(v));
    }
  });

  it('fills placeholders and falls back to English then the key', () => {
    setLang('fr');
    expect(t('c.lap', { n: 3 })).toBe('Tour 3');
    expect(t('no.such.key')).toBe('no.such.key');
  });

  it('counts adhkar in words', () => {
    expect(tDhikrs(1)).toBe('ذكر واحد');
    expect(tDhikrs(2)).toBe('ذكران');
    setLang('en');
    expect(tDhikrs(2)).toBe('2 adhkar');
  });

  it('knows the writing direction', () => {
    expect(isRtl('ar')).toBe(true);
    expect(isRtl('ur')).toBe(true);
    expect(isRtl('fr')).toBe(false);
  });

  it('takes the phone language when the app has it, else English', () => {
    expect(detectLang(['ar-IQ'])).toBe('ar');
    expect(detectLang(['de-DE', 'tr-TR'])).toBe('tr');
    expect(detectLang(['ja'])).toBe('en');
    expect(detectLang([])).toBe('en');
  });
});

describe('pronunciation and meaning of the adhkar', () => {
  it('knows every dhikr the app offers', () => {
    const texts = [...CATALOG.map((c) => c.text), ...DEFAULT_SESSIONS.flatMap((s) => s.items.map((i) => i.text))];
    for (const text of texts) expect(glossFor(text, 'en'), text).not.toBe(null);
  });

  it('gives Latin letters only to Latin-letter languages', () => {
    expect(glossFor('سُبْحَانَ اللَّهِ', 'en')).toEqual({ lat: 'Subḥāna llāh', mean: 'Glory be to Allah' });
    expect(glossFor('سبحان الله', 'fa')).toEqual({ lat: '', mean: 'پاک و منزه است خدا' });
    expect(glossFor('سبحان الله', 'ar')).toBe(null);
    expect(glossFor('ذكر من عندي', 'en')).toBe(null);
  });

  it('tells «سبحان الله» from the longer adhkar that start with it', () => {
    expect(glossFor('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'en').mean).toBe('Glory and praise be to Allah');
    expect(glossFor('اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَآلِ مُحَمَّدٍ', 'en').mean).toContain('family of Muhammad');
  });

  it('writes Quran references in Latin letters for en/fr/tr only', () => {
    expect(refFor('سورة إبراهيم ٧', 'en')).toBe('Quran 14:7 · Ibrāhīm');
    expect(refFor('آية الكرسي — سورة البقرة ٢٥٥', 'fr')).toBe('Āyat al-Kursī — Coran 2:255 · al-Baqara');
    expect(refFor('سورة الإخلاص', 'tr')).toBe('Kur’an 112 · al-Ikhlāṣ');
    expect(refFor('سورة إبراهيم ٧', 'fa')).toBe('سورة إبراهيم ٧');
    expect(verseMeaning('سورة الرعد ٢٨', 'en')).toContain('hearts find rest');
    expect(verseMeaning('سورة الرعد ٢٨', 'ar')).toBe('');
  });

  it('shows built-in session names in the chosen language until renamed', () => {
    setLang('en');
    expect(sessionName(DEFAULT_SESSIONS[1])).toBe(DICTS.en['sess.zahra']);
    expect(sessionName({ id: 'zahra', name: 'تسبيحتي' })).toBe('تسبيحتي');
  });
});

describe('the 99 Names in other languages', () => {
  it('has a row for each Name, in the same order', () => {
    expect(NAMES_I18N).toHaveLength(99);
    NAMES_I18N.forEach((row, i) => {
      expect(row[0], `row ${i + 1}`).toBe(NAMES[i].name);
      expect(row).toHaveLength(7);
      expect(row.every((x) => x.length > 0)).toBe(true);
    });
  });

  it('gives the meaning in the chosen language, the Arabic one in Arabic', () => {
    expect(nameGloss(6, 'يسمع كل شيء', 'en')).toEqual({ lat: 'as-Samīʿ', mean: 'The All-Hearing' });
    expect(nameGloss(6, 'يسمع كل شيء', 'ar').mean).toBe('يسمع كل شيء');
    expect(Object.keys(NAMES_HADITH_TR)).toEqual(['en', 'fr', 'tr', 'fa', 'ur']);
  });
});

describe('the end card follows the dhikr', () => {
  const S = (...texts) => ({ id: 'x', items: texts.map((text) => ({ text, target: 33 })) });

  it('knows what each dhikr is', () => {
    expect(kindOf('اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَآلِ مُحَمَّدٍ')).toBe('salawat');
    expect(kindOf('اللهم صلي على محمد')).toBe('salawat');
    expect(kindOf('اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَىٰ نَبِيِّنَا مُحَمَّدٍ')).toBe('salawat');
    expect(kindOf('أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ')).toBe('istighfar');
    expect(kindOf('لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ')).toBe('hawqala');
    expect(kindOf('سُبْحَانَ اللَّهِ')).toBe('tasbih');
    expect(kindOf('ذكر من عندي')).toBe(null);
  });

  it('salawat gets the hadith that salawat destroys sins (al-Riḍā, ʿUyūn)', () => {
    const e = endFor(S('اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ'));
    expect(e).toBe(ENDS.salawat);
    expect(e.text).toContain('تَهْدِمُ الذُّنُوبَ');
    expect(e.ref).toBe('الإمام الرضا عليه السلام — عيون أخبار الرضا');
  });

  it('only تسبيح الزهراء gets the Zahra hadith', () => {
    expect(endFor(DEFAULT_SESSIONS[1])).toBe(ENDS.zahra);
    expect(endFor(S('اللَّهُ أَكْبَرُ', 'الْحَمْدُ لِلَّهِ', 'سُبْحَانَ اللَّهِ'))).toBe(ENDS.zahra);
    expect(endFor(S('أَسْتَغْفِرُ اللَّهَ'))).toBe(ENDS.istighfar);
    expect(endFor(S('الْحَمْدُ لِلَّهِ'))).toBe(ENDS.hamd);
    expect(endFor(S('لَا إِلَٰهَ إِلَّا اللَّهُ'))).toBe(ENDS.tahlil);
    expect(endFor(DEFAULT_SESSIONS[0])).toBe(ENDS.tasbih);
    expect(endFor(DEFAULT_SESSIONS[2])).toBe(ENDS.generic);
    expect(endFor(S('ذكر من عندي'))).toBe(ENDS.generic);
  });

  it('has its meaning in every other language', () => {
    for (const e of Object.values(ENDS)) {
      for (const id of ['en', 'fr', 'tr', 'fa', 'ur']) expect(endMeaning(e, id).mean.length).toBeGreaterThan(10);
      expect(endMeaning(e, 'ar')).toBe(null);
    }
  });
});
