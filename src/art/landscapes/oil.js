/** Jardín al óleo: cada mancha es una pincelada, y el cuadro entero respira porque se repinta solo. */
import { createRng } from '../../core/rng.js';
import { blend, clamp, fbm, figure, gradient, noise, Painting, place, rampOf, rgb, smooth, stopsOf } from '../painting.js';
import { butterfly } from './jungle.js';
import { ripple } from './water.js';

/** @typedef {import('../painting.js').Color} Color */

const SKY = stopsOf([[0, '#4f86c8'], [0.35, '#86b8dc'], [0.7, '#f2d6c0'], [1, '#ffe6b0']]);
const PETALS = ['#ff6a5a', '#ffb8d0', '#fff4e0', '#ffc83e', '#a878e8', '#5a78e0', '#ff8a4a'].map(rgb);
const VARIANTS = 2;

/** @param {number} width @param {number} height */
export function createOil(width, height) {
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const horizon = shore * 0.72;
  const poplars = [[0.09, 0.56, 13], [0.17, 0.66, 14], [0.255, 0.5, 12], [0.8, 0.44, 11], [0.87, 0.6, 14], [0.955, 0.52, 13]].map(([x, tall, half]) => ({ x: x * width, top: horizon * (1 - tall), half: half * s }));
  const bank = (/** @type {number} */ x) => shore * (0.93 + Math.sin((x / width) * 5 + 0.6) * 0.035);

  /** Boceto: qué color va en cada punto y hacia dónde corre el pincel. @param {number} x @param {number} y @returns {[Color, number]} */
  const sketch = (x, y) => {
    if (y < horizon) {
      for (const { x: px, top, half } of poplars) {
        const v = (y - top) / (horizon - top);
        const sway = noise(y / 9, px, 3) * 5;
        const reach = half * Math.sin(Math.PI * clamp(v * 0.72 + 0.2)) ** 0.7;
        if (v > 0 && Math.abs(x - px + sway - 2) < reach) return [blend(blend(rgb('#d8d868'), rgb('#4c9468'), clamp((x - px) / half * 0.55 + 0.45)), rgb('#1c4c5c'), clamp(noise(x / 4, y / 7, 5) * 0.8 - 0.1)), Math.PI / 2 + 0.16 * (x - px) / half];
      }
      const hill = horizon - (22 + fbm(x / 45, 2, 8) * 40) * s;
      if (y > hill) return [blend(blend(rgb('#7a9cc8'), rgb('#a8c890'), clamp((y - hill) / (30 * s))), rgb('#e8d8a8'), noise(x / 11, y / 5, 4) * 0.4), 0.12];
      const puff = smooth(0.44, 0.62, fbm(x / 62 + 3, y / 34, 12, 4)) * smooth(0.98, 0.5, y / horizon);
      const lit = fbm(x / 62 + 3.1, y / 34 + 0.25, 12, 4);
      const sky = gradient(SKY, y / horizon);
      return [blend(sky, blend(rgb('#fffaf0'), rgb('#c4a8cc'), smooth(0.48, 0.7, lit)), puff * 0.95), Math.sin(x / 50) * 0.35 + puff * Math.sin(y / 13) * 0.7];
    }
    if (y < bank(x)) { // laguna
      const mirror = sketchAbove(x + Math.sin(y * 1.9) * 2, horizon - (y - horizon) * 1.7);
      return [blend(mirror, noise(x / 24, y / 2.2, 9) > 0.62 ? rgb('#fff0d0') : rgb('#4a88b4'), 0.3), 0];
    }
    const v = (y - bank(x)) / (height - bank(x)); // jardín
    const path = Math.abs(x - width * (0.56 + Math.sin(v * 4) * 0.13)) / (width * (0.035 + v * 0.17));
    if (path < 1) return [blend(blend(rgb('#ffe4b8'), rgb('#d8a08c'), noise(x / 8, y / 4, 6)), rgb('#9478b8'), smooth(0.5, 1, path) * 0.7 + (noise(x / 26, y / 13, 2) > 0.55 ? 0.35 : 0)), 0.05];
    return [blend(blend(rgb('#a4c860'), rgb('#2f7c5c'), noise(x / 9, y / 7, 11)), rgb('#22486c'), noise(x / 21, y / 13, 14) * 0.75), Math.PI / 2 + (noise(x / 16, y / 16, 3) - 0.5) * 1.3];
  };
  const sketchAbove = (/** @type {number} */ x, /** @type {number} */ y) => sketch(x, Math.max(0, Math.min(horizon - 1, y)))[0];

  /** @param {Painting} art @param {number} x @param {number} y @param {number} a @param {number} long @param {number} thick @param {Color} color @param {() => number} rng */
  const dab = (art, x, y, a, long, thick, color, rng) => {
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const bend = (rng() - 0.5) * 0.1;
    for (let j = 0; j < thick; j++) { // borde iluminado y canto en sombra: la pasta tiene relieve
      const relief = j === 0 ? 20 : j >= thick - 1 ? -22 : 0;
      const paint = /** @type {Color} */ (color.map((c) => Math.min(255, Math.max(0, c + relief))));
      for (let k = -long / 2; k < long / 2; k += 0.8) if (j || rng() > 0.16) art.dot(x + dx * k - dy * (j - thick / 2) + bend * k * dy * 3, y + dy * k + dx * (j - thick / 2) + bend * k * k * 0.12 * dx, paint, 0.9);
    }
  };

  const base = new Painting(width, height);
  base.fill((x, y) => sketch(x, y)[0]);
  /** @type {HTMLCanvasElement[]} */
  const canvases = [];
  for (let variant = 0; variant < VARIANTS; variant++) {
    const rng = createRng(700 + variant);
    const art = new Painting(width, height);
    art.data.set(base.data);
    const count = (width * height) / 14;
    for (let i = 0; i < count; i++) {
      const [x, y] = [rng() * width, rng() * height];
      const a = sketch(x, y)[1];
      const near = smooth(shore * 0.9, height, y);
      const shift = (rng() - 0.5) * 34;
      const color = /** @type {Color} */ (base.at(x, y).map((c, k) => Math.min(255, Math.max(0, c + shift + (k === 0 ? 1 : k === 2 ? -1 : 0) * (rng() - 0.5) * 34))));
      dab(art, x, y, a + (rng() - 0.5) * 0.4, (5 + rng() * 6) * (1 + near * 0.7) * s, 2 + near * 2 + rng(), color, rng);
    }
    // Flores: mismas plantas en cada versión, con toques distintos
    const beds = createRng(88);
    for (let i = 0; i < 620 * (width / 290); i++) {
      const v = (i / (620 * (width / 290))) ** 1.25;
      const x = beds() * width;
      const y = bank(x) + 2 + v * (height - bank(x));
      const patch = PETALS[Math.floor(clamp(noise(x / (22 + v * 40), v * 9, 41) * 1.5 - 0.25) * 6.99)];
      const skip = beds();
      if (Math.abs(x - width * (0.56 + Math.sin(v * 4) * 0.13)) < width * (0.03 + v * 0.16)) continue;
      const r = (1.3 + v * 3.6) * s;
      for (let k = 0; k < 4; k++) {
        const b = rng() * 7;
        dab(art, x + Math.cos(b) * r * 0.7, y + Math.sin(b) * r * 0.5, b, r * 1.5, Math.max(1.4, r * 0.7), blend(patch, k ? [255, 250, 230] : rgb('#8a3c78'), k ? skip * 0.5 : 0.35), rng);
      }
      if (v > 0.35) art.rect(x, y, 2, 2, rgb('#ffd84a'));
    }
    canvases.push(art.toCanvas());
  }

  const feathers = rampOf('#ffffff', '#f4ecff', '#b8b4dc', '#7c84b8');
  const swan = figure(40, 32, (art) => {
    art.ball(17, 23, 15, 7, feathers);
    art.limb(7, 19, 2, 14, 4, 1.2, feathers);
    art.ball(15, 19, 11, 6, feathers);
    art.limb(29, 21, 32, 12, 3, 2, feathers);
    art.limb(32, 12, 28, 6, 2, 1.8, feathers);
    art.limb(28, 6, 32, 4, 1.8, 2.2, feathers);
    art.limb(34, 5, 37, 6.5, 1.3, 0.8, rampOf('#ff9a4a', '#d85a34'));
    art.dot(33, 4, rgb('#1c1a2c'));
  });
  const cygnet = figure(15, 12, (art) => {
    art.ball(6, 8, 5.4, 3.2, rampOf('#fff0d8', '#c8b0a4', '#8a7a90'));
    art.ball(11, 4.5, 2.3, 2.1, rampOf('#fff0d8', '#c8b0a4', '#8a7a90'));
    art.rect(13, 5, 2, 1, rgb('#d85a34'));
  });
  const wings = Array.from({ length: 5 }, (_, i) => ({ x: width * (0.14 + i * 0.18), y: height * (0.6 + ((i * 3) % 4) * 0.06), a: i * 2.1 }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t @param {boolean} showGarden */
    draw(ctx, t, showGarden) {
      const beat = t / 1.8;
      const at = Math.floor(beat) % VARIANTS;
      ctx.drawImage(canvases[at], 0, 0);
      ctx.globalAlpha = smooth(0, 1, beat % 1);
      ctx.drawImage(canvases[(at + 1) % VARIANTS], 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#4c5c90';
      for (let i = 0; i < 6; i++) { // golondrinas
        const x = width * 0.5 + Math.sin(t * 0.33 + i * 1.3) * width * 0.4;
        const y = shore * (0.2 + (i % 3) * 0.05) + Math.sin(t * 0.66 + i * 2) * 13;
        const lift = Math.sin(t * 7 + i) * 2;
        ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 2);
        ctx.fillRect(Math.round(x) - 4, Math.round(y - lift), 3, 1);
        ctx.fillRect(Math.round(x) + 2, Math.round(y - lift), 3, 1);
      }
      const lead = width * 0.5 + Math.sin(t * 0.08) * width * 0.2;
      const back = Math.cos(t * 0.08) < 0;
      const y = shore * 0.865 + Math.sin(t * 0.9) * 0.7;
      ripple(ctx, lead, y, (t * 0.3) % 1, '#fff6e0');
      place(ctx, swan, lead, y, back);
      for (let i = 0; i < 3; i++) place(ctx, cygnet, lead + (back ? 1 : -1) * (27 + i * 13) * s, y + 1 + Math.sin(t * 1.2 + i) * 0.8, back);
      if (!showGarden) return;
      for (const [i, w] of wings.entries()) butterfly(ctx, w.x + Math.sin(t * 0.4 + w.a) * 34, w.y + Math.sin(t * 1.1 + w.a) * 14, Math.abs(Math.sin(t * 6 + w.a)), i % 2 === 0);
    },
  };
}
