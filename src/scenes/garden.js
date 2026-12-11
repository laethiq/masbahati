/**
 * Garden scene (from the reference video): every tap, a little rose bush, tree or flower falls
 * from the bead to its place in the ground and grows there to its full size — it is what it is
 * from the start, nothing turns into something else. They stay: by the end of the session the
 * whole field is a garden. (A tap that plants nothing new waters the garden with a drop.)
 * Up to 99 plants (a longer session plants one every few taps; every tap still waters).
 * Scene API: update(view, from?) · complete(final, instant?) · destroy()
 *   view = sceneView + { total } (see core/session.js sceneView)
 *   from = { x, y } viewport point the drop starts from (the bead that was just lit)
 */

const MAX_DROPS = 8;
// Rows from the back (small, far) to the front (big, near): [top %, scale, how many].
const ROWS = [
  [44, 0.5, 12],
  [52, 0.6, 14],
  [61, 0.72, 16],
  [70, 0.84, 17],
  [80, 0.97, 19],
  [91, 1.1, 21],
];
const SPOTS = ROWS.reduce((n, r) => n + r[2], 0); // 99

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(a, r) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const SPROUT = `<svg class="sprout" viewBox="0 0 24 32" aria-hidden="true">
  <path d="M12 32V15" stroke="#5f7556" stroke-width="2" stroke-linecap="round"/>
  <path d="M12 18C7 17.5 3 13.5 3 8.5c5.5 0 9 4 9 9.5z" fill="#9fb592"/>
  <path d="M12 15.5c5-.5 9-4.5 9-9.5-5.5 0-9 4-9 9.5z" fill="#7e9472"/>
  <path d="M12 18C9 16 6 13 4.5 10" stroke="#6f8664" stroke-width=".8" fill="none"/></svg>`;

const TREE = `<svg class="full t-tree" viewBox="0 0 44 60" aria-hidden="true">
  <path d="M22 60V30" stroke="#6b5a48" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M22 44l-6-7M22 40l6-6" stroke="#6b5a48" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="14" cy="27" r="10" fill="#748b68"/>
  <circle cx="30" cy="26" r="10" fill="#6f8664"/>
  <circle cx="22" cy="17" r="12" fill="#7e9472"/>
  <circle cx="18" cy="13" r="4" fill="#93a887" opacity=".55"/></svg>`;

const CYPRESS = `<svg class="full t-cypress" viewBox="0 0 30 64" aria-hidden="true">
  <path d="M15 64V50" stroke="#6b5a48" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M15 2C8 16 6 34 8 46c2 4 12 4 14 0 2-12 0-30-7-44z" fill="#62805a"/>
  <path d="M15 7c-3 10-4 24-3 37" stroke="#7a9870" stroke-width="2" fill="none" opacity=".6"/></svg>`;

const rose = (x, y, c, d) => `<g transform="translate(${x} ${y})"><circle r="4.3" fill="${c}"/>
  <path d="M-2.4 -.6a2.6 2.6 0 1 1 3.4 2.6" stroke="${d}" stroke-width="1" fill="none"/>
  <path d="M-.9 .1a1.1 1.1 0 1 1 1.5 1" stroke="${d}" stroke-width=".8" fill="none"/></g>`;
const ROSES = (c, d) => `<svg class="full t-rose" viewBox="0 0 44 38" aria-hidden="true">
  <path d="M6 38c-4-8 0-16 8-17 2-7 12-9 16-3 7-1 12 6 9 13 2 3 1 6-1 7z" fill="#6f8a63"/>
  <path d="M10 31c3-2 7-2 9 0M26 29c3-2 6-1 8 1" stroke="#5c7552" stroke-width="1.2" fill="none"/>
  ${rose(13, 23, c, d)}${rose(24, 17, c, d)}${rose(33, 24, c, d)}${rose(22, 29, c, d)}</svg>`;

const tulip = (x, y, c) => `<path transform="translate(${x} ${y})" d="M-4 0c0-4 2-6.5 4-7.5 2 1 4 3.5 4 7.5-1 2.2-7 2.2-8 0z" fill="${c}"/>`;
const FLOWERS = (c1, c2) => `<svg class="full t-flowers" viewBox="0 0 28 40" aria-hidden="true">
  <path d="M14 40V17M8 40c0-8-2-12-3-16M20 40c0-8 2-12 3-15" stroke="#6f8a63" stroke-width="1.6" fill="none"/>
  <path d="M14 33c-4-1-6-4-6-7 4 0 6 3 6 7zM14 31c4-1 6-4 6-7-4 0-6 3-6 7z" fill="#7e9a70"/>
  ${tulip(14, 17, c1)}${tulip(5, 24, c2)}${tulip(23, 25, c1)}</svg>`;

/** What grows on each spot: trees at the back, roses and flowers more often in front. */
function artFor(row, r) {
  const x = r();
  const front = row / (ROWS.length - 1); // 0 back … 1 front
  if (x < 0.42 - front * 0.22) return TREE;
  if (x < 0.56 - front * 0.24) return CYPRESS;
  if (x < 0.8 - front * 0.04) {
    return r() < 0.6 ? ROSES('#c0392b', '#7f2116') : ROSES('#e58aa0', '#a8506a');
  }
  const pairs = [['#e9c46a', '#f4efe6'], ['#9b7fc2', '#e9c46a'], ['#e8925a', '#f4efe6'], ['#f4efe6', '#e58aa0']];
  return FLOWERS(...pairs[Math.floor(r() * pairs.length)]);
}

/** All 99 spots, in a scattered planting order. With a pond in the middle, what would hide it grows behind it. */
function spots(pond = false) {
  const r = rng(7);
  const list = [];
  ROWS.forEach(([y, scale, n], row) => {
    for (let i = 0; i < n; i++) {
      const x = 4 + ((i + 0.5) / n) * 92 + (r() - 0.5) * (70 / n);
      let at = y + (r() - 0.5) * 4;
      let sc = scale * (0.9 + r() * 0.18);
      if (pond && Math.abs(x - 50) < 21 && at > 52) { at = 43 + (Math.abs(x - 50) / 21) * 6; sc = 0.5; }
      list.push({ x, y: at, scale: sc, art: artFor(row, r) });
    }
  });
  return shuffle(list, r);
}

const GROUND = `<svg class="g-ground" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 52Q200 36 400 52V200H0z" fill="#e6dcc6"/>
  <path d="M0 52Q200 36 400 52" stroke="#d6c9ae" stroke-width="1.2" fill="none"/>
  <g stroke="#d9ccb2" stroke-width="1" fill="none">
    <path d="M18 88Q200 80 382 88"/><path d="M8 125Q200 117 392 125"/><path d="M0 165Q200 157 400 165"/>
  </g></svg>`;

function makePlant(layer, s) {
  const p = document.createElement('div');
  p.className = 'plant';
  p.dataset.state = 'none';
  p.style.cssText = `left:${s.x}%;top:${s.y}%;--s:${s.scale.toFixed(3)};z-index:${Math.round(s.y * 2)}`;
  p.innerHTML = SPROUT + s.art;
  layer.appendChild(p);
  return p;
}

/** How many spots have a plant (done = tasbih so far in the session), and how many a full garden has. */
export function countsOf(view) {
  const total = view.total ?? null;
  const done = total === null
    ? Math.max(0, view.forest) * view.ring + view.planted
    : Math.round(view.fraction * total);
  return {
    planted: total === null || total <= SPOTS ? Math.min(done, SPOTS) : Math.ceil((done * SPOTS) / total),
    full: total === null ? SPOTS : Math.min(total, SPOTS),
  };
}


export function createGarden(el, bg, opts = {}) {
  el.innerHTML = `<div class="garden">${GROUND}<div class="g-plants"></div></div>`;
  const layer = el.querySelector('.g-plants');
  const plants = spots(!!opts.pond).map((s) => makePlant(layer, s));
  const fx = document.getElementById('fx');
  let drops = 0;
  const falling = new Set(); // plant indexes whose drop is still in the air
  const growing = new Map(); // plant index -> its growth timers
  let current = { ring: 33, planted: 0, forest: 0, fraction: 0, total: null };
  let stillFrame = 0;

  /** Changes shown at once (opening the screen, reset, undo): no growing animation. */
  function still() {
    el.classList.add('g-still');
    cancelAnimationFrame(stillFrame);
    stillFrame = requestAnimationFrame(() => { stillFrame = requestAnimationFrame(() => el.classList.remove('g-still')); });
  }

  function stopGrowing(i) {
    const t = growing.get(i);
    if (t) { t.forEach(clearTimeout); growing.delete(i); }
  }

  /** The plant has landed: it grows from small to its full size (CSS transition). */
  function grow(i) {
    const p = plants[i];
    stopGrowing(i);
    p.dataset.state = 'grown';
    p.dataset.grow = '';
    growing.set(i, [setTimeout(() => { delete p.dataset.grow; growing.delete(i); }, 1500)]);
  }

  function splash(x, y) {
    const s = document.createElement('div');
    s.className = 'splash';
    s.style.cssText = `left:${x}px;top:${y}px`;
    fx.appendChild(s);
    s.animate([{ transform: 'scale(.2)', opacity: 0.9 }, { transform: 'scale(1)', opacity: 0 }], { duration: 450, easing: 'ease-out' }).onfinish = () => s.remove();
  }

  /** Something falls from the bead to a plant's place: the plant itself (art), or a water drop. */
  function dropTo(from, target, onLand, art = null) {
    if (!from || !fx || drops >= MAX_DROPS) { onLand(); return; }
    const box = target.getBoundingClientRect();
    const tx = box.left + box.width / 2;
    const ty = box.bottom - 2;
    const outer = document.createElement('div');
    const drop = document.createElement('div');
    drop.className = art ? 'fall-plant' : 'drop';
    if (art) {
      const a = art.cloneNode(true);
      a.removeAttribute('class');
      drop.appendChild(a);
    }
    outer.style.cssText = `position:absolute;left:0;top:0;transform:translateX(${from.x}px)`;
    outer.appendChild(drop);
    fx.appendChild(outer);
    drops++;
    const dur = 380 + Math.min(320, Math.max(0, ty - from.y) * 0.8);
    outer.animate([{ transform: `translateX(${from.x}px)` }, { transform: `translateX(${tx}px)` }], { duration: dur, easing: 'linear', fill: 'forwards' });
    const fall = drop.animate(
      [
        { transform: `translateY(${from.y}px) scale(.4)`, opacity: 0 },
        { transform: `translateY(${from.y + 10}px) scale(1)`, opacity: 1, offset: 0.12 },
        { transform: `translateY(${ty}px) scale(1)`, opacity: 1 },
      ],
      { duration: dur, easing: 'cubic-bezier(.55,0,.85,.55)', fill: 'forwards' },
    );
    let landed = false;
    const done = () => {
      if (landed) return;
      landed = true;
      outer.remove();
      drops--;
      splash(tx, ty);
      onLand();
    };
    fall.onfinish = done;
    fall.oncancel = done;
  }

  return {
    update(view, from) {
      current = view;
      const c = countsOf(view);
      if (!from) still();
      let planted = false;
      plants.forEach((p, i) => {
        if (i >= c.planted) {
          stopGrowing(i);
          p.dataset.state = 'none';
        } else if (p.dataset.state === 'none' && from && !falling.has(i)) {
          // New this tap: the water drop falls, then the plant comes up and grows.
          falling.add(i);
          planted = true;
          dropTo(from, p, () => {
            falling.delete(i);
            if (p.dataset.state === 'none' && i < countsOf(current).planted) grow(i);
          }, p.querySelector('.full'));
        } else if (!from && !falling.has(i)) {
          stopGrowing(i);
          p.dataset.state = 'grown';
        }
      });
      // A tap that plants nothing new still waters the garden.
      if (from && !planted) {
        const n = Math.max(1, c.planted);
        dropTo(from, plants[Math.floor(Math.random() * Math.min(n, plants.length))], () => {});
      }
    },
    complete(final, instant = false) {
      // Finished earlier and not started again: the whole garden is there.
      if (!(final && instant)) return;
      still();
      const full = countsOf(current).full;
      plants.forEach((p, i) => { if (i < full) { stopGrowing(i); p.dataset.state = 'grown'; } });
    },
    destroy() {
      growing.forEach((t) => t.forEach(clearTimeout));
      cancelAnimationFrame(stillFrame);
      el.innerHTML = '';
    },
  };
}
