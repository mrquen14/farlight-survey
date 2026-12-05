// Every sound is synthesised with WebAudio: an engine rumble from filtered noise, scanner chirps, a
// chime for each find, a deeper bell for a key, impacts, warnings, and the win and loss cadences.

let ctx = null;
let master = null;
let engine = null;
let retro = null;
let scanHum = null;
let muted = false;

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < data.length; i += 1) {
    brown = (brown + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = brown * 3.5;
  }
  return buffer;
}

function loopNoise(freq, q) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(2);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  src.connect(filter).connect(gain).connect(master);
  src.start();
  return { gain, filter };
}

/** Starts the audio graph; must be called from a user gesture. Safe to call again. */
export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return;
  try {
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    engine = loopNoise(380, 1.5);
    retro = loopNoise(1800, 0.8);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 660;
    const g = ctx.createGain();
    g.gain.value = 0;
    osc.connect(g).connect(master);
    osc.start();
    scanHum = { osc, gain: g };
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, start, length, type = 'sine', volume = 0.2, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

function thump(volume, length) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(length);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + length);
  src.connect(filter).connect(g).connect(master);
  src.start();
}

/** Continuous sounds that follow the ship's state every frame. */
export function updateEngineSound(ship, scanner, active) {
  if (!ctx) return;
  const now = ctx.currentTime;
  engine.gain.gain.setTargetAtTime(active && ship.thrusting ? 0.55 : 0, now, 0.06);
  engine.filter.frequency.setTargetAtTime(ship.thrusting ? 520 : 300, now, 0.2);
  retro.gain.gain.setTargetAtTime(active && ship.braking ? 0.12 : 0, now, 0.05);
  scanHum.gain.gain.setTargetAtTime(active && scanner.active ? 0.05 : 0, now, 0.05);
  if (scanner.active) scanHum.osc.frequency.setTargetAtTime(500 + scanner.progress * 600, now, 0.05);
}

/** One-off sounds for the world's events this tick. */
export function playEvents(events) {
  if (!ctx) return;
  for (const e of events) {
    switch (e.type) {
      case 'scanStart': tone(880, 0, 0.12, 'triangle', 0.15); tone(1320, 0.08, 0.12, 'triangle', 0.12); break;
      case 'find': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.5, 'sine', 0.16)); break;
      case 'key': [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 1.2, 'triangle', 0.15)); tone(196, 0, 1.6, 'sine', 0.2); break;
      case 'gateAwake': [262, 330, 392, 523].forEach((f, i) => tone(f, 0.6 + i * 0.05, 2.5, 'sawtooth', 0.04)); break;
      case 'contact': tone(1200, 0, 0.08, 'square', 0.04); tone(1600, 0.06, 0.08, 'square', 0.03); break;
      case 'deny': case 'scanLost': tone(220, 0, 0.18, 'square', 0.06, 150); break;
      case 'hit': thump(Math.min(1, 0.3 + e.amount * 0.05), 0.35); break;
      case 'warn': tone(440, 0, 0.15, 'square', 0.06); tone(440, 0.25, 0.15, 'square', 0.06); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.16, 1.4, 'triangle', 0.14)); break;
      case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.25, 0.8, 'sawtooth', 0.06)); break;
      case 'ui': tone(660, 0, 0.06, 'triangle', 0.08); break;
      default: break;
    }
  }
}
