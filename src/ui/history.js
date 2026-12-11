/**
 * «السجل»: the days in a row, today's adhkar, the month, and every dhikr ever said.
 * Everything is counted on this phone only.
 */
import { totals, dayTotal, streak, bestStreak, monthDays, mostSaid, weekKeys } from '../core/stats.js';
import { localDateKey } from '../core/date.js';
import { html, esc, fmt, openSheet } from './dom.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { t, lang } from '../i18n/index.js';
import { glossFor } from '../i18n/gloss.js';

// The week starts on Saturday where the app's Arabic-script languages are read, Monday in Turkey and France.
const FIRST_DAY = { ar: 6, fa: 6, ur: 6, en: 0, tr: 1, fr: 1 };

const fmtDate = (key, opts, cal = '') => {
  const [y, m, d] = key.split('-').map(Number);
  const loc = `${lang()}-u-${cal ? `ca-${cal}-` : ''}nu-latn`;
  try {
    return new Intl.DateTimeFormat(loc, { ...opts, timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
  } catch {
    return '';
  }
};

const daysText = (n) => (n === 1 ? t('h.days1') : t('h.daysN', { n: fmt(n) }));

/** A dhikr's row text: the Arabic, and its meaning in other languages. */
function dhikrHtml(text) {
  const words = text.split(' ');
  const short = words.length > 6 ? `${words.slice(0, 6).join(' ')}…` : text;
  const g = glossFor(text);
  return `<span class="hs-dhikr"><b lang="ar" dir="rtl">${esc(short)}</b>${g ? `<small>${esc(g.lat || g.mean)}</small>` : ''}</span>`;
}

export function mountHistory(app, ctx) {
  const { stats } = ctx.state;
  const now = new Date();
  const today = localDateKey(now);
  const rows = totals(stats, today);
  const screen = html(`<div class="screen history">
    <div class="page-head"><h1>${t('h.title')}</h1></div>
    <div class="page-body"></div></div>`);
  const body = screen.querySelector('.page-body');

  if (!rows.length) {
    body.appendChild(html(`<p class="empty">${esc(t('h.empty'))}</p>`));
  } else {
    const run = streak(stats, today);
    const todayN = dayTotal(stats, today);

    // ---------- the days in a row and this week ----------
    const week = weekKeys(today, FIRST_DAY[lang()] ?? 6);
    body.appendChild(html(`<div class="card hs-streak">
      <div class="hs-top">
        <span class="hs-badge">${ICONS.star}</span>
        <span class="hs-run"><b>${fmt(run.days)}</b><span>${t('h.streak')}</span></span>
        <span class="hs-today"><b>${fmt(todayN)}</b><span>${t('h.today')}</span></span>
      </div>
      <p class="hs-sub">${esc(run.today ? t('h.counted') : t('h.notYet'))}</p>
      <div class="hs-week-title">${t('h.thisWeek')}</div>
      <div class="hs-week">${week.map((k) => {
        const n = dayTotal(stats, k);
        const cls = [n > 0 ? 'on' : '', k === today ? 'now' : '', k > today ? 'later' : ''].join(' ');
        return `<button class="hs-day ${cls}" data-day="${k}"><small>${esc(fmtDate(k, { weekday: 'narrow' }))}</small><i>${n > 0 ? ICONS.check : ''}</i></button>`;
      }).join('')}</div>
    </div>`));

    // ---------- today ----------
    const todays = rows.filter((r) => r.today > 0).sort((a, b) => b.today - a.today);
    const max = Math.max(1, ...todays.map((r) => r.today));
    body.appendChild(html(`<div class="card hs-day-card">
      <div class="hs-head"><b>${t('h.today')}</b><span>${esc(fmtDate(today, { day: 'numeric', month: 'long', year: 'numeric' }, 'islamic-umalqura'))}<small>${esc(fmtDate(today, { day: 'numeric', month: 'long' }))}</small></span></div>
      ${todays.length ? todays.map((r) => `<div class="hs-row">${dhikrHtml(r.text)}<span class="hs-bar"><i style="width:${((r.today / max) * 100).toFixed(1)}%"></i></span><b class="hs-n">${fmt(r.today)}</b></div>`).join('')
        : `<p class="hs-none">${esc(t('h.nothingToday'))}</p>`}
    </div>`));

    // ---------- the month as a calendar: any month, any day can be opened ----------
    let shift = 0;
    const monthCard = html(`<div class="card hs-month">
      <div class="hs-head"><button class="icon-btn hs-prev" aria-label="${t('h.prevMonth')}">${ICONS.back}</button>
        <b class="hs-mtitle"></b><button class="icon-btn hs-next" aria-label="${t('h.nextMonth')}">${ICONS.back}</button></div>
      <p class="hs-sub"></p>
      <div class="hs-cal"></div>
      <p class="hs-tip">${esc(t('h.tapDay'))}</p>
    </div>`);
    const drawMonth = () => {
      const first = new Date(now.getFullYear(), now.getMonth() + shift, 1);
      const y = first.getFullYear();
      const m = first.getMonth() + 1;
      const key = (d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const days = monthDays(stats, y, m);
      const monthTotal = days.reduce((a, n) => a + n, 0);
      const top = Math.max(1, ...days);
      const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() - (FIRST_DAY[lang()] ?? 6) + 7) % 7;
      monthCard.querySelector('.hs-mtitle').textContent = fmtDate(key(1), { month: 'long', year: 'numeric' });
      monthCard.querySelector('.hs-sub').textContent = t('h.month', { n: fmt(monthTotal), d: fmt(days.filter((n) => n > 0).length) });
      monthCard.querySelector('.hs-cal').innerHTML = week.map((k) => `<small>${esc(fmtDate(k, { weekday: 'narrow' }))}</small>`).join('')
        + '<span></span>'.repeat(lead)
        + days.map((n, i) => {
          const k = key(i + 1);
          const cls = [n ? 'on' : '', k === today ? 'now' : '', k > today ? 'later' : ''].join(' ');
          return `<button class="${cls}" data-day="${k}" style="--a:${n ? (0.25 + 0.75 * (n / top)).toFixed(2) : 0}">${fmt(i + 1)}</button>`;
        }).join('');
    };
    monthCard.querySelector('.hs-prev').onclick = () => { shift--; drawMonth(); };
    monthCard.querySelector('.hs-next').onclick = () => { shift++; drawMonth(); };
    drawMonth();
    body.appendChild(monthCard);

    // ---------- all time, the longest run, the most said ----------
    const all = rows.reduce((s, r) => s + r.total, 0);
    const most = mostSaid(stats);
    body.appendChild(html(`<div class="hs-tiles">
      <div class="card"><b>${fmt(all)}</b><span>${t('h.allTime')}</span></div>
      <div class="card"><b>${esc(daysText(bestStreak(stats)))}</b><span>${t('h.bestStreak')}</span></div>
      <div class="card"><b lang="ar" dir="rtl" class="hs-most">${esc(most ? most.text : '—')}</b><span>${t('h.mostSaid')}</span></div>
    </div>`));

    // ---------- every dhikr ----------
    body.appendChild(html(`<div class="card hs-all">
      <div class="hs-head"><b>${t('h.allDhikr')}</b><span class="hs-cols"><small>${t('h.total')}</small><small>${t('h.today')}</small></span></div>
      ${rows.map((r) => `<div class="hs-row">${dhikrHtml(r.text)}<b class="hs-n">${fmt(r.total)}</b><span class="hs-n today">${fmt(r.today)}</span></div>`).join('')}
    </div>`));
  }

  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]');
    if (b) openDay(stats, b.dataset.day, today);
  });

  screen.appendChild(navBar('history', ctx.go));
  app.appendChild(screen);
}

/** One day: what was said and how much of the day each dhikr was (also an empty or a coming day). */
function openDay(stats, key, today) {
  const rows = Object.entries(stats.days[key] || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((a, [, n]) => a + n, 0);
  openSheet(fmtDate(key, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), (sheet) => {
    let inner = `<p class="hs-hijri">${esc(fmtDate(key, { day: 'numeric', month: 'long', year: 'numeric' }, 'islamic-umalqura'))}</p>`;
    if (key > today) inner += `<p class="hs-none">${esc(t('h.future'))}</p>`;
    else if (!total) inner += `<p class="hs-none">${esc(t(key === today ? 'h.nothingToday' : 'h.noneThatDay'))}</p>`;
    else {
      inner += `<div class="hs-daytotal"><b>${fmt(total)}</b><span>${esc(t('h.dayTotal'))}</span></div>`;
      inner += rows.map(([k, n]) => {
        const pct = Math.round((n / total) * 100);
        return `<div class="hs-row">${dhikrHtml(stats.labels[k] || k)}<span class="hs-bar"><i style="width:${pct}%"></i></span><b class="hs-n">${fmt(n)}<small>${pct}%</small></b></div>`;
      }).join('');
    }
    sheet.appendChild(html(`<div class="hs-dayview">${inner}</div>`));
  });
}
