/**
 * Sounds made in code (no audio files), shaped after the reference video:
 * each tap = a clear wooden bead knock (or another sound the person picks);
 * completion = a quiet chime.
 */

let ctx = null;
let noiseBuf = null;

function audio() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function noise(c) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 1.5), c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function env(g, t, peak, attack, release) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
}

/** The tap sounds a person can choose from (settings.tapSound). The first is the default. */
export const TAP_SOUNDS = [
  { id: 'wood', name: 'خرزة خشب' },
  { id: 'wood2', name: 'خرزة خشب ثقيلة' },
  { id: 'woodwater', name: 'خشب وقطرة ماء' },
  { id: 'drop', name: 'قطرة ماء' },
  { id: 'click', name: 'عدّاد' },
  { id: 'soft', name: 'نغمة هادئة' },
];

function output(c, gain) {
  const out = c.createGain();
  out.gain.value = gain;
  out.connect(c.destination);
  setTimeout(() => out.disconnect(), 700);
  return out;
}

/**
 * A hard wooden bead knocking on another: a sharp click, then the short ring of the wood
 * (a few partials that are not in tune with each other, like a wood block), and a low body.
 */
function wood(c, t, out, pitch = 1, level = 1) {
  // The click of the hit.
  const n = c.createBufferSource();
  n.buffer = noise(c);
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 3200 * pitch;
  bp.Q.value = 0.9;
  const ng = c.createGain();
  env(ng, t, 0.5 * level, 0.0008, 0.012);
  n.connect(bp).connect(ng).connect(out);
  n.start(t, Math.random() * 1.2);
  n.stop(t + 0.03);

  // The ring of the wood.
  const f0 = 1180 * pitch;
  [[1, 0.42, 0.07], [2.43, 0.2, 0.04], [3.97, 0.09, 0.025]].forEach(([ratio, peak, decay]) => {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0 * ratio * 1.015, t);
    o.frequency.exponentialRampToValueAtTime(f0 * ratio, t + 0.02);
    const g = c.createGain();
    env(g, t, peak * level, 0.0015, decay);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + decay + 0.05);
  });

  // The body: a short low knock.
  const k = c.createOscillator();
  k.type = 'triangle';
  k.frequency.setValueAtTime(380 * pitch, t);
  k.frequency.exponentialRampToValueAtTime(240 * pitch, t + 0.04);
  const kg = c.createGain();
  env(kg, t, 0.28 * level, 0.002, 0.045);
  k.connect(kg).connect(out);
  k.start(t);
  k.stop(t + 0.08);
}

/** A water drop: a sine that glides upward. */
function drop(c, t, out, level = 1) {
  const o = c.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(650, t);
  o.frequency.exponentialRampToValueAtTime(1500, t + 0.07);
  const og = c.createGain();
  env(og, t, 0.2 * level, 0.008, 0.16);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + 0.2);
}

/** A hand counter's click: a dry high tick and a small thump. */
function click(c, t, out) {
  const n = c.createBufferSource();
  n.buffer = noise(c);
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 2400;
  const ng = c.createGain();
  env(ng, t, 0.7, 0.001, 0.012);
  n.connect(hp).connect(ng).connect(out);
  n.start(t, Math.random() * 1.2);
  n.stop(t + 0.03);
  const o = c.createOscillator();
  o.type = 'square';
  o.frequency.setValueAtTime(190, t);
  o.frequency.exponentialRampToValueAtTime(90, t + 0.03);
  const og = c.createGain();
  env(og, t, 0.12, 0.001, 0.03);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + 0.05);
}

/** A soft, round note (like a small bowl). */
function soft(c, t, out) {
  [[784, 0.22], [1568, 0.06], [2352, 0.025]].forEach(([f, peak]) => {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = c.createGain();
    env(g, t, peak, 0.006, 0.42);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.5);
  });
}

/** One tasbih. kind = one of TAP_SOUNDS (anything else plays the default). */
export function playTap(kind = 'wood') {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.005;
  if (kind === 'wood2') {
    // one bead of heavier wood: lower and fuller
    wood(c, t, output(c, 1.15), 0.74, 1);
  } else if (kind === 'woodwater') {
    // one bead and a drop at the same moment: heard as one tap
    const out = output(c, 0.85);
    wood(c, t, out);
    drop(c, t + 0.012, out, 0.7);
  } else if (kind === 'drop') {
    drop(c, t, output(c, 1.1), 1.4);
  } else if (kind === 'click') {
    click(c, t, output(c, 0.8));
  } else if (kind === 'soft') {
    soft(c, t, output(c, 0.9));
  } else {
    wood(c, t, output(c, 1.05));
  }
}

export function playComplete() {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.01;
  const out = c.createGain();
  out.gain.value = 0.45;
  out.connect(c.destination);

  [880, 1318.5, 1760, 2637].forEach((f, i) => {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = c.createGain();
    const st = t + i * 0.06;
    env(g, st, 0.3 / (i + 1) + 0.05, 0.01, 1.6);
    o.connect(g).connect(out);
    o.start(st);
    o.stop(st + 1.7);
  });

  // Soft shimmer.
  const n = c.createBufferSource();
  n.buffer = noise(c);
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 6000;
  const ng = c.createGain();
  env(ng, t, 0.05, 0.3, 0.9);
  n.connect(hp).connect(ng).connect(out);
  n.start(t);
  n.stop(t + 1.3);

  setTimeout(() => out.disconnect(), 2000);
}
