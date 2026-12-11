import { describe, it, expect } from 'vitest';
import { GROUPS, PASS, groupNames, makeQuiz, finishQuiz, learnedCount, normMemo } from '../src/core/memorize.js';
import { NAMES } from '../src/data/names.js';

describe('memorising أسماء الله الحسنى', () => {
  it('splits the 99 names into 11 groups of 9', () => {
    expect(GROUPS).toBe(11);
    expect(groupNames(0)[0].name).toBe('اللّه');
    expect(groupNames(10)).toHaveLength(9);
    expect(groupNames(10).at(-1).name).toBe('الشافي');
  });

  it('asks each name of the group once, with four different choices that hold the answer', () => {
    const quiz = makeQuiz(3, () => 0.42);
    expect(quiz).toHaveLength(9);
    expect(new Set(quiz.map((q) => q.answer)).size).toBe(9);
    for (const q of quiz) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
      expect(q.meaning).toBe(NAMES[q.answer].meaning);
      expect(Math.floor(q.answer / 9)).toBe(3);
    }
  });

  it(`marks a group memorised at ${PASS} of 9 or better, and keeps the best score`, () => {
    let m = normMemo(undefined);
    m = finishQuiz(m, 2, 7);
    expect(m.learned).toEqual([]);
    expect(m.best[2]).toBe(7);
    m = finishQuiz(m, 2, 9);
    expect(m.learned).toEqual([2]);
    expect(learnedCount(m)).toBe(9);
    m = finishQuiz(m, 2, 5);
    expect(m.learned).toEqual([2]);
    expect(m.best[2]).toBe(9);
  });

  it('cleans broken saved data', () => {
    expect(normMemo({ learned: [1, 1, 40, 'x', 3], best: { 1: 8, x: 3, 4: 99 } })).toEqual({ learned: [1, 3], best: { 1: 8 } });
  });
});
