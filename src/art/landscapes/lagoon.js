/** Laguna al amanecer: cerros en capas, niebla y un pabellón que se refleja. */
import { createRng } from '../../core/rng.js';
import { flyingCrane, standingCrane } from '../fauna/garden.js';
import { blend, branch, conifer, foliage, gradient, mistBank, mountain, noise, Painting, place, rgb, ridge, stoneLantern, stopsOf } from '../painting.js';
import { drift, ripple, Water } from './water.js';

const SKY = stopsOf([[0, '#27405f'], [0.28, '#55799c'], [0.52, '#a9a9bd'], [0.72, '#efb9a2'], [0.9, '#ffd9a8'], [1, '#ffe9c4']]);
const PINE = ['#5f8f86', '#2f6063', '#173a45'].map(rgb);
const PAD = ['#a9cf94', '#5f9c78', '#2f6b63', '#173f49'].map(rgb);
const BARK = /** @type {[import('../painting.js').Color, import('../painting.js').Color]} */ (['#7a5a50', '#3a2c38'].map(rgb));

/** @param {Painting} art @param {number} x @param {number} y @param {number} s */
function pavilion(art, x, y, s) {
  const [roofLit, roof, roofDark, wall, wood, light] = ['#6b8792', '#3b5a6a', '#1f3644', '#f0dcc0', '#a5463c', '#ffd27a'].map(rgb);
  let base = y;
  for (const [tier, half] of [[0, 15], [1, 11], [2, 7]]) {
    const w = Math.round(half * s);
    const tall = Math.round((tier ? 7 : 9) * s);
    art.rect(x - w + 3, base - tall, (w - 3) * 2 + 1, tall, wall);
    art.rect(x + Math.round(w * 0.35), base - tall, w - 3 - Math.round(w * 0.35) + 1, tall, blend(wall, [0, 0, 0], 0.28));
    for (let k = -w + 3; k <= w - 3; k += Math.max(3, Math.round(4 * s))) art.rect(x + k, base - tall, 1, tall, wood);
    for (let k = -w + 5; k < w - 4; k += Math.max(3, Math.round(4 * s))) art.rect(x + k, base - tall + 2, 2, Math.max(2, tall - 5), light);
    base -= tall;
    for (let r = 0; r < Math.round(6 * s); r++) {
      const reach = Math.round(w + 4 * s - r * 1.9 + (r === 0 ? 2 : 0));
      for (let dx = -reach; dx <= reach; dx++) {
        const lift = Math.abs(dx) > reach - 3 && r < 2 ? 1 : 0;
        art.dot(x + dx, base - r - lift, r === 0 ? roofDark : dx < -reach * 0.2 ? roofLit : dx < reach * 0.5 ? roof : roofDark);
      }
    }
    base -= Math.round(5 * s);
  }
  art.rect(x, base - Math.round(8 * s), 1, Math.round(8 * s), rgb('#e9b24c'));
  art.glow(x, y - 8 * s, 34 * s, rgb('#ffb04a'), 0.34);
}

/** @param {number} width @param {number} height */
export function createLagoon(width, height) {
  const rng = createRng(2027);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const sun = { x: width * 0.66, y: shore * 0.5, r: 17 * s };
  const art = new Painting(width, height);

  art.fill((x, y) => {
    const streak = noise(x / 46, y / 5, 3) * noise(x / 15, y / 3, 9);
    const base = gradient(SKY, y / shore);
    return blend(base, [255, 226, 205], Math.max(0, streak - 0.34) * 1.5 * (y / shore));
  });
  art.glow(sun.x, sun.y, 150 * s, [255, 190, 130], 0.6);
  for (let y = -sun.r; y <= sun.r; y++) for (let x = -sun.r; x <= sun.r; x++) if (Math.hypot(x, y) < sun.r) art.dot(sun.x + x, sun.y + y, blend([255, 250, 230], [255, 214, 160], (y / sun.r + 1) * 0.42));

  const layers = [
    { base: 0.97, height: 0.62, scale: 66, seed: 4, lit: '#c3b3c0', dark: '#8f97b3', mist: '#f0c4b0', fog: 0.95 },
    { base: 0.98, height: 0.5, scale: 54, seed: 11, lit: '#a99fb0', dark: '#6b80a0', mist: '#eec3ae', fog: 0.95 },
    { base: 0.99, height: 0.36, scale: 48, seed: 23, lit: '#88949f', dark: '#486a84', mist: '#e6bfae', fog: 0.9 },
    { base: 1, height: 0.22, scale: 40, seed: 38, lit: '#64888c', dark: '#2f5566', mist: '#cbb4ab', fog: 0.75 },
  ];
  for (const [i, layer] of layers.entries()) {
    const profile = ridge(width, { ...layer, base: shore * layer.base, height: shore * layer.height, scale: layer.scale * s });
    mountain(art, profile, shore, layer);
    if (i < 2) continue;
    const tone = i === 2 ? 0.3 : 0.1;
    const ramp = PINE.map((c) => blend(c, rgb(layer.mist), tone));
    for (let n = 0; n < width / (i === 2 ? 3.4 : 4.5); n++) {
      const x = Math.floor(rng() * width);
      conifer(art, x, profile[x] + rng() * (i === 2 ? 14 : 24) * s + 3, (6 + rng() * 6) * (i === 2 ? 1 : 1.5) * s, ramp, rng);
    }
  }

  // Islote con pabellón, pino y farol
  const isle = { x: width * 0.25, half: 54 * s };
  for (let dx = -isle.half; dx <= isle.half; dx++) {
    const top = (1 - (dx / isle.half) ** 2) * 9 * s + noise(dx / 6, 1, 8) * 2.5;
    for (let k = 0; k < top; k++) art.dot(isle.x + dx, shore - k, blend(rgb('#27464a'), rgb(k > top - 2.5 ? '#8fae74' : '#4c7560'), dx < 0 ? 0.95 : 0.6));
  }
  for (let i = 0; i < 9; i++) conifer(art, isle.x + (rng() * 2 - 1) * isle.half * 0.85, shore - 3 * s, (11 + rng() * 15) * s, PINE, rng);
  pavilion(art, Math.round(isle.x + 4 * s), Math.round(shore - 7 * s), s);
  foliage(art, isle.x - 26 * s, shore - 7 * s, 11 * s, 5 * s, PAD, rng, 1.8);
  foliage(art, isle.x + 30 * s, shore - 6 * s, 13 * s, 5 * s, PAD, rng, 1.8);
  stoneLantern(art, Math.round(isle.x + 41 * s), Math.round(shore - 2), 1);

  // Pino centenario que enmarca la vista
  const tips = branch(art, { x: width + 3, y: shore * 0.66, angle: Math.PI * 1.2, length: 66 * s, width: 9 * s, depth: 2 }, BARK, createRng(12));
  for (const tip of tips) foliage(art, tip.x, tip.y - 2, (15 + tip.depth * 4) * s, (5 + tip.depth) * s, PAD, rng, 1.9);

  const still = art.toCanvas();
  const birds = { flying: [1, 0.1, -0.8].map(flyingCrane), standing: [standingCrane(false), standingCrane(true)] };
  const water = new Water(width, height, shore, { far: 'rgba(196,176,180,.28)', near: 'rgba(20,52,74,.82)', glint: '#fff0d2', calm: 0.7, clarity: 0.92 });
  const banks = [mistBank(width * 2, Math.round(34 * s), '#f7d9c6', 5, 0.85), mistBank(width * 2, Math.round(26 * s), '#e9d3cf', 9, 0.8), mistBank(width * 2, Math.round(20 * s), '#ffeedd', 14, 0.75)];
  const lilies = Array.from({ length: Math.round(width / 15) }, () => ({ x: rng() * width, y: shore + (height - shore) * (0.16 + rng() * 0.8), bloom: rng() < 0.4, phase: rng() * 9 }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t */
    draw(ctx, t) {
      ctx.drawImage(still, 0, 0);
      drift(ctx, banks[0], shore * 0.6, t * 2.2, 0.8);
      drift(ctx, banks[1], shore * 0.78, -t * 3.1, 0.85);
      cranes(ctx, birds.flying, t, width, shore);
      drift(ctx, banks[2], shore - 15 * s, t * 4, 0.9);
      water.draw(ctx, t);
      ctx.fillStyle = '#ffe9c4'; // estela del sol
      for (let row = 2; row < height - shore; row += 2) {
        const half = 3 + row * 0.16;
        const x = sun.x + Math.sin(row * 0.8 + t * 2) * half * 0.6;
        ctx.globalAlpha = Math.max(0, 0.6 - row / (height - shore) * 0.62) * (Math.sin(row * 1.9 + t * 3) > -0.3 ? 1 : 0.2);
        ctx.fillRect(Math.round(x - half / 2), shore + row, Math.round(half), 1);
      }
      ctx.globalAlpha = 1;
      for (const { x, y, bloom, phase } of lilies) lily(ctx, x + Math.sin(t * 0.4 + phase) * 1.5, y, 0.6 + ((y - shore) / (height - shore)) * 1.5, bloom);
      const wader = { x: width * 0.86, y: shore + 17 * s };
      ripple(ctx, wader.x, wader.y, (t * 0.22) % 1, '#fff4e0');
      place(ctx, birds.standing[Math.sin(t * 0.4) > 0.35 ? 1 : 0], wader.x, wader.y, true);
      place(ctx, birds.standing[Math.sin(t * 0.33 + 2) > 0.5 ? 1 : 0], width * 0.75, shore + 27 * s);
      rowboat(ctx, width * 0.52 + Math.sin(t * 0.09) * 26 * s, shore + 20 * s + Math.sin(t) * 0.8, t);
      for (let i = 0; i < 4; i++) {
        const cycle = (t / 6 + i * 0.27) % 1;
        const seed = Math.floor(t / 6 + i * 0.27) + i * 5;
        ripple(ctx, ((seed * 73) % 100) / 100 * width, shore + (0.2 + ((seed * 31) % 70) / 100) * (height - shore), cycle * 2.2, '#fff4e0');
      }
    },
  };
}

/** Bandada en formación. @param {CanvasRenderingContext2D} ctx @param {HTMLCanvasElement[]} poses @param {number} t @param {number} width @param {number} shore */
function cranes(ctx, poses, t, width, shore) {
  for (let i = 0; i < 5; i++) {
    const rank = Math.abs(i - 2);
    const beat = Math.floor(t * 4.5 + i * 0.8) % 4;
    place(ctx, poses[[0, 1, 2, 1][beat]], ((t * 9 + 60) % (width + 260)) - 90 - rank * 30 + (i > 2 ? 9 : 0), shore * 0.3 + (i - 2) * 17 + Math.sin(t * 0.5 + i) * 3);
  }
}

/** @param {CanvasRenderingContext2D} ctx @param {number} cx @param {number} cy @param {number} k @param {boolean} bloom */
export function lily(ctx, cx, cy, k, bloom) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const w = Math.max(3, Math.round(5 * k));
  ctx.fillStyle = '#1f4a4c';
  ctx.fillRect(x - w, y + 1, w * 2, Math.max(1, Math.round(k)));
  ctx.fillStyle = '#4f8f6a';
  ctx.fillRect(x - w + 1, y, w * 2 - 2, Math.max(1, Math.round(k)));
  ctx.fillStyle = '#8fc282';
  ctx.fillRect(x - w + 2, y, w, 1);
  if (!bloom) return;
  const b = Math.max(1, Math.round(k * 1.4));
  ctx.fillStyle = '#f27a9c';
  ctx.fillRect(x - b, y - b, b * 2 + 1, b);
  ctx.fillStyle = '#ffd3dc';
  ctx.fillRect(x - b + 1, y - b - 1, b * 2 - 1, b);
  ctx.fillStyle = '#ffe28a';
  ctx.fillRect(x, y - b, 1, 1);
}

/** @param {CanvasRenderingContext2D} ctx @param {number} cx @param {number} cy @param {number} t */
function rowboat(ctx, cx, cy, t) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const block = (/** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ c) => { ctx.fillStyle = c; ctx.fillRect(x + dx, y + dy, w, h); };
  block(-17, -4, 34, 1, '#a8765a');
  block(-15, -3, 30, 2, '#6a4240');
  block(-12, -1, 24, 1, '#3c2832');
  block(-19, -5, 3, 1, '#a8765a');
  block(16, -5, 3, 1, '#a8765a');
  block(-3, -13, 5, 9, '#3f5a78'); // viajero con sombrero
  block(1, -13, 1, 9, '#2a3e58');
  block(-5, -15, 9, 1, '#e8c98e');
  block(-3, -16, 5, 1, '#f5deb0');
  block(-1, -17, 1, 1, '#f5deb0');
  block(10, -15, 1, 11, '#4a3436');
  block(8, -14, 4, 4, '#ff9a4a');
  block(9, -13, 2, 2, '#fff2c0');
  ctx.fillStyle = 'rgba(255,190,110,.16)';
  const r = 7 + Math.round(Math.sin(t * 5) * 0.8);
  ctx.fillRect(x + 10 - r, y - 12 - r + 2, r * 2, r * 2 - 4);
  ctx.fillRect(x + 10 - r + 2, y - 12 - r, r * 2 - 4, r * 2);
}
