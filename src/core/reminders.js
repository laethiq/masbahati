import { t, lang, locale } from '../i18n/index.js';

/**
 * Reminder = { id, sessionId, hour, minute, days: number[] (0 = Sunday … 6 = Saturday), enabled }.
 */

export function isValidReminder(r) {
  return (
    Number.isInteger(r.hour) && r.hour >= 0 && r.hour <= 23 &&
    Number.isInteger(r.minute) && r.minute >= 0 && r.minute <= 59 &&
    Array.isArray(r.days) && r.days.length > 0 && r.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)
  );
}

/** True during the reminder's minute on one of its days. */
export function isDue(r, now) {
  return Boolean(r.enabled) && r.days.includes(now.getDay()) && now.getHours() === r.hour && now.getMinutes() === r.minute;
}

/** The next moment (strictly after `now`) the reminder fires, or null if disabled. */
export function nextFire(r, now) {
  if (!r.enabled || !isValidReminder(r)) return null;
  for (let add = 0; add <= 7; add++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add, r.hour, r.minute, 0, 0);
    if (d > now && r.days.includes(d.getDay())) return d;
  }
  return null;
}

/** One weekly Capacitor LocalNotifications entry per chosen day. Capacitor weekday: 1 = Sunday … 7 = Saturday. */
export function toCapacitorSchedules(r, sessionName, numericBase) {
  return [...r.days].sort((a, b) => a - b).map((day) => ({
    id: numericBase * 10 + day + 1,
    title: t('app'),
    body: t('r.body', { name: sessionName }),
    schedule: { on: { weekday: day + 1, hour: r.hour, minute: r.minute }, allowWhileIdle: true },
    extra: { sessionId: r.sessionId },
  }));
}

export const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

/** A weekday's name in the app's language (0 = Sunday). */
export function dayName(d, style = 'long') {
  if (lang() === 'ar' && style === 'long') return DAY_NAMES[d];
  // 2026-11-29 was a Sunday.
  return new Intl.DateTimeFormat(locale(), { weekday: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 10, 29 + d)));
}

/** "6:00 ص" style time for display (the language's own way elsewhere). */
export function formatTime(hour, minute) {
  if (lang() !== 'ar') {
    return new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 1, hour, minute)));
  }
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const suffix = hour < 12 ? 'ص' : 'م';
  return `${h12}:${String(minute).padStart(2, '0')} ${suffix}`;
}
