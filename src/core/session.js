/**
 * Pure tasbih logic. A session is a list of items; progress is { index, count }.
 * An item's target is a positive integer, or null for "بلا حد".
 */

export const RING_MAX = 33;
/** A target up to this many gets its own ring (34 takbir: one ring, no «lap» sound at 33). */
export const RING_FIT = 40;
const START = Object.freeze({ index: 0, count: 0 });

/** One tasbih. Returns the new progress, the item that got the tap, and what happened. */
export function tap(session, p) {
  const item = session.items[p.index];
  const count = p.count + 1;
  const events = ['tap'];
  let progress = { index: p.index, count };

  if (item.target !== null && count >= item.target) {
    events.push('dhikrComplete');
    if (p.index + 1 < session.items.length) {
      progress = { index: p.index + 1, count: 0 };
    } else {
      events.push('sessionComplete');
      progress = { ...START };
    }
  }
  const sessionTotal = events.includes('sessionComplete')
    ? session.items.reduce((sum, it) => sum + (it.target || 0), 0)
    : sessionDone(session, progress);
  return { progress, item, events, sessionTotal };
}

/** Removes the last tasbih. Returns null when there is nothing to undo. */
export function undo(session, p) {
  if (p.count > 0) return { progress: { index: p.index, count: p.count - 1 }, item: session.items[p.index] };
  if (p.index === 0) return null;
  const prev = session.items[p.index - 1];
  if (prev.target === null) return { progress: { index: p.index - 1, count: 0 }, item: prev };
  return { progress: { index: p.index - 1, count: prev.target - 1 }, item: prev };
}

/** Moves to the next dhikr (used for unlimited items); wraps to the start after the last. */
export function skip(session, p) {
  return p.index + 1 < session.items.length ? { index: p.index + 1, count: 0 } : { ...START };
}

/** Makes saved progress valid for the (possibly edited) session. */
export function clampProgress(session, p) {
  if (!p || !Number.isInteger(p.index) || !Number.isInteger(p.count)) return { ...START };
  const item = session.items[p.index];
  if (!item || p.index < 0 || p.count < 0) return { ...START };
  if (item.target !== null && p.count >= item.target) return { ...START };
  return { index: p.index, count: p.count };
}

export function ringSize(target) {
  return target && target <= RING_FIT ? target : RING_MAX;
}

/** How many beads the ring has, how many are lit, and which lap we are on. */
export function ringView(count, target) {
  const size = ringSize(target);
  if (target !== null && target <= RING_FIT) return { size, lit: Math.min(count, size), lap: 1 };
  return { size, lit: count % size, lap: Math.floor(count / size) + 1 };
}

/**
 * Rounds of the string said before item `index`: one for a short dhikr, one per full 33 of a long one.
 * The beads' colour grows with it (ui/beads.js). index = items.length: all of the session.
 */
export function roundsBefore(session, index) {
  let n = 0;
  for (let i = 0; i < Math.min(index, session.items.length); i++) {
    const target = session.items[i].target;
    if (target === null) continue;
    n += target <= RING_FIT ? 1 : Math.max(1, Math.floor(target / RING_MAX));
  }
  return n;
}

/** Sum of all targets, or null when any item is unlimited. */
export function sessionTarget(session) {
  let sum = 0;
  for (const it of session.items) {
    if (it.target === null) return null;
    sum += it.target;
  }
  return sum;
}

/** Taps completed so far in the current run of the session. */
export function sessionDone(session, p) {
  let done = 0;
  for (let i = 0; i < p.index; i++) done += session.items[i].target || 0;
  return done + p.count;
}

/**
 * What the scenes should show for this progress.
 * ring: beads in the ring; planted: one sprout per lit bead (so every tap plants one);
 * forest: finished rounds so far (one per finished dhikr, plus one per full lap of a long or unlimited dhikr);
 * fraction: 0..1 of the way through the session (unlimited sessions cycle with the ring).
 */
export function sceneView(session, p) {
  const item = session.items[p.index];
  const r = ringView(p.count, item.target);
  const total = sessionTarget(session);
  return {
    ring: r.size,
    planted: r.lit,
    forest: p.index + r.lap - 1,
    fraction: total === null ? r.lit / r.size : sessionDone(session, p) / total,
  };
}
