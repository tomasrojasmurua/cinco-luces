/**
 * Pintura por píxel en color continuo. Al terminar se reduce a pocos tonos con tramado:
 * así los degradados quedan suaves y, a la vez, conservan el grano del pixel art.
 */
import { bayer, context, createCanvas } from './pixels.js';
import { createRng } from '../core/rng.js';

/** @typedef {[number, number, number]} Color */

const TONE_STEP = 9;

/** @param {string} hex @returns {Color} */
export const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/** @param {Color} a @param {Color} b @param {number} t @returns {Color} */
export const blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** @param {number} v */
export const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** @param {number} a @param {number} b @param {number} v */
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Color dentro de una secuencia de paradas. @param {[number, Color][]} stops @param {number} t @returns {Color} */
export function gradient(stops, t) {
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) return blend(stops[i - 1][1], stops[i][1], clamp((t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])));
  }
  return stops[stops.length - 1][1];
}

/** @param {[number, string][]} stops @returns {[number, Color][]} */
export const stopsOf = (stops) => stops.map(([at, hex]) => [at, rgb(hex)]);

/** @param {number} x @param {number} y @param {number} seed */
function hash(x, y, seed) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Ruido de valor suavizado, de 0 a 1. @param {number} x @param {number} y @param {number} seed */
export function noise(x, y, seed) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const u = x - x0;
  const v = y - y0;
  const fu = u * u * (3 - 2 * u);
  const fv = v * v * (3 - 2 * v);
  const top = hash(x0, y0, seed) * (1 - fu) + hash(x0 + 1, y0, seed) * fu;
  const bottom = hash(x0, y0 + 1, seed) * (1 - fu) + hash(x0 + 1, y0 + 1, seed) * fu;
  return top * (1 - fv) + bottom * fv;
}

/** @param {number} x @param {number} y @param {number} seed @param {number} [octaves] */
export function fbm(x, y, seed, octaves = 4) {
  let sum = 0;
  let weight = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x, y, seed + i * 17) * weight;
    total += weight;
    weight *= 0.5;
    x *= 2.03;
    y *= 2.03;
  }
  return sum / total;
}

/** Piedras: tono propio de cada bloque y cercanía a la grieta (0 en el borde). @param {number} x @param {number} y @param {number} seed @returns {[number, number]} */
export function stones(x, y, seed) {
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  let [first, second, shade] = [9, 9, 0];
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const d = Math.hypot(cx + i + hash(cx + i, cy + j, seed) - x, cy + j + hash(cx + i, cy + j, seed + 9) - y);
      if (d < first) [second, first, shade] = [first, d, hash(cx + i, cy + j, seed + 21)];
      else if (d < second) second = d;
    }
  }
  return [shade, second - first];
}

export class Painting {
  /** @param {number} width @param {number} height @param {{ clear?: boolean }} [options] `clear`: fondo transparente, para figuras sueltas */
  constructor(width, height, { clear = false } = {}) {
    this.width = Math.ceil(width);
    this.height = Math.ceil(height);
    this.data = new Float32Array(this.width * this.height * 3);
    this.cover = clear ? new Uint8Array(this.width * this.height) : null;
  }

  /** @param {number} x @param {number} y @param {Color} color @param {number} [alpha] */
  dot(x, y, color, alpha = 1) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const at = y * this.width + x;
    if (this.cover && !this.cover[at]) {
      this.cover[at] = 1;
      alpha = 1;
    }
    for (let c = 0, i = at * 3; c < 3; c++, i++) this.data[i] += (color[c] - this.data[i]) * alpha;
  }

  /** Suma luz sin tapar lo que hay debajo. @param {number} cx @param {number} cy @param {number} radius @param {Color} color @param {number} power */
  glow(cx, cy, radius, color, power) {
    const x1 = Math.min(this.width - 1, Math.ceil(cx + radius));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + radius));
    for (let y = Math.max(0, Math.floor(cy - radius)); y <= y1; y++) {
      for (let x = Math.max(0, Math.floor(cx - radius)); x <= x1; x++) {
        const d = Math.hypot(x - cx, y - cy) / radius;
        if (d >= 1) continue;
        const light = (1 - d) ** 2 * power;
        const i = (y * this.width + x) * 3;
        for (let c = 0; c < 3; c++) this.data[i + c] = Math.min(255, this.data[i + c] + color[c] * light);
      }
    }
  }

  /** @param {(x: number, y: number) => Color} paint @param {number} [from] @param {number} [to] */
  fill(paint, from = 0, to = this.height) {
    for (let y = Math.max(0, Math.floor(from)); y < Math.min(this.height, to); y++) for (let x = 0; x < this.width; x++) this.dot(x, y, paint(x, y));
  }

  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {Color} color @param {number} [alpha] */
  rect(x, y, w, h, color, alpha = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, color, alpha);
  }

  /** Elipse con volumen, luz desde `light` (−1 izquierda, 1 derecha). @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {Color[]} ramp de clara a oscura @param {number} [light] */
  ball(cx, cy, rx, ry, ramp, light = -1) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        const t = clamp(0.42 - nx * light * 0.3 + ny * 0.45) * (ramp.length - 1);
        const i = Math.min(ramp.length - 2, Math.floor(t));
        this.dot(x, y, blend(ramp[i], ramp[i + 1], t - i));
      }
    }
  }

  /** Trazo de grosor variable. @param {number} x0 @param {number} y0 @param {number} x1 @param {number} y1 @param {number} w0 @param {number} w1 @param {Color} lit @param {Color} dark */
  stroke(x0, y0, x1, y1, w0, w1, lit, dark) {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const w = Math.max(1, w0 + (w1 - w0) * t);
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      for (let k = 0; k < w; k++) this.dot(x - w / 2 + k + 0.5, y, k < w * 0.4 ? lit : dark);
    }
  }

  /** Reduce los tonos con tramado y lo lleva a un lienzo. */
  toCanvas() {
    const canvas = createCanvas(this.width, this.height);
    const ctx = context(canvas);
    const image = ctx.createImageData(this.width, this.height);
    for (let y = 0, i = 0, o = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++, i += 3, o += 4) {
        const threshold = bayer(x, y);
        for (let c = 0; c < 3; c++) image.data[o + c] = Math.floor(this.data[i + c] / TONE_STEP + threshold) * TONE_STEP;
        image.data[o + 3] = this.cover && !this.cover[o >> 2] ? 0 : 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }

  /** @param {number} x @param {number} y @returns {Color} */
  at(x, y) {
    const i = (Math.min(this.height - 1, Math.max(0, y | 0)) * this.width + Math.min(this.width - 1, Math.max(0, x | 0))) * 3;
    return [this.data[i], this.data[i + 1], this.data[i + 2]];
  }

  /** Miembro redondeado que se afina: patas, cuellos, colas. @param {number} x0 @param {number} y0 @param {number} x1 @param {number} y1 @param {number} r0 @param {number} r1 @param {Color[]} ramp @param {number} [light] */
  limb(x0, y0, x1, y1, r0, r1, ramp, light = -1) {
    const r = Math.max(r0, r1);
    const length = (x1 - x0) ** 2 + (y1 - y0) ** 2 || 1;
    for (let y = Math.floor(Math.min(y0, y1) - r); y <= Math.max(y0, y1) + r; y++) {
      for (let x = Math.floor(Math.min(x0, x1) - r); x <= Math.max(x0, x1) + r; x++) {
        const u = clamp(((x + 0.5 - x0) * (x1 - x0) + (y + 0.5 - y0) * (y1 - y0)) / length);
        const width = r0 + (r1 - r0) * u;
        const nx = (x + 0.5 - x0 - (x1 - x0) * u) / width;
        const ny = (y + 0.5 - y0 - (y1 - y0) * u) / width;
        if (nx * nx + ny * ny <= 1) this.dot(x, y, tone(ramp, 0.42 - nx * light * -0.34 + ny * 0.36));
      }
    }
  }

  /** Relleno de un polígono. @param {[number, number][]} points @param {(x: number, y: number) => Color} paint @param {number} [alpha] */
  polygon(points, paint, alpha = 1) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(this.height - 1, Math.max(...ys)); y++) {
      /** @type {number[]} */
      const cuts = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if (ay <= y !== by <= y) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.round(cuts[i]); x < cuts[i + 1]; x++) this.dot(x, y, paint(x, y), alpha);
    }
  }
}

/** Color de una escala, de claro (0) a oscuro (1). @param {Color[]} ramp @param {number} t @returns {Color} */
export function tone(ramp, t) {
  const at = clamp(t) * (ramp.length - 1);
  const i = Math.min(ramp.length - 2, Math.floor(at));
  return blend(ramp[i], ramp[i + 1], at - i);
}

/** @param {...string} hexes @returns {Color[]} */
export const rampOf = (...hexes) => hexes.map(rgb);

/* ---------- Naturaleza ---------- */

/** Perfil de montañas: altura por columna. @param {number} width @param {{ base: number, height: number, scale: number, seed: number, sharp?: number }} options */
export function ridge(width, { base, height, scale, seed, sharp = 1 }) {
  return Float32Array.from({ length: width }, (_, x) => {
    const n = fbm(x / scale, seed * 3.7, seed, 5);
    const peak = 1 - Math.abs(fbm(x / (scale * 1.7), seed, seed + 5, 2) * 2 - 1);
    return base - height * clamp(n * 0.55 + peak ** (1 + sharp) * 0.6 - 0.1);
  });
}

/**
 * Montaña con relieve y niebla en los pies.
 * @param {Painting} art @param {Float32Array} profile @param {number} bottom
 * @param {{ lit: string, dark: string, mist: string, fog?: number, seed: number, snow?: string, snowLine?: number, light?: number, span?: number }} look `span`: a qué distancia se mide la pendiente
 */
export function mountain(art, profile, bottom, { lit, dark, mist, fog = 0.9, seed, snow, snowLine = 0, light = 1, span = 3 }) {
  const [bright, deep, haze] = [rgb(lit), rgb(dark), rgb(mist)];
  const white = snow ? rgb(snow) : haze;
  for (let x = 0; x < art.width; x++) {
    const top = profile[x];
    const slope = ((profile[Math.min(art.width - 1, x + span)] - profile[Math.max(0, x - span)]) / span) * 3 * light;
    for (let y = Math.floor(top); y < bottom; y++) {
      const depth = y - top;
      const relief = noise(x / 5 + depth * 0.13, y / 11, seed) - 0.5;
      const facing = clamp(0.5 - slope * 0.13 + relief * 0.9 - depth / 260);
      let color = blend(deep, bright, facing);
      if (snow) {
        const cover = smooth(snowLine, snowLine * 0.35, depth + relief * 26 + Math.abs(slope));
        color = blend(color, blend(blend(white, deep, 0.45), white, facing * 1.25), cover);
      }
      art.dot(x, y, blend(color, haze, smooth(0.25, 1, depth / Math.max(1, bottom - top)) * fog));
    }
  }
}

/** Conífera. @param {Painting} art @param {number} x @param {number} y base @param {number} h @param {Color[]} ramp clara, media, oscura @param {() => number} rng @param {Color|null} [snow] */
export function conifer(art, x, y, h, ramp, rng, snow = null) {
  art.rect(x, y - 2, 1, 3, ramp[2]);
  let reach = 0;
  for (let i = 0; i < h; i++) {
    const row = y - h + i;
    const tier = (i % Math.max(3, Math.round(h / 6))) / Math.max(3, Math.round(h / 6));
    reach = (i / h) * h * 0.3 * (0.6 + tier * 0.7) + rng() * 0.8;
    for (let dx = -Math.floor(reach); dx <= reach; dx++) {
      const side = dx / (reach + 0.5);
      const tone = side < -0.25 ? ramp[0] : side < 0.35 ? ramp[1] : ramp[2];
      art.dot(x + dx, row, snow && tier < 0.42 && side < 0.55 ? blend(snow, ramp[2], side > 0.1 ? 0.3 : 0) : tone);
    }
  }
}

/** Copa hecha de muchos racimos pequeños: sirve para flores, pinos y arbustos. @param {Painting} art @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {Color[]} ramp @param {() => number} rng @param {number} [grain] @param {number} [light] */
export function foliage(art, cx, cy, rx, ry, ramp, rng, grain = 2.2, light = -1) {
  const count = Math.round((rx * ry) / (grain * 1.1)) + 4;
  /** @type {{ x: number, y: number, tone: number }[]} */
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const r = Math.sqrt(rng());
    const nx = Math.cos(angle) * r;
    const ny = Math.sin(angle) * r;
    puffs.push({ x: cx + nx * rx, y: cy + ny * ry, tone: clamp(0.5 - nx * light * -0.34 + ny * 0.5 + (rng() - 0.5) * 0.3) });
  }
  puffs.sort((a, b) => b.tone - a.tone); // primero la sombra, al final la luz
  for (const { x, y, tone } of puffs) {
    const t = tone * (ramp.length - 1);
    const i = Math.min(ramp.length - 2, Math.floor(t));
    const color = blend(ramp[i], ramp[i + 1], t - i);
    const size = grain * (0.55 + rng() * 0.6);
    for (let dy = -Math.floor(size); dy <= size; dy++) for (let dx = -Math.floor(size); dx <= size; dx++) if (dx * dx + dy * dy <= size * size) art.dot(x + dx, y + dy, color);
  }
}

/** Tronco que se ramifica. Devuelve las puntas, donde va el follaje. @param {Painting} art @param {{ x: number, y: number, angle: number, length: number, width: number, depth: number }} trunk @param {[Color, Color]} bark @param {() => number} rng @param {{ x: number, y: number, depth: number }[]} [tips] */
export function branch(art, { x, y, angle, length, width, depth }, bark, rng, tips = []) {
  let [cx, cy, a] = [x, y, angle];
  const pieces = 4;
  for (let i = 0; i < pieces; i++) {
    a += (rng() - 0.5) * 0.5;
    const nx = cx + (Math.cos(a) * length) / pieces;
    const ny = cy + (Math.sin(a) * length) / pieces;
    art.stroke(cx, cy, nx, ny, width * (1 - i * 0.09), width * (1 - (i + 1) * 0.09), bark[0], bark[1]);
    [cx, cy] = [nx, ny];
    if (depth > 0 && i > 0 && rng() < 0.4) branch(art, { x: cx, y: cy, angle: a + (rng() < 0.5 ? -1 : 1) * (0.6 + rng() * 0.5), length: length * 0.55, width: width * 0.5, depth: depth - 1 }, bark, rng, tips);
  }
  tips.push({ x: cx, y: cy, depth });
  if (depth > 0) for (const side of [-1, 1]) branch(art, { x: cx, y: cy, angle: a + side * (0.35 + rng() * 0.4), length: length * 0.72, width: width * 0.62, depth: depth - 1 }, bark, rng, tips);
  return tips;
}

/** Farol de piedra con luz cálida. @param {Painting} art @param {number} x @param {number} y base @param {number} [s] */
export function stoneLantern(art, x, y, s = 1) {
  const [lit, mid, dark, fire] = ['#a9b0b4', '#6d777f', '#3c454f', '#ffe08a'].map(rgb);
  const row = (/** @type {number} */ dy, /** @type {number} */ half) => {
    for (let dx = -half; dx <= half; dx++) for (let k = 0; k < s; k++) art.dot(x + dx, y - dy * s - k, dx < -half * 0.3 ? lit : dx < half * 0.4 ? mid : dark);
  };
  row(0, 4 * s); row(1, 3 * s);
  for (let i = 2; i < 6; i++) row(i, s);
  row(6, 3 * s);
  for (let i = 7; i < 10; i++) { row(i, 3 * s); art.rect(x - s, y - i * s - s + 1, 2 * s + 1, s, fire); }
  row(10, 5 * s); row(11, 4 * s); row(12, 2 * s); row(13, 0);
  art.glow(x, y - 8 * s, 26 * s, rgb('#ffb04a'), 0.55);
}

/** Banco de niebla que se puede repetir de lado a lado. @param {number} width @param {number} height @param {string} color @param {number} seed @param {number} [density] */
export function mistBank(width, height, color, seed, density = 1) {
  const canvas = createCanvas(width, height);
  const ctx = context(canvas);
  const image = ctx.createImageData(width, height);
  const [r, g, b] = rgb(color);
  const rng = createRng(seed);
  const waves = Array.from({ length: 5 }, (_, i) => ({ k: i + 1, phase: rng() * 7, sway: 0.5 + rng() }));
  for (let y = 0; y < height; y++) {
    const v = (y / height) * 2 - 1;
    for (let x = 0; x < width; x++) {
      const angle = (x / width) * Math.PI * 2;
      let n = 0;
      for (const w of waves) n += Math.sin(angle * w.k + w.phase + v * w.sway * 2) / w.k;
      const alpha = clamp((1 - v * v) * (0.42 + n * 0.3)) * density;
      const o = (y * width + x) * 4;
      image.data[o] = r;
      image.data[o + 1] = g;
      image.data[o + 2] = b;
      image.data[o + 3] = Math.floor(alpha * 7 + bayer(x, y)) * 36;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Hoja ancha que se arquea, con nervio central. @param {Painting} art @param {number} x @param {number} y @param {number} angle @param {number} length @param {number} width @param {Color[]} ramp @param {number} [droop] */
export function leaf(art, x, y, angle, length, width, ramp, droop = 0.6) {
  let [cx, cy, a] = [x, y, angle];
  const down = Math.cos(angle) >= 0 ? 1 : -1;
  for (let k = 0; k < length; k += 0.7) {
    const u = k / length;
    const half = width * Math.sin(Math.PI * u ** 0.75) * 0.5;
    const [nx, ny] = [-Math.sin(a), Math.cos(a)];
    for (let j = -half; j <= half; j += 0.7) {
      const side = j / (half + 0.01);
      const vein = Math.abs(j) < 0.6 ? -0.25 : ((k + Math.abs(j)) % 5 < 1 ? 0.12 : 0);
      art.dot(cx + nx * j, cy + ny * j, tone(ramp, 0.34 + side * down * 0.3 + u * 0.12 + vein));
    }
    cx += Math.cos(a) * 0.7;
    cy += Math.sin(a) * 0.7;
    a += (droop * down * 0.7) / length;
  }
}

/** Palma o helecho: un tallo curvo con hojitas a ambos lados. @param {Painting} art @param {number} x @param {number} y @param {number} angle @param {number} length @param {Color[]} ramp @param {{ droop?: number, reach?: number, gap?: number }} [shape] */
export function frond(art, x, y, angle, length, ramp, { droop = 1.4, reach = 0.32, gap = 3.4 } = {}) {
  let [cx, cy, a] = [x, y, angle];
  const down = Math.cos(angle) >= 0 ? 1 : -1;
  for (let k = 0; k < length; k++) {
    const u = k / length;
    art.dot(cx, cy, ramp[ramp.length - 2]);
    if (k % gap < 1 && u > 0.08) {
      const size = length * reach * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.12)) ** 0.8;
      for (const side of [-1, 1]) {
        const b = a + side * (1.05 - u * 0.4);
        for (let j = 0; j < size; j++) {
          const v = j / size;
          const color = tone(ramp, 0.22 + (side === down ? 0.34 : 0) + v * 0.24 + u * 0.1);
          const [lx, ly] = [cx + Math.cos(b) * j, cy + Math.sin(b) * j + v * v * size * 0.3];
          art.dot(lx, ly, color);
          if (gap > 2.2 && v < 0.7) art.dot(lx, ly + 1, color);
        }
      }
    }
    cx += Math.cos(a);
    cy += Math.sin(a);
    a += (droop * down) / length;
  }
}

/** Figura suelta con fondo transparente. @param {number} width @param {number} height @param {(art: Painting) => void} paint */
export function figure(width, height, paint) {
  const art = new Painting(width, height, { clear: true });
  paint(art);
  return art.toCanvas();
}

/** Dibuja una figura apoyada en (x, y), mirando a la derecha o reflejada. @param {CanvasRenderingContext2D} ctx @param {HTMLCanvasElement} sprite @param {number} x centro @param {number} y pies @param {boolean} [flip] */
export function place(ctx, sprite, x, y, flip = false) {
  const left = Math.round(x - sprite.width / 2);
  const top = Math.round(y - sprite.height);
  if (!flip) {
    ctx.drawImage(sprite, left, top);
    return;
  }
  ctx.save();
  ctx.scale(-1, 1);
  ctx.drawImage(sprite, -left - sprite.width, top);
  ctx.restore();
}
