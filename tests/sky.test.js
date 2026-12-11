import { describe, it, expect } from 'vitest';
import { skyLevel, skyStep, sessionSky, SKY_GRACE, SKY_FALL } from '../src/core/sky.js';

const MIN = 60 * 1000;

describe('sky', () => {
  it('stays where it was right after tasbih', () => {
    expect(skyLevel({ level: 1, at: 0 }, 10 * MIN)).toBe(1);
  });
  it('the sun sets slowly in real time once tasbih stops', () => {
    expect(skyLevel({ level: 1, at: 0 }, SKY_GRACE + SKY_FALL / 2)).toBeCloseTo(0.5);
    expect(skyLevel({ level: 1, at: 0 }, SKY_GRACE + SKY_FALL * 2)).toBe(0);
  });
  it('no saved sky = night', () => {
    expect(skyLevel(null, 5)).toBe(0);
  });
  it('a tap adds light to where the sky is now, never above full day', () => {
    const s = skyStep({ level: 1, at: 0 }, SKY_GRACE + SKY_FALL / 2, 0.01);
    expect(s.level).toBeCloseTo(0.51);
    expect(s.at).toBe(SKY_GRACE + SKY_FALL / 2);
    expect(skyStep({ level: 0.995, at: 0 }, 0, 0.01).level).toBe(1);
    expect(skyStep({ level: 0.005, at: 0 }, 0, -0.01).level).toBe(0);
  });
  it('the man scene: night when the session starts, full day when it is done', () => {
    expect(sessionSky(0)).toBe(0);
    expect(sessionSky(0.5)).toBe(0.5);
    expect(sessionSky(1)).toBe(1);
    expect(sessionSky(NaN)).toBe(0);
    expect(sessionSky(2)).toBe(1);
  });
});
