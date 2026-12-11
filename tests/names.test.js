import { describe, it, expect } from 'vitest';
import { NAMES, nameAt, NAMES_GROUP, NAMES_HADITH } from '../src/data/names.js';

describe('أسماء الله الحسنى', () => {
  it('has 99 different names, each with a meaning', () => {
    expect(NAMES).toHaveLength(99);
    expect(new Set(NAMES.map((n) => n.name)).size).toBe(99);
    for (const n of NAMES) expect(n.meaning.length).toBeGreaterThan(3);
    expect(NAMES[0].name).toBe('اللّه');
    expect(NAMES[98].name).toBe('الشافي');
  });

  it('gives the name to say next, and the last one when all are said', () => {
    expect(nameAt(0).name).toBe('اللّه');
    expect(nameAt(1).name).toBe('الواحد');
    expect(nameAt(98).name).toBe('الشافي');
    expect(nameAt(99).name).toBe('الشافي');
  });

  it('splits into 11 groups of nine, from a Shia source', () => {
    expect(99 / NAMES_GROUP).toBe(11);
    expect(NAMES_HADITH.ref).toContain('الصدوق');
  });
});
