/**
 * Two scenes from the reference video where every tasbih falls into a vessel under the ring:
 * - «جرّة اللؤلؤ»: a deep red night; a pearl falls into a glass jar and the jar fills up.
 * - «جرّة الماء»: a desert night with planets; a drop falls into a glass vase and the water rises.
 *
 * Scene API: update(view, from?) · complete(final, instant?) · destroy()
 */
import { NS, clamp01, wayWords, fall, screenPoint, starsHtml } from './common.js';

// ---------- the jar of pearls (jar drawn in a 120 × 160 box) ----------
const JAR_BODY = 'M30 24C30 36 6 46 6 86C6 126 30 148 60 148C90 148 114 126 114 86C114 46 90 36 90 24Z';
const PR = 5.3; // pearl radius

/** Places for the pearls, from the bottom of the jar up (each row from the middle out). */
function jarSlots() {
  const slots = [];
  let row = 0;
  for (let y = 148 - PR - 3; y > 46; y -= PR * 1.72, row++) {
    const half = Math.sqrt(Math.max(0, 54 ** 2 - (y - 86) ** 2)) - PR - 3;
    const n = Math.max(1, Math.floor((half * 2) / (PR * 2.04)) + 1);
    const span = (n - 1) * PR * 2.04;
    const xs = Array.from({ length: n }, (_, i) => 60 - span / 2 + i * PR * 2.04 + (row % 2 ? PR * 0.5 : 0) - (row % 2 ? PR * 0.25 : 0));
    xs.sort((a, b) => Math.abs(a - 60) - Math.abs(b - 60));
    xs.forEach((x) => slots.push({ x, y }));
  }
  return slots;
}

const VASE_BODY = 'M40 6H60V12C60 18 56 20 56 26C56 32 84 40 88 68C92 98 74 122 50 126C26 122 8 98 12 68C16 40 44 32 44 26C44 20 40 18 40 12Z';
const VASE_TOP = 30; // where the water can reach
const VASE_BOTTOM = 126;

export function createJar(el, bg) {
  return createVessel(el, bg, 'jar');
}

export function createVase(el, bg) {
  return createVessel(el, bg, 'vase');
}

function createVessel(el, bg, kind) {
  const jar = kind === 'jar';
  const slots = jar ? jarSlots() : [];
  bg.innerHTML = jar
    ? `<div class="vs-wine">${starsHtml(31, 18, 60)}</div>`
    : `<div class="vs-night">${starsHtml(41, 60, 70)}
        <svg class="vs-saturn" viewBox="-13 -8 26 16" aria-hidden="true">
          <defs><radialGradient id="vsSat" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#ffe2a3"/><stop offset=".6" stop-color="#d79a4a"/><stop offset="1" stop-color="#7a4a1c"/></radialGradient></defs>
          <g transform="rotate(-18)"><ellipse rx="11" ry="2.8" fill="none" stroke="#f1cf8a" stroke-width=".9" opacity=".8"/><circle r="5" fill="url(#vsSat)"/><path d="M-11 0A11 2.8 0 0 0 11 0" fill="none" stroke="#f1cf8a" stroke-width=".9"/></g>
        </svg><i class="vs-planet"></i></div>`;
  el.innerHTML = `<div class="vs vs-${kind}">
    <svg class="vs-svg" xmlns="${NS}" aria-hidden="true">
      <defs>
        <radialGradient id="vsPearl" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fffdf5"/><stop offset=".55" stop-color="#efe1bd"/><stop offset="1" stop-color="#b8996a"/></radialGradient>
        <linearGradient id="vsGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6420"/><stop offset=".5" stop-color="#f2d58a"/><stop offset="1" stop-color="#8a6420"/></linearGradient>
        <linearGradient id="vsWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe0ff"/><stop offset="1" stop-color="#1a63c4"/></linearGradient>
        <radialGradient id="vsHalo"><stop offset="0" stop-color="#ffd98a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
        <clipPath id="vsClip"><path d="${jar ? JAR_BODY : VASE_BODY}"/></clipPath>
      </defs>
      ${jar ? '' : `<g class="vs-land"><path class="vs-dune2"/><path class="vs-dune1"/><g class="vs-tents"></g></g>`}
      <g class="vs-pos">
        <ellipse class="vs-halo" cx="60" cy="90" rx="${jar ? 95 : 80}" ry="${jar ? 90 : 80}" fill="url(#vsHalo)"/>
        ${jar ? `
        <path d="${JAR_BODY}" fill="rgba(255,240,225,.07)"/>
        <g class="vs-pearls" clip-path="url(#vsClip)">${slots.map((s) => `<circle class="vs-p" cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${PR}" fill="url(#vsPearl)"/>`).join('')}</g>
        <path d="${JAR_BODY}" fill="none" stroke="rgba(255,226,196,.55)" stroke-width="1.6"/>
        <path d="M18 70C14 88 18 112 32 128" stroke="#fff" stroke-opacity=".32" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="60" cy="23" rx="31" ry="5" fill="none" stroke="url(#vsGold)" stroke-width="3.4"/>
        <path d="M24 148H96L104 156H16Z" fill="url(#vsGold)"/>` : `
        <g transform="translate(10 0)">
          <path d="${VASE_BODY}" fill="rgba(220,240,255,.08)"/>
          <g clip-path="url(#vsClip)"><g class="vs-water"><path class="vs-wave" d="M-30 0${'q5 -2.4 10 0t10 0'.repeat(9)}V${VASE_BOTTOM}H-30Z" fill="url(#vsWater)"/></g></g>
          <path d="${VASE_BODY}" fill="none" stroke="rgba(210,235,255,.7)" stroke-width="1.6"/>
          <path d="M22 62C17 80 20 100 32 114" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>
          <ellipse cx="50" cy="7" rx="11" ry="2.4" fill="none" stroke="#cfe6ff" stroke-width="1.4"/>
          <g class="vs-rings"></g>
        </g>`}
      </g>
    </svg>
    ${jar ? '' : '<div class="vs-pct"></div>'}
  </div>`;
  const wrap = el.firstElementChild;
  const svg = wrap.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const pearls = [...svg.querySelectorAll('.vs-p')];
  const parts = { pos: q('.vs-pos'), halo: q('.vs-halo'), wave: q('.vs-wave'), water: q('.vs-water'), rings: q('.vs-rings'), dune1: q('.vs-dune1'), dune2: q('.vs-dune2'), tents: q('.vs-tents') };
  const pct = wrap.querySelector('.vs-pct');
  const words = wayWords(wrap);
  let geo = null;
  let current = { fraction: 0, done: 0, total: null };
  let shown = 0; // pearls shown, or the water level 0 … 1
  let done = false;
  let endTimer = null;

  function layout() {
    const W = el.clientWidth;
    const H = el.clientHeight;
    if (!W || !H) return;
    const boxH = jar ? 158 : 128;
    const k = (H * (jar ? 0.9 : 0.8)) / boxH;
    const x = W / 2 - (jar ? 60 : 60) * k;
    const y = jar ? H * 0.06 : H * 0.12;
    geo = { W, H, k, x, y };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    parts.pos.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})`);
    if (!jar) {
      // Sand dunes and a few tents far away.
      parts.dune2.setAttribute('d', `M0 ${H * 0.55}C${W * 0.25} ${H * 0.42} ${W * 0.55} ${H * 0.62} ${W} ${H * 0.48}V${H}H0Z`);
      parts.dune1.setAttribute('d', `M0 ${H * 0.78}C${W * 0.3} ${H * 0.66} ${W * 0.7} ${H * 0.86} ${W} ${H * 0.72}V${H}H0Z`);
      parts.tents.innerHTML = [0.12, 0.2, 0.78, 0.88]
        .map((t, i) => {
          const tx = W * t;
          const ty = H * (0.55 + (i % 2) * 0.03);
          const s = 7 + (i % 2) * 2;
          return `<path d="M${tx - s} ${ty}L${tx} ${ty - s * 0.9}L${tx + s} ${ty}Z" fill="#20140c"/><path d="M${tx - 1.6} ${ty}L${tx} ${ty - s * 0.45}L${tx + 1.6} ${ty}Z" fill="#ffb35a" opacity=".85"/>`;
        })
        .join('');
    }
    paint(current, false);
  }

  /** How full: pearls in the jar (one per tasbih when they fit), or the water level. */
  function target(view) {
    const f = done ? 1 : clamp01(view.fraction);
    if (!jar) return f;
    const cap = slots.length;
    if (done) return cap;
    if (view.total != null && view.total <= cap) return Math.min(cap, view.done ?? 0);
    return Math.round(f * cap);
  }

  function paint(view) {
    shown = target(view);
    if (jar) {
      pearls.forEach((p, i) => p.classList.toggle('in', i < shown));
    } else {
      const level = VASE_BOTTOM - shown * (VASE_BOTTOM - VASE_TOP);
      parts.water.style.transform = `translateY(${level.toFixed(1)}px)`;
      if (pct) pct.textContent = `${Math.round(shown * 100)}٪`;
    }
    parts.halo.style.opacity = done ? '1' : (0.15 + 0.5 * clamp01(view.fraction)).toFixed(2);
  }

  function ripple() {
    if (jar || !parts.rings) return;
    const y = VASE_BOTTOM - shown * (VASE_BOTTOM - VASE_TOP);
    const r = document.createElementNS(NS, 'ellipse');
    r.setAttribute('class', 'vs-ring');
    r.setAttribute('cx', '50');
    r.setAttribute('cy', y.toFixed(1));
    r.setAttribute('rx', '4');
    r.setAttribute('ry', '1.4');
    parts.rings.appendChild(r);
    setTimeout(() => r.remove(), 800);
  }

  const ro = new ResizeObserver(layout);
  ro.observe(el);
  layout();

  return {
    update(view, from) {
      current = view;
      words.update(view, !!from);
      // A tasbih, or undo into the round, starts the way again; the count back at 0 after the end does not.
      if (view.fraction < 1 && (from || view.fraction > 0)) { clearTimeout(endTimer); done = false; }
      if (!from || !geo) { paint(view); return; }
      // Where the new pearl lies, or the mouth of the vase.
      const next = jar ? slots[Math.min(slots.length - 1, Math.max(0, target(view) - 1))] : { x: 60, y: VASE_TOP - 4 };
      const to = screenPoint(svg, geo.x + next.x * geo.k, geo.y + next.y * geo.k);
      fall(from, to, jar ? 'vs-fall-pearl' : 'vs-fall-drop', () => { paint(current); ripple(); });
    },
    complete(final, instant = false) {
      if (!final) return;
      words.end(instant);
      const finish = () => { done = true; paint(current); };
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
      ro.disconnect();
      el.innerHTML = '';
      bg.innerHTML = '';
    },
  };
}
