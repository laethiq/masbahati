/**
 * The Hijri date. The phone's calendar (Umm al-Qura) can be a day off the sighting in Najaf,
 * so the person moves it by `adjust` days («تصحيح التاريخ الهجري»).
 */
import { OCCASIONS } from '../data/occasions.js';

export const HIJRI_MONTHS_AR = [
  'محرم الحرام', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'شهر رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
];
export const HIJRI_MONTHS_EN = [
  'Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Akhir', 'Jumada al-Ula', 'Jumada al-Akhira',
  'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhu al-Qada', 'Dhu al-Hijja',
];

let fmtCache = null;
const fmt = () => (fmtCache ??= new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }));

/** Local calendar day `date` (+ `adjust` days) as Hijri { d, m, y }. */
export function hijri(date, adjust = 0) {
  const at = new Date(date.getFullYear(), date.getMonth(), date.getDate() + (Number(adjust) || 0), 12);
  const parts = fmt().formatToParts(at);
  const get = (type) => Number(parts.find((p) => p.type === type)?.value);
  return { d: get('day'), m: get('month'), y: get('year') || get('relatedYear') };
}

/** Whether `date` is the last day of its Hijri month. */
export function isLastDay(date, adjust = 0) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return hijri(next, adjust).d === 1;
}

export function monthName(m, lang = 'ar') {
  return (lang === 'ar' ? HIJRI_MONTHS_AR : HIJRI_MONTHS_EN)[m - 1] || '';
}

/** "14 جمادى الآخرة 1448هـ". */
export function hijriLabel(date, adjust = 0, lang = 'ar') {
  const h = hijri(date, adjust);
  return lang === 'ar' ? `${h.d} ${monthName(h.m, 'ar')} ${h.y}هـ` : `${h.d} ${monthName(h.m, 'en')} ${h.y} AH`;
}

/** The occasions of a local day. */
export function occasionsOn(date, adjust = 0) {
  const h = hijri(date, adjust);
  const last = isLastDay(date, adjust);
  return OCCASIONS.filter((o) => o.m === h.m && (o.d === h.d || (o.d === 'last' && last)));
}

/** The days of Hijri month {m, y} as local dates, in order. */
export function monthDays(m, y, adjust = 0, around = new Date()) {
  // Months are 29–30 days; the month's start is within ±~12 months of `around`: step there, then collect.
  const here = hijri(around, adjust);
  const monthsAway = (y - here.y) * 12 + (m - here.m);
  const start = new Date(around.getFullYear(), around.getMonth(), around.getDate() + Math.round(monthsAway * 29.53) - here.d - 3);
  const out = [];
  for (let i = 0; i < 40; i++) {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const h = hijri(day, adjust);
    if (h.m === m && h.y === y) out.push({ date: day, d: h.d });
    else if (out.length) break;
  }
  return out;
}

/** The occasions of a Hijri month with their local dates: [{ date, d, o }]. */
export function monthOccasions(m, y, adjust = 0, around = new Date()) {
  const days = monthDays(m, y, adjust, around);
  const lastD = days.length ? days[days.length - 1].d : 30;
  const out = [];
  for (const o of OCCASIONS) {
    if (o.m !== m) continue;
    const d = o.d === 'last' ? lastD : o.d;
    const day = days.find((x) => x.d === d);
    if (day) out.push({ date: day.date, d, o });
  }
  return out.sort((a, b) => a.d - b.d);
}

/** The next occasion from today on (today included): { date, o, inDays }. */
export function nextOccasion(today = new Date(), adjust = 0) {
  for (let i = 0; i < 120; i++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const list = occasionsOn(day, adjust);
    if (list.length) return { date: day, o: list[0], inDays: i };
  }
  return null;
}

/** Occasion text in the app's language (Arabic or English; other languages read the English). */
export const occasionText = (o, lang = 'ar') => (lang === 'ar' ? o.ar : o.en);
