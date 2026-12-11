import { html } from './dom.js';
import { ICONS } from './icons.js';
import { t } from '../i18n/index.js';

const TABS = [
  ['home', ICONS.home],
  ['sessions', ICONS.beads],
  ['duas', ICONS.book],
  ['history', ICONS.chart],
  ['settings', ICONS.gear],
];

/** `sub`: a screen inside a tab (its tab still goes back to the tab's own screen). */
export function navBar(active, go, sub = false) {
  const nav = html(`<nav class="nav">${TABS.map(([id, icon]) =>
    `<button data-tab="${id}" ${id === active ? 'aria-current="page"' : ''}>${icon}<span>${t(`nav.${id}`)}</span></button>`).join('')}</nav>`);
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b && (sub || b.dataset.tab !== active)) go(b.dataset.tab);
  });
  return nav;
}
