/**
 * «تسبيح الزهراء» (from the reference video): a calm dark-blue night. The beads themselves are
 * the scene — the counter draws them in a new shape for every dhikr (tall oval, wide oval,
 * infinity) and each dhikr lights them in a new colour: dark blue → gold → pearl → cream.
 * This strip only carries the quiet words on the way and the hadith at the end.
 *
 * Scene API: update(view, from?) · complete(final, instant?) · destroy()
 */
import { starsHtml, wayWords } from './common.js';
import { t } from '../i18n/index.js';

export function createZahra(el, bg) {
  bg.innerHTML = `<div class="zh-sky">${starsHtml(21, 40, 95)}</div><div class="zh-glow"></div>`;
  el.innerHTML = `<div class="zh-strip"><div class="zh-title">${t('zh.title')}</div></div>`;
  const strip = el.firstElementChild;
  const title = strip.querySelector('.zh-title');
  const words = wayWords(strip);

  return {
    update(view, from) {
      words.update(view, !!from);
      // «سبّح معنا… بهدوء» while nothing is counted yet.
      title.classList.toggle('show', !from && (view.done ?? 0) === 0);
    },
    complete(final, instant = false) {
      if (final) words.end(instant);
    },
    reset() { words.reset(); },
    destroy() {
      words.destroy();
      el.innerHTML = '';
      bg.innerHTML = '';
    },
  };
}
