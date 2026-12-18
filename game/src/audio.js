// audio.js — tiny WebAudio synth: card snaps, hits, heals, victory flourishes.
// No audio files, no network. Starts on first user gesture.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = c.createGain();
  g.gain.value = gain;
  const f = c.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = 1800;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  deal() { noise(0.09, 0.05); },
  play() { noise(0.07, 0.09); tone(320, 0.12, 'triangle', 0.1, 520); },
  select() { tone(660, 0.06, 'sine', 0.06); },
  attack() { tone(180, 0.16, 'sawtooth', 0.08, 70); noise(0.12, 0.07); },
  hurt() { tone(140, 0.2, 'square', 0.07, 80); },
  death() { tone(420, 0.35, 'triangle', 0.1, 60); noise(0.25, 0.05); },
  heal() { tone(523, 0.18, 'sine', 0.09); tone(784, 0.24, 'sine', 0.09, null, 0.09); },
  buff() { tone(392, 0.14, 'triangle', 0.1); tone(587, 0.2, 'triangle', 0.1, null, 0.08); },
  turn() { tone(440, 0.1, 'sine', 0.07); tone(554, 0.12, 'sine', 0.07, null, 0.08); },
  enrage() { tone(98, 0.6, 'sawtooth', 0.14, 196); tone(147, 0.6, 'sawtooth', 0.1, 294, 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.16)); },
};
