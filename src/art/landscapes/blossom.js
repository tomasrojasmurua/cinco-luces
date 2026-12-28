/** Cerezos bajo la luna: un río quieto, un puente rojo y pétalos que no terminan de caer. */
import { createRng } from '../../core/rng.js';
import { blend, branch, clamp, fbm, foliage, gradient, mistBank, mountain, noise, Painting, rgb, ridge, stoneLantern, stopsOf } from '../painting.js';
import { drift, ripple, Water } from './water.js';

const SKY = stopsOf([[0, '#1b1a45'], [0.25, '#3a2f70'], [0.5, '#77508f'], [0.72, '#c9779c'], [0.9, '#f5a9a4'], [1, '#ffd0b0']]);
const PETAL = ['#fff2f2', '#ffc9d6', '#f48fb4', '#c25a92', '#76377a'].map(rgb);
const FAR_PETAL = ['#f0b6cc', '#cf86ac', '#96588f', '#633d78'].map(rgb);
const BARK = /** @type {[import('../painting.js').Color, import('../painting.js').Color]} */ (['#8a5a66', '#2c1c38'].map(rgb));

/** Puente arqueado. @param {Painting} art @param {number} x0 @param {number} x1 @param {number} y @param {number} rise @param {number} s */
function bridge(art, x0, x1, y, rise, s) {
  const [lit, red, dark, deck, gold] = ['#ff8a68', '#cf3d44', '#7c2340', '#5a2b44', '#ffd27a'].map(rgb);
  const arch = (/** @type {number} */ x) => Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * rise;
  for (let x = Math.round(x0); x <= x1; x++) {
    const top = y - arch(x);
    for (let k = 0; k < 5 * s; k++) art.dot(x, top + k, k < 1.5 ? lit : k < 3.4 * s ? red : dark);
    for (const [offset, color] of /** @type {[number, import('../painting.js').Color][]} */ ([[-13, lit], [-12, red], [-7, red]])) art.dot(x, top + offset * s, color);
    const step = Math.round(9 * s);
    const at = (x - Math.round(x0)) % step;
    if (at < 2) for (let k = 0; k < 15 * s; k++) art.dot(x, top - k, at ? dark : red);
    if (at < 2) art.rect(x, top - 16 * s, 1, 2, gold);
    if (at === 0 && x > x0 + 4 && x < x1 - 4) for (let k = 5 * s; k < arch(x) + 5 * s; k++) if ((x - Math.round(x0)) % (step * 2) === 0) art.rect(x, top + k, 2, 1, deck);
  }
}

/** @param {number} width @param {number} height */
export function createBlossom(width, height) {
  const rng = createRng(88);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const moon = { x: width * 0.68, y: shore * 0.36, r: 31 * s };
  const art = new Painting(width, height);

  art.fill((x, y) => {
    const cloud = fbm(x / 70, y / 16, 6, 4);
    return blend(gradient(SKY, y / shore), [255, 176, 190], Math.max(0, cloud - 0.52) * 1.5 * (y / shore));
  });
  for (let i = 0; i < width * 0.5; i++) art.dot(rng() * width, rng() ** 1.6 * shore * 0.5, [255, 240, 230], 0.25 + rng() * 0.6);
  art.glow(moon.x, moon.y, 128 * s, [255, 170, 170], 0.55);
  for (let y = -moon.r; y <= moon.r; y++) {
    for (let x = -moon.r; x <= moon.r; x++) {
      if (Math.hypot(x, y) > moon.r) continue;
      const crater = fbm((x + 60) / 13, (y + 60) / 13, 4, 3);
      art.dot(moon.x + x, moon.y + y, blend([255, 250, 232], [244, 196, 190], clamp((crater - 0.42) * 2.4 + (y / moon.r) * 0.25)));
    }
  }

  for (const [i, layer] of [
    { base: 0.98, height: 0.42, scale: 78, seed: 7, lit: '#a878a8', dark: '#6a5594', mist: '#f0a4aa', fog: 0.95 },
    { base: 1, height: 0.27, scale: 60, seed: 19, lit: '#87609a', dark: '#4a3d7a', mist: '#dc92a6', fog: 0.85 },
  ].entries()) {
    const profile = ridge(width, { ...layer, base: shore * layer.base, height: shore * layer.height, scale: layer.scale * s });
    mountain(art, profile, shore, { ...layer, light: 1 });
    if (i === 1) for (let n = 0; n < width / 6; n++) {
      const x = rng() * width;
      foliage(art, x, profile[Math.floor(x)] + (4 + rng() * 26) * s, (5 + rng() * 5) * s, (3 + rng() * 2) * s, FAR_PETAL, rng, 1.7, 1);
    }
  }

  // Ribera con arboleda en flor
  for (let x = 0; x < width; x++) {
    const top = shore - (5 + noise(x / 26, 2, 5) * 11) * s;
    for (let y = top; y < shore; y++) art.dot(x, y, blend(rgb('#4d3a63'), rgb('#2b2450'), (y - top) / 12));
    if (rng() < 0.6) art.dot(x, top - 1, rgb('#8d6b8f'));
  }
  for (let n = 0; n < width / 17; n++) {
    const x = (n + rng() * 0.8) * 17;
    const y = shore - (7 + rng() * 6) * s;
    const size = (10 + rng() * 8) * s;
    art.stroke(x, y + 4, x + rng() * 4 - 2, y - size * 0.7, 2, 1, BARK[0], BARK[1]);
    foliage(art, x, y - size, size, size * 0.62, PETAL.map((c) => blend(c, rgb('#b071a4'), 0.28)), rng, 1.9, 1);
  }
  bridge(art, width * 0.3, width * 0.84, shore + 1, 25 * s, s);
  stoneLantern(art, Math.round(width * 0.25), shore - 2, 1);
  stoneLantern(art, Math.round(width * 0.89), shore - 2, 1);

  // El gran cerezo
  const tree = createRng(33);
  const tips = branch(art, { x: -4 * s, y: shore + 6, angle: -Math.PI * 0.36, length: 118 * s, width: 21 * s, depth: 3 }, BARK, tree);
  for (const tip of tips.filter((_, i) => i % 2 === 0)) foliage(art, tip.x, tip.y + 3 * s, 19 * s, 11 * s, PETAL.slice(2), tree, 2.4, 1);
  for (const tip of tips) foliage(art, tip.x + (tree() - 0.5) * 10 * s, tip.y - 2 * s, (11 + tree() * 8) * s, (6 + tree() * 4) * s, PETAL, tree, 1.9, 1);

  const still = art.toCanvas();
  const water = new Water(width, height, shore, { far: 'rgba(214,130,160,.2)', near: 'rgba(26,22,66,.8)', glint: '#ffdbe2', calm: 0.8, clarity: 0.92 });
  const banks = [mistBank(width * 2, Math.round(30 * s), '#ffc2c4', 21, 0.7), mistBank(width * 2, Math.round(22 * s), '#f3a9bb', 25, 0.7)];
  const petals = Array.from({ length: Math.round(width / 5) }, () => ({
    x: rng() * (width + 60), y: rng() * height, fall: 7 + rng() * 11, wind: 5 + rng() * 11, sway: rng() * 9, big: rng() < 0.35, tone: rng() < 0.5 ? '#ffd3de' : rng() < 0.5 ? '#fff2f2' : '#f48fb4',
  }));
  const floating = Array.from({ length: Math.round(width / 3) }, () => ({ x: rng() * width, y: shore + 3 + (height - shore) * rng() ** 1.3, speed: 1 + rng() * 2 }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t @param {boolean} showWater */
    draw(ctx, t, showWater) {
      ctx.drawImage(still, 0, 0);
      drift(ctx, banks[0], shore * 0.72, t * 2.4, 0.75);
      drift(ctx, banks[1], shore - 22 * s, -t * 3.3, 0.8);
      if (showWater) {
        water.draw(ctx, t);
        for (const { x, y, speed } of floating) {
          const near = (y - shore) / (height - shore);
          ctx.fillStyle = near > 0.4 ? '#ffc9d6' : '#e79bbb';
          ctx.fillRect(Math.round((x + t * speed * (0.5 + near)) % width), Math.round(y), 1 + Math.round(near * 2), 1);
        }
        for (let i = 0; i < 3; i++) koi(ctx, t, i, width, height, shore);
        for (let i = 0; i < 4; i++) {
          const phase = t / 5 + i * 0.26;
          const seed = Math.floor(phase) + i * 7;
          ripple(ctx, ((seed * 61) % 100) / 100 * width, shore + (0.15 + ((seed * 37) % 75) / 100) * (height - shore), (phase % 1) * 2, '#ffe3e8');
        }
      }
      for (const p of petals) {
        const y = (p.y + t * p.fall) % (height + 8) - 4;
        const x = (p.x + t * p.wind + Math.sin(t * 1.2 + p.sway) * 9) % (width + 60) - 30;
        const turn = Math.sin(t * 3.2 + p.sway * 3);
        ctx.fillStyle = p.tone;
        ctx.fillRect(Math.round(x), Math.round(y), p.big && turn > -0.2 ? 3 : turn > 0.3 ? 2 : 1, p.big ? 2 : 1);
      }
    },
  };
}

/** Carpa que ronda bajo la superficie. @param {CanvasRenderingContext2D} ctx @param {number} t @param {number} i @param {number} width @param {number} height @param {number} shore */
function koi(ctx, t, i, width, height, shore) {
  const a = t * (0.16 + i * 0.03) + i * 2.1;
  const cx = width * (0.3 + i * 0.22);
  const cy = shore + (height - shore) * (0.45 + i * 0.17);
  const [rx, ry] = [width * 0.2, (height - shore) * 0.1];
  const flip = Math.cos(a) > 0 ? -1 : 1;
  for (let k = 0; k < 15; k++) {
    const b = a - k * 0.022 * flip * flip;
    const x = Math.round(cx + Math.cos(b) * rx);
    const y = Math.round(cy + Math.sin(b * 2) * ry + Math.sin(t * 5 - k * 0.6) * (k / 9));
    const w = k < 3 ? 2 : k < 9 ? 3 : k < 12 ? 2 : 4;
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = [1, 2, 6, 7, 8].includes(k) ? '#f2603c' : i === 1 && k === 4 ? '#3a2a4a' : '#fff0e6';
    ctx.fillRect(x, y - (w >> 1), 2, w);
  }
  ctx.globalAlpha = 1;
}
