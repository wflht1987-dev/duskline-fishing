// Generated WebAudio effects — no audio files, everything synthesized.
let ctx = null;
let muted = false;

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, freq = 900, delay = 0) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export function playEvent(event) {
  if (muted) return;
  switch (event) {
    case 'cast': noise(0.35, 0.05, 1400); break;
    case 'plop': tone(320, 0.18, 'sine', 0.1, 90); noise(0.12, 0.04, 700); break;
    case 'nibble': tone(520, 0.07, 'sine', 0.04, 380); break;
    case 'bite': tone(880, 0.16, 'square', 0.06, 1320); noise(0.25, 0.09, 900); break;
    case 'hook': tone(440, 0.2, 'triangle', 0.12, 880); noise(0.3, 0.08, 800); break;
    case 'surge': tone(1180, 0.3, 'sawtooth', 0.025, 1560); break;
    case 'reel': tone(1500, 0.03, 'square', 0.015); break;
    case 'catch': [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.09)); break;
    case 'trophy': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.1)); break;
    case 'escape': tone(392, 0.35, 'sine', 0.09, 196); break;
    case 'scare': tone(300, 0.2, 'sine', 0.07, 180); break;
    case 'coin': [988, 1319].forEach((f, i) => tone(f, 0.16, 'square', 0.05, null, i * 0.07)); break;
    case 'buy': [659, 880, 1108].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, null, i * 0.08)); break;
    case 'spot': tone(587, 0.14, 'triangle', 0.07, 740); break;
    case 'dayend': [392, 523, 659].forEach((f, i) => tone(f, 0.4, 'sine', 0.09, null, i * 0.16)); break;
    default: break;
  }
}
