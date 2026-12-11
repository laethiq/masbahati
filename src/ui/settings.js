/**
 * «الإعدادات»: the language, the counter, reminders, starting the numbers from zero, sharing the app.
 */
import { Capacitor } from '@capacitor/core';
import { Floating } from '../platform/floating.js';
import { setAwake } from '../platform/awake.js';
import { ensurePermission } from '../platform/notify.js';
import { resetNumbers } from '../core/store.js';
import { formatTime } from '../core/reminders.js';
import { html, esc, confirmSheet, openSheet, toast } from './dom.js';
import { applyTheme } from './theme.js';
import { FONTS, applyFont, addCustomFont, customFontName, removeCustomFont } from './fonts.js';
import { adjustHijri } from './home.js';
import { hijriLabel } from '../core/hijri.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { t, lang, setLang, LANGS } from '../i18n/index.js';
import pkg from '../../package.json';

// The quick reminders: the built-in morning and evening sessions, every day.
const QUICK = [
  { key: 'morning', icon: ICONS.sun, label: 'st.morning', hour: 6, minute: 0 },
  { key: 'evening', icon: ICONS.moon, label: 'st.evening', hour: 17, minute: 0 },
];

export function mountSettings(app, ctx) {
  const { state } = ctx;
  const s = state.settings;
  const screen = html(`<div class="screen settings">
    <div class="page-head"><h1>${t('nav.settings')}</h1></div>
    <div class="page-body"></div></div>`);
  const body = screen.querySelector('.page-body');

  const toggle = (key, icon, label, on) => `<label class="st-row">${icon}<span class="st-label">${label}</span>
    <span class="st-switch"><input type="checkbox" data-key="${key}" ${on ? 'checked' : ''}><i></i></span></label>`;
  const link = (act, icon, label, value = '', cls = '') => `<button class="st-row ${cls}" data-act="${act}">${icon}<span class="st-label">${label}</span>
    ${value ? `<span class="st-value">${esc(value)}</span>` : ''}<span class="st-go">${ICONS.back}</span></button>`;

  const cur = LANGS.find((l) => l.id === lang()) || LANGS[0];
  const quick = (q) => state.reminders.find((r) => r.sessionId === q.key);
  const hasSession = (id) => state.sessions.some((x) => x.id === id);

  body.innerHTML = `
    <h2 class="st-title">${t('st.language')}</h2>
    <div class="card st-card">${link('lang', ICONS.globe, t('st.language'), cur.name)}${link('theme', ICONS.contrast, t('st.theme'), t(`st.theme.${s.theme || 'light'}`))}</div>
    <p class="st-note">${esc(t('st.langNote'))}</p>

    <h2 class="st-title">${t('st.prayer')}</h2>
    <div class="card st-card">
      ${link('prayers', ICONS.mosque, t('st.prayerTimes'), state.place?.name || '')}
      ${link('hijri', ICONS.calendar, t('st.hijri'), hijriLabel(new Date(), s.hijriAdjust || 0, lang() === 'ar' ? 'ar' : 'en'))}
    </div>

    <h2 class="st-title">${t('st.reading')}</h2>
    <div class="card st-card">
      <div class="st-row st-size">${ICONS.text}<span class="st-label">${t('st.fontSize')}</span>
        <button class="icon-btn" data-fs="-0.1" aria-label="${esc(t('du.smaller'))}">A−</button><b data-fsv>${Math.round((s.fontScale || 1) * 100)}%</b><button class="icon-btn" data-fs="0.1" aria-label="${esc(t('du.bigger'))}">A+</button></div>
      <p class="st-preview" lang="ar" dir="rtl">سُبْحَانَ اللهِ وَالْحَمْدُ للهِ وَلَا إِلٰهَ إِلَّا اللهُ وَاللهُ أَكْبَرُ</p>
      ${link('font', ICONS.font, t('st.font'), '', 'st-font')}
    </div>
    <p class="st-note">${esc(t('st.fontNote'))}</p>

    <h2 class="st-title">${t('st.counter')}</h2>
    <div class="card st-card">
      ${link('sessions', ICONS.list, t('st.myDhikr'))}
      ${toggle('vibration', ICONS.vibrate, t('st.vibrate'), s.vibration)}
      ${toggle('sound', ICONS.sound, t('st.sounds'), s.sound)}
      ${toggle('awake', ICONS.screen, t('st.awake'), s.awake)}
      ${toggle('scenes', ICONS.scene, t('st.scenes'), s.scenes !== false)}
      ${toggle('gloss', ICONS.text, t(lang() === 'ar' ? 'st.glossAr' : 'st.gloss'), s.gloss !== false)}
    </div>
    <p class="st-note">${esc(t('st.counterNote'))}</p>

    <h2 class="st-title">${t('st.reminders')}</h2>
    <div class="card st-card">
      ${QUICK.filter((q) => hasSession(q.key)).map((q) => {
        const r = quick(q);
        return `<label class="st-row">${q.icon}<span class="st-label">${t(q.label)}<small>${esc(formatTime(r?.hour ?? q.hour, r?.minute ?? q.minute))}</small></span>
          <span class="st-switch"><input type="checkbox" data-quick="${q.key}" ${r?.enabled ? 'checked' : ''}><i></i></span></label>`;
      }).join('')}
      ${link('reminders', ICONS.bell, t('st.allReminders'))}
    </div>
    <p class="st-note">${esc(t('st.remNote'))}</p>

    <h2 class="st-title">${t('st.data')}</h2>
    <div class="card st-card">
      ${link('reset', ICONS.reset, t('st.resetAll'), '', 'danger')}
      ${link('share', ICONS.share, t('st.share'))}
    </div>

    <div class="st-foot">
      <span class="logo">${ICONS.beads}</span>
      <b>${t('app')}</b>
      <small>${esc(t('st.version', { v: pkg.version.replace(/\.0$/, '') }))}</small>
      <p>${esc(t('st.privacy'))}</p>
    </div>`;

  body.addEventListener('change', async (e) => {
    const input = e.target;
    if (input.dataset.key) {
      s[input.dataset.key] = input.checked;
      if (input.dataset.key === 'awake') setAwake(input.checked);
      ctx.save();
      return;
    }
    if (input.dataset.quick) {
      const q = QUICK.find((x) => x.key === input.dataset.quick);
      let r = quick(q);
      if (!r) {
        r = { id: `r${Date.now().toString(36)}`, sessionId: q.key, hour: q.hour, minute: q.minute, days: [0, 1, 2, 3, 4, 5, 6], enabled: false };
        state.reminders.push(r);
      }
      r.enabled = input.checked;
      if (r.enabled) await ensurePermission();
      ctx.save();
      ctx.remindersChanged();
    }
  });

  // «الخط»: size and typeface.
  const fontLabel = async () => {
    const v = body.querySelector('.st-font .st-value') || body.querySelector('.st-font').insertBefore(html('<span class="st-value"></span>'), body.querySelector('.st-font .st-go'));
    v.textContent = s.font === 'custom' ? t('st.font.custom', { name: await customFontName() }) : t((FONTS.find((f) => f.id === s.font) || FONTS[0]).label);
  };
  fontLabel();
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fs]');
    if (!b) return;
    s.fontScale = Math.round(Math.min(1.6, Math.max(0.8, (s.fontScale || 1) + Number(b.dataset.fs))) * 10) / 10;
    body.querySelector('[data-fsv]').textContent = `${Math.round(s.fontScale * 100)}%`;
    applyFont(s);
    ctx.save();
  });

  body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'lang') pickLanguage(ctx);
    else if (act === 'theme') pickTheme(ctx);
    else if (act === 'sessions') ctx.go('sessions');
    else if (act === 'reminders') ctx.go('reminders');
    else if (act === 'share') share();
    else if (act === 'prayers') ctx.go('prayers');
    else if (act === 'hijri') adjustHijri(ctx, () => ctx.go('settings'));
    else if (act === 'font') pickFont(ctx, fontLabel);
    else if (act === 'reset') {
      const ok = await confirmSheet(t('st.resetAll'), t('st.resetAllMsg'), t('st.resetAll'), true);
      if (!ok) return;
      ctx.state = resetNumbers(ctx.state);
      ctx.save();
      toast(t('st.resetAllDone'));
    }
  });


  async function share() {
    const text = t('st.shareText');
    try {
      if (Capacitor.getPlatform() === 'android') await Floating.share({ text, title: t('st.share') });
      else if (navigator.share) await navigator.share({ title: t('app'), text });
      else { await navigator.clipboard?.writeText(text); toast(text); }
    } catch {
      // closed without sharing
    }
  }

  screen.appendChild(navBar('settings', ctx.go));
  app.appendChild(screen);
}

/** The language list: each in its own name, with the English name under it. */
function pickLanguage(ctx) {
  openSheet(t('st.language'), (sheet, close) => {
    const list = html(`<div class="pick-list lang-list">${LANGS.map((l) => `<button data-lang="${l.id}" aria-pressed="${l.id === lang()}" dir="${l.dir}">
      <span><b>${esc(l.name)}</b><small>${esc(l.en)}</small></span><i>${l.id === lang() ? ICONS.check : ''}</i></button>`).join('')}</div>`);
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lang]');
      if (!b) return;
      ctx.state.settings.lang = b.dataset.lang;
      setLang(b.dataset.lang);
      ctx.save();
      close();
      ctx.go('settings');
    });
    sheet.appendChild(list);
  });
}

/** «نوع الخط»: the built-in typefaces, the person's own font, or add one from the phone. */
function pickFont(ctx, onDone) {
  const s = ctx.state.settings;
  openSheet(t('st.font'), async (sheet, close) => {
    const custom = await customFontName();
    const row = (id, label, fam) => `<button data-font="${id}" aria-pressed="${(s.font || 'default') === id}">
      <span><b>${esc(label)}</b><small lang="ar" dir="rtl" style="font-family:${fam};font-size:20px">سُبْحَانَ اللهِ وَبِحَمْدِهِ</small></span><i>${(s.font || 'default') === id ? ICONS.check : ''}</i></button>`;
    const list = html(`<div class="pick-list lang-list">
      ${FONTS.map((f) => row(f.id, t(f.label), f.dhikr)).join('')}
      ${custom ? row('custom', t('st.font.custom', { name: custom }), "'MasbahatiCustom', serif") : ''}
      <label class="st-add-font"><span>${ICONS.plus} ${t('st.fontAdd')}</span><input type="file" accept=".ttf,.otf,.woff,.woff2,font/*" hidden></label>
      ${custom ? `<button data-unfont class="danger"><span><b>${ICONS.trash} ${t('st.fontRemove')}</b></span></button>` : ''}
    </div>`);
    const choose = async (id) => {
      s.font = id;
      await applyFont(s);
      ctx.save();
      close();
      onDone?.();
    };
    list.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-font]');
      if (b) { choose(b.dataset.font); return; }
      if (e.target.closest('[data-unfont]')) {
        await removeCustomFont();
        if (s.font === 'custom') s.font = 'default';
        await applyFont(s);
        ctx.save();
        close();
        onDone?.();
      }
    });
    list.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      if (await addCustomFont(f)) choose('custom');
      else toast(t('st.fontBad'));
    });
    sheet.appendChild(list);
  });
}

/** «المظهر»: light, dark, or as the phone is set. */
function pickTheme(ctx) {
  const cur = ctx.state.settings.theme || 'light';
  openSheet(t('st.theme'), (sheet, close) => {
    const list = html(`<div class="pick-list lang-list">${['light', 'dark', 'auto'].map((id) => `<button data-theme="${id}" aria-pressed="${id === cur}">
      <span><b>${esc(t(`st.theme.${id}`))}</b></span><i>${id === cur ? ICONS.check : ''}</i></button>`).join('')}</div>`);
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-theme]');
      if (!b) return;
      ctx.state.settings.theme = b.dataset.theme;
      applyTheme(b.dataset.theme);
      ctx.save();
      close();
      ctx.go('settings');
    });
    sheet.appendChild(list);
  });
}
