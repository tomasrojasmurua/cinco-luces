/** Desierto florido: la Vía Láctea sobre el volcán, y el suelo que florece una vez cada tantos años. */
import { createRng } from '../../core/rng.js';
import { blend, clamp, fbm, gradient, mistBank, mountain, noise, Painting, rgb, ridge, smooth, stopsOf } from '../painting.js';
import { Pixels } from '../pixels.js';
import { drift } from './water.js';

const SKY = stopsOf([[0, '#0a0a2c'], [0.35, '#1c1a55'], [0.6, '#4b2f79'], [0.8, '#a34d83'], [0.93, '#ee8a72'], [1, '#ffc785']]);
const FLOWERS = [['#ffd0ea', '#f05aa8', '#a02878'], ['#fff3a8', '#ffc638', '#cf7a24'], ['#ffffff', '#e4d4f4', '#9a86c4'], ['#ffc0a4', '#f8664f', '#a8324a'], ['#e0c4ff', '#a56bea', '#5b33a0']].map((ramp) => ramp.map(rgb));

/** Cardón de brazos altos con el borde encendido por el ocaso. @param {Painting} art @param {number} x @param {number} y @param {number} h @param {() => number} rng */
function cactus(art, x, y, h, rng) {
  const [rim, lit, mid, dark] = ['#ffb48a', '#6fa084', '#2f6660', '#163a48'].map(rgb);
  const column = (/** @type {number} */ cx, /** @type {number} */ bottom, /** @type {number} */ top, /** @type {number} */ w) => {
    for (let yy = Math.round(top); yy < bottom; yy++) {
      const cap = Math.max(0, 1 - (yy - top + 0.5) / (w / 2));
      const round = (w / 2) * (1 - Math.sqrt(1 - cap * cap));
      for (let k = Math.ceil(round); k < w - round; k++) {
        const u = (k + 0.5) / w;
        const rib = k % 3 === 0 ? 0.35 : 0;
        art.dot(cx - w / 2 + k, yy, u > 0.9 ? rim : blend(u < 0.3 ? lit : mid, dark, rib + u * 0.45));
      }
      if (yy % 4 === 1) { art.dot(cx - w / 2 - 1, yy, rgb('#e8d4b0'), 0.7); art.dot(cx, yy, rgb('#e8d4b0'), 0.6); }
    }
    for (let k = -1; k <= 1; k++) art.dot(cx + k, top - 1, rgb(k ? '#f05aa8' : '#fff3a8'));
  };
  const w = Math.max(4, Math.round(h * 0.17));
  column(x, y, y - h, w);
  for (const side of [-1, 1]) {
    if (rng() < 0.2) continue;
    const at = y - h * (0.32 + rng() * 0.2);
    const reach = w * (0.45 + rng() * 0.25);
    for (let k = 0; k < reach; k++) art.rect(x + side * (w / 2 + k) - 1, at, 2, Math.round(w * 0.7), side > 0 ? mid : lit);
    column(x + side * (w / 2 + reach), at + w * 0.7, at - h * (0.2 + rng() * 0.24), Math.round(w * 0.8));
  }
}

/** Guanaco, dibujado con lomos redondos y luz desde el ocaso. @param {boolean} grazing */
function guanaco(grazing) {
  const art = new Pixels(40, 46);
  const [glow, coat, shade, belly, face] = ['#ffb884', '#c97b50', '#95503f', '#f6e2c8', '#6d4444'];
  const blob = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {string[]} */ [top, mid, low]) => {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      if ((x / (rx + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2 <= 1) art.set(cx + x, cy + y, y < -ry * 0.45 ? top : y > ry * 0.4 ? low : mid);
    }
  };
  for (const [x, far] of [[9, 1], [25, 1], [7, 0], [23, 0]]) art.rect(x, 29, 2, 15, far ? shade : coat).rect(x, 34, 1, 9, far ? face : belly).rect(x, 43, 3, 1, face);
  blob(17, 25, 12, 6, [glow, coat, belly]);
  blob(6, 23, 4, 5, [glow, coat, shade]);
  blob(26, 24, 5, 6, [glow, coat, belly]);
  art.rect(1, 22, 2, 6, coat).set(1, 27, shade);
  if (grazing) {
    for (let k = 0; k < 15; k++) art.rect(28 + Math.round(k * 0.35), 24 + k, 4, 1, coat).set(31 + Math.round(k * 0.35), 24 + k, belly);
    blob(35, 40, 3, 2, [face, face, shade]);
    art.rect(31, 36, 1, 3, coat).rect(33, 35, 1, 3, glow);
  } else {
    for (let k = 0; k < 17; k++) art.rect(27 + Math.round(k * 0.25), 23 - k, 4, 1, coat).set(30 + Math.round(k * 0.25), 23 - k, belly).set(27 + Math.round(k * 0.25), 23 - k, glow);
    blob(33, 5, 3, 2, [face, face, shade]);
    art.rect(35, 5, 3, 2, face).set(37, 6, belly).rect(30, 0, 1, 4, coat).rect(32, 0, 1, 4, glow).set(34, 4, '#1a1020');
  }
  return art.toCanvas();
}

/** @param {number} width @param {number} height */
export function createDesert(width, height) {
  const rng = createRng(1540);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);

  art.fill((x, y) => {
    const base = gradient(SKY, y / shore);
    const along = (x / width) * 0.8 + (y / shore) * 0.62;
    const across = (x / width) * 0.62 - (y / shore) * 0.8 + 0.2;
    const dust = fbm(x / 34, y / 34, 7, 5);
    const band = Math.exp(-((across + (dust - 0.5) * 0.24) ** 2) / 0.022) * (1 - smooth(0.5, 0.9, y / shore));
    const lane = smooth(0.5, 0.66, fbm(x / 17 + 9, y / 17, 15, 4)) * Math.exp(-(across ** 2) / 0.006);
    const milk = blend([150, 130, 230], [255, 200, 205], noise(along * 5, 1, 4));
    return blend(blend(base, milk, band * (0.36 + dust * 0.5)), [20, 14, 52], lane * band * 0.75);
  });
  for (let i = 0; i < width * 3.4; i++) {
    const x = rng() * width;
    const y = rng() * shore * 0.74;
    const across = (x / width) * 0.62 - (y / shore) * 0.8 + 0.2;
    if (rng() > 0.28 + Math.exp(-(across ** 2) / 0.03) * 0.72) continue;
    art.dot(x, y, blend([200, 215, 255], [255, 226, 200], rng()), 0.25 + rng() ** 2 * 0.75);
  }

  // Volcán con nieve eterna
  const peak = { x: width * 0.37, top: shore * 0.44, half: width * 0.66 };
  const cone = Float32Array.from({ length: width }, (_, x) => {
    const d = Math.max(0, Math.abs(x - peak.x) - 11 * s) / peak.half;
    const crater = Math.abs(x - peak.x) < 10 * s ? 3.5 - Math.abs(x - peak.x) * 0.2 : 0;
    return Math.min(shore, peak.top + (shore - peak.top) * (1 - (1 - Math.min(1, d)) ** 1.9) + crater + (noise(x / 9, 3, 3) - 0.5) * 9 * Math.min(1, d * 7) + (noise(x / 3, 5, 8) - 0.5) * 3);
  });
  mountain(art, cone, shore, { lit: '#c0708c', dark: '#4a3068', mist: '#f79a7e', fog: 0.8, seed: 9, snow: '#ffe4e6', snowLine: 56 * s, light: 1, span: Math.round(22 * s) });
  for (const layer of [
    { base: 1, height: 0.2, scale: 70, seed: 41, lit: '#c8705f', dark: '#5f3160', mist: '#f5a07c', fog: 0.6 },
    { base: 1.01, height: 0.12, scale: 55, seed: 52, lit: '#a9565c', dark: '#43264f', mist: '#c4706a', fog: 0.45 },
  ]) mountain(art, ridge(width, { ...layer, base: shore * layer.base, height: shore * layer.height, scale: layer.scale * s }), shore + 5, layer);

  // Observatorio
  const dome = { x: Math.round(width * 0.85), y: Math.round(shore * 0.9) };
  art.rect(dome.x - 8 * s, dome.y, Math.round(16 * s), Math.round(8 * s), rgb('#cdb6c8'));
  art.rect(dome.x + 2 * s, dome.y, Math.round(6 * s), Math.round(8 * s), rgb('#7d6590'));
  for (let y = 0; y < 9 * s; y++) for (let x = -9 * s; x <= 9 * s; x++) if (x * x + y * y < (9 * s) ** 2) art.dot(dome.x + x, dome.y - y, blend(rgb('#fff0ea'), rgb('#8d75a8'), clamp((x / (9 * s) + 0.6) * 0.75)));
  art.rect(dome.x - 2, dome.y - 9 * s, 3, Math.round(8 * s), rgb('#2a1c48'));
  art.rect(dome.x - 5 * s, dome.y + 3 * s, 2, 2, rgb('#ffd27a'));

  // Alfombra de flores en perspectiva
  art.fill((x, y) => {
    const v = (y - shore) / (height - shore);
    return blend(blend(rgb('#8a4a58'), rgb('#2c1d3e'), smooth(0, 0.8, v)), rgb('#3f6a52'), noise(x / 13, y / 5, 21) * 0.75);
  }, shore, height);
  /** @type {{ x: number, y: number, size: number, ramp: import('../painting.js').Color[] }[]} */
  const blooms = [];
  const total = Math.round((width * (height - shore)) / 13);
  for (let i = 0; i < total; i++) {
    const v = (i / total) ** 1.35;
    const x = rng() * width;
    const y = shore + 1 + v * (height - shore);
    const patch = noise(x / (30 + v * 60), v * 9, 33);
    if (rng() > 0.35 + noise(x / 20, v * 14, 60) * 0.9) continue;
    blooms.push({ x, y, size: 0.5 + v * 3.3, ramp: FLOWERS[Math.floor(clamp(patch * 1.3 - 0.13) * 4.99)] });
  }
  for (const { x, y, size, ramp } of blooms) {
    const r = Math.max(0, Math.round(size));
    if (r > 0) for (let k = 0; k < size * 2.4; k++) art.dot(x, y + k, rgb(k % 2 ? '#2f6a4c' : '#4f8f5c'));
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) <= r) art.dot(x + dx, y + dy * 0.8, dx + dy < -r * 0.3 ? ramp[0] : dx + dy < r * 0.5 ? ramp[1] : ramp[2]);
    if (r > 1) art.dot(x, y, rgb('#fff3a8'));
  }
  cactus(art, width * 0.13, shore + 16 * s, 88 * s, rng);
  cactus(art, width * 0.93, shore + 30 * s, 112 * s, rng);
  cactus(art, width * 0.63, shore + 3 * s, 31 * s, rng);
  cactus(art, width * 0.25, shore + 2 * s, 23 * s, rng);

  const still = art.toCanvas();
  const herd = { grazing: guanaco(true), watching: guanaco(false) };
  const banks = [mistBank(width * 2, Math.round(24 * s), '#ffb48e', 71, 0.55), mistBank(width * 2, Math.round(16 * s), '#e98f8c', 75, 0.6)];
  const pollen = Array.from({ length: Math.round(width / 5) }, () => ({ x: rng() * width, y: rng() * (height - shore) * 1.2, a: rng() * 9, speed: 2 + rng() * 5 }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t @param {boolean} showGround */
    draw(ctx, t, showGround) {
      ctx.drawImage(still, 0, 0);
      for (let i = 0; i < width / 7; i++) {
        const twinkle = Math.sin(t * 1.9 + i * 2.1);
        if (twinkle < 0.55) continue;
        const x = (i * 89) % width;
        const y = (i * 53) % Math.round(shore * 0.52);
        ctx.fillStyle = i % 3 ? '#ffffff' : '#ffd9c0';
        ctx.fillRect(x, y, 1, 1);
        if (twinkle > 0.93 && i % 4 === 0) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
      }
      meteor(ctx, t, width, shore);
      drift(ctx, banks[0], shore * 0.86, t * 2.2, 0.7);
      ctx.drawImage(Math.sin(t * 0.3) > 0.1 ? herd.grazing : herd.watching, Math.round(width * 0.36), Math.round(shore + 7 * s - 44));
      ctx.save(); // el segundo mira hacia el otro lado
      ctx.scale(-1, 1);
      ctx.drawImage(Math.sin(t * 0.23 + 2) > 0.3 ? herd.grazing : herd.watching, -Math.round(width * 0.68), Math.round(shore + 14 * s - 44));
      ctx.restore();
      drift(ctx, banks[1], shore - 9 * s, -t * 3, 0.55);
      if (!showGround) return;
      for (const { x, y, a, speed } of pollen) {
        const glow = Math.sin(t * 1.3 + a * 3);
        if (glow < -0.2) continue;
        ctx.globalAlpha = 0.35 + glow * 0.5;
        ctx.fillStyle = '#fff0b0';
        ctx.fillRect(Math.round((x + t * speed) % width), Math.round(shore + (height - shore) - ((y + t * speed * 1.6) % ((height - shore) * 1.2))), glow > 0.7 ? 2 : 1, 1);
      }
      ctx.globalAlpha = 1;
    },
  };
}

/** Lluvia de estrellas. @param {CanvasRenderingContext2D} ctx @param {number} t @param {number} width @param {number} shore */
function meteor(ctx, t, width, shore) {
  for (const [period, offset] of [[8, 0], [13, 5]]) {
    const cycle = (t + offset) % period;
    if (cycle > 1) continue;
    const seed = Math.floor((t + offset) / period) * 7 + offset;
    const x = width * (0.25 + ((seed * 0.31) % 0.7)) - cycle * 90;
    const y = shore * (0.06 + ((seed * 0.17) % 0.22)) + cycle * 48;
    for (let i = 0; i < 22; i++) {
      ctx.globalAlpha = (1 - i / 22) * (1 - cycle * 0.6);
      ctx.fillStyle = i < 3 ? '#ffffff' : '#c9c4ff';
      ctx.fillRect(Math.round(x + i * 1.9), Math.round(y - i), i < 4 ? 2 : 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}
