import { describe, it, expect } from 'vitest';
import { localDateKey } from '../src/core/date.js';
import { normalizeDhikr } from '../src/core/text.js';
import { addCount, totals, emptyStats } from '../src/core/stats.js';

describe('localDateKey', () => {
  it('uses the local calendar date, not UTC', () => {
    expect(localDateKey(new Date(2026, 11, 5, 1, 0))).toBe('2026-12-05');
    expect(localDateKey(new Date(2026, 0, 9, 23, 59))).toBe('2026-01-09');
  });
});

describe('normalizeDhikr', () => {
  it('ignores tashkeel and extra spaces', () => {
    expect(normalizeDhikr('سُبْحَانَ  اللَّهِ ')).toBe(normalizeDhikr('سبحان الله'));
    expect(normalizeDhikr('سبحان الله')).toBe('سبحان الله');
  });
});

describe('stats', () => {
  it('sums the same dhikr over two days', () => {
    let s = emptyStats();
    s = addCount(s, '2026-12-03', 'اللهم صل على محمد', 100);
    s = addCount(s, '2026-12-04', 'اللهم صل على محمد', 100);
    const rows = totals(s, '2026-12-04');
    expect(rows).toHaveLength(1);
    expect(rows[0].total).toBe(200);
    expect(rows[0].today).toBe(100);
    expect(rows[0].text).toBe('اللهم صل على محمد');
  });

  it('never goes below zero on undo', () => {
    let s = addCount(emptyStats(), '2026-12-04', 'الحمد لله', -1);
    expect(totals(s, '2026-12-04')[0]?.total ?? 0).toBe(0);
  });

  it('merges a dhikr written with and without tashkeel', () => {
    let s = emptyStats();
    s = addCount(s, '2026-12-04', 'سُبْحَانَ اللَّهِ', 3);
    s = addCount(s, '2026-12-04', 'سبحان الله', 2);
    const rows = totals(s, '2026-12-04');
    expect(rows).toHaveLength(1);
    expect(rows[0].total).toBe(5);
  });

  it('does not mutate the input and sorts by total', () => {
    const s0 = emptyStats();
    let s = addCount(s0, '2026-12-04', 'الله أكبر', 1);
    s = addCount(s, '2026-12-04', 'الحمد لله', 5);
    expect(s0.days).toEqual({});
    expect(totals(s, '2026-12-04').map((r) => r.total)).toEqual([5, 1]);
  });
});

import { addDays, dayTotal, streak, bestStreak, monthDays, mostSaid, weekKeys } from '../src/core/stats.js';

describe('history', () => {
  const st = (days) => ({ days, labels: {} });
  const data = st({
    '2026-11-28': { a: 5 },
    '2026-11-29': { a: 0 },
    '2026-11-30': { a: 3, b: 2 },
    '2026-12-01': { b: 10 },
    '2026-12-02': { a: 1 },
  });

  it('moves between days across months', () => {
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('adds up a day', () => {
    expect(dayTotal(data, '2026-11-30')).toBe(5);
    expect(dayTotal(data, '2026-11-29')).toBe(0);
    expect(dayTotal(data, '2026-10-01')).toBe(0);
  });

  it('counts the days in a row, still alive before today’s dhikr', () => {
    expect(streak(data, '2026-12-02')).toEqual({ days: 3, today: true });
    expect(streak(data, '2026-12-03')).toEqual({ days: 3, today: false });
    expect(streak(data, '2026-12-04')).toEqual({ days: 0, today: false });
    expect(streak(st({}), '2026-12-04')).toEqual({ days: 0, today: false });
  });

  it('finds the longest run', () => {
    expect(bestStreak(data)).toBe(3);
    expect(bestStreak(st({}))).toBe(0);
  });

  it('gives each day of the month', () => {
    const m = monthDays(data, 2026, 11);
    expect(m).toHaveLength(30);
    expect(m[27]).toBe(5);
    expect(m[29]).toBe(5);
    expect(monthDays(data, 2026, 2)).toHaveLength(28);
  });

  it('gives the week (Saturday first) that holds a day', () => {
    expect(weekKeys('2026-12-02', 6)).toEqual(['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
    expect(weekKeys('2026-12-02', 1)[0]).toBe('2026-11-30');
  });

  it('knows the most said dhikr', () => {
    expect(mostSaid(st({ d: { 'سبحان الله': 3, 'الحمد لله': 7 } }))).toMatchObject({ key: 'الحمد لله', total: 7 });
    expect(mostSaid(st({}))).toBe(null);
  });
});
