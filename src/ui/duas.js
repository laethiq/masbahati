/**
 * «الأدعية»: a list of duas to read (built-in, and the user's own), and a quiet reader
 * with a bigger or smaller text and «قرأته», which writes the dua into the day's history.
 */
import { DUAS, findDua, duaTitle } from '../data/duas.js';
import { addCount } from '../core/stats.js';
import { localDateKey } from '../core/date.js';
import { html, esc, confirmSheet, openSheet, toast } from './dom.js';
import { getFile, putFile, delFile } from '../core/blobs.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { t, lang } from '../i18n/index.js';

const srcOf = (d) => (d.src ? (lang() === 'ar' || lang() === 'fa' || lang() === 'ur' ? d.src.ar : d.src.en) : '');

export function mountDuas(app, ctx) {
  const { state } = ctx;
  const screen = html(`<div class="screen">
    <div class="page-head"><h1>${t('du.title')}</h1><button class="btn" data-new>${ICONS.plus} ${t('du.add')}</button></div>
    <div class="page-body"></div></div>`);
  const body = screen.querySelector('.page-body');
  const card = (d, mine) => `<div class="card du-card"><div class="row">
      <button class="grow" data-read="${esc(d.id)}" style="text-align:start">
        <div class="title">${esc(duaTitle(d, lang()))}</div>
        <div class="meta">${esc(mine ? t('du.mine') : srcOf(d))}</div>
      </button>
      ${mine ? `<button class="icon-btn" data-edit="${esc(d.id)}" aria-label="${t('du.edit')}">${ICONS.edit}</button>` : ''}
    </div></div>`;
  const mine = state.duas || [];
  body.innerHTML = (mine.length ? `<h2 class="st-title">${t('du.mineTitle')}</h2>${mine.map((d) => card(d, true)).join('')}` : '')
    + `<h2 class="st-title">${t('du.ziyarat')}</h2>${DUAS.filter((d) => d.kind === 'ziyara').map((d) => card(d)).join('')}`
    + `<h2 class="st-title">${t('du.ahl')}</h2>${DUAS.filter((d) => !d.id.startsWith('q-') && d.kind !== 'ziyara').map((d) => card(d)).join('')}`
    + `<h2 class="st-title">${t('du.quran')}</h2>${DUAS.filter((d) => d.id.startsWith('q-')).map((d) => card(d)).join('')}`;
  body.addEventListener('click', (e) => {
    const r = e.target.closest('[data-read]');
    if (r) return ctx.go('dua', { id: r.dataset.read });
    const ed = e.target.closest('[data-edit]');
    if (ed) editDua(ctx, mine.find((d) => d.id === ed.dataset.edit));
  });
  screen.querySelector('[data-new]').onclick = () => editDua(ctx, null);
  screen.appendChild(navBar('duas', ctx.go));
  app.appendChild(screen);
}

/** Add or change one of the user's own duas (title + text). */
function editDua(ctx, existing) {
  const { state } = ctx;
  openSheet(existing ? t('du.edit') : t('du.add'), (sheet, close) => {
    const form = html(`<div>
      <label class="field"><span>${t('du.name')}</span><input type="text" data-t maxlength="60" placeholder="${esc(t('du.namePh'))}"></label>
      <label class="field"><span>${t('du.text')}</span><textarea data-x rows="7" dir="rtl" lang="ar" placeholder="${esc(t('du.textPh'))}"></textarea></label>
      <label class="field du-audio-pick"><span>${t('du.audioOpt')}</span><span class="btn ghost block">${ICONS.sound} <i data-an>${t('du.pickAudio')}</i></span><input type="file" accept="audio/*" data-a hidden></label>
      <p class="meta" data-err style="color:var(--danger);min-height:1.2em;margin:0"></p>
      <div class="actions">${existing ? `<button class="btn ghost danger" data-del>${ICONS.trash} ${t('delete')}</button>` : ''}<button class="btn" data-ok>${t('save')}</button></div>
    </div>`);
    const ti = form.querySelector('[data-t]');
    const tx = form.querySelector('[data-x]');
    const au = form.querySelector('[data-a]');
    let audio = null;
    if (existing) {
      ti.value = existing.title; tx.value = existing.text;
      getFile(`audio:${existing.id}`).then((f) => { if (f) form.querySelector('[data-an]').textContent = f.name || t('du.audio'); });
    }
    au.addEventListener('change', () => {
      audio = au.files?.[0] || null;
      if (audio) form.querySelector('[data-an]').textContent = audio.name || t('du.audio');
    });
    form.querySelector('[data-ok]').onclick = async () => {
      const title = ti.value.trim();
      const text = tx.value.trim();
      const hadAudio = existing ? !!(await getFile(`audio:${existing.id}`)) : false;
      if (!text && !audio && !hadAudio) { form.querySelector('[data-err]').textContent = t('du.needTextOrAudio'); tx.focus(); return; }
      state.duas = state.duas || [];
      const name = title || text.slice(0, 30) || audio?.name?.replace(/\.[^.]+$/, '') || t('du.mine');
      let id = existing?.id;
      if (existing) Object.assign(existing, { title: name, text });
      else { id = `d${Date.now().toString(36)}`; state.duas.unshift({ id, title: name, text }); }
      if (audio) await putFile(`audio:${id}`, audio).catch(() => {});
      ctx.save();
      close();
      ctx.go('duas');
    };
    form.querySelector('[data-del]')?.addEventListener('click', async () => {
      if (!(await confirmSheet(t('delete'), t('du.delMsg'), t('delete'), true))) return;
      state.duas = state.duas.filter((d) => d !== existing);
      delFile(`audio:${existing.id}`);
      ctx.save();
      close();
      ctx.go('duas');
    });
    sheet.appendChild(form);
    setTimeout(() => (existing ? tx : ti).focus(), 250);
  });
}

export function mountDua(app, ctx, params = {}) {
  const { state } = ctx;
  const d = findDua(state, params.id);
  if (!d) { ctx.go('duas'); return null; }
  const title = duaTitle(d, lang());
  const size = () => state.settings.duaSize || 24;
  const screen = html(`<div class="screen dua-read">
    <div class="page-head"><button class="icon-btn" data-back aria-label="${t('back')}">${ICONS.back}</button><h1>${esc(title)}</h1>
      <span class="du-size"><button class="icon-btn" data-size="-2" aria-label="${t('du.smaller')}">A−</button><button class="icon-btn" data-size="2" aria-label="${t('du.bigger')}">A+</button></span></div>
    <div class="page-body">
      ${srcOf(d) ? `<p class="du-src">${esc(srcOf(d))}</p>` : ''}
      <div class="card du-audio"></div>
      ${d.text ? `<div class="du-text" lang="ar" dir="rtl">${d.text.split('\n').map((p) => (d.src && p.startsWith('~') ? `<p class="du-note">${esc(p.slice(1).trim())}</p>` : `<p>${esc(p)}</p>`)).join('')}</div>` : ''}
      <button class="btn block du-done" data-done>${ICONS.check} ${t('du.read')}</button>
    </div></div>`);
  const textEl = screen.querySelector('.du-text');
  const paint = () => { if (textEl) textEl.style.fontSize = `calc(${size()}px * var(--text-scale, 1))`; };
  paint();
  screen.querySelectorAll('[data-size]').forEach((b) => {
    b.onclick = () => { state.settings.duaSize = Math.min(40, Math.max(16, size() + Number(b.dataset.size))); paint(); ctx.save(); };
  });
  screen.querySelector('[data-back]').onclick = () => ctx.go('duas');
  // «صوت الدعاء»: a recording from the phone, kept with this dua.
  const audioBox = screen.querySelector('.du-audio');
  let url = null;
  const key = `audio:${d.id}`;
  async function drawAudio() {
    const f = await getFile(key);
    if (url) { URL.revokeObjectURL(url); url = null; }
    if (f?.blob) {
      url = URL.createObjectURL(f.blob);
      audioBox.innerHTML = `<div class="du-a-head">${ICONS.sound}<b>${esc(f.name || t('du.audio'))}</b></div>
        <audio controls preload="metadata" src="${url}"></audio>
        <div class="du-a-acts"><label class="btn ghost sm">${t('du.changeAudio')}<input type="file" accept="audio/*" hidden></label>
        <button class="btn ghost sm danger" data-unaudio>${ICONS.trash} ${t('du.removeAudio')}</button></div>`;
    } else {
      audioBox.innerHTML = `<label class="du-a-add">${ICONS.sound}<span>${t('du.addAudio')}</span><input type="file" accept="audio/*" hidden></label>`;
    }
  }
  audioBox.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    await putFile(key, f).catch(() => {});
    await drawAudio();
    toast(t('du.audioAdded'));
  });
  audioBox.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-unaudio]')) return;
    if (!(await confirmSheet(t('du.removeAudio'), t('du.removeAudio') + '؟', t('delete'), true))) return;
    await delFile(key);
    drawAudio();
  });
  drawAudio();
  screen.querySelector('[data-done]').onclick = () => {
    const label = typeof d.title === 'string' ? d.title : d.title.ar;
    state.stats = addCount(state.stats, localDateKey(new Date()), `📖 ${label}`, 1);
    ctx.save();
    ctx.go('duas');
    toast(t('du.logged'));
  };
  screen.appendChild(navBar('duas', ctx.go, true));
  app.appendChild(screen);
  return () => { screen.querySelector('audio')?.pause(); if (url) URL.revokeObjectURL(url); };
}
