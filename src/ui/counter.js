import { tap, undo, skip, ringView, roundsBefore, sessionTarget, sessionDone, sceneView, RING_MAX, RING_FIT } from '../core/session.js';
import { addCount } from '../core/stats.js';
import { localDateKey } from '../core/date.js';
import { normalizeDhikr } from '../core/text.js';
import { nextCue, sayOf } from '../core/next.js';
import { sessionSky, skyStep } from '../core/sky.js';
import { verseFor } from '../data/adhkar.js';
import { playTap, playComplete, TAP_SOUNDS } from '../audio/sounds.js';
import { paceFrom, clampPace, LEARN_TAPS, addPace, removePace, PACE_NAME_MAX } from '../core/auto.js';
import { vibrate } from '../platform/haptics.js';
import { createScene, SCENES } from '../scenes/index.js';
import { shapePoints, shapeTrack, slidePlace } from './shapes.js';
import { skinOf, paintSkin, strengthOf, strengthColors, STRENGTHS } from './beads.js';
import { formOf, createForm } from './forms.js';
import { createRainland } from './rainland.js';
import { html, esc, confirmSheet, openSheet, fmt, toast } from './dom.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { floatingSupported, floatingRunning, canFloat, requestFloatPermission, startFloating, stopFloating, floatStatus, floatClear, shareText, openAppPermissions, lockRunning, startLock, stopLock, readyAuto } from '../platform/floating.js';
import { speak, stopSpeaking, isSpeaking, speechSupported, speechState, openSpeechSettings } from '../platform/speech.js';
import { ensurePermission } from '../platform/notify.js';

import { setAwake } from '../platform/awake.js';
import { t, tDhikrs, isRtl, lang } from '../i18n/index.js';
import { glossFor, verseMeaning, refFor, sessionName } from '../i18n/gloss.js';
import { endFor } from '../data/ends.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const BEAD_R = 118; // radius of the bead circle in the ring's viewBox (-160..160)
const SHORT = 14; // normalized length that gets the big two-line calligraphy
const LONG = 40; // above this the text is shown in full above the ring
/** «حجم الخط» from the settings (0.8–1.6). */
const textScale = () => Number(getComputedStyle(document.documentElement).getPropertyValue('--text-scale')) || 1;

/** Splits a short dhikr into two balanced lines, like «الحمد / لله». */
function twoLines(text) {
  const words = text.split(' ');
  if (words.length < 2) return [text];
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
    if (d < bestDiff) { bestDiff = d; best = i; }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

function beadPoint(k, size) {
  const a = ((-90 - (k * 360) / (size + 1)) * Math.PI) / 180;
  return { x: BEAD_R * Math.cos(a), y: BEAD_R * Math.sin(a) };
}

export function mountCounter(app, ctx) {
  const { state } = ctx;
  const session = state.sessions.find((s) => s.id === state.lastSessionId) || state.sessions[0];
  state.lastSessionId = session.id;
  if (!state.progress[session.id]) state.progress[session.id] = { index: 0, count: 0 };

  // «المشاهد الحية» off: a plain background and only the words and the end card under the ring.
  const living = state.settings.scenes !== false;
  const sceneId = living ? session.scene : 'plain';
  // Under the dhikr: how to say it and what it means (in Arabic too, in English, for whoever reads it with you).
  const glossOn = state.settings.gloss !== false;
  const glossLang = lang() === 'ar' ? 'en' : lang();
  const screen = html(`
    <div class="screen counter theme-${esc(sceneId)}${living && SCENES[session.scene]?.dark ? ' dark-scene' : ''}">
      <div class="scene-bg" aria-hidden="true"></div>
      <header class="top">
        <div class="brand">
          <span class="logo">${ICONS.beads}</span>
          <span><b>${t('app')}</b><small>${esc(sessionName(session))}</small></span>
        </div>
        <div class="total" aria-live="polite"><b></b><span></span></div>
      </header>
      <div class="tools">
        <button data-act="reset">${ICONS.reset}<span>${t('c.reset')}</span></button>
        <span class="tools-gap"></span>
        <button data-act="sound" aria-pressed="true">${ICONS.sound}<span>${t('c.sound')}</span></button>
        <button data-act="vibration" aria-pressed="true">${ICONS.vibrate}<span>${t('c.vibration')}</span></button>
        ${floatingSupported() ? `<button data-act="away" aria-pressed="false">${ICONS.away}<span>${t('c.away')}</span></button>` : ''}
        <button data-act="auto" aria-pressed="false">${ICONS.auto}<span>${t('c.auto')}</span></button>
        ${ctx.voiceSupported?.() ? `<button data-act="voice" aria-pressed="false">${ICONS.mic}<span>${t('c.voice')}</span></button>` : ''}
        ${floatingSupported() ? `<button data-act="float" aria-pressed="false">${ICONS.float}<span>${t('c.float')}</span></button>` : ''}
        ${floatingSupported() ? `<button data-act="lock" aria-pressed="false">${ICONS.lock}<span>${t('c.lock')}</span></button>` : ''}
      </div>
      <div class="progress"><i></i></div>
      <div class="dhikr-panel" hidden></div>
      <section class="tapzone" aria-label="${t('c.tapzone')}">
        <div class="auto-hint" aria-live="polite"></div>
        <div class="verse"><div class="longtext" lang="ar" dir="rtl" hidden></div><div class="ayah" lang="ar" dir="rtl"></div><div class="ref"></div><div class="note"></div></div>
        <div class="ring-wrap">
          <div class="ring">
            <svg viewBox="-160 -160 320 320" aria-hidden="true">
              <defs>
                <radialGradient id="gLit" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#b4c6a8"/><stop offset=".6" stop-color="#7e9472"/><stop offset="1" stop-color="#5f7556"/></radialGradient>
                <radialGradient id="gUnlit" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ebe2d0"/><stop offset=".6" stop-color="#cdbfa3"/><stop offset="1" stop-color="#ad9d80"/></radialGradient>
                ${Array.from({ length: STRENGTHS }, (_, i) => `<radialGradient id="gS${i}" cx=".35" cy=".3" r=".75"><stop offset="0"/><stop offset=".6"/><stop offset="1"/></radialGradient>`).join('')}
                <radialGradient id="gHead" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#7a6d60"/><stop offset=".7" stop-color="#4a4038"/><stop offset="1" stop-color="#2f2822"/></radialGradient>
              </defs>
              <circle r="152" fill="none" stroke="#d9cfbc" stroke-width="1.3"/>
              <circle r="146" fill="none" stroke="#e3dac9" stroke-width=".8"/>
              <circle r="${BEAD_R}" fill="none" stroke="#e1d7c4" stroke-width=".8"/>
              <g class="form-layer"></g>
              <g class="beads"></g>
              <g class="ripples"></g>
            </svg>
            <div class="ring-center"><div class="dhikr" lang="ar" dir="rtl"></div><div class="count"></div><div class="lap"></div></div>
          </div>
        </div>
        <div class="gloss"${lang() === 'ar' ? ' lang="en" dir="ltr"' : ''} hidden><b></b><span></span></div>
        <button class="next-btn" data-act="next" hidden>${t('c.next')} ${isRtl() ? '←' : '→'}</button>
      </section>
      <div class="scene"></div>
    </div>`);
  screen.appendChild(navBar('sessions', ctx.go, true));
  app.appendChild(screen);

  const $ = (sel) => screen.querySelector(sel);
  const els = {
    total: $('.total b'), totalOf: $('.total span'), bar: $('.progress i'), progressBar: $('.progress'),
    verse: $('.verse'), longtext: $('.longtext'), ayah: $('.ayah'), ref: $('.ref'), note: $('.note'),
    ring: $('.ring'), beads: $('.beads'), ripples: $('.ripples'), formLayer: $('.form-layer'),
    dhikr: $('.dhikr'), count: $('.count'), lap: $('.lap'),
    next: $('.next-btn'), zone: $('.tapzone'), scene: $('.scene'), bg: $('.scene-bg'), panel: $('.dhikr-panel'),
    sound: $('[data-act="sound"]'), vibration: $('[data-act="vibration"]'), float: $('[data-act="float"]'), voice: $('[data-act="voice"]'), lock: $('[data-act="lock"]'), away: $('[data-act="away"]'),
    auto: $('[data-act="auto"]'), autoLabel: $('[data-act="auto"] span'), hint: $('.auto-hint'),
    gloss: $('.gloss'), glossLat: $('.gloss b'), glossMean: $('.gloss span'),
  };

  const form = formOf(session.form);
  let scene = createScene(sceneId, els.scene, els.bg, { pond: form === 'cloud', end: endFor(session) });
  // The beads' shape and look are the session's own choice, apart from the background:
  // a different loop for each dhikr («تسبيح الزهراء») or the circle; rain drops, pearls, wood…
  // Or no rosary at all: a raining cloud, the moon, a flower, a lantern.
  const formObj = createForm(form, els.formLayer);
  els.ring.classList.toggle('formed', !!formObj);
  els.ring.classList.add(`form-${form}`);
  // Under the raining cloud: the drops fall to a pond on the ground and grass spreads from it.
  const rainland = form === 'cloud' && !SCENES[sceneId]?.ground ? createRainland(els.scene) : null;
  document.getElementById('fx')?.classList.toggle('raining', !!rainland);
  let doneShown = false; // the session was just finished: the ground stays green, the moon full
  let formFrac = 0; // how far the whole session is (the moon and the lantern follow it)
  const shaped = !formObj && (session.ring === 'shapes' || (session.ring !== 'circle' && SCENES[sceneId]?.ring === 'shapes'));
  const skin = skinOf(session.beads) ? session.beads : 'auto';
  const skinShape = skinOf(skin)?.shape || 'ball';
  let shape = 0;
  let track = null; // where the beads slide (shaped loops)
  let headEl = null;
  let streakEl = null;
  let beadPos = [];
  let shownLit = null;
  let slideAnim = 0;
  const tapSound = () => session.sound || state.settings.tapSound;
  const burden = sceneId === 'burden';
  const total = sessionTarget(session);
  // Light added to the sky per tasbih: a whole session takes the night to full day.
  const skyPerTap = 1 / (total ?? 99);
  // Where each dhikr ends (in tasbih from the start), for the scenes that mark it.
  const bounds = total === null ? null : session.items.reduce((a, it) => [...a, (a.at(-1) ?? 0) + it.target], []);
  /** What the scene draws: the session view plus its total, the sky (night → day with this session) and the tasbih done so far. */
  const view = (p) => { const v = sceneView(session, p); return { ...v, total, sky: sessionSky(v.fraction), done: sessionDone(session, p), bounds }; };

  // Lines on the progress bar where each dhikr ends.
  const marks = [];
  if (total !== null && session.items.length > 1) {
    let acc = 0;
    for (const it of session.items.slice(0, -1)) {
      acc += it.target;
      const m = document.createElement('b');
      m.style.insetInlineStart = `${((acc / total) * 100).toFixed(2)}%`;
      els.progressBar.appendChild(m);
      marks.push({ m, at: acc });
    }
  }
  // A row per dhikr with its own count and bar (sessions of 2–4 adhkar), instead of the one bar.
  const rows = [];
  const progressStyle = session.progress || 'panel';
  if (session.items.length >= 2 && session.items.length <= 4 && progressStyle !== 'bar') {
    els.progressBar.hidden = true;
    els.panel.hidden = false;
    els.panel.classList.toggle('cards', progressStyle === 'cards');
    session.items.forEach((it) => {
      const words = it.text.split(' ');
      const name = words.length > 3 ? `${words.slice(0, 3).join(' ')}…` : it.text;
      const row = html(`<div class="dp-row"><span class="dp-name" lang="ar" dir="rtl">${esc(name)}</span><span class="dp-bar"><i></i></span><span class="dp-num"></span></div>`);
      els.panel.appendChild(row);
      rows.push({ row, fill: row.querySelector('i'), num: row.querySelector('.dp-num'), target: it.target });
    });
  }

  function renderPanel(p, all = false) {
    rows.forEach((r, i) => {
      const c = all || i < p.index ? (r.target ?? 0) : i === p.index ? p.count : 0;
      const full = r.target !== null && (all || i < p.index || c >= r.target);
      const frac = r.target === null ? (c % RING_MAX) / RING_MAX : Math.min(1, c / r.target);
      r.fill.style.width = `${(frac * 100).toFixed(1)}%`;
      r.num.textContent = full ? `✓ ${fmt(r.target)}` : r.target === null ? fmt(c) : `${fmt(c)}/${fmt(r.target)}`;
      r.row.classList.toggle('cur', !all && i === p.index);
      r.row.classList.toggle('full', full);
    });
  }

  let beadEls = [];
  let shownItem = null;
  let switchTimer = null;
  let overlay = null;
  let closeOverlay = null;

  const progress = () => state.progress[session.id];

  /** One bead's outline around (0, 0): a ball, a rain drop, a cut crystal or a star. */
  function beadShape(r) {
    const f = (v) => (v * r).toFixed(2);
    if (skinShape === 'rain') {
      return `<path d="M0 ${f(-1.45)}C${f(0.55)} ${f(-0.7)} ${f(1)} ${f(-0.15)} ${f(1)} ${f(0.3)}A${f(1)} ${f(1)} 0 0 1 ${f(-1)} ${f(0.3)}C${f(-1)} ${f(-0.15)} ${f(-0.55)} ${f(-0.7)} 0 ${f(-1.45)}Z"/>`
        + `<ellipse class="shine" cx="${f(-0.38)}" cy="${f(0.1)}" rx="${f(0.2)}" ry="${f(0.42)}"/>`;
    }
    if (skinShape === 'crystal') {
      return `<path d="M0 ${f(-1.2)}L${f(1.05)} ${f(-0.3)}L${f(0.62)} ${f(1)}H${f(-0.62)}L${f(-1.05)} ${f(-0.3)}Z"/>`
        + `<path class="facet" d="M${f(-1.05)} ${f(-0.3)}H${f(1.05)}M0 ${f(-1.2)}L${f(-0.4)} ${f(-0.3)}L0 ${f(1)}L${f(0.4)} ${f(-0.3)}Z"/>`;
    }
    if (skinShape === 'star') {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = (i % 2 ? 0.55 : 1.3) * r;
        return `${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`;
      });
      return `<path d="M${pts.join('L')}Z" stroke-linejoin="round"/>`;
    }
    return `<circle r="${r.toFixed(2)}"/>`;
  }

  function makeBead(r) {
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'bead');
    g.setAttribute('fill', 'url(#gUnlit)');
    g.style.setProperty('--i', String(beadEls.length));
    g.innerHTML = `<g class="bead-in">${beadShape(r)}</g>`;
    els.beads.appendChild(g);
    beadEls.push(g);
    beadPos.push({ x: 0, y: 0 });
    return g;
  }

  function place(i, p) {
    beadPos[i] = p;
    beadEls[i].setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
  }

  function drawBeads(size) {
    els.beads.innerHTML = '';
    beadEls = [];
    beadPos = [];
    shownLit = null;
    cancelAnimationFrame(slideAnim);
    if (formObj) { formObj.draw(size); return; }
    if (shaped) { drawShape(size); return; }
    const r = Math.min(14, ((2 * Math.PI * BEAD_R) / (size + 1)) * 0.36);
    const head = document.createElementNS(SVGNS, 'g');
    head.innerHTML = `<circle cx="0" cy="${-BEAD_R}" r="${Math.max(r + 3, 12)}" fill="url(#gHead)"/><circle cx="0" cy="${-BEAD_R}" r="${Math.max(r - 2, 7)}" fill="none" stroke="#8f8274" stroke-width="1.2"/>`;
    els.beads.appendChild(head);
    for (let k = 1; k <= size; k++) {
      makeBead(r);
      place(k - 1, beadPoint(k, size));
    }
  }

  /**
   * The beads along this dhikr's shape, the head bead with its tassel, and the thread. As in
   * the video, the string turns one place per tasbih: the counted bead comes to the bottom.
   */
  function drawShape(size) {
    const { points, length, path } = shapePoints(shape, size);
    track = shapeTrack(shape);
    const r = Math.min(13, (length / (size + 1)) * 0.4);
    const thread = document.createElementNS(SVGNS, 'path');
    thread.setAttribute('class', 'thread');
    thread.setAttribute('d', `M${path.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z`);
    els.beads.appendChild(thread);
    // where the thumb counts: the bottom of the loop
    const thumb = document.createElementNS(SVGNS, 'circle');
    thumb.setAttribute('class', 'thumb');
    thumb.setAttribute('cx', points[0].x.toFixed(1));
    thumb.setAttribute('cy', points[0].y.toFixed(1));
    thumb.setAttribute('r', (r * 1.9).toFixed(1));
    els.beads.appendChild(thumb);
    streakEl = document.createElementNS(SVGNS, 'path');
    streakEl.setAttribute('class', 'streak');
    els.beads.appendChild(streakEl);
    for (let k = 0; k < size; k++) makeBead(r);
    const hr = Math.max(r + 2.5, 10);
    // The outer group carries the head's place; the inner one the pop-in animation (a CSS
    // animation on the same element would override its place and leave it in the middle).
    headEl = document.createElementNS(SVGNS, 'g');
    headEl.innerHTML = `<g class="head"><path class="tassel" d="M0 ${hr * 0.6}l-${hr * 0.55} ${hr * 3.2}h${hr * 1.1}z"/>
      <path class="tassel-cord" d="M0 0v${hr * 1.4}"/>
      <ellipse rx="${hr * 0.85}" ry="${hr * 1.15}" fill="url(#gHead)"/></g>`;
    els.beads.appendChild(headEl);
  }

  /** Puts the beads where `lit` counted beads leave them; one step from where they were slides there. */
  function slideTo(lit) {
    const n = beadEls.length;
    if (!track || !n) return;
    const from = shownLit;
    shownLit = lit;
    const at = (b, c) => track(slidePlace(b, c, n));
    const set = (b, p) => (b < 0 ? headEl.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`) : place(b, p));
    cancelAnimationFrame(slideAnim);
    if (from === null || Math.abs(lit - from) !== 1) {
      for (let b = -1; b < n; b++) set(b, at(b, lit));
      return;
    }
    const t0 = performance.now();
    const dur = 420;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - (1 - k) ** 3;
      for (let b = -1; b < n; b++) {
        const u0 = slidePlace(b, from, n);
        let d = slidePlace(b, lit, n) - u0;
        if (d > 0.5) d -= 1;
        if (d < -0.5) d += 1;
        set(b, track(u0 + d * e));
      }
      if (k < 1) slideAnim = requestAnimationFrame(step);
    };
    slideAnim = requestAnimationFrame(step);
    // the counted bead's place is known now (for the ripple and the scenes)
    for (let b = 0; b < n; b++) beadPos[b] = at(b, lit);
    streak();
  }

  /** A light stroke along the loop, the way the beads go. */
  function streak() {
    if (!streakEl || !track) return;
    const pts = Array.from({ length: 14 }, (_, i) => track(-i * 0.012)).map((p) => `${(p.x * 0.84).toFixed(1)} ${(p.y * 0.84).toFixed(1)}`);
    streakEl.setAttribute('d', `M${pts.join('L')}`);
    streakEl.classList.remove('go');
    void streakEl.getBoundingClientRect();
    streakEl.classList.add('go');
  }

  /**
   * rounds: full rounds of the string said before this one. The beads still to come keep the colour that
   * round gave them, the counted ones get the next, stronger one (nothing goes blank after 33).
   */
  function setLit(lit, rounds = 0) {
    if (formObj) { formObj.set(lit, formFrac); return; }
    const now = `url(#gS${strengthOf(rounds + 1)})`;
    const before = `url(#gS${strengthOf(rounds)})`;
    beadEls.forEach((c, i) => c.setAttribute('fill', i < lit ? now : before));
    if (shaped) slideTo(lit);
  }

  /** The beads' colours of every round, from the theme's or the skin's blank and full colour. */
  function paintStrengths() {
    const svg = els.ring.querySelector('svg');
    const stops = (id) => [...svg.querySelectorAll(`${id} stop`)].map((s) => getComputedStyle(s).stopColor || s.getAttribute('stop-color') || '#000');
    strengthColors(stops('#gUnlit'), stops('#gLit')).forEach((colors, i) => {
      svg.querySelectorAll(`#gS${i} stop`).forEach((s, k) => { s.style.stopColor = colors[k]; });
    });
  }

  function renderItem(item) {
    shownItem = item;
    // Each dhikr has its own bead colour in some themes (gold, pearl, cream…), and its own shape.
    const at = Math.max(0, session.items.indexOf(item));
    // One colour for the whole session, growing stronger round after round.
    els.ring.dataset.tone = '0';
    els.ring.dataset.skin = skin;
    paintSkin(els.ring.querySelector('svg'), skin);
    paintStrengths();
    els.ring.classList.toggle('shaped', shaped);
    els.ring.classList.remove('morph', 'intro');
    if (shaped) {
      shape = at % 3;
      els.ring.dataset.shape = String(shape);
      void els.ring.offsetWidth;
      // the very start: the beads come one by one, as in the video; then each dhikr's new shape grows in
      const fresh = at === 0 && progress().count === 0;
      els.ring.classList.add(fresh ? 'intro' : 'morph');
    }
    const v = verseFor(item);
    els.ayah.textContent = v.text;
    els.ayah.hidden = !v.text;
    els.ref.textContent = refFor(v.ref);
    // Other languages: the verse's meaning in place of the Arabic note.
    const note = lang() === 'ar' ? v.note : glossOn ? verseMeaning(v.ref) : '';
    els.note.textContent = note;
    els.note.hidden = !note;
    // How the dhikr is said and what it means (for people who do not read Arabic).
    const g = glossOn ? glossFor(item.text, glossLang) : null;
    els.gloss.hidden = !g;
    els.glossLat.textContent = g?.lat || '';
    els.glossLat.hidden = !g?.lat;
    els.glossMean.textContent = g?.mean || '';

    const len = normalizeDhikr(item.text).length;
    els.dhikr.className = 'dhikr';
    els.dhikr.style.fontSize = '';
    els.dhikr.style.maxHeight = '';
    if (len <= SHORT && shaped && shape === 2) {
      // Infinity sign: the dhikr goes above the beads on one line.
      els.dhikr.textContent = item.text;
      els.dhikr.style.fontSize = `${Math.round(els.ring.clientWidth * 0.12 * Math.min(1.25, textScale()))}px`;
    } else if (len <= SHORT) {
      els.dhikr.innerHTML = twoLines(item.text).map((l) => `<div>${esc(l)}</div>`).join('');
      els.dhikr.style.fontSize = `${Math.round(els.ring.clientWidth * 0.15 * Math.min(1.25, textScale()))}px`;
    } else if (len <= LONG) {
      els.dhikr.textContent = item.text;
      els.dhikr.style.fontSize = `${Math.round(els.ring.clientWidth * (len <= 24 ? 0.095 : 0.075) * Math.min(1.25, textScale()))}px`;
    } else {
      els.dhikr.textContent = '';
    }
    // Long adhkar (آية الكرسي، المعوذات…) are read in full above the ring; the ring keeps the count.
    const long = len > LONG;
    els.longtext.hidden = !long;
    els.longtext.textContent = long ? item.text : '';
    els.longtext.scrollTop = 0;
    if (long) els.ayah.hidden = true;
    els.verse.classList.toggle('long', long);
    els.count.classList.toggle('big', long);
    drawBeads(ringView(0, item.target).size);
  }

  function renderCounts(item, count) {
    const view = ringView(count, item.target);
    setLit(view.lit, roundsBefore(session, session.items.indexOf(item)) + view.lap - 1);
    els.count.textContent = item.target === null ? fmt(count) : `${fmt(count)} / ${fmt(item.target)}`;
    els.lap.textContent = view.size === RING_MAX && count >= RING_MAX ? t('c.lap', { n: fmt(view.lap) }) : '';
  }

  function renderHeader() {
    const p = progress();
    const total = sessionTarget(session);
    const done = sessionDone(session, p);
    els.total.textContent = fmt(done);
    els.totalOf.textContent = total === null ? '' : ` / ${fmt(total)}`;
    const frac = total === null ? (p.count % RING_MAX) / RING_MAX : done / total;
    els.bar.style.width = `${(frac * 100).toFixed(2)}%`;
    marks.forEach(({ m, at }) => m.classList.toggle('past', done >= at));
    renderPanel(p);
    const item = session.items[p.index];
    els.next.hidden = !(item.target === null && session.items.length > 1);
  }

  function render() {
    const p = progress();
    const item = session.items[p.index];
    formFrac = doneShown ? 1 : sceneView(session, p).fraction;
    if (item !== shownItem) renderItem(item);
    renderCounts(item, p.count);
    // Finished and not started again: the whole string keeps the colour it ended with.
    if (doneShown && !formObj) setLit(beadEls.length, Math.max(0, roundsBefore(session, session.items.length) - 1));
    renderHeader();
    rainland?.set(formFrac);
  }

  function crossFadeTo() {
    els.verse.classList.add('fading');
    els.dhikr.classList.add('fading');
    switchTimer = setTimeout(() => {
      switchTimer = null;
      els.ring.classList.add('reset');
      render();
      els.verse.classList.remove('fading');
      els.dhikr.classList.remove('fading');
      setTimeout(() => els.ring.classList.remove('reset'), 500);
    }, 380);
  }

  /** Where a point of the ring (its own units) is on the screen. */
  function onScreen(p) {
    const m = els.ripples.getScreenCTM();
    return m ? { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f } : null;
  }

  function ripple(beadIndex) {
    if (formObj) return onScreen(formObj.hit(beadIndex + 1));
    const c = beadEls[beadIndex];
    const p = beadPos[beadIndex];
    if (!c || !p) return null;
    const r = document.createElementNS(SVGNS, 'circle');
    r.setAttribute('class', 'ripple');
    r.setAttribute('cx', p.x.toFixed(2));
    r.setAttribute('cy', p.y.toFixed(2));
    r.setAttribute('r', '10');
    els.ripples.appendChild(r);
    setTimeout(() => r.remove(), 650);
    // the counted bead gives a little jump
    c.classList.remove('hit');
    void c.getBoundingClientRect();
    c.classList.add('hit');
    const m = els.ripples.getScreenCTM();
    if (!m) return null;
    return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f };
  }

  /** A tasbih said by voice: the dhikr shines gold with sparkles. */
  function goldHit() {
    els.dhikr.classList.remove('gold');
    els.count.classList.remove('gold');
    void els.dhikr.offsetWidth; // restart the animation
    els.dhikr.classList.add('gold');
    els.count.classList.add('gold');
    const fx = document.getElementById('fx');
    const box = (els.dhikr.textContent ? els.dhikr : els.count).getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    for (let i = 0; i < 12; i++) {
      const d = document.createElement('i');
      d.className = 'sparkle';
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const x = cx + Math.cos(a) * Math.max(box.width, 40) * 0.45;
      const y = cy + Math.sin(a) * Math.max(box.height, 30) * 0.6;
      d.style.cssText = `left:${x}px;top:${y}px`;
      fx.appendChild(d);
      d.animate(
        [{ transform: 'scale(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 26}px, ${Math.sin(a) * 26 - 10}px) scale(1)`, opacity: 0 }],
        { duration: 700 + Math.random() * 300, easing: 'ease-out' },
      ).onfinish = () => d.remove();
    }
  }

  /** cue = the dhikr that comes now, said once («ذكّرني بالذكر الجاي»), or null. */
  function feedback(big, item, cue) {
    if (state.settings.speak && item) say(item.text);
    else if (state.settings.sound) { if (big) playComplete(); else playTap(tapSound()); }
    // «تلقائي» goes on a full beat after the words: the person says the new dhikr in that time.
    if (cue) say(cue).then(() => { if (autoOn) scheduleAuto(); });
    if (state.settings.vibration) vibrate(big ? 'complete' : 'tap');
  }

  function doTap(opts = {}) {
    if (overlay) return;
    if (opts.voice) goldHit();
    if (switchTimer) { clearTimeout(switchTimer); switchTimer = null; els.verse.classList.remove('fading'); els.dhikr.classList.remove('fading'); render(); }
    const before = progress();
    const r = tap(session, before);
    state.progress[session.id] = r.progress;
    state.stats = addCount(state.stats, localDateKey(new Date()), r.item.text, 1);
    const now = Date.now();
    state.sky = r.events.includes('sessionComplete') ? { level: 1, at: now } : skyStep(state.sky, now, skyPerTap);
    state.lastDone = r.events.includes('sessionComplete') ? { sessionId: session.id, at: now } : null;
    ctx.save();

    const tappedCount = before.count + 1;
    const rv = ringView(tappedCount, r.item.target);
    const dhikrDone = r.events.includes('dhikrComplete');
    const sessionDoneNow = r.events.includes('sessionComplete');
    const longItem = r.item.target === null || r.item.target > RING_FIT;
    const lapDone = longItem && !dhikrDone && tappedCount % RING_MAX === 0;
    const big = dhikrDone || lapDone;
    feedback(big, r.item, nextCue(session, r, state.settings));

    // Show the bead that was just lit before anything moves on.
    doneShown = sessionDoneNow;
    formFrac = sessionDoneNow ? 1 : sceneView(session, r.progress).fraction;
    renderCounts(r.item, tappedCount);
    const from = ripple((rv.lit || rv.size) - 1);

    if (big) {
      // The round is full: every sprout of it becomes a tree; the next tap moves them to the forest.
      const final = sessionDoneNow || (lapDone && sessionTarget(session) === null);
      const ring = ringView(0, r.item.target).size;
      const fraction = final ? 1 : sceneView(session, r.progress).fraction;
      // Count up to the end of what was just finished (the session itself starts again from 0).
      const doneNow = sessionDoneNow ? r.sessionTotal : sessionDone(session, before) + 1;
      // The sky as at the end too (full day), not as at the new start (night, moon) the count has gone back to.
      scene.update({ ...view(r.progress), ring, planted: ring, forest: sceneView(session, before).forest, fraction, sky: sessionSky(fraction), done: doneNow }, from);
      scene.complete(final);
    } else {
      scene.update(view(r.progress), from);
    }

    if (rainland) {
      rainland.set(formFrac);
      rainland.drop(from);
    }

    if (sessionDoneNow) stopAuto(true);
    else if (!opts.auto && !opts.voice) {
      // A tap by hand: teaches the pace, or (while auto) the next auto tap waits a full beat from here.
      if (learning) learnTap();
      else if (autoOn) scheduleAuto();
    }

    if (sessionDoneNow) {
      renderHeaderDone();
      showDone(r.sessionTotal);
    } else if (r.events.includes('dhikrComplete')) {
      renderHeader();
      crossFadeTo();
    } else {
      renderHeader();
    }
  }

  function renderHeaderDone() {
    const total = sessionTarget(session);
    els.total.textContent = fmt(total ?? 0);
    els.bar.style.width = '100%';
    renderPanel(progress(), true);
  }

  function showDone(total) {
    overlay = html(`<div class="done-overlay" role="dialog" aria-live="assertive"><div class="done-card">
      <div class="big">${t('c.doneBig')}</div><p>${esc(t('c.doneText', { name: sessionName(session), n: fmt(total) }))}</p>
      <button class="btn">${t('c.again')}</button></div></div>`);
    // A tap anywhere only puts the card away: the scene stays finished (daylight, the man upright)
    // until the next tasbih, «ابدأ من جديد» or «تصفير».
    const close = () => {
      overlay?.remove();
      overlay = null;
      render();
      scene.update(view(progress()));
    };
    // «ابدأ من جديد»: everything goes back to the start now (night, the stones), also next time it opens.
    const again = () => {
      overlay?.remove();
      overlay = null;
      if (state.lastDone?.sessionId === session.id) state.lastDone = null;
      doneShown = false;
      ctx.save();
      render();
      scene.reset?.();
      scene.update(view(progress()));
    };
    closeOverlay = close;
    // Closes on release (click), so the tap does not also land on what is under the card.
    overlay.addEventListener('pointerdown', (e) => e.stopPropagation());
    overlay.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.btn')) again();
      else close();
    });
    screen.appendChild(overlay);
  }

  function doUndo() {
    if (overlay) return;
    const r = undo(session, progress());
    if (!r) return;
    doneShown = false;
    state.progress[session.id] = r.progress;
    state.stats = addCount(state.stats, localDateKey(new Date()), r.item.text, -1);
    state.sky = skyStep(state.sky, Date.now(), -skyPerTap);
    ctx.save();
    render();
    scene.update(view(r.progress));
  }

  async function doReset() {
    const ok = await confirmSheet(t('c.resetTitle'), t('c.resetMsg'), t('c.reset'));
    if (!ok) return;
    state.progress[session.id] = { index: 0, count: 0 };
    // No longer «finished»: the scene starts again now, and also next time this session opens.
    if (state.lastDone?.sessionId === session.id) state.lastDone = null;
    doneShown = false;
    ctx.save();
    render();
    scene.reset?.();
    scene.update(view(progress()));
  }

  let floatStartedAt = 0;

  /** The bubble did not show: the reason, and what it did (to screenshot or send, so it can be fixed). */
  function floatTrouble(st, message) {
    const details = [st.trace, st.crash && `crash:\n${st.crash}`].filter(Boolean).join('\n').trim();
    floatClear();
    openSheet(t('c.floatTitle'), (sheet, close) => {
      const box = html(`<div>
        <p class="st-note" style="margin:0 0 8px">${esc(message)}</p>
        <p class="st-note" style="margin:0 0 8px">${esc(t('c.floatSend'))}</p>
        <pre class="float-diag" dir="ltr">${esc(details || '-')}</pre>
        <div class="actions float-acts"><button class="btn" data-share>${esc(t('c.floatShare'))}</button>
          <button class="btn ghost" data-perm>${esc(t('c.openSettings'))}</button>
          <button class="btn ghost" data-no>${esc(t('cancel'))}</button></div></div>`);
      box.querySelector('[data-share]').onclick = () => shareText(`${t('app')} · ${t('c.floatTitle')}\n${details}`, t('c.floatShare'));
      box.querySelector('[data-perm]').onclick = async () => { close(); await stopFloating(); openAppPermissions(); };
      box.querySelector('[data-no]').onclick = close;
      sheet.appendChild(box);
    });
  }

  async function refreshFloat() {
    if (!els.float || document.hidden) return;
    const running = await floatingRunning();
    els.float.setAttribute('aria-pressed', String(running));
    const st = await floatStatus();
    // Only once the app has really been away (this also runs right after the bubble is started).
    const started = floatStartedAt && Date.now() - floatStartedAt > 1500;
    if (started) floatStartedAt = 0;
    // Back in the app: the bubble is done and goes away, and «عائمة» is off (press it again next time).
    // Not in the moment right after pressing «عائمة», while the app is still going away.
    if (running && (started || !floatStartedAt)) {
      await stopFloating();
      els.float.setAttribute('aria-pressed', 'false');
    }
    // The bubble was started but the phone did not show it (Xiaomi needs one more permission).
    if (running && st.addFailed) return floatTrouble(st, t('c.floatHidden'));
    // It stopped by itself (not with its × or the app's button), or the app crashed while it was on.
    if (!running && !st.closed && (started || st.crash)) return floatTrouble(st, t('c.floatStopped'));
    // First time back from the bubble: ask once whether it showed, since some phones hide it without a sign.
    if (started && running && !state.settings.floatOk) {
      const ok = await confirmSheet(t('c.floatTitle'), t('c.floatAsk'), t('c.floatYes'), false, t('c.floatNo'));
      if (ok) { state.settings.floatOk = true; ctx.save(); }
      else floatTrouble(await floatStatus(), t('c.floatHidden'));
    }
  }

  /** «عائمة»: the bubble over other apps (asks once for the overlay permission). */
  async function toggleFloat() {
    if (await floatingRunning()) {
      await stopFloating();
      refreshFloat();
      return;
    }
    if (!(await canFloat())) {
      const ok = await confirmSheet(t('c.floatTitle'), t('c.floatMsg'), t('c.openSettings'));
      if (ok) await requestFloatPermission();
      return;
    }
    // Xiaomi, Redmi, POCO: the bubble also needs «pop-up windows while running in the background».
    if (!state.settings.floatTip && (await floatStatus()).xiaomi) {
      state.settings.floatTip = true;
      ctx.save();
      const start = await confirmSheet(t('c.floatTitle'), t('c.floatXiaomi'), t('c.floatStart'), false, t('c.openSettings'));
      if (!start) { openAppPermissions(); return; }
    }
    ctx.save();
    await startFloating(session, progress(), state.settings, autoOn ? state.settings.autoMs : 0);
    floatStartedAt = Date.now();
    refreshFloat();
  }

  // ---------- «القفل»: tasbih from the lock screen and the volume buttons ----------
  async function refreshLock() {
    if (!els.lock || document.hidden) return;
    const was = ctx.away;
    const on = await lockRunning();
    if (!screen.isConnected) return; // drawn again meanwhile: the new one looks for itself
    els.lock.setAttribute('aria-pressed', String(on));
    // «بالخلفية» was stopped from the lock screen (✕): the app's own auto does not go on either.
    if (!on && was && was === ctx.away) stopAuto(true);
  }

  async function toggleLock() {
    if (await lockRunning()) {
      ctx.away = null;
      await stopLock();
      toast(t('c.lockOff'));
      refreshLock();
      return;
    }
    openSheet(t('c.lockTitle'), (sheet, close) => {
      const box = html(`<div>
        <p class="st-note" style="margin:0 0 12px">${esc(t('c.lockMsg'))}</p>
        <label class="st-row card"><span class="st-label">${t('c.lockVolume')}</span>
          <span class="st-switch"><input type="checkbox" data-vol ${state.settings.volumeTap === true ? 'checked' : ''}><i></i></span></label>
        <div class="actions"><button class="btn" data-go>${ICONS.lock} ${t('c.lockStart')}</button><button class="btn ghost" data-no>${t('cancel')}</button></div></div>`);
      box.querySelector('[data-vol]').onchange = (e) => { state.settings.volumeTap = e.target.checked; ctx.save(); };
      box.querySelector('[data-no]').onclick = close;
      box.querySelector('[data-go]').onclick = async () => {
        close();
        await ensurePermission().catch(() => false);
        ctx.save();
        try {
          await startLock(session, progress(), state.settings, autoOn ? state.settings.autoMs : 0);
          toast(t('c.lockOn'));
        } catch { /* could not start */ }
        refreshLock();
      };
      sheet.appendChild(box);
    });
  }

  // ---------- «نطق الذكر» ----------
  let speechWarned = false;
  function say(text) {
    return speak(text, state.settings.speakRate || 1).catch(async (e) => {
      if (speechWarned) return;
      speechWarned = true;
      if (String(e?.message || e).includes('no-arabic') || (await speechState()) !== 1) {
        const open = await confirmSheet(t('c.speak'), t('c.noArabicVoice'), t('c.openSpeech'));
        if (open) openSpeechSettings();
      }
    });
  }

  /** What the voice would say now, heard at once when it is turned on or its speed is changed. */
  function saySample() {
    const at = progress().index;
    if (state.settings.speak) say(session.items[at]?.text || '');
    else if (state.settings.nextVoice) say(sayOf(session.items[(at + 1) % session.items.length]));
  }

  /** «ذكّرني بالذكر الجاي»: the switch, in «الصوت» and in «بالخلفية». */
  function nextVoiceRow() {
    const row = html(`<label class="st-row card">${ICONS.speak}<span class="st-label">${t('c.nextVoice')}<small>${esc(t('c.nextVoiceNote'))}</small></span>
      <span class="st-switch"><input type="checkbox" data-next-voice ${state.settings.nextVoice ? 'checked' : ''}><i></i></span></label>`);
    row.querySelector('input').onchange = (e) => {
      state.settings.nextVoice = e.target.checked;
      ctx.save();
      if (state.settings.nextVoice) saySample();
      else stopSpeaking();
    };
    return row;
  }

  // ---------- «تلقائي»: taps by itself at the chosen or learned pace ----------
  let autoOn = false;
  let autoTimer = null;
  let held = false; // the app was left (see ctx.holdAuto)
  let learning = null; // tap times while learning the person's pace
  let learnAway = false; // …for «بالخلفية»: both start once the pace is learned
  let hintTimer = null;
  const secs = (ms) => (ms / 1000).toLocaleString('en-US', { maximumFractionDigits: 2 });

  /** A line at the top of the tap zone (stay = until replaced). */
  function hint(text, stay = false) {
    clearTimeout(hintTimer);
    els.hint.textContent = text;
    els.hint.classList.toggle('show', !!text);
    if (text && !stay) hintTimer = setTimeout(() => hint(''), 2800);
  }

  function syncAuto() {
    els.auto.setAttribute('aria-pressed', String(autoOn || !!learning));
    els.autoLabel.textContent = autoOn ? t('sec', { s: secs(state.settings.autoMs) }) : t('c.auto');
    syncAway();
  }

  /** The screen stays on while auto counts, or always when «إبقاء الشاشة مضاءة» is on. */
  function keepAwake(on) {
    setAwake(on || !!state.settings.awake);
  }

  function scheduleAuto() {
    clearTimeout(autoTimer);
    autoTimer = null;
    if (!autoOn || held || document.hidden) return;
    autoTimer = setTimeout(() => {
      autoTimer = null;
      if (!autoOn) return;
      if (overlay) { stopAuto(true); return; }
      // A sheet is open: wait for it to close.
      // «نطق الذكر», «ذكّرني بالذكر الجاي»: the next one comes after the voice has finished.
      if (isSpeaking()) { autoTimer = setTimeout(() => { autoTimer = null; scheduleAuto(); }, 150); return; }
      if (!document.querySelector('.backdrop')) doTap({ auto: true });
      scheduleAuto();
    }, state.settings.autoMs);
  }

  function startAuto(ms) {
    learning = null;
    learnAway = false;
    state.settings.autoMs = clampPace(ms);
    ctx.save();
    autoOn = true;
    // The screen no longer has to stay on: with it off, the phone goes on counting by itself
    // (with the sound and vibration), so it does not use up the battery while you walk.
    keepAwake(false);
    readyAuto(session, progress(), state.settings, state.settings.autoMs);
    scheduleAuto();
    syncAuto();
    hint(t('c.autoHint', { s: secs(state.settings.autoMs) }));
  }

  /** The app stops counting by itself (the counter is left, or drawn again). */
  function haltAuto() {
    autoOn = false;
    learning = null;
    learnAway = false;
    clearTimeout(autoTimer);
    autoTimer = null;
    keepAwake(false);
    readyAuto(session, progress(), state.settings, 0);
  }

  function stopAuto(silent = false) {
    const was = autoOn || !!learning;
    haltAuto();
    endAway();
    syncAuto();
    if (!was) return;
    if (silent) hint('');
    else hint(t('c.autoStopped'));
  }

  // ---------- «بالخلفية»: auto and the lock screen in one go, then the screen can be turned off ----------
  // ctx.away = the session it is on for (kept when the counter is only drawn again).
  const awayOn = () => autoOn && ctx.away === session.id;

  function syncAway() {
    els.away?.setAttribute('aria-pressed', String(awayOn() || learnAway));
  }

  /** Auto has stopped: the lock screen that came with it goes too. */
  function endAway() {
    if (!ctx.away) return;
    ctx.away = null;
    els.lock?.setAttribute('aria-pressed', 'false');
    stopLock();
  }

  function toggleAway() {
    if (awayOn() || learnAway) {
      stopAuto(true);
      hint(t('c.awayOff'));
    } else {
      openAuto(true);
    }
  }

  /**
   * The phone's question (notifications, for the lock-screen player) comes first, with nothing counting:
   * it hides the app for a moment, as if the screen went off. False = the counter was left meanwhile.
   */
  async function askFirst() {
    stopAuto(true);
    await ensurePermission().catch(() => false);
    return screen.isConnected;
  }

  function startAway(ms) {
    startAuto(ms);
    ctx.away = session.id;
    els.lock?.setAttribute('aria-pressed', 'true');
    // If it cannot start, auto alone also goes on with the screen off.
    startLock(session, progress(), state.settings, state.settings.autoMs, true).catch(() => { ctx.away = null; refreshLock(); });
    syncAuto();
    hint(t('c.awayOn', { s: secs(state.settings.autoMs) }));
  }

  /** «تعلّم قراءتي»: the next LEARN_TAPS taps by hand set the pace. */
  function startLearning(away = false) {
    stopAuto(true);
    learning = [];
    learnAway = away;
    syncAuto();
    hint(t('c.learnHint', { n: fmt(LEARN_TAPS) }), true);
  }

  function learnTap() {
    learning.push(performance.now());
    if (learning.length < LEARN_TAPS) {
      hint(t('c.learnProgress', { i: fmt(learning.length), n: fmt(LEARN_TAPS) }), true);
      return;
    }
    const ms = paceFrom(learning);
    // The learned pace is kept in «سرعاتي», so it is still there after a reset or a new learning.
    state.settings.paces = addPace(state.settings.paces, ms);
    if (learnAway) { startAway(ms); return; }
    startAuto(ms);
    hint(t('c.learned', { s: secs(ms) }));
  }

  const PACES = [1000, 1500, 2000, 3000, 4000, 5000];

  /**
   * «التسبيح التلقائي»: ready paces, «سرعاتي» (typed or learned, with a name if wanted), «تعلّم قراءتي».
   * away = the same for «بالخلفية», with «ذكّرني بالذكر الجاي».
   */
  function openAuto(away = false) {
    openSheet(t(away ? 'c.awayTitle' : 'c.autoTitle'), (sheet, close) => {
      let pace = state.settings.autoMs;
      const box = html(`<div class="auto-sheet">
        ${!away && (autoOn || learning) ? `<button class="btn danger block" data-stop>${t('c.autoStop')}</button>` : ''}
        <p class="sheet-note">${t(away ? 'c.awayNote' : 'c.autoNote')}</p>
        <h3>${t('c.autoEvery')}</h3>
        <div class="chips" data-ready>${PACES.map((ms) => `<button class="chip" data-ms="${ms}">${t('sec', { s: secs(ms) })}</button>`).join('')}</div>
        <div class="my-paces"></div>
        <div class="card pace-add">
          <h4>${t('c.addPace')}</h4>
          <div class="pace-row">
            <input type="number" data-secs min="0.4" max="60" step="0.05" inputmode="decimal" placeholder="${t('c.seconds')}" aria-label="${t('c.seconds')}">
            <input type="text" data-name maxlength="${PACE_NAME_MAX}" placeholder="${esc(t('c.paceName'))}" aria-label="${esc(t('c.paceName'))}">
            <button class="btn ghost" data-save>${t('c.paceSave')}</button>
          </div>
        </div>
        <button class="btn block" data-start>${t(away ? 'c.awayStart' : 'c.autoStart')}</button>
        <div class="quick">
          <h3>${t('c.learnTitle')}</h3>
          <p class="sheet-note">${esc(t('c.learnNote', { n: fmt(LEARN_TAPS) }))}</p>
          <button class="btn ghost block" data-learn>${t('c.learnBtn')}</button>
        </div></div>`);
      if (away) box.insertBefore(nextVoiceRow(), box.querySelector('[data-start]'));
      const mine = box.querySelector('.my-paces');
      const secsIn = box.querySelector('[data-secs]');
      const nameIn = box.querySelector('[data-name]');
      const label = (p) => `${p.name ? esc(p.name) : t('c.myPace')} · ${t('sec', { s: secs(p.ms) })}`;

      function mark() {
        box.querySelectorAll('[data-ms]').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.ms) === pace)));
      }
      function drawMine() {
        const list = state.settings.paces || [];
        mine.innerHTML = list.length
          ? `<h3>${t('c.myPaces')}</h3><div class="chips">${list.map((p) => `<span class="pace-chip"><button class="chip" data-ms="${p.ms}" data-name="${esc(p.name)}">${label(p)}</button><button class="pace-del" data-del="${p.ms}" aria-label="${esc(t('c.paceDel', { name: p.name || t('c.myPace') }))}">×</button></span>`).join('')}</div>`
          : '';
        mark();
      }
      function choose(ms, name) {
        pace = ms;
        secsIn.value = secs(ms);
        nameIn.value = name ?? '';
        mark();
      }

      box.addEventListener('click', (e) => {
        const del = e.target.closest('[data-del]');
        if (del) {
          state.settings.paces = removePace(state.settings.paces, Number(del.dataset.del));
          ctx.save();
          drawMine();
          return;
        }
        const c = e.target.closest('[data-ms]');
        if (c) choose(Number(c.dataset.ms), c.dataset.name);
      });
      secsIn.addEventListener('input', () => {
        const v = Number(secsIn.value);
        if (v > 0) { pace = clampPace(v * 1000); mark(); }
      });
      box.querySelector('[data-save]').addEventListener('click', () => {
        const v = Number(secsIn.value);
        if (!(v > 0)) { secsIn.focus(); return; }
        pace = clampPace(v * 1000);
        state.settings.paces = addPace(state.settings.paces, pace, nameIn.value);
        ctx.save();
        drawMine();
        toast(t('c.paceSaved'));
      });
      box.querySelector('[data-stop]')?.addEventListener('click', () => { close(); stopAuto(); });
      box.querySelector('[data-start]').addEventListener('click', async () => {
        close();
        if (!away) startAuto(pace);
        else if (await askFirst()) startAway(pace);
      });
      box.querySelector('[data-learn]').addEventListener('click', async () => {
        close();
        if (!away || (await askFirst())) startLearning(away);
      });
      drawMine();
      if (!PACES.includes(pace)) {
        const saved = (state.settings.paces || []).find((p) => p.ms === pace);
        choose(pace, saved?.name);
      }
      sheet.appendChild(box);
    });
  }

  /** «الصوت»: pick the tap sound (each one plays when chosen), or no sound. */
  function openSound() {
    openSheet(t('c.soundTitle'), (sheet, close) => {
      const on = (id) => (id ? state.settings.sound && tapSound() === id : !state.settings.sound);
      const list = html(`<div class="pick-list sound-list">${TAP_SOUNDS
        .map((x) => `<button data-snd="${x.id}" aria-pressed="${on(x.id)}"><b>${esc(t(`snd.${x.id}`))}</b><small>▶</small></button>`)
        .join('')}<button data-snd="" aria-pressed="${on('')}"><b>${t('c.noSound')}</b><small></small></button></div>`);
      list.addEventListener('click', (e) => {
        const b = e.target.closest('[data-snd]');
        if (!b) return;
        const id = b.dataset.snd;
        state.settings.sound = !!id;
        // the sound is kept with this session (and changed from its editor too)
        if (id) { session.sound = id; playTap(id); }
        ctx.save();
        syncToggles();
        list.querySelectorAll('[data-snd]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
      sheet.appendChild(list);
      if (speechSupported()) {
        const sp = html(`<div class="speak-box">
          <label class="st-row card">${ICONS.speak}<span class="st-label">${t('c.speak')}<small>${esc(t('c.speakNote'))}</small></span>
            <span class="st-switch"><input type="checkbox" data-speak ${state.settings.speak ? 'checked' : ''}><i></i></span></label>
          <div class="chips" data-rate role="group" aria-label="${esc(t('c.speakRate'))}">${[[0.7, 'c.slow'], [1, 'c.normal'], [1.35, 'c.fast']]
            .map(([r, k]) => `<button data-r="${r}" aria-pressed="${(state.settings.speakRate || 1) === r}">${t(k)}</button>`).join('')}</div></div>`);
        sp.querySelector('[data-speak]').onchange = (e) => {
          state.settings.speak = e.target.checked;
          ctx.save();
          if (state.settings.speak) saySample();
          else stopSpeaking();
        };
        sp.insertBefore(nextVoiceRow(), sp.querySelector('[data-rate]'));
        sp.querySelector('[data-rate]').onclick = (e) => {
          const b = e.target.closest('[data-r]');
          if (!b) return;
          state.settings.speakRate = Number(b.dataset.r);
          ctx.save();
          sp.querySelectorAll('[data-r]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          saySample();
        };
        sheet.appendChild(sp);
      }
      const ok = html(`<div class="actions"><button class="btn">${t('done')}</button></div>`);
      ok.querySelector('button').addEventListener('click', close);
      sheet.appendChild(ok);
    });
  }

  function syncVoice() {
    els.voice?.setAttribute('aria-pressed', String(!!ctx.voiceOn?.()));
  }

  /** «صوتي»: listen for the dhikr and count it without tapping. */
  async function toggleVoice() {
    const on = !ctx.voiceOn();
    await ctx.toggleVoice(on);
    syncVoice();
    if (on && ctx.voiceState === 'denied') {
      confirmSheet(t('c.voiceTitle'), t('c.micMsg'), t('ok'));
    } else if (on && ctx.voiceState === 'unavailable') {
      confirmSheet(t('c.voiceTitle'), t('c.noVoice'), t('ok'));
    }
  }

  function syncToggles() {
    els.sound.setAttribute('aria-pressed', String(state.settings.sound));
    els.vibration.setAttribute('aria-pressed', String(state.settings.vibration));
  }

  screen.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'undo') doUndo();
    else if (act === 'reset') doReset();
    else if (act === 'float') toggleFloat();
    else if (act === 'lock') toggleLock();
    else if (act === 'away') toggleAway();
    else if (act === 'voice') toggleVoice();
    else if (act === 'auto') openAuto();
    else if (act === 'sound') openSound();
    else if (act === 'next') {
      state.progress[session.id] = skip(session, progress());
      ctx.save();
      render();
      scene.update(view(progress()));
    } else if (act === 'vibration') {
      state.settings[act] = !state.settings[act];
      ctx.save();
      syncToggles();
    }
  });

  els.zone.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const lt = e.target.closest('.longtext');
    if (lt && lt.scrollHeight > lt.clientHeight) {
      // Long text that scrolls: count on release only if it was not a scroll.
      const y0 = e.clientY;
      const up = (ev) => { if (Math.abs(ev.clientY - y0) < 8) doTap(); };
      e.target.addEventListener('pointerup', up, { once: true });
      return;
    }
    doTap();
  });

  const onKey = (e) => {
    if (document.querySelector('.backdrop')) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (overlay) closeOverlay?.(); else doTap(); }
    else if (e.code === 'Backspace') { e.preventDefault(); doUndo(); }
  };
  document.addEventListener('keydown', onKey);
  // Ring size = the largest square that fits the space between the verse and the toolbar.
  let lastSize = 0;
  const fitRing = () => {
    const wrap = els.ring.parentElement;
    // In «الرجل» the ring is a little smaller so more of the scene shows.
    const size = Math.floor(Math.max(150, Math.min(wrap.clientWidth * (burden ? 0.72 : 0.86), wrap.clientHeight - 6, burden ? 290 : 340)));
    if (Math.abs(size - lastSize) < 2) return;
    lastSize = size;
    els.ring.style.width = els.ring.style.height = `${size}px`;
    shownItem = null;
    render();
  };
  const ro = new ResizeObserver(fitRing);
  ro.observe(els.ring.parentElement);

  syncToggles();
  syncVoice();
  // A dhikr heard by voice: same as a tap, with the gold text.
  ctx.counterVoiceTap = () => {
    if (overlay) closeOverlay?.();
    doTap({ voice: true });
  };
  ctx.onVoiceState = syncVoice;
  // «تلقائي» for the bubble: its pace while auto is on, and a way to stop it when the bubble finished the session.
  ctx.autoMs = () => (autoOn ? state.settings.autoMs : 0);
  ctx.stopAuto = () => stopAuto(true);
  ctx.startAuto = (ms) => startAuto(ms);
  // The app is left: the phone counts from that moment, a little before the page itself is hidden. One more
  // beat of the app's own in between would be counted twice.
  ctx.holdAuto = (on) => { held = on; scheduleAuto(); };
  ctx.lockStopped = () => { stopAuto(true); refreshLock(); };
  render();
  scene.update(view(progress()));
  // Finished last time and not started again: the scene stays finished (the man upright, daylight).
  const p0 = progress();
  if (state.lastDone?.sessionId === session.id && p0.index === 0 && p0.count === 0) {
    scene.complete(true, true);
    doneShown = true;
    render();
  }
  refreshFloat();
  if (ctx.away && ctx.away !== session.id) endAway(); // another session was opened
  refreshLock();
  document.addEventListener('visibilitychange', refreshFloat);
  document.addEventListener('visibilitychange', refreshLock);
  // While the app is hidden (screen off, another app) the phone counts by itself (FloatingPlugin starts it);
  // the app's own auto waits and goes on when it is back.
  const onVisible = () => {
    if (!autoOn) return;
    if (document.hidden) { clearTimeout(autoTimer); autoTimer = null; } else scheduleAuto();
  };
  document.addEventListener('visibilitychange', onVisible);
  syncAuto();

  return () => {
    ctx.counterVoiceTap = null;
    ctx.onVoiceState = null;
    ctx.autoMs = null;
    ctx.stopAuto = null;
    ctx.startAuto = null;
    ctx.holdAuto = null;
    ctx.lockStopped = null;
    haltAuto();
    if (ctx.screen !== 'counter') endAway(); // another screen, not the counter drawn again
    clearTimeout(hintTimer);
    document.removeEventListener('visibilitychange', refreshFloat);
    document.removeEventListener('visibilitychange', refreshLock);
    // Only drawn again (the app is back with the taps made while away): the words being said are heard out.
    if (ctx.screen !== 'counter' || state.lastSessionId !== session.id) stopSpeaking();
    document.removeEventListener('visibilitychange', onVisible);
    if (switchTimer) clearTimeout(switchTimer);
    document.removeEventListener('keydown', onKey);
    ro.disconnect();
    rainland?.destroy();
    document.getElementById('fx')?.classList.remove('raining');
    scene.destroy();
  };
}
