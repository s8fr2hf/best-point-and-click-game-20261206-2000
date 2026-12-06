// Every sound in the game is synthesised with WebAudio: wind off the sea,
// a small music-box tune, and the clicks, chimes and creaks of play. No
// audio file is loaded, and nothing starts until the player's first gesture.
let ctx = null;
let master = null;
let muted = false;
let windNodes = null;
let tuneTimer = null;

// A slow music-box melody in A minor, played as sine notes with a long
// decay. The tune loops forever once the ambience is running.
const TUNE = [
  [880.0, 0], [659.25, 0.5], [523.25, 1.0], [659.25, 1.5],
  [880.0, 2.0], [1046.5, 2.5], [880.0, 3.0], [659.25, 3.5],
  [783.99, 4.0], [659.25, 4.5], [523.25, 5.0], [587.33, 5.5],
  [659.25, 6.0], [523.25, 6.5], [440.0, 7.0], [0, 7.5],
];
const TUNE_LENGTH = 8;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function playTone(freq, at, dur, type = 'sine', vol = 0.2) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(vol, at + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function startWind() {
  if (!ctx || windNodes) return;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
  lfo.start();
  windNodes = { src, lfo };
}

function startTune() {
  if (!ctx || tuneTimer !== null) return;
  let step = 0;
  const tick = () => {
    if (!ctx) return;
    const now = ctx.currentTime + 0.05;
    for (const [freq, offset] of TUNE) {
      if (freq > 0) playTone(freq, now + offset, 1.4, 'sine', 0.055);
    }
    step += 1;
  };
  tick();
  tuneTimer = window.setInterval(tick, TUNE_LENGTH * 1000);
}

/** Begin the ambience after the player's first click or key press. */
export function startAmbience() {
  const audio = ensureContext();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume().catch(() => {});
  startWind();
  startTune();
}

export function setMuted(value) {
  muted = value;
  if (master && ctx) master.gain.setTargetAtTime(value ? 0 : 0.5, ctx.currentTime, 0.05);
}

/** Named sound effects, all short synth gestures. */
export function playSfx(name) {
  const audio = ensureContext();
  if (!audio || audio.state !== 'running') return;
  const now = audio.currentTime;
  if (name === 'click') {
    playTone(740, now, 0.07, 'triangle', 0.12);
  } else if (name === 'pickup') {
    playTone(660, now, 0.12, 'sine', 0.16);
    playTone(990, now + 0.09, 0.2, 'sine', 0.16);
  } else if (name === 'unlock') {
    playTone(220, now, 0.1, 'square', 0.08);
    playTone(330, now + 0.12, 0.1, 'square', 0.08);
    playTone(440, now + 0.24, 0.22, 'square', 0.08);
  } else if (name === 'door') {
    playTone(140, now, 0.5, 'sawtooth', 0.05);
    playTone(90, now + 0.1, 0.6, 'sawtooth', 0.05);
  } else if (name === 'strike') {
    playTone(1800, now, 0.05, 'square', 0.06);
    playTone(1200, now + 0.05, 0.08, 'square', 0.05);
  } else if (name === 'chime') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      playTone(freq, now + i * 0.13, 0.7, 'sine', 0.15);
    });
  } else if (name === 'meow') {
    playTone(620, now, 0.18, 'triangle', 0.1);
    playTone(880, now + 0.16, 0.25, 'triangle', 0.1);
  } else if (name === 'deny') {
    playTone(196, now, 0.15, 'triangle', 0.1);
  }
}
