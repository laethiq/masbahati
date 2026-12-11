/**
 * «طريق الجنة» (from the reference video), seen through the eyes of someone walking: the eye is
 * low over a path between flowers and palm trees, with a green gate far away. Every tasbih is a
 * step forward: the path, the flowers and the palms come nearer and pass by the sides, with a
 * small bob of the head. At the end the gate is close, its doors open and light comes out.
 *
 * The world is drawn on the full-screen layer behind the counter; the horizon sits at the top of
 * the strip under the ring. Points are projected: screen x = centre + f·x/d, y = horizon + f·(eye − h)/d.
 *
 * Scene API: update(view, from?) · complete(final, instant?) · reset() · destroy()
 */
import { NS, rng, clamp01, wayWords, fall } from './common.js';

const EYE = 1.1; // eye height over the path (m): low, near the ground
const NEAR = 1.4; // the ground at the bottom of the screen is this far (m)
const HALF = 1.2; // half the width of the path (m)
const GATE_Z = 60; // where the gate stands (m)
const END_D = 7.5; // how near the gate the walk ends (m)
const WALK = GATE_Z - END_D;
const STEP_MS = 650;
const COLORS = ['#f29bb8', '#fff0a8', '#ffffff', '#e8708e', '#b9a3f0', '#ffc27a'];

// units of each drawing per metre
const PALM_U = 13.8; // crown 4.2 m
const FLOWER_U = 48;
const TUFT_U = 50;
const GATE_U = 24.8;

const PALM = `<path d="M0 0C3 -18 -3 -38 2 -58" stroke="#9a7347" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M1 -14H4M0 -26H3M0 -38H3M1 -48H4" stroke="#7a5532" stroke-width="1.2"/>
  <g fill="#3f9a52"><path d="M2 -58C-10 -70 -28 -66 -36 -52C-24 -62 -12 -62 2 -58Z"/><path d="M2 -58C14 -70 32 -66 40 -52C28 -62 16 -62 2 -58Z"/>
  <path d="M2 -58C-8 -76 -20 -80 -30 -76C-18 -74 -8 -68 2 -58Z" fill="#4aa85c"/><path d="M2 -58C12 -76 24 -80 34 -76C22 -74 12 -68 2 -58Z" fill="#4aa85c"/>
  <path d="M2 -58C0 -74 6 -84 14 -88C8 -80 6 -70 2 -58Z" fill="#53b465"/></g>
  <circle cx="0" cy="-57" r="2.2" fill="#a0612b"/><circle cx="4" cy="-56" r="2.2" fill="#8c5222"/>`;

const flowerHtml = (c) => `<path d="M0 0V-9" stroke="#4f9a4c" stroke-width="1.3"/><path d="M0 -3q-5 -1 -6 -5q5 0 6 5M0 -4q5 -1 6 -5q-5 0 -6 5" fill="#5fae57"/>
  <g transform="translate(0 -11)">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="2.3" ry="3.6" transform="rotate(${a}) translate(0 -3)" fill="${c}"/>`).join('')}<circle r="2" fill="#f0b43c"/></g>`;

const TUFT = '<path d="M0 0L-3 -8M0 0L0 -10M0 0L3 -8M0 0L-6 -5M0 0L6 -5" stroke="#5f9e4e" stroke-width="1.2" stroke-linecap="round"/>';

const GATE = `<ellipse class="gt-glow" cx="0" cy="-44" rx="70" ry="70" fill="url(#gtGlow)"/>
  <path d="M-62 0V-16H-34V0ZM34 0V-16H62V0Z" fill="#2f7d50"/><path d="M-62 -16H-34M34 -16H62" stroke="#d9b65a" stroke-width="2"/>
  <path d="M-26 0V-58A26 26 0 0 1 26 -58V0Z" fill="url(#gtInside)"/>
  <g class="gt-door gt-door-r"><path d="M0 0V-84A26 26 0 0 1 26 -58V0Z" fill="#2e8a57"/><path d="M5 -8V-60M13 -8V-66M21 -8V-58" stroke="#d9b65a" stroke-width="1" opacity=".7"/><circle cx="4" cy="-36" r="1.6" fill="#f1d27a"/></g>
  <g class="gt-door gt-door-l"><path d="M0 0V-84A26 26 0 0 0 -26 -58V0Z" fill="#2e8a57"/><path d="M-5 -8V-60M-13 -8V-66M-21 -8V-58" stroke="#d9b65a" stroke-width="1" opacity=".7"/><circle cx="-4" cy="-36" r="1.6" fill="#f1d27a"/></g>
  <path d="M-34 0V-60A34 34 0 0 1 34 -60V0H26V-58A26 26 0 0 0 -26 -58V0Z" fill="url(#gtGold)"/>
  <path d="M-38 0H38" stroke="#b89443" stroke-width="3"/>
  <circle cx="0" cy="-98" r="3.4" fill="#f1d27a"/>`;

/** Everything along the path: palms, flowers at its edges, grass, and the lines of its stones. */
function world() {
  const r = rng(23);
  const palms = [];
  for (let z = 8; z < GATE_Z - 2; z += 6) {
    palms.push({ x: -(3.2 + r() * 0.5), z: z + r() * 1.5, flip: false });
    palms.push({ x: 3.2 + r() * 0.5, z: z + 3 + r() * 1.5, flip: true });
  }
  const flowers = [];
  for (let i = 0; i < 52; i++) {
    const side = i % 2 ? 1 : -1;
    flowers.push({ x: side * (HALF + 0.12 + r() * 0.3), z: 0.8 + i * 1.12 + r() * 0.4, c: COLORS[Math.floor(r() * COLORS.length)] });
  }
  const tufts = [];
  for (let i = 0; i < 56; i++) tufts.push({ x: (i % 2 ? 1 : -1) * (1.9 + r() * 2.4), z: 0.5 + i * 1.04 });
  const lines = [];
  for (let z = 1.5; z < GATE_Z; z += 1.5) lines.push({ z });
  return { palms, flowers, tufts, lines };
}

export function createGate(el, bg) {
  bg.innerHTML = `<div class="gt-sky"><i class="gt-sun"></i></div>
    <div class="gt-walk"><svg class="gt-svg" xmlns="${NS}" aria-hidden="true">
      <defs>
        <linearGradient id="gtGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0a6"/><stop offset="1" stop-color="#7fb866"/></linearGradient>
        <linearGradient id="gtPath" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efdcb0"/><stop offset="1" stop-color="#e6cd98"/></linearGradient>
        <linearGradient id="gtGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8913d"/><stop offset=".5" stop-color="#f6dc8e"/><stop offset="1" stop-color="#b8913d"/></linearGradient>
        <radialGradient id="gtInside" cx=".5" cy=".7" r=".8"><stop offset="0" stop-color="#fffbe8"/><stop offset=".6" stop-color="#ffe9a8"/><stop offset="1" stop-color="#f2c96a"/></radialGradient>
        <radialGradient id="gtGlow"><stop offset="0" stop-color="#fff4c2" stop-opacity=".9"/><stop offset="1" stop-color="#fff4c2" stop-opacity="0"/></radialGradient>
      </defs>
      <g class="gt-world">
        <path class="gt-hills" fill="#a9d495"/>
        <rect class="gt-ground" fill="url(#gtGrass)"/>
        <path class="gt-path" fill="url(#gtPath)"/>
        <path class="gt-edges" stroke="#cfae6e" stroke-width="1.4" fill="none"/>
        <g class="gt-lines"></g>
        <g class="gt-gate-at"><g class="gt-gate">${GATE}</g></g>
        <g class="gt-things"></g>
      </g>
    </svg></div>`;
  el.innerHTML = '<div class="gt"></div>';
  const wrap = el.firstElementChild;
  const words = wayWords(wrap);
  const walkEl = bg.querySelector('.gt-walk');
  const svg = bg.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const parts = { world: q('.gt-world'), hills: q('.gt-hills'), ground: q('.gt-ground'), path: q('.gt-path'), edges: q('.gt-edges'), lines: q('.gt-lines'), gate: q('.gt-gate-at'), things: q('.gt-things') };

  // Build the things once; far ones are drawn first (behind).
  const w = world();
  const things = [
    ...w.palms.map((p) => ({ ...p, u: PALM_U, html: PALM, kind: 'palm' })),
    ...w.flowers.map((p) => ({ ...p, u: FLOWER_U, html: flowerHtml(p.c), kind: 'flower' })),
    ...w.tufts.map((p) => ({ ...p, u: TUFT_U, html: TUFT, kind: 'tuft' })),
  ].sort((a, b) => b.z - a.z);
  for (const t of things) {
    t.el = document.createElementNS(NS, 'g');
    t.el.innerHTML = t.html;
    parts.things.appendChild(t.el);
  }
  for (const l of w.lines) {
    l.el = document.createElementNS(NS, 'path');
    parts.lines.appendChild(l.el);
  }

  let geo = null; // { W, H, hy, f }
  let cz = 0; // where the walker is (m along the path)
  let bob = 0;
  let anim = 0;
  let done = false;
  let endTimer = null;
  let current = { fraction: 0 };

  function layout() {
    const b = bg.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    if (!b.width || !b.height || !e.height) return;
    const W = b.width;
    const H = b.height;
    const hy = Math.max(H * 0.45, e.top - b.top + e.height * 0.08);
    geo = { W, H, hy, f: ((H - hy) * NEAR) / EYE };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    parts.ground.setAttribute('x', '-20');
    parts.ground.setAttribute('y', (hy - 0.5).toFixed(1));
    parts.ground.setAttribute('width', W + 40);
    parts.ground.setAttribute('height', H - hy + 20);
    // far hills and trees on the horizon (too far to move)
    const r = rng(5);
    let d = `M-20 ${hy}`;
    for (let x = -20; x <= W + 20; x += 18) d += `Q${x + 9} ${hy - 4 - r() * 9} ${x + 18} ${hy}`;
    parts.hills.setAttribute('d', `${d}V${hy + 1}H-20Z`);
    frame();
  }

  const proj = (x, h, d) => ({ x: geo.W / 2 + (geo.f * x) / d, y: geo.hy + (geo.f * (EYE - h)) / d, s: geo.f / d });

  function frame() {
    if (!geo) return;
    parts.world.setAttribute('transform', `translate(0 ${bob.toFixed(2)})`);
    const dg = GATE_Z - cz;
    // the path, from under the feet to the gate
    const a = proj(-HALF, 0, 0.3); const b = proj(-HALF, 0, dg); const c = proj(HALF, 0, dg); const e = proj(HALF, 0, 0.3);
    parts.path.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}H${c.x.toFixed(1)}L${e.x.toFixed(1)} ${e.y.toFixed(1)}Z`);
    parts.edges.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}M${c.x.toFixed(1)} ${c.y.toFixed(1)}L${e.x.toFixed(1)} ${e.y.toFixed(1)}`);
    for (const l of w.lines) {
      const d = l.z - cz;
      const on = d > 0.5 && d < dg;
      l.el.style.display = on ? '' : 'none';
      if (!on) continue;
      const p = proj(-HALF, 0, d);
      const q2 = proj(HALF, 0, d);
      l.el.setAttribute('d', `M${p.x.toFixed(1)} ${p.y.toFixed(1)}H${q2.x.toFixed(1)}`);
      l.el.setAttribute('stroke-width', Math.min(3, Math.max(0.5, p.s * 0.03)).toFixed(2));
    }
    const g = proj(0, 0, dg);
    parts.gate.setAttribute('transform', `translate(${g.x.toFixed(1)} ${g.y.toFixed(1)}) scale(${(g.s / GATE_U).toFixed(3)})`);
    for (const t of things) {
      const d = t.z - cz;
      // palms fade as they come near, so they never cover the dhikr and the header
      const fade = t.kind === 'palm' ? clamp01((d - 5.5) / 3.5) : 1;
      const on = d > 0.45 && d < 46 && d < dg + 1 && fade > 0;
      t.el.style.display = on ? '' : 'none';
      if (!on) continue;
      if (t.kind === 'palm') t.el.style.opacity = fade.toFixed(2);
      const p = proj(t.x, 0, d);
      const k = p.s / t.u;
      t.el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${(t.flip ? -k : k).toFixed(3)} ${k.toFixed(3)})`);
    }
  }

  /** Walks to `to` (m): one smooth step with the head going up and down, or straight there. */
  function walkTo(to, smooth) {
    cancelAnimationFrame(anim);
    if (!smooth || !geo) { cz = to; bob = 0; frame(); return; }
    const from = cz;
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / STEP_MS);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      cz = from + (to - from) * e;
      bob = -Math.sin(Math.PI * k) * 3.5;
      frame();
      if (k < 1) anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }

  const target = (view) => (done ? WALK : clamp01(view.fraction) * WALK);

  function paint(view, smooth) {
    walkTo(target(view), smooth);
    walkEl.classList.toggle('gt-done', done);
  }

  const ro = new ResizeObserver(layout);
  ro.observe(el);
  ro.observe(bg);
  layout();
  paint(current, false);

  return {
    update(view, from) {
      current = view;
      words.update(view, !!from);
      if (from && view.fraction < 1) { clearTimeout(endTimer); done = false; }
      paint(view, !!from);
      if (from && geo) {
        // a petal falls on the path just ahead
        const b = bg.getBoundingClientRect();
        const p = proj((Math.random() * 2 - 1) * 0.6, 0, 2.4);
        fall(from, { x: b.left + p.x, y: b.top + p.y }, 'gt-petal');
      }
    },
    /** The session was set back to the start. */
    reset() {
      clearTimeout(endTimer);
      done = false;
      words.reset();
    },
    complete(final, instant = false) {
      if (!final) return;
      words.end(instant);
      const finish = () => { done = true; paint(current, !instant); };
      clearTimeout(endTimer);
      if (instant) finish();
      else endTimer = setTimeout(finish, 700);
    },
    destroy() {
      clearTimeout(endTimer);
      cancelAnimationFrame(anim);
      ro.disconnect();
      words.destroy();
      el.innerHTML = '';
      bg.innerHTML = '';
    },
  };
}
