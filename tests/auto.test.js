import { describe, it, expect } from 'vitest';
import { paceFrom, clampPace, LEARN_TAPS, AUTO_MIN, AUTO_MAX, normPaces, addPace, removePace, MAX_PACES, PACE_NAME_MAX } from '../src/core/auto.js';

describe('saved paces («سرعاتي»)', () => {
  it('keeps valid paces in range and drops broken ones', () => {
    expect(normPaces(null)).toEqual([]);
    expect(normPaces([{ ms: 2345, name: ' تسبيح الزهراء ' }, { ms: 'x' }, null, { ms: -1 }, { ms: 10 }])).toEqual([
      { ms: 2350, name: 'تسبيح الزهراء' },
      { ms: AUTO_MIN, name: '' },
    ]);
  });

  it('keeps one entry per pace, at most MAX_PACES, names cut to PACE_NAME_MAX', () => {
    expect(normPaces([{ ms: 2000, name: 'a' }, { ms: 2000, name: 'b' }])).toEqual([{ ms: 2000, name: 'a' }]);
    const many = Array.from({ length: MAX_PACES + 3 }, (_, i) => ({ ms: 1000 + i * 100 }));
    expect(normPaces(many)).toHaveLength(MAX_PACES);
    expect(normPaces([{ ms: 2000, name: 'x'.repeat(50) }])[0].name).toHaveLength(PACE_NAME_MAX);
  });

  it('adds new paces at the front; saving the same pace again renames it, or keeps the name when empty', () => {
    let list = addPace([], 2000, 'الصبح');
    list = addPace(list, 3000);
    expect(list).toEqual([{ ms: 3000, name: '' }, { ms: 2000, name: 'الصبح' }]);
    expect(addPace(list, 2000)).toEqual([{ ms: 2000, name: 'الصبح' }, { ms: 3000, name: '' }]);
    expect(addPace(list, 2000, 'العصر')[0]).toEqual({ ms: 2000, name: 'العصر' });
    expect(addPace(list, 0)).toEqual(list);
  });

  it('removes a pace', () => {
    expect(removePace([{ ms: 2000, name: '' }, { ms: 3000, name: '' }], 2000)).toEqual([{ ms: 3000, name: '' }]);
  });
});

describe('auto tasbih pace', () => {
  it('learns from 4 taps: the average time between them', () => {
    expect(LEARN_TAPS).toBe(4);
    expect(paceFrom([1000, 3000, 5200, 7000])).toBe(2000);
  });

  it('needs at least two taps', () => {
    expect(paceFrom([])).toBeNull();
    expect(paceFrom([500])).toBeNull();
  });

  it('ignores one tap that came much too late (a pause), when there are others', () => {
    expect(paceFrom([0, 2000, 4000, 14000])).toBe(2000);
  });

  it('keeps the pace in range', () => {
    expect(paceFrom([0, 100, 200, 300])).toBe(AUTO_MIN);
    expect(clampPace(10)).toBe(AUTO_MIN);
    expect(clampPace(999999)).toBe(AUTO_MAX);
    expect(clampPace(2345)).toBe(2350);
  });
});
