import { sessionTarget, clampProgress } from '../core/session.js';
import { CATALOG } from '../data/adhkar.js';
import { SCENES, THUMBS } from '../scenes/index.js';
import { BEAD_SKINS, RING_SHAPES, PROGRESS_STYLES, skinSwatch } from './beads.js';
import { FORMS, formSwatch } from './forms.js';
import { TAP_SOUNDS, playTap } from '../audio/sounds.js';
import { html, esc, confirmSheet, openSheet, fmt, toast } from './dom.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { t, tDhikrs } from '../i18n/index.js';
import { sessionName } from '../i18n/gloss.js';
import { groupSessions, moveSession, placeInGroup, putInSection, moveSection, deleteSection, NAME_MAX } from '../core/sections.js';

/** A list of choices in a sheet: [key, icon, label, disabled?]. */
function menuSheet(title, opts, onPick) {
  openSheet(title, (sheet, close) => {
    const box = html(`<div class="pick-list ss-menu">${opts.map(([k, icon, label, off]) => `<button data-k="${k}" class="${k === 'delete' ? 'danger' : ''}" ${off ? 'disabled' : ''}><span>${icon}${esc(label)}</span></button>`).join('')}</div>`);
    box.onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (!b || b.disabled) return;
      close();
      onPick(b.dataset.k);
    };
    sheet.appendChild(box);
  });
}

/** Deletes a session after asking. Resolves true when deleted. */
async function deleteSession(ctx, s) {
  const { state } = ctx;
  if (state.sessions.length === 1) { toast(t('s.errLast')); return false; }
  const ok = await confirmSheet(t('s.deleteSession'), t('s.delMsg', { name: sessionName(s) }), t('delete'), true);
  if (!ok) return false;
  state.sessions = state.sessions.filter((x) => x.id !== s.id);
  delete state.progress[s.id];
  state.reminders = state.reminders.filter((r) => r.sessionId !== s.id);
  if (state.lastSessionId === s.id) state.lastSessionId = state.sessions[0].id;
  ctx.save();
  ctx.remindersChanged();
  return true;
}

/** A new section, or one to edit: its name and which sessions are in it. `pre`: a session ticked from the start. */
function sectionSheet(ctx, existing, onDone, pre) {
  const { state } = ctx;
  openSheet(existing ? t('s.editSection') : t('s.newSection'), (sheet, close) => {
    const inSec = new Set(existing ? state.sessions.filter((s) => s.section === existing.id).map((s) => s.id) : pre ? [pre] : []);
    const box = html(`<div class="ss-secform">
      <label class="field"><span>${t('s.sectionName')}</span><textarea rows="2" maxlength="${NAME_MAX}" data-n placeholder="${esc(t('s.sectionNamePh'))}"></textarea></label>
      <p class="meta">${t('s.pickInSection')}</p>
      <div class="pick-list ss-check">${state.sessions.map((s) => `<button data-id="${esc(s.id)}" aria-pressed="${inSec.has(s.id)}"><b>${esc(sessionName(s))}</b><small>${ICONS.check}</small></button>`).join('')}</div>
      <p class="meta" data-err style="color:var(--danger);min-height:1.2em"></p>
      <button class="btn block" data-save>${t('save')}</button></div>`);
    const nameEl = box.querySelector('[data-n]');
    nameEl.value = existing?.name || '';
    box.querySelector('.ss-check').onclick = (e) => {
      const b = e.target.closest('[data-id]');
      if (!b) return;
      const id = b.dataset.id;
      if (inSec.has(id)) inSec.delete(id);
      else inSec.add(id);
      b.setAttribute('aria-pressed', String(inSec.has(id)));
    };
    box.querySelector('[data-save]').onclick = () => {
      const name = nameEl.value.replace(/\s+/g, ' ').trim();
      if (!name) { box.querySelector('[data-err]').textContent = t('s.errSectionName'); return; }
      let sec = existing;
      if (sec) sec.name = name;
      else {
        sec = { id: `k${Date.now().toString(36)}`, name, open: true };
        state.sections.unshift(sec);
      }
      // Ticked sessions come in (keeping their order), unticked ones leave the section.
      for (const s of [...state.sessions].reverse()) {
        const was = s.section === sec.id;
        if (inSec.has(s.id) && !was) state.sessions = putInSection(state.sessions, s.id, sec.id);
        else if (!inSec.has(s.id) && was) state.sessions = putInSection(state.sessions, s.id, null);
      }
      ctx.save();
      close();
      onDone?.();
    };
    sheet.appendChild(box);
  });
}

export function mountSessions(app, ctx) {
  const { state } = ctx;
  const screen = html(`<div class="screen">
    <div class="page-head"><h1>${t('nav.sessions')}</h1><button class="btn" data-new>${ICONS.plus} ${t('s.new')}</button></div>
    <div class="page-body"></div></div>`);
  const body = screen.querySelector('.page-body');
  const quick = html(`<button class="card quick-card" data-quick>${ICONS.auto}<span><b>${t('c.quickName')}</b><small>${t('c.quickTitle')}</small></span></button>`);
  quick.onclick = () => quickSheet(ctx);
  const duas = html(`<button class="card quick-card" data-duas>${ICONS.book}<span><b>${t('du.title')}</b><small>${t('du.sub')}</small></span></button>`);
  duas.onclick = () => ctx.go('duas');
  const newSec = html(`<button class="btn ghost block ss-newsec">${ICONS.folder} ${t('s.newSection')}</button>`);
  newSec.onclick = () => sectionSheet(ctx, null, draw);
  const list = html('<div class="ss-list"></div>');
  body.append(quick, duas, newSec, list);

  function card(s) {
    const total = sessionTarget(s);
    const el = html(`<div class="card ${s.id === state.lastSessionId ? 'current' : ''}">
      <div class="row">
        <button class="grow" data-open style="text-align:start">
          <div class="title ss-title">${esc(sessionName(s))}</div>
          <div class="meta">${tDhikrs(s.items.length)} · ${total === null ? t('noLimit') : t('tasbihs', { n: fmt(total) })} · ${esc(t(`scene.${SCENES[s.scene] ? s.scene : 'garden'}`))}</div>
        </button>
        <button class="icon-btn" data-edit aria-label="${esc(t('s.edit', { name: sessionName(s) }))}">${ICONS.edit}</button>
        <button class="icon-btn" data-more aria-label="${esc(t('s.more', { name: sessionName(s) }))}">${ICONS.more}</button>
      </div></div>`);
    el.querySelector('[data-open]').onclick = () => { state.lastSessionId = s.id; ctx.save(); ctx.go('counter'); };
    el.querySelector('[data-edit]').onclick = () => ctx.go('editor', { id: s.id });
    el.querySelector('[data-more]').onclick = () => sessionMenu(s);
    return el;
  }

  function sessionMenu(s) {
    const { first, last } = placeInGroup(state.sessions, s.id);
    menuSheet(sessionName(s), [
      ['edit', ICONS.edit, t('s.editTitle')],
      ['top', ICONS.top, t('s.toTop'), first],
      ['up', ICONS.up, t('s.up'), first],
      ['down', ICONS.down, t('s.down'), last],
      ['bottom', ICONS.bottom, t('s.toBottom'), last],
      ['move', ICONS.folder, t('s.moveTo')],
      ['delete', ICONS.trash, t('s.deleteSession')],
    ], async (k) => {
      if (k === 'edit') ctx.go('editor', { id: s.id });
      else if (k === 'move') moveToSheet(s);
      else if (k === 'delete') { if (await deleteSession(ctx, s)) draw(); }
      else { state.sessions = moveSession(state.sessions, s.id, k); ctx.save(); draw(); }
    });
  }

  function moveToSheet(s) {
    openSheet(t('s.moveTo'), (sheet, close) => {
      const cur = s.section || '';
      const opts = [['', t('s.noSection')], ...state.sections.map((x) => [x.id, x.name])];
      const box = html(`<div class="pick-list ss-menu">${opts.map(([id, name]) => `<button data-id="${esc(id)}" aria-pressed="${cur === id}"><span>${ICONS.folder}${esc(name)}</span></button>`).join('')}
        <button data-new><span>${ICONS.plus}${t('s.newSection')}</span></button></div>`);
      box.onclick = (e) => {
        if (e.target.closest('[data-new]')) { close(); sectionSheet(ctx, null, draw, s.id); return; }
        const b = e.target.closest('[data-id]');
        if (!b) return;
        state.sessions = putInSection(state.sessions, s.id, b.dataset.id || null);
        ctx.save();
        close();
        draw();
      };
      sheet.appendChild(box);
    });
  }

  function sectionMenu(sec) {
    const i = state.sections.indexOf(sec);
    menuSheet(sec.name, [
      ['edit', ICONS.edit, t('s.editSection')],
      ['up', ICONS.up, t('s.up'), i === 0],
      ['down', ICONS.down, t('s.down'), i === state.sections.length - 1],
      ['delete', ICONS.trash, t('s.deleteSection')],
    ], async (k) => {
      if (k === 'edit') { sectionSheet(ctx, sec, draw); return; }
      if (k === 'delete') {
        const ok = await confirmSheet(t('s.deleteSection'), t('s.delSectionMsg', { name: sec.name }), t('delete'), true);
        if (!ok) return;
        deleteSection(state, sec.id);
      } else state.sections = moveSection(state.sections, sec.id, k);
      ctx.save();
      draw();
    });
  }

  function draw() {
    list.innerHTML = '';
    for (const g of groupSessions(state.sessions, state.sections)) {
      const sec = g.section;
      if (sec) {
        const head = html(`<div class="ss-sec">
          <button class="ss-sec-name" data-toggle aria-expanded="${sec.open !== false}">${ICONS.chevron}<b>${esc(sec.name)}</b><small>${fmt(g.sessions.length)}</small></button>
          <button class="icon-btn" data-more aria-label="${esc(t('s.more', { name: sec.name }))}">${ICONS.more}</button></div>`);
        head.querySelector('[data-toggle]').onclick = () => { sec.open = sec.open === false; ctx.save(); draw(); };
        head.querySelector('[data-more]').onclick = () => sectionMenu(sec);
        list.appendChild(head);
        if (sec.open === false) continue;
        if (!g.sessions.length) list.appendChild(html(`<p class="meta ss-empty">${esc(t('s.sectionEmpty'))}</p>`));
      }
      for (const s of g.sessions) list.appendChild(card(s));
    }
  }

  screen.querySelector('[data-new]').onclick = () => ctx.go('editor', {});
  screen.appendChild(navBar('sessions', ctx.go));
  app.appendChild(screen);
  draw();
}

export function mountEditor(app, ctx, params = {}) {
  const { state } = ctx;
  const existing = state.sessions.find((s) => s.id === params.id);
  const draft = existing
    ? structuredClone(existing)
    : { id: `s${Date.now().toString(36)}`, name: '', scene: 'garden', items: [] };

  const screen = html(`<div class="screen">
    <div class="page-head">
      <button class="icon-btn" data-back aria-label="${t('back')}">${ICONS.back}</button>
      <h1>${existing ? t('s.editTitle') : t('s.new')}</h1><span style="width:38px"></span>
    </div>
    <div class="page-body">
      <label class="field"><span>${t('s.name')}</span><textarea data-name rows="2" maxlength="${NAME_MAX}" placeholder="${esc(t('s.namePh'))}"></textarea></label>
      ${state.sections.length ? `<div class="field"><span class="meta">${t('s.section')}</span><div class="chips" data-sec></div></div>` : ''}
      <div class="field"><span class="meta">${t('s.adhkar')}</span></div>
      <div data-items></div>
      <button class="btn ghost block" data-add style="margin-bottom:16px">${ICONS.plus} ${t('s.addDhikr')}</button>
      <div class="field"><span class="meta">${t('s.scene')}</span></div>
      <div class="scene-pick" data-scenes></div>
      <div class="field look"><span class="meta">${t('s.form')}</span><div class="bead-pick form-pick" data-form></div></div>
      <div class="field look" data-beads-only><span class="meta">${t('s.ring')}</span><div class="chips" data-ring></div></div>
      <div class="field look" data-beads-only><span class="meta">${t('s.beads')}</span><div class="bead-pick" data-beads></div></div>
      <div class="field look"><span class="meta">${t('s.progress')} <small>${t('s.progressNote')}</small></span><div class="chips" data-progress></div></div>
      <div class="field look"><span class="meta">${t('s.tapSound')}</span><div class="pick-list sound-list" data-sound></div></div>
      <p class="meta" data-error style="color:var(--danger);min-height:1.5em"></p>
      <button class="btn block" data-save>${t('save')}</button>
      ${existing ? `<button class="btn danger block" data-delete style="margin-top:10px">${t('s.deleteSession')}</button>` : ''}
    </div></div>`);

  const nameInput = screen.querySelector('[data-name]');
  // A built-in session shows its name in the chosen language; left as it is, it keeps its own name.
  const shownName = existing ? sessionName(existing) : '';
  nameInput.value = shownName;
  draft.name = shownName;
  nameInput.oninput = () => { draft.name = nameInput.value; };

  const secEl = screen.querySelector('[data-sec]');
  const drawSec = () => {
    if (!secEl) return;
    const cur = draft.section || '';
    secEl.innerHTML = [['', t('s.noSection')], ...state.sections.map((x) => [x.id, x.name])]
      .map(([id, name]) => `<button class="chip" data-v="${esc(id)}" aria-pressed="${cur === id}">${esc(name)}</button>`).join('');
  };
  if (secEl) {
    secEl.onclick = (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      if (b.dataset.v) draft.section = b.dataset.v;
      else delete draft.section;
      drawSec();
    };
    drawSec();
  }

  const itemsEl = screen.querySelector('[data-items]');
  function renderItems() {
    itemsEl.innerHTML = '';
    if (!draft.items.length) itemsEl.appendChild(html(`<p class="empty" style="padding:10px">${esc(t('s.empty'))}</p>`));
    draft.items.forEach((it, i) => {
      const row = html(`<div class="card">
        <div class="item-row">
          <div class="text">${esc(it.text)}</div>
          <input type="number" min="1" inputmode="numeric" aria-label="${t('s.count')}" ${it.target === null ? 'disabled' : ''} value="${it.target === null || Number.isNaN(it.target) ? '' : it.target}">
          <label class="switch"><input type="checkbox" ${it.target === null ? 'checked' : ''}> ${t('noLimit')}</label>
        </div>
        <div class="item-tools">
          <button class="icon-btn" data-up aria-label="${t('s.up')}" ${i === 0 ? 'disabled' : ''}>${ICONS.up}</button>
          <button class="icon-btn" data-down aria-label="${t('s.down')}" ${i === draft.items.length - 1 ? 'disabled' : ''}>${ICONS.down}</button>
          <button class="icon-btn" data-del aria-label="${t('delete')}">${ICONS.trash}</button>
        </div></div>`);
      const num = row.querySelector('input[type=number]');
      const unl = row.querySelector('input[type=checkbox]');
      num.oninput = () => { it.target = num.value === '' ? NaN : Number(num.value); };
      unl.onchange = () => {
        it.target = unl.checked ? null : 33;
        renderItems();
      };
      row.querySelector('[data-up]').onclick = () => { [draft.items[i - 1], draft.items[i]] = [draft.items[i], draft.items[i - 1]]; renderItems(); };
      row.querySelector('[data-down]').onclick = () => { [draft.items[i + 1], draft.items[i]] = [draft.items[i], draft.items[i + 1]]; renderItems(); };
      row.querySelector('[data-del]').onclick = () => { draft.items.splice(i, 1); renderItems(); };
      itemsEl.appendChild(row);
    });
  }

  screen.querySelector('[data-add]').onclick = () => {
    openSheet(t('s.pickDhikr'), (sheet, close) => {
      const list = html(`<div class="picker-list">${CATALOG.map((c, i) => `<button data-i="${i}">${esc(c.text)}</button>`).join('')}</div>`);
      list.onclick = (e) => {
        const b = e.target.closest('[data-i]');
        if (!b) return;
        const c = CATALOG[Number(b.dataset.i)];
        draft.items.push({ ...structuredClone(c), target: c.names ? 99 : 33 });
        close();
        renderItems();
      };
      const own = html(`<div style="margin-top:14px">
        <label class="field"><span>${t('s.ownDhikr')}</span><input type="text" maxlength="400" dir="rtl" placeholder="يا حي يا قيوم"></label>
        <button class="btn block">${t('s.add')}</button></div>`);
      own.querySelector('button').onclick = () => {
        const text = own.querySelector('input').value.trim();
        if (!text) return;
        draft.items.push({ text, target: 33 });
        close();
        renderItems();
      };
      sheet.append(list, own);
    });
  };

  const scenesEl = screen.querySelector('[data-scenes]');
  function renderScenes() {
    scenesEl.innerHTML = Object.entries(SCENES)
      .map(([id, s]) => `<button data-id="${id}" aria-pressed="${draft.scene === id}">${THUMBS[id]}${esc(t(`scene.${id}`))}</button>`)
      .join('');
  }
  scenesEl.onclick = (e) => {
    const b = e.target.closest('[data-id]');
    if (b) { draft.scene = b.dataset.id; renderScenes(); }
  };

  // The beads' shape and look, the progress and the tap sound: the session's own, apart from the background.
  const chipsOf = (el, list, key, def, prefix) => {
    const draw = () => {
      el.innerHTML = list.map((o) => `<button class="chip" data-v="${o.id}" aria-pressed="${(draft[key] || def) === o.id}">${esc(t(`${prefix}.${o.id}`))}</button>`).join('');
    };
    el.onclick = (e) => {
      const b = e.target.closest('[data-v]');
      if (b) { draft[key] = b.dataset.v; draw(); }
    };
    draw();
  };
  chipsOf(screen.querySelector('[data-ring]'), RING_SHAPES, 'ring', 'auto', 'ring');
  chipsOf(screen.querySelector('[data-progress]'), PROGRESS_STYLES, 'progress', 'panel', 'prog');
  const beadsEl = screen.querySelector('[data-beads]');
  const drawBeads = () => {
    beadsEl.innerHTML = BEAD_SKINS.map((k) => `<button data-v="${k.id}" aria-pressed="${(draft.beads || 'auto') === k.id}">${skinSwatch(k.id)}<span>${esc(t(`bead.${k.id}`))}</span></button>`).join('');
  };
  beadsEl.onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (b) { draft.beads = b.dataset.v; drawBeads(); }
  };
  drawBeads();
  // A rosary, or another form (a raining cloud, the moon…); the rosary's shape and beads only matter for it.
  const formEl = screen.querySelector('[data-form]');
  const drawForms = () => {
    const cur = draft.form || 'beads';
    formEl.innerHTML = FORMS.map((f) => `<button data-v="${f.id}" aria-pressed="${cur === f.id}">${formSwatch(f.id)}<span>${esc(t(`form.${f.id}`))}</span></button>`).join('');
    screen.querySelectorAll('[data-beads-only]').forEach((x) => { x.hidden = cur !== 'beads'; });
  };
  formEl.onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (b) { draft.form = b.dataset.v; drawForms(); }
  };
  drawForms();
  const soundEl = screen.querySelector('[data-sound]');
  const drawSound = () => {
    const cur = draft.sound || state.settings.tapSound;
    soundEl.innerHTML = TAP_SOUNDS.map((x) => `<button data-v="${x.id}" aria-pressed="${cur === x.id}"><b>${esc(t(`snd.${x.id}`))}</b><small>▶</small></button>`).join('');
  };
  soundEl.onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    draft.sound = b.dataset.v;
    playTap(draft.sound);
    drawSound();
  };
  drawSound();

  const errorEl = screen.querySelector('[data-error]');
  screen.querySelector('[data-save]').onclick = () => {
    draft.name = draft.name.replace(/\s+/g, ' ').trim();
    if (existing && draft.name === shownName.replace(/\s+/g, ' ').trim()) draft.name = existing.name;
    if (!draft.name) { errorEl.textContent = t('s.errName'); return; }
    if (!draft.items.length) { errorEl.textContent = t('s.errItems'); return; }
    if (draft.items.some((it) => it.target !== null && !(Number.isInteger(it.target) && it.target > 0))) {
      errorEl.textContent = t('s.errCount');
      return;
    }
    if (existing) {
      const moved = (existing.section || null) !== (draft.section || null);
      Object.assign(existing, draft);
      if (!draft.section) delete existing.section;
      // A session that changes section goes to the top of its new one.
      if (moved) state.sessions = putInSection(state.sessions, existing.id, draft.section || null);
    } else {
      // A new session goes to the top (of its section, when it has one).
      state.sessions.unshift(draft);
    }
    const saved = state.sessions.find((s) => s.id === draft.id);
    state.progress[saved.id] = clampProgress(saved, state.progress[saved.id]);
    ctx.save();
    ctx.go('sessions');
  };

  const del = screen.querySelector('[data-delete]');
  if (del) {
    del.onclick = async () => {
      if (state.sessions.length === 1) { errorEl.textContent = t('s.errLast'); return; }
      if (await deleteSession(ctx, existing)) ctx.go('sessions');
    };
  }

  screen.querySelector('[data-back]').onclick = () => ctx.go('sessions');
  renderItems();
  renderScenes();
  app.appendChild(screen);
}

const QUICK_COUNTS = [33, 100, 1000, null];

/** «تسبيح سريع»: one dhikr with a count, right away. */
function quickSheet(ctx) {
  const { state } = ctx;
  const current = state.sessions.find((s) => s.id === state.lastSessionId) || state.sessions[0];
  openSheet(t('c.quickTitle'), (sheet, close) => {
    let pick = 0;
    let count = 100;
    const quick = html(`<div class="quick">
      <div class="chips q-text">${CATALOG.map((c, i) => `<button class="chip" data-i="${i}" aria-pressed="${i === pick}">${esc(c.text)}</button>`).join('')}</div>
      <div class="chips q-count">${QUICK_COUNTS.map((n) => `<button class="chip" data-n="${n ?? ''}" aria-pressed="${n === count}">${n === null ? t('noLimit') : fmt(n)}</button>`).join('')}
        <input type="number" min="1" max="100000" inputmode="numeric" placeholder="${t('c.otherCount')}" aria-label="${t('c.otherCount')}"></div>
      <button class="btn block" data-go>${t('c.startTasbih')}</button>
      </div>`);
    const custom = quick.querySelector('input');
    const press = (box, attr, val) => box.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset[attr] === val)));
    quick.querySelector('.q-text').addEventListener('click', (e) => {
      const c = e.target.closest('.chip');
      if (!c) return;
      pick = Number(c.dataset.i);
      press(quick.querySelector('.q-text'), 'i', c.dataset.i);
    });
    quick.querySelector('.q-count').addEventListener('click', (e) => {
      const c = e.target.closest('.chip');
      if (!c) return;
      count = c.dataset.n === '' ? null : Number(c.dataset.n);
      custom.value = '';
      press(quick.querySelector('.q-count'), 'n', c.dataset.n);
    });
    custom.addEventListener('input', () => {
      const n = Math.floor(Number(custom.value));
      if (n >= 1) { count = Math.min(n, 100000); press(quick.querySelector('.q-count'), 'n', '-'); }
    });
    quick.querySelector('[data-go]').addEventListener('click', () => {
      const c = CATALOG[pick];
      const item = { text: c.text, target: count };
      if (c.verse) item.verse = c.verse;
      if (c.note) item.note = c.note;
      let q = state.sessions.find((s) => s.id === 'quick');
      if (!q) {
        q = { id: 'quick', name: 'تسبيح سريع', scene: current.scene, items: [] };
        state.sessions.push(q);
      }
      q.items = [item];
      state.progress.quick = { index: 0, count: 0 };
      state.lastSessionId = 'quick';
      ctx.save();
      close();
      ctx.go('counter');
    });
    sheet.appendChild(quick);
  });
}
