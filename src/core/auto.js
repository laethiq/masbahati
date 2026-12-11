/**
 * «تلقائي»: the app taps by itself at a steady pace. The pace is chosen (seconds), or learned:
 * the person reads the dhikr and taps after each time, LEARN_TAPS times; the pace is the
 * average time between those taps.
 */

export const LEARN_TAPS = 4;
export const AUTO_MIN = 400; // ms
export const AUTO_MAX = 60000;

/** Pace in ms, kept in range and rounded to 50 ms. */
export function clampPace(ms) {
  return Math.min(AUTO_MAX, Math.max(AUTO_MIN, Math.round(ms / 50) * 50));
}

/**
 * The pace learned from tap times (ms, in order). A gap more than twice the middle one is a
 * pause (looked away, lost count…) and is left out. null with fewer than two taps.
 */
export function paceFrom(times) {
  if (!Array.isArray(times) || times.length < 2) return null;
  const gaps = [];
  for (let i = 1; i < times.length; i++) gaps.push(times[i] - times[i - 1]);
  const sorted = [...gaps].sort((a, b) => a - b);
  const mid = sorted[Math.floor((sorted.length - 1) / 2)];
  const kept = gaps.filter((g) => g <= mid * 2);
  return clampPace(kept.reduce((a, b) => a + b, 0) / kept.length);
}

/** «سرعاتي»: paces the person saved (typed or learned), each with an optional name. */
export const MAX_PACES = 12;
export const PACE_NAME_MAX = 30;

/** Saved paces as [{ ms, name }]: kept in range, no two with the same pace, at most MAX_PACES. */
export function normPaces(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const p of list) {
    const ms = Number(p?.ms);
    if (!Number.isFinite(ms) || ms <= 0) continue;
    const pace = { ms: clampPace(ms), name: String(p?.name ?? '').trim().slice(0, PACE_NAME_MAX) };
    if (out.some((x) => x.ms === pace.ms)) continue;
    out.push(pace);
    if (out.length === MAX_PACES) break;
  }
  return out;
}

/**
 * Saves a pace at the front of the list. The same pace saved again keeps one entry: a new name
 * replaces the old one, an empty name keeps it.
 */
export function addPace(list, ms, name = '') {
  const pace = normPaces([{ ms, name }])[0];
  if (!pace) return normPaces(list);
  const old = normPaces(list);
  const same = old.find((x) => x.ms === pace.ms);
  if (same && !pace.name) pace.name = same.name;
  return normPaces([pace, ...old.filter((x) => x.ms !== pace.ms)]);
}

export function removePace(list, ms) {
  return normPaces(list).filter((x) => x.ms !== ms);
}
