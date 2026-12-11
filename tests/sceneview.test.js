import { describe, it, expect } from 'vitest';
import { sceneView } from '../src/core/session.js';

const TEN = { id: 't', items: [{ text: 'الحمد لله', target: 10 }] };
const PRAYER = {
  id: 'p',
  items: [
    { text: 'سبحان الله', target: 33 },
    { text: 'الحمد لله', target: 33 },
    { text: 'الله أكبر', target: 33 },
    { text: 'لا إله إلا الله', target: 1 },
  ],
};
const FREE = { id: 'f', items: [{ text: 'سبحان الله', target: null }] };
const BIG = { id: 'b', items: [{ text: 'اللهم صل على محمد', target: 1000 }] };

describe('sceneView', () => {
  it('plants one sprout per tap, one per lit bead', () => {
    expect(sceneView(TEN, { index: 0, count: 4 })).toEqual({ ring: 10, planted: 4, forest: 0, fraction: 0.4 });
  });

  it('every tap of a 100-tap session plants a sprout (not one every few taps)', () => {
    const a = sceneView(PRAYER, { index: 1, count: 10 });
    const b = sceneView(PRAYER, { index: 1, count: 11 });
    expect(b.planted).toBe(a.planted + 1);
    expect(a.ring).toBe(33);
  });

  it('keeps one background tree per finished dhikr', () => {
    expect(sceneView(PRAYER, { index: 2, count: 0 }).forest).toBe(2);
    expect(sceneView(PRAYER, { index: 1, count: 10 }).fraction).toBeCloseTo(0.43);
  });

  it('a 1000 target laps every 33 and counts laps in the forest', () => {
    const v = sceneView(BIG, { index: 0, count: 70 });
    expect(v).toEqual({ ring: 33, planted: 4, forest: 2, fraction: 0.07 });
  });

  it('unlimited cycles every 33 taps', () => {
    expect(sceneView(FREE, { index: 0, count: 40 })).toEqual({ ring: 33, planted: 7, forest: 1, fraction: 7 / 33 });
  });
});
