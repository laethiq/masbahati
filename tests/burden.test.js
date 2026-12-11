// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { createBurden } from '../src/scenes/burden.js';

globalThis.ResizeObserver ??= class { observe() {} disconnect() {} };

const goneStones = (bg) => [...bg.querySelectorAll('.bb-stone')]
  .map((s, i) => (s.classList.contains('gone') ? i : -1))
  .filter((i) => i >= 0);

describe('«الرجل وحمل الذنوب»', () => {
  let el;
  let bg;
  beforeEach(() => {
    document.body.innerHTML = '';
    el = document.createElement('div');
    bg = document.createElement('div');
    document.body.append(el, bg);
  });

  it('the light knocks off the top stone, and only that one falls', () => {
    const s = createBurden(el, bg);
    s.update({ fraction: 0, total: 100, sky: 0 });
    expect(goneStones(bg)).toEqual([]);
    s.update({ fraction: 0.01, total: 100, sky: 0.01 }, { x: 10, y: 10 });
    expect(goneStones(bg)).toEqual([99]);
    s.update({ fraction: 0.02, total: 100, sky: 0.02 }, { x: 10, y: 10 });
    expect(goneStones(bg)).toEqual([98, 99]);
  });

  it('«تصفير» after the end brings the man, his stones and the night back at once', () => {
    const s = createBurden(el, bg);
    s.update({ fraction: 1, total: 100, sky: 1 });
    s.complete(true, true);
    const svg = bg.querySelector('svg');
    expect(svg.classList.contains('bb-done')).toBe(true);
    s.reset();
    s.update({ fraction: 0, total: 100, sky: 0 });
    expect(svg.classList.contains('bb-done')).toBe(false);
    expect(goneStones(bg)).toEqual([]);
  });

  it('putting the «تقبّل الله» card away keeps it finished in daylight (no moon back) until «ابدأ من جديد»', () => {
    const s = createBurden(el, bg);
    s.update({ fraction: 1, total: 100, sky: 1 });
    s.complete(true, true);
    const svg = bg.querySelector('svg');
    // The count went back to 0: the app draws the scene again with the start's night sky.
    s.update({ fraction: 0, total: 100, sky: 0 });
    expect(svg.classList.contains('bb-done')).toBe(true);
    expect(svg.querySelector('.bb-stars').style.opacity).toBe('0');
    // «ابدأ من جديد» (reset): the night and the stones come back.
    s.reset();
    s.update({ fraction: 0, total: 100, sky: 0 });
    expect(svg.classList.contains('bb-done')).toBe(false);
    expect(svg.querySelector('.bb-stars').style.opacity).toBe('1');
  });

  it('undo puts the stone back', () => {
    const s = createBurden(el, bg);
    s.update({ fraction: 0, total: 100, sky: 0 });
    s.update({ fraction: 0.01, total: 100, sky: 0.01 }, { x: 10, y: 10 });
    s.update({ fraction: 0, total: 100, sky: 0 });
    expect(goneStones(bg)).toEqual([]);
  });
});
