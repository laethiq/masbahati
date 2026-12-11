import { describe, it, expect } from 'vitest';
import { SCENES, THUMBS } from '../src/scenes/index.js';
import { pose } from '../src/scenes/sirat.js';
import { band } from '../src/scenes/common.js';

describe('scenes', () => {
  it('has the three new scenes, each with a picture, and «ليلة النجوم» is not called a tasbih', () => {
    for (const id of ['spring', 'thirst', 'sirat']) {
      expect(SCENES[id].name).toBeTruthy();
      expect(THUMBS[id]).toContain('<svg');
      expect(SCENES[id].ground).toBe(true);
    }
    expect(SCENES.zahra.name).toBe('ليلة النجوم');
    expect(Object.values(SCENES).some((s) => s.name.includes('تسبيح'))).toBe(false);
  });

  it('band goes from 0 to 1 between its two points', () => {
    expect(band(0.1, 0.2, 0.6)).toBe(0);
    expect(band(0.4, 0.2, 0.6)).toBeCloseTo(0.5);
    expect(band(0.9, 0.2, 0.6)).toBe(1);
  });

  it('the walker stands with his feet apart and swings his legs while walking', () => {
    const still = pose(0, 0);
    expect(still.legs[0][2]).toBeGreaterThan(0);
    expect(still.legs[1][2]).toBeLessThan(0);
    expect(still.bob).toBe(0);
    const step = pose(0.25, 24);
    expect(step.legs[0][2]).toBeCloseTo(-step.legs[1][2]);
    expect(Math.abs(step.legs[0][2])).toBeGreaterThan(10);
  });
});
