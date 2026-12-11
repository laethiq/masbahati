/**
 * «الرجل وحمل الذنوب» — full-screen scene behind the counter (as in the reference video 3).
 * A young man, dark against the sky, walks toward a far mosque carrying a tray of stones «الذنوب»:
 * one stone per tasbih of the session (100 tasbih = 100 stones, at most 100 drawn).
 * He stays in front of us and walks on the spot (the ground moves under him); every tasbih
 * brings the mosque closer. Each tap a light falls on the tray and a stone drops from it into
 * the river at the front of the screen. He straightens as the tray empties; at the end he
 * stands upright, hands raised in dua, beside the mosque. He starts as a dark shape; every stone
 * that falls shows more of him and of the mosque (face, white thobe, gold dome) until all is clear.
 *
 * The sky follows this session (core/sky.js sessionSky): night at the start; tasbih brings the sunrise behind the mosque while
 * the moon sets slowly into the sea; starting the session again brings the night back.
 *
 * Scene API: update(view, from?) · complete(final, instant?) · destroy()
 *   view = sceneView + { total, sky }; el = the strip under the ring (the man stands there);
 *   bg = full-screen layer behind the UI.
 */

import { t } from '../i18n/index.js';

const NS = 'http://www.w3.org/2000/svg';
const PILE_MAX = 100;
const MAX_BEND = 36; // a young man bent by the load, not by age
const MAX_STARS = 5;
const MAX_FALLING = 6;
// Words on the way, as in the video: [part of the session reached, text]. 0 = the first tasbih.
const CAPTIONS = [[0, 'way.stone'], [0.5, 'way.backStraight'], [0.75, 'way.lookUp'], [0.9, 'way.littleLeft']];
const SIL = '#15111f'; // the man and the mosque: dark against the sky
const RIM = '#f3e4c6'; // thin light edge around him
// His colours, which come out little by little as the stones fall (--reveal, 0 … 1).
const SKIN = '#d7a37e';
const SKIN_D = '#c08b68';
const THOBE = '#efe8da';
// A good-looking young Iraqi man: neat black hair with a little lift at the front, short sideburns,
// a light groomed beard and moustache (soft, not a heavy black beard), a real jaw and chin, strong brows.
const HAIR_C = '#1b1410';
const HAIR = 'M-5.4 -88.9C-7.1 -91.5 -6.9 -96.4 -3.2 -98.5C0.2 -100.4 5.6 -100.2 8 -97.9C8.9 -97.1 8.8 -96.1 8.2 -95.5'
  + 'C6.6 -96.4 4.4 -96.6 2.6 -96.1C1.1 -95.7 0.4 -94.6 0.5 -93.2L0.6 -90.6L-0.3 -90.6'
  + 'C-0.9 -92.6 -2.6 -93.4 -3.7 -92.6C-4.6 -91.8 -4.8 -90.2 -5.4 -88.9Z';
const CHIN = 'M2.4 -86.3C4.6 -84.8 7.5 -85 8.6 -87.5C8.9 -88.4 8.4 -89.3 7.5 -89.5L3 -88.2Z';
const BEARD = 'M0.4 -90.4C0.6 -87.6 2.4 -85.2 5.2 -84.9C7 -84.8 8.3 -85.8 8.7 -87.6'
  + 'C7.8 -87.3 7 -87.4 6.2 -87.9C5.2 -87.5 4 -87.6 3.2 -88.3C2.2 -88.9 1.6 -89.8 1.5 -90.7Z';

// Sky, sea and river colours: night → purple → golden sunrise → morning.
const SKY = [
  ['#070b1f', '#141b44', '#27295a'],
  ['#1d1640', '#4b2f6e', '#9a4f86'],
  ['#3b3f7f', '#c4677a', '#f4b36a'],
  ['#5f9fd6', '#a9cbe6', '#f9dca4'],
];
const SEA = [
  ['#1a2150', '#080b1e'],
  ['#4a356f', '#191533'],
  ['#d8906a', '#3a2a4c'],
  ['#9cc7e4', '#3a6b92'],
];
const RIVER = [
  ['#18204c', '#0a0d24'],
  ['#3d2c62', '#17122e'],
  ['#8a5a74', '#3a2645'],
  ['#6fa6cf', '#2f5a80'],
];

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x) => Math.max(0, Math.min(1, x));

function grad(id, stops, vertical = true) {
  const s = stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('');
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${s}</linearGradient>`;
}

/** A rough stone outline around 0,0 with radius about 1. */
function stoneShape(r, cx = 0, cy = 0, rad = 1) {
  const n = 6 + Math.floor(r() * 2);
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + r() * 0.4;
    const rr = rad * (0.8 + r() * 0.3);
    pts.push(`${(cx + Math.cos(a) * rr * 1.12).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

const STONE_COLORS = ['#4b4452', '#57505e', '#3f3946', '#625a69', '#4f4757', '#6a6270'];

/** Up to 100 stones heaped on the tray (torso coordinates), inner ones first. */
function stonePile() {
  const r = rng(11);
  const cx = -23;
  const base = -86;
  const hw = 25;
  const d = 3.9;
  let height = 24;
  let spots = [];
  while (spots.length < PILE_MAX) {
    spots = [];
    for (let row = 0; ; row++) {
      const y = base - row * d * 0.87;
      const t = (base - y) / height;
      if (t > 1) break;
      const half = hw * Math.sqrt(1 - t * t);
      for (let x = cx - hw + (row % 2 ? d / 2 : 0); x <= cx + hw; x += d) {
        if (Math.abs(x - cx) > half - d * 0.25) continue;
        spots.push({ x, y, score: ((x - cx) / hw) ** 2 + ((base - y) / height) ** 2 });
      }
    }
    height += 2;
  }
  spots.sort((a, b) => a.score - b.score);
  return spots.slice(0, PILE_MAX).map((s) => ({
    d: stoneShape(r, s.x + (r() - 0.5) * 0.8, s.y + (r() - 0.5) * 0.7, 1.85 + r() * 0.4),
    fill: STONE_COLORS[Math.floor(r() * STONE_COLORS.length)],
  }));
}

/** The wide wooden tray on his back. */
const TRAY = `
  <path d="M-52 -86H5C3 -77-3 -71-12 -70H-37C-46 -71-51 -77-52 -86Z" fill="url(#bbTray)" stroke="#3b2715" stroke-width=".9"/>
  <path d="M-48.5 -80.5H1.5M-44 -75H-2.5" stroke="#5f4126" stroke-width=".6" opacity=".7" fill="none"/>
  <path d="M-53 -86.5H6" stroke="#3b2715" stroke-width="2.2" stroke-linecap="round"/>`;

/** The man, feet at 0,0, about 100 units tall, facing right (toward the mosque). */
function manMarkup(stones) {
  const rim = `stroke="${RIM}" stroke-opacity=".5" stroke-width=".7" stroke-linejoin="round"`;
  const leg = (cls, x) => `<g transform="translate(0 -30)"><g class="bb-leg ${cls}"><g transform="translate(0 30)">
      <path d="M${x} -18L${x} -3" stroke="${SIL}" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M${x - 2.5} -3.4h6.5c2.4 0 3.6 1.4 3.6 2.9H${x - 2.5}z" fill="${SIL}" ${rim}/>
      <g class="bb-d"><path d="M${x} -17L${x} -3.5" stroke="${SKIN_D}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M${x - 2.5} -3.4h6.5c2.4 0 3.6 1.4 3.6 2.9H${x - 2.5}z" fill="#5b3b24"/></g></g></g></g>`;
  const arm = (d, w, color, cls = '') => `<path${cls ? ` class="${cls}"` : ''} d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const hand = (cx, cy, rx, ry, rot) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${SIL}" ${rim} transform="rotate(${rot} ${cx} ${cy})"/>
          <ellipse class="bb-d" cx="${cx}" cy="${cy}" rx="${rx - 0.3}" ry="${ry - 0.3}" fill="${SKIN}" transform="rotate(${rot} ${cx} ${cy})"/>`;
  return `
  <g class="bb-walker">
    <ellipse class="bb-halo" cx="0" cy="-52" rx="50" ry="66" fill="url(#bbHalo)"/>
    <ellipse cx="2" cy="0" rx="23" ry="3" fill="#000" opacity=".4"/>
    <g class="bb-bob">
      ${leg('bb-leg-back', -1)}
      ${leg('bb-leg-front', 1.5)}
      <g transform="translate(0 -51)"><g class="bb-skirt"><g transform="translate(0 51)">
        <path d="M-8.5 -51L8.5 -51L12.5 -11Q0 -8.5 -12.5 -11Z" fill="${SIL}" ${rim}/>
        <g class="bb-d"><path d="M-8.2 -51L8.2 -51L12.1 -11.3Q0 -8.9 -12.1 -11.3Z" fill="url(#bbThobe)"/>
          <path d="M-9.5 -14Q0 -12 9.5 -14" stroke="#cfc3ab" stroke-width=".8" fill="none"/></g>
      </g></g></g>
      <circle cx="0" cy="-51" r="8.4" fill="${SIL}"/>
      <circle class="bb-d" cx="0" cy="-51" r="8.1" fill="${THOBE}"/>
      <g transform="translate(0 -51)"><g class="bb-torso"><g transform="translate(0 51)">
        <g transform="translate(-7 -73)"><g class="bb-tray-tilt"><g transform="translate(7 73)">
        <g class="bb-back-basket">
          <g class="bb-stones">${stones.map((s) => `<path class="bb-stone" d="${s.d}" fill="${s.fill}" stroke="#211c27" stroke-width=".5" stroke-linejoin="round"/>`).join('')}</g>
          ${TRAY}
          <text class="bb-label" x="-23.5" y="-75.6" text-anchor="middle" font-family="Amiri, serif" font-weight="700" font-size="8.4" fill="#fffaf0">الذنوب</text>
        </g>
        </g></g></g>
        <path class="bb-strap" d="M0 -86L9.5 -73" stroke="#eadabb" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>
        <path d="M-8.5 -51L8.5 -51L8.2 -79Q1.5 -86.5 -7.8 -80.5Z" fill="${SIL}" ${rim}/>
        <g class="bb-d"><path d="M-8.2 -51L8.2 -51L7.9 -78.8Q1.5 -86 -7.5 -80.3Z" fill="url(#bbThobe)"/>
          <path d="M6.2 -80.5L6.6 -62" stroke="#cfc3ab" stroke-width=".7" fill="none"/>
          <path d="M-8.2 -52H8.2" stroke="#8a6a45" stroke-width="1.6"/></g>
        <g class="bb-head">
          <path d="M-1.4 -86h4.4v4h-4.4z" fill="${SIL}"/>
          <circle cx="1.6" cy="-91.5" r="7.2" fill="${SIL}" ${rim}/>
          <path d="${CHIN}" fill="${SIL}"/>
          <path d="${HAIR}" fill="#1b1526"/>
          <g class="bb-d">
            <path d="M-1.1 -86.5h3.8v4h-3.8z" fill="${SKIN_D}"/>
            <circle cx="1.6" cy="-91.5" r="6.9" fill="${SKIN}"/>
            <path d="${CHIN}" fill="${SKIN}"/>
            <ellipse cx="-1.3" cy="-91" rx="1.3" ry="1.9" fill="${SKIN_D}"/>
            <path d="${BEARD}" fill="${HAIR_C}" opacity=".42"/>
            <path d="M5.6 -88.75c1.1.25 2.2.2 3.1-.15" stroke="${HAIR_C}" stroke-width=".6" stroke-linecap="round" fill="none" opacity=".75"/>
            <path d="M6.3 -87.6q.85 .45 1.7 0" stroke="#8c4f3e" stroke-width=".4" stroke-linecap="round" fill="none"/>
            <ellipse cx="5.9" cy="-92.1" rx=".72" ry=".9" fill="#1f140d"/>
            <circle cx="6.15" cy="-92.4" r=".22" fill="#fff8ec"/>
            <path d="M4.4 -93.9q1.6 -.9 3.2 -.1" stroke="${HAIR_C}" stroke-width=".85" stroke-linecap="round" fill="none"/>
            <path d="M8.5 -92.6l.9 2.1-.9 .3" stroke="#a8714f" stroke-width=".55" stroke-linejoin="round" fill="none"/>
            <path d="${HAIR}" fill="${HAIR_C}"/>
            <path d="M-3.4 -97.4q3.6 -2.2 9.6 -.8" stroke="#43342b" stroke-width=".45" stroke-linecap="round" fill="none" opacity=".75"/>
          </g>
        </g>
        <g class="bb-arms-pray">
          ${arm('M-1.5 -79L6.5 -67.5L12.5 -77', 5.4, '#0d0a15')}
          ${arm('M-1.5 -79L6.5 -67.5L12.5 -77', 4.4, '#cbbfa8', 'bb-d')}
          ${arm('M1.5 -79L9.5 -66.5L15.5 -76', 6.3, RIM + '80')}
          ${arm('M1.5 -79L9.5 -66.5L15.5 -76', 5.2, SIL)}
          ${arm('M1.5 -79L9.5 -66.5L14.2 -74', 4.4, THOBE, 'bb-d')}
          ${hand(15.8, -78.6, 2.5, 3.5, -24)}
        </g>
        <g class="bb-arm-dua">
          ${arm('M-1.5 -79L7.5 -70L11.5 -82', 5.2, '#0d0a15')}
          ${arm('M-1.5 -79L7.5 -70L11 -80', 4.2, '#cbbfa8', 'bb-d')}
          ${arm('M1 -79L10 -69L14.5 -80', 6.3, RIM + '80')}
          ${arm('M1 -79L10 -69L14.5 -80', 5.2, SIL)}
          ${arm('M1 -79L10 -69L13.6 -78', 4.4, THOBE, 'bb-d')}
          ${hand(14.6, -82.6, 2.3, 3.3, -20)}
          ${hand(11.4, -83.6, 2.2, 3.1, -20)}
        </g>
      </g></g></g>
    </g>
  </g>`;
}

const MOSQUE = `
  <path d="M-150 6C-120 -6 -96 -2 -80 -2H84C104 -3 124 -6 152 6Z"/>
  <path d="M-70 0V-40H-38V-52H38V-40H70V0Z"/>
  <path d="M-40 -52C-44 -80-18 -92 0 -112C18 -92 44 -80 40 -52Z"/>
  <path d="M0 -112V-124" stroke-width="2.2"/>
  <path d="M-3.5 -128a4 4 0 1 0 7 0a3 3 0 1 1 -7 0z"/>
  <path d="M-68 -40C-68 -58-40 -58-40 -40ZM40 -40C40 -58 68 -58 68 -40Z"/>
  <path d="M-97 0V-118H-87V0ZM87 0V-118H97V0Z"/>
  <path d="M-100 -88H-84V-84H-100ZM84 -88H100V-84H84Z"/>
  <path d="M-98 -118L-92 -138L-86 -118ZM86 -118L92 -138L98 -118Z"/>`;

/** The same mosque in colour (white walls, gold dome, green-blue small domes), over the dark one. */
const MOSQUE_COLOR = `
  <path d="M-150 6C-120 -6 -96 -2 -80 -2H84C104 -3 124 -6 152 6Z" fill="#33402f"/>
  <path d="M-70 0V-40H-38V-52H38V-40H70V0Z" fill="#ebe0c9"/>
  <path d="M-70 -40H70M-38 -52H38" stroke="#c9b48c" stroke-width="2"/>
  <path d="M-40 -52C-44 -80-18 -92 0 -112C18 -92 44 -80 40 -52Z" fill="url(#bbDome)"/>
  <path d="M0 -112V-124" stroke="#c99a3e" stroke-width="2.2"/>
  <path d="M-3.5 -128a4 4 0 1 0 7 0a3 3 0 1 1 -7 0z" fill="#f2d27a"/>
  <path d="M-68 -40C-68 -58-40 -58-40 -40ZM40 -40C40 -58 68 -58 68 -40Z" fill="#4f8a80"/>
  <path d="M-97 0V-118H-87V0ZM87 0V-118H97V0Z" fill="#efe5d1"/>
  <path d="M-100 -88H-84V-84H-100ZM84 -88H100V-84H84Z" fill="#bfa478"/>
  <path d="M-98 -118L-92 -138L-86 -118ZM86 -118L92 -138L98 -118Z" fill="#4f8a80"/>`;

/** A white dove flying to the right, wings beating (about 30 units long). */
const DOVE = `
  <path class="bb-wing bb-wing-back" d="M1 -1C-1 -8 -6 -12.5 -12.5 -13.5C-9.5 -8.5 -6.5 -3.5 -3 .5Z" fill="#d8d2c6"/>
  <path d="M-14 -2.2L-8.6 .3L-8.4 2.4L-14.6 4.6L-12.8 1.2Z" fill="#e6e1d6"/>
  <path d="M-9.5 1.2C-6 -2.8 3.5 -4 8 -1.2C9.4 -.2 9.4 2.2 7.6 3.1C2.5 5.4-5.5 5.3-9.5 1.2Z" fill="#f6f3ec"/>
  <path d="M-6 3.4C-1 4.6 4 4.2 7.2 2.6" stroke="#d6d0c3" stroke-width=".7" fill="none"/>
  <circle cx="8.6" cy="-2.3" r="2.7" fill="#f8f5ef"/>
  <path d="M11 -2.7l2.5 .8-2.5 .7z" fill="#e0a24a"/>
  <circle cx="9.4" cy="-2.8" r=".5" fill="#2a2433"/>
  <path class="bb-wing" d="M1.5 -1C.5 -10.5 -4 -15.5 -10.5 -17.5C-7.5 -11.5 -5.5 -5.5 -2 .8Z" fill="#fdfbf7" stroke="#d3ccbf" stroke-width=".4"/>
  <path class="bb-wing" d="M-1.5 -6.5C-3.5 -9.5 -5.5 -11.5 -8 -13" stroke="#e2dccf" stroke-width=".6" fill="none"/>`;

const WINDOWS = [-56, -26, -8, 8, 26, 56]
  .map((x) => `<path d="M${x - 3.5} -6V-20a3.5 3.5 0 0 1 7 0V-6Z"/>`)
  .join('') + '<path d="M-6 0V-24a6 6 0 0 1 12 0V0Z"/>';

export function createBurden(el, bg) {
  const stones = stonePile();
  const r = rng(5);
  el.innerHTML = '<div class="bb-caption" aria-live="polite"></div>';
  bg.innerHTML = `<svg class="bb-svg" xmlns="${NS}" aria-hidden="true">
    <defs>
      ${SKY.map((c, i) => grad(`bbSky${i}`, c)).join('')}
      ${SEA.map((c, i) => grad(`bbSea${i}`, c)).join('')}
      ${RIVER.map((c, i) => grad(`bbRiver${i}`, c)).join('')}
      <radialGradient id="bbSunGlow"><stop offset="0" stop-color="#fff6da" stop-opacity=".85"/><stop offset=".1" stop-color="#ffe6a8" stop-opacity=".6"/><stop offset=".22" stop-color="#ffd18a" stop-opacity=".38"/><stop offset=".38" stop-color="#ffbb78" stop-opacity=".2"/><stop offset=".56" stop-color="#ffa968" stop-opacity=".09"/><stop offset=".78" stop-color="#ff9e5a" stop-opacity=".03"/><stop offset="1" stop-color="#ff9e5a" stop-opacity="0"/></radialGradient>
      <radialGradient id="bbSunHalo"><stop offset="0" stop-color="#fffbe8" stop-opacity=".7"/><stop offset=".45" stop-color="#fff1c8" stop-opacity=".3"/><stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/></radialGradient>
      <radialGradient id="bbSunCore"><stop offset="0" stop-color="#fffdf4"/><stop offset=".6" stop-color="#fff3cc"/><stop offset=".8" stop-color="#ffe8aa" stop-opacity=".9"/><stop offset="1" stop-color="#ffe0a0" stop-opacity="0"/></radialGradient>
      <radialGradient id="bbMoonGlow"><stop offset="0" stop-color="#fff6d6" stop-opacity=".45"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></radialGradient>
      <radialGradient id="bbHalo"><stop offset="0" stop-color="#fff2c2" stop-opacity=".75"/><stop offset="1" stop-color="#fff2c2" stop-opacity="0"/></radialGradient>
      <linearGradient id="bbThobe" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfc4b0"/><stop offset=".45" stop-color="#efe8da"/><stop offset="1" stop-color="#fbf8f1"/></linearGradient>
      <linearGradient id="bbDome" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8792c"/><stop offset=".55" stop-color="#e2b75a"/><stop offset="1" stop-color="#b98a37"/></linearGradient>
      <linearGradient id="bbTray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c0915a"/><stop offset="1" stop-color="#77522f"/></linearGradient>
      <linearGradient id="bbReflect" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".85"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></linearGradient>
    </defs>
    <g class="bb-sky">${SKY.map((_, i) => `<rect class="bb-l" data-l="${i}" fill="url(#bbSky${i})"/>`).join('')}</g>
    <g class="bb-stars">${Array.from({ length: 46 }, () => `<circle cx="${(r() * 100).toFixed(1)}%" cy="${(r() * 62).toFixed(1)}%" r="${(0.5 + r() * 1.1).toFixed(2)}" style="animation-delay:${(-r() * 4).toFixed(2)}s"/>`).join('')}</g>
    <g class="bb-moon"><circle class="bb-moon-glow" r="46" fill="url(#bbMoonGlow)"/><path d="M0 -17A17 17 0 0 1 0 17A9.5 17 0 0 0 0 -17Z" fill="#f8efcf" transform="rotate(-28)"/></g>
    <g class="bb-sun"><ellipse rx="640" ry="440" fill="url(#bbSunGlow)"/><circle r="70" fill="url(#bbSunHalo)"/><circle r="30" fill="url(#bbSunCore)"/></g>
    <g class="bb-sea">${SEA.map((_, i) => `<rect class="bb-l" data-l="${i}" fill="url(#bbSea${i})"/>`).join('')}
      <rect class="bb-reflect" fill="url(#bbReflect)"/>
      <g class="bb-waves"></g></g>
    <g class="bb-mosque"><g fill="${SIL}" stroke="${SIL}">${MOSQUE}</g>
      <g class="bb-d">${MOSQUE_COLOR}<g fill="#6d5a45">${WINDOWS}</g></g>
      <g class="bb-windows" fill="#ffcf7a">${WINDOWS}</g></g>
    <path class="bb-shore" fill="#0d0b17"/>
    <path class="bb-shore-day" fill="#4b3a36"/>
    <g class="bb-ground"></g>
    <g class="bb-man">${manMarkup(stones)}</g>
    <g class="bb-river">${RIVER.map((_, i) => `<rect class="bb-l" data-l="${i}" fill="url(#bbRiver${i})"/>`).join('')}
      <g class="bb-glints"></g>
      <g class="bb-foam"><path class="bb-foam-a"/><path class="bb-foam-b"/></g>
      <g class="bb-splashes"></g></g>
    <g class="bb-drops"></g>
    <g class="bb-birds">${[0, 1, 2, 3, 4]
      .map((i) => `<g class="bb-bird" style="--d:${(i * 1.7).toFixed(1)}s;--y:${(i % 3) * 18}px"><g class="bb-dove" style="--f:${(0.36 + (i % 3) * 0.05).toFixed(2)}s;transform:scale(${(1.1 + (i % 2) * 0.25).toFixed(2)})">${DOVE}</g></g>`)
      .join('')}</g>
  </svg>`;

  const svg = bg.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const parts = {
    skyLayers: [...svg.querySelectorAll('.bb-sky .bb-l')],
    seaLayers: [...svg.querySelectorAll('.bb-sea .bb-l')],
    riverLayers: [...svg.querySelectorAll('.bb-river .bb-l')],
    stars: q('.bb-stars'), moon: q('.bb-moon'), moonGlow: q('.bb-moon-glow'), sun: q('.bb-sun'), mosque: q('.bb-mosque'),
    windows: q('.bb-windows'), reflect: q('.bb-reflect'), waves: q('.bb-waves'),
    shore: q('.bb-shore'), shoreDay: q('.bb-shore-day'), ground: q('.bb-ground'),
    glints: q('.bb-glints'), foamA: q('.bb-foam-a'), foamB: q('.bb-foam-b'), splashes: q('.bb-splashes'), drops: q('.bb-drops'),
    man: q('.bb-man'), walker: q('.bb-walker'), torso: q('.bb-torso'), tray: q('.bb-tray-tilt'), strap: q('.bb-strap'),
    basket: q('.bb-back-basket'), birds: q('.bb-birds'),
    stoneEls: [...svg.querySelectorAll('.bb-stone')],
  };

  const fx = document.getElementById('fx');
  const dr = rng(23);
  // His walk: the speed changes by playback rate (changing the CSS duration made his legs jump on every tap).
  const STEP = 1.25; // a young man's step
  svg.style.setProperty('--step', `${STEP}s`);
  const walkEls = [...svg.querySelectorAll('.bb-leg, .bb-skirt, .bb-bob')];
  let geo = null;
  let current = { fraction: 0, total: 100, sky: 0 };
  let done = false;
  let doneTimer = null;
  // Stones: aimLeft = how many stay once every light on its way has landed; pending = stones a light is going to.
  let aimLeft = -1;
  const pending = new Set();
  let gen = 0; // goes up when the pile is set straight (undo, reset): lights still on their way then hit nothing
  let stars = 0;
  let falling = 0;
  let mosqueX = 0;
  let lastFraction = null;
  let captionTimer = null;
  const caption = el.querySelector('.bb-caption');

  /** A few words under the ring when he reaches a point on the way (sessions with a total only). */
  function captions(view) {
    const before = lastFraction;
    lastFraction = view.fraction;
    if (before === null || view.total == null || view.fraction <= before) return;
    const hit = CAPTIONS.filter(([at]) => (at === 0 ? before === 0 : before < at && view.fraction >= at)).pop();
    if (!hit) return;
    caption.textContent = t(hit[1]);
    caption.classList.add('show');
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => caption.classList.remove('show'), 3400);
  }

  /** Stones on his back: one per tasbih still to go (the pile shows at most 100). */
  function pileOf(view) {
    const n = view.total == null ? 33 : Math.max(1, Math.min(view.total, PILE_MAX));
    const remaining = view.total == null ? Math.round(33 * (1 - view.fraction)) : Math.round(view.total * (1 - view.fraction));
    return { n, left: Math.max(0, Math.min(n, remaining)) };
  }

  function layout() {
    const W = bg.clientWidth;
    const H = bg.clientHeight;
    if (!W || !H) return;
    const b = bg.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    const st = e.top - b.top;
    const sb = e.bottom - b.top;
    const stripH = Math.max(120, sb - st);
    const hy = st + stripH * 0.22; // horizon
    const riverTop = sb - stripH * 0.3; // the river at the front of the screen
    const shoreTop = hy + (riverTop - hy) * 0.42;
    const fy = riverTop - stripH * 0.06; // his feet
    const u = Math.min(W, 480) / 400;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    parts.skyLayers.forEach((l) => { l.setAttribute('width', W); l.setAttribute('height', hy + 2); });
    parts.seaLayers.forEach((l) => { l.setAttribute('y', hy); l.setAttribute('width', W); l.setAttribute('height', H - hy); });
    parts.riverLayers.forEach((l) => { l.setAttribute('y', riverTop); l.setAttribute('width', W); l.setAttribute('height', H - riverTop); });
    parts.reflect.setAttribute('x', -26 * u);
    parts.reflect.setAttribute('width', 52 * u);
    parts.reflect.setAttribute('height', shoreTop - hy);

    // Shore: the dark bank he walks on, between the sea and the river.
    const shore = `M0 ${shoreTop + 6}C${W * 0.3} ${shoreTop - 6} ${W * 0.6} ${shoreTop - 2} ${W} ${shoreTop + 8}V${riverTop + 4}H0Z`;
    parts.shore.setAttribute('d', shore);
    parts.shoreDay.setAttribute('d', shore);

    // Pebbles on the shore slide back under his feet: he walks on the spot.
    const gr = rng(9);
    let peb = '';
    for (let i = 0; i < 26; i++) {
      const x = gr() * W;
      const y = shoreTop + 10 + gr() * (riverTop - shoreTop - 12);
      const s = 0.6 + ((y - shoreTop) / Math.max(1, riverTop - shoreTop)) * 1.6;
      for (const dx of [0, W]) peb += `<ellipse cx="${(x + dx).toFixed(1)}" cy="${y.toFixed(1)}" rx="${(1.6 * s).toFixed(2)}" ry="${(0.7 * s).toFixed(2)}"/>`;
    }
    parts.ground.innerHTML = peb;
    parts.ground.style.setProperty('--gx', `${-W}px`);
    parts.ground.style.animationDuration = `${(W / 26).toFixed(1)}s`;

    // Waves on the far sea.
    const wr = rng(3);
    let waves = '';
    for (let i = 0; i < 12; i++) {
      const y = hy + 5 + wr() * (shoreTop - hy - 8);
      const depth = (y - hy) / Math.max(1, shoreTop - hy);
      const x = wr() * W;
      waves += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}h${(8 + depth * 18).toFixed(1)}" stroke-width="${(0.7 + depth).toFixed(2)}" style="animation-delay:${(-wr() * 6).toFixed(2)}s"/>`;
    }
    parts.waves.innerHTML = waves;

    // The river: a white foam line along its edge and light glints on the water.
    const foam = (y0, amp, phase) => {
      let d = `M${-40} ${y0}`;
      for (let x = -40; x <= W + 40; x += 30) {
        d += `Q${x + 7.5} ${y0 - amp * Math.sin(phase + x / 40)} ${x + 15} ${y0}T${x + 30} ${y0}`;
      }
      return d;
    };
    parts.foamA.setAttribute('d', foam(riverTop + 1, 2.4, 0));
    parts.foamB.setAttribute('d', foam(riverTop + 9, 1.6, 2));
    const gl = rng(4);
    let glints = '';
    for (let i = 0; i < 22; i++) {
      const y = riverTop + 14 + gl() * (H - riverTop - 18);
      const x = gl() * W;
      glints += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}h${(6 + gl() * 16).toFixed(1)}" style="animation-delay:${(-gl() * 5).toFixed(2)}s"/>`;
    }
    parts.glints.innerHTML = glints;

    const k = (stripH * 1.02) / 100;
    const manX = W * 0.25;
    parts.man.setAttribute('transform', `translate(${manX} ${fy}) scale(${k.toFixed(3)})`);
    parts.birds.setAttribute('transform', `translate(0 ${hy - stripH * 0.9}) scale(${u.toFixed(3)})`);
    // Moon on the left (the mosque and the sunrise are on the right).
    geo = { W, H, hy, fy, u, stripH, riverTop, riverBottom: sb, shoreTop, manX, moonX: W * 0.1, moonTop: Math.max(140, st * 0.5) };
    svg.classList.add('bb-still');
    paintMosque(done ? 1 : current.fraction);
    paintSky(done ? 1 : current.sky);
    if (!done) { paintMan(current); paintPile(current); }
    requestAnimationFrame(() => svg.classList.remove('bb-still'));
  }

  /** The mosque comes closer with every tasbih. */
  function paintMosque(fraction) {
    if (!geo) return;
    const far = 0.2 * geo.u;
    const near = 0.86 * geo.u;
    const f = clamp01(fraction);
    // Half steady, half perspective (things grow faster as you get near): every tap shows.
    const t = 0.55 * f + 0.45 * ((far / (1 - f * (1 - far / near)) - far) / (near - far));
    const s = far + (near - far) * t;
    mosqueX = geo.W * (0.84 - 0.1 * t);
    const y = geo.hy + 1 + (geo.shoreTop - geo.hy) * 0.5 * t;
    parts.mosque.style.transform = `translate(${mosqueX.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})`;
    parts.reflect.style.transform = `translate(${mosqueX.toFixed(1)}px, ${geo.hy}px)`;
  }

  /** Sky, sun, moon, sea and river for a light level 0 (night) … 1 (day). */
  function paintSky(level) {
    const t = level * (SKY.length - 1);
    const op = (i) => (i === 0 ? 1 : clamp01(t - (i - 1)));
    parts.skyLayers.forEach((l, i) => { l.style.opacity = op(i); });
    parts.seaLayers.forEach((l, i) => { l.style.opacity = op(i); });
    parts.riverLayers.forEach((l, i) => { l.style.opacity = op(i); });
    parts.stars.style.opacity = clamp01(1 - level * 1.8);
    // Stars that cannot be seen stop twinkling (less drawing every frame).
    svg.classList.toggle('bb-day', level * 1.8 >= 1);
    parts.windows.style.opacity = (clamp01(1 - level * 1.3) * 0.9).toFixed(3);
    parts.reflect.style.opacity = (clamp01((level - 0.45) / 0.4) * 0.8).toFixed(3);
    parts.sun.style.opacity = (0.3 + 0.7 * clamp01(level / 0.55)).toFixed(3);
    parts.moonGlow.style.opacity = clamp01(1 - level * 1.4);
    parts.shoreDay.style.opacity = (clamp01((level - 0.3) / 0.7) * 0.85).toFixed(3);
    if (!geo) return;
    const rise = clamp01((level - 0.4) / 0.6);
    const sunY = geo.hy + 30 * geo.u - rise * (geo.hy * 0.5 + 40 * geo.u);
    parts.sun.style.transform = `translate(${mosqueX.toFixed(1)}px, ${sunY}px)`;
    // The moon goes down slowly and disappears into the sea (it is drawn behind the water).
    const set = clamp01(level / 0.6);
    const moonY = geo.moonTop + set * (geo.hy + 26 - geo.moonTop);
    parts.moon.style.transform = `translate(${geo.moonX}px, ${moonY}px)`;
  }

  /** His walk gets lighter and quicker as the tray empties, without a jump in his step. */
  function walkSpeed(fraction) {
    const rate = STEP / (STEP - 0.5 * clamp01(fraction));
    walkEls.forEach((e) => e.getAnimations?.().forEach((a) => {
      if (Math.abs(a.playbackRate - rate) < 0.001) return;
      if (a.updatePlaybackRate) a.updatePlaybackRate(rate);
      else a.playbackRate = rate;
    }));
  }

  /** The stones on his back as they are now; stones a light is still going to stay until it lands. */
  function paintPile(view) {
    const { n, left } = pileOf(view);
    parts.stoneEls.forEach((s, i) => {
      s.classList.toggle('unused', i >= n);
      s.classList.toggle('gone', i < n && i >= left && !pending.has(i));
    });
    if (!pending.size) aimLeft = left;
  }

  /** Which stone this tap's light goes to (the top one that comes off), and the others that come off with it. */
  function aim(view) {
    const { n, left } = pileOf(view);
    if (aimLeft < 0 || aimLeft > n) aimLeft = n;
    // The pile grew (the session started again): it fills up when this light lands.
    if (left > aimLeft && !pending.size) aimLeft = Math.min(n, left + 1);
    if (left < aimLeft) {
      const idx = [];
      for (let i = aimLeft - 1; i >= left; i--) idx.push(i);
      aimLeft = left;
      idx.forEach((i) => pending.add(i));
      return { idx, keep: false };
    }
    // More than 100 to go: the pile stays full, but a stone still falls from its top on every tap.
    return left > 0 ? { idx: [left - 1], keep: true } : { idx: [], keep: true };
  }

  /** The light reached its stone: that stone (and any that came off with it) falls into the river. */
  function hit(target) {
    target.idx.forEach((i, k) => {
      pending.delete(i);
      if (k < 3) dropStone(parts.stoneEls[i]);
      if (!target.keep) parts.stoneEls[i].classList.add('gone');
    });
  }

  /** His bend and how near the mosque is (the stones: paintPile). */
  function paintMan(view) {
    const bend = MAX_BEND * Math.pow(1 - view.fraction, 0.85);
    parts.torso.style.transform = `rotate(${bend.toFixed(2)}deg)`;
    // Near the end the birds come out, as in the video.
    svg.classList.toggle('bb-near', view.fraction >= 0.8);
    // The tray stays almost level on his back however much he bends.
    const tilt = -bend * 0.82;
    parts.tray.style.transform = `rotate(${tilt.toFixed(2)}deg)`;
    // The rope goes from the front end of the tray to his chest.
    const a = (tilt * Math.PI) / 180;
    const ex = -7 + 12 * Math.cos(a) + 13 * Math.sin(a);
    const ey = -73 + 12 * Math.sin(a) - 13 * Math.cos(a);
    parts.strap.setAttribute('d', `M${ex.toFixed(2)} ${ey.toFixed(2)}L9.5 -73`);
    walkSpeed(view.fraction);
    // Every sin that falls off shows more of him and of the mosque: colours, face, clothes.
    svg.style.setProperty('--reveal', (0.05 + 0.95 * clamp01(view.fraction)).toFixed(3));
    paintMosque(view.fraction);
  }

  /** A stone falls from the tray into the river; it looks bigger as it comes toward us. */
  function dropStone(stoneEl) {
    if (!geo || !stoneEl || falling >= MAX_FALLING) return;
    const sr = svg.getBoundingClientRect();
    const box = stoneEl.getBoundingClientRect();
    if (!box.width) return;
    const x0 = box.left + box.width / 2 - sr.left;
    const y0 = box.top + box.height / 2 - sr.top;
    const r0 = Math.max(3.2, box.width / 2);
    const x1 = x0 - 8 + dr() * 30;
    // lands in the part of the river that is not under the bottom bar
    const y1 = geo.riverTop + 14 + dr() * Math.max(4, geo.riverBottom - geo.riverTop - 24);
    const r1 = r0 * 2.3;
    const outer = document.createElementNS(NS, 'g');
    const inner = document.createElementNS(NS, 'g');
    const stone = document.createElementNS(NS, 'path');
    stone.setAttribute('d', stoneShape(dr));
    stone.setAttribute('fill', stoneEl.getAttribute('fill'));
    stone.setAttribute('stroke', '#1d1922');
    stone.setAttribute('stroke-width', String((0.5 / r0).toFixed(3)));
    inner.appendChild(stone);
    outer.appendChild(inner);
    parts.drops.appendChild(outer);
    falling++;
    const dur = 620 + Math.min(380, (y1 - y0) * 0.9);
    outer.animate([{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], { duration: dur, easing: 'linear', fill: 'forwards' });
    const spin = dr() > 0.5 ? 220 : -220;
    const a = inner.animate(
      [
        { transform: `translateY(${y0}px) scale(${r0}) rotate(0deg)` },
        { transform: `translateY(${y0 - 6}px) scale(${r0 * 1.05}) rotate(${spin * 0.1}deg)`, offset: 0.12 },
        { transform: `translateY(${y1}px) scale(${r1}) rotate(${spin}deg)` },
      ],
      { duration: dur, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' },
    );
    let landed = false;
    const end = () => {
      if (landed) return;
      landed = true;
      outer.remove();
      falling--;
      splash(x1, y1, r1);
    };
    a.onfinish = end;
    a.oncancel = end;
  }

  /** Rings on the water and a few drops where the stone went in. */
  function splash(x, y, size) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    const ring = (delay, rx) => {
      const e = document.createElementNS(NS, 'ellipse');
      e.setAttribute('rx', rx);
      e.setAttribute('ry', rx * 0.28);
      e.setAttribute('class', 'bb-ripple');
      g.appendChild(e);
      e.animate([{ transform: 'scale(.15)', opacity: 0.95 }, { transform: 'scale(1)', opacity: 0 }], { duration: 900, delay, easing: 'ease-out', fill: 'both' });
    };
    ring(0, size * 3.2);
    ring(160, size * 4.6);
    for (let i = 0; i < 4; i++) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', (1.2 + size * 0.12).toFixed(2));
      c.setAttribute('class', 'bb-spray');
      g.appendChild(c);
      const dx = (i - 1.5) * size * 0.9;
      const up = size * (2.2 + (i % 2) * 1.2);
      c.animate(
        [
          { transform: 'translate(0px, 0px)', opacity: 1 },
          { transform: `translate(${dx * 0.6}px, ${-up}px)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, 0px)`, opacity: 0 },
        ],
        { duration: 620, easing: 'ease-out', fill: 'forwards' },
      );
    }
    parts.splashes.appendChild(g);
    setTimeout(() => g.remove(), 1200);
  }

  function basketPoint() {
    const box = parts.basket.getBoundingClientRect();
    return { x: box.left + box.width * 0.45, y: box.top + box.height * 0.3 };
  }

  /** The middle of a stone on screen (the tray when there is none). */
  function stonePoint(stoneEl) {
    const box = stoneEl?.getBoundingClientRect();
    if (!box || !box.width) return basketPoint();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }

  function flash(at) {
    const f = document.createElement('div');
    f.className = 'bb-flash';
    f.style.cssText = `left:${at.x}px;top:${at.y}px`;
    fx.appendChild(f);
    f.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 600, easing: 'ease-out' }).onfinish = () => f.remove();
  }

  /** A light goes from the bead to the stone it will knock off, then calls onLand. */
  function fallingLight(from, stoneEl, onLand) {
    if (!from || !fx || stars >= MAX_STARS) { onLand(); return; }
    const to = stonePoint(stoneEl);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const s = document.createElement('div');
    s.className = 'bb-star';
    fx.appendChild(s);
    stars++;
    const dur = 420 + Math.min(300, Math.hypot(dx, dy) * 0.6);
    const a = s.animate(
      [
        { transform: `translate(${from.x}px, ${from.y}px) rotate(${angle}deg) scaleX(.3)`, opacity: 0 },
        { transform: `translate(${from.x + dx * 0.1}px, ${from.y + dy * 0.1}px) rotate(${angle}deg) scaleX(1)`, opacity: 1, offset: 0.15 },
        { transform: `translate(${to.x}px, ${to.y}px) rotate(${angle}deg) scaleX(.6)`, opacity: 1 },
      ],
      { duration: dur, easing: 'cubic-bezier(.45,0,.9,.6)', fill: 'forwards' },
    );
    let landed = false;
    const end = () => {
      if (landed) return;
      landed = true;
      s.remove();
      stars--;
      // He kept walking while the light flew: the flash is where the stone is now.
      flash(stoneEl ? stonePoint(stoneEl) : to);
      onLand();
    };
    a.onfinish = end;
    a.oncancel = end;
  }

  /** Finished: upright beside the mosque, the tray gone, hands raised in dua, birds. */
  function setDone(on) {
    if (on === done) return;
    done = on;
    svg.classList.toggle('bb-done', on);
    if (on) {
      parts.torso.style.transform = 'rotate(0deg)';
      parts.tray.style.transform = 'rotate(0deg)';
      svg.style.setProperty('--reveal', '1');
      paintMosque(1);
      // Finished: full daylight (not the night of the new round the count went back to).
      paintSky(1);
    }
  }

  const ro = new ResizeObserver(layout);
  ro.observe(bg);
  ro.observe(el);
  layout();

  /** Back to the start of the way at once (reset, undo): no light in flight knocks anything off. */
  function straighten(view) {
    gen++;
    pending.clear();
    aimLeft = -1;
    if (view.fraction < 1) {
      clearTimeout(doneTimer);
      setDone(false);
    }
    if (!done) { paintMan(view); paintPile(view); }
    paintSky(view.sky);
  }

  return {
    update(view, from) {
      current = view;
      if (from) captions(view);
      else lastFraction = view.fraction;
      // Finished and the count is back at 0 (the card put away, the screen opened again): it stays finished
      // until a tasbih, «ابدأ من جديد» or «تصفير» (reset()). Undo or a skip into the round brings the way back.
      if (!from && done && !(view.fraction > 0 && view.fraction < 1)) { paintSky(1); return; }
      if (!from) { straighten(view); return; }
      const target = aim(view);
      const g = gen;
      fallingLight(from, parts.stoneEls[target.idx[0]], () => {
        if (g !== gen) return;
        paintSky(current.sky);
        if (current.fraction < 1) {
          clearTimeout(doneTimer);
          setDone(false);
        }
        if (done) return;
        hit(target);
        paintMan(current);
        paintPile(current);
      });
    },
    complete(final, instant = false) {
      if (!final) return;
      clearTimeout(doneTimer);
      if (instant) setDone(true);
      else doneTimer = setTimeout(() => setDone(true), 900);
    },
    reset() {
      caption.classList.remove('show');
      straighten({ ...current, fraction: 0, sky: 0 });
    },
    destroy() {
      clearTimeout(doneTimer);
      clearTimeout(captionTimer);
      ro.disconnect();
      el.innerHTML = '';
      bg.innerHTML = '';
    },
  };
}
