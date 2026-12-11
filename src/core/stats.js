import { normalizeDhikr } from './text.js';

/** @returns {{days: Record<string, Record<string, number>>, labels: Record<string, string>}} */
export function emptyStats() {
  return { days: {}, labels: {} };
}

/** Adds `delta` taps of `text` on `dateKey`. Returns a new object; a day value never goes below 0. */
export function addCount(stats, dateKey, text, delta) {
  const key = normalizeDhikr(text);
  const day = { ...(stats.days[dateKey] || {}) };
  day[key] = Math.max(0, (day[key] || 0) + delta);
  const labels = key in stats.labels ? stats.labels : { ...stats.labels, [key]: text };
  return { days: { ...stats.days, [dateKey]: day }, labels };
}

/** One row per dhikr: all-time total and today's count, highest total first. */
export function totals(stats, todayKey) {
  const sums = {};
  for (const day of Object.values(stats.days)) {
    for (const [key, n] of Object.entries(day)) sums[key] = (sums[key] || 0) + n;
  }
  const today = stats.days[todayKey] || {};
  return Object.entries(sums)
    .filter(([, total]) => total > 0)
    .map(([key, total]) => ({ key, text: stats.labels[key] || key, total, today: today[key] || 0 }))
    .sort((a, b) => b.total - a.total);
}

// ---------- History (السجل) ----------

const toUtc = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fromUtc = (d) => d.toISOString().slice(0, 10);

/** The YYYY-MM-DD key n days after (or before) key. */
export function addDays(key, n) {
  const d = toUtc(key);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUtc(d);
}

/** Every tasbih of one day. */
export function dayTotal(stats, key) {
  return Object.values(stats.days[key] || {}).reduce((s, n) => s + n, 0);
}

/** Days in a row with dhikr up to today; if today has none yet, the run up to yesterday still counts. */
export function streak(stats, todayKey) {
  const today = dayTotal(stats, todayKey) > 0;
  let key = today ? todayKey : addDays(todayKey, -1);
  let days = 0;
  while (dayTotal(stats, key) > 0) { days++; key = addDays(key, -1); }
  return { days, today };
}

/** The longest run of days in a row with dhikr. */
export function bestStreak(stats) {
  const keys = Object.keys(stats.days).filter((k) => dayTotal(stats, k) > 0).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const k of keys) {
    run = prev && addDays(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}

/** Each day's total in a month (month 1–12). */
export function monthDays(stats, year, month) {
  const n = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, '0');
  return Array.from({ length: n }, (_, i) => dayTotal(stats, `${year}-${mm}-${String(i + 1).padStart(2, '0')}`));
}

/** The seven day keys of the week holding key; firstDay 0 = Sunday … 6 = Saturday. */
export function weekKeys(key, firstDay = 6) {
  const back = (toUtc(key).getUTCDay() - firstDay + 7) % 7;
  const start = addDays(key, -back);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** The dhikr said most of all, or null. */
export function mostSaid(stats) {
  return totals(stats, '')[0] ?? null;
}
