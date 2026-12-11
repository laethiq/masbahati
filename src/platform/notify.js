import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { isDue, toCapacitorSchedules } from '../core/reminders.js';
import { t } from '../i18n/index.js';
import { sessionName } from '../i18n/gloss.js';

const native = () => Capacitor.isNativePlatform();

/** Asks for permission to show reminders. On Android also asks for exact alarms so they come on time. */
export async function ensurePermission() {
  if (native()) {
    let p = await LocalNotifications.checkPermissions();
    if (p.display !== 'granted') p = await LocalNotifications.requestPermissions();
    if (p.display !== 'granted') return false;
    try {
      const exact = await LocalNotifications.checkExactNotificationSetting();
      if (exact.exact_alarm !== 'granted') await LocalNotifications.changeExactNotificationSetting();
    } catch {
      // Older Android: exact alarms need no extra permission.
    }
    return true;
  }
  if (!('Notification' in globalThis)) return false;
  if (Notification.permission === 'granted') return true;
  return (await Notification.requestPermission()) === 'granted';
}

/**
 * Keeps scheduled reminders in sync with state. Call the returned `refresh()` after any change.
 * Android: real scheduled notifications (work while the app is closed).
 * Browser: checks every 20 s while the page is open (for testing on the PC).
 */
export function startReminderEngine(getState, onOpenSession) {
  if (native()) {
    LocalNotifications.addListener('localNotificationActionPerformed', (ev) => {
      const id = ev.notification?.extra?.sessionId;
      if (id) onOpenSession(id);
    });
    const refresh = async () => {
      const state = getState();
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      const list = [];
      state.reminders.forEach((r, i) => {
        if (!r.enabled) return;
        const s = state.sessions.find((x) => x.id === r.sessionId);
        if (s) list.push(...toCapacitorSchedules(r, sessionName(s), i + 1));
      });
      if (list.length) await LocalNotifications.schedule({ notifications: list });
    };
    refresh().catch(() => {});
    return () => refresh().catch(() => {});
  }

  const fired = new Set();
  const check = () => {
    const now = new Date();
    const stamp = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}-${now.getMinutes()}`;
    const state = getState();
    for (const r of state.reminders) {
      const key = `${r.id}@${stamp}`;
      if (!isDue(r, now) || fired.has(key)) continue;
      fired.add(key);
      const s = state.sessions.find((x) => x.id === r.sessionId);
      if (!s || !('Notification' in globalThis) || Notification.permission !== 'granted') continue;
      const n = new Notification(t('app'), { body: t('r.body', { name: sessionName(s) }), tag: key });
      n.onclick = () => { globalThis.focus?.(); onOpenSession(s.id); n.close(); };
    }
  };
  setInterval(check, 20000);
  check();
  return check;
}
