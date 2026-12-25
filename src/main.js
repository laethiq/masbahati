// Full font files (unicode-range keeps only the needed parts loading): Arabic letters and digits.
import '@fontsource/aref-ruqaa/400.css';
import '@fontsource/aref-ruqaa/700.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import './styles.css';
import './scenes/scenes.css';

import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { loadState, saveState } from './core/store.js';
import { tap, clampProgress, sessionTarget } from './core/session.js';
import { skyStep } from './core/sky.js';
import { addCount } from './core/stats.js';
import { localDateKey } from './core/date.js';
import { consumeFloating, onLockStopped, syncFloating } from './platform/floating.js';
import { voiceSupported, startVoice, stopVoice, voiceOn, voiceNative, voiceAlive, heard } from './platform/voice.js';
import { startReminderEngine } from './platform/notify.js';
import { mountCounter } from './ui/counter.js';
import { mountSessions, mountEditor } from './ui/sessions.js';
import { mountHistory } from './ui/history.js';
import { mountReminders } from './ui/reminders.js';
import { mountNames } from './ui/names.js';
import { mountSettings } from './ui/settings.js';
import { mountDuas, mountDua } from './ui/duas.js';
import { mountHome } from './ui/home.js';
import { mountPrayers } from './ui/prayers.js';
import { mountOccasions } from './ui/occasions.js';
import { applyFont } from './ui/fonts.js';
import { scheduleAdhan } from './platform/adhan.js';
import { applyTheme } from './ui/theme.js';
import { setLang, t } from './i18n/index.js';
import { toast } from './ui/dom.js';
import { setAwake } from './platform/awake.js';

const SCREENS = {
  home: mountHome,
  prayers: mountPrayers,
  occasions: mountOccasions,
  counter: mountCounter,
  sessions: mountSessions,
  editor: mountEditor,
  history: mountHistory,
  reminders: mountReminders,
  names: mountNames,
  settings: mountSettings,
  duas: mountDuas,
  dua: mountDua,
};

const app = document.getElementById('app');
let cleanup = null;
let saveTimer = null;

const ctx = {
  state: loadState(),
  save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 250);
    if (voiceNative()) pushToPhone();
  },
  screen: 'home',
  go(screen, params) {
    ctx.screen = screen;
    cleanup?.();
    cleanup = null;
    app.innerHTML = '';
    cleanup = (SCREENS[screen] || SCREENS.home)(app, ctx, params) || null;
  },
  remindersChanged() {},
};

function flush() {
  clearTimeout(saveTimer);
  saveTimer = null;
  saveState(ctx.state);
}

/** While the phone listens by voice, it follows the app's progress (which dhikr to listen for). */
let pushQueued = false;
function pushToPhone() {
  if (pushQueued) return;
  pushQueued = true;
  setTimeout(() => {
    pushQueued = false;
    const s = ctx.state.sessions.find((x) => x.id === ctx.state.lastSessionId);
    if (s) syncFloating(s, clampProgress(s, ctx.state.progress[s.id]), ctx.state.settings, ctx.autoMs?.() ?? 0);
  }, 0);
}

// The app speaks the chosen language (Arabic for everyone who had the app before languages came).
setLang(ctx.state.settings.lang);
applyTheme(ctx.state.settings.theme);
applyFont(ctx.state.settings);
// The adhan alarms for the coming week (set again every time the app opens or comes back).
scheduleAdhan(ctx.state);

addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush();
  else if (ctx.state.settings.awake) setAwake(true); // the browser drops the wake lock when hidden
});

ctx.remindersChanged = startReminderEngine(
  () => ctx.state,
  (sessionId) => {
    if (!ctx.state.sessions.some((s) => s.id === sessionId)) return;
    ctx.state.lastSessionId = sessionId;
    ctx.save();
    ctx.go('counter');
  },
);

/** Counts n tasbih for a session without the counter screen (bubble, voice in the background). */
function applyTaps(sessionId, n) {
  const s = ctx.state.sessions.find((x) => x.id === sessionId);
  if (!s || n <= 0) return false;
  let p = clampProgress(s, ctx.state.progress[s.id]);
  const day = localDateKey(new Date());
  const perTap = 1 / (sessionTarget(s) ?? 99);
  for (let i = 0; i < n; i++) {
    const t = tap(s, p);
    p = t.progress;
    ctx.state.stats = addCount(ctx.state.stats, day, t.item.text, 1);
    const now = Date.now();
    const finished = t.events.includes('sessionComplete');
    ctx.state.sky = finished ? { level: 1, at: now } : skyStep(ctx.state.sky, now, perTap);
    ctx.state.lastDone = finished ? { sessionId: s.id, at: now } : null;
  }
  ctx.state.progress[s.id] = p;
  ctx.state.lastSessionId = s.id;
  ctx.save();
  return true;
}

/** Replays the taps made in the floating bubble or heard with the screen off (Android). */
async function applyFloatingTaps() {
  const r = await consumeFloating();
  // The session was finished while away (or ✕ was pressed in the player): the app's «تلقائي» stops too.
  if (r?.autoEnded) ctx.stopAuto?.();
  if (!r || !r.taps) return 0;
  const changed = applyTaps(r.sessionId, r.taps);
  if (changed) flush();
  // How many were counted while away (the screen off, the bubble, the lock screen), to show it.
  return changed ? r.taps : 0;
}

// ---------- «صوتي»: counting by voice ----------
const currentSession = () => ctx.state.sessions.find((x) => x.id === ctx.state.lastSessionId);
const voiceHooks = {
  key() {
    const s = currentSession();
    if (!s) return null;
    return s.items[clampProgress(s, ctx.state.progress[s.id]).index]?.text ?? null;
  },
  tap() {
    // The counter screen draws it (gold text); elsewhere in the app it is just counted.
    if (ctx.counterVoiceTap) ctx.counterVoiceTap();
    else applyTaps(ctx.state.lastSessionId, 1);
  },
  state(st) {
    ctx.voiceState = st;
    if (st === 'denied' || st === 'unavailable') {
      ctx.state.settings.voice = false;
      ctx.save();
    }
    ctx.onVoiceState?.(st);
  },
};

ctx.voiceSupported = voiceSupported;
// Dev only (npm run dev): lets a test feed speech without a microphone.
if (import.meta.env.DEV) window.__masbahati = { hear: (text, seg = 'dev') => heard(voiceHooks, seg, text) };
ctx.voiceOn = voiceOn;
ctx.toggleVoice = async (on) => {
  ctx.state.settings.voice = on;
  ctx.save();
  if (!on) {
    stopVoice();
    voiceHooks.state('off');
    return true;
  }
  const s = currentSession();
  const ok = await startVoice(voiceHooks, s, clampProgress(s, ctx.state.progress[s.id]), ctx.state.settings);
  // Anything the phone counted before the app was listening (app just opened): take it now,
  // so the phone and the app agree on which dhikr comes next.
  if (ok && voiceNative() && (await applyFloatingTaps()) && ctx.screen === 'counter' && !document.querySelector('.backdrop')) {
    ctx.go('counter');
  }
  return ok;
};

// Android back button: close an open sheet, else go back to the tasbih, else leave the app.
if (Capacitor.isNativePlatform()) {
  App.addListener('backButton', () => {
    const sheet = document.querySelector('.backdrop');
    if (sheet) sheet.remove();
    else if (ctx.backHook?.()) { /* the screen went back inside itself */ }
    else if (ctx.screen === 'editor') ctx.go('sessions');
    else if (ctx.screen === 'reminders') ctx.go('settings');
    else if (ctx.screen === 'dua') ctx.go('duas');
    else if (ctx.screen === 'counter') ctx.go('sessions');
    else if (ctx.screen !== 'home') ctx.go('home');
    else { flush(); App.exitApp(); }
  });
  onLockStopped(() => ctx.lockStopped?.());
  App.addListener('pause', () => {
    ctx.holdAuto?.(true);
    flush();
    // The bubble (if it is on) continues from where the app is now.
    const s = ctx.state.sessions.find((x) => x.id === ctx.state.lastSessionId);
    if (s) syncFloating(s, clampProgress(s, ctx.state.progress[s.id]), ctx.state.settings, ctx.autoMs?.() ?? 0);
  });
  App.addListener('resume', async () => {
    const changed = await applyFloatingTaps();
    ctx.holdAuto?.(false);
    // «إيقاف» was pressed in the notification while the app was away.
    if (!(await voiceAlive())) {
      ctx.state.settings.voice = false;
      ctx.save();
      voiceHooks.state('off');
    }
    if (changed && ctx.screen === 'counter' && !document.querySelector('.backdrop')) {
      // The counter is drawn again with the taps made while away; «تلقائي» goes on as it was
      // (0 when the session was finished meanwhile).
      const pace = ctx.autoMs?.() || 0;
      ctx.go('counter');
      if (pace) ctx.startAuto?.(pace);
    }
    if (changed) toast(t('c.awayTaps', { n: changed }));
    scheduleAdhan(ctx.state);
  });
}

// Fonts must be loaded before the ring measures its text (they load lazily otherwise).
const fontsReady = Promise.all([
  document.fonts.load('700 40px "Aref Ruqaa"', 'سبحان الله'),
  document.fonts.load('400 20px "Amiri"', 'الله'),
  document.fonts.load('700 20px "Amiri"', 'الله'),
]).catch(() => {});
Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))])
  .then(() => applyFloatingTaps())
  .catch(() => {})
  .then(() => {
    ctx.go('home');
    if (ctx.state.settings.awake) setAwake(true);
    if (ctx.state.settings.voice && voiceSupported()) ctx.toggleVoice(true);
  });
