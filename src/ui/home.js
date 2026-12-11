/**
 * «الرئيسية»: the Hijri and Gregorian date, today's occasion, the prayer times with the next prayer,
 * and the ways in (tasbih, duas and ziyarat, occasions, names of Allah). The tasbih itself opens from «الجلسات».
 */
import { html, esc, openSheet } from './dom.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { t, lang, locale } from '../i18n/index.js';
import { hijri, hijriLabel, occasionsOn, nextOccasion, occasionText } from '../core/hijri.js';
import { timesFor, nextPrayer, clock, isAm } from '../core/praytimes.js';
import { pickPlace } from './prayers.js';

const HOME_TIMES = ['fajr', 'sunrise', 'dhuhr', 'maghrib', 'isha'];

/** "5:12 م" (12-hour, with ص/م) or "17:12". */
export function timeText(h, prayer) {
  if (prayer?.h24) return clock(h, true);
  return `${clock(h)} ${t(isAm(h) ? 'pr.am' : 'pr.pm')}`;
}

/** Gregorian date the Iraqi way in Arabic («كانون الأول»). */
export function gregorianText(date) {
  const loc = lang() === 'ar' ? 'ar-IQ-u-nu-latn' : locale();
  return new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

export function adjustHijri(ctx, onDone) {
  const s = ctx.state.settings;
  openSheet(t('hm.hijriFix'), (sheet, close) => {
    const box = html(`<div class="hj-fix">
      <p class="st-note" style="margin:0 0 12px">${esc(t('hm.hijriNote'))}</p>
      <div class="hj-row"><button class="icon-btn" data-d="-1" aria-label="-1">${ICONS.minus}</button>
        <div class="hj-now"><b></b><small></small></div>
        <button class="icon-btn" data-d="1" aria-label="+1">${ICONS.plus}</button></div>
      <div class="actions"><button class="btn" data-ok>${t('done')}</button></div></div>`);
    const draw = () => {
      const a = s.hijriAdjust || 0;
      box.querySelector('.hj-now b').textContent = hijriLabel(new Date(), a, lang() === 'ar' ? 'ar' : 'en');
      box.querySelector('.hj-now small').textContent = a ? t('hm.adjust', { n: a > 0 ? `+${a}` : String(a) }) : t('hm.noAdjust');
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]');
      if (b) {
        s.hijriAdjust = Math.max(-2, Math.min(2, (s.hijriAdjust || 0) + Number(b.dataset.d)));
        ctx.save();
        draw();
      }
      if (e.target.closest('[data-ok]')) { close(); onDone?.(); }
    });
    draw();
    sheet.appendChild(box);
  });
}

export function mountHome(app, ctx) {
  const { state } = ctx;
  const screen = html(`<div class="screen home">
    <div class="page-body hm-body"></div></div>`);
  const body = screen.querySelector('.hm-body');
  let timer = null;

  function draw() {
    const now = new Date();
    const adj = state.settings.hijriAdjust || 0;
    const ar = lang() === 'ar';
    const h = hijri(now, adj);
    const occ = occasionsOn(now, adj);
    const next = occ.length ? null : nextOccasion(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), adj);
    const nextIn = next ? next.inDays + 1 : 0;

    let prayerHtml;
    if (state.place) {
      const { times } = timesFor(state.place, state.prayer, now);
      const ramadan = h.m === 9;
      prayerHtml = `
        <div class="hm-pr-head">
          <button class="hm-place" data-place>${ICONS.pin}<span>${esc(state.place.name || t('pr.myLoc'))}</span></button>
          <div class="hm-next"><small>${t('hm.next')}</small><b data-next></b><span data-left></span></div>
        </div>
        <div class="hm-times">${(ramadan ? ['imsak', ...HOME_TIMES] : HOME_TIMES).map((k) => `
          <div class="hm-t" data-k="${k}"><small>${t(`pr.${k}`)}</small><b>${esc(timeText(times[k], state.prayer))}</b></div>`).join('')}</div>
        <button class="hm-link" data-go="prayers">${t('hm.allTimes')} ${ICONS.back}</button>`;
    } else {
      prayerHtml = `<div class="hm-noplace"><p>${t('hm.setPlace')}</p><button class="btn" data-place>${ICONS.pin} ${t('hm.setPlaceBtn')}</button></div>`;
    }

    body.innerHTML = `
      <header class="hm-head">
        <button class="hm-hijri" data-hijri>
          <span class="hm-day">${h.d}</span>
          <span class="hm-hl"><b>${esc(hijriLabel(now, adj, ar ? 'ar' : 'en').replace(/^\d+\s/, ''))}</b><small>${esc(gregorianText(now))}</small></span>
        </button>
        <span class="logo">${ICONS.beads}</span>
      </header>
      <div class="card hm-occ ${occ.some((o) => o.grief) ? 'grief' : occ.some((o) => o.joy) ? 'joy' : ''}" data-go="occasions" role="button" tabindex="0">
        <div class="hm-occ-ico">${ICONS.calendar}</div>
        <div class="hm-occ-txt">${occ.length
          ? `<small>${t('hm.today')}</small>${occ.map((o) => `<b>${esc(occasionText(o, lang()))}</b>`).join('')}`
          : `<small>${t('hm.noOcc')}</small>${next ? `<b>${esc(occasionText(next.o, lang()))}</b><span>${nextIn === 1 ? t('hm.tomorrow') : t('hm.inDays', { n: nextIn })}</span>` : ''}`}
        </div>
      </div>
      <div class="card hm-prayer">${prayerHtml}</div>
      <div class="hm-grid">
        <button class="card hm-tile main" data-go="sessions">${ICONS.beads}<b>${t('hm.tasbih')}</b><small>${t('hm.tasbihSub')}</small></button>
        <button class="card hm-tile" data-go="duas">${ICONS.book}<b>${t('hm.duas')}</b></button>
        <button class="card hm-tile" data-go="occasions">${ICONS.calendar}<b>${t('hm.occasions')}</b></button>
        <button class="card hm-tile" data-go="names">${ICONS.names}<b>${t('hm.names')}</b></button>
        <button class="card hm-tile" data-go="prayers">${ICONS.mosque}<b>${t('pr.title')}</b></button>
      </div>`;
    tick();
  }

  function tick() {
    const nextEl = body.querySelector('[data-next]');
    if (!nextEl || !state.place) return;
    const now = new Date();
    const n = nextPrayer(state.place, state.prayer, now);
    if (!n) return;
    const left = Math.max(0, Math.round((n.at - now.getTime()) / 1000));
    const hh = Math.floor(left / 3600);
    const mm = String(Math.floor((left % 3600) / 60)).padStart(2, '0');
    const ss = String(left % 60).padStart(2, '0');
    nextEl.textContent = t(`pr.${n.key}`);
    body.querySelector('[data-left]').textContent = t('hm.inTime', { t: `${hh}:${mm}:${ss}` });
    body.querySelectorAll('.hm-t').forEach((el) => el.classList.toggle('next', el.dataset.k === n.key));
    // A new day (or a prayer passed): draw everything again.
    if (left === 0) setTimeout(draw, 1500);
  }

  body.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) { ctx.go(go.dataset.go); return; }
    if (e.target.closest('[data-place]')) { pickPlace(ctx, draw); return; }
    if (e.target.closest('[data-hijri]')) adjustHijri(ctx, draw);
  });

  screen.appendChild(navBar('home', ctx.go));
  app.appendChild(screen);
  draw();
  timer = setInterval(tick, 1000);
  const day = new Date().getDate();
  const onVisible = () => { if (!document.hidden && new Date().getDate() !== day) draw(); };
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
