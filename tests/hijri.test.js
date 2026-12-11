import { describe, it, expect } from 'vitest';
import { hijri, hijriLabel, occasionsOn, monthOccasions, nextOccasion, isLastDay } from '../src/core/hijri.js';

describe('hijri date', () => {
  it('reads the Umm al-Qura date and moves it by the adjustment', () => {
    const d = new Date(2026, 11, 5);
    const h = hijri(d);
    expect(h.y).toBe(1448);
    expect(hijri(d, 1).d).toBe(h.d === 30 ? 1 : h.d + 1 > 30 ? 1 : hijri(new Date(2026, 11, 6)).d);
    expect(hijriLabel(d)).toMatch(/1448هـ$/);
  });

  it('finds Ashura on 10 Muharram', () => {
    // Walk a year and find the day that is 10 Muharram.
    let found = null;
    for (let i = 0; i < 400 && !found; i++) {
      const day = new Date(2026, 0, 1 + i);
      const h = hijri(day);
      if (h.m === 1 && h.d === 10) found = day;
    }
    expect(found).not.toBeNull();
    expect(occasionsOn(found).some((o) => o.ar.includes('عاشوراء'))).toBe(true);
  });

  it('puts «last day» occasions on the month’s last day', () => {
    const list = monthOccasions(2, 1448, 0, new Date(2026, 6, 1));
    const rida = list.find((x) => x.o.ar.includes('الرضا'));
    expect(rida).toBeTruthy();
    expect(isLastDay(rida.date)).toBe(true);
    expect(list.map((x) => x.d)).toEqual([...list.map((x) => x.d)].sort((a, b) => a - b));
  });

  it('gives the next occasion within days', () => {
    const n = nextOccasion(new Date(2026, 11, 5));
    expect(n.inDays).toBeGreaterThanOrEqual(0);
    expect(n.inDays).toBeLessThan(60);
  });
});
