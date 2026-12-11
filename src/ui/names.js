/**
 * «الأسماء»: أسماء الله الحسنى. Two ways to see them (the person picks): cards of all 99 with their meaning,
 * or memorising them nine at a time («تعلّم» card by card, then «اختبر»: the meaning is shown, the name is
 * picked from four; 8 of 9 or better and the group is memorised).
 * «سبّح بالأسماء»: a tasbih through the 99 Names, one Name per tap, kept where it was left.
 */
import { NAMES, NAMES_GROUP, NAMES_HADITH } from '../data/names.js';
import { GROUPS, PASS, groupNames, makeQuiz, finishQuiz, learnedCount, normMemo } from '../core/memorize.js';
import { addCount } from '../core/stats.js';
import { localDateKey } from '../core/date.js';
import { vibrate } from '../platform/haptics.js';
import { playTap, playComplete } from '../audio/sounds.js';
import { html, esc, fmt } from './dom.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { t, lang } from '../i18n/index.js';
import { nameGloss, NAMES_HADITH_TR } from '../i18n/names.js';

/** What the names tasbih counts as in «السجل». */
export const NAMES_DHIKR = 'أسماء الله الحسنى';
const N = NAMES.length;
const LATIN = new Set(['en', 'fr', 'tr']);

export function mountNames(app, ctx) {
  const { state } = ctx;
  state.namesMemo = normMemo(state.namesMemo);
  const screen = html(`<div class="screen names-screen">
    <div class="page-head"></div>
    <div class="page-body"></div></div>`);
  const head = screen.querySelector('.page-head');
  const body = screen.querySelector('.page-body');
  screen.appendChild(navBar('home', ctx.go, true));
  app.appendChild(screen);

  let group = null; // the group open now, or null for the list
  let timer = null;
  let counting = null; // the names tasbih, while it is open
  const view = () => (state.settings.namesView === 'memo' ? 'memo' : 'cards');
  const gloss = (i) => nameGloss(i, NAMES[i].meaning);
  const showLat = LATIN.has(lang());

  function show(build) {
    clearTimeout(timer);
    body.innerHTML = '';
    body.scrollTop = 0;
    build();
  }

  /** The hadith of the 99 Names (and its meaning in other languages). */
  function hadithHtml() {
    const tr = NAMES_HADITH_TR[lang()];
    return `<p lang="ar" dir="rtl">«${esc(NAMES_HADITH.text)}»</p>${tr ? `<p class="nm-tr">${esc(tr[0])}</p><small>${esc(tr[1])}</small>` : `<small>${esc(NAMES_HADITH.ref)}</small>`}`;
  }

  // ---------- the main page: the hadith, «سبّح بالأسماء», and the names as cards or to memorise ----------
  function list() {
    group = null;
    head.innerHTML = `<h1>${t('n.title')}</h1>
      <div class="chips nm-mode" role="tablist"><button class="chip" data-view="cards" aria-pressed="${view() === 'cards'}">${t('n.cards')}</button><button class="chip" data-view="memo" aria-pressed="${view() === 'memo'}">${t('n.memorise')}</button></div>`;
    head.querySelectorAll('[data-view]').forEach((b) => {
      b.onclick = () => { state.settings.namesView = b.dataset.view; ctx.save(); list(); };
    });
    show(() => {
      const done = Math.min(N, state.namesCount || 0);
      const hero = html(`<div class="card nm-intro">${hadithHtml()}
        <button class="btn block nm-count-btn" data-count>${ICONS.names}<span><b>${t('n.count')}</b><small>${done && done < N ? esc(t('of', { i: fmt(done), n: fmt(N) })) : esc(t('n.countSub'))}</small></span></button></div>`);
      hero.querySelector('[data-count]').onclick = openCount;
      body.appendChild(hero);
      if (view() === 'cards') cards();
      else groups();
    });
  }

  function cards() {
    const grid = html(`<div class="nm-cards">${NAMES.map((x, i) => {
      const g = gloss(i);
      return `<div class="nm-c"><span class="nm-cn">${fmt(i + 1)}</span><b lang="ar" dir="rtl">${esc(x.name)}</b>${showLat ? `<i>${esc(g.lat)}</i>` : ''}<small>${esc(g.mean)}</small></div>`;
    }).join('')}</div>`);
    body.appendChild(grid);
  }

  function groups() {
    const memo = state.namesMemo;
    const n = learnedCount(memo);
    const C = 2 * Math.PI * 34;
    body.appendChild(html(`<div class="card nm-hero">
      <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" class="nm-track"/>
        <circle cx="40" cy="40" r="34" class="nm-done" stroke-dasharray="${((n / N) * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 40 40)"/>
        <text x="40" y="44" text-anchor="middle">${fmt(n)}</text></svg>
      <div><b>${n ? esc(t('n.learned', { n: fmt(n), m: fmt(N) })) : t('n.start')}</b>
        <p class="nm-sec">${t('n.sec')}</p></div></div>`));
    const grid = html('<div class="nm-groups"></div>');
    for (let g = 0; g < GROUPS; g++) {
      const done = memo.learned.includes(g);
      const best = memo.best[g];
      const names = groupNames(g);
      const status = done ? t('n.memorised') : best != null ? t('n.best', { n: fmt(best), m: fmt(names.length) }) : t('n.begin');
      grid.appendChild(html(`<button class="card nm-group${done ? ' done' : ''}" data-g="${g}">
        <span class="nm-gnum">${fmt(g + 1)}</span>
        <span class="nm-gtext"><b>${t('n.group', { n: fmt(g + 1) })}</b><span lang="ar" dir="rtl">${names.slice(0, 3).map((x) => esc(x.name)).join(' · ')} …</span></span>
        <span class="nm-gstate">${esc(status)}</span></button>`));
    }
    grid.addEventListener('click', (e) => {
      const b = e.target.closest('[data-g]');
      if (b) learn(Number(b.dataset.g), 0);
    });
    body.appendChild(grid);
  }

  function groupHead(g, mode) {
    group = g;
    head.innerHTML = `<button class="icon-btn" data-back aria-label="${t('back')}">${ICONS.back}</button>
      <h1>${t('n.group', { n: fmt(g + 1) })}</h1>
      <div class="chips nm-mode"><button class="chip" data-mode="learn" aria-pressed="${mode === 'learn'}">${t('n.learn')}</button><button class="chip" data-mode="test" aria-pressed="${mode === 'test'}">${t('n.test')}</button></div>`;
    head.querySelector('[data-back]').onclick = list;
    head.querySelector('[data-mode="learn"]').onclick = () => learn(g, 0);
    head.querySelector('[data-mode="test"]').onclick = () => test(g);
  }

  // ---------- «تعلّم»: one big card per name ----------
  function learn(g, at) {
    groupHead(g, 'learn');
    show(() => {
      const names = groupNames(g);
      const i = g * NAMES_GROUP + at;
      const last = at === names.length - 1;
      const gl = gloss(i);
      const card = html(`<div class="nm-card">
        <div class="nm-of">${esc(t('of', { i: fmt(i + 1), n: fmt(N) }))}</div>
        <div class="nm-big" lang="ar" dir="rtl">${esc(NAMES[i].name)}</div>
        ${showLat ? `<div class="nm-lat">${esc(gl.lat)}</div>` : ''}
        <div class="nm-mean">${esc(gl.mean)}</div></div>`);
      const dots = html(`<div class="nm-dots">${names.map((x, j) => `<button data-j="${j}" aria-label="${esc(x.name)}" class="${j === at ? 'cur' : j < at ? 'seen' : ''}"></button>`).join('')}</div>`);
      const actions = html(`<div class="actions nm-actions">
        <button class="btn ghost" data-prev ${at === 0 ? 'disabled' : ''}>${t('n.prev')}</button>
        <button class="btn" data-next>${last ? t('n.testSelf') : t('n.next')}</button></div>`);
      dots.onclick = (e) => { const b = e.target.closest('[data-j]'); if (b) learn(g, Number(b.dataset.j)); };
      actions.querySelector('[data-prev]').onclick = () => learn(g, at - 1);
      actions.querySelector('[data-next]').onclick = () => (last ? test(g) : learn(g, at + 1));
      // swipe the card towards the left for the next name
      let x0 = null;
      card.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
      card.addEventListener('pointerup', (e) => {
        if (x0 === null) return;
        const dx = e.clientX - x0;
        x0 = null;
        if (dx < -40 && !last) learn(g, at + 1);
        else if (dx > 40 && at > 0) learn(g, at - 1);
      });
      body.append(card, dots, actions);
    });
  }

  // ---------- «اختبر»: the meaning is shown, pick the name ----------
  function test(g) {
    groupHead(g, 'test');
    const quiz = makeQuiz(g);
    let q = 0;
    let right = 0;
    const ask = () => show(() => {
      const it = quiz[q];
      body.appendChild(html(`<div class="nm-qhead"><span>${esc(t('n.question', { i: fmt(q + 1), n: fmt(quiz.length) }))}</span><b>${esc(t('n.right', { n: fmt(right) }))}</b></div>`));
      body.appendChild(html(`<div class="nm-card q"><small>${t('n.which')}</small><div class="nm-mean">${esc(gloss(it.answer).mean)}</div></div>`));
      const opts = html(`<div class="nm-opts">${it.options.map((o) => `<button data-o="${o}"><span lang="ar" dir="rtl">${esc(NAMES[o].name)}</span>${showLat ? `<small>${esc(gloss(o).lat)}</small>` : ''}</button>`).join('')}</div>`);
      opts.onclick = (e) => {
        const b = e.target.closest('[data-o]');
        if (!b || opts.classList.contains('answered')) return;
        opts.classList.add('answered');
        const ok = Number(b.dataset.o) === it.answer;
        if (ok) right++;
        else if (state.settings.vibration) vibrate('tap');
        b.classList.add(ok ? 'right' : 'wrong');
        opts.querySelector(`[data-o="${it.answer}"]`).classList.add('right');
        timer = setTimeout(() => { q++; if (q < quiz.length) ask(); else result(g, right, quiz.length); }, ok ? 700 : 1500);
      };
      body.appendChild(opts);
    });
    ask();
  }

  function result(g, right, of) {
    const was = state.namesMemo.learned.includes(g);
    state.namesMemo = finishQuiz(state.namesMemo, g, right);
    ctx.save();
    const passed = right >= PASS;
    show(() => {
      body.appendChild(html(`<div class="nm-card result ${passed ? 'pass' : ''}">
        <div class="nm-score">${fmt(right)} <small>${esc(t('n.outOf', { n: fmt(of) }))}</small></div>
        <div class="nm-mean">${esc(passed ? (was ? t('n.stillKnow') : t('n.passed')) : t('n.need', { p: fmt(PASS), n: fmt(of) }))}</div></div>`));
      const next = passed && g + 1 < GROUPS;
      const actions = html(`<div class="actions nm-actions">
        <button class="btn ghost" data-again>${passed ? t('n.backGroups') : t('n.learnAgain')}</button>
        <button class="btn" data-go>${next ? t('n.nextGroup') : passed ? t('done') : t('n.retry')}</button></div>`);
      actions.querySelector('[data-again]').onclick = () => (passed ? list() : learn(g, 0));
      actions.querySelector('[data-go]').onclick = () => (next ? learn(g + 1, 0) : passed ? list() : test(g));
      body.appendChild(actions);
    });
  }

  // ---------- «سبّح بالأسماء»: one Name per tap, 1 to 99 ----------
  function openCount() {
    const R = 46;
    const C = 2 * Math.PI * R;
    const box = html(`<div class="nm-count" role="dialog" aria-label="${t('n.count')}">
      <div class="nmc-top">
        <button class="icon-btn" data-close aria-label="${t('n.close')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <span class="nmc-of"></span>
        <span style="width:38px"></span>
      </div>
      <div class="nmc-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${R}" class="nmc-track"/><circle cx="50" cy="50" r="${R}" class="nmc-fill" transform="rotate(-90 50 50)" stroke-dasharray="0 ${C.toFixed(1)}"/></svg>
        <div class="nmc-name" lang="ar" dir="rtl"></div>
      </div>
      <div class="nmc-lat"></div>
      <div class="nmc-mean"></div>
      <div class="nmc-hint">${t('n.tapHint')}</div>
      <div class="nmc-done" hidden><b>${t('n.complete')}</b><div class="nmc-hadith">${hadithHtml()}</div><button class="btn" data-restart>${t('n.restart')}</button></div>
      <div class="nmc-bottom"><button class="btn ghost" data-undo>${ICONS.undo}<span>${t('n.undo')}</span></button></div>
    </div>`);
    const $ = (s) => box.querySelector(s);
    const els = { of: $('.nmc-of'), fill: $('.nmc-fill'), name: $('.nmc-name'), lat: $('.nmc-lat'), mean: $('.nmc-mean'), hint: $('.nmc-hint'), done: $('.nmc-done'), undo: $('[data-undo]') };

    function render(anim) {
      const k = Math.min(N, Math.max(0, state.namesCount || 0));
      const complete = k >= N;
      const i = complete ? N - 1 : k;
      els.of.textContent = t('of', { i: fmt(complete ? N : k + 1), n: fmt(N) });
      els.fill.setAttribute('stroke-dasharray', `${((k / N) * C).toFixed(1)} ${C.toFixed(1)}`);
      els.name.textContent = NAMES[i].name;
      els.name.classList.toggle('long', NAMES[i].name.length > 8);
      const g = gloss(i);
      els.lat.textContent = showLat ? g.lat : '';
      els.mean.textContent = g.mean;
      box.classList.toggle('complete', complete);
      els.done.hidden = !complete;
      els.hint.hidden = complete;
      els.undo.disabled = k === 0;
      if (anim) {
        els.name.classList.remove('pop');
        void els.name.offsetWidth;
        els.name.classList.add('pop');
      }
    }

    function step(d) {
      const k = Math.min(N, Math.max(0, state.namesCount || 0));
      if ((d > 0 && k >= N) || (d < 0 && k <= 0)) return;
      state.namesCount = k + d;
      state.stats = addCount(state.stats, localDateKey(new Date()), NAMES_DHIKR, d);
      ctx.save();
      if (d > 0) {
        const finished = state.namesCount >= N;
        if (state.settings.sound) { if (finished) playComplete(); else playTap(state.settings.tapSound); }
        if (state.settings.vibration) vibrate(finished ? 'complete' : 'tap');
      }
      render(d > 0);
    }

    const close = (refresh = true) => {
      document.removeEventListener('keydown', onKey);
      box.remove();
      counting = null;
      if (refresh) list();
    };
    const onKey = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); step(1); }
      else if (e.code === 'Backspace') { e.preventDefault(); step(-1); }
      else if (e.code === 'Escape') close();
    };
    box.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || box.classList.contains('complete')) return;
      step(1);
    });
    $('[data-close]').onclick = () => close();
    els.undo.onclick = () => step(-1);
    $('[data-restart]').onclick = () => { state.namesCount = 0; ctx.save(); render(true); };
    document.addEventListener('keydown', onKey);
    screen.appendChild(box);
    counting = { close };
    render(false);
  }

  // Android back: close the names tasbih, or go from a group to the list.
  ctx.backHook = () => {
    if (counting) { counting.close(); return true; }
    if (group === null) return false;
    list();
    return true;
  };
  list();
  return () => {
    clearTimeout(timer);
    counting?.close(false);
    ctx.backHook = null;
  };
}
