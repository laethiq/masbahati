/**
 * The sky of «الرجل» scene follows real time: tasbih brings the day, and when you stop,
 * the sun sets slowly and the night (with the moon) comes back.
 * sky = { level: 0 night … 1 full day, at: time of the last tasbih (ms) }
 */
export const SKY_GRACE = 15 * 60 * 1000; // daylight holds this long after the last tasbih
export const SKY_FALL = 2 * 60 * 60 * 1000; // then full day → night takes this long

const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** How light the sky is at `now`. */
export function skyLevel(sky, now) {
  if (!sky || typeof sky.level !== 'number') return 0;
  const idle = now - (sky.at || 0) - SKY_GRACE;
  return clamp01(idle > 0 ? sky.level - idle / SKY_FALL : sky.level);
}

/** Adds (or removes, for undo) light on a tasbih. */
export function skyStep(sky, now, delta) {
  return { level: clamp01(skyLevel(sky, now) + delta), at: now };
}

/** «الرجل وحمل الذنوب»: the sky follows this session only — night when it starts,
 * the sun rises with each tasbih, full day when it is done; starting again brings the night back. */
export function sessionSky(fraction) {
  return Number.isFinite(fraction) ? clamp01(fraction) : 0;
}
