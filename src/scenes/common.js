/** Small pieces shared by the scenes: random numbers, words on the way, the end card, falling things. */
import { t, lang } from '../i18n/index.js';
import { endMeaning } from '../data/ends.js';

export const NS = 'http://www.w3.org/2000/svg';

export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** Said at the end of a session (from Shia sources). */
export const END_HADITH = {
  text: 'تسبيحُ فاطمةَ الزهراءِ عليها السلام في كلِّ يومٍ في دُبُرِ كلِّ صلاةٍ أحبُّ إليَّ من صلاةِ ألفِ ركعةٍ في كلِّ يوم',
  ref: 'الإمام الصادق عليه السلام — الكافي',
};

// Words on the way: [part of the session reached, text key].
export const WAY = [[0, 'way.start'], [0.25, 'way.25'], [0.5, 'way.50'], [0.75, 'way.75'], [0.9, 'way.90']];
export const LAP_WORDS = ['lap.1', 'lap.2', 'lap.3'];

// The session's end card (by the dhikr said in it), set by createScene before a scene is made.
let sessionEnd = null;
export function useEnd(end) { sessionEnd = end || null; }
export const currentEnd = (own) => sessionEnd || own || END_HADITH;

const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The card's inside: the words in Arabic, then their meaning and source in the app's language. */
export function endCardHtml(end) {
  const ar = `<p lang="ar" dir="rtl">${end.quran ? `﴿${end.text}﴾` : `«${end.text}»`}</p>`;
  const m = endMeaning(end, lang());
  return m ? `${ar}<p class="tr">${escHtml(m.mean)}</p><small>${escHtml(m.by)}</small>` : `${ar}<small>${end.ref}</small>`;
}

/**
 * Words under the scene at points on the way (sessions with a total), or every 33 («بلا حد»),
 * and the hadith card at the end (a verse when hadith.quran). Adds its own elements to `el`.
 */
export function wayWords(el, words = WAY, hadith = null) {
  const cap = document.createElement('div');
  cap.className = 'sc-caption';
  cap.setAttribute('aria-live', 'polite');
  const card = document.createElement('div');
  card.className = 'sc-hadith';
  card.setAttribute('role', 'note');
  card.innerHTML = endCardHtml(currentEnd(hadith));
  el.append(cap, card);
  let last = null;
  let t1 = null;
  let t2 = null;

  function say(key, ms = 3200) {
    cap.textContent = t(key);
    cap.classList.add('show');
    clearTimeout(t1);
    t1 = setTimeout(() => cap.classList.remove('show'), ms);
  }

  return {
    say,
    /** view of a tap (from = true) or a quiet update. */
    update(view, tapped) {
      const before = last;
      last = view.fraction;
      if (!tapped) return;
      clearTimeout(t2);
      card.classList.remove('show');
      if (before === null) return;
      if (view.total == null) {
        const d = view.done ?? 0;
        if (d > 0 && d % 33 === 0) say(LAP_WORDS[(d / 33 - 1) % LAP_WORDS.length]);
        return;
      }
      if (view.fraction <= before) return;
      const hit = words.filter(([p]) => (p === 0 ? before === 0 : before < p && view.fraction >= p)).pop();
      if (hit) say(hit[1]);
    },
    /** Back to the start: no words, no card. */
    reset() {
      clearTimeout(t1);
      clearTimeout(t2);
      cap.classList.remove('show');
      card.classList.remove('show');
    },
    end(instant) {
      cap.classList.remove('show');
      clearTimeout(t2);
      if (instant) card.classList.add('show');
      else t2 = setTimeout(() => card.classList.add('show'), 800);
    },
    destroy() {
      clearTimeout(t1);
      clearTimeout(t2);
    },
  };
}

let flying = 0;

/**
 * Something falls on the #fx layer from one screen point to another (a pearl, a drop, a light),
 * then onLand runs. Too many at once: it lands at once.
 */
export function fall(from, to, className, onLand, { dur, html = '' } = {}) {
  const fx = document.getElementById('fx');
  if (!from || !to || !fx || flying >= 8) { onLand?.(); return; }
  const outer = document.createElement('div');
  const thing = document.createElement('div');
  thing.className = className;
  thing.innerHTML = html;
  outer.style.cssText = 'position:absolute;left:0;top:0';
  outer.appendChild(thing);
  fx.appendChild(outer);
  flying++;
  const d = dur ?? 380 + Math.min(360, Math.max(0, to.y - from.y) * 0.8);
  outer.animate([{ transform: `translateX(${from.x}px)` }, { transform: `translateX(${to.x}px)` }], { duration: d, easing: 'linear', fill: 'forwards' });
  const a = thing.animate(
    [
      { transform: `translateY(${from.y}px) scale(.4)`, opacity: 0 },
      { transform: `translateY(${from.y + 8}px) scale(1)`, opacity: 1, offset: 0.12 },
      { transform: `translateY(${to.y}px) scale(1)`, opacity: 1 },
    ],
    { duration: d, easing: 'cubic-bezier(.55,0,.85,.55)', fill: 'forwards' },
  );
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    outer.remove();
    flying--;
    onLand?.();
  };
  a.onfinish = end;
  a.oncancel = end;
}

/** Screen point of a point inside an svg whose viewBox is its own pixel size. */
export function screenPoint(svg, x, y) {
  const b = svg.getBoundingClientRect();
  return { x: b.left + x, y: b.top + y };
}

/** Stars spread over the top of a layer. */
export function starsHtml(seed, n, maxTop = 70) {
  const r = rng(seed);
  return Array.from({ length: n }, () =>
    `<i style="left:${(r() * 100).toFixed(1)}%;top:${(r() * maxTop).toFixed(1)}%;--d:${(-r() * 5).toFixed(2)}s;--s:${(0.5 + r()).toFixed(2)}"></i>`).join('');
}

/** Where the full-screen layer and the strip under the ring are: { W, H, top, sh } in the layer's pixels, or null. */
export function stripBox(el, bg) {
  const b = bg.getBoundingClientRect();
  const e = el.getBoundingClientRect();
  if (!b.width || !b.height || !e.height) return null;
  return { W: b.width, H: b.height, top: e.top - b.top, sh: e.height };
}

/** 0 before a, 1 after b, in between on the way. */
export const band = (f, a, b) => clamp01((f - a) / (b - a));
