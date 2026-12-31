/**
 * «الأذان» (Android): the coming prayer times go to the phone as exact alarms (AdhanPlugin.java),
 * so the adhan plays with the app closed. The person can choose their own adhan recording.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { adhanPlan } from '../core/praytimes.js';
import { t } from '../i18n/index.js';

export const Adhan = registerPlugin('Adhan');
export const adhanSupported = () => Capacitor.getPlatform() === 'android';

/** Sets the alarms for the next 7 days from the saved place and prayer settings (none when off). */
export async function scheduleAdhan(state) {
  if (!adhanSupported()) return;
  const plan = adhanPlan(state.place, state.prayer, new Date(), 7);
  const items = plan.map((p) => ({
    at: p.at,
    title: t('pr.adhanNow', { name: t(`pr.${p.prayer}`) }),
    text: state.place?.name || '',
  }));
  try { await Adhan.schedule({ items, whenSilent: state.prayer?.whenSilent !== false }); } catch { /* not available */ }
}

/** Reads a chosen audio file as base64 (without the data: prefix). */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export async function setAdhanSound(file) {
  await Adhan.setSound({ data: await fileToBase64(file) });
}

export const clearAdhanSound = () => Adhan.clearSound().catch(() => {});
export const testAdhan = (title, text = '') => Adhan.test({ title, text }).catch(() => {});
export const stopAdhan = () => Adhan.stop().catch(() => {});
