/** Tiny DOM helpers shared by all screens. */
import { t } from '../i18n/index.js';

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function html(str) {
  const t = document.createElement('template');
  t.innerHTML = str.trim();
  return t.content.firstElementChild;
}

/** Opens a bottom sheet inside #app. `build(sheetEl, close)` fills it. Returns close(). */
export function openSheet(title, build) {
  const app = document.getElementById('app');
  const backdrop = html(`<div class="backdrop" role="dialog" aria-modal="true"><div class="sheet"><h2>${esc(title)}</h2></div></div>`);
  const sheet = backdrop.querySelector('.sheet');
  const close = () => backdrop.remove();
  // A tap outside the sheet closes it on release (click), not on touch: closing on touch let the rest of
  // that tap fall on what was under the sheet and open it too.
  let downOutside = false;
  backdrop.addEventListener('pointerdown', (e) => { downOutside = e.target === backdrop; });
  backdrop.addEventListener('click', (e) => {
    if (downOutside && e.target === backdrop) close();
    downOutside = false;
  });
  build(sheet, close);
  app.appendChild(backdrop);
  return close;
}

/** In-app yes/no question. Resolves true when confirmed. */
export function confirmSheet(title, message, yesLabel = t('yes'), danger = false, noLabel = t('cancel')) {
  return new Promise((resolve) => {
    openSheet(title, (sheet, close) => {
      sheet.appendChild(html(`<p style="text-align:center;font-size:17px;margin:0">${esc(message)}</p>`));
      const actions = html(`<div class="actions">
        <button class="btn ${danger ? 'danger' : ''}" data-yes>${esc(yesLabel)}</button>
        <button class="btn ghost" data-no>${esc(noLabel)}</button></div>`);
      actions.querySelector('[data-yes]').onclick = () => { close(); resolve(true); };
      actions.querySelector('[data-no]').onclick = () => { close(); resolve(false); };
      sheet.appendChild(actions);
    });
  });
}

/** Numbers in Western digits everywhere, like the counter. */
/** A short note at the bottom of the screen. */
export function toast(text) {
  const el = html(`<div class="toast" role="status">${esc(text)}</div>`);
  (document.querySelector('.screen') || document.getElementById('app')).appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

export function fmt(n) {
  return Number(n).toLocaleString('en-US');
}
