/** Sonido sintetizado: sin archivos. Efectos cortos y una caja de música tranquila. */
import { profile } from '../session/profile.js';

/** @type {AudioContext|null} */
let ctx = null;
/** @type {GainNode} */
let effects;
/** @type {GainNode} */
let music;

const hz = (/** @type {number} */ midi) => 440 * 2 ** ((midi - 69) / 12);

/** Los navegadores solo permiten audio tras un toque. */
export function unlockAudio() {
  if (ctx) {
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return;
  }
  try {
    ctx = new AudioContext();
  } catch {
    return;
  }
  effects = new GainNode(ctx, { gain: 0.22 });
  music = new GainNode(ctx, { gain: 0 });
  effects.connect(ctx.destination);
  music.connect(ctx.destination);
  startSea();
  applyVolume();
  scheduleMusic();
  document.addEventListener('visibilitychange', () => (document.hidden ? ctx?.suspend() : ctx?.resume())?.catch(() => {}));
}

export function applyVolume() {
  if (!ctx) return;
  effects.gain.value = profile.sound ? 0.22 : 0;
  music.gain.setTargetAtTime(profile.music ? 0.07 : 0, ctx.currentTime, 0.4);
}

/** @param {AudioNode} output @param {number} midi @param {number} at @param {number} length @param {OscillatorType} type @param {number} [volume] */
function note(output, midi, at, length, type, volume = 1) {
  if (!ctx) return;
  const osc = new OscillatorNode(ctx, { type, frequency: hz(midi) });
  const env = new GainNode(ctx, { gain: 0 });
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(volume, at + 0.008);
  env.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(env).connect(output);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

/** Cada efecto: [nota, inicio, duración, onda, volumen]. @type {Record<string, [number, number, number, OscillatorType, number][]>} */
const EFFECTS = {
  tap: [[76, 0, 0.06, 'square', 0.25]],
  mark: [[64, 0, 0.04, 'square', 0.18]],
  select: [[72, 0, 0.07, 'triangle', 0.8], [79, 0.05, 0.09, 'triangle', 0.8]],
  reveal: [[67, 0, 0.08, 'square', 0.25], [71, 0.06, 0.08, 'square', 0.25], [74, 0.12, 0.16, 'triangle', 0.8]],
  draw: [[55, 0, 0.1, 'triangle', 0.6], [60, 0.07, 0.1, 'triangle', 0.6], [64, 0.14, 0.12, 'triangle', 0.7]],
  whoosh: [[84, 0, 0.05, 'sine', 0.35], [79, 0.04, 0.07, 'sine', 0.3], [74, 0.09, 0.09, 'sine', 0.25]],
  tick: [[69, 0, 0.06, 'triangle', 0.7]],
  charge: [[57, 0, 0.5, 'triangle', 0.6], [58, 0.12, 0.4, 'triangle', 0.4]],
  sort: [[60, 0, 0.09, 'triangle', 0.9], [67, 0.08, 0.14, 'triangle', 0.9]],
  yes: [[76, 0, 0.1, 'triangle', 0.9], [83, 0.09, 0.22, 'triangle', 0.9]],
  no: [[62, 0, 0.12, 'triangle', 0.9], [57, 0.1, 0.22, 'triangle', 0.9]],
  turn: [[72, 0, 0.1, 'triangle', 0.8], [76, 0.09, 0.1, 'triangle', 0.8], [79, 0.18, 0.2, 'triangle', 0.8]],
  call: [[55, 0, 0.35, 'square', 0.3], [62, 0.05, 0.35, 'square', 0.3], [67, 0.1, 0.5, 'square', 0.3]],
  light: [[79, 0, 0.12, 'triangle', 0.9], [86, 0.05, 0.3, 'triangle', 0.7]],
  fail: [[60, 0, 0.18, 'square', 0.3], [56, 0.16, 0.18, 'square', 0.3], [51, 0.32, 0.5, 'square', 0.3]],
  win: [[67, 0, 0.14, 'square', 0.3], [72, 0.13, 0.14, 'square', 0.3], [76, 0.26, 0.14, 'square', 0.3], [79, 0.39, 0.6, 'square', 0.3], [72, 0.39, 0.6, 'triangle', 0.7], [84, 0.6, 0.7, 'triangle', 0.6]],
  error: [[52, 0, 0.09, 'square', 0.25], [52, 0.12, 0.09, 'square', 0.25]],
  emote: [[81, 0, 0.05, 'triangle', 0.8], [85, 0.06, 0.09, 'triangle', 0.8]],
};

/** @param {keyof typeof EFFECTS} name @param {number} [shift] semitonos */
export function play(name, shift = 0) {
  if (!ctx || !profile.sound || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  for (const [midi, delay, length, type, volume] of EFFECTS[name]) note(effects, midi + shift, now + delay, length, type, volume);
}

/** @param {number|number[]} pattern */
export function vibrate(pattern) {
  if (profile.vibration) navigator.vibrate?.(pattern);
}

const CHORDS = [[45, 60, 64, 67], [41, 57, 60, 64], [48, 60, 64, 67], [43, 59, 62, 67]];
const SCALE = [72, 74, 76, 79, 81, 84];
const BEAT = 0.42;

/** Compone de a un compás por adelantado: acordes fijos y melodía al azar. */
function scheduleMusic() {
  let bar = 0;
  let start = 0;
  setInterval(() => {
    if (!ctx || !profile.music || ctx.state !== 'running') return;
    if (start < ctx.currentTime) start = ctx.currentTime + 0.1;
    if (start - ctx.currentTime > BEAT * 4) return;
    const [bass, ...chord] = CHORDS[Math.floor(bar / 2) % CHORDS.length];
    note(music, bass, start, BEAT * 7, 'triangle', 1.1);
    for (let beat = 0; beat < 8; beat++) {
      const at = start + beat * BEAT;
      note(music, chord[[0, 1, 2, 1, 0, 2, 1, 2][beat]], at, BEAT * 1.6, 'triangle', 0.45);
      if (Math.random() < (beat % 2 ? 0.18 : 0.42)) note(music, SCALE[Math.floor(Math.random() * SCALE.length)], at, BEAT * 3, 'sine', 0.7);
    }
    start += BEAT * 8;
    bar += 1;
  }, 400);
}

/** Oleaje: ruido filtrado que sube y baja lentamente. */
function startSea() {
  if (!ctx) return;
  const noise = new AudioBuffer({ length: ctx.sampleRate * 3, sampleRate: ctx.sampleRate });
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
  const filter = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 420 });
  const swell = new GainNode(ctx, { gain: 0.5 });
  const tide = new OscillatorNode(ctx, { frequency: 0.11 });
  const depth = new GainNode(ctx, { gain: 0.35 });
  tide.connect(depth).connect(swell.gain);
  source.connect(filter).connect(swell).connect(music);
  source.start();
  tide.start();
}
