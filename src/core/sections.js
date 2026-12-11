/**
 * «الأقسام» in the sessions list: a section is { id, name, open }; a session belongs to one by `section`
 * (or to none). The order of `state.sessions` is the order shown inside each group.
 */

export const NAME_MAX = 200;

/** Saved sections, cleaned: an id and a name each, no repeats. */
export function normSections(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const x of list) {
    if (!x || typeof x.id !== 'string' || !x.id || seen.has(x.id)) continue;
    const name = String(x.name ?? '').trim().slice(0, NAME_MAX);
    if (!name) continue;
    seen.add(x.id);
    out.push({ id: x.id, name, open: x.open !== false });
  }
  return out;
}

/** Sessions whose section is gone lose it (they show with the sessions that have no section). */
export function dropLostSections(sessions, sections) {
  const ids = new Set(sections.map((x) => x.id));
  for (const s of sessions) if (s.section !== undefined && !ids.has(s.section)) delete s.section;
  return sessions;
}

const groupOf = (s) => s.section || null;

/** [{ section: null, sessions }, { section, sessions }…]: the ones with no section first, then each section in order. */
export function groupSessions(sessions, sections) {
  const groups = [{ section: null, sessions: sessions.filter((s) => !groupOf(s)) }];
  for (const sec of sections) groups.push({ section: sec, sessions: sessions.filter((s) => groupOf(s) === sec.id) });
  return groups;
}

/** Moves a session inside its own group: 'up', 'down', 'top' or 'bottom'. Returns a new array. */
export function moveSession(sessions, id, how) {
  const i = sessions.findIndex((s) => s.id === id);
  if (i < 0) return sessions;
  const g = groupOf(sessions[i]);
  const same = sessions.map((s, k) => (groupOf(s) === g ? k : -1)).filter((k) => k >= 0);
  const pos = same.indexOf(i);
  const out = [...sessions];
  if (how === 'up' || how === 'down') {
    const j = same[pos + (how === 'up' ? -1 : 1)];
    if (j === undefined) return sessions;
    [out[i], out[j]] = [out[j], out[i]];
    return out;
  }
  const [s] = out.splice(i, 1);
  if (how === 'top') {
    const first = out.findIndex((x) => groupOf(x) === g);
    out.splice(first < 0 ? 0 : first, 0, s);
  } else {
    let last = -1;
    out.forEach((x, k) => { if (groupOf(x) === g) last = k; });
    out.splice(last < 0 ? out.length : last + 1, 0, s);
  }
  return out;
}

/** Where a session stands in its group: { first, last }. */
export function placeInGroup(sessions, id) {
  const s = sessions.find((x) => x.id === id);
  const same = sessions.filter((x) => groupOf(x) === groupOf(s || {}));
  return { first: same[0]?.id === id, last: same[same.length - 1]?.id === id };
}

/** Puts a session in a section (or none, with null); it goes to the top of that section. */
export function putInSection(sessions, id, sectionId) {
  const i = sessions.findIndex((s) => s.id === id);
  if (i < 0) return sessions;
  const s = { ...sessions[i] };
  if (sectionId) s.section = sectionId;
  else delete s.section;
  const out = sessions.filter((x) => x.id !== id);
  const first = out.findIndex((x) => groupOf(x) === groupOf(s));
  out.splice(first < 0 ? (sectionId ? out.length : 0) : first, 0, s);
  return out;
}

/** Moves a section 'up' or 'down'. Returns a new array. */
export function moveSection(sections, id, how) {
  const i = sections.findIndex((x) => x.id === id);
  const j = i + (how === 'up' ? -1 : 1);
  if (i < 0 || j < 0 || j >= sections.length) return sections;
  const out = [...sections];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Deletes a section; its sessions stay, with no section. */
export function deleteSection(state, id) {
  state.sections = state.sections.filter((x) => x.id !== id);
  state.sessions = state.sessions.map((s) => {
    if (s.section !== id) return s;
    const { section, ...rest } = s;
    return rest;
  });
}
