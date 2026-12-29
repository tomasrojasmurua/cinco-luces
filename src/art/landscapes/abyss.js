/** Templo hundido: medusas de luz, una ballena que pasa y columnas que el mar volvió jardín. */
import { createRng } from '../../core/rng.js';
import { blend, clamp, fbm, foliage, gradient, noise, Painting, place, rampOf, rgb, smooth, stones, stopsOf } from '../painting.js';
import { FISH, fish, whale } from '../fauna/sea.js';
import { bubbles, jellyfish, sunbeams } from './sea-life.js';

const DEEP = stopsOf([[0, '#2f7cb8'], [0.16, '#1c5296'], [0.4, '#123070'], [0.7, '#0c1c4c'], [1, '#070f2e']]);
const GLOWS = /** @type {[string, string, string][]} */ ([['#ff8ae0', '#c858d8', '#ffe0ff'], ['#6ae8ff', '#3a8cf0', '#e0ffff'], ['#a890ff', '#7058e8', '#f0e8ff'], ['#ffc08a', '#f0708c', '#fff2dc']]);

/** @param {number} width @param {number} height */
export function createAbyss(width, height) {
  const rng = createRng(4040);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);
  const haze = (/** @type {number} */ y) => gradient(DEEP, y / height);
  const lamps = [[0.17, 0.47], [0.83, 0.5], [0.5, 0.555]];

  art.fill((x, y) => blend(haze(y), [120, 200, 240], smooth(0.56, 0.66, noise(x / 17 + y / 8, y / 4, 6)) * smooth(0.07, 0, y / height) * 0.8));
  art.glow(width * 0.5, -20, 260 * s, [90, 170, 230], 0.6);
  for (const [k, far] of [[0.42, 0.85], [0.5, 0.65]]) {
    for (let x = 0; x < width; x++) {
      const top = height * k + (fbm(x / 38, k * 20, 8, 4) - 0.5) * 95 * s - Math.abs(x / width - 0.5) * 70 * s;
      for (let y = Math.floor(top); y < height; y++) art.dot(x, y, blend(rgb('#081636'), haze(y), far));
    }
  }

  /** Piedra tallada del templo. @param {number} x @param {number} y @param {number} w @param {number} h @param {number} [far] */
  const block = (x, y, w, h, far = 0) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = i / w;
      const worn = noise((x + i) / 5, (y + j) / 5, 9);
      if ((j < 2 || i < 1 || i > w - 2) && worn > 0.66) continue;
      const lit = clamp(0.2 + u * 0.55 + (worn - 0.5) * 0.4 + (j / h) * 0.12 + (j < 2 ? -0.25 : 0));
      art.dot(x + i, y + j, blend(blend(rgb('#9cc8dc'), rgb('#1c3468'), lit), haze(y + j), far));
    }
  };
  /** @param {number} x @param {number} top @param {number} base @param {number} w @param {number} far */
  const column = (x, top, base, w, far) => {
    for (let y = Math.round(top); y < base; y++) for (let i = 0; i < w; i++) {
      const u = i / w;
      const flute = Math.sin(u * Math.PI * 5) * 0.16;
      const drum = Math.round(y - top) % Math.round(17 * s) === 0 ? 0.3 : 0;
      art.dot(x + i, y, blend(blend(rgb('#a8d4e4'), rgb('#182c5c'), clamp(0.14 + u * 0.7 + flute + drum + (noise((x + i) / 4, y / 6, 3) - 0.5) * 0.3)), haze(y), far));
    }
    block(x - w * 0.25, top - 5 * s, w * 1.5, 5 * s, far);
    block(x - w * 0.25, base - 5 * s, w * 1.5, 6 * s, far);
  };
  for (const [x, top] of [[0.33, 0.3], [0.42, 0.33], [0.545, 0.33], [0.635, 0.36]]) column(width * x, height * top, shore - 6, 11 * s, 0.52);
  block(width * 0.3, height * 0.275, width * 0.27, 9 * s, 0.5);
  art.polygon([[width * 0.29, height * 0.275], [width * 0.44, height * 0.232], [width * 0.52, height * 0.262], [width * 0.52, height * 0.275]], (x, y) => blend(blend(rgb('#7fb0cc'), rgb('#1c3468'), noise(x / 6, y / 4, 2)), haze(y), 0.5));

  // Suelo y escalinata
  for (let x = 0; x < width; x++) {
    const top = shore - 3 - (Math.abs(x / width - 0.5) ** 2 * 170 + (noise(x / 19, 5, 4) - 0.5) * 12) * s;
    for (let y = Math.floor(top); y < height; y++) {
      const [shade, crack] = stones(x / (17 * s), y / (9 * s), 14);
      art.dot(x, y, blend(blend(rgb('#44789c'), rgb('#101e4a'), clamp(shade * 0.6 + (y - top) / (height * 0.3))), rgb('#060c26'), smooth(0.14, 0.02, crack) * 0.7));
    }
  }
  for (let i = 0; i < 5; i++) block(width * (0.31 - i * 0.022), shore - 6 + i * 7 * s, width * (0.38 + i * 0.044), 7 * s);
  column(width * 0.09, height * 0.235, shore - 7 * s, 23 * s, 0.08);
  column(width * 0.82, height * 0.33, shore - 9 * s, 25 * s, 0.05);
  block(-4, height * 0.205, width * 0.27, 13 * s, 0.08);
  art.limb(width * 0.55, shore + 34 * s, width * 0.86, shore + 23 * s, 10 * s, 10 * s, rampOf('#a8d4e4', '#4c7ca4', '#1c3468', '#0c1840'));

  // Jardín que brilla solo
  const FLORA = [rampOf('#e0ffff', '#4ce0e8', '#1c84b4', '#123c78'), rampOf('#ffe0ff', '#e070f0', '#7a3cc0', '#2c2470'), rampOf('#e8ffd0', '#74e8a0', '#1f9a90', '#124a70')];
  const plant = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ size) => {
    const ramp = FLORA[Math.floor(rng() * 3)];
    if (rng() < 0.5) foliage(art, x, y, size, size * 0.5, ramp, rng, 1.6);
    else for (let i = -2; i <= 2; i++) { art.limb(x, y, x + i * size * 0.35, y - size * (1.2 - Math.abs(i) * 0.2), 0.8, 0.7, ramp.slice(1)); art.ball(x + i * size * 0.35, y - size * (1.2 - Math.abs(i) * 0.2), 2, 2, ramp); }
    art.glow(x, y - size * 0.4, size * 2.4, ramp[1], 0.34);
  };
  for (let i = 0; i < 46 * (width / 290); i++) {
    const v = rng();
    const x = rng() * width;
    const y = shore - Math.abs(x / width - 0.5) ** 2 * 160 * s + v * v * (height - shore) + 2;
    if (Math.abs(x / width - 0.5) < 0.22 && v < 0.35) continue;
    plant(x, y, (5 + v * 9) * s);
  }
  for (const [x, y] of [[0.1, 0.235], [0.2, 0.225], [0.84, 0.325], [0.9, 0.345], [0.12, 0.38], [0.85, 0.45], [0.36, 0.272], [0.48, 0.272]]) plant(width * x, height * y, 6 * s);
  for (const [x, y] of lamps) art.glow(width * x, height * y, 60 * s, [90, 220, 255], 0.35);

  const still = art.toCanvas();
  const giant = whale(Math.max(0.75, Math.min(1.2, s)) * 0.9);
  const calf = whale(Math.max(0.75, s) * 0.42);
  const lantern = fish(0.42, FISH.glow);
  const jellies = Array.from({ length: 9 }, (_, i) => ({ x: width * (0.08 + ((i * 0.37) % 0.88)), y: rng() * height * 0.8, r: (6 + ((i * 5) % 13)) * s, rise: 2.6 + rng() * 2.6, phase: rng() * 9, glow: GLOWS[i % 4] })).sort((a, b) => a.r - b.r);
  const plankton = Array.from({ length: Math.round(width / 2.4) }, () => ({ x: rng() * width, y: rng() * height, phase: rng() * 9, drift: 1 + rng() * 3 }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t */
    draw(ctx, t) {
      ctx.drawImage(still, 0, 0);
      sunbeams(ctx, t, width, height * 0.6, '#8ad0ff', 0.06);
      const x = ((t * 5.5 + 175) % (width + 420)) - 180;
      ctx.globalAlpha = 0.86;
      const beat = Math.floor(t * 1.1) % 4;
      place(ctx, giant[beat], x, height * 0.235 + Math.sin(t * 0.35) * 7);
      place(ctx, calf[(beat + 1) % 4], x - 92 * s, height * 0.27 + Math.sin(t * 0.5 + 1) * 6);
      ctx.globalAlpha = 1;
      for (let i = 0; i < 16; i++) place(ctx, lantern[Math.floor(t * 5 + i) % 2], width * 1.2 - ((t * 9 + i * 8 + (i % 3) * 5) % (width * 1.5)), height * 0.46 + Math.sin(i * 2.3) * 12 + Math.sin(t * 0.8 + i) * 3, true);
      for (const { x: px, y, phase, drift } of plankton) {
        const glow = Math.sin(t * 1.1 + phase * 3);
        if (glow < 0) continue;
        ctx.globalAlpha = glow * 0.8;
        ctx.fillStyle = phase > 5 ? '#a8f4ff' : '#e0b8ff';
        ctx.fillRect(Math.round(px + Math.sin(t * 0.3 + phase) * 8), Math.round((y - t * drift + height * 50) % height), 1, 1);
      }
      ctx.globalAlpha = 1;
      const loop = height * 0.98;
      for (const j of jellies) jellyfish(ctx, j.x + Math.sin(t * 0.22 + j.phase) * 13 * s, ((j.y - t * j.rise) % loop + loop) % loop - 16, j.r, t + j.phase, j.glow);
      bubbles(ctx, t * 0.7, width, height, '#a8dcff');
    },
  };
}
