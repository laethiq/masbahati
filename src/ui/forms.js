/**
 * Forms of the tasbih other than the rosary, chosen per session apart from the background:
 * a cloud that rains a drop per tasbih, the moon growing to full, a flower opening a petal,
 * a lantern filling with light. Each is drawn in the ring's SVG (viewBox -160…160) around
 * the dhikr text, which stays where it is.
 *
 * createForm(id, layer) → { draw(size), set(lit, fraction), hit(lit) → {x, y} } in the ring's units.
 * The cloud and the flower follow each dhikr (lit of size); the moon and the lantern the whole
 * session (fraction), so they are full when all of it is said.
 */
import { rng } from '../scenes/common.js';

const NS = 'http://www.w3.org/2000/svg';

export const FORMS = [
  { id: 'beads', name: 'سبحة' },
  { id: 'cloud', name: 'غيمة تمطر' },
  { id: 'moon', name: 'قمر يكتمل' },
  { id: 'flower', name: 'وردة تتفتح' },
  { id: 'lantern', name: 'فانوس يضوي' },
];

export const formOf = (id) => (FORMS.some((f) => f.id === id) ? id : 'beads');

/** The lit part of the moon at phase p (0 new … 1 full), radius r, centred on 0 0. */
export function moonPath(p, r) {
  if (p <= 0) return '';
  if (p >= 1) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
  const rx = (Math.abs(1 - 2 * p) * r).toFixed(2);
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${p < 0.5 ? 0 : 1} 0 ${-r}Z`;
}

/** How many of n parts are open after `lit` of `size` tasbih. */
export const openCount = (lit, size, n) => (size ? Math.round((Math.min(lit, size) / size) * n) : 0);

const node = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent?.appendChild(e);
  return e;
};

/** Moves an element from one point to another (ring units), then calls done. */
function travel(el, from, to, ms, easing, done) {
  const a = el.animate(
    [{ transform: `translate(${from.x}px, ${from.y}px)`, opacity: 1 }, { transform: `translate(${to.x}px, ${to.y}px)`, opacity: to.o ?? 1 }],
    { duration: ms, easing, fill: 'forwards' },
  );
  a.onfinish = () => done?.();
}

// ---------------------------------------------------------------- cloud
const CLOUD = '<ellipse cx="0" cy="16" rx="92" ry="20"/><circle cx="-56" cy="6" r="26"/><circle cx="-20" cy="-10" r="36"/><circle cx="22" cy="-16" r="40"/><circle cx="62" cy="2" r="28"/>';
const RAINBOW = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'];

function cloud(layer) {
  layer.innerHTML = `<defs>
      <linearGradient id="fmCloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f9fc"/><stop offset="1" stop-color="#b3c2d2"/></linearGradient>
    </defs>
    <g class="fm-rainbow" fill="none" stroke-width="5">${RAINBOW.map((c, i) => `<path d="M${-150 + i * 5} 40A${150 - i * 5} ${150 - i * 5} 0 0 1 ${150 - i * 5} 40" stroke="${c}"/>`).join('')}</g>
    <g transform="translate(0 -122)"><g class="fm-cloud"><g fill="url(#fmCloud)">${CLOUD}</g><g class="fm-heavy" fill="#5d6f87">${CLOUD}</g></g></g>`;
  const rainbow = layer.querySelector('.fm-rainbow');
  const heavy = layer.querySelector('.fm-heavy');
  let size = 1;
  let f = 0;
  return {
    draw(n) { size = n; this.set(0); },
    set(lit) {
      f = Math.min(1, lit / size);
      rainbow.style.opacity = f > 0.55 ? (((f - 0.55) / 0.45) * 0.8).toFixed(2) : '0';
      heavy.style.opacity = (0.55 * (1 - f)).toFixed(2);
    },
    /** Where the drop leaves the cloud: it falls from there down to the ground (rainland.js). */
    hit() {
      return { x: (Math.random() * 2 - 1) * 60, y: -88 };
    },
  };
}

// ---------------------------------------------------------------- moon
const MOON_R = 48;
const MOON_Y = -100;

function starSpots(n) {
  const r = rng(7);
  const out = [];
  for (let tries = 0; out.length < n && tries < 4000; tries++) {
    const x = (r() * 2 - 1) * 150;
    const y = (r() * 2 - 1) * 150;
    if (Math.hypot(x, y) > 156) continue;
    if (Math.abs(x) < 104 && y > -58) continue; // the dhikr text
    if (Math.hypot(x, y - MOON_Y) < 64) continue; // the moon
    if (out.some((p) => Math.hypot(p.x - x, p.y - y) < 17)) continue;
    out.push({ x, y, s: 3.5 + r() * 3 });
  }
  return out;
}

function moon(layer) {
  layer.innerHTML = `<defs>
      <radialGradient id="fmHalo"><stop offset="0" stop-color="#fff2c2" stop-opacity=".6"/><stop offset="1" stop-color="#fff2c2" stop-opacity="0"/></radialGradient>
      <radialGradient id="fmMoon" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fffdf0"/><stop offset=".7" stop-color="#f6e3a8"/><stop offset="1" stop-color="#d9b866"/></radialGradient>
    </defs>
    <g class="fm-stars"></g>
    <g transform="translate(0 ${MOON_Y})">
      <circle class="fm-halo" r="${MOON_R * 2}" fill="url(#fmHalo)"/>
      <circle r="${MOON_R}" fill="#1c2645" stroke="#f3e3b0" stroke-opacity=".4"/>
      <path class="fm-lit" fill="url(#fmMoon)"/>
      <g fill="#a8864a" opacity=".2"><circle cx="-14" cy="-12" r="7"/><circle cx="16" cy="8" r="9"/><circle cx="-6" cy="22" r="5"/><circle cx="22" cy="-22" r="4"/></g>
    </g>`;
  const stars = layer.querySelector('.fm-stars');
  const litEl = layer.querySelector('.fm-lit');
  const halo = layer.querySelector('.fm-halo');
  const STARS = 33;
  let spots = [];
  let starEls = [];
  let shownK = 0;
  let p = 0;
  let anim = 0;
  const paint = (k) => {
    litEl.setAttribute('d', moonPath(k, MOON_R));
    halo.style.opacity = (0.1 + 0.9 * k).toFixed(2);
  };
  return {
    draw() {
      if (starEls.length) return; // the stars stay from one dhikr to the next
      spots = starSpots(STARS);
      stars.innerHTML = spots.map((s) => {
        const a = s.s;
        const b = (a * 0.3).toFixed(1);
        return `<g transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})"><path class="fm-star" d="M0 ${-a}L${b} ${-b}L${a} 0L${b} ${b}L0 ${a}L-${b} ${b}L${-a} 0L-${b} -${b}Z"/></g>`;
      }).join('');
      starEls = [...stars.querySelectorAll('.fm-star')];
      paint(0);
    },
    set(lit, fraction) {
      const to = Math.max(0, Math.min(1, fraction));
      const k = Math.round(to * starEls.length);
      shownK = k;
      starEls.forEach((s, i) => s.classList.toggle('on', i < k));
      const from = p;
      p = to;
      cancelAnimationFrame(anim);
      const t0 = performance.now();
      const step = (now) => {
        const e = Math.min(1, (now - t0) / 450);
        paint(from + (to - from) * (1 - (1 - e) ** 3));
        if (e < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    },
    hit() {
      const i = shownK - 1;
      const s = starEls[i];
      if (!s) return { x: 0, y: MOON_Y };
      s.classList.remove('tw');
      void s.getBoundingClientRect();
      s.classList.add('tw');
      return { x: spots[i].x, y: spots[i].y };
    },
  };
}

// ---------------------------------------------------------------- flower
const PETAL_IN = 104; // the petals grow out from this circle, around the text

function flower(layer) {
  layer.innerHTML = `<defs>
      <radialGradient id="fmPetal" cx=".5" cy=".9" r=".95"><stop offset="0" stop-color="#fff0f4"/><stop offset=".5" stop-color="#f59ab5"/><stop offset="1" stop-color="#cf5079"/></radialGradient>
      <radialGradient id="fmHeart"><stop offset=".55" stop-color="#ffe7a3" stop-opacity=".35"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient>
    </defs>
    <circle class="fm-heart" r="${PETAL_IN + 30}" fill="url(#fmHeart)"/>
    <circle r="${PETAL_IN - 4}" fill="none" stroke="#d9b65a" stroke-opacity=".5"/>
    <g class="fm-petals"></g>`;
  const box = layer.querySelector('.fm-petals');
  const heart = layer.querySelector('.fm-heart');
  let size = 1;
  let petals = [];
  let angles = [];
  return {
    draw(n) {
      size = n;
      const k = Math.min(n, 36);
      const w = Math.min(15, ((Math.PI * 2 * 124) / k) * 0.55);
      angles = Array.from({ length: k }, (_, i) => (i * 360) / k);
      box.innerHTML = angles.map((a) => `<g transform="rotate(${a.toFixed(2)}) translate(0 ${-PETAL_IN})"><g class="fm-petal">
          <path d="M0 0C${w.toFixed(1)} -8 ${(w * 1.05).toFixed(1)} -34 0 -50C${(-w * 1.05).toFixed(1)} -34 ${(-w).toFixed(1)} -8 0 0Z"/>
          <path class="fm-vein" d="M0 -5V-40"/></g></g>`).join('');
      petals = [...box.querySelectorAll('.fm-petal')];
      this.set(0);
    },
    set(lit) {
      const k = openCount(lit, size, petals.length);
      petals.forEach((p, i) => p.classList.toggle('on', i < k));
      heart.style.opacity = (k / Math.max(1, petals.length)).toFixed(2);
    },
    hit(lit) {
      const i = openCount(lit, size, petals.length) - 1;
      const p = petals[i];
      if (!p) return { x: 0, y: 0 };
      p.classList.remove('pop');
      void p.getBoundingClientRect();
      p.classList.add('pop');
      const a = (angles[i] * Math.PI) / 180;
      return { x: Math.sin(a) * (PETAL_IN + 30), y: -Math.cos(a) * (PETAL_IN + 30) };
    },
  };
}

// ---------------------------------------------------------------- lantern
const GLASS = 'M-80 -104L-100 -70V84L-76 112H76L100 84V-70L80 -104Z';
const GLASS_TOP = -104;
const GLASS_BOT = 112;

function lantern(layer) {
  const dots = (y, skip) => [-60, -30, 0, 30, 60].filter((x) => x !== skip).map((x) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('');
  layer.innerHTML = `<defs>
      <linearGradient id="fmGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9b7228"/><stop offset=".5" stop-color="#f3d98f"/><stop offset="1" stop-color="#9b7228"/></linearGradient>
      <linearGradient id="fmLight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe58a" stop-opacity=".55"/><stop offset="1" stop-color="#ff9f2e" stop-opacity=".8"/></linearGradient>
      <radialGradient id="fmGlow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
      <clipPath id="fmGlass"><path d="${GLASS}"/></clipPath>
    </defs>
    <circle class="fm-glow" r="178" fill="url(#fmGlow)"/>
    <circle cy="-151" r="7" fill="none" stroke="url(#fmGold)" stroke-width="3"/>
    <path d="M-70 -110C-60 -128 -26 -140 0 -145C26 -140 60 -128 70 -110Z" fill="url(#fmGold)"/>
    <rect x="-86" y="-113" width="172" height="10" rx="3" fill="url(#fmGold)"/>
    <path d="${GLASS}" fill="rgba(255,240,210,.07)"/>
    <g clip-path="url(#fmGlass)"><rect class="fm-light" x="-110" y="${GLASS_TOP}" width="220" height="${GLASS_BOT - GLASS_TOP}" fill="url(#fmLight)"/><g class="fm-sparks"></g></g>
    <g fill="#e9c46a" opacity=".7">${dots(-88)}${dots(98, 0)}</g>
    <path d="${GLASS}" fill="none" stroke="url(#fmGold)" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M-76 112L-62 132H62L76 112Z" fill="url(#fmGold)"/>
    <rect x="-40" y="132" width="80" height="8" rx="3" fill="url(#fmGold)"/>
    <g transform="translate(0 100)"><g class="fm-flame"><path d="M0 -16C6 -8 7 -3 5 1A5 5 0 0 1 -5 1C-7 -3 -6 -8 0 -16Z" fill="#ffc94a"/><path d="M0 -9C2.6 -5 3 -2 2 .5A2 2 0 0 1 -2 .5C-3 -2 -2.6 -5 0 -9Z" fill="#fff7d6"/></g></g>`;
  const light = layer.querySelector('.fm-light');
  const glow = layer.querySelector('.fm-glow');
  const flame = layer.querySelector('.fm-flame');
  const sparks = layer.querySelector('.fm-sparks');
  let f = 0;
  const level = () => GLASS_BOT - f * (GLASS_BOT - GLASS_TOP);
  return {
    draw() { sparks.innerHTML = ''; },
    set(lit, fraction) {
      f = Math.max(0, Math.min(1, fraction));
      light.style.transform = `translateY(${((1 - f) * (GLASS_BOT - GLASS_TOP)).toFixed(1)}px)`;
      glow.style.opacity = (0.08 + 0.72 * f).toFixed(2);
      flame.style.opacity = (0.45 + 0.55 * f).toFixed(2);
    },
    hit() {
      const x = (Math.random() * 2 - 1) * 60;
      const s = node('circle', { r: 2.6, class: 'fm-spark' }, sparks);
      travel(s, { x, y: 96 }, { x: x * 0.6, y: Math.min(90, level() + 4), o: 0 }, 750, 'ease-out', () => s.remove());
      return { x, y: 96 };
    },
  };
}

const MAKERS = { cloud, moon, flower, lantern };

/** Draws the form in the ring's layer; null for the rosary (drawn by the counter itself). */
export function createForm(id, layer) {
  layer.innerHTML = '';
  return MAKERS[id] ? MAKERS[id](layer) : null;
}

/** A small picture of the form, for the session editor. */
export function formSwatch(id) {
  const pics = {
    beads: '<circle cx="46" cy="15" r="11" fill="none" stroke="#b9a57e"/>' + Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<circle cx="${(46 + 11 * Math.sin(a)).toFixed(1)}" cy="${(15 - 11 * Math.cos(a)).toFixed(1)}" r="2.2" fill="${i < 7 ? '#7e9472' : '#cdbfa3'}"/>`; }).join(''),
    cloud: '<g fill="#9fb2c6"><ellipse cx="46" cy="10" rx="16" ry="5"/><circle cx="40" cy="7" r="6"/><circle cx="50" cy="6" r="7"/></g><g fill="#4aa6e6"><path d="M40 16l1.5 3a1.6 1.6 0 0 1-3 0z"/><path d="M48 19l1.5 3a1.6 1.6 0 0 1-3 0z"/><ellipse cx="46" cy="27" rx="12" ry="2"/></g>',
    moon: '<circle cx="46" cy="15" r="10" fill="#1c2645"/><path d="M46 5A10 10 0 0 1 46 25A5 10 0 0 0 46 5Z" fill="#f6e3a8"/><path d="M28 8l1 2 2 1-2 1-1 2-1-2-2-1 2-1z M64 20l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#e9b54a"/>',
    flower: `<g transform="translate(46 15)">${Array.from({ length: 10 }, (_, i) => `<path transform="rotate(${i * 36}) translate(0 -5)" d="M0 0C3 -2 3 -6 0 -9C-3 -6 -3 -2 0 0Z" fill="${i < 6 ? '#f08aab' : '#8fb07a'}"/>`).join('')}<circle r="4" fill="#f3d98f"/></g>`,
    lantern: '<circle cx="46" cy="2" r="1.6" fill="none" stroke="#c9a24a"/><path d="M39 6Q46 1 53 6Z" fill="#c9a24a"/><path d="M39 7L36 11V22L39 26H53L56 22V11L53 7Z" fill="#ffd98a" fill-opacity=".45" stroke="#c9a24a" stroke-width="1.2"/><path d="M46 14c2 3 2 6 0 7c-2-1-2-4 0-7z" fill="#ffb54d"/>',
  };
  return `<svg viewBox="0 0 92 30" aria-hidden="true">${pics[id] || pics.beads}</svg>`;
}
