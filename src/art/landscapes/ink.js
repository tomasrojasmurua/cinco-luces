/** Pintura a tinta: cerros aguados sobre papel, un sol rojo y dos carpas que nadan en el vacío. */
import { createRng } from '../../core/rng.js';
import { blend, clamp, fbm, noise, Painting, rgb, smooth } from '../painting.js';
import { context, createCanvas } from '../pixels.js';
import { drift } from './water.js';

const PAPER = rgb('#efe4cc');
const INK = rgb('#1d1f2b');
const RED = rgb('#c8372d');

/** Pincelada: gruesa al centro, seca y deshilachada al final. @param {Painting} art @param {[number, number][]} path @param {number} width @param {() => number} rng @param {{ color?: import('../painting.js').Color, wet?: number }} [look] */
function brush(art, path, width, rng, { color = INK, wet = 0.9 } = {}) {
  const seed = Math.floor(rng() * 900);
  let run = 0;
  const soaked = new Set(); // cada punto se entinta una sola vez por trazo
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = path[i - 1];
    const [x1, y1] = path[i];
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [nx, ny] = [-(y1 - y0) / length, (x1 - x0) / length];
    for (let k = 0; k < length; k += 0.6) {
      run += 0.6;
      const u = (i - 1 + k / length) / (path.length - 1);
      const half = (width / 2) * (0.35 + Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12)) * 0.75);
      for (let j = -half; j <= half; j += 0.6) {
        const bristle = noise(j * 1.3 + 40, run / 30, seed);
        if (bristle < smooth(0.55, 1.05, u) * 0.75) continue;
        const edge = Math.abs(j) / (half + 0.01);
        const [px, py] = [Math.floor(x0 + (x1 - x0) * (k / length) + nx * j), Math.floor(y0 + (y1 - y0) * (k / length) + ny * j)];
        const spot = py * art.width + px;
        if (soaked.has(spot)) continue;
        soaked.add(spot);
        art.dot(px, py, color, clamp(wet * (0.62 + bristle * 0.45 + edge * 0.15)));
      }
    }
  }
}

/** Pino de acantilado hecho de trazos cortos. @param {Painting} art @param {number} x @param {number} y @param {number} h @param {() => number} rng @param {number} lean */
function pine(art, x, y, h, rng, lean) {
  brush(art, [[x, y], [x + lean * h * 0.18, y - h * 0.4], [x + lean * h * 0.1, y - h * 0.7], [x + lean * h * 0.34, y - h]], h * 0.085, rng);
  for (const [at, side, size] of [[0.45, 1, 0.52], [0.6, -1, 0.42], [0.72, 1, 0.46], [0.86, -1, 0.34], [0.98, 1, 0.36]]) {
    const [bx, by] = [x + lean * h * (0.1 + at * 0.2), y - h * at];
    brush(art, [[bx, by], [bx + side * h * size * 0.5, by - h * 0.04], [bx + side * h * size, by]], h * 0.03, rng);
    for (let i = 0; i < 26; i++) {
      const u = 0.25 + rng() * 0.85;
      const [px, py] = [bx + side * h * size * u + (rng() - 0.5) * h * 0.1, by - h * 0.04 - rng() * h * 0.055];
      for (let k = 0; k < h * 0.055; k++) for (const d of [-0.7, 0, 0.7]) art.dot(px + d * k, py - k * 0.7, INK, 0.62);
    }
  }
}

/** @param {number} width @param {number} height */
export function createInk(width, height) {
  const rng = createRng(6060);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);

  art.fill((x, y) => {
    const fiber = noise(x / 14, y / 1.4, 3) * 0.35 + noise(x / 1.3, y / 12, 4) * 0.3 + fbm(x / 60, y / 60, 5) * 0.35;
    const age = clamp(Math.hypot((x / width - 0.5) * 1.1, y / height - 0.45) - 0.42) * 0.9;
    return blend(blend(PAPER, rgb('#d8c6a2'), fiber * 0.5), rgb('#a88a62'), age);
  });

  // Sol
  const sun = { x: width * 0.7, y: shore * 0.33, r: 31 * s };
  for (let y = -sun.r - 3; y <= sun.r + 3; y++) for (let x = -sun.r - 3; x <= sun.r + 3; x++) {
    const d = Math.hypot(x, y) + (noise(x / 5 + 9, y / 5, 7) - 0.5) * 3;
    if (d < sun.r) art.dot(sun.x + x, sun.y + y, RED, 0.72 + noise(x / 9, y / 7, 8) * 0.28 + smooth(sun.r - 3, sun.r, d) * 0.1);
  }

  // Cerros: tinta cargada en la cumbre que se disuelve en la niebla
  for (const [k, tall, scale, dark, seed] of [[0.62, 0.42, 34, 0.22, 3], [0.74, 0.4, 28, 0.36, 9], [0.86, 0.36, 25, 0.55, 17], [0.98, 0.24, 30, 0.82, 26]]) {
    for (let x = 0; x < width; x++) {
      const spine = 1 - Math.abs(fbm(x / (scale * s), seed, seed, 4) * 2 - 1);
      const top = shore * (k - tall * clamp(spine ** 2.2 * 0.95 - 0.06)) + noise(x / 2.4, seed, 2) * 3;
      const reach = shore * (0.13 + tall * 0.62);
      for (let y = Math.floor(top); y < Math.min(shore + 4, top + reach); y++) {
        const u = (y - top) / reach;
        const wash = fbm(x / 9, y / 26, seed + 4, 3);
        const rib = smooth(0.54, 0.66, noise(x / 4.5 + y / 21, y / 24, seed + 7)) * (1 - u) * 0.4;
        const load = dark * ((1 - u) ** 1.5 * (0.6 + wash * 0.6) + smooth(0.07, 0, u) * 0.35 + rib * dark);
        art.dot(x, y, blend(INK, rgb('#3c4a64'), wash * 0.7), clamp(load) * smooth(shore + 3, shore - 26 * s, y));
      }
    }
  }

  // Cascada: el papel que queda sin pintar
  for (let y = shore * 0.6; y < shore * 0.87; y++) for (let k = -2.4 * s; k < 2.4 * s; k++) if (noise(k * 2, y / 20, 6) > 0.32) art.dot(width * 0.41 + Math.sin(y / 11) * 1.6 + k, y, PAPER, 0.85);

  // Peñasco con pinos y refugio
  for (let x = 0; x < width * 0.5; x++) {
    const u = x / (width * 0.44);
    const top = shore * (0.6 + Math.max(0, u) ** 2.4 * 0.42) + (fbm(x / 9, 2, 33, 4) - 0.5) * 17 * s;
    for (let y = Math.floor(top); y < shore + 3; y++) {
      const v = (y - top) / (shore - top + 1);
      const face = smooth(0.4, 0.62, noise(x / 4 + y / 13, y / 17, 12));
      art.dot(x, y, INK, clamp((0.9 - v * 0.78) * (0.42 + face * 0.62)) * smooth(shore + 3, shore - 20 * s, y));
    }
  }
  pine(art, width * 0.09, shore * 0.63, 112 * s, rng, 1);
  pine(art, width * 0.29, shore * 0.74, 56 * s, rng, 1.2);
  const hut = { x: width * 0.2, y: shore * 0.645 };
  brush(art, [[hut.x - 14 * s, hut.y - 11 * s], [hut.x, hut.y - 19 * s], [hut.x + 14 * s, hut.y - 11 * s]], 4 * s, rng);
  for (const dx of [-8, 0, 8]) art.limb(hut.x + dx * s, hut.y - 11 * s, hut.x + dx * s, hut.y, 0.9, 0.9, [INK, INK]);
  art.rect(hut.x - 6 * s, hut.y - 9 * s, 5 * s, 6 * s, rgb('#e89a4a'), 0.85);

  // Bambú en primer plano
  for (const [x, lean, w] of [[0.93, -0.07, 7], [0.985, -0.03, 9]]) {
    for (let k = 0; k < 7; k++) {
      const y0 = height * (0.66 - k * 0.1);
      brush(art, [[width * x + (k * height * 0.1) * lean, y0], [width * x + ((k + 1) * height * 0.1 - 4) * lean, y0 - height * 0.1 + 4]], w * s, rng, { wet: 0.72 });
    }
  }
  for (let i = 0; i < 38; i++) {
    const [x, y] = [width * (0.78 + rng() * 0.24), height * (0.04 + rng() ** 1.3 * 0.46)];
    const a = Math.PI * (0.3 + rng() * 0.62);
    const long = (13 + rng() * 15) * s;
    brush(art, [[x, y], [x + Math.cos(a) * long * 0.5, y + Math.sin(a) * long * 0.45], [x + Math.cos(a) * long, y + Math.sin(a) * long]], 4.4 * s, rng, { wet: 0.5 + rng() * 0.5 });
  }

  // Orillas y corriente: apenas unas líneas
  for (let i = 0; i < 26; i++) {
    const v = rng();
    const [x, y, long] = [rng() * width, shore + 5 + v * (height - shore), (16 + rng() * 40) * s];
    brush(art, [[x, y], [x + long * 0.5, y + 1.4], [x + long, y]], 1.4 + v * 1.4, rng, { wet: 0.16 + rng() * 0.2 });
  }
  for (const [x, y, r] of [[0.1, 0.9, 25], [0.24, 0.955, 17], [0.83, 0.8, 15]]) {
    for (let j = -r * s * 0.62; j < 5; j++) for (let i = -r * s; i < r * s; i++) {
      const d = (i / (r * s)) ** 2 + (j / (r * s * 0.62)) ** 2 + (noise(i / 5 + r, j / 5, 3) - 0.5) * 0.4;
      if (d < 1) art.dot(width * x + i, height * y + j, INK, clamp(0.3 + d * 0.45 + noise(i / 3, j / 8, 9) * 0.3));
    }
  }
  // Sello con un farol
  const seal = { x: Math.round(width * 0.07), y: Math.round(shore * 0.16), w: Math.round(17 * s) };
  for (let j = 0; j < seal.w * 1.25; j++) for (let i = 0; i < seal.w; i++) {
    const [u, v] = [(i / seal.w - 0.5) * 2, (j / (seal.w * 1.25) - 0.5) * 2];
    const lantern = Math.abs(u) < 0.62 * Math.sqrt(Math.max(0, 1 - v * v * 1.5)) && (Math.abs(u) > 0.22 || Math.abs(v) > 0.5) || (Math.abs(u) < 0.12 && Math.abs(v) < 0.86);
    if (noise(i / 1.5, j / 1.5, 5) > 0.2) art.dot(seal.x + i, seal.y + j, lantern ? PAPER : RED, 0.9);
  }

  const still = art.toCanvas();
  const banks = [inkMist(width * 2, Math.round(40 * s), 11), inkMist(width * 2, Math.round(30 * s), 15)];
  const blots = Array.from({ length: 3 }, (_, i) => ({ x: width * (0.3 + i * 0.24), y: height * (0.72 + ((i * 7) % 3) * 0.08), at: i * 6 }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t @param {boolean} showWater */
    draw(ctx, t, showWater) {
      ctx.drawImage(still, 0, 0);
      drift(ctx, banks[0], shore * 0.58, t * 1.8, 0.8);
      drift(ctx, banks[1], shore * 0.8, -t * 2.6, 0.85);
      ctx.fillStyle = '#22242f';
      for (let i = 0; i < 7; i++) { // grullas de tres trazos
        const x = ((t * 8 + 70) % (width + 160)) - 60 - Math.abs(i - 2) * 13;
        const y = shore * 0.2 + (i - 2) * 7 + Math.sin(t * 0.6 + i) * 2;
        const wing = Math.sin(t * 3.4 + i * 0.8) * 5;
        for (let k = 0; k < 7; k++) {
          ctx.globalAlpha = 0.95 - k * 0.09;
          ctx.fillRect(Math.round(x - k), Math.round(y - (wing * k) / 7), k < 4 ? 2 : 1, 1);
          ctx.fillRect(Math.round(x + k * 0.8), Math.round(y - (wing * k) / 8), 1, k < 3 ? 2 : 1);
        }
        ctx.globalAlpha = 0.9;
        ctx.fillRect(Math.round(x + 3), Math.round(y), 6, 1);
      }
      ctx.globalAlpha = 1;
      if (!showWater) return;
      for (const { x, y, at } of blots) blot(ctx, x, y, ((t + at) % 18) / 18, 34 * s);
      koi(ctx, width * 0.5, height * 0.76, width * 0.25, height * 0.055, t * 0.2, s, true);
      koi(ctx, width * 0.5, height * 0.76, width * 0.25, height * 0.055, t * 0.2 + Math.PI, s, false);
      boat(ctx, width * 0.62 + Math.sin(t * 0.07) * 28 * s, shore + 13 * s + Math.sin(t * 0.9), s);
    },
  };
}

/** Bruma del color del papel, sin tramado: se comporta como aguada. @param {number} width @param {number} height @param {number} seed */
function inkMist(width, height, seed) {
  const canvas = createCanvas(width, height);
  const ctx = context(canvas);
  const rng = createRng(seed);
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [rng() * width, height * (0.3 + rng() * 0.4), height * (0.45 + rng() * 0.25)];
    for (const at of [x - width, x, x + width]) {
      ctx.save();
      ctx.translate(at, y);
      ctx.scale(3.4, 0.72);
      const haze = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      haze.addColorStop(0, 'rgba(239,228,204,.55)');
      haze.addColorStop(1, 'rgba(239,228,204,0)');
      ctx.fillStyle = haze;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
  }
  return canvas;
}

/** Gota de tinta que se abre en el agua y desaparece. @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} age @param {number} size */
function blot(ctx, x, y, age, size) {
  const r = size * Math.sqrt(age);
  ctx.fillStyle = '#2a3044';
  for (let a = 0; a < Math.PI * 2; a += 0.05) {
    const lobe = 1 + Math.sin(a * 5 + x) * 0.06 + Math.sin(a * 9 + y) * 0.04;
    for (const [k, alpha] of [[1, 0.42], [0.95, 0.3], [0.88, 0.2], [0.8, 0.15], [0.7, 0.1], [0.58, 0.08], [0.45, 0.06], [0.3, 0.05]]) {
      ctx.globalAlpha = alpha * (1 - age) ** 1.3;
      ctx.fillRect(Math.round(x + Math.cos(a) * r * lobe * k), Math.round(y + Math.sin(a) * r * lobe * k * 0.42), 2, 1);
    }
  }
  ctx.globalAlpha = 1;
}

/** Carpa que recorre un óvalo; el cuerpo sigue la curva. @param {CanvasRenderingContext2D} ctx @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {number} at @param {number} s @param {boolean} red */
function koi(ctx, cx, cy, rx, ry, at, s, red) {
  const length = Math.round(46 * s);
  for (let k = length; k >= 0; k--) {
    const u = k / length;
    const a = at - (k / rx) * 0.95;
    const wave = Math.sin(at * 14 - k * 0.13) * u * 4;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry * 2 + wave * 0.6;
    const half = u > 0.84 ? 1.5 + (u - 0.84) * 34 : 6.4 * Math.sin(Math.PI * Math.min(0.96, u * 0.86 + 0.16)) ** 0.8;
    const spot = noise(k / 7, red ? 3 : 8, 21) > 0.47 || k < 4;
    ctx.globalAlpha = u > 0.84 ? 0.6 : 0.94;
    ctx.fillStyle = red ? (spot ? '#c8372d' : '#e26a4c') : spot ? '#23263a' : '#fff8ea';
    const h = Math.max(1, Math.round(half * s * 1.5));
    const [tx, ty] = [Math.abs(Math.sin(a) * rx), Math.abs(Math.cos(a) * ry * 2)]; // hacia dónde avanza
    const [w, tall] = [Math.max(2, Math.round((h * ty) / Math.hypot(tx, ty))), Math.max(2, Math.round((h * tx) / Math.hypot(tx, ty)))];
    ctx.fillRect(Math.round(x - w / 2), Math.round(y - tall / 2), w, tall);
    if (Math.round(u * length) === Math.round(length * 0.27)) { ctx.globalAlpha = 0.5; ctx.fillRect(Math.round(x - 3), Math.round(y - h), 5, 3); ctx.fillRect(Math.round(x - 3), Math.round(y + h - 2), 5, 3); }
    if (k === 5) { ctx.globalAlpha = 1; ctx.fillStyle = '#14151f'; ctx.fillRect(Math.round(x), Math.round(y - h / 2 + 1), 1, 1); ctx.fillRect(Math.round(x), Math.round(y + h / 2 - 2), 1, 1); }
  }
  ctx.globalAlpha = 1;
}

/** @param {CanvasRenderingContext2D} ctx @param {number} cx @param {number} cy @param {number} s */
function boat(ctx, cx, cy, s) {
  const [x, y] = [Math.round(cx), Math.round(cy)];
  ctx.fillStyle = '#1d1f2b';
  const half = Math.round(21 * s);
  for (let dx = -half; dx <= half; dx++) ctx.fillRect(x + dx, y - Math.round((dx / half) ** 2 * 6), 1, Math.max(1, Math.round((1 - (dx / half) ** 2) * 4) + 1));
  ctx.fillRect(x - 2, y - 14, 4, 11);
  for (let k = 0; k < 5; k++) ctx.fillRect(x - 2 - k * 2, y - 17 + k, 4 + k * 4, 1);
  for (let k = 0; k < 24; k++) ctx.fillRect(x + 5 + Math.round(k * 0.7), y - 14 + k, 1, 1);
  ctx.globalAlpha = 0.18;
  ctx.fillRect(x - half + 5, y + 5, half * 2 - 10, 1);
  ctx.fillRect(x - half + 12, y + 8, half * 2 - 26, 1);
  ctx.globalAlpha = 1;
}
