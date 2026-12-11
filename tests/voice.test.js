import { describe, it, expect } from 'vitest';
import { normalizeSpeech, voiceKey, countMatches, createVoiceCounter } from '../src/core/voice.js';

describe('voice matching', () => {
  it('ignores tashkeel, hamza forms and spacing', () => {
    expect(normalizeSpeech('اللَّهُ أَكْبَرُ')).toBe('الله اكبر');
    expect(countMatches('الحمدلله الحمد لله', voiceKey('الْحَمْدُ لِلَّهِ'))).toBe(2);
  });
  it('counts each time the dhikr is said', () => {
    expect(countMatches('سبحان الله سبحان الله سبحان الله', voiceKey('سُبْحَانَ اللَّهِ'))).toBe(3);
    expect(countMatches('الله اكبر', voiceKey('سُبْحَانَ اللَّهِ'))).toBe(0);
  });
  it('long adhkar are recognised by their first three words', () => {
    expect(voiceKey('لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ')).toBe('لاحولولا');
    expect(countMatches('لا حول ولا قوه الا بالله', voiceKey('لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ'))).toBe(1);
  });
  it('a growing transcript only counts the new ones', () => {
    const c = createVoiceCounter();
    const key = voiceKey('سُبْحَانَ اللَّهِ');
    expect(c.feed('s1', 'سبحان', key)).toBe(0);
    expect(c.feed('s1', 'سبحان الله', key)).toBe(1);
    expect(c.feed('s1', 'سبحان الله سبحان الله', key)).toBe(1);
    expect(c.feed('s1', 'سبحان الله سبحان الله', key)).toBe(0);
    expect(c.feed('s2', 'سبحان الله', key)).toBe(1);
  });
  it('after moving to the next dhikr, the same speech counts for the new one only', () => {
    const c = createVoiceCounter();
    c.feed('s1', 'سبحان الله', voiceKey('سُبْحَانَ اللَّهِ'));
    expect(c.feed('s1', 'سبحان الله الحمد لله', voiceKey('الْحَمْدُ لِلَّهِ'))).toBe(1);
  });
});
