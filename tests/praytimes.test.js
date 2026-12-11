import { describe, it, expect } from 'vitest';
import { prayerTimes, clock, nextPrayer, adhanPlan, tzHours, placeDay, instantOf } from '../src/core/praytimes.js';

const baghdad = { lat: 33.3152, lng: 44.3661, tz: 'Asia/Baghdad' };

describe('prayer times (Jafari)', () => {
  it('matches the Jafari timetable for Baghdad (5 Dec 2026)', () => {
    const t = prayerTimes({ y: 2026, m: 12, d: 5 }, baghdad, 3);
    expect(clock(t.fajr, true)).toBe('05:33');
    expect(clock(t.sunrise, true)).toBe('06:51');
    expect(clock(t.dhuhr, true)).toBe('11:53');
    expect(clock(t.sunset, true)).toBe('16:55');
    expect(clock(t.maghrib, true)).toBe('17:12');
    expect(clock(t.isha, true)).toBe('18:03');
    expect(clock(t.midnight, true)).toBe('23:14');
  });

  it('adds the minute offsets', () => {
    const a = prayerTimes({ y: 2026, m: 12, d: 5 }, baghdad, 3, 'jafari', { maghrib: 2 });
    expect(clock(a.maghrib, true)).toBe('17:14');
  });

  it('knows the time zone of a named place', () => {
    expect(tzHours('Asia/Baghdad', new Date(Date.UTC(2026, 11, 5, 12)))).toBe(3);
    expect(tzHours('Asia/Tehran', new Date(Date.UTC(2026, 11, 5, 12)))).toBe(3.5);
  });

  it('finds the next prayer and plans the adhan', () => {
    const now = new Date(Date.UTC(2026, 11, 5, 12, 0)); // 15:00 in Baghdad
    const n = nextPrayer(baghdad, { method: 'jafari' }, now);
    expect(n.key).toBe('maghrib');
    const day = placeDay('Asia/Baghdad', now);
    expect(day).toEqual({ y: 2026, m: 12, d: 5 });
    expect(n.at).toBe(instantOf(day, 17 + 12 / 60, 3));
    const plan = adhanPlan(baghdad, { method: 'jafari', adhanOn: true, adhan: { fajr: true, dhuhr: true, maghrib: true } }, now, 2);
    expect(plan[0].prayer).toBe('maghrib');
    expect(plan.map((p) => p.prayer)).toEqual(['maghrib', 'fajr', 'dhuhr', 'maghrib']);
    expect(adhanPlan(baghdad, { adhanOn: false }, now)).toEqual([]);
  });

  it('writes 12-hour times', () => {
    expect(clock(17.2)).toBe('5:12');
    expect(clock(0.5)).toBe('12:30');
  });
});
