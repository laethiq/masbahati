import { describe, it, expect } from 'vitest';
import {
  tap, undo, skip, clampProgress, ringSize, ringView, roundsBefore, sessionTarget, sessionDone,
} from '../src/core/session.js';

const S = {
  id: 's', name: 'test', scene: 'garden',
  items: [
    { text: 'الحمد لله', target: 10 },
    { text: 'أستغفر الله', target: 33 },
    { text: 'الله أكبر', target: 2 },
  ],
};
const FREE = { id: 'f', name: 'free', scene: 'garden', items: [{ text: 'سبحان الله', target: null }] };

function tapN(session, p, n) {
  let last;
  for (let i = 0; i < n; i++) { last = tap(session, p); p = last.progress; }
  return last;
}

describe('tap', () => {
  it('completes a 10-target dhikr on the 10th tap and moves on', () => {
    const r9 = tapN(S, { index: 0, count: 0 }, 9);
    expect(r9.progress).toEqual({ index: 0, count: 9 });
    expect(r9.events).toEqual(['tap']);
    const r10 = tap(S, r9.progress);
    expect(r10.events).toEqual(['tap', 'dhikrComplete']);
    expect(r10.progress).toEqual({ index: 1, count: 0 });
    expect(r10.item.text).toBe('الحمد لله');
  });

  it('resets to zero right after the last dhikr', () => {
    const r = tapN(S, { index: 2, count: 1 }, 1);
    expect(r.events).toEqual(['tap', 'dhikrComplete', 'sessionComplete']);
    expect(r.progress).toEqual({ index: 0, count: 0 });
    expect(r.sessionTotal).toBe(45);
  });

  it('never completes an unlimited dhikr', () => {
    const r = tapN(FREE, { index: 0, count: 0 }, 500);
    expect(r.progress).toEqual({ index: 0, count: 500 });
    expect(r.events).toEqual(['tap']);
  });
});

describe('undo', () => {
  it('steps back inside a dhikr', () => {
    expect(undo(S, { index: 0, count: 4 })).toEqual({ progress: { index: 0, count: 3 }, item: S.items[0] });
  });
  it('steps back across a dhikr boundary', () => {
    const s = { ...S, items: [{ text: 'سبحان الله', target: 33 }, S.items[0]] };
    expect(undo(s, { index: 1, count: 0 }).progress).toEqual({ index: 0, count: 32 });
  });
  it('does nothing at the very start', () => {
    expect(undo(S, { index: 0, count: 0 })).toBeNull();
  });
});

describe('skip and clamp', () => {
  it('skip moves to the next dhikr and wraps after the last', () => {
    expect(skip(S, { index: 0, count: 3 })).toEqual({ index: 1, count: 0 });
    expect(skip(S, { index: 2, count: 1 })).toEqual({ index: 0, count: 0 });
  });
  it('clamps progress that points past the items', () => {
    expect(clampProgress(S, { index: 5, count: 1 })).toEqual({ index: 0, count: 0 });
    expect(clampProgress(S, { index: 0, count: 10 })).toEqual({ index: 0, count: 0 });
    expect(clampProgress(S, { index: 1, count: 7 })).toEqual({ index: 1, count: 7 });
    expect(clampProgress(S, undefined)).toEqual({ index: 0, count: 0 });
  });
});

describe('ring', () => {
  it('uses target beads up to 33, otherwise 33 with laps', () => {
    expect(ringSize(10)).toBe(10);
    expect(ringSize(33)).toBe(33);
    expect(ringSize(1000)).toBe(33);
    expect(ringSize(null)).toBe(33);
    expect(ringView(347, 1000)).toEqual({ size: 33, lit: 17, lap: 11 });
    expect(ringView(10, 10)).toEqual({ size: 10, lit: 10, lap: 1 });
    expect(ringView(3, 10)).toEqual({ size: 10, lit: 3, lap: 1 });
  });
  it('fits a target a little over 33 in one ring, so 34 takbir have no lap at 33', () => {
    expect(ringSize(34)).toBe(34);
    expect(ringSize(40)).toBe(40);
    expect(ringSize(41)).toBe(33);
    expect(ringView(33, 34)).toEqual({ size: 34, lit: 33, lap: 1 });
  });
});

describe('session totals', () => {
  it('sums targets, null when any is unlimited', () => {
    expect(sessionTarget(S)).toBe(45);
    expect(sessionTarget(FREE)).toBeNull();
  });
  it('counts taps done in this run', () => {
    expect(sessionDone(S, { index: 1, count: 5 })).toBe(15);
    expect(sessionDone(FREE, { index: 0, count: 42 })).toBe(42);
  });
});

describe('roundsBefore', () => {
  const three = { items: [{ target: 33 }, { target: 100 }, { target: 34 }, { target: null }, { target: 33 }] };
  it('counts one round for a short dhikr and one per full 33 of a long one', () => {
    expect(roundsBefore(three, 0)).toBe(0);
    expect(roundsBefore(three, 1)).toBe(1);
    expect(roundsBefore(three, 2)).toBe(4); // 100 = three full rounds
    expect(roundsBefore(three, 3)).toBe(5); // 34 has its own ring: one round
    expect(roundsBefore(three, 4)).toBe(5); // «بلا حد» adds nothing
    expect(roundsBefore(three, 9)).toBe(6);
  });
});
