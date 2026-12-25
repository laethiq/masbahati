// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/** The browser's speech recogniser and voice, as far as the app uses them. */
class Recognition {
  constructor() { Recognition.last = this; this.listening = false; }
  start() { if (this.listening) throw new Error('already started'); this.listening = true; }
  abort() { if (this.listening) { this.listening = false; this.onend(); } }
}
window.SpeechRecognition = Recognition;
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
globalThis.speechSynthesis = { cancel() {}, speak(u) { this.saying = u; } };

const { startVoice, stopVoice } = await import('../src/platform/voice.js');
const { speak } = await import('../src/platform/speech.js');

describe('«صوتي» does not count what the app itself says', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { stopVoice(); vi.useRealTimers(); });

  it('stops listening while the app speaks, and listens again after it', async () => {
    await startVoice({ key: () => 'الحمد لله', tap() {}, state() {} });
    expect(Recognition.last.listening).toBe(true);
    const words = speak('الحمد لله');
    expect(Recognition.last.listening).toBe(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect(Recognition.last.listening).toBe(false);
    speechSynthesis.saying.onend();
    await words;
    await vi.advanceTimersByTimeAsync(500);
    expect(Recognition.last.listening).toBe(true);
  });

  it('does not start listening again when it was turned off meanwhile', async () => {
    await startVoice({ key: () => 'الحمد لله', tap() {}, state() {} });
    const words = speak('الحمد لله');
    stopVoice();
    speechSynthesis.saying.onend();
    await words;
    await vi.advanceTimersByTimeAsync(500);
    expect(Recognition.last.listening).toBe(false);
  });
});
