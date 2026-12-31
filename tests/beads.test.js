import { describe, it, expect } from 'vitest';
import { BEAD_SKINS, STRENGTHS, strengthOf, strengthColors } from '../src/ui/beads.js';

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b;
};

describe('the beads get stronger with every round of 33', () => {
  it('goes up round after round, and never back to blank', () => {
    expect([0, 1, 2, 3, 4].map(strengthOf)).toEqual([0, 1, 2, 3, 4]);
    for (let n = 1; n < 40; n++) {
      expect(strengthOf(n)).toBeGreaterThan(0);
      // the counted beads always differ from the ones still to come
      expect(strengthOf(n + 1)).not.toBe(strengthOf(n));
      expect(strengthOf(n)).toBeLessThan(STRENGTHS);
    }
  });

  it('starts faint, reaches the beads\' own colour, then goes deeper', () => {
    const gold = BEAD_SKINS.find((s) => s.id === 'gold');
    const c = strengthColors(gold.unlit, gold.lit);
    expect(c).toHaveLength(STRENGTHS);
    expect(c[0][1]).toBe(gold.unlit[1]);
    expect(c[2]).toEqual(gold.lit);
    // every round's middle colour is different from the one before
    for (let i = 1; i < c.length; i++) expect(c[i][1]).not.toBe(c[i - 1][1]);
    for (let i = 3; i < c.length; i++) expect(lum(c[i][1])).toBeLessThan(lum(c[i - 1][1]));
  });

  it('shows a clear difference between the counted beads and the ones to come, in every skin', () => {
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
    const looks = [...BEAD_SKINS.filter((s) => s.lit), { id: 'garden', unlit: ['#ebe2d0', '#cdbfa3', '#ad9d80'], lit: ['#b4c6a8', '#7e9472', '#5f7556'] }];
    for (const s of looks) {
      const c = strengthColors(s.unlit, s.lit);
      for (let r = 0; r < 12; r++) expect([s.id, r, far(c[strengthOf(r)][1], c[strengthOf(r + 1)][1]) > 25]).toEqual([s.id, r, true]);
    }
  });

  it('reads the colours the browser gives back (rgb(...)) too', () => {
    const c = strengthColors(['rgb(255, 255, 255)', '#ccc', 'rgb(0, 0, 0)'], ['rgb(233, 169, 58)', '#e9a93a', '#e9a93a']);
    expect(c[2][0]).toBe('#e9a93a');
    expect(c[0][1]).toBe('#cccccc');
  });
});
