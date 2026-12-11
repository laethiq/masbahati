/**
 * The ground under «غيمة تمطر»: every drop falls from the cloud all the way down to a pond on the
 * ground, and the dry ground turns green — grass spreads out from the water as the session goes on.
 * Laid over the scene's strip, under its words.
 *
 * createRainland(strip) → { set(fraction), drop(from), destroy() }
 */
import { rng, clamp01, fall } from '../scenes/common.js';

const NS = 'http://www.w3.org/2000/svg';
const POND_X = 0.5; // where the pond is, as parts of the strip
const POND_Y = 0.6;
const TUFTS = 46;

/** Grass near the water grows first: the fraction of the rain at which each tuft comes up. */
export function tuftAt(x, y, W, H) {
  const d = Math.hypot((x - POND_X * W) / W, ((y - POND_Y * H) / H) * 0.6);
  return clamp01(0.04 + d * 1.25);
}

export function createRainland(strip) {
  // the green is multiplied into the scene's ground, so its plants still show through
  const wash = document.createElement('div');
  wash.className = 'rl-wash';
  wash.innerHTML = `<svg xmlns="${NS}" aria-hidden="true"><defs>
      <radialGradient id="rlGreen"><stop offset="0" stop-color="#9fd07c" stop-opacity=".95"/><stop offset=".7" stop-color="#a9d68a" stop-opacity=".85"/><stop offset="1" stop-color="#a9d68a" stop-opacity="0"/></radialGradient>
    </defs><ellipse class="rl-green" fill="url(#rlGreen)"/></svg>`;
  const box = document.createElement('div');
  box.className = 'rainland';
  box.innerHTML = `<svg xmlns="${NS}" aria-hidden="true">
    <defs><linearGradient id="rlWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93d6f8"/><stop offset="1" stop-color="#2b78bf"/></linearGradient></defs>
    <g class="rl-tufts"></g>
    <g class="rl-pond"><ellipse class="rl-bank" fill="#6f5f44" opacity=".35"/><ellipse class="rl-water" fill="url(#rlWater)"/><ellipse class="rl-shine" fill="#fff" opacity=".3"/><g class="rl-rings"></g></g>
  </svg>`;
  strip.append(wash, box);
  const svg = box.firstElementChild;
  const washSvg = wash.firstElementChild;
  const q = (s) => svg.querySelector(s);
  const parts = { green: washSvg.querySelector('.rl-green'), tufts: q('.rl-tufts'), pond: q('.rl-pond'), bank: q('.rl-bank'), water: q('.rl-water'), shine: q('.rl-shine'), rings: q('.rl-rings') };
  let W = 0;
  let H = 0;
  let f = 0;
  let tufts = [];

  function layout() {
    W = strip.clientWidth;
    H = strip.clientHeight;
    if (!W || !H) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    washSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    parts.pond.setAttribute('transform', `translate(${(POND_X * W).toFixed(1)} ${(POND_Y * H).toFixed(1)})`);
    parts.green.setAttribute('cx', (POND_X * W).toFixed(1));
    parts.green.setAttribute('cy', (POND_Y * H).toFixed(1));
    // grass tufts over the ground, smaller further away (higher up)
    const r = rng(11);
    tufts = [];
    let html = '';
    for (let i = 0; i < TUFTS; i++) {
      const x = 6 + r() * (W - 12);
      const y = H * (0.2 + r() * 0.76);
      if (Math.hypot((x - POND_X * W) / 70, (y - POND_Y * H) / 22) < 1.1) { i--; continue; } // not in the water
      const s = (0.55 + 0.75 * (y / H)).toFixed(2);
      const c = r() < 0.5 ? '#5f9e4e' : '#4f8c42';
      tufts.push(tuftAt(x, y, W, H));
      html += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})"><path class="rl-tuft" d="M0 0L-3.5 -9M0 0L0 -12M0 0L3.5 -9M0 0L-7 -5M0 0L7 -5" stroke="${c}"/></g>`;
    }
    parts.tufts.innerHTML = html;
    paint();
  }

  function paint() {
    if (!W) return;
    parts.green.setAttribute('rx', (W * (0.05 + 1.05 * f)).toFixed(1));
    parts.green.setAttribute('ry', (H * (0.08 + 1.1 * f)).toFixed(1));
    const rx = 26 + 30 * f;
    parts.bank.setAttribute('rx', (rx + 5).toFixed(1));
    parts.bank.setAttribute('ry', ((rx + 5) * 0.3).toFixed(1));
    parts.water.setAttribute('rx', rx.toFixed(1));
    parts.water.setAttribute('ry', (rx * 0.28).toFixed(1));
    parts.shine.setAttribute('rx', (rx * 0.62).toFixed(1));
    parts.shine.setAttribute('ry', (rx * 0.07).toFixed(1));
    parts.shine.setAttribute('cy', (-rx * 0.1).toFixed(1));
    parts.tufts.querySelectorAll('.rl-tuft').forEach((t, i) => t.classList.toggle('on', f >= tufts[i]));
  }

  /** A ring on the water where a drop fell. */
  function ring() {
    const e = document.createElementNS(NS, 'ellipse');
    e.setAttribute('class', 'rl-ring');
    e.setAttribute('cx', ((Math.random() * 2 - 1) * 10).toFixed(1));
    e.setAttribute('rx', '5');
    e.setAttribute('ry', '1.6');
    parts.rings.appendChild(e);
    setTimeout(() => e.remove(), 800);
  }

  const ro = new ResizeObserver(layout);
  ro.observe(strip);
  layout();

  return {
    set(fraction) {
      f = clamp01(fraction);
      paint();
    },
    /** A drop from the cloud (a screen point) down into the pond. */
    drop(from) {
      const b = svg.getBoundingClientRect();
      if (!from || !b.width) return;
      fall(from, { x: b.left + POND_X * b.width, y: b.top + POND_Y * b.height - 2 }, 'rain-drop', ring);
    },
    destroy() {
      ro.disconnect();
      wash.remove();
      box.remove();
    },
  };
}
