/** Sabana al ocaso: una familia de elefantes camina hacia el agua mientras las jirafas ramonean. */
import { createRng } from '../../core/rng.js';
import { blend, clamp, fbm, figure, foliage, gradient, mistBank, noise, Painting, place, rampOf, rgb, smooth, stopsOf } from '../painting.js';
import { drift, ripple, Water } from './water.js';

const SKY = stopsOf([[0, '#3a2a68'], [0.25, '#7c3f7e'], [0.48, '#d45f6c'], [0.7, '#ff9a54'], [0.9, '#ffd070'], [1, '#ffe9a4']]);
const CROWN = rampOf('#ffb85a', '#a86a3c', '#5a4038', '#2a2234', '#1c182c');

/** Paso de elefante: `phase` mueve las patas y la trompa. @param {number} phase @param {number} k tamaño */
const elephant = (phase, k) => figure(92 * k, 66 * k, (art) => {
  const [hide, far, tusk, ink] = [rampOf('#ffb482', '#a86a68', '#5c4258', '#30263e'), rampOf('#5c4258', '#30263e', '#241c32'), rampOf('#fff6dc', '#f0cc98'), rgb('#1a1424')];
  const swing = Math.sin(phase * Math.PI * 2) * 5;
  const limb = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {import('../painting.js').Color[]} */ ramp) => art.limb(x0 * k, y0 * k, x1 * k, y1 * k, r0 * k, r1 * k, ramp, 1);
  limb(21, 40, 21 - swing, 62, 6, 5, far);
  limb(52, 40, 52 + swing, 62, 6, 5, far);
  limb(12, 22, 6, 42, 1.4, 0.8, far);
  limb(16, 38, 16 + swing, 62, 6.4, 5.4, hide);
  limb(48, 40, 48 - swing, 62, 6.4, 5.4, hide);
  limb(25, 29, 46, 27, 16.5, 17, hide);
  limb(50, 24, 63, 21, 13, 11.5, hide);
  const curl = Math.sin(phase * Math.PI * 2 + 1) * 3;
  limb(73, 24, 77 + curl * 0.3, 40, 5, 3.6, hide);
  limb(77 + curl * 0.3, 40, 77 + curl, 54, 3.6, 2.4, hide);
  limb(77 + curl, 54, 82 + curl, 56, 2.4, 1.8, hide);
  limb(70, 31, 79, 37, 1.6, 0.8, tusk);
  art.ball(55 * k, 22 * k, 10 * k, 14 * k, rampOf('#d88a70', '#8a5860', '#4c3850', '#30263e'), 1);
  art.rect(68 * k, 18 * k, 2, 2, ink);
});

/** @param {number} bend */
const giraffe = (bend) => figure(54, 104, (art) => {
  const [coat, far, ink] = [rampOf('#ffe0a0', '#eaa85c', '#a8623c', '#5c3438'), rampOf('#a8623c', '#5c3438'), rgb('#3a2030')];
  for (const [x, ramp] of /** @type {[number, import('../painting.js').Color[]][]} */ ([[13, far], [31, far], [10, coat], [28, coat]])) { art.limb(x, 64, x, 82, 2.4, 1.6, ramp, 1); art.limb(x, 82, x, 101, 1.5, 1.5, ramp, 1); art.rect(x - 1, 101, 3, 2, ink); }
  art.limb(7, 56, 4, 76, 0.9, 0.7, far);
  art.ball(20, 58, 14, 9, coat, 1);
  art.limb(28, 55, 38 + bend * 0.5, 20, 5.4, 2.6, coat, 1);
  art.limb(38 + bend * 0.5, 17, 47 + bend, 20 + Math.abs(bend) * 0.4, 3.4, 2, coat, 1);
  art.rect(36 + bend * 0.5, 9, 1, 6, ink); art.rect(39 + bend * 0.5, 9, 1, 6, ink); art.rect(41 + bend * 0.6, 16, 1, 2, ink);
  for (let i = 0; i < 60; i++) { // manchas
    const x = 7 + ((i * 13) % 34);
    const y = 22 + ((i * 29) % 46);
    const patch = art.cover?.[y * art.width + x] && art.cover?.[(y + 2) * art.width + x + 2] && art.cover?.[y * art.width + x - 1];
    if (patch && y < 68) art.rect(x, y, 3, 3, rgb('#9c5434'), 0.85);
  }
});

/** Acacia de copa plana. @param {Painting} art @param {number} x @param {number} y @param {number} h @param {() => number} rng @param {number} fog */
function acacia(art, x, y, h, rng, fog) {
  const haze = rgb('#ffb060');
  const bark = rampOf('#c87a4c', '#5c3c3c', '#2a2030').map((c) => blend(c, haze, fog));
  const crown = CROWN.map((c) => blend(c, haze, fog));
  const fork = y - h * 0.45;
  art.limb(x, y, x + h * 0.05, fork, h * 0.055, h * 0.035, bark, 1);
  const pads = [[-0.46, 0.8, 0.34], [-0.12, 0.95, 0.42], [0.3, 0.9, 0.4], [0.58, 0.74, 0.26], [0.05, 0.72, 0.3]];
  for (const [dx, up] of pads) art.limb(x + h * 0.05, fork, x + dx * h * 0.85, y - up * h + 2, h * 0.028, h * 0.012, bark, 1);
  for (const [dx, up, w] of pads) foliage(art, x + dx * h, y - up * h, w * h, h * 0.065, crown, rng, Math.max(1.4, h / 50), 1);
}

/** @param {number} width @param {number} height */
export function createSavanna(width, height) {
  const rng = createRng(2323);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const sun = { x: width * 0.6, y: shore * 0.62, r: 52 * s };
  const art = new Painting(width, height);

  art.fill((x, y) => {
    const v = y / shore;
    const cloud = smooth(0.5, 0.68, fbm(x / 80, y / 10, 5, 4)) * smooth(0.05, 0.4, v);
    return blend(gradient(SKY, v), v < 0.6 ? [255, 138, 110] : [255, 226, 150], cloud * 0.55);
  });
  art.glow(sun.x, sun.y, 190 * s, [255, 170, 80], 0.55);
  for (let y = -sun.r; y <= sun.r; y++) for (let x = -sun.r; x <= sun.r; x++) {
    if (Math.hypot(x, y) > sun.r) continue;
    const bar = noise((sun.x + x) / 40, (sun.y + y) / 4, 8) > 0.64 && y > -sun.r * 0.2;
    art.dot(sun.x + x, sun.y + y, blend([255, 250, 214], [255, 160, 84], clamp((y / sun.r + 0.7) * 0.6)), bar ? 0.45 : 1);
  }

  // Mesetas y llanura en capas
  for (const [k, hex, fog] of /** @type {[number, string, number][]} */ ([[0.84, '#b05a70', 0.55], [0.91, '#8a4458', 0.3], [0.965, '#5a3044', 0.1]])) {
    for (let x = 0; x < width; x++) {
      const flat = Math.max(0, Math.sin(x / (47 * s) + k * 40)) ** 0.3 * 13 * s * (k < 0.9 ? 1 : 0.3);
      for (let y = Math.floor(shore * k - flat - noise(x / 11, k * 50, 3) * 4); y < shore; y++) art.dot(x, y, blend(blend(rgb(hex), rgb('#ffb060'), fog), rgb('#ffcf80'), smooth(shore * k, shore, y) * 0.35 * (1 - k) * 6));
    }
  }
  acacia(art, width * 0.86, shore * 0.905, 40 * s, rng, 0.42);
  acacia(art, width * 0.3, shore * 0.9, 32 * s, rng, 0.5);
  acacia(art, width * 0.47, shore * 0.9, 22 * s, rng, 0.55);

  // Pasto dorado
  for (let x = 0; x < width; x++) for (let y = Math.floor(shore * 0.965); y < shore + 1; y++) art.dot(x, y, blend(rgb('#d8904a'), rgb('#4a2a3c'), clamp((y - shore * 0.965) / (shore * 0.035)) * 0.8 + noise(x / 7, y / 2, 4) * 0.3));
  acacia(art, width * 0.13, shore - 2, 172 * s, rng, 0);
  for (let i = 0; i < width * 3; i++) {
    const x = rng() * width;
    const tall = (3 + rng() * 9) * s;
    const base = shore - rng() * 11 * s;
    for (let k = 0; k < tall; k++) art.dot(x + (k * k) / 40, base - k, k > tall * 0.65 ? rgb('#ffd88a') : blend(rgb('#6a3a40'), rgb('#d08a48'), k / tall));
  }

  const still = art.toCanvas();
  const water = new Water(width, height, shore, { far: 'rgba(255,170,96,.22)', near: 'rgba(58,28,70,.82)', glint: '#ffeab0', calm: 0.8, clarity: 0.92 });
  const banks = [mistBank(width * 2, Math.round(22 * s), '#ffc884', 121, 0.6)];
  const STEPS = 8;
  const herd = [1, 0.8, 0.5].map((k) => Array.from({ length: STEPS }, (_, i) => elephant(i / STEPS, k * Math.max(0.7, s) * 0.92)));
  const tall = [giraffe(0), giraffe(3)];
  const reeds = Array.from({ length: Math.round(width / 5) }, () => ({ x: rng() < 0.5 ? rng() * width * 0.3 : width - rng() * width * 0.3, h: (16 + rng() * 34) * s, phase: rng() * 9, y: height * (0.63 + rng() * 0.05) }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t @param {boolean} showWater */
    draw(ctx, t, showWater) {
      ctx.drawImage(still, 0, 0);
      drift(ctx, banks[0], shore * 0.85, t * 2.4, 0.7);
      for (let i = 0; i < 13; i++) { // bandada
        const x = ((t * 11 + i * 9 + 40) % (width + 130)) - 60;
        const y = shore * 0.33 + Math.sin(i * 2.4) * 12 + Math.abs(i - 6) * 3 + Math.sin(t + i) * 2;
        const up = Math.sin(t * 8 + i) > 0 ? -1 : 1;
        ctx.fillStyle = '#33203c';
        ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
        ctx.fillRect(Math.round(x) - 2, Math.round(y) + up, 2, 1);
        ctx.fillRect(Math.round(x) + 2, Math.round(y) + up, 2, 1);
      }
      place(ctx, tall[Math.sin(t * 0.5) > 0 ? 0 : 1], width * 0.33, shore - 4 * s);
      place(ctx, tall[Math.sin(t * 0.4 + 2) > 0.2 ? 1 : 0], width * 0.2, shore + 1, false);
      const lead = ((t * 5) % (width * 1.9)) - 60 * s;
      herd.forEach((frames, i) => place(ctx, frames[Math.floor(t * 4 + i * 3) % STEPS], lead - [0, 72, 124][i] * s + width * 0.45, shore + 2));
      if (!showWater) return;
      water.draw(ctx, t);
      ctx.fillStyle = '#ffe9a4';
      for (let row = 1; row < height - shore; row += 2) {
        const half = 9 + row * 0.22;
        ctx.globalAlpha = Math.max(0, 0.6 - (row / (height - shore)) * 0.66) * (Math.sin(row * 1.7 + t * 2.6) > -0.2 ? 1 : 0.25);
        ctx.fillRect(Math.round(sun.x + Math.sin(row * 0.7 + t * 1.6) * half * 0.5 - half / 2), shore + row, Math.round(half), 1);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < 3; i++) ripple(ctx, width * (0.25 + i * 0.26), shore + (26 + i * 31) * s, (t * 0.2 + i * 0.33) % 1, '#fff0c0');
      for (const { x, h, phase, y } of reeds) {
        for (let k = 0; k < h; k += 2) {
          ctx.fillStyle = k > h * 0.75 ? '#ffc070' : '#3a2238';
          ctx.fillRect(Math.round(x + Math.sin(t * 0.9 + phase) * (k / h) ** 2 * 6), Math.round(y - k), k > h * 0.75 ? 2 : 1, 2);
        }
      }
    },
  };
}
