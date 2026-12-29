/** Ventana con lluvia: la ciudad se vuelve luz borrosa, el gato duerme y el té todavía humea. */
import { createRng } from '../../core/rng.js';
import { blend, clamp, figure, foliage, gradient, leaf, noise, Painting, place, rampOf, rgb, smooth, stopsOf, tone } from '../painting.js';

const DUSK = stopsOf([[0, '#1c2450'], [0.4, '#3c3c7c'], [0.7, '#8a5490'], [1, '#e08a88']]);
const WOOD = rampOf('#c88a5c', '#8a5444', '#54323c', '#2c1c2e');
const LEAVES = rampOf('#b8e08a', '#5ca86a', '#28685c', '#163c48');

/** Gato enroscado que respira. @param {number} breath */
const sleeper = (breath) => figure(66, 34, (art) => {
  const [fur, dark] = [rampOf('#ffcf8a', '#f0934c', '#b85c3c', '#6c3440'), rgb('#4a2434')];
  art.ball(33, 21 - breath * 0.6, 25, 12 + breath * 0.6, fur);
  for (const x of [22, 29, 36, 43]) for (let k = 0; k < 9; k++) art.rect(x + Math.sin(k / 4) * 2, 9.5 - breath + k + ((x - 32) / 13) ** 2 * 2, 2, 1, fur[2]);
  art.limb(52, 29, 24, 31, 3, 2.4, fur);
  art.ball(23, 31, 3, 2.4, rampOf('#fff4e4', '#e8c4b0'));
  art.ball(14, 22, 9, 7.6, fur);
  art.polygon([[7, 17], [7, 9], [13, 14]], () => fur[1]);
  art.polygon([[15, 14], [21, 9], [21, 18]], () => fur[2]);
  art.ball(11, 25, 4, 2.8, rampOf('#fff4e4', '#f0d0bc'));
  art.rect(6, 22, 3, 1, dark); art.rect(14, 22, 3, 1, dark); art.dot(11, 24, rgb('#e8687c'));
});

/** @param {number} width @param {number} height */
export function createRainyWindow(width, height) {
  const rng = createRng(9494);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);
  const glass = { x0: 12 * s, x1: width - 12 * s, y0: height * 0.055, y1: height * 0.545 };
  const sill = glass.y1 + 9 * s;

  // Ciudad: edificios en capas y puntos de luz fuera de foco
  art.fill((x, y) => blend(gradient(DUSK, y / glass.y1), [240, 150, 150], smooth(0.5, 0.7, noise(x / 46, y / 12, 5)) * 0.35), 0, glass.y1);
  for (const [k, far] of [[0.4, 0.7], [0.56, 0.42], [0.72, 0.12]]) {
    let x = -8;
    while (x < width) {
      const w = (15 + rng() * 25) * s;
      const top = glass.y1 * (k + (rng() - 0.5) * 0.24);
      const body = blend(rgb('#141838'), gradient(DUSK, 0.85), far);
      for (let j = 0; j < w; j++) for (let y = Math.floor(top); y < glass.y1; y++) art.dot(x + j, y, blend(body, gradient(DUSK, y / glass.y1), j / w < 0.14 ? 0.3 : 0.05 + ((y - top) / glass.y1) * 0.3));
      if (rng() < 0.4) art.rect(x + w / 2, top - 11 * s, 1, 11 * s, body);
      for (let y = top + 5; y < glass.y1 - 3; y += 6 * s) for (let j = 3; j < w - 3; j += 5 * s) if (rng() < 0.36) art.rect(x + j, y, Math.max(2, 2 * s), Math.max(2, 3 * s), blend(rng() < 0.75 ? rgb('#ffd27a') : rgb('#8ae0f0'), body, far * 0.6));
      x += w + rng() * 5;
    }
  }
  const LIGHTS = ['#ffb05c', '#ff6a8a', '#7ad8f0', '#ffe08a', '#c08af0', '#8af0b8'].map(rgb);
  const orbs = Array.from({ length: Math.round(44 * (width / 290)) }, () => ({ x: rng() * width, y: glass.y1 * (0.5 + rng() * 0.48), r: (3 + rng() ** 2 * 11) * s, color: LIGHTS[Math.floor(rng() * 6)] }));
  for (const { x, y, r, color } of orbs) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j) / r;
    if (d < 1) art.dot(x + i, y + j, color, 0.26 + smooth(0.75, 1, d) * 0.22);
  }

  // Muro y marco
  const inPane = (/** @type {number} */ x, /** @type {number} */ y) => x > glass.x0 && x < glass.x1 && y > glass.y0 && y < glass.y1;
  const mullions = [width * 0.355, width * 0.69];
  const rail = glass.y0 + (glass.y1 - glass.y0) * 0.27;
  const grainOf = (/** @type {number} */ along, /** @type {number} */ across) => noise(along / 26, across / 1.6, 7) * 0.4;
  art.fill((x, y) => {
    if (inPane(x, y)) {
      for (const at of mullions) if (Math.abs(x - at) < 3.4 * s) return tone(WOOD, 0.24 + ((x - at) / (3.4 * s)) * 0.26 + grainOf(y, x));
      if (Math.abs(y - rail) < 3 * s) return tone(WOOD, 0.24 + ((y - rail) / (3 * s)) * 0.3 + grainOf(x, y));
      const edge = Math.min(x - glass.x0, glass.x1 - x, y - glass.y0, glass.y1 - y);
      return blend(art.at(x, y), [200, 210, 240], smooth(17 * s, 0, edge) * 0.2); // vaho en las orillas
    }
    const out = Math.max(glass.x0 - x, x - glass.x1, glass.y0 - y, y - glass.y1);
    if (out < 9 * s) return tone(WOOD, clamp(0.16 + (out < 2 ? 0.55 : 0) + out / (9 * s) * 0.35 + (x > glass.x1 || y > glass.y1 ? 0.12 : 0) + grainOf(x + y, x - y)));
    return blend(rgb('#6c4a6c'), rgb('#38284c'), clamp(Math.abs(x / width - 0.72) * 0.8 + noise(x / 5, y / 5, 9) * 0.25 + (y / height) * 0.3));
  });
  // Alféizar y mueble
  for (let y = Math.round(sill); y < sill + 13 * s; y++) for (let x = 0; x < width; x++) art.dot(x, y, tone(WOOD, clamp(0.06 + ((y - sill) / (13 * s)) * 0.5 + grainOf(x, y * 2) + Math.abs(x / width - 0.7) * 0.25)));
  const shelf = sill + 13 * s;
  art.fill((x, y) => blend(blend(rgb('#7a4a5c'), rgb('#2c1e3c'), clamp((y - shelf) / (height - shelf) * 0.8 + Math.abs(x / width - 0.7) * 0.4)), rgb('#1c142c'), smooth(16, 0, y - shelf) * 0.55), shelf, height);

  // Biblioteca baja
  const BOOKS = ['#d8604c', '#e8a84c', '#4c8c94', '#7c5ca8', '#c8d0b0', '#3c5c8c', '#d88aa0', '#6c9c64'].map(rgb);
  for (let row = 0; row < 6; row++) {
    const base = shelf + (54 + row * 62) * s;
    for (let y = 0; y < 5 * s; y++) for (let x = 0; x < width; x++) art.dot(x, base + y, tone(WOOD, 0.2 + y / (5 * s) * 0.5 + grainOf(x, y)));
    let x = 4 + rng() * 9;
    while (x < width - 6) {
      if (rng() < 0.1) { // un hueco con planta u objeto
        foliage(art, x + 13 * s, base - 14 * s, 13 * s, 10 * s, LEAVES, rng, 1.8);
        art.ball(x + 13 * s, base - 5 * s, 7 * s, 6 * s, rampOf('#fff0dc', '#d8a894', '#8a5c74'));
        x += 29 * s;
        continue;
      }
      const w = Math.round((4 + rng() * 5) * s);
      const h = (27 + rng() * 17) * s;
      const color = blend(BOOKS[Math.floor(rng() * 8)], rgb('#2c1e3c'), 0.24 + Math.abs(x / width - 0.7) * 0.3);
      for (let i = 0; i < w; i++) for (let y = 0; y < h; y++) art.dot(x + i, base - y, blend(color, i === 0 ? [255, 230, 200] : [20, 12, 32], i === 0 ? 0.3 : (i / w) * 0.4));
      art.rect(x + 1, base - h * 0.8, w - 2, 1, rgb('#ffe0a0'));
      art.rect(x + 1, base - h * 0.22, w - 2, 1, rgb('#ffe0a0'));
      x += w + (rng() < 0.12 ? 5 : 0);
    }
  }

  // Lámpara, tazas y plantas del alféizar
  const lamp = { x: width * 0.87, y: sill + 5 * s };
  art.limb(lamp.x, lamp.y, lamp.x, lamp.y - 44 * s, 1.6, 1.4, rampOf('#ffe0a0', '#b87a4c', '#5c3440'));
  art.ball(lamp.x, lamp.y - 1, 10 * s, 3 * s, rampOf('#ffe0a0', '#b87a4c', '#5c3440'));
  for (let y = 0; y < 24 * s; y++) { const half = (9 + (y / (24 * s)) * 11) * s; for (let i = -half; i < half; i++) art.dot(lamp.x + i, lamp.y - 62 * s + y, blend([255, 246, 206], rgb('#f0a45c'), clamp(Math.abs(i / half) * 0.8 + (1 - y / (24 * s)) * 0.3))); }
  art.glow(lamp.x, lamp.y - 44 * s, 120 * s, [255, 160, 80], 0.55);
  const monstera = { x: width * 0.115, y: sill + 5 * s };
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.1 + i * 0.1);
    const reach = (30 + ((i * 13) % 29)) * s;
    const [lx, ly] = [monstera.x + Math.cos(a) * reach * 0.6, monstera.y - 14 * s + Math.sin(a) * reach];
    art.limb(monstera.x, monstera.y - 13 * s, lx, ly, 0.9, 0.7, LEAVES.slice(1));
    leaf(art, lx, ly, a + (Math.cos(a) > 0 ? 0.5 : -0.5), 23 * s, 15 * s, LEAVES, 0.9);
  }
  art.ball(monstera.x, monstera.y - 7 * s, 12 * s, 10 * s, rampOf('#fff4e4', '#e8b8a4', '#a86c7c', '#5c3c5c'));
  for (const [x, long] of [[0.2, 74], [0.5, 40], [0.78, 58]]) { // potos colgantes
    art.ball(width * x, glass.y0 + 9 * s, 11 * s, 8 * s, rampOf('#ffd0a8', '#c87c64', '#6c3c54'));
    art.limb(width * x, 0, width * x, glass.y0 + 2, 0.6, 0.6, WOOD);
    for (let v = -3; v <= 3; v++) for (let k = 0; k < long * s * (1 - Math.abs(v) * 0.13); k += 5 * s) leaf(art, width * x + v * 4.6 * s + Math.sin(k / 12 + v) * 3, glass.y0 + 9 * s + k, v < 0 ? 2.4 : 0.7, 8 * s, 6 * s, LEAVES, 0.8);
    foliage(art, width * x, glass.y0 + 3 * s, 14 * s, 6 * s, LEAVES, rng, 1.9);
  }
  const cup = { x: width * 0.69, y: sill + 6 * s };
  art.ball(cup.x, cup.y, 13 * s, 3 * s, rampOf('#fff8ec', '#d8b8c0', '#8a6484'));
  for (let y = 0; y < 12 * s; y++) { const half = (9 - (y / (12 * s)) ** 2 * 4) * s; for (let i = -half; i < half; i++) art.dot(cup.x + i, cup.y - 13 * s + y, tone(rampOf('#fffaf0', '#f0c8c0', '#a87490'), clamp(0.7 - (i / half) * 0.4))); }
  art.ball(cup.x, cup.y - 13 * s, 8 * s, 1.8 * s, rampOf('#c87c4c', '#8a4c3c'));
  art.limb(cup.x - 9 * s, cup.y - 10 * s, cup.x - 13 * s, cup.y - 7 * s, 1.4, 1.4, rampOf('#fffaf0', '#f0c8c0'));
  art.limb(cup.x - 13 * s, cup.y - 7 * s, cup.x - 8 * s, cup.y - 4 * s, 1.4, 1.4, rampOf('#f0c8c0', '#a87490'));

  const still = art.toCanvas();
  const pose = [0, 1, 2].map(sleeper);
  const drops = Array.from({ length: Math.round(width * 0.55) }, () => ({ x: glass.x0 + 3 + rng() * (glass.x1 - glass.x0 - 6), y: rng(), size: rng() < 0.2 ? 2 : 1 }));
  const runs = Array.from({ length: Math.round(17 * (width / 290)) }, () => ({ x: glass.x0 + 6 + rng() * (glass.x1 - glass.x0 - 12), at: rng(), speed: 0.03 + rng() * 0.06, phase: rng() * 9 }));
  const bulbs = Array.from({ length: Math.round(width / 15) }, (_, i) => ({ x: i * 15 + 5, y: glass.y0 - 7 * s + Math.sin(i * 0.9) * 3 + 6 }));
  const tall = glass.y1 - glass.y0;
  const isWood = (/** @type {number} */ x, /** @type {number} */ y) => Math.abs(y - rail) < 4 * s || mullions.some((at) => Math.abs(x - at) < 4.5 * s);

  return {
    shore: Math.round(glass.y1),
    /** @param {CanvasRenderingContext2D} ctx @param {number} t */
    draw(ctx, t) {
      ctx.drawImage(still, 0, 0);
      for (let i = 0; i < orbs.length; i += 3) { // luces que titilan
        const { x, y, r, color } = orbs[i];
        if (y > glass.y1 - r || x < glass.x0 + r || x > glass.x1 - r || isWood(x, y)) continue;
        ctx.globalAlpha = 0.16 * (Math.sin(t * 0.9 + i) + 1);
        ctx.fillStyle = `rgb(${color})`;
        for (let j = -r; j <= r; j += 1) ctx.fillRect(Math.round(x - Math.sqrt(r * r - j * j)), Math.round(y + j), Math.round(2 * Math.sqrt(r * r - j * j)), 1);
      }
      ctx.fillStyle = '#c8d8f8'; // lluvia lejana
      for (let i = 0; i < width * 0.36; i++) {
        const v = (i * 0.619 + t * (0.9 + (i % 5) * 0.12)) % 1;
        const [x, y] = [glass.x0 + 3 + ((i * 37 - v * 40 + 900) % (glass.x1 - glass.x0 - 6)), glass.y0 + 3 + v * (tall - 14)];
        if (isWood(x, y)) continue;
        ctx.globalAlpha = 0.24;
        ctx.fillRect(Math.round(x), Math.round(y), 1, 7);
      }
      for (const { x, y, size } of drops) { // gotas quietas
        const py = glass.y0 + 4 + y * (tall - 8);
        if (isWood(x, py)) continue;
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#e8f0ff';
        ctx.fillRect(Math.round(x), Math.round(py), size, size);
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#141838';
        ctx.fillRect(Math.round(x), Math.round(py) + size, size, 1);
      }
      for (const { x, at, speed, phase } of runs) { // gotas que resbalan a tirones
        const v = (at + t * speed + Math.sin(t * 0.8 + phase) * 0.02 + 1) % 1;
        const head = glass.y0 + v * tall;
        for (let k = 0; k < 24 * s; k++) {
          const [px, py] = [x + Math.sin((head - k) / 9 + phase) * 1.7, head - k];
          if (py < glass.y0 + 2 || py > glass.y1 - 2 || isWood(px, py)) continue;
          ctx.globalAlpha = k < 3 ? 0.9 : 0.36 * (1 - k / (24 * s));
          ctx.fillStyle = '#f0f6ff';
          ctx.fillRect(Math.round(px), Math.round(py), k < 3 ? 2 : 1, 1);
        }
      }
      ctx.globalAlpha = 1;
      for (const [i, { x, y }] of bulbs.entries()) { // guirnalda
        const glow = 0.6 + Math.sin(t * 1.2 + i * 1.8) * 0.4;
        ctx.fillStyle = ['#ffd27a', '#ff9a8a', '#a8e8e0'][i % 3];
        ctx.globalAlpha = glow * 0.24;
        ctx.fillRect(x - 2, Math.round(y) - 1, 6, 5);
        ctx.fillRect(x - 1, Math.round(y) - 2, 4, 7);
        ctx.globalAlpha = 0.6 + glow * 0.4;
        ctx.fillRect(x, Math.round(y), 2, 3);
      }
      place(ctx, pose[1 + Math.round(Math.sin(t * 1.1))], width * 0.42, sill + 9 * s);
      ctx.fillStyle = '#fff4ec';
      for (let i = 0; i < 22; i++) { // vapor
        const age = (t * 0.19 + i / 22) % 1;
        ctx.globalAlpha = 0.34 * (1 - age);
        ctx.fillRect(Math.round(cup.x + Math.sin(age * 7 + t * 0.7) * (2 + age * 7)), Math.round(cup.y - 16 * s - age * 38 * s), 1 + Math.round(age * 3), 2);
      }
      ctx.globalAlpha = 1;
    },
  };
}
