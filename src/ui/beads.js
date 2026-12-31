/**
 * How the beads look, chosen per session apart from the background (المشهد): their colours
 * before and after counting (light → mid → shadow), and their outline (ball, drop, crystal, star).
 */
export const BEAD_SKINS = [
  { id: 'auto', name: 'حسب المشهد' },
  { id: 'rain', name: 'قطرات مطر', shape: 'rain', unlit: ['#f2f8fc', '#b9d3e6', '#6f93ad'], lit: ['#ffffff', '#62c7ff', '#1769b8'] },
  { id: 'pearl', name: 'لؤلؤ', unlit: ['#f6f2ea', '#d8cdbb', '#9e917c'], lit: ['#ffffff', '#f4e3bb', '#c39d5e'] },
  { id: 'wood', name: 'خشب', unlit: ['#efd3aa', '#c0915a', '#7c5430'], lit: ['#d98a45', '#8f4a1b', '#45200a'] },
  { id: 'gold', name: 'ذهب', unlit: ['#b7a88a', '#76674a', '#3e3422'], lit: ['#fff1c2', '#e9b54a', '#93601a'] },
  { id: 'crystal', name: 'كريستال', shape: 'crystal', unlit: ['#f3f6ff', '#bfcbea', '#7887b5'], lit: ['#ffffff', '#c7a3ff', '#6236c2'] },
  { id: 'star', name: 'نجوم', shape: 'star', unlit: ['#e7e3f2', '#a8a1c4', '#625b86'], lit: ['#fffbe2', '#ffd36a', '#c4841a'] },
];

export const RING_SHAPES = [
  { id: 'auto', name: 'حسب المشهد' },
  { id: 'circle', name: 'دائرة' },
  { id: 'shapes', name: 'شكل لكل ذكر' },
];

export const PROGRESS_STYLES = [
  { id: 'panel', name: 'لوحة' },
  { id: 'cards', name: 'بطاقات' },
  { id: 'bar', name: 'شريط' },
];

export const skinOf = (id) => BEAD_SKINS.find((s) => s.id === id && s.lit) || null;

/**
 * The beads' colour grows with every round of the string (33 تسبيحة): blank beads, then the beads' own
 * colour, faint and then stronger each round. Beads not counted yet keep the colour the round before
 * gave them, so nothing goes blank at 33 and the counted ones always stand out. After the strongest,
 * it turns between two deep shades.
 */
export const STRENGTHS = 6;
export const strengthOf = (rounds) => (rounds <= 4 ? Math.max(0, rounds) : rounds % 2 ? 5 : 4);

const NEUTRAL = ['#e4dac8', '#b9ad97', '#8a7d66']; // light → shadow: what a faint colour is mixed with

const rgbOf = (c) => {
  const m = String(c).match(/^rgba?\(([^)]+)\)/);
  if (m) return m[1].split(/[ ,/]+/).slice(0, 3).map(Number);
  const h = String(c).trim().replace('#', '');
  const f = h.length === 3 ? [...h].map((x) => x + x).join('') : h;
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
};
const hex = (rgb) => `#${rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function toHsl([r, g, b]) {
  const [x, y, z] = [r / 255, g / 255, b / 255];
  const max = Math.max(x, y, z);
  const min = Math.min(x, y, z);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === x ? ((y - z) / d) % 6 : max === y ? (z - x) / d + 2 : (x - y) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function fromHsl([h, s, l]) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map((v) => (v + m) * 255);
}

/** A deeper shade of the same colour, `power` times as rich; golds turn a little to amber instead of brown. */
function deeper(rgb, light, power, turn = 0) {
  const [h, s, l] = toHsl(rgb);
  const warm = h >= 25 && h <= 60;
  return fromHsl([warm ? h - turn : h, Math.min(1, s * power), l * light]);
}

/** The colours (light, middle, shadow) of each strength, from the blank and the full colour of the beads. */
export function strengthColors(unlit, lit) {
  const u = unlit.map(rgbOf);
  const l = lit.map(rgbOf);
  const n = NEUTRAL.map(rgbOf);
  const by = (f) => l.map((c, i) => hex(f(c, i)));
  // A faint colour too close to the blank beads (pearl) is made darker, so the first round still shows.
  const near = Math.hypot(...mix(n[1], l[1], 0.35).map((v, i) => v - u[1][i])) < 45;
  // Beads that are dark already (wood) need bigger steps down to tell the rounds apart.
  const [d3, d4, d5] = toHsl(l[1])[2] < 0.4 ? [0.78, 0.56, 0.34] : [0.85, 0.7, 0.52];
  return [
    u.map(hex),
    by((c, i) => mix(n[i], c, 0.35).map((v) => (near ? v * 0.82 : v))),
    by((c) => c),
    by((c, i) => deeper(c, [0.95, d3, d3 * 0.94][i], 1.3, 3)),
    by((c, i) => deeper(c, [0.88, d4, d4 * 0.92][i], 1.45, 9)),
    by((c, i) => deeper(c, [0.78, d5, d5 * 0.9][i], 1.6, 16)),
  ];
}

/** Paints the ring's bead gradients in the skin's colours (inline, so they win over the theme's). */
export function paintSkin(svg, id) {
  const sk = skinOf(id);
  for (const [grad, key] of [['#gLit', 'lit'], ['#gUnlit', 'unlit']]) {
    svg.querySelectorAll(`${grad} stop`).forEach((st, i) => { st.style.stopColor = sk ? sk[key][i] : ''; });
  }
}

/** A small picture of five beads in the skin, for the session editor. */
export function skinSwatch(id) {
  const sk = skinOf(id);
  const fill = (lit) => (sk ? `url(#sw-${id}-${lit ? 'l' : 'u'})` : lit ? '#7e9472' : '#cdbfa3');
  const grad = (key, suffix) => `<radialGradient id="sw-${id}-${suffix}" cx=".35" cy=".3" r=".8">${sk[key]
    .map((c, i) => `<stop offset="${[0, 0.6, 1][i]}" stop-color="${c}"/>`).join('')}</radialGradient>`;
  const one = (x, lit) => {
    const f = fill(lit);
    if (sk?.shape === 'rain') return `<path transform="translate(${x} 16)" d="M0 -10C4 -5 7 -1 7 2A7 7 0 0 1 -7 2C-7 -1 -4 -5 0 -10Z" fill="${f}"/>`;
    if (sk?.shape === 'crystal') return `<path transform="translate(${x} 15)" d="M0 -8L7.5 -2L4.5 7H-4.5L-7.5 -2Z" fill="${f}"/>`;
    if (sk?.shape === 'star') return `<path transform="translate(${x} 15)" d="M0 -9L2.2 -3L8.6 -2.8L3.5 1.1L5.3 7.3L0 3.6L-5.3 7.3L-3.5 1.1L-8.6 -2.8L-2.2 -3Z" fill="${f}"/>`;
    return `<circle cx="${x}" cy="15" r="7" fill="${f}"/>`;
  };
  return `<svg viewBox="0 0 92 30" aria-hidden="true">${sk ? `<defs>${grad('lit', 'l')}${grad('unlit', 'u')}</defs>` : ''}
    <path d="M4 15H88" stroke="#b9a57e" stroke-width="1" opacity=".6"/>
    ${[10, 28, 46, 64, 82].map((x, i) => one(x, i < 2)).join('')}</svg>`;
}
