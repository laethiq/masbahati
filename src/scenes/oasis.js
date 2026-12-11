/**
 * Dead land that comes alive with the dhikr (from the reference video). Every tasbih is a drop from
 * the bead into a pool in the middle of the ground; as the session goes on the water rises, a
 * stream runs out of the pool, green spreads from it and the trees come back.
 *
 *  «من النار إلى النبع» (spring): a land of fire — a red sky, a burning mountain, cracks of lava,
 *      fires on the ground and a pit of lava. The drops put the fires out one by one; the lava pit
 *      becomes a pool of water, the sky turns grey and then calm, and the burnt trees grow leaves.
 *  «الأرض العطشى» (thirst): a hazy, cracked desert with a dry pool ringed with white stones. The
 *      pool fills, the haze goes, the trees get leaves and then red fruit, and flowers fill the meadow.
 *
 * Drawn on the full-screen layer behind the counter; the horizon sits at the top of the strip.
 * Scene API: update(view, from?) · complete(final, instant?) · reset() · destroy()
 */
import { NS, rng, wayWords, fall, stripBox, band } from './common.js';

const BARE = (c) => `<path d="M0 0V-46M0 -28L-16 -50M0 -36L14 -56M0 -46L-3 -66M-16 -50L-24 -58M14 -56L22 -62M-3 -66L-9 -74M-3 -66L4 -76" stroke="${c}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
const CROWN = (a, b, c) => `<g class="oa-crown"><circle cx="-15" cy="-56" r="17" fill="${a}"/><circle cx="15" cy="-58" r="17" fill="${a}"/><circle cx="0" cy="-74" r="19" fill="${b}"/><circle cx="-3" cy="-54" r="15" fill="${b}"/><circle cx="-6" cy="-80" r="7" fill="${c}" opacity=".7"/></g>`;
const FRUIT = `<g class="oa-fruit">${[[-18, -60], [-6, -48], [8, -66], [18, -52], [-2, -80], [12, -78], [-20, -46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#d8433a"/>`).join('')}</g>`;
const TUFT = (c) => `<path class="oa-tuft" d="M0 0L-3.5 -9M0 0L0 -12M0 0L3.5 -9M0 0L-7 -5M0 0L7 -5" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`;
const FLAME = '<g class="oa-fire"><ellipse cx="0" cy="-2" rx="13" ry="5" fill="#ff7a1f" opacity=".35"/><path class="oa-flame" d="M0 0C-8 0 -9 -8 -5 -13C-4 -9 -2 -9 -1 -11C-1 -16 2 -20 6 -23C4 -16 9 -12 8 -6C8 -2 4 0 0 0Z" fill="url(#oaFlame)"/></g>';
const FLOWERS = ['#e0394a', '#f06e8c', '#ffffff', '#f6c945', '#ff8a3d', '#d94f9b'];

const SPRING = {
  key: 'spring',
  seed: 31,
  fire: true,
  words: [[0, 'way.start'], [0.2, 'way.fireOut'], [0.45, 'way.waterRuns'], [0.7, 'way.greening'], [0.9, 'way.90']],
  end: { text: 'فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا • يُرْسِلِ السَّمَاءَ عَلَيْكُم مِّدْرَارًا', ref: 'سورة نوح ١٠–١١', quran: true },
  sky: [['#160403', '#4a1006', '#c2410f'], ['#1c1d20', '#3c3a38', '#77706a'], ['#0c1c2a', '#22424a', '#6f9a86']],
  ground: [['#2a130b', '#140906'], ['#4a4643', '#33302d']],
  green: '#4f8a46',
  bark: '#2b211d',
  crown: ['#4f8f4a', '#5fa055', '#a8dc90'],
  stone: '#8b8580',
  hole: '#2a1a12',
  crack: '#ff7a1f',
  tuft: '#6fae5c',
};

const THIRST = {
  key: 'thirst',
  seed: 41,
  fire: false,
  words: [[0, 'way.start'], [0.2, 'way.watered'], [0.45, 'way.treesGreen'], [0.7, 'way.fruit'], [0.9, 'way.90']],
  end: { text: 'وَيُمْدِدْكُم بِأَمْوَالٍ وَبَنِينَ وَيَجْعَل لَّكُمْ جَنَّاتٍ وَيَجْعَل لَّكُمْ أَنْهَارًا', ref: 'سورة نوح ١٢', quran: true },
  sky: [['#ead7b2', '#ecd6aa', '#e9cfa0'], null, ['#bfe0ee', '#dcebe6', '#f2ecd8']],
  ground: [['#e3c590', '#d3a96d'], null],
  green: '#9fd07c',
  bark: '#7a6450',
  crown: ['#7fb85a', '#8fc766', '#d4f0b0'],
  stone: '#f4efe4',
  hole: '#6b4a2c',
  crack: '#a9824f',
  tuft: '#6aa64d',
};

const grad = (id, [a, b, c]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const grad2 = (id, [a, b]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

function createOasis(el, bg, C) {
  const fire = C.fire;
  bg.innerHTML = `<div class="oa oa-${C.key}">
    <svg class="oa-svg" xmlns="${NS}" aria-hidden="true">
      <defs>
        ${grad('oaSky0', C.sky[0])}${C.sky[1] ? grad('oaSky1', C.sky[1]) : ''}${grad('oaSky2', C.sky[2])}
        ${grad2('oaGround0', C.ground[0])}${C.ground[1] ? grad2('oaGround1', C.ground[1]) : ''}
        <clipPath id="oaGroundClip"><rect class="oa-clip"/></clipPath>
        <linearGradient id="oaPeakGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fire ? '#3f7a4a' : '#9ccf7a'}"/><stop offset="1" stop-color="${fire ? '#2c5a37' : '#86bd66'}"/></linearGradient>
        <radialGradient id="oaGreen"><stop offset="0" stop-color="${C.green}" stop-opacity=".95"/><stop offset=".72" stop-color="${C.green}" stop-opacity=".85"/><stop offset="1" stop-color="${C.green}" stop-opacity="0"/></radialGradient>
        <linearGradient id="oaWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcf8"/><stop offset="1" stop-color="#2b78bf"/></linearGradient>
        <radialGradient id="oaLava" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fff0a0"/><stop offset=".45" stop-color="#ffb02e"/><stop offset="1" stop-color="#d9410f"/></radialGradient>
        <linearGradient id="oaFlame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff5a14"/><stop offset=".55" stop-color="#ffb02e"/><stop offset="1" stop-color="#fff2b0"/></linearGradient>
        <linearGradient id="oaRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe2" stop-opacity=".0"/><stop offset=".35" stop-color="#fffbe2" stop-opacity=".55"/><stop offset="1" stop-color="#fffbe2" stop-opacity="0"/></linearGradient>
      </defs>
      ${C.sky[1] ? '<rect class="oa-sky1" fill="url(#oaSky1)"/>' : ''}
      <rect class="oa-sky0 oa-fade" fill="url(#oaSky0)"/>
      <rect class="oa-sky2 oa-fade" fill="url(#oaSky2)"/>
      <g class="oa-far"></g>
      <rect class="oa-ground0" fill="url(#oaGround0)"/>
      ${C.ground[1] ? '<rect class="oa-ground1 oa-fade" fill="url(#oaGround1)"/>' : ''}
      <g class="oa-cracks oa-fade" stroke="${C.crack}" fill="none" stroke-linecap="round"></g>
      <g clip-path="url(#oaGroundClip)"><ellipse class="oa-green" fill="url(#oaGreen)"/></g>
      <g class="oa-river"><path class="oa-bank" stroke="${C.green}" stroke-width="13" fill="none" stroke-linecap="round" pathLength="1"/>
        <path class="oa-stream" stroke="#5aa8e0" stroke-width="6" fill="none" stroke-linecap="round" pathLength="1"/></g>
      <g class="oa-things"></g>
      <g class="oa-rays oa-fade"></g>
    </svg>
    ${fire ? '<div class="oa-embers oa-fade"></div>' : '<div class="oa-haze oa-fade"></div><i class="oa-sun oa-fade"></i>'}
  </div>`;
  el.innerHTML = '<div class="oa-strip"></div>';
  const words = wayWords(el.firstElementChild, C.words, C.end);
  const root = bg.firstElementChild;
  const svg = root.querySelector('svg');
  const q = (s) => root.querySelector(s);
  const parts = {
    sky0: q('.oa-sky0'), sky1: q('.oa-sky1'), sky2: q('.oa-sky2'), far: q('.oa-far'), ground0: q('.oa-ground0'), ground1: q('.oa-ground1'),
    cracks: q('.oa-cracks'), green: q('.oa-green'), bank: q('.oa-bank'), stream: q('.oa-stream'), things: q('.oa-things'), rays: q('.oa-rays'),
    embers: q('.oa-embers'), haze: q('.oa-haze'), sun: q('.oa-sun'),
  };
  if (parts.embers) {
    const r = rng(C.seed + 9);
    parts.embers.innerHTML = Array.from({ length: 26 }, () =>
      `<i style="left:${(r() * 100).toFixed(1)}%;bottom:${(r() * 45).toFixed(1)}%;--d:${(-r() * 4).toFixed(2)}s;--t:${(2.6 + r() * 2.4).toFixed(2)}s;--x:${((r() - 0.5) * 40).toFixed(0)}px"></i>`).join('');
  }

  let geo = null; // { W, H, hy, gb, P }
  let L = {}; // what layout drew: lists of things with the fraction at which each changes
  let f = 0;
  let done = false;
  let endTimer = null;

  function layout() {
    const box = stripBox(el, bg);
    if (!box) return;
    const { W, H, top, sh } = box;
    const hy = Math.max(H * 0.42, top - sh * 0.04);
    const gb = Math.min(H, top + sh);
    const gh = gb - hy;
    const P = { x: W / 2, y: hy + gh * 0.42, rx: Math.min(W * 0.2, 74) };
    P.ry = P.rx * 0.3;
    geo = { W, H, hy, gb, P };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const size = (e, x, y, w, h) => { e.setAttribute('x', x); e.setAttribute('y', y); e.setAttribute('width', w); e.setAttribute('height', h); };
    for (const k of ['sky0', 'sky1', 'sky2']) if (parts[k]) size(parts[k], 0, 0, W, hy + 1);
    for (const k of ['ground0', 'ground1']) if (parts[k]) size(parts[k], 0, hy, W, H - hy);
    // the grass stays on the ground: the sky keeps its colour, the hills behind turn green on their own
    size(svg.querySelector('.oa-clip'), 0, hy, W, H - hy);
    const depth = (y) => 0.3 + 0.75 * Math.max(0, (y - hy) / gh);
    const r = rng(C.seed);

    // far: a burning mountain with a cloud over it, or low dunes
    if (fire) {
      // the peaks stand at the sides, low in the middle: the ring is over the middle
      const hm = Math.min(H * 0.12, 100);
      const pk = [[-0.02, 0], [0.05, 0.72], [0.12, 1], [0.2, 0.58], [0.3, 0.24], [0.4, 0.1], [0.5, 0.17], [0.6, 0.1], [0.7, 0.3], [0.79, 0.68], [0.87, 0.94], [0.95, 0.66], [1.02, 0]];
      const d = `M${pk.map(([x, h]) => `${(x * W).toFixed(1)} ${(hy - h * hm).toFixed(1)}`).join('L')}Z`;
      const lava = `M${(0.87 * W).toFixed(1)} ${(hy - hm * 0.94 + 3).toFixed(1)}L${(0.85 * W).toFixed(1)} ${(hy - hm * 0.6).toFixed(1)}L${(0.875 * W).toFixed(1)} ${(hy - hm * 0.35).toFixed(1)}L${(0.86 * W).toFixed(1)} ${hy.toFixed(1)}`;
      const cx = 0.12 * W;
      const cy = hy - hm - 12;
      const cloud = (cls, fill) => `<g class="${cls}" fill="${fill}" transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(.72)"><ellipse cy="6" rx="38" ry="12"/><circle cx="-18" r="14"/><circle cx="2" cy="-8" r="18"/><circle cx="22" cy="1" r="13"/></g>`;
      parts.far.innerHTML = `<path d="${d}" fill="#120d0c"/><path class="oa-calm oa-fade" d="${d}" fill="#26312d"/><path class="oa-hills-green oa-fade" d="${d}" fill="url(#oaPeakGreen)"/>
        <path class="oa-lavafall oa-fade" d="${lava}" stroke="#ff8a2a" stroke-width="3" fill="none" stroke-linejoin="round"/>
        ${cloud('', '#4a4646')}${cloud('oa-white oa-fade', '#f4f6f8')}`;
    } else {
      let d = `M0 ${hy}`;
      for (let x = 0; x <= W + 30; x += 60) d += `Q${x + 30} ${hy - 6 - r() * 14} ${x + 60} ${hy}`;
      parts.far.innerHTML = `<path d="${d}V${hy + 1}H0Z" fill="#e2c38f" opacity=".85"/><path class="oa-hills-green oa-fade" d="${d}V${hy + 1}H0Z" fill="url(#oaPeakGreen)"/>`;
    }

    // cracks in the dead ground
    let cracks = '';
    for (let i = 0; i < 16; i++) {
      let x = r() * W;
      let y = hy + gh * 0.15 + r() * (H - hy - gh * 0.15);
      if (Math.hypot((x - P.x) / (P.rx * 1.4), (y - P.y) / (P.ry * 2)) < 1) continue;
      let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
      for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 50; y += (r() - 0.3) * 16; d += `L${x.toFixed(1)} ${y.toFixed(1)}`; }
      cracks += `<path d="${d}" stroke-width="${(0.6 + depth(y) * (fire ? 1.4 : 0.9)).toFixed(2)}"/>`;
    }
    parts.cracks.innerHTML = cracks;

    // green spreads out from the pool
    parts.green.setAttribute('cx', P.x);
    parts.green.setAttribute('cy', P.y);
    parts.green.setAttribute('rx', (W * 1.15).toFixed(1));
    parts.green.setAttribute('ry', ((H - hy) * 1.25).toFixed(1));

    // the stream: out of the front of the pool, down and to the side
    const x0 = P.x + P.rx * 0.15;
    const y0 = P.y + P.ry * 0.9;
    const river = `M${x0.toFixed(1)} ${y0.toFixed(1)}C${(x0 + W * 0.1).toFixed(1)} ${(y0 + gh * 0.35).toFixed(1)} ${(W * 0.26).toFixed(1)} ${(H - (H - y0) * 0.35).toFixed(1)} ${(W * 0.3).toFixed(1)} ${(H + 12).toFixed(1)}`;
    parts.bank.setAttribute('d', river);
    parts.stream.setAttribute('d', river);
    const nearRiver = (x, y) => { const t = (y - y0) / (H - y0); return t > -0.05 && Math.abs(x - (x0 + (W * 0.3 - x0) * t)) < 26; };
    const inPool = (x, y, k = 1.25) => Math.hypot((x - P.x) / (P.rx * k), (y - P.y) / (P.ry * k * 1.6)) < 1;

    // things on the ground, the far ones first
    const items = [];
    const dist = (x, y) => Math.min(1, Math.hypot((x - P.x) / W, ((y - P.y) / (H - hy)) * 0.8) * 1.6);
    // trees: on the horizon and at the sides
    for (let i = 0; i < 7; i++) {
      const x = W * (0.05 + i * 0.15 + (r() - 0.5) * 0.05);
      if (Math.abs(x - P.x) < P.rx * 0.8) continue;
      const y = hy + 2 + r() * gh * 0.14;
      items.push({ kind: 'tree', x, y, s: depth(y) * 0.42, d: dist(x, y) });
    }
    for (const [fx, fy] of [[0.1, 0.5], [0.9, 0.4], [0.18, 0.95], [0.84, 0.9]]) {
      const x = W * fx;
      const y = hy + gh * fy;
      items.push({ kind: 'tree', x, y, s: depth(y) * 0.62, d: dist(x, y) });
    }
    // fires (spring) or flowers (thirst), and grass
    if (fire) {
      let n = 0;
      for (let tries = 0; n < 12 && tries < 200; tries++) {
        const x = W * (0.06 + r() * 0.88);
        const y = hy + gh * (0.12 + r() * 0.95);
        if (inPool(x, y, 1.5) || nearRiver(x, y)) continue;
        items.push({ kind: 'fire', x, y, s: depth(y) * 0.9, i: n++ });
      }
    } else {
      for (let tries = 0, n = 0; n < 70 && tries < 400; tries++) {
        const x = W * (0.02 + r() * 0.96);
        const y = hy + gh * (0.08 + r() * 1.05);
        if (inPool(x, y) || nearRiver(x, y)) continue;
        n++;
        items.push({ kind: 'flower', x, y, s: depth(y) * 1.1, c: FLOWERS[Math.floor(r() * FLOWERS.length)], d: dist(x, y) });
      }
    }
    for (let tries = 0, n = 0; n < 40 && tries < 300; tries++) {
      const x = W * (0.02 + r() * 0.96);
      const y = hy + gh * (0.06 + r() * 1.05);
      if (inPool(x, y) || nearRiver(x, y)) continue;
      n++;
      items.push({ kind: 'tuft', x, y, s: depth(y) * 1.1, d: dist(x, y) });
    }
    items.push({ kind: 'pool', x: P.x, y: P.y });
    items.sort((a, b) => a.y - b.y);

    const stones = (() => {
      const n = 26;
      let h = '';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        h += `<ellipse cx="${((P.rx + 3) * Math.cos(a)).toFixed(1)}" cy="${((P.ry + 2.2) * Math.sin(a)).toFixed(1)}" rx="${(4.4 + Math.sin(a) * 0.8).toFixed(1)}" ry="${(3 + Math.sin(a) * 0.5).toFixed(1)}" fill="${C.stone}" stroke="rgba(0,0,0,.18)" stroke-width=".6"/>`;
      }
      return h;
    })();
    let html = '';
    for (const t of items) {
      const at = `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)})`;
      if (t.kind === 'pool') {
        html += `<g class="oa-pool" transform="${at}"><ellipse rx="${P.rx}" ry="${P.ry}" fill="${C.hole}"/>
          ${fire ? `<ellipse class="oa-lava oa-fade" rx="${P.rx}" ry="${P.ry}" fill="url(#oaLava)"/>` : ''}
          <ellipse class="oa-water" rx="${P.rx}" ry="${P.ry}" fill="url(#oaWater)"/>
          <ellipse class="oa-shine" cy="${(-P.ry * 0.3).toFixed(1)}" rx="${(P.rx * 0.6).toFixed(1)}" ry="${(P.ry * 0.22).toFixed(1)}" fill="#fff" opacity=".3"/>
          <g class="oa-rings"></g>${stones}
          ${fire ? `<g class="oa-steam oa-fade">${[-0.4, 0, 0.4].map((k, i) => `<ellipse class="oa-puff" style="--d:${(-i * 0.7).toFixed(1)}s" cx="${(k * P.rx).toFixed(1)}" cy="-6" rx="12" ry="8" fill="#e8e8e8"/>`).join('')}</g>` : ''}</g>`;
      } else if (t.kind === 'tree') {
        html += `<g transform="${at} scale(${t.s.toFixed(3)})"><g class="oa-tree">${BARE(C.bark)}${CROWN(...C.crown)}${fire ? '' : FRUIT}</g></g>`;
      } else if (t.kind === 'fire') {
        html += `<g transform="${at} scale(${t.s.toFixed(3)})">${FLAME}</g>`;
      } else if (t.kind === 'flower') {
        html += `<g transform="${at} scale(${t.s.toFixed(3)})"><g class="oa-flower"><circle cy="-2" r="2.6" fill="${t.c}"/><circle cy="-2" r="1" fill="#f5d36a"/></g></g>`;
      } else {
        html += `<g transform="${at} scale(${t.s.toFixed(3)})">${TUFT(C.tuft)}</g>`;
      }
    }
    parts.things.innerHTML = html;
    // when each thing changes: near the pool first
    const of = (kind) => items.filter((t) => t.kind === kind);
    L = {
      water: q('.oa-water'), lava: q('.oa-lava'), steam: q('.oa-steam'), rings: q('.oa-rings'),
      calm: q('.oa-calm'), hills: q('.oa-hills-green'), lavafall: q('.oa-lavafall'), white: q('.oa-white'),
      trees: [...parts.things.querySelectorAll('.oa-tree')].map((e, i) => ({ e, t: of('tree')[i].d })),
      fires: [...parts.things.querySelectorAll('.oa-fire')],
      flowers: [...parts.things.querySelectorAll('.oa-flower')].map((e, i) => ({ e, t: of('flower')[i].d })),
      tufts: [...parts.things.querySelectorAll('.oa-tuft')].map((e, i) => ({ e, t: of('tuft')[i].d })),
    };

    // light coming down at the end
    let rays = '';
    for (let i = 0; i < 5; i++) {
      const x = W * (0.12 + i * 0.19);
      rays += `<path d="M${(x - 10).toFixed(1)} 0H${(x + 10).toFixed(1)}L${(P.x + (x - P.x) * 0.35 + 26).toFixed(1)} ${gb.toFixed(1)}H${(P.x + (x - P.x) * 0.35 - 26).toFixed(1)}Z" fill="url(#oaRay)"/>`;
    }
    parts.rays.innerHTML = rays;
    paint();
  }

  const show = (e, o) => { if (e) e.style.opacity = o.toFixed(3); };

  function paint() {
    if (!geo) return;
    const k = done ? 1 : f;
    if (fire) {
      const burn = 1 - band(k, 0, 0.32);
      show(parts.sky0, burn);
      show(parts.sky2, band(k, 0.5, 1));
      show(parts.ground1, band(k, 0, 0.3));
      show(parts.cracks, burn);
      show(parts.embers, burn);
      show(L.lavafall, burn);
      show(L.calm, band(k, 0.5, 1));
      show(L.white, band(k, 0.05, 0.5));
      show(L.lava, 1 - band(k, 0, 0.15));
      show(L.steam, band(k, 0, 0.04) * (1 - band(k, 0.28, 0.42)));
      L.fires.forEach((e, i) => e.classList.toggle('out', k >= 0.02 + (i / 12) * 0.28));
      L.water.style.opacity = band(k, 0.005, 0.12).toFixed(3);
      L.water.style.transform = `scale(${(0.4 + 0.6 * band(k, 0, 0.35)).toFixed(3)})`;
    } else {
      show(parts.haze, 1 - band(k, 0, 0.7));
      show(parts.sky0, 1);
      show(parts.sky2, band(k, 0.2, 1));
      show(parts.cracks, 1 - band(k, 0.05, 0.5));
      show(parts.sun, 0.45 + 0.55 * k);
      L.water.style.opacity = k > 0 ? '1' : '0';
      L.water.style.transform = `scale(${(0.12 + 0.88 * band(k, 0, 0.3)).toFixed(3)})`;
    }
    const river = band(k, fire ? 0.32 : 0.25, fire ? 0.62 : 0.5);
    parts.bank.style.strokeDashoffset = (1 - river).toFixed(3);
    parts.stream.style.strokeDashoffset = (1 - river).toFixed(3);
    const g = band(k, fire ? 0.42 : 0.12, fire ? 1 : 0.9);
    parts.green.style.transform = `scale(${(0.04 + 0.96 * g).toFixed(3)})`;
    parts.green.style.opacity = g > 0 ? '1' : '0';
    show(L.hills, band(g, 0.35, 1));
    const crown0 = fire ? 0.55 : 0.28;
    for (const t of L.trees) {
      t.e.classList.toggle('on', k >= crown0 + t.t * 0.35);
      t.e.classList.toggle('fruit', !fire && k >= 0.62 + t.t * 0.25);
    }
    for (const t of L.tufts) t.e.classList.toggle('on', k >= (fire ? 0.45 : 0.15) + t.t * 0.5);
    for (const t of L.flowers) t.e.classList.toggle('on', k >= 0.55 + t.t * 0.42);
    show(parts.rays, done ? 1 : 0);
  }

  /** A ring on the water where a drop fell (a puff of steam while the pit still burns). */
  function ring() {
    if (!L.rings) return;
    const e = document.createElementNS(NS, 'ellipse');
    e.setAttribute('class', fire && f < 0.15 ? 'oa-ring hiss' : 'oa-ring');
    e.setAttribute('cx', ((Math.random() * 2 - 1) * geo.P.rx * 0.3).toFixed(1));
    e.setAttribute('rx', '6');
    e.setAttribute('ry', '1.9');
    L.rings.appendChild(e);
    setTimeout(() => e.remove(), 900);
  }

  const ro = new ResizeObserver(layout);
  ro.observe(el);
  ro.observe(bg);
  layout();

  return {
    update(view, from) {
      words.update(view, !!from);
      if (from && view.fraction < 1) { clearTimeout(endTimer); done = false; root.classList.remove('oa-done'); }
      f = Math.max(0, Math.min(1, view.fraction));
      paint();
      if (from && geo) {
        const b = bg.getBoundingClientRect();
        fall(from, { x: b.left + geo.P.x, y: b.top + geo.P.y - 2 }, 'rain-drop', ring);
      }
    },
    /** The session was set back to the start. */
    reset() {
      clearTimeout(endTimer);
      done = false;
      root.classList.remove('oa-done');
      words.reset();
    },
    complete(final, instant = false) {
      if (!final) return;
      words.end(instant);
      const finish = () => { done = true; root.classList.add('oa-done'); paint(); };
      clearTimeout(endTimer);
      if (instant) finish();
      else endTimer = setTimeout(finish, 700);
    },
    destroy() {
      clearTimeout(endTimer);
      ro.disconnect();
      words.destroy();
      el.innerHTML = '';
      bg.innerHTML = '';
    },
  };
}

export const createSpring = (el, bg) => createOasis(el, bg, SPRING);
export const createThirst = (el, bg) => createOasis(el, bg, THIRST);
