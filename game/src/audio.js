// Tiny WebAudio synth: card snaps, flips, hits and a victory flourish.
// No audio files — every sound is oscillators and filtered noise.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensureCtx()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain = 0.08, delay = 0) {
  if (muted || !ensureCtx()) return;
  const t = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(amp).connect(ctx.destination);
  src.start(t);
}

const sfx = {
  pick() { tone(520, 0.07, 'triangle', 0.06, 760); },
  play() { noiseBurst(0.09, 0.1); tone(210, 0.12, 'triangle', 0.1, 140); },
  flip() { noiseBurst(0.06, 0.05); tone(880, 0.08, 'sine', 0.05, 1320); },
  hit(big) { tone(big ? 90 : 130, 0.28, 'sawtooth', 0.14, 45); noiseBurst(0.18, 0.12); },
  shield() { tone(340, 0.16, 'square', 0.05, 510); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.22, 'sine', 0.08, null, 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.11, null, i * 0.15)); },
};
