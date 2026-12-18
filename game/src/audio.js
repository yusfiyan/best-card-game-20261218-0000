// EMBER LEDGER sound: short WebAudio oscillator cues, all
// synthesized in code (no audio files, no network).

let audioContext = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(freq, startOffset, duration, type = 'triangle', gainValue = 0.12) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playDealSound() {
  tone(320, 0, 0.09, 'triangle', 0.08);
  tone(430, 0.06, 0.09, 'triangle', 0.07);
}

export function playHitSound(multiplier = 1) {
  tone(180, 0, 0.14, 'sawtooth', 0.1);
  if (multiplier >= 3) tone(520, 0.04, 0.16, 'square', 0.06);
  if (multiplier >= 5) tone(780, 0.09, 0.22, 'square', 0.07);
}

export function playStreakSound() {
  tone(440, 0, 0.1, 'triangle', 0.09);
  tone(554, 0.07, 0.1, 'triangle', 0.09);
  tone(659, 0.14, 0.16, 'triangle', 0.1);
}

export function playShieldSound() {
  tone(240, 0, 0.16, 'sine', 0.11);
  tone(360, 0.05, 0.14, 'sine', 0.08);
}

export function playHealSound() {
  tone(392, 0, 0.14, 'sine', 0.1);
  tone(523, 0.09, 0.2, 'sine', 0.1);
}

export function playBossHitSound() {
  tone(120, 0, 0.2, 'sawtooth', 0.12);
}

export function playWinSound() {
  [392, 523, 659, 784].forEach((freq, i) => tone(freq, i * 0.11, 0.24, 'triangle', 0.11));
}

export function playLoseSound() {
  [330, 262, 196, 147].forEach((freq, i) => tone(freq, i * 0.13, 0.26, 'triangle', 0.1));
}

export function playDraftSound() {
  tone(523, 0, 0.12, 'triangle', 0.09);
  tone(784, 0.08, 0.18, 'triangle', 0.09);
}
