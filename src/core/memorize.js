/**
 * Memorising أسماء الله الحسنى nine at a time: a test per group (the meaning is shown, the name is
 * picked from four); 8 of 9 or better and the group is memorised. Saved as state.namesMemo.
 */
import { NAMES, NAMES_GROUP } from '../data/names.js';

export const GROUPS = Math.ceil(NAMES.length / NAMES_GROUP);
export const PASS = 8;

export const groupNames = (g) => NAMES.slice(g * NAMES_GROUP, (g + 1) * NAMES_GROUP);

function shuffle(list, rnd) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** One question per name of group g, in a mixed order: { answer, meaning, options } (indexes in NAMES). */
export function makeQuiz(g, rnd = Math.random) {
  const ids = groupNames(g).map((_, j) => g * NAMES_GROUP + j);
  return shuffle(ids, rnd).map((answer) => {
    const others = shuffle(ids.filter((i) => i !== answer), rnd).slice(0, 3);
    return { answer, meaning: NAMES[answer].meaning, options: shuffle([answer, ...others], rnd) };
  });
}

const isGroup = (g) => Number.isInteger(g) && g >= 0 && g < GROUPS;

/** Saved progress, or a fresh one; anything broken is dropped. */
export function normMemo(v) {
  const learned = [...new Set((Array.isArray(v?.learned) ? v.learned : []).filter(isGroup))].sort((a, b) => a - b);
  const best = {};
  for (const [k, s] of Object.entries(v?.best && typeof v.best === 'object' ? v.best : {})) {
    const g = Number(k);
    if (isGroup(g) && Number.isInteger(s) && s >= 0 && s <= NAMES_GROUP) best[g] = s;
  }
  return { learned, best };
}

/** After a test of group g with `score` right answers. */
export function finishQuiz(memo, g, score) {
  const learned = score >= PASS ? [...new Set([...memo.learned, g])].sort((a, b) => a - b) : memo.learned;
  return { learned, best: { ...memo.best, [g]: Math.max(memo.best[g] ?? 0, score) } };
}

/** How many names are memorised. */
export const learnedCount = (memo) => memo.learned.reduce((n, g) => n + groupNames(g).length, 0);
