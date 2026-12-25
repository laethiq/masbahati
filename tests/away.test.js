// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// The phone's side and the drawing are left out: what is tested is what the counter asks the phone to do.
const { calls, log, voice } = vi.hoisted(() => {
  const calls = [];
  return {
    calls,
    log: (name) => (...args) => { calls.push([name, ...args]); return Promise.resolve(true); },
    voice: { slow: false, end: null }, // slow: the words last until end() is called
  };
});
vi.mock('../src/platform/floating.js', () => ({
  floatingSupported: () => true,
  floatingRunning: async () => false,
  floatStatus: async () => ({ addFailed: false, closed: true, xiaomi: false, trace: '', crash: '' }),
  lockRunning: async () => calls.findLastIndex((c) => c[0] === 'startLock') > calls.findLastIndex((c) => c[0] === 'stopLock'),
  startLock: log('startLock'), stopLock: log('stopLock'), readyAuto: log('readyAuto'),
  canFloat: log('canFloat'), requestFloatPermission: log('x'), startFloating: log('x'), stopFloating: log('x'),
  floatClear: log('x'), shareText: log('x'), openAppPermissions: log('x'),
}));
vi.mock('../src/platform/speech.js', () => ({
  speak(...args) {
    calls.push(['speak', ...args]);
    if (!voice.slow) return Promise.resolve();
    return new Promise((r) => { voice.end = () => { voice.end = null; r(); }; });
  },
  isSpeaking: () => !!voice.end,
  stopSpeaking: log('stopSpeaking'), speechSupported: () => true, speechState: async () => 1, openSpeechSettings() {},
}));
vi.mock('../src/platform/notify.js', () => ({ ensurePermission: log('permission') }));
vi.mock('../src/platform/haptics.js', () => ({ vibrate() {} }));
vi.mock('../src/platform/awake.js', () => ({ setAwake: log('awake') }));
vi.mock('../src/audio/sounds.js', async (real) => ({ ...(await real()), playTap() {}, playComplete() {} }));
vi.mock('../src/scenes/index.js', () => ({
  SCENES: { garden: {} }, THUMBS: {},
  createScene: () => ({ update() {}, complete() {}, reset() {}, destroy() {} }),
}));

import { mountCounter } from '../src/ui/counter.js';
import { loadState } from '../src/core/store.js';
import { DONE_SAY } from '../src/data/adhkar.js';

const session = () => ({
  id: 'mine', name: 'جلستي', scene: 'garden',
  items: [{ text: 'سبحان الله', target: 3 }, { text: 'الحمد لله', target: 2 }],
});

let ctx;
let unmount;
let now;
const $ = (sel) => document.querySelector(sel);
const click = (sel) => $(sel).dispatchEvent(new Event('click', { bubbles: true }));
const settle = () => vi.advanceTimersByTimeAsync(0);
const named = (name) => calls.filter((c) => c[0] === name);
const last = (name) => named(name).at(-1);
const button = () => $('[data-act="away"]');
/** One tasbih by hand, `ms` after the one before. */
async function tapAfter(ms = 0) {
  now += ms;
  $('.tapzone').dispatchEvent(new Event('pointerdown', { bubbles: true }));
  await settle();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
  now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  SVGElement.prototype.getScreenCTM = () => null;
  document.body.innerHTML = '<div id="app"></div><div id="fx"></div>';
  calls.length = 0;
  Object.assign(voice, { slow: false, end: null });
  const state = loadState({ getItem: () => null, setItem() {} }, () => 'ar');
  state.sessions = [session()];
  state.lastSessionId = 'mine';
  ctx = { state, screen: 'counter', save: vi.fn(), go: vi.fn(), voiceSupported: () => false, voiceOn: () => false };
  unmount = mountCounter($('#app'), ctx);
  calls.length = 0;
});
afterEach(() => { unmount(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('«بالخلفية»: auto and the lock screen in one go', () => {
  it('starts both at the chosen pace', async () => {
    click('[data-act="away"]');
    click('.auto-sheet [data-ms="3000"]');
    click('.auto-sheet [data-start]');
    await settle();
    expect(last('readyAuto')[4]).toBe(3000);
    expect(named('startLock')).toHaveLength(1);
    expect(last('startLock').slice(4)).toEqual([3000, true]);
    expect(button().getAttribute('aria-pressed')).toBe('true');
  });

  it('asks for the permission before anything counts: the question sends the app away for a moment', async () => {
    click('[data-act="away"]');
    click('.auto-sheet [data-start]');
    await settle();
    const names = calls.map((c) => c[0]);
    expect(names.indexOf('permission')).toBeGreaterThan(-1);
    expect(calls.slice(0, names.indexOf('permission')).some((c) => c[0] === 'startLock' || (c[0] === 'readyAuto' && c[4] > 0))).toBe(false);
  });

  it('«تعلّم قراءتي»: four taps at the person\'s own pace, then both start by themselves', async () => {
    ctx.state.sessions[0].items[0].target = 33;
    click('[data-act="away"]');
    click('.auto-sheet [data-learn]');
    await settle();
    await tapAfter();
    await tapAfter(2500);
    await tapAfter(2500);
    expect(named('startLock')).toHaveLength(0);
    await tapAfter(2500);
    expect(last('startLock').slice(4)).toEqual([2500, true]);
    expect(button().getAttribute('aria-pressed')).toBe('true');
  });

  it('the plain «تلقائي» still learns and starts without the lock screen', async () => {
    ctx.state.sessions[0].items[0].target = 33;
    click('[data-act="auto"]');
    click('.auto-sheet [data-learn]');
    for (let i = 0; i < 4; i++) await tapAfter(2000);
    expect(last('readyAuto')[4]).toBe(2000);
    expect(named('startLock')).toHaveLength(0);
  });

  async function started() {
    click('[data-act="away"]');
    click('.auto-sheet [data-start]');
    await settle();
  }

  it('pressed again, it stops both at once', async () => {
    await started();
    click('[data-act="away"]');
    await settle();
    expect(last('readyAuto')[4]).toBe(0);
    expect(named('stopLock')).toHaveLength(1);
    expect(button().getAttribute('aria-pressed')).toBe('false');
    expect($('.auto-sheet')).toBeNull();
  });

  it('stopping «تلقائي» stops the lock screen that came with it', async () => {
    await started();
    click('[data-act="auto"]');
    click('.auto-sheet [data-stop]');
    await settle();
    expect(named('stopLock')).toHaveLength(1);
    expect(button().getAttribute('aria-pressed')).toBe('false');
  });

  it('the session is finished: both stop', async () => {
    await started();
    for (let i = 0; i < 5; i++) await tapAfter(1000);
    expect(last('readyAuto')[4]).toBe(0);
    expect(named('stopLock')).toHaveLength(1);
  });

  it('stays on when the counter is only drawn again (back from the screen being off)', async () => {
    await started();
    unmount();
    unmount = mountCounter($('#app'), ctx);
    ctx.startAuto(2000);
    await settle();
    expect(named('stopLock')).toHaveLength(0);
    expect([...document.querySelectorAll('[data-act="away"]')].at(-1).getAttribute('aria-pressed')).toBe('true');
  });

  it('from the moment the app is left the phone counts, and the app does not, until it is back', async () => {
    click('[data-act="away"]');
    click('.auto-sheet [data-ms="1000"]');
    click('.auto-sheet [data-start]');
    await settle();
    ctx.holdAuto(true); // the app's «pause»: a moment before the page itself is hidden
    await vi.advanceTimersByTimeAsync(5000);
    expect(ctx.state.progress.mine?.count ?? 0).toBe(0);
    ctx.holdAuto(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(ctx.state.progress.mine.count).toBe(1);
  });

  it('leaving the counter for another screen stops both', async () => {
    await started();
    ctx.screen = 'home';
    unmount();
    expect(last('readyAuto')[4]).toBe(0);
    expect(named('stopLock')).toHaveLength(1);
  });

  it('stopped with ✕ on the lock screen: the app does not go on counting when it is opened again', async () => {
    await started();
    calls.push(['stopLock']);
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();
    expect(last('readyAuto')[4]).toBe(0);
    expect(button().getAttribute('aria-pressed')).toBe('false');
  });

  it('…nor when the counter is drawn again with the taps made meanwhile', async () => {
    await started();
    calls.push(['stopLock']);
    document.dispatchEvent(new Event('visibilitychange'));
    unmount();
    $('#app').innerHTML = ''; // main.js: ctx.go()
    unmount = mountCounter($('#app'), ctx);
    ctx.startAuto(2000);
    await settle();
    expect(last('readyAuto')[4]).toBe(0);
    expect(button().getAttribute('aria-pressed')).toBe('false');
  });

  it('stopped with ✕ in the phone\'s player while the app is on screen: the app stops at once', async () => {
    await started();
    calls.push(['stopLock']);
    ctx.lockStopped(); // main.js: the phone tells the app
    await settle();
    expect(last('readyAuto')[4]).toBe(0);
    expect(button().getAttribute('aria-pressed')).toBe('false');
    expect($('[data-act="lock"]').getAttribute('aria-pressed')).toBe('false');
  });
});

describe('«ذكّرني بالذكر الجاي» in the app', () => {
  const said = () => named('speak').map((c) => c[1]);

  it('says the next dhikr once, and the end once', async () => {
    ctx.state.settings.nextVoice = true;
    for (let i = 0; i < 5; i++) await tapAfter(1000);
    expect(said()).toEqual(['الحمد لله', DONE_SAY]);
  });

  it('gives the person a full beat after the words, before the next tasbih is counted', async () => {
    ctx.state.settings.nextVoice = true;
    ctx.state.sessions[0].items[0].target = 1;
    voice.slow = true;
    click('[data-act="auto"]');
    click('.auto-sheet [data-start]');
    await vi.advanceTimersByTimeAsync(2000); // «سبحان الله» is finished: «الحمد لله» is being said
    expect(said()).toEqual(['الحمد لله']);
    await vi.advanceTimersByTimeAsync(1900);
    voice.end();
    await vi.advanceTimersByTimeAsync(1900);
    expect(ctx.state.progress.mine).toEqual({ index: 1, count: 0 });
    await vi.advanceTimersByTimeAsync(200);
    expect(ctx.state.progress.mine).toEqual({ index: 1, count: 1 });
  });

  it('is not cut when the counter is only drawn again, as when the app comes back', async () => {
    ctx.state.settings.nextVoice = true;
    voice.slow = true;
    for (let i = 0; i < 3; i++) await tapAfter(1000);
    expect(said()).toEqual(['الحمد لله']);
    unmount();
    $('#app').innerHTML = ''; // main.js: ctx.go()
    unmount = mountCounter($('#app'), ctx);
    expect(named('stopSpeaking')).toHaveLength(0);
  });

  it('is silent at once when another session is opened, or another screen', async () => {
    ctx.state.sessions.push({ ...session(), id: 'other' });
    ctx.state.lastSessionId = 'other';
    unmount();
    $('#app').innerHTML = '';
    unmount = mountCounter($('#app'), ctx);
    expect(named('stopSpeaking')).toHaveLength(1);
    ctx.screen = 'home';
    unmount();
    expect(named('stopSpeaking')).toHaveLength(2);
  });

  it('says nothing while it is off', async () => {
    for (let i = 0; i < 5; i++) await tapAfter(1000);
    expect(said()).toEqual([]);
  });

  for (const [name, open] of [['«بالخلفية»', 'away'], ['«الصوت»', 'sound']]) {
    it(`is turned on from ${name}, and is heard at once so the phone's voice is known to work`, async () => {
      click(`[data-act="${open}"]`);
      const box = $('.sheet [data-next-voice]');
      box.checked = true;
      box.dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
      expect(ctx.state.settings.nextVoice).toBe(true);
      expect(ctx.save).toHaveBeenCalled();
      expect(said()).toEqual(['الحمد لله']);
    });
  }
});
