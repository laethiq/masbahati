import { describe, it, expect } from 'vitest';
import { isDue, nextFire, toCapacitorSchedules, isValidReminder } from '../src/core/reminders.js';

// 2026-12-06 is a Sunday.
const SUN_0600 = { id: 'r1', sessionId: 'morning', hour: 6, minute: 0, days: [0], enabled: true };

describe('isDue', () => {
  it('fires on the right weekday, hour and minute only', () => {
    expect(isDue(SUN_0600, new Date(2026, 11, 6, 6, 0, 30))).toBe(true);
    expect(isDue(SUN_0600, new Date(2026, 11, 7, 6, 0, 30))).toBe(false);
    expect(isDue(SUN_0600, new Date(2026, 11, 6, 6, 1, 0))).toBe(false);
  });
  it('never fires when disabled', () => {
    expect(isDue({ ...SUN_0600, enabled: false }, new Date(2026, 11, 6, 6, 0))).toBe(false);
  });
});

describe('nextFire', () => {
  it('finds the next matching time', () => {
    const n = nextFire(SUN_0600, new Date(2026, 11, 5, 23, 0));
    expect(n).toEqual(new Date(2026, 11, 6, 6, 0, 0, 0));
  });
  it('skips to next week once today has passed', () => {
    const n = nextFire(SUN_0600, new Date(2026, 11, 6, 6, 0, 1));
    expect(n).toEqual(new Date(2026, 11, 13, 6, 0, 0, 0));
  });
  it('is null for a disabled reminder', () => {
    expect(nextFire({ ...SUN_0600, enabled: false }, new Date())).toBeNull();
  });
});

describe('toCapacitorSchedules', () => {
  it('makes one weekly notification per chosen day (Capacitor weekday 1 = Sunday)', () => {
    const list = toCapacitorSchedules({ ...SUN_0600, days: [0, 5] }, 'أذكار الصباح', 3);
    expect(list.map((n) => n.schedule.on.weekday)).toEqual([1, 6]);
    expect(list.map((n) => n.id)).toEqual([31, 36]);
    expect(list[0].schedule.on).toEqual({ weekday: 1, hour: 6, minute: 0 });
    expect(list[0].body).toBe('حان وقت أذكار الصباح 🌿');
    expect(list[0].extra).toEqual({ sessionId: 'morning' });
  });
});

describe('isValidReminder', () => {
  it('needs at least one day and a real time', () => {
    expect(isValidReminder(SUN_0600)).toBe(true);
    expect(isValidReminder({ ...SUN_0600, days: [] })).toBe(false);
    expect(isValidReminder({ ...SUN_0600, hour: 24 })).toBe(false);
  });
});
