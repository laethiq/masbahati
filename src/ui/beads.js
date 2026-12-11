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
