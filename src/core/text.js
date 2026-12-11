// Arabic diacritics (tashkeel), superscript alef, Quranic marks, tatweel.
const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** Key used to merge the same dhikr written with or without tashkeel. */
export function normalizeDhikr(text) {
  return String(text).replace(MARKS, '').replace(/\s+/g, ' ').trim();
}
