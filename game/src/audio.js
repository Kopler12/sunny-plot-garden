// Sunny Plot — tiny synthesised sounds, no audio files.
// Everything is a WebAudio oscillator or filtered noise burst.

let audioContext = null;

function context() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(freq, dur, type, gain, when = 0) {
  const ctx = context();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + when);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + when);
  osc.stop(ctx.currentTime + when + dur + 0.02);
}

function noiseBurst(dur, gain, filterFreq) {
  const ctx = context();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start();
}

export const sfx = {
  plant() { tone(520, 0.12, 'sine', 0.18); tone(780, 0.14, 'sine', 0.12, 0.06); },
  water() { noiseBurst(0.35, 0.22, 1400); tone(300, 0.2, 'sine', 0.06); },
  harvest() { tone(660, 0.1, 'triangle', 0.2); tone(880, 0.12, 'triangle', 0.2, 0.08); tone(1320, 0.16, 'triangle', 0.16, 0.16); },
  coin() { tone(988, 0.09, 'square', 0.08); tone(1319, 0.18, 'square', 0.08, 0.07); },
  error() { tone(180, 0.16, 'sawtooth', 0.1); },
  day() { tone(392, 0.12, 'triangle', 0.14); tone(523, 0.12, 'triangle', 0.14, 0.1); tone(659, 0.2, 'triangle', 0.14, 0.2); },
  wither() { tone(220, 0.25, 'sawtooth', 0.08); tone(165, 0.3, 'sawtooth', 0.08, 0.12); },
};
