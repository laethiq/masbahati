import { describe, it, expect } from 'vitest';
import { shapePoints, SHAPE_COUNT, shapeTrack, slidePlace } from '../src/ui/shapes.js';

describe('bead loop shapes', () => {
  it('has three shapes, each with n beads + the head, evenly spaced and inside the ring', () => {
    expect(SHAPE_COUNT).toBe(3);
    for (let s = 0; s < 3; s++) {
      const { points, length } = shapePoints(s, 33);
      expect(points).toHaveLength(34);
      const gaps = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
      const step = length / 34;
      // straight-line gaps are a little shorter than the arc, never much
      for (const g of gaps) expect(g).toBeGreaterThan(step * 0.8);
      for (const p of points) expect(Math.max(Math.abs(p.x), Math.abs(p.y))).toBeLessThan(155);
    }
  });

  it('starts at the bottom for the ovals and at the crossing for the infinity sign', () => {
    expect(shapePoints(0, 10).points[0].y).toBeCloseTo(146, 0);
    expect(shapePoints(1, 10).points[0].y).toBeCloseTo(92, 0);
    const c = shapePoints(2, 10).points[0];
    expect(Math.abs(c.x) + Math.abs(c.y)).toBeLessThan(1);
  });

  it('tracks any point round the shape, matching the bead places', () => {
    const { points } = shapePoints(0, 33);
    const at = shapeTrack(0);
    for (const k of [0, 5, 17, 33]) {
      const p = at(k / 34);
      expect(p.x).toBeCloseTo(points[k].x, 0);
      expect(p.y).toBeCloseTo(points[k].y, 0);
    }
    expect(at(1).y).toBeCloseTo(at(0).y, 3);
  });
});

describe('beads sliding one place per tasbih', () => {
  const n = 33;
  it('starts with the head at the bottom and every bead still to come', () => {
    expect(slidePlace(-1, 0, n)).toBe(1);
    const places = Array.from({ length: n }, (_, b) => slidePlace(b, 0, n) % 1);
    expect(new Set(places.map((u) => u.toFixed(6))).size).toBe(n);
    expect(places).not.toContain(0);
  });

  it('brings the bead just counted to the bottom and moves the head on by one place', () => {
    for (const count of [1, 2, 17, 33]) {
      expect(slidePlace(count - 1, count, n) % 1).toBe(0);
      expect(slidePlace(-1, count, n)).toBeCloseTo(1 - count / (n + 1), 10);
    }
  });

  it('moves every bead the same step', () => {
    for (let b = -1; b < n; b++) {
      const d = (slidePlace(b, 5, n) - slidePlace(b, 6, n) + 1) % 1;
      expect(d).toBeCloseTo(1 / (n + 1), 10);
    }
  });
});
