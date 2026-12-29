/** Sonido sintetizado: sin archivos. Efectos cortos sobre la música del paisaje. */
import { profile } from '../session/profile.js';
import { Ambient } from './ambient.js';

const EFFECTS_VOLUME = 0.2;
const MUSIC_VOLUME = 0.5;

/** @type {AudioContext|null} */
let ctx = null;
/** @type {GainNode} */
let effects;
/** @type {GainNode} */
let music;
/** @type {Ambient|null} */
let ambient = null;
/** @type {import('../art/landscapes/index.js').Tune} */
let tune = { root: 57, scale: [0, 2, 4, 7, 9], tempo: 1, ambience: [] };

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
  effects = new GainNode(ctx, { gain: EFFECTS_VOLUME });
  music = new GainNode(ctx, { gain: 0 });
  effects.connect(ctx.destination);
  music.connect(ctx.destination);
  Ambient.create(ctx, music, tune).then((created) => {
    ambient = created;
    ambient.change(tune); // por si el paisaje cambió mientras se preparaba
  });
  applyVolume();
  setInterval(() => { if (profile.music && ctx?.state === 'running') ambient?.tick(); }, 400);
  document.addEventListener('visibilitychange', () => (document.hidden ? ctx?.suspend() : ctx?.resume())?.catch(() => {}));
}

/** Música del paisaje. @param {typeof tune} next */
export function setTune(next) {
  tune = next;
  ambient?.change(next);
}

export function applyVolume() {
  if (!ctx) return;
  effects.gain.value = profile.sound ? EFFECTS_VOLUME : 0;
  music.gain.setTargetAtTime(profile.music ? MUSIC_VOLUME : 0, ctx.currentTime, 0.8);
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
  tap: [[76, 0, 0.06, 'triangle', 0.5]],
  mark: [[64, 0, 0.05, 'triangle', 0.5]],
  select: [[72, 0, 0.07, 'triangle', 0.8], [79, 0.05, 0.09, 'triangle', 0.8]],
  reveal: [[67, 0, 0.08, 'triangle', 0.6], [71, 0.06, 0.08, 'triangle', 0.6], [74, 0.12, 0.16, 'triangle', 0.8]],
  draw: [[55, 0, 0.1, 'triangle', 0.6], [60, 0.07, 0.1, 'triangle', 0.6], [64, 0.14, 0.12, 'triangle', 0.7]],
  whoosh: [[84, 0, 0.05, 'sine', 0.35], [79, 0.04, 0.07, 'sine', 0.3], [74, 0.09, 0.09, 'sine', 0.25]],
  tick: [[69, 0, 0.06, 'triangle', 0.7]],
  charge: [[57, 0, 0.5, 'triangle', 0.6], [58, 0.12, 0.4, 'triangle', 0.4]],
  sort: [[60, 0, 0.09, 'triangle', 0.9], [67, 0.08, 0.14, 'triangle', 0.9]],
  yes: [[76, 0, 0.1, 'triangle', 0.9], [83, 0.09, 0.22, 'triangle', 0.9]],
  no: [[62, 0, 0.12, 'triangle', 0.9], [57, 0.1, 0.22, 'triangle', 0.9]],
  turn: [[72, 0, 0.1, 'triangle', 0.8], [76, 0.09, 0.1, 'triangle', 0.8], [79, 0.18, 0.2, 'triangle', 0.8]],
  call: [[55, 0, 0.35, 'triangle', 0.6], [62, 0.05, 0.35, 'triangle', 0.6], [67, 0.1, 0.5, 'triangle', 0.6]],
  light: [[79, 0, 0.12, 'triangle', 0.9], [86, 0.05, 0.3, 'triangle', 0.7]],
  fail: [[60, 0, 0.18, 'triangle', 0.6], [56, 0.16, 0.18, 'triangle', 0.6], [51, 0.32, 0.5, 'triangle', 0.6]],
  win: [[67, 0, 0.14, 'triangle', 0.6], [72, 0.13, 0.14, 'triangle', 0.6], [76, 0.26, 0.14, 'triangle', 0.6], [79, 0.39, 0.6, 'triangle', 0.6], [72, 0.39, 0.6, 'triangle', 0.7], [84, 0.6, 0.7, 'triangle', 0.6]],
  error: [[52, 0, 0.09, 'triangle', 0.6], [52, 0.12, 0.09, 'triangle', 0.6]],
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
