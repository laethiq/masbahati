/**
 * «أوقات الصلاة»: today's times for the chosen place, the adhan for each prayer, the adhan sound,
 * the calculation method and minute corrections. Also the place picker (automatic or a city).
 */
import { html, esc, openSheet, toast } from './dom.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { t, lang } from '../i18n/index.js';
import { timesFor, nextPrayer, TIME_KEYS, PRAYERS } from '../core/praytimes.js';
import { CITIES, km, searchCities, searchOnline, currentPosition, nearestCity } from '../core/places.js';
import { normPlace } from '../core/store.js';
import { ensurePermission } from '../platform/notify.js';
import { scheduleAdhan, setAdhanSound, clearAdhanSound, testAdhan, stopAdhan, adhanSupported } from '../platform/adhan.js';
import { timeText } from './home.js';

const cityName = (c) => (lang() === 'ar' ? c.ar : c.en);

/** Saves a place, plans the adhan (asks for notifications the first time). */
async function setPlace(ctx, place) {
  ctx.state.place = normPlace(place);
  ctx.save();
  if (ctx.state.prayer.adhanOn && adhanSupported()) await ensurePermission().catch(() => false);
  scheduleAdhan(ctx.state);
}

/** The place picker: «موقعي الحالي» or a city from the list / the internet. */
export function pickPlace(ctx, onDone) {
  openSheet(t('pr.place'), (sheet, close) => {
    const box = html(`<div class="pl-pick">
      <button class="btn block" data-auto>${ICONS.pin} ${t('pr.auto')}</button>
      <p class="pl-msg meta" aria-live="polite"></p>
      <input type="search" class="pl-q" placeholder="${esc(t('pr.searchPh'))}" aria-label="${esc(t('pr.search'))}">
      <div class="pick-list pl-list"></div>
      <button class="btn ghost block" data-online hidden>${t('pr.searchOnline')}</button>
    </div>`);
    const msg = box.querySelector('.pl-msg');
    const q = box.querySelector('.pl-q');
    const list = box.querySelector('.pl-list');
    const online = box.querySelector('[data-online]');
    let results = [];

    const done = async (place) => {
      await setPlace(ctx, place);
      close();
      onDone?.();
    };
    const drawList = (items) => {
      results = items;
      list.innerHTML = items.length
        ? items.map((c, i) => `<button data-i="${i}"><b>${esc(c.name)}</b>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}</button>`).join('')
        : `<p class="meta" style="text-align:center">${t('pr.noResults')}</p>`;
    };
    const local = () => {
      const found = searchCities(q.value).map((c) => ({ name: cityName(c), sub: '', lat: c.lat, lng: c.lng, tz: c.tz }));
      drawList(found);
      online.hidden = !q.value.trim();
    };

    box.querySelector('[data-auto]').onclick = async () => {
      msg.textContent = t('pr.locating');
      try {
        const p = await currentPosition();
        const near = nearestCity(p);
        // The times are for this exact spot; a city's own name is used only right in it.
        const name = !near ? t('pr.myLoc') : km(p, near) <= 3 ? cityName(near) : t('pr.near', { name: cityName(near) });
        await done({ name, lat: p.lat, lng: p.lng, tz: null, auto: true });
      } catch {
        msg.textContent = t('pr.locFail');
      }
    };
    q.addEventListener('input', local);
    online.onclick = async () => {
      msg.textContent = '…';
      try {
        drawList(await searchOnline(q.value.trim(), lang() === 'ar' ? 'ar' : 'en'));
        msg.textContent = '';
      } catch {
        msg.textContent = t('pr.offline');
      }
    };
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (b) done(results[Number(b.dataset.i)]);
    });
    local();
    sheet.appendChild(box);
  });
}

export function mountPrayers(app, ctx) {
  const { state } = ctx;
  const screen = html(`<div class="screen prayers">
    <div class="page-head"><button class="icon-btn" data-back aria-label="${t('back')}">${ICONS.back}</button><h1>${t('pr.title')}</h1></div>
    <div class="page-body"></div></div>`);
  const body = screen.querySelector('.page-body');
  const save = () => { ctx.save(); scheduleAdhan(state); };
  let timer = null;

  function draw() {
    const p = state.prayer;
    if (!state.place) {
      body.innerHTML = `<div class="card hm-noplace"><p>${t('hm.setPlace')}</p><button class="btn" data-place>${ICONS.pin} ${t('hm.setPlaceBtn')}</button></div>`;
      return;
    }
    const { times } = timesFor(state.place, p, new Date());
    const nx = nextPrayer(state.place, p, new Date());
    body.innerHTML = `
      <div class="card st-card">
        <button class="st-row" data-place>${ICONS.pin}<span class="st-label">${esc(state.place.name || t('pr.myLoc'))}<small>${state.place.lat.toFixed(3)}, ${state.place.lng.toFixed(3)}</small></span><span class="st-value">${t('pr.change')}</span></button>
      </div>
      <div class="card pr-list">${TIME_KEYS.map((k) => {
        const prayer = PRAYERS.includes(k);
        return `<div class="pr-row ${nx?.key === k ? 'next' : ''}">
          <span class="pr-name">${t(`pr.${k}`)}</span>
          <b class="pr-time">${esc(timeText(times[k], p))}</b>
          ${prayer ? `<button class="icon-btn pr-bell" data-bell="${k}" aria-pressed="${!!p.adhan[k]}" aria-label="${esc(t('pr.adhan'))}">${ICONS.bell}</button>` : '<span class="pr-bell"></span>'}
        </div>`;
      }).join('')}</div>
      <p class="st-note">${esc(t('pr.note'))}</p>

      <h2 class="st-title">${t('pr.adhan')}</h2>
      <div class="card st-card">
        <label class="st-row">${ICONS.bell}<span class="st-label">${t('pr.adhanOn')}</span>
          <span class="st-switch"><input type="checkbox" data-adhan ${p.adhanOn ? 'checked' : ''}><i></i></span></label>
        <div class="st-row pr-sound">${ICONS.sound}<span class="st-label">${t('pr.adhanSound')}<small>${esc(p.adhanSound || t('pr.soundPhone'))}</small></span>
          <button class="btn ghost sm" data-test>${ICONS.play} ${t('pr.test')}</button><button class="btn ghost sm" data-stop>${ICONS.stop}</button></div>
        <label class="st-row pr-file">${ICONS.plus}<span class="st-label">${t('pr.soundPick')}${p.adhanSound ? '' : `<small>${t('pr.soundPickSub')}</small>`}</span><input type="file" accept="audio/*" data-file hidden></label>
        ${p.adhanSound ? `<button class="st-row danger" data-unsound>${ICONS.trash}<span class="st-label">${t('pr.soundRemove')}</span></button>
        <label class="st-row">${ICONS.bell}<span class="st-label">${t('pr.whenSilent')}</span>
          <span class="st-switch"><input type="checkbox" data-silent ${p.whenSilent ? 'checked' : ''}><i></i></span></label>` : ''}
      </div>
      <p class="st-note">${esc(t('pr.adhanNote'))}</p>

      <h2 class="st-title">${t('pr.method')}</h2>
      <div class="card pick-list pr-method">${['jafari', 'tehran'].map((m) => `<button data-method="${m}" aria-pressed="${p.method === m}"><b>${t(`pr.m.${m}`)}</b></button>`).join('')}</div>
      <label class="st-row card pr-24"><span class="st-label">${t('pr.h24')}</span><span class="st-switch"><input type="checkbox" data-h24 ${p.h24 ? 'checked' : ''}><i></i></span></label>

      <h2 class="st-title">${t('pr.adjust')}</h2>
      <div class="card pr-adjust">${['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha', 'midnight'].map((k) => `
        <div class="pr-adj-row"><span>${t(`pr.${k}`)}</span>
          <button class="icon-btn" data-adj="${k}" data-d="-1" aria-label="-1">${ICONS.minus}</button>
          <b>${p.offsets[k] > 0 ? '+' : ''}${t('pr.min', { n: p.offsets[k] })}</b>
          <button class="icon-btn" data-adj="${k}" data-d="1" aria-label="+1">${ICONS.plus}</button></div>`).join('')}</div>
      <p class="st-note">${esc(t('pr.adjustNote'))}</p>`;
  }

  body.addEventListener('click', async (e) => {
    const p = state.prayer;
    if (e.target.closest('[data-place]')) { pickPlace(ctx, draw); return; }
    const bell = e.target.closest('[data-bell]');
    if (bell) { p.adhan[bell.dataset.bell] = !p.adhan[bell.dataset.bell]; save(); draw(); return; }
    const m = e.target.closest('[data-method]');
    if (m) { p.method = m.dataset.method; save(); draw(); return; }
    const adj = e.target.closest('[data-adj]');
    if (adj) {
      const k = adj.dataset.adj;
      p.offsets[k] = Math.max(-60, Math.min(60, (p.offsets[k] || 0) + Number(adj.dataset.d)));
      save();
      draw();
      return;
    }
    if (e.target.closest('[data-test]')) { testAdhan(t('pr.adhanNow', { name: t('pr.dhuhr') }), state.place?.name || ''); return; }
    if (e.target.closest('[data-stop]')) { stopAdhan(); return; }
    if (e.target.closest('[data-unsound]')) { await clearAdhanSound(); p.adhanSound = ''; ctx.save(); draw(); }
  });
  body.addEventListener('change', async (e) => {
    const p = state.prayer;
    if (e.target.matches('[data-adhan]')) {
      p.adhanOn = e.target.checked;
      if (p.adhanOn) await ensurePermission().catch(() => false);
      save();
    } else if (e.target.matches('[data-silent]')) {
      p.whenSilent = e.target.checked;
      save();
    } else if (e.target.matches('[data-h24]')) {
      p.h24 = e.target.checked;
      ctx.save();
      draw();
    } else if (e.target.matches('[data-file]')) {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        await setAdhanSound(f);
        p.adhanSound = f.name || t('pr.adhanSound');
        ctx.save();
        toast(t('pr.picked'));
      } catch {
        toast(t('pr.badAudio'));
      }
      draw();
    }
  });
  screen.querySelector('[data-back]').onclick = () => ctx.go('home');
  screen.appendChild(navBar('home', ctx.go, true));
  app.appendChild(screen);
  draw();
  timer = setInterval(() => { if (!document.querySelector('.backdrop')) { const y = body.scrollTop; draw(); body.scrollTop = y; } }, 60000);
  return () => clearInterval(timer);
}

export { CITIES };
