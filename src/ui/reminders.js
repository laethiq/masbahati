import { dayName, formatTime, isValidReminder } from '../core/reminders.js';
import { ensurePermission } from '../platform/notify.js';
import { html, esc, confirmSheet, openSheet } from './dom.js';
import { ICONS } from './icons.js';
import { navBar } from './nav.js';
import { t } from '../i18n/index.js';
import { sessionName } from '../i18n/gloss.js';

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
// Show the week starting Saturday, as on Iraqi calendars.
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

function daysLabel(days) {
  if (days.length === 7) return t('r.everyDay');
  return WEEK_ORDER.filter((d) => days.includes(d)).map((d) => dayName(d)).join(' · ');
}

export function mountReminders(app, ctx) {
  const { state } = ctx;
  const screen = html(`<div class="screen">
    <div class="page-head"><button class="icon-btn" data-back aria-label="${t('back')}">${ICONS.back}</button><h1>${t('r.title')}</h1><button class="btn" data-new>${ICONS.plus} ${t('r.add')}</button></div>
    <div class="page-body"></div></div>`);
  const body = screen.querySelector('.page-body');

  function render() {
    body.innerHTML = '';
    if (!state.reminders.length) {
      body.appendChild(html(`<p class="empty">${esc(t('r.empty'))}</p>`));
    }
    for (const r of state.reminders) {
      const s = state.sessions.find((x) => x.id === r.sessionId);
      const card = html(`<div class="card"><div class="row">
        <button class="grow" data-edit style="text-align:start">
          <div class="title">${esc(formatTime(r.hour, r.minute))}</div>
          <div class="meta">${esc(s ? sessionName(s) : '')} · ${esc(daysLabel(r.days))}</div>
        </button>
        <label class="switch"><input type="checkbox" data-on ${r.enabled ? 'checked' : ''} aria-label="${t('r.on')}"></label>
        <button class="icon-btn" data-del aria-label="${t('delete')}">${ICONS.trash}</button>
      </div></div>`);
      card.querySelector('[data-on]').onchange = async (e) => {
        r.enabled = e.target.checked;
        if (r.enabled) await ensurePermission();
        ctx.save();
        ctx.remindersChanged();
      };
      card.querySelector('[data-del]').onclick = async () => {
        if (!(await confirmSheet(t('r.delTitle'), t('r.delMsg'), t('delete'), true))) return;
        state.reminders = state.reminders.filter((x) => x !== r);
        ctx.save();
        ctx.remindersChanged();
        render();
      };
      card.querySelector('[data-edit]').onclick = () => edit(r);
      body.appendChild(card);
    }
  }

  function edit(existing) {
    const now = new Date();
    const draft = existing
      ? { ...existing, days: [...existing.days] }
      : { id: `r${Date.now().toString(36)}`, sessionId: state.lastSessionId, hour: now.getHours(), minute: (now.getMinutes() + 2) % 60, days: [...ALL_DAYS], enabled: true };

    openSheet(existing ? t('r.editTitle') : t('r.newTitle'), (sheet, close) => {
      const form = html(`<div>
        <label class="field"><span>${t('r.session')}</span><select data-session>${state.sessions
          .map((s) => `<option value="${esc(s.id)}" ${s.id === draft.sessionId ? 'selected' : ''}>${esc(sessionName(s))}</option>`)
          .join('')}</select></label>
        <label class="field"><span>${t('r.time')}</span><input type="time" data-time value="${String(draft.hour).padStart(2, '0')}:${String(draft.minute).padStart(2, '0')}"></label>
        <div class="field"><span class="meta">${t('r.days')}</span>
          <div class="chips" data-days>${WEEK_ORDER.map((d) => `<button class="chip" data-d="${d}" aria-pressed="${draft.days.includes(d)}">${esc(dayName(d))}</button>`).join('')}</div>
        </div>
        <p class="meta" data-error style="color:var(--danger);min-height:1.5em"></p>
        <div class="actions"><button class="btn" data-save>${t('save')}</button><button class="btn ghost" data-cancel>${t('cancel')}</button></div>
      </div>`);
      form.querySelector('[data-days]').onclick = (e) => {
        const b = e.target.closest('[data-d]');
        if (!b) return;
        const d = Number(b.dataset.d);
        draft.days = draft.days.includes(d) ? draft.days.filter((x) => x !== d) : [...draft.days, d];
        b.setAttribute('aria-pressed', String(draft.days.includes(d)));
      };
      form.querySelector('[data-cancel]').onclick = close;
      form.querySelector('[data-save]').onclick = async () => {
        draft.sessionId = form.querySelector('[data-session]').value;
        const [h, m] = (form.querySelector('[data-time]').value || '').split(':').map(Number);
        draft.hour = h;
        draft.minute = m;
        if (!isValidReminder(draft)) {
          form.querySelector('[data-error]').textContent = draft.days.length ? t('r.errTime') : t('r.errDays');
          return;
        }
        draft.enabled = true;
        if (existing) Object.assign(existing, draft);
        else state.reminders.push(draft);
        ctx.save();
        close();
        render();
        const ok = await ensurePermission();
        ctx.remindersChanged();
        if (!ok) {
          body.prepend(html(`<p class="card meta" style="color:var(--danger)">${esc(t('r.blocked'))}</p>`));
        }
      };
      sheet.appendChild(form);
    });
  }

  screen.querySelector('[data-new]').onclick = () => edit(null);
  screen.querySelector('[data-back]').onclick = () => ctx.go('settings');
  render();
  screen.appendChild(navBar('settings', ctx.go, true));
  app.appendChild(screen);
}
