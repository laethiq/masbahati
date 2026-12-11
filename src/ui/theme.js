/** «المظهر»: light, dark, or as the phone is. */
const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
let pref = 'light';

export function applyTheme(p = pref) {
  pref = p || 'light';
  const dark = pref === 'dark' || (pref === 'auto' && !!mq?.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151a17' : '#f3eee3');
}

mq?.addEventListener?.('change', () => { if (pref === 'auto') applyTheme(); });
