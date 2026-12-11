import { createGarden } from './garden.js';
import { createBurden } from './burden.js';
import { createSea } from './sea.js';
import { createZahra } from './zahra.js';
import { createHeart } from './heart.js';
import { createJar, createVase } from './vessel.js';
import { createGrave } from './grave.js';
import { createGate } from './gate.js';
import { createSpring, createThirst } from './oasis.js';
import { createSirat } from './sirat.js';
import { wayWords, useEnd } from './common.js';
import { t } from '../i18n/index.js';

/** «المشاهد الحية» off: nothing drawn, only the words on the way and the end card. */
function createPlain(el) {
  el.innerHTML = '<div class="pl-strip"></div>';
  const words = wayWords(el.firstElementChild);
  return {
    update(view, from) { words.update(view, !!from); },
    complete(final, instant = false) { if (final) words.end(instant); },
    reset() { words.reset(); },
    destroy() { words.destroy(); el.innerHTML = ''; },
  };
}

export const SCENES = {
  garden: { name: 'الأرض والأشجار', create: createGarden },
  burden: { name: 'الرجل وحمل الذنوب', create: createBurden, dark: true },
  sea: { name: 'زبد البحر', create: createSea, dark: true },
  zahra: { name: 'ليلة النجوم', create: createZahra, dark: true, ring: 'shapes' },
  heart: { name: 'جلاء القلب', create: createHeart, dark: true },
  jar: { name: 'جرّة اللؤلؤ', create: createJar, dark: true },
  vase: { name: 'جرّة الماء', create: createVase, dark: true },
  grave: { name: 'نور القبر', create: createGrave, dark: true },
  gate: { name: 'طريق الجنة', create: createGate },
  // ground: the scene has its own ground and water (no pond under the raining cloud)
  spring: { name: 'من النار إلى النبع', create: createSpring, dark: true, ground: true },
  thirst: { name: 'الأرض العطشى', create: createThirst, ground: true },
  sirat: { name: 'على الصراط', create: createSirat, dark: true, ground: true },
};

/** A scene's name in the app's language. */
export const sceneName = (id) => t(`scene.${SCENES[id] ? id : 'garden'}`);

/**
 * el = the strip under the ring; bg = the full-screen layer behind the counter («الرجل», «زبد البحر»).
 * opts.pond: a pond lies in the middle of the ground (under the raining cloud): keep it clear.
 */
export function createScene(id, el, bg, opts = {}) {
  useEnd(opts.end);
  if (id === 'plain') return createPlain(el, bg, opts);
  return (SCENES[id] || SCENES.garden).create(el, bg, opts);
}

const tree = (x, y, s) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V-14" stroke="#6b5a48" stroke-width="2"/><circle cx="-5" cy="-16" r="6" fill="#748b68"/><circle cx="5" cy="-17" r="6" fill="#6f8664"/><circle cx="0" cy="-22" r="7" fill="#7e9472"/></g>`;

export const THUMBS = {
  garden: `<svg viewBox="0 0 160 90" aria-hidden="true"><rect width="160" height="90" fill="#f3eee3"/>
    <path d="M0 40Q80 32 160 40V90H0z" fill="#e6dcc6"/>
    ${tree(30, 62, 0.9)}${tree(70, 52, 0.7)}${tree(112, 70, 1.1)}${tree(140, 50, 0.6)}
    <path d="M52 78v-6M50 74c-2 0-3-2-3-3 2 0 3 1 3 3zM54 72c2 0 3-2 3-3-2 0-3 1-3 3z" stroke="#7e9472" stroke-width="1.2" fill="#7e9472"/>
    <path d="M84 82c-3-5 0-10 5-10 2-4 8-5 10-1 4 0 7 4 5 8z" fill="#6f8a63"/><circle cx="90" cy="74" r="2.6" fill="#c0392b"/><circle cx="97" cy="72" r="2.6" fill="#c0392b"/><circle cx="101" cy="77" r="2.4" fill="#e58aa0"/>
    <path d="M128 84V74" stroke="#6f8a63" stroke-width="1.2"/><path d="M126 74c0-2.5 1-4 2-4.5 1 .5 2 2 2 4.5z" fill="#e9c46a"/></svg>`,
  burden: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><linearGradient id="thSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141b44"/><stop offset=".6" stop-color="#4b2f6e"/><stop offset="1" stop-color="#f4b36a"/></linearGradient>
    <linearGradient id="thSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a356f"/><stop offset="1" stop-color="#191533"/></linearGradient></defs>
    <rect width="160" height="56" fill="url(#thSky)"/><rect y="56" width="160" height="34" fill="url(#thSea)"/>
    <circle cx="128" cy="58" r="12" fill="#ffd27a" opacity=".5"/><circle cx="128" cy="58" r="5.5" fill="#ffe7a6"/>
    <g transform="translate(128 60) scale(.12)" fill="#14102a"><path d="M-70 0V-40H-38V-52H38V-40H70V0Z"/><path d="M-40 -52C-44 -80-18 -92 0 -112C18 -92 44 -80 40 -52Z"/><path d="M-97 0V-118H-87V0ZM87 0V-118H97V0Z"/></g>
    <circle cx="22" cy="18" r="5" fill="#f8efcf"/><circle cx="24.5" cy="16.5" r="4.4" fill="#1a1b48"/>
    <path d="M0 76Q50 70 160 78V90H0z" fill="#0d0b17"/>
    <rect y="83" width="160" height="7" fill="#18204c"/><path d="M0 83.5Q10 81.5 20 83.5T40 83.5T60 83.5T80 83.5T100 83.5T120 83.5T140 83.5T160 83.5" stroke="#eef2ff" stroke-width="1" fill="none"/>
    <g transform="translate(44 79) scale(.42)" fill="#15111f" stroke="#f3e4c6" stroke-opacity=".5" stroke-width=".8">
      <path d="M-8.5 -51L8.5 -51L12.5 -11Q0 -8.5 -12.5 -11Z"/><path d="M-3 -12V-1M3 -12V-1" stroke="#15111f" stroke-width="3.5"/>
      <g transform="translate(0 -51) rotate(38)"><path d="M-8.5 0L8.5 0L8.2 -28Q1.5 -35.5 -7.8 -29.5Z"/><circle cx="1.6" cy="-40.5" r="7.2"/>
      <path d="M1.5 -28L9.5 -15.5L15.5 -25" stroke-width="5" fill="none"/></g>
      <g transform="translate(-2 -66) rotate(-6)"><path d="M-30 -14C-22 -30 6 -30 12 -14Z" fill="#4f4757" stroke="none"/><path d="M-34 -14H14C12 -5 6 0-2 0H-22C-30 0-34-5-34-14Z" fill="#a77b4a" stroke="none"/></g></g></svg>`,
  sea: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><radialGradient id="thNavy" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#1a2b52"/><stop offset="1" stop-color="#081024"/></radialGradient>
    <radialGradient id="thWood" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#e3a866"/><stop offset=".5" stop-color="#a8652e"/><stop offset="1" stop-color="#4a260e"/></radialGradient></defs>
    <rect width="160" height="90" fill="url(#thNavy)"/>
    <circle cx="80" cy="34" r="20" fill="none" stroke="#e9bd5c" stroke-opacity=".4" stroke-width=".6"/><circle cx="80.0" cy="14.0" r="3.1" fill="#e9bd5c"/><circle cx="72.3" cy="15.5" r="3.1" fill="#e9bd5c"/><circle cx="65.9" cy="19.9" r="3.1" fill="#e9bd5c"/><circle cx="61.5" cy="26.3" r="3.1" fill="#e9bd5c"/><circle cx="60.0" cy="34.0" r="3.1" fill="#e9bd5c"/><circle cx="61.5" cy="41.7" r="3.1" fill="#e9bd5c"/><circle cx="65.9" cy="48.1" r="3.1" fill="#e9bd5c"/><circle cx="72.3" cy="52.5" r="3.1" fill="#e9bd5c"/><circle cx="80.0" cy="54.0" r="3.1" fill="#e9bd5c"/><circle cx="87.7" cy="52.5" r="3.1" fill="#2c4479"/><circle cx="94.1" cy="48.1" r="3.1" fill="#2c4479"/><circle cx="98.5" cy="41.7" r="3.1" fill="#2c4479"/><circle cx="100.0" cy="34.0" r="3.1" fill="#2c4479"/><circle cx="98.5" cy="26.3" r="3.1" fill="#2c4479"/><circle cx="94.1" cy="19.9" r="3.1" fill="#2c4479"/><circle cx="87.7" cy="15.5" r="3.1" fill="#2c4479"/>
    <rect y="58" width="160" height="32" fill="#132449"/>
    <path d="M0 58Q6 56 12 58T24 58T36 58T48 58T60 58T72 58T84 58T96 58T108 58T120 58T132 58T144 58T156 58T168 58" stroke="#eef3ff" stroke-width="1.2" fill="none" opacity=".85"/>
    <ellipse cx="79" cy="72" rx="20" ry="14" fill="#ffd27a" opacity=".22"/><circle cx="10" cy="72.0" r="8.5" fill="url(#thWood)"/><circle cx="33" cy="74.4" r="8.5" fill="url(#thWood)"/><circle cx="56" cy="73.3" r="8.5" fill="url(#thWood)"/><circle cx="79" cy="70.3" r="8.5" fill="url(#thWood)"/><circle cx="102" cy="69.8" r="8.5" fill="url(#thWood)"/><circle cx="125" cy="72.5" r="8.5" fill="url(#thWood)"/><circle cx="148" cy="74.5" r="8.5" fill="url(#thWood)"/></svg>`,
  zahra: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><radialGradient id="thZh" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#16295a"/><stop offset="1" stop-color="#060d22"/></radialGradient></defs>
    <rect width="160" height="90" fill="url(#thZh)"/>
    <ellipse cx="80" cy="45" rx="26" ry="34" fill="none" stroke="#d9b65a" stroke-opacity=".5" stroke-width=".7"/>
    ${Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return `<circle cx="${(80 + 26 * Math.sin(a)).toFixed(1)}" cy="${(45 + 34 * Math.cos(a)).toFixed(1)}" r="3" fill="${i < 11 ? '#e9bd5c' : '#2c4479'}"/>`; }).join('')}
    <ellipse cx="80" cy="79" rx="3.4" ry="4.4" fill="#e9bd5c"/><path d="M80 82l-2.4 8h4.8z" fill="#e9bd5c"/>
    <text x="80" y="49" text-anchor="middle" font-size="11" fill="#f1cf7a" font-family="serif">الله أكبر</text></svg>`,
  heart: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><radialGradient id="thHt" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#5a1022"/><stop offset="1" stop-color="#1a040b"/></radialGradient>
    <radialGradient id="thHr" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#ff6a7c"/><stop offset=".5" stop-color="#cf2140"/><stop offset="1" stop-color="#6c0a1c"/></radialGradient></defs>
    <rect width="160" height="90" fill="url(#thHt)"/><circle cx="80" cy="46" r="34" fill="#ff9f8f" opacity=".15"/>
    <path d="M80 76C62 63 50 52 50 38C50 29 57 22 65 22C71 22 76 25 80 31C84 25 89 22 95 22C103 22 110 29 110 38C110 52 98 63 80 76Z" fill="url(#thHr)"/>
    <path d="M80 76C62 63 50 52 50 38C50 29 57 22 65 22C71 22 76 25 80 31Z" fill="#160a0d" opacity=".6"/>
    <circle cx="66" cy="44" r="3" fill="#0b0507" opacity=".7"/><circle cx="72" cy="56" r="2.2" fill="#0b0507" opacity=".7"/><circle cx="60" cy="36" r="2" fill="#0b0507" opacity=".7"/>
    <ellipse cx="80" cy="12" rx="2.4" ry="3.4" fill="#ffe7a6"/></svg>`,
  jar: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><radialGradient id="thJr" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#5a1020"/><stop offset="1" stop-color="#1a030a"/></radialGradient></defs>
    <rect width="160" height="90" fill="url(#thJr)"/>
    <g transform="translate(56 8) scale(.48)"><path d="M30 24C30 36 6 46 6 86C6 126 30 148 60 148C90 148 114 126 114 86C114 46 90 36 90 24Z" fill="rgba(255,240,225,.08)" stroke="rgba(255,226,196,.6)" stroke-width="2"/>
    ${Array.from({ length: 30 }, (_, i) => { const row = Math.floor(i / 6); const col = i % 6; return `<circle cx="${28 + col * 13 + (row % 2) * 6}" cy="${138 - row * 11}" r="6" fill="#f3e6c6"/>`; }).join('')}
    <ellipse cx="60" cy="23" rx="31" ry="5" fill="none" stroke="#e9c46a" stroke-width="4"/></g>
    <circle cx="80" cy="4" r="3" fill="#f6ecd2"/></svg>`,
  vase: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><linearGradient id="thVs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070c26"/><stop offset=".7" stop-color="#2a2140"/><stop offset="1" stop-color="#4a3428"/></linearGradient>
    <linearGradient id="thWt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe0ff"/><stop offset="1" stop-color="#1a63c4"/></linearGradient></defs>
    <rect width="160" height="90" fill="url(#thVs)"/>
    <g transform="translate(134 14) rotate(-18)"><ellipse rx="11" ry="2.8" fill="none" stroke="#f1cf8a" stroke-width=".9"/><circle r="5" fill="#d79a4a"/></g><circle cx="22" cy="20" r="3" fill="#3f7fd6"/>
    <path d="M0 66C40 56 90 72 160 60V90H0Z" fill="#3b2618"/><path d="M0 80C50 72 110 86 160 76V90H0Z" fill="#57381f"/>
    <g transform="translate(56 18) scale(.5)"><path d="M40 6H60V12C60 18 56 20 56 26C56 32 84 40 88 68C92 98 74 122 50 126C26 122 8 98 12 68C16 40 44 32 44 26C44 20 40 18 40 12Z" fill="rgba(220,240,255,.1)" stroke="#cfe6ff" stroke-width="2"/>
    <path d="M13 76Q30 72 50 76T88 76C90 100 74 122 50 126C26 122 10 100 13 76Z" fill="url(#thWt)"/></g></svg>`,
  grave: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><linearGradient id="thGv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03070a"/><stop offset="1" stop-color="#0d2018"/></linearGradient>
    <radialGradient id="thGl"><stop offset="0" stop-color="#fff6d6"/><stop offset=".5" stop-color="#ffd877" stop-opacity=".5"/><stop offset="1" stop-color="#ffd877" stop-opacity="0"/></radialGradient></defs>
    <rect width="160" height="90" fill="url(#thGv)"/>
    <path d="M0 50L8 30L16 50L22 22L30 50L120 50L128 26L136 50L142 32L150 50L160 50V90H0Z" fill="#0b1b13"/>
    <path d="M66 -4H94L104 62H56Z" fill="#fff3c4" opacity=".18"/>
    <rect y="50" width="160" height="40" fill="#24180f"/><path d="M0 50H160" stroke="#1d3a24" stroke-width="2"/>
    <ellipse cx="80" cy="72" rx="36" ry="14" fill="url(#thGl)"/><rect x="62" y="67" width="36" height="9" rx="4.5" fill="#efe9d8"/>
    <path d="M60 50C66 45 94 45 100 50" fill="#33241a"/><rect x="100" y="38" width="6" height="12" rx="3" fill="#59544c"/>
    ${[20, 34, 48, 70, 88, 112, 126, 140].map((x, i) => `<path d="M${x} 50V${44 - (i % 3)}M${x} 50L${x - 3} 46M${x} 50L${x + 3} 46" stroke="#5a9e55" stroke-width="1.2"/>`).join('')}
    <circle cx="44" cy="30" r="1.4" fill="#e9ff9a"/><circle cx="118" cy="22" r="1.4" fill="#e9ff9a"/><circle cx="30" cy="16" r="1.2" fill="#e9ff9a"/></svg>`,
  gate: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><linearGradient id="thGtS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dff1f7"/><stop offset="1" stop-color="#fbf5e3"/></linearGradient></defs>
    <rect width="160" height="90" fill="url(#thGtS)"/><circle cx="80" cy="30" r="26" fill="#fff6c8" opacity=".8"/>
    <rect y="40" width="160" height="50" fill="#a9d495"/><path d="M52 90L76 40H84L108 90Z" fill="#f1e2bd"/>
    <g transform="translate(80 42) scale(.3)"><path d="M-26 0V-58A26 26 0 0 1 26 -58V0Z" fill="#2e8a57"/><path d="M-34 0V-60A34 34 0 0 1 34 -60V0H26V-58A26 26 0 0 0 -26 -58V0Z" fill="#d9b65a"/></g>
    ${[[30, 80, 0.5], [130, 80, 0.5], [50, 58, 0.3], [110, 58, 0.3]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C3 -18 -3 -38 2 -58" stroke="#9a7347" stroke-width="5" fill="none"/><path d="M2 -58C-10 -70 -28 -66 -36 -52C-24 -62 -12 -62 2 -58ZM2 -58C14 -70 32 -66 40 -52C28 -62 16 -62 2 -58ZM2 -58C-8 -76 -20 -80 -30 -76C-18 -74 -8 -68 2 -58ZM2 -58C12 -76 24 -80 34 -76C22 -74 12 -68 2 -58Z" fill="#3f9a52"/></g>`).join('')}
    ${[[62, 84, '#f29bb8'], [98, 84, '#fff0a8'], [68, 70, '#ffffff'], [92, 70, '#e8708e'], [72, 60, '#b9a3f0'], [88, 60, '#ffc27a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${c}"/>`).join('')}</svg>`,
  spring: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><linearGradient id="thSp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160403"/><stop offset=".6" stop-color="#4a1006"/><stop offset="1" stop-color="#c2410f"/></linearGradient>
    <linearGradient id="thSpW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcf8"/><stop offset="1" stop-color="#2b78bf"/></linearGradient></defs>
    <rect width="160" height="44" fill="url(#thSp)"/><rect y="44" width="160" height="46" fill="#2a130b"/>
    <path d="M14 44L44 22L56 14L70 25L88 8L106 24L126 34L150 44Z" fill="#120d0c"/><path d="M88 9L84 22L88 32L83 44" stroke="#ff8a2a" stroke-width="1.6" fill="none"/>
    <g fill="#e9ebee"><ellipse cx="80" cy="8" rx="16" ry="5"/><circle cx="73" cy="5" r="6"/><circle cx="82" cy="2" r="7"/><circle cx="91" cy="6" r="5"/></g>
    <path d="M10 70L30 66L38 74M120 80L136 72L150 76M20 86L44 82M104 58L118 62" stroke="#ff7a1f" stroke-width="1.2" fill="none"/>
    <path d="M84 62C92 72 70 80 62 92" stroke="#4f8a46" stroke-width="6" fill="none"/><path d="M84 62C92 72 70 80 62 92" stroke="#5aa8e0" stroke-width="3" fill="none"/>
    <ellipse cx="80" cy="58" rx="22" ry="6.6" fill="url(#thSpW)" stroke="#8b8580" stroke-width="2.4" stroke-dasharray="3 1.4"/>
    ${[[24, 58], [132, 54], [46, 80], [118, 84]].map(([x, y]) => `<path d="M${x} ${y}c-4 0-4-4-2-7 1 2 2 2 2 0 0-3 2-5 4-6-1 4 2 6 1 9 0 3-2 4-5 4z" fill="#ffb02e"/>`).join('')}</svg>`,
  thirst: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><linearGradient id="thTh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6ee"/><stop offset="1" stop-color="#efe6cc"/></linearGradient>
    <linearGradient id="thThW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcf8"/><stop offset="1" stop-color="#2b78bf"/></linearGradient></defs>
    <rect width="160" height="40" fill="url(#thTh)"/><path d="M0 40Q30 32 60 40T120 40T160 40V90H0Z" fill="#dcb57b"/>
    <path d="M40 90C60 70 140 60 160 70V90Z" fill="#a9d68a"/><path d="M0 90C10 66 60 56 100 62C90 72 40 80 30 90Z" fill="#b5dc95"/>
    <path d="M84 62C90 72 72 80 66 92" stroke="#5aa8e0" stroke-width="3.4" fill="none"/>
    <ellipse cx="80" cy="58" rx="24" ry="7" fill="url(#thThW)" stroke="#f4efe4" stroke-width="3" stroke-dasharray="3.4 1.4"/>
    <g transform="translate(22 52) scale(.36)"><path d="M0 0V-46M0 -28L-16 -50M0 -36L14 -56" stroke="#7a6450" stroke-width="5" fill="none"/><circle cx="-15" cy="-56" r="17" fill="#7fb85a"/><circle cx="15" cy="-58" r="17" fill="#7fb85a"/><circle cx="0" cy="-74" r="19" fill="#8fc766"/><circle cx="-10" cy="-60" r="3.6" fill="#d8433a"/><circle cx="8" cy="-68" r="3.6" fill="#d8433a"/><circle cx="12" cy="-52" r="3.6" fill="#d8433a"/></g>
    <g transform="translate(136 50) scale(.3)"><path d="M0 0V-46M0 -28L-16 -50M0 -36L14 -56M0 -46L-3 -66" stroke="#7a6450" stroke-width="5" fill="none"/></g>
    ${[[40, 76, '#e0394a'], [52, 70, '#fff'], [112, 74, '#f6c945'], [124, 80, '#f06e8c'], [100, 84, '#e0394a'], [30, 84, '#f6c945'], [140, 72, '#fff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2" fill="${c}"/>`).join('')}</svg>`,
  sirat: `<svg viewBox="0 0 160 90" aria-hidden="true">
    <defs><linearGradient id="thSr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0e0c"/><stop offset=".55" stop-color="#121613"/><stop offset=".75" stop-color="#5a1405"/><stop offset="1" stop-color="#ff7a1f"/></linearGradient>
    <radialGradient id="thSrH"><stop offset="0" stop-color="#d8ffe6" stop-opacity=".6"/><stop offset="1" stop-color="#9ef0c0" stop-opacity="0"/></radialGradient></defs>
    <rect width="160" height="90" fill="url(#thSr)"/>
    ${[6, 20, 34, 48, 62, 76, 90, 104, 118, 132, 146].map((x, i) => `<path d="M${x - 7} 90Q${x} ${70 - (i % 3) * 5} ${x + 7} 90Z" fill="#ffb02e" opacity=".85"/>`).join('')}
    <path d="M0 54H30L33 66L28 90H0Z" fill="#141a17"/><path d="M128 54H160V90H124L130 70Z" fill="#1d3a2c"/><path d="M128 54H160" stroke="#6fd39a" stroke-width="1.4"/>
    <path d="M30 54H128" stroke="#e8fff1" stroke-width=".8"/>
    <circle cx="70" cy="42" r="16" fill="url(#thSrH)"/>
    <g stroke="#d6f5e2" stroke-width="2" stroke-linecap="round" fill="none"><path d="M70 37V46M70 46L66 54M70 46L74 54M70 39L66 44M70 39L74 43"/></g><circle cx="70" cy="33.5" r="3" fill="#d6f5e2"/></svg>`,
};
