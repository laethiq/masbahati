import { describe, it, expect } from 'vitest';
import { FORMS, formOf, moonPath, openCount } from '../src/ui/forms.js';

describe('forms of the tasbih', () => {
  it('has the rosary first and four other forms', () => {
    expect(FORMS.map((f) => f.id)).toEqual(['beads', 'cloud', 'moon', 'flower', 'lantern']);
    expect(formOf('moon')).toBe('moon');
    expect(formOf(undefined)).toBe('beads');
    expect(formOf('nonsense')).toBe('beads');
  });

  it('draws the moon from nothing, through a crescent and a gibbous moon, to full', () => {
    expect(moonPath(0, 50)).toBe('');
    expect(moonPath(0.25, 50)).toContain('A25.00 50 0 0 0 0 -50');
    expect(moonPath(0.75, 50)).toContain('A25.00 50 0 0 1 0 -50');
    expect(moonPath(1, 50)).toBe('M0 -50A50 50 0 1 1 0 50A50 50 0 1 1 0 -50Z');
  });

  it('opens parts in step with the tasbih', () => {
    expect(openCount(0, 33, 33)).toBe(0);
    expect(openCount(10, 33, 33)).toBe(10);
    expect(openCount(33, 33, 33)).toBe(33);
    expect(openCount(40, 33, 33)).toBe(33);
    expect(openCount(16, 33, 20)).toBe(10);
  });
});
