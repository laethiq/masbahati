/**
 * «على الصراط» (from the reference video): a man of light walks a thin bridge over fire, one step
 * for every tasbih. He starts at the edge of a dark cliff; the world moves past him as he walks,
 * the fire burning far below; his light grows as the session goes on. At the end the green bank
 * on the other side comes in, he steps onto the grass and light comes down on it.
 *
 * Drawn on the full-screen layer behind the counter; the bridge runs through the strip under the ring.
 * Scene API: update(view, from?) · complete(final, instant?) · reset() · destroy()
 */
import { NS, rng, wayWords, fall, stripBox } from './common.js';

const STEP_MS = 620;
const WORDS = [[0, 'way.start'], [0.25, 'way.stepByStep'], [0.5, 'way.50'], [0.75, 'way.dontLook'], [0.9, 'way.bankNear']];
const END = { text: 'نُورُهُمْ يَسْعَىٰ بَيْنَ أَيْدِيهِمْ وَبِأَيْمَانِهِمْ يَقُولُونَ رَبَّنَا أَتْمِمْ لَنَا نُورَنَا وَاغْفِرْ لَنَا', ref: 'سورة التحريم ٨', quran: true };
const TILE = 46; // flames repeat every TILE px

/** The man's limbs for a point in his stride (p 0..1, one full stride; amp 0 = standing). */
export function pose(p, amp) {
  const a = Math.sin(2 * Math.PI * p) * amp;
  const rad = (d) => (d * Math.PI) / 180;
  const limb = (x, y, deg, len) => [x, y, x + Math.sin(rad(deg)) * len, y + Math.cos(rad(deg)) * len];
  const open = 7 * (1 - Math.min(1, amp / 12)); // standing: legs and arms a little apart
  return {
    bob: amp ? -Math.abs(Math.sin(2 * Math.PI * p)) * 2.2 : 0,
    legs: [limb(0, -42, a + open, 42), limb(0, -42, -a - open, 42)],
    arms: [limb(0, -70, -a * 0.8 + open * 1.6, 28), limb(0, -70, a * 0.8 - open * 1.6, 28)],
  };
}

export function createSirat(el, bg) {
  bg.innerHTML = `<div class="sr">
    <div class="sr-smoke">${Array.from({ length: 6 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
    <svg class="sr-svg" xmlns="${NS}" aria-hidden="true">
      <defs>
        <linearGradient id="srFireGlow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a14" stop-opacity="0"/><stop offset=".45" stop-color="#e8460f" stop-opacity=".55"/><stop offset="1" stop-color="#5a0c03" stop-opacity=".95"/></linearGradient>
        <linearGradient id="srFlame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d9300a"/><stop offset=".5" stop-color="#ff8a1f"/><stop offset="1" stop-color="#ffe08a" stop-opacity=".9"/></linearGradient>
        <linearGradient id="srRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c211e"/><stop offset="1" stop-color="#070908"/></linearGradient>
        <linearGradient id="srBank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f5d46"/><stop offset=".25" stop-color="#1d3a2c"/><stop offset="1" stop-color="#08100c"/></linearGradient>
        <radialGradient id="srHalo"><stop offset="0" stop-color="#d8ffe6" stop-opacity=".55"/><stop offset=".5" stop-color="#9ef0c0" stop-opacity=".18"/><stop offset="1" stop-color="#9ef0c0" stop-opacity="0"/></radialGradient>
        <linearGradient id="srRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fff2" stop-opacity="0"/><stop offset=".5" stop-color="#f4fff2" stop-opacity=".32"/><stop offset="1" stop-color="#f4fff2" stop-opacity=".05"/></linearGradient>
      </defs>
      <rect class="sr-glow" fill="url(#srFireGlow)"/>
      <g class="sr-fire"></g>
      <g class="sr-start"></g>
      <g class="sr-goal"></g>
      <g class="sr-bridge"></g>
      <g class="sr-man">
        <circle class="sr-halo" r="1" fill="url(#srHalo)"/>
        <g class="sr-body" stroke="#d6f5e2" stroke-width="5.5" stroke-linecap="round" fill="none">
          <line class="sr-arm"/><line class="sr-leg"/><path d="M0 -77V-42"/><line class="sr-leg"/><line class="sr-arm"/>
          <circle cx="0" cy="-88" r="10" fill="#d6f5e2" stroke="none"/>
        </g>
      </g>
    </svg>
    <div class="sr-embers">${(() => { const r = rng(17); return Array.from({ length: 22 }, () => `<i style="left:${(r() * 100).toFixed(1)}%;bottom:${(r() * 20).toFixed(1)}%;--d:${(-r() * 4).toFixed(2)}s;--t:${(2.8 + r() * 2.6).toFixed(2)}s;--x:${((r() - 0.5) * 40).toFixed(0)}px"></i>`).join(''); })()}</div>
  </div>`;
  el.innerHTML = '<div class="sr-strip"></div>';
  const words = wayWords(el.firstElementChild, WORDS, END);
  const root = bg.firstElementChild;
  const svg = root.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const parts = { glow: q('.sr-glow'), fire: q('.sr-fire'), start: q('.sr-start'), goal: q('.sr-goal'), bridge: q('.sr-bridge'), man: q('.sr-man'), halo: q('.sr-halo'), body: q('.sr-body') };
  const legs = [...svg.querySelectorAll('.sr-leg')];
  const arms = [...svg.querySelectorAll('.sr-arm')];

  let geo = null; // { W, H, by, fh, fx, L }
  let s = 0; // how far he has walked (px of the world)
  let stride = 0;
  let amp = 0;
  let f = 0;
  let done = false;
  let anim = 0;
  let endTimer = null;

  function layout() {
    const box = stripBox(el, bg);
    if (!box) return;
    const { W, H, top, sh } = box;
    const by = top + sh * 0.42;
    const fh = Math.min(sh * 0.46, 86);
    geo = { W, H, by, fh, fx: W * 0.5, L: W * 5 };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const yf = by + (H - by) * 0.36;
    parts.glow.setAttribute('x', 0);
    parts.glow.setAttribute('y', (yf - 40).toFixed(1));
    parts.glow.setAttribute('width', W);
    parts.glow.setAttribute('height', (H - yf + 40).toFixed(1));
    // flames, one tile wider than the screen on each side so they can slide
    const r = rng(29);
    // soft tongues of fire in two rows: dark red behind, bright in front
    const tongue = (x, base, h, w, cls) => `<path class="sr-flame ${cls}" style="--d:${(-r() * 1.4).toFixed(2)}s" d="M${(x - w).toFixed(1)} ${base}C${(x - w).toFixed(1)} ${(base - h * 0.55).toFixed(1)} ${(x - w * 0.15).toFixed(1)} ${(base - h * 0.7).toFixed(1)} ${(x + w * 0.1).toFixed(1)} ${(base - h).toFixed(1)}C${(x + w * 0.35).toFixed(1)} ${(base - h * 0.6).toFixed(1)} ${(x + w).toFixed(1)} ${(base - h * 0.5).toFixed(1)} ${(x + w).toFixed(1)} ${base}Z"/>`;
    let fl = '';
    for (let x = -TILE; x < W + TILE * 2; x += TILE / 3) fl += tongue(x, H, (H - yf) * (0.55 + r() * 0.45), 10 + r() * 9, 'back');
    for (let x = -TILE; x < W + TILE * 2; x += TILE / 2.5) fl += tongue(x + r() * 8, H, (H - yf) * (0.3 + r() * 0.35), 8 + r() * 7, 'front');
    parts.fire.innerHTML = fl;
    // the cliff he starts from (its edge at x = 10 of the world) and the green bank at the end (x = L)
    parts.start.innerHTML = `<path d="M${-W * 2} ${by}H10L15 ${by + 22}L6 ${by + 64}L17 ${by + 120}L8 ${H + 10}H${-W * 2}Z" fill="url(#srRock)"/><path d="M${-W * 2} ${by}H10" stroke="#5c6b62" stroke-width="1.4"/>`;
    let grass = '';
    for (let x = -6; x < W * 2; x += 5) grass += `M${x} ${by}l${(r() * 4 - 2).toFixed(1)} ${(-4 - r() * 6).toFixed(1)}`;
    let rays = '';
    for (let i = 0; i < 4; i++) {
      const x = 40 + i * W * 0.22;
      rays += `<path d="M${x - 8} 0H${x + 8}L${x + 40} ${by}H${x - 10}Z" fill="url(#srRay)"/>`;
    }
    parts.goal.innerHTML = `<path d="M-8 ${by}H${W * 2}V${H + 10}H-4L-14 ${by + 96}L-3 ${by + 52}L-12 ${by + 20}Z" fill="url(#srBank)"/>
      <path class="sr-grass" d="${grass}" stroke="#6fd39a" stroke-width="1.2" stroke-linecap="round"/><g class="sr-rays">${rays}</g>`;
    parts.bridge.innerHTML = `<path d="M10 ${by}H${geo.L - 8}" stroke="#9ef0c0" stroke-opacity=".25" stroke-width="5"/><path d="M10 ${by}H${geo.L - 8}" stroke="#e8fff1" stroke-width="1.2"/>`;
    parts.body.setAttribute('transform', `scale(${(geo.fh / 100).toFixed(3)}) rotate(4 0 -42)`);
    frame();
  }

  function frame() {
    if (!geo) return;
    const { W, fx, L } = geo;
    const at = (wx) => (fx + wx - s).toFixed(1);
    parts.start.setAttribute('transform', `translate(${at(0)} 0)`);
    parts.bridge.setAttribute('transform', `translate(${at(0)} 0)`);
    parts.goal.setAttribute('transform', `translate(${at(L)} 0)`);
    parts.goal.style.display = fx + L - s < W + 40 ? '' : 'none';
    parts.fire.setAttribute('transform', `translate(${(-((s * 0.6) % TILE)).toFixed(1)} 0)`);
    const p = pose(stride, amp);
    parts.man.setAttribute('transform', `translate(${fx.toFixed(1)} ${(geo.by + p.bob).toFixed(1)})`);
    const line = (e, [x1, y1, x2, y2]) => { e.setAttribute('x1', x1.toFixed(1)); e.setAttribute('y1', y1.toFixed(1)); e.setAttribute('x2', x2.toFixed(1)); e.setAttribute('y2', y2.toFixed(1)); };
    line(legs[0], p.legs[0]); line(legs[1], p.legs[1]);
    line(arms[0], p.arms[0]); line(arms[1], p.arms[1]);
    const k = done ? 1 : f;
    parts.halo.setAttribute('r', (geo.fh * (0.55 + 0.9 * k)).toFixed(1));
    parts.halo.setAttribute('cy', (-geo.fh * 0.5).toFixed(1));
    parts.halo.style.opacity = (0.35 + 0.65 * k).toFixed(2);
  }

  const target = () => (!geo ? 0 : done ? geo.L + Math.min(70, geo.W * 0.18) : Math.max(0, Math.min(1, f)) * geo.L);

  /** One step to where he should be, legs swinging; or straight there. */
  function walk(smooth) {
    cancelAnimationFrame(anim);
    const to = target();
    if (!smooth || !geo || Math.abs(to - s) < 0.5) { s = to; amp = 0; stride = 0; frame(); return; }
    const from = s;
    const t0 = performance.now();
    const ms = done ? STEP_MS * 2.2 : STEP_MS;
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      s = from + (to - from) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
      stride = done ? k * 2 : k;
      amp = 24 * Math.sin(Math.PI * k);
      frame();
      if (k < 1) anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }

  const ro = new ResizeObserver(layout);
  ro.observe(el);
  ro.observe(bg);
  layout();

  return {
    update(view, from) {
      words.update(view, !!from);
      if (from && view.fraction < 1) { clearTimeout(endTimer); done = false; root.classList.remove('sr-done'); }
      f = Math.max(0, Math.min(1, view.fraction));
      walk(!!from);
      if (from && geo) {
        // a little light comes down to him
        const b = bg.getBoundingClientRect();
        fall(from, { x: b.left + geo.fx, y: b.top + geo.by - geo.fh * 0.88 }, 'sr-light');
      }
    },
    /** The session was set back to the start. */
    reset() {
      clearTimeout(endTimer);
      done = false;
      root.classList.remove('sr-done');
      words.reset();
    },
    complete(final, instant = false) {
      if (!final) return;
      words.end(instant);
      const finish = () => { done = true; root.classList.add('sr-done'); walk(!instant); };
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
