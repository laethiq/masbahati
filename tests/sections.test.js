import { describe, it, expect } from 'vitest';
import { normSections, dropLostSections, groupSessions, moveSession, placeInGroup, putInSection, moveSection, deleteSection } from '../src/core/sections.js';
import { loadState, STORAGE_KEY } from '../src/core/store.js';

const S = (id, section) => (section ? { id, section, items: [] } : { id, items: [] });
const ids = (list) => list.map((x) => x.id);

describe('sections of the sessions list', () => {
  it('cleans saved sections', () => {
    expect(normSections(null)).toEqual([]);
    expect(normSections([{ id: 'a', name: ' صباح ' }, { id: 'a', name: 'x' }, { id: 'b', name: '' }, { id: 'c', name: 'مساء', open: false }]))
      .toEqual([{ id: 'a', name: 'صباح', open: true }, { id: 'c', name: 'مساء', open: false }]);
    expect(normSections([{ id: 'l', name: 'ا'.repeat(300) }])[0].name.length).toBe(200);
  });

  it('groups: no section first, then each section in order (empty ones too)', () => {
    const sessions = [S('1', 'a'), S('2'), S('3', 'b'), S('4', 'a')];
    const g = groupSessions(sessions, [{ id: 'b', name: 'B' }, { id: 'a', name: 'A' }, { id: 'c', name: 'C' }]);
    expect(g.map((x) => x.section?.id ?? null)).toEqual([null, 'b', 'a', 'c']);
    expect(g.map((x) => ids(x.sessions))).toEqual([['2'], ['3'], ['1', '4'], []]);
  });

  it('moves a session inside its own group only', () => {
    const list = [S('1', 'a'), S('2'), S('3', 'a'), S('4'), S('5', 'a')];
    expect(ids(moveSession(list, '3', 'up'))).toEqual(['3', '2', '1', '4', '5']);
    expect(ids(moveSession(list, '3', 'down'))).toEqual(['1', '2', '5', '4', '3']);
    expect(ids(moveSession(list, '5', 'top'))).toEqual(['5', '1', '2', '3', '4']);
    expect(ids(moveSession(list, '1', 'bottom'))).toEqual(['2', '3', '4', '5', '1']);
    expect(moveSession(list, '1', 'up')).toBe(list);
    expect(placeInGroup(list, '1')).toEqual({ first: true, last: false });
    expect(placeInGroup(list, '4')).toEqual({ first: false, last: true });
  });

  it('puts a session at the top of its new section', () => {
    const list = [S('1'), S('2', 'a'), S('3', 'a')];
    const out = putInSection(list, '1', 'a');
    expect(ids(out)).toEqual(['1', '2', '3']);
    expect(out[0].section).toBe('a');
    const back = putInSection(out, '3', null);
    expect(ids(back)).toEqual(['3', '1', '2']);
    expect(back[0].section).toBeUndefined();
  });

  it('moves and deletes sections; the sessions stay', () => {
    const secs = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
    expect(ids(moveSection(secs, 'b', 'up'))).toEqual(['b', 'a']);
    expect(moveSection(secs, 'a', 'up')).toBe(secs);
    const state = { sections: secs, sessions: [S('1', 'a'), S('2', 'b')] };
    deleteSection(state, 'a');
    expect(ids(state.sections)).toEqual(['b']);
    expect(state.sessions[0].section).toBeUndefined();
    expect(state.sessions[1].section).toBe('b');
  });

  it('a saved session in a section that is gone shows with no section', () => {
    const list = dropLostSections([S('1', 'gone'), S('2', 'a')], [{ id: 'a', name: 'A' }]);
    expect(list[0].section).toBeUndefined();
    expect(list[1].section).toBe('a');
  });

  it('loads and keeps sections from saved data', () => {
    const data = { sessions: [{ id: 'x', name: 'س', section: 'k', scene: 'garden', items: [{ text: 'الله أكبر', target: 34 }] }], sections: [{ id: 'k', name: 'قسمي' }], progress: {}, seeded: ['after-prayer', 'zahra', 'morning', 'evening', 'free'] };
    const store = { getItem: (k) => (k === STORAGE_KEY ? JSON.stringify(data) : null) };
    const s = loadState(store);
    expect(s.sections).toEqual([{ id: 'k', name: 'قسمي', open: true }]);
    expect(s.sessions[0].section).toBe('k');
  });
});
