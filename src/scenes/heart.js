/**
 * «القلب» (from the reference video, made for الاستغفار): under the ring a heart, dark and
 * stained at first. Every tasbih a drop of light falls into it and one stain goes; the
 * darkness lifts little by little until, at the end, it beats bright red and shining.
 *
 * Scene API: update(view, from?) · complete(final, instant?) · destroy()
 */
import { NS, rng, clamp01, wayWords, fall, screenPoint } from './common.js';

const STAINS = 28;
const BODY = 'M100 172C60 142 16 110 16 66C16 37 37 18 62 18C80 18 93 28 100 43C107 28 120 18 138 18C163 18 184 37 184 66C184 110 140 142 100 172Z';

function stains() {
  const r = rng(13);
  const out = [];
  while (out.length < STAINS) {
    const x = 30 + r() * 140;
    const y = 34 + r() * 112;
    // inside the heart, a little away from its edge
    const inside = y < 66 ? Math.hypot(x - (x < 100 ? 62 : 138), y - 62) < 38 : Math.abs(x - 100) < (172 - y) * 0.95 - 4;
    if (!inside) continue;
    const s = 3 + r() * 7;
    let d = '';
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const rr = s * (0.7 + r() * 0.5);
      d += `${k ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
    }
    out.push(`<path class="ht-stain" d="${d}Z"/>`);
  }
  return out.join('');
}

export function createHeart(el, bg) {
  bg.innerHTML = '<div class="ht-bg"></div>';
  el.innerHTML = `<div class="ht">
    <svg class="ht-svg" xmlns="${NS}" aria-hidden="true">
      <defs>
        <radialGradient id="htRed" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#ff6a7c"/><stop offset=".45" stop-color="#cf2140"/><stop offset="1" stop-color="#6c0a1c"/></radialGradient>
        <radialGradient id="htDark" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#3b2a30"/><stop offset="1" stop-color="#0d0709"/></radialGradient>
        <radialGradient id="htGlow"><stop offset="0" stop-color="#ff8f8f" stop-opacity=".55"/><stop offset=".5" stop-color="#ffcf7a" stop-opacity=".18"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
        <clipPath id="htClip"><path d="${BODY}"/></clipPath>
      </defs>
      <g class="ht-pos">
        <circle class="ht-glow" cx="100" cy="95" r="120" fill="url(#htGlow)"/>
        <g class="ht-beat">
          <g class="ht-vessels" fill="none" stroke-linecap="round">
            <path d="M92 42C89 18 96 4 113 2C127 1 135 10 133 22" stroke="#a5162f" stroke-width="12"/>
            <path d="M75 32C71 18 63 11 53 9" stroke="#8e1329" stroke-width="9"/>
            <path d="M124 34C131 22 143 17 152 19" stroke="#8e1329" stroke-width="8"/>
            <g class="ht-vessels-dark" stroke="#1d1215">
              <path d="M92 42C89 18 96 4 113 2C127 1 135 10 133 22" stroke-width="12.4"/>
              <path d="M75 32C71 18 63 11 53 9" stroke-width="9.4"/>
              <path d="M124 34C131 22 143 17 152 19" stroke-width="8.4"/>
            </g>
          </g>
          <path d="${BODY}" fill="url(#htRed)"/>
          <g fill="none" stroke="#8d1027" stroke-width="1.6" opacity=".7">
            <path d="M100 58C95 88 105 112 98 146"/><path d="M68 70C83 86 86 106 79 128"/><path d="M134 64C121 90 119 112 126 130"/>
          </g>
          <ellipse cx="62" cy="56" rx="18" ry="9" fill="#fff" opacity=".28" transform="rotate(-32 62 56)"/>
          <path class="ht-dark" d="${BODY}" fill="url(#htDark)"/>
          <g class="ht-stains" clip-path="url(#htClip)">${stains()}</g>
          <path class="ht-shine" d="${BODY}" fill="none" stroke="#ffd98a" stroke-width="2.2"/>
        </g>
      </g>
    </svg>
  </div>`;
  const wrap = el.firstElementChild;
  const svg = wrap.querySelector('svg');
  const q = (s) => svg.querySelector(s);
  const parts = { pos: q('.ht-pos'), dark: q('.ht-dark'), vdark: q('.ht-vessels-dark'), glow: q('.ht-glow'), shine: q('.ht-shine'), beat: q('.ht-beat') };
  const stainEls = [...svg.querySelectorAll('.ht-stain')];
  const words = wayWords(wrap);
  let geo = null;
  let current = { fraction: 0 };
  let done = false;
  let endTimer = null;

  function layout() {
    const W = el.clientWidth;
    const H = el.clientHeight;
    if (!W || !H) return;
    const k = (H * 0.86) / 176;
    geo = { W, H, k, x: W / 2 - 100 * k, y: H * 0.07 };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    parts.pos.setAttribute('transform', `translate(${geo.x.toFixed(1)} ${geo.y.toFixed(1)}) scale(${k.toFixed(3)})`);
  }

  /** How clean the heart is: 0 dark and stained … 1 bright red. */
  function paint(f) {
    const c = done ? 1 : clamp01(f);
    parts.dark.style.opacity = (0.94 * (1 - c) ** 1.2).toFixed(3);
    parts.vdark.style.opacity = (0.9 * (1 - c) ** 1.1).toFixed(3);
    parts.glow.style.opacity = (c ** 1.5).toFixed(3);
    parts.shine.style.opacity = done ? '1' : '0';
    const left = Math.round(STAINS * (1 - c));
    stainEls.forEach((s, i) => s.classList.toggle('gone', i >= left));
    svg.style.setProperty('--beat', `${(1.5 - 0.5 * c).toFixed(2)}s`);
  }

  function flash() {
    parts.beat.classList.remove('hit');
    void parts.beat.getBoundingClientRect();
    parts.beat.classList.add('hit');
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
      if (from && geo) {
        const to = screenPoint(svg, geo.x + 100 * geo.k, geo.y + 92 * geo.k);
        fall(from, to, 'ht-drop', () => { flash(); paint(current.fraction); });
      } else {
        paint(view.fraction);
      }
    },
    complete(final, instant = false) {
      if (!final) return;
      words.end(instant);
      const finish = () => { done = true; paint(1); flash(); };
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
