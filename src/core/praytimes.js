/**
 * Prayer times, worked out on the phone (no internet), after the PrayTimes.org method.
 * Default: the Jafari method (Leva Institute, Qum): Fajr at 16°, Maghrib when the sun is 4° below
 * the horizon (the eastern redness gone), Isha at 14°, midnight halfway from sunset to Fajr.
 * Times are decimal hours in the place's own time zone.
 */

export const METHODS = {
  jafari: { fajr: 16, maghrib: 4, isha: 14 },
  tehran: { fajr: 17.7, maghrib: 4.5, isha: 14 },
};

/** The times shown, in order. Adhan can be on for the five prayers. */
export const TIME_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'sunset', 'maghrib', 'isha', 'midnight'];
export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const DEG = Math.PI / 180;
const dsin = (d) => Math.sin(d * DEG);
const dcos = (d) => Math.cos(d * DEG);
const dtan = (d) => Math.tan(d * DEG);
const darcsin = (x) => Math.asin(x) / DEG;
const darccos = (x) => Math.acos(x) / DEG;
const darctan2 = (y, x) => Math.atan2(y, x) / DEG;
const darccot = (x) => Math.atan(1 / x) / DEG;
const fix = (a, b) => {
  const r = a - b * Math.floor(a / b);
  return r < 0 ? r + b : r;
};
const fixAngle = (a) => fix(a, 360);
const fixHour = (a) => fix(a, 24);

function julian(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.02 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
  return { declination: darcsin(dsin(e) * dsin(L)), equation: q / 15 - fixHour(RA) };
}

/**
 * Times for one day. `date` = {y, m, d} (the place's calendar day), `place` = {lat, lng},
 * `tz` = hours from UTC, `offsets` = minutes added to each time.
 * Returns { fajr, sunrise, dhuhr, asr, sunset, maghrib, isha, midnight, imsak } in hours (NaN if the sun never gets there).
 */
export function prayerTimes(date, place, tz, method = 'jafari', offsets = {}) {
  const p = METHODS[method] || METHODS.jafari;
  const { lat, lng } = place;
  const jDate = julian(date.y, date.m, date.d) - lng / (15 * 24);
  const midDay = (t) => fixHour(12 - sunPosition(jDate + t).equation);
  const sunAngleTime = (angle, t, ccw) => {
    const decl = sunPosition(jDate + t).declination;
    const noon = midDay(t);
    const tt = darccos((-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat))) / 15;
    return noon + (ccw ? -tt : tt);
  };
  const asrTime = (factor, t) => {
    const decl = sunPosition(jDate + t).declination;
    return sunAngleTime(-darccot(factor + dtan(Math.abs(lat - decl))), t);
  };

  const RISE = 0.833;
  const t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
  const day = (h) => h / 24;
  const raw = {
    fajr: sunAngleTime(p.fajr, day(t.fajr), true),
    sunrise: sunAngleTime(RISE, day(t.sunrise), true),
    dhuhr: midDay(day(t.dhuhr)),
    asr: asrTime(1, day(t.asr)),
    sunset: sunAngleTime(RISE, day(t.sunset)),
    maghrib: sunAngleTime(p.maghrib, day(t.maghrib)),
    isha: sunAngleTime(p.isha, day(t.isha)),
  };

  const out = {};
  for (const k of Object.keys(raw)) out[k] = raw[k] + tz - lng / 15;
  // Places far north: when twilight never ends, use a share of the night (night middle).
  const night = fixHour(out.sunrise - out.sunset);
  if (!Number.isFinite(out.fajr) || fixHour(out.sunrise - out.fajr) > night / 2) out.fajr = out.sunrise - night / 2;
  if (!Number.isFinite(out.isha) || fixHour(out.isha - out.sunset) > night / 2) out.isha = out.sunset + night / 2;
  if (!Number.isFinite(out.maghrib) || fixHour(out.maghrib - out.sunset) > night / 2) out.maghrib = out.sunset + night / 2;
  // Jafari midnight: halfway from sunset to (tomorrow's) Fajr.
  out.midnight = out.sunset + fixHour(out.fajr + 24 - out.sunset) / 2;
  out.imsak = out.fajr - 10 / 60;

  for (const k of Object.keys(out)) {
    const extra = Number(offsets[k]) || 0;
    // Rounded to the minute, like the printed timetables.
    out[k] = Math.floor((out[k] + extra / 60) * 60 + 0.5) / 60;
  }
  return out;
}

/** Hours from UTC for a time zone name at `when` (null = the phone's own zone). */
export function tzHours(tz, when = new Date()) {
  if (!tz) return -when.getTimezoneOffset() / 60;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    }).formatToParts(when);
    const v = (type) => Number(parts.find((x) => x.type === type)?.value);
    const asUtc = Date.UTC(v('year'), v('month') - 1, v('day'), v('hour') % 24, v('minute'), v('second'));
    return Math.round((asUtc - Math.floor(when.getTime() / 1000) * 1000) / 60000) / 60;
  } catch {
    return -when.getTimezoneOffset() / 60;
  }
}

/** The calendar day at the place ({y, m, d}), `addDays` from today. */
export function placeDay(tz, now = new Date(), addDays = 0) {
  const shifted = new Date(now.getTime() + tzHours(tz, now) * 3600e3 + addDays * 86400e3);
  return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate() };
}

/** The real moment (ms) of a time `h` on day {y, m, d} at a place `tz` hours from UTC. */
export function instantOf(day, h, tz) {
  return Date.UTC(day.y, day.m - 1, day.d) + Math.round((h - tz) * 3600e3);
}

/** Times for a place and day, with everything filled from saved settings. */
export function timesFor(place, prayer, now = new Date(), addDays = 0) {
  const day = placeDay(place.tz, now, addDays);
  const tz = tzHours(place.tz, new Date(Date.UTC(day.y, day.m - 1, day.d, 12)));
  return { day, tz, times: prayerTimes(day, place, tz, prayer?.method, prayer?.offsets) };
}

/** The next of the five prayers after `now`: { key, at (ms) }. */
export function nextPrayer(place, prayer, now = new Date()) {
  for (let add = 0; add <= 1; add++) {
    const { day, tz, times } = timesFor(place, prayer, now, add);
    for (const key of PRAYERS) {
      const at = instantOf(day, times[key], tz);
      if (at > now.getTime()) return { key, at };
    }
  }
  return null;
}

/** "4:52" / "16:52" for an hour value (12- or 24-hour clock). */
export function clock(h, h24 = false) {
  if (!Number.isFinite(h)) return '--:--';
  const total = Math.round(fixHour(h) * 60) % 1440;
  const hh = Math.floor(total / 60);
  const mm = String(total % 60).padStart(2, '0');
  if (h24) return `${String(hh).padStart(2, '0')}:${mm}`;
  return `${hh % 12 || 12}:${mm}`;
}

/** Whether a time is in the morning half (for ص / م). */
export const isAm = (h) => fixHour(h) < 12;

/**
 * Adhan alarms for the coming days: [{ at, prayer }], only prayers that have adhan on, after `now`.
 */
export function adhanPlan(place, prayer, now = new Date(), days = 7) {
  const out = [];
  if (!place || !prayer?.adhanOn) return out;
  for (let add = 0; add < days; add++) {
    const { day, tz, times } = timesFor(place, prayer, now, add);
    for (const key of PRAYERS) {
      if (!prayer.adhan?.[key]) continue;
      const at = instantOf(day, times[key], tz);
      if (at > now.getTime()) out.push({ at, prayer: key });
    }
  }
  return out;
}
