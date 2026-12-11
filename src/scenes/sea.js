/**
 * «زبد البحر» (from the two reference videos): a dark blue night, the ring's beads go from
 * dark blue to gold (pearl and cream for the next adhkar), and under the ring a string of big
 * wooden beads lies on the sea, under a line of foam. Every tap pulls the string one bead:
 * the next bead comes to the middle and glows. A wooden «شاهد» passes where a dhikr ends.
 * A few words come up on the way, and at the end a hadith (from Shia sources).
 *
 * Scene API: update(view, from?) · complete(final, instant?) · destroy()
 *   view = sceneView + { total, sky, done, bounds } (done = tasbih so far in this run,
 *   bounds = where each dhikr ends, or null for «بلا حد»).
 */

import { WAY, LAP_WORDS, endCardHtml, currentEnd } from './common.js';
import { t } from '../i18n/index.js';

const NS = 'http://www.w3.org/2000/svg';
const LAP = 33;
const SLIDE = 380; // ms for one bead to move to the next place

const CAPTIONS = WAY;

// Said at the end of a session: a hadith about the dhikr that was said (from Shia sources).
const hadithHtml = () => `<div class="sea-hadith" role="note">${endCardHtml(currentEnd())}</div>`;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSea(el, bg) {
  const r = rng(11);
  bg.innerHTML = `<div class="sea-sky">${Array.from({ length: 34 }, () =>
    `<i style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 70).toFixed(1)}%;--d:${(-r() * 5).toFixed(2)}s;--s:${(0.6 + r()).toFixed(2)}"></i>`).join('')}</div>`;
  el.innerHTML = `<div class="sea">
    <svg class="sea-svg" xmlns="${NS}" aria-hidden="true">
      <defs>
        <linearGradient id="seaWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3566"/><stop offset=".55" stop-color="#132449"/><stop offset="1" stop-color="#0a142d"/></linearGradient>
        <radialGradient id="seaWood" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#e3a866"/><stop offset=".45" stop-color="#a8652e"/><stop offset=".85" stop-color="#5e3215"/><stop offset="1" stop-color="#3b1e0b"/></radialGradient>
        <radialGradient id="seaGlow"><stop offset="0" stop-color="#ffe3a1" stop-opacity=".75"/><stop offset=".45" stop-color="#ffc766" stop-opacity=".22"/><stop offset="1" stop-color="#ffc766" stop-opacity="0"/></radialGradient>
        <linearGradient id="seaStick" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b3c17"/><stop offset=".5" stop-color="#c98b4b"/><stop offset="1" stop-color="#6b3c17"/></linearGradient>
      </defs>
      <rect class="sea-water" fill="url(#seaWater)"/>
      <g class="sea-bubbles"></g>
      <path class="sea-foam"/>
      <ellipse class="sea-glow" fill="url(#seaGlow)"/>
      <path class="sea-thread"/>
      <g class="sea-beads"></g>
      <g class="sea-seps"></g>
      <g class="sea-burst"></g>
    </svg>
    <div class="sea-caption" aria-live="polite"></div>
    ${hadithHtml()}
  </div>`;

  const svg = el.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const parts = {
    water: q('.sea-water'), bubbles: q('.sea-bubbles'), foam: q('.sea-foam'), glow: q('.sea-glow'),
    thread: q('.sea-thread'), beads: q('.sea-beads'), seps: q('.sea-seps'), burst: q('.sea-burst'),
  };
  const caption = el.querySelector('.sea-caption');
  const hadith = el.querySelector('.sea-hadith');

  let geo = null;
  let beadEls = []; // one per place, from the left (-K) to the right (+K)
  let current = { done: 0, total: null, fraction: 0, bounds: null };
  let shownDone = null;
  let lastFraction = null;
  let captionTimer = null;
  let hadithTimer = null;

  /** Where place s is (0 = the middle; the string moves to the right, new beads come from the left). */
  function at(s) {
    const x = geo.cx + s * geo.sp;
    return { x, y: geo.cy + geo.amp * Math.sin((x / geo.W) * Math.PI * 2.2 + 0.6) };
  }

  function layout() {
    const W = el.clientWidth;
    const H = el.clientHeight;
    if (!W || !H) return;
    const R = Math.max(13, Math.min(H * 0.15, 25));
    const sp = R * 2.18;
    geo = { W, H, R, sp, cx: W / 2, cy: H * 0.5, amp: H * 0.05, K: Math.ceil(W / 2 / sp) + 2, foamY: H * 0.24 };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    parts.water.setAttribute('y', geo.foamY);
    parts.water.setAttribute('width', W);
    parts.water.setAttribute('height', H - geo.foamY);

    // The foam: a soft white edge where the sea starts, with small bubbles over it.
    let d = `M-30 ${geo.foamY}`;
    for (let x = -30; x <= W + 30; x += 24) d += `Q${x + 6} ${geo.foamY - 2.6} ${x + 12} ${geo.foamY}T${x + 24} ${geo.foamY}`;
    parts.foam.setAttribute('d', d);
    const br = rng(5);
    let b = '';
    for (let i = 0; i < Math.round(W / 4.5); i++) {
      const x = br() * W;
      const y = geo.foamY + (br() - 0.65) * 12;
      b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + br() * 2).toFixed(2)}" style="animation-delay:${(-br() * 4).toFixed(2)}s"/>`;
    }
    parts.bubbles.innerHTML = b;

    // The glow behind the bead in the middle.
    const mid = at(0);
    parts.glow.setAttribute('cx', mid.x);
    parts.glow.setAttribute('cy', mid.y);
    parts.glow.setAttribute('rx', R * 3.2);
    parts.glow.setAttribute('ry', R * 2.6);

    // The string, then the beads on it.
    let t = '';
    for (let s = -geo.K; s <= geo.K; s += 0.25) {
      const p = at(s);
      t += `${t ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }
    parts.thread.setAttribute('d', t);
    parts.beads.innerHTML = '';
    beadEls = [];
    for (let s = -geo.K; s <= geo.K; s++) {
      const p = at(s);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      g.innerHTML = `<g class="sea-slide"><g class="sea-bead${s === 0 ? ' cur' : ''}"><circle r="${R.toFixed(1)}" fill="url(#seaWood)"/>
        <ellipse cx="${(-R * 0.32).toFixed(1)}" cy="${(-R * 0.42).toFixed(1)}" rx="${(R * 0.3).toFixed(1)}" ry="${(R * 0.18).toFixed(1)}" fill="#fff3dc" opacity=".45"/></g></g>`;
      parts.beads.appendChild(g);
      beadEls.push({ s, g: g.firstElementChild });
    }
    shownDone = null;
    paint(current, false);
  }

  /** The «شاهد» pieces between adhkar that are near the middle (place = beads from the middle). */
  function stops(view) {
    const done = view.done ?? 0;
    const out = [];
    if (Array.isArray(view.bounds) && view.bounds.length) {
      view.bounds.forEach((b, j) => out.push({ key: `b${j}`, s: done - b - 0.5 }));
    } else {
      const k0 = Math.floor(done / LAP);
      for (let k = Math.max(1, k0 - 6); k <= k0 + 6; k++) out.push({ key: `l${k}`, s: done - k * LAP - 0.5 });
    }
    return out.filter((o) => Math.abs(o.s) <= geo.K + 1);
  }

  function slide(node, from, to) {
    node.getAnimations?.().forEach((a) => a.cancel());
    const dx = from.x - to.x;
    const dy = from.y - to.y;
    node.animate?.([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: SLIDE, easing: 'cubic-bezier(.3,.8,.35,1)' });
  }

  function paint(view, animate) {
    if (!geo) return;
    const done = view.done ?? 0;
    const moved = shownDone === null ? 0 : done - shownDone;
    // One tap forward: every bead slides one place to the right.
    if (animate && moved === 1) beadEls.forEach(({ s, g }) => slide(g, at(s - 1), at(s)));
    parts.seps.innerHTML = stops(view)
      .map(({ key, s }) => {
        const p = at(s);
        return `<g data-key="${key}" data-s="${s}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><g class="sea-stick">
          <rect x="${(-geo.R * 0.22).toFixed(1)}" y="${(-geo.R * 1.5).toFixed(1)}" width="${(geo.R * 0.44).toFixed(1)}" height="${(geo.R * 3).toFixed(1)}" rx="${(geo.R * 0.22).toFixed(1)}" fill="url(#seaStick)" transform="rotate(-16)"/>
          <path d="M0 ${(geo.R * 1.4).toFixed(1)}l-${(geo.R * 0.32).toFixed(1)} ${(geo.R * 1.1).toFixed(1)}h${(geo.R * 0.64).toFixed(1)}z" fill="#d9b25e" opacity=".9" transform="rotate(-16)"/></g></g>`;
      })
      .join('');
    if (animate && moved === 1) parts.seps.querySelectorAll('[data-s]').forEach((n) => slide(n.firstElementChild, at(Number(n.dataset.s) - 1), at(Number(n.dataset.s))));
    shownDone = done;
  }

  function say(key, ms = 3200) {
    caption.textContent = t(key);
    caption.classList.add('show');
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => caption.classList.remove('show'), ms);
  }

  /** A few words under the beads at points on the way. */
  function words(view) {
    const before = lastFraction;
    lastFraction = view.fraction;
    if (before === null) return;
    if (view.total == null) {
      if ((view.done ?? 0) > 0 && view.done % LAP === 0) say(LAP_WORDS[(view.done / LAP - 1) % LAP_WORDS.length]);
      return;
    }
    if (view.fraction <= before) return;
    const hit = CAPTIONS.filter(([p]) => (p === 0 ? before === 0 : before < p && view.fraction >= p)).pop();
    if (hit) say(hit[1]);
  }

  /** Bubbles rise from the foam (end of a round or the session). */
  function burst(n) {
    if (!geo) return;
    let b = '';
    for (let i = 0; i < n; i++) {
      const x = geo.W * (0.1 + Math.random() * 0.8);
      b += `<circle cx="${x.toFixed(1)}" cy="${(geo.foamY + 6).toFixed(1)}" r="${(1.5 + Math.random() * 3).toFixed(1)}" style="animation-delay:${(Math.random() * 0.6).toFixed(2)}s"/>`;
    }
    parts.burst.innerHTML = b;
  }

  const ro = new ResizeObserver(layout);
  ro.observe(el);
  layout();

  return {
    update(view, from) {
      current = view;
      if (from) {
        clearTimeout(hadithTimer);
        hadith.classList.remove('show');
        words(view);
      } else {
        lastFraction = view.fraction;
      }
      paint(view, !!from);
    },
    complete(final, instant = false) {
      burst(final ? 26 : 12);
      if (!final) return;
      caption.classList.remove('show');
      if (instant) hadith.classList.add('show');
      else hadithTimer = setTimeout(() => hadith.classList.add('show'), 700);
    },
    /** «تصفير»: the hadith of the end goes away at once. */
    reset() {
      clearTimeout(hadithTimer);
      hadith.classList.remove('show');
    },
    destroy() {
      clearTimeout(captionTimer);
      clearTimeout(hadithTimer);
      ro.disconnect();
      el.innerHTML = '';
      bg.innerHTML = '';
    },
  };
}
