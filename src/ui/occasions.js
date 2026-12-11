/**
 * «المناسبات»: a Hijri month as a calendar (every day, today and the occasion days marked; tap a day
 * for its full date and occasions), then the month's occasions in order.
 */
import { html, esc } from './dom.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { t, lang, locale } from '../i18n/index.js';
import { hijri, monthName, monthDays, monthOccasions, occasionText } from '../core/hijri.js';
import { adjustHijri } from './home.js';

export function mountOccasions(app, ctx) {
  const adj = () => ctx.state.settings.hijriAdjust || 0;
  const today = new Date();
  let cur = hijri(today, adj());
  const screen = html(`<div class="screen occasions">
    <div class="page-head"><button class="icon-btn" data-back aria-label="${t('back')}">${ICONS.back}</button><h1>${t('oc.title')}</h1></div>
    <div class="page-body">
      <div class="card oc-cal">
        <div class="hs-head oc-month">
          <button class="icon-btn hs-prev" data-m="-1" aria-label="${esc(t('h.prevMonth'))}">${ICONS.back}</button>
          <b class="oc-title"></b>
          <button class="icon-btn hs-next" data-m="1" aria-label="${esc(t('h.nextMonth'))}">${ICONS.back}</button>
        </div>
        <div class="oc-sub"><p class="hs-sub"></p><button class="chip" data-now hidden>${esc(t('oc.backToday'))}</button></div>
        <div class="oc-week"></div><div class="oc-grid"></div>
        <div class="oc-key">
          <span><i class="oc-sample"><b>15</b><small>3</small></i>${esc(t('oc.keyNumbers'))}</span>
          <span><i class="oc-dot joy"></i>${esc(t('oc.keyJoy'))}</span>
          <span><i class="oc-dot grief"></i>${esc(t('oc.keyGrief'))}</span>
          <span><i class="oc-ring"></i>${esc(t('hm.today'))}</span>
        </div>
        <p class="hs-tip">${esc(t('oc.tap'))}</p>
        <div class="oc-pick" aria-live="polite"></div>
      </div>
      <div class="oc-list"></div>
      <p class="st-note">${esc(t('oc.note'))}</p>
      <button class="btn ghost block oc-fix" data-fix>${esc(t('hm.hijriFix'))}</button>
    </div></div>`);
  const list = screen.querySelector('.oc-list');
  const title = screen.querySelector('.oc-title');
  const greg = new Intl.DateTimeFormat(lang() === 'ar' ? 'ar-IQ-u-nu-latn' : locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  // The calendar: every day of the Hijri month under the weekday it falls on (the week starts on Saturday
  // in Arabic, Persian and Urdu, Sunday in English, Monday in Turkish and French).
  const grid = screen.querySelector('.oc-grid');
  const pick = screen.querySelector('.oc-pick');
  const firstDay = { en: 0, tr: 1, fr: 1 }[lang()] ?? 6;
  const loc = lang() === 'ar' ? 'ar-IQ-u-nu-latn' : locale();
  const wdName = new Intl.DateTimeFormat(loc, { weekday: 'short' });
  const full = new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // 7 Jan 2024 was a Sunday (getDay 0).
  screen.querySelector('.oc-week').innerHTML = Array.from({ length: 7 }, (_, i) => `<span>${esc(wdName.format(new Date(2024, 0, 7 + ((firstDay + i) % 7))))}</span>`).join('');
  let days = [];
  let items = [];
  let picked = null;

  function showPick() {
    grid.querySelectorAll('.oc-d').forEach((b) => b.classList.toggle('picked', Number(b.dataset.d) === picked));
    const day = days.find((x) => x.d === picked);
    if (!day) { pick.innerHTML = ''; return; }
    const occ = items.filter((x) => x.d === picked);
    const ar = lang() === 'ar';
    pick.innerHTML = `<b>${day.d} ${esc(monthName(cur.m, ar ? 'ar' : 'en'))} ${cur.y}${ar ? 'هـ' : ' AH'}${sameDay(day.date, today) ? ` · ${t('hm.today')}` : ''}</b>`
      + `<span>${esc(full.format(day.date))}</span>`
      + (occ.length
        ? occ.map(({ o }) => `<p class="${o.grief ? 'grief' : o.joy ? 'joy' : ''}">${esc(occasionText(o, lang()))}</p>`).join('')
        : `<p class="none">${esc(t('oc.dayNone'))}</p>`);
  }

  /** The Gregorian month(s) this Hijri month falls in: «تشرين الثاني – كانون الأول 2026». */
  function gregRange() {
    if (!days.length) return '';
    const a = days[0].date;
    const b = days[days.length - 1].date;
    const m = new Intl.DateTimeFormat(loc, { month: 'long' });
    const my = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' });
    if (a.getMonth() === b.getMonth()) return my.format(a);
    return a.getFullYear() === b.getFullYear() ? `${m.format(a)} – ${my.format(b)}` : `${my.format(a)} – ${my.format(b)}`;
  }

  function drawGrid() {
    days = monthDays(cur.m, cur.y, adj(), today);
    const lead = days.length ? (days[0].date.getDay() - firstDay + 7) % 7 : 0;
    grid.innerHTML = '<i></i>'.repeat(lead) + days.map(({ date, d }) => {
      const occ = items.filter((x) => x.d === d).map((x) => x.o);
      const kind = occ.some((o) => o.grief) ? 'grief' : occ.some((o) => o.joy) ? 'joy' : occ.length ? 'occ' : '';
      return `<button class="oc-d ${kind} ${sameDay(date, today) ? 'today' : ''}" data-d="${d}"><b>${d}</b><small>${date.getDate()}</small></button>`;
    }).join('');
    const todayHere = days.find((x) => sameDay(x.date, today));
    // Another month: its first occasion (or its first day) is open, so the box under the calendar is never empty.
    picked = todayHere ? todayHere.d : (items[0]?.d ?? days[0]?.d ?? null);
    screen.querySelector('.hs-sub').textContent = gregRange();
    screen.querySelector('[data-now]').hidden = !!todayHere;
    showPick();
  }

  function draw() {
    const ar = lang() === 'ar';
    title.innerHTML = `<b>${esc(monthName(cur.m, ar ? 'ar' : 'en'))} ${cur.y}${ar ? 'هـ' : ' AH'}</b>`;
    items = monthOccasions(cur.m, cur.y, adj(), today);
    drawGrid();
    list.innerHTML = items.length
      ? items.map(({ date, d, o }) => `<div class="card oc-item ${o.grief ? 'grief' : o.joy ? 'joy' : ''} ${sameDay(date, today) ? 'today' : ''}">
          <div class="oc-day"><b>${d}</b><small>${esc(monthName(cur.m, ar ? 'ar' : 'en'))}</small></div>
          <div class="oc-txt"><b>${esc(occasionText(o, lang()))}</b><small>${esc(greg.format(date))}${sameDay(date, today) ? ` · ${t('hm.today')}` : ''}</small></div>
        </div>`).join('')
      : `<p class="meta" style="text-align:center">${t('oc.none')}</p>`;
  }

  screen.addEventListener('click', (e) => {
    const dayBtn = e.target.closest('.oc-d');
    if (dayBtn) { picked = Number(dayBtn.dataset.d); showPick(); return; }
    const b = e.target.closest('[data-m]');
    if (b) {
      const step = Number(b.dataset.m) * (document.documentElement.dir === 'rtl' ? 1 : 1);
      let m = cur.m + step;
      let y = cur.y;
      if (m < 1) { m = 12; y -= 1; }
      if (m > 12) { m = 1; y += 1; }
      cur = { m, y };
      draw();
      return;
    }
    if (e.target.closest('[data-now]')) { cur = hijri(today, adj()); draw(); return; }
    if (e.target.closest('[data-fix]')) adjustHijri(ctx, () => { cur = hijri(new Date(), adj()); draw(); });
  });
  screen.querySelector('[data-back]').onclick = () => ctx.go('home');
  screen.appendChild(navBar('home', ctx.go, true));
  app.appendChild(screen);
  draw();
}
