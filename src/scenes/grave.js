/**
 * «نور القبر» (from the reference video): a dark forest at night. Under the ground, the grave
 * is dark, with scorpions and snakes around it. Every tasbih a drop of light falls into it, one
 * of them runs away, and a blade of grass or a flower grows straight up on the ground above.
 * Past half the way fireflies come out; at the end a beam of light comes down and the grave is
 * full of light, with nothing left to fear.
 *
 * Scene API: update(view, from?) · complete(final, instant?) · destroy()
 */
import { NS, rng, clamp01, wayWords, fall, starsHtml } from './common.js';

const W = 360;
const H = 160;
const GROUND = 74;
const SPOTS = 40;
const FLOWER = ['#f6f1e4', '#f3b6c8', '#ffe08a', '#c9b6f2'];

// A scorpion and a snake, drawn facing right around (0, 0).
const SCORPION = `<g class="gv-sc">
  <g stroke="#9c4a22" stroke-width="1" stroke-linecap="round" fill="none">
    <path d="M-3 1.6l-2.2 3M-.8 2l-.8 3.2M1.4 2l.6 3.2M3.4 1.6l1.8 2.8M-3 -1.6l-2.2 -3M-.8 -2l-.8 -3.2M1.4 -2l.6 -3.2M3.4 -1.6l1.8 -2.8"/>
    <path d="M6.5 -1.4L10 -3.6M6.5 1.4L10 3.6"/>
  </g>
  <path d="M10 -3.6l2.6 -1.6l-.6 2.2ZM10 3.6l2.6 1.6l-.6 -2.2Z" fill="#b3582a"/>
  <ellipse rx="5.2" ry="2.7" fill="#7e3a1a"/><ellipse cx="5.6" rx="2.3" ry="2" fill="#8f4420"/>
  <path class="gv-tail" d="M-4.6 0C-9 -.5 -11.5 -4 -10 -7.5C-8.8 -10 -5.6 -10 -4.6 -8" stroke="#8f4420" stroke-width="1.9" fill="none" stroke-linecap="round"/>
  <path d="M-4.6 -8l1.8 1.4l-.4 -2.6Z" fill="#c8682f"/>
</g>`;
const SNAKE = `<g class="gv-sn">
  <path class="gv-body" d="M-14 2C-11 -3 -7 -3 -4.5 1S1.5 5 4 1S7 -2.5 8.5 -.5" stroke="#4f6b2c" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  <path d="M-14 2C-11 -3 -7 -3 -4.5 1S1.5 5 4 1" stroke="#a9b65a" stroke-width="1" fill="none" stroke-dasharray="1.4 2.4" stroke-linecap="round"/>
  <ellipse cx="10" cy="-.6" rx="3" ry="2.1" fill="#5d7a33"/><circle cx="11" cy="-1.3" r=".55" fill="#f3e07a"/>
  <path class="gv-tongue" d="M12.8 -.4h2.2l1 -.8M15 -.4l1 .7" stroke="#d6453a" stroke-width=".55" fill="none"/>
</g>`;
// Where they wait: in the earth around the grave and on the ground by it ([x, y, kind, size, facing]).
const BUGS = [
  [128, GROUND + 26, 'sc', 1.15, 1], [236, GROUND + 28, 'sn', 1.1, -1], [108, GROUND + 52, 'sn', 1, 1],
  [254, GROUND + 50, 'sc', 1.1, -1], [150, GROUND + 76, 'sc', 1, 1], [214, GROUND + 76, 'sn', 1, -1],
  [92, GROUND + 80, 'sc', 0.9, 1], [272, GROUND + 78, 'sc', 0.95, -1], [200, GROUND + 24, 'sc', 0.9, -1],
  [160, GROUND + 25, 'sn', 0.95, 1], [100, GROUND - 3, 'sc', 0.85, 1], [262, GROUND - 3, 'sn', 0.9, -1],
];

function plants() {
  const r = rng(19);
  const out = [];
  for (let i = 0; i < SPOTS; i++) {
    const x = 8 + ((i + 0.5) / SPOTS) * (W - 16) + (r() - 0.5) * 5;
    const mound = Math.abs(x - 180) < 62 ? 7 * Math.cos(((x - 180) / 62) * (Math.PI / 2)) : 0;
    const y = GROUND - mound + 1;
    const s = 0.8 + r() * 0.55;
    const flower = r() < 0.32;
    const c = FLOWER[Math.floor(r() * FLOWER.length)];
    const body = flower
      ? `<path d="M0 0Q-1 -7 0 -13" stroke="#4f8a4a" stroke-width="1.2" fill="none"/><path d="M0 -5q-4 -1 -5 -4q4 0 5 4" fill="#5c9a52"/>
         <g transform="translate(0 -14)">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="1.9" ry="3" transform="rotate(${a}) translate(0 -2.6)" fill="${c}"/>`).join('')}<circle r="1.6" fill="#f2c14e"/></g>`
      : `<path d="M0 0C-1 -5 -3 -8 -6 -10M0 0C0 -6 1 -10 0 -13M0 0C1 -5 3 -7 6 -9M0 0C-.5 -4 -1.5 -6 -3 -8" stroke="#5a9e55" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
    out.push({ x, y, html: `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})"><g class="gv-plant">${body}</g></g>` });
  }
  // grow from the grave outwards, a little mixed
  const order = out.map((p, i) => ({ i, k: Math.abs(p.x - 180) + r() * 40 })).sort((a, b) => a.k - b.k);
  return order.map(({ i }) => out[i]);
}

function trees(seed, n, y0, tall, color) {
  const r = rng(seed);
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 100 + (r() - 0.5) * 6;
    const h = tall * (0.6 + r() * 0.5);
    const w = h * 0.22;
    d += `M${x.toFixed(1)} ${y0}L${(x - w).toFixed(1)} ${y0}L${x.toFixed(1)} ${(y0 - h).toFixed(1)}L${(x + w).toFixed(1)} ${y0}Z`;
  }
  return `<path d="${d}" fill="${color}"/>`;
}

export function createGrave(el, bg) {
  const ps = plants();
  const fr = rng(5);
  bg.innerHTML = `<div class="gv-sky">${starsHtml(51, 50, 55)}</div>
    <svg class="gv-forest" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      ${trees(3, 18, 100, 34, '#0f2119')}${trees(8, 12, 100, 22, '#08140f')}
    </svg>`;
  el.innerHTML = `<div class="gv">
    <svg class="gv-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax meet" xmlns="${NS}" aria-hidden="true">
      <defs>
        <linearGradient id="gvSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1d13"/><stop offset="1" stop-color="#0f0906"/></linearGradient>
        <radialGradient id="gvLight"><stop offset="0" stop-color="#fff6d6" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd877" stop-opacity=".45"/><stop offset="1" stop-color="#ffd877" stop-opacity="0"/></radialGradient>
        <linearGradient id="gvBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4" stop-opacity="0"/><stop offset=".5" stop-color="#fff3c4" stop-opacity=".35"/><stop offset="1" stop-color="#fff3c4" stop-opacity=".6"/></linearGradient>
      </defs>
      <path class="gv-beam" d="M150 -400H210L232 ${H}H128Z" fill="url(#gvBeam)"/>
      <rect x="-600" y="${GROUND}" width="${W + 1200}" height="${H}" fill="url(#gvSoil)"/>
      <g fill="#3a2a1e" opacity=".7">${Array.from({ length: 16 }, () => `<ellipse cx="${(fr() * W).toFixed(0)}" cy="${(GROUND + 8 + fr() * 70).toFixed(0)}" rx="${(2 + fr() * 4).toFixed(1)}" ry="${(1.5 + fr() * 2).toFixed(1)}"/>`).join('')}</g>
      <path d="M118 ${GROUND + 1}C130 ${GROUND - 9} 230 ${GROUND - 9} 242 ${GROUND + 1}Z" fill="#33241a"/>
      <path d="M-600 ${GROUND}H${W + 600}" stroke="#1d3a24" stroke-width="3"/>
      <g class="gv-stone"><path d="M233 ${GROUND - 3}V${GROUND - 24}Q233 ${GROUND - 31} 240 ${GROUND - 31}Q247 ${GROUND - 31} 247 ${GROUND - 24}V${GROUND - 3}Z" fill="#59544c"/><path d="M237 ${GROUND - 22}H243M237 ${GROUND - 18}H243" stroke="#3b3832" stroke-width="1"/></g>
      <rect class="gv-niche" x="118" y="${GROUND + 34}" width="124" height="34" rx="10" fill="#0a0605"/>
      <ellipse class="gv-light" cx="180" cy="${GROUND + 51}" rx="92" ry="40" fill="url(#gvLight)"/>
      <g class="gv-body">
        <rect x="134" y="${GROUND + 42}" width="92" height="18" rx="9" fill="#e9e3d3"/>
        <path d="M150 ${GROUND + 42}V${GROUND + 60}M210 ${GROUND + 42}V${GROUND + 60}" stroke="#bdb5a2" stroke-width="1.2"/>
      </g>
      <g class="gv-bugs">${BUGS.map(([x, y, kind, k, dir], i) => `<g transform="translate(${x} ${y}) scale(${(k * dir).toFixed(2)} ${k})"><g class="gv-bug" style="--d:${(-i * 0.37).toFixed(2)}s">${kind === 'sc' ? SCORPION : SNAKE}</g></g>`).join('')}</g>
      <g class="gv-flash"></g>
      <g class="gv-plants">${ps.map((p) => p.html).join('')}</g>
      <g class="gv-flies">${Array.from({ length: 9 }, (_, i) => `<circle cx="${(30 + fr() * 300).toFixed(0)}" cy="${(14 + fr() * 50).toFixed(0)}" r="1.6" style="--d:${(-fr() * 4).toFixed(2)}s;--fx:${((fr() - 0.5) * 30).toFixed(0)}px;--fy:${((fr() - 0.5) * 16).toFixed(0)}px"/>`).join('')}</g>
    </svg>
  </div>`;
  const wrap = el.firstElementChild;
  const svg = wrap.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const plantEls = [...svg.querySelectorAll('.gv-plant')];
  // they leave in a mixed order, the ones nearest the grave last
  const bugEls = [...svg.querySelectorAll('.gv-bug')];
  const bugOrder = bugEls.map((b, i) => i).sort((a, b) => Math.abs(BUGS[b][0] - 180) - Math.abs(BUGS[a][0] - 180) || a - b);
  const parts = { light: q('.gv-light'), body: q('.gv-body'), niche: q('.gv-niche'), flash: q('.gv-flash') };
  const words = wayWords(wrap);
  let current = { fraction: 0, done: 0, total: null };
  let done = false;
  let endTimer = null;

  function count(view) {
    if (done) return SPOTS;
    if (view.total != null && view.total <= SPOTS) return Math.min(SPOTS, view.done ?? 0);
    return Math.round(clamp01(view.fraction) * SPOTS);
  }

  function paint(view, grow) {
    const n = count(view);
    plantEls.forEach((p, i) => {
      const on = i < n;
      if (on && !p.classList.contains('in') && grow) p.classList.add('grow');
      if (!on) p.classList.remove('grow');
      p.classList.toggle('in', on);
    });
    const c = done ? 1 : clamp01(view.fraction);
    // one by one they run away as the light comes; at the end none is left
    const gone = done ? bugEls.length : Math.min(bugEls.length, Math.round(c * (bugEls.length + 1)));
    bugOrder.forEach((b, k) => bugEls[b].classList.toggle('gone', k < gone));
    parts.light.style.opacity = (0.08 + 0.92 * c ** 1.1).toFixed(3);
    parts.body.style.opacity = (0.25 + 0.75 * c).toFixed(3);
    wrap.classList.toggle('flies', c >= 0.5);
    wrap.classList.toggle('gv-done', done);
  }

  function flash() {
    const f = document.createElementNS(NS, 'circle');
    f.setAttribute('cx', '180');
    f.setAttribute('cy', String(GROUND + 51));
    f.setAttribute('r', '10');
    parts.flash.appendChild(f);
    setTimeout(() => f.remove(), 700);
  }

  /** Screen point of a point in the svg's own units. */
  function toScreen(x, y) {
    const m = svg.getScreenCTM();
    if (!m) return null;
    return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
  }

  paint(current, false);

  return {
    update(view, from) {
      current = view;
      words.update(view, !!from);
      // A tasbih, or undo into the round, starts the way again; the count back at 0 after the end does not.
      if (view.fraction < 1 && (from || view.fraction > 0)) { clearTimeout(endTimer); done = false; }
      if (!from) { paint(view, false); return; }
      fall(from, toScreen(180, GROUND + 50), 'gv-drop', () => { flash(); paint(current, true); });
    },
    complete(final, instant = false) {
      if (!final) return;
      words.end(instant);
      const finish = () => { done = true; paint(current, !instant); };
      clearTimeout(endTimer);
      if (instant) finish();
      else endTimer = setTimeout(finish, 700);
    },
    /** «تصفير»: back to the start at once (not only at the next tasbih). */
    reset() {
      clearTimeout(endTimer);
      done = false;
      words.reset();
    },
    destroy() {
      clearTimeout(endTimer);
      words.destroy();
      el.innerHTML = '';
      bg.innerHTML = '';
    },
  };
}
