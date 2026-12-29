/**
 * Escultura en pixel art. Cada parte del cuerpo es una silueta curva que se infla como arcilla:
 * de su relieve salen la luz, la sombra que arroja sobre lo de atrás y el pelaje o plumaje.
 * Se trabaja al triple de tamaño y al final se reduce a pocos tonos limpios, con el canto
 * encendido del lado de la luz y oscuro del otro, como lo haría una mano a píxel.
 */
import { blend, clamp, noise, rgb } from './painting.js';
import { context, createCanvas } from './pixels.js';

/** @typedef {import('./painting.js').Color} Color */
/** @typedef {[number, number]} Point */

/**
 * @typedef {object} Skin
 * @property {number} [puff]  Cuánto se redondea hacia el borde, en píxeles.
 * @property {number} [fur]  Fuerza del pelaje, de 0 a 1.
 * @property {number} [flow]  Hacia dónde corre el pelo, en radianes.
 * @property {number} [grain]  Largo del mechón.
 * @property {number} [ragged]  Cuánto se despeina el contorno.
 * @property {number} [scallop]  Tamaño de pluma o escama; 0 si no tiene.
 * @property {number} [shade]  Oscurece (positivo) o aclara la parte entera.
 * @property {boolean} [sharp]  Une los puntos con rectas.
 * @property {boolean} [flat]  No arroja sombra sobre lo de atrás.
 * @property {(x: number, y: number) => number} [marks]  Índice de la escala que va en cada punto: 0 la propia, 1 en adelante las de `coats`.
 * @property {Color[][]} [coats]
 */

const S = 3; // muestras por lado de cada píxel
const LIGHT = [-0.52, -0.66, 0.54];

/** Puntos escritos como "x,y x,y". @param {string} text @returns {Point[]} */
export const points = (text) => text.trim().split(/\s+/).map((pair) => /** @type {Point} */ (pair.split(',').map(Number)));

/** Curva cerrada que pasa por todos los puntos (Catmull-Rom). @param {Point[]} path @returns {Point[]} */
function curve(path) {
  /** @type {Point[]} */
  const out = [];
  const n = path.length;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [path[(i + n - 1) % n], path[i], path[(i + 1) % n], path[(i + 2) % n]];
    for (let k = 0; k < 8; k++) {
      const t = k / 8;
      const at = (/** @type {0|1} */ c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t);
      out.push([at(0), at(1)]);
    }
  }
  return out;
}

export class Sculpture {
  /** @type {Color[][]} */ #ramps = [];
  /** Detalles a píxel exacto que van al final. @type {[number, number, Color, number][]} */ #details = [];

  /** @param {number} width @param {number} height @param {{ rim?: string, rimPower?: number, ambient?: string, tint?: number, scale?: number }} [look] `scale`: agranda o achica todo el dibujo; `rim`: luz que recorta el borde; `ambient`: color del aire que tiñe las sombras */
  constructor(width, height, { rim = '#fff2d8', rimPower = 0.55, ambient, tint = 0.18, scale = 1 } = {}) {
    this.scale = scale;
    this.width = Math.ceil(width * scale);
    this.height = Math.ceil(height * scale);
    this.w = this.width * S;
    this.h = this.height * S;
    this.tone = new Float32Array(this.w * this.h);
    this.ramp = new Uint8Array(this.w * this.h); // 0: vacío
    this.rim = rgb(rim);
    this.rimPower = rimPower;
    this.ambient = ambient ? rgb(ambient) : null;
    this.tint = tint;
    this.seed = 1;
  }

  /** @param {Color[]} ramp */
  #rampId(ramp) {
    const known = this.#ramps.indexOf(ramp);
    return known >= 0 ? known + 1 : this.#ramps.push(ramp);
  }

  /** Agrega una parte por delante de las anteriores. @param {string|Point[]} shape @param {Color[]} ramp de clara a oscura @param {Skin} [skin] */
  part(shape, ramp, { puff = 6, fur = 0, flow = 0, grain = 4, ragged = 0, scallop = 0, shade = 0, sharp = false, flat = false, marks, coats = [] } = {}) {
    const { w, h } = this;
    const seed = (this.seed += 7);
    const unit = S * this.scale;
    const path = typeof shape === 'string' ? points(shape) : shape;
    const outline = (sharp ? path : curve(path)).map(([x, y]) => [x * unit, y * unit]);
    if (ragged) { // el pelo rompe el contorno en mechones
      for (let i = 0; i < outline.length; i++) {
        const [x, y] = outline[i];
        const [ax, ay] = outline[(i + outline.length - 1) % outline.length];
        const [bx, by] = outline[(i + 1) % outline.length];
        const length = Math.hypot(bx - ax, by - ay) || 1;
        const push = (noise(i * 0.9, seed, 5) - 0.45) * ragged * unit * 2;
        outline[i] = [x + ((by - ay) / length) * push, y - ((bx - ax) / length) * push];
      }
    }
    const xs = outline.map((p) => p[0]);
    const ys = outline.map((p) => p[1]);
    const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 2);
    const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 2);
    const bw = Math.min(w, Math.ceil(Math.max(...xs)) + 3) - x0;
    const bh = Math.min(h, Math.ceil(Math.max(...ys)) + 3) - y0;
    if (bw < 3 || bh < 3) return this;

    const depth = new Float32Array(bw * bh);
    for (let j = 1; j < bh - 1; j++) {
      const y = j + y0 + 0.5;
      const cuts = [];
      for (let i = 0; i < outline.length; i++) {
        const [ax, ay] = outline[i];
        const [bx, by] = outline[(i + 1) % outline.length];
        if (ay <= y !== by <= y) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        for (let x = Math.max(1, Math.round(cuts[i]) - x0); x < Math.min(bw - 1, Math.round(cuts[i + 1]) - x0); x++) depth[j * bw + x] = 1e6;
      }
    }
    // Distancia al borde, en dos pasadas
    const D = Math.SQRT2;
    for (let j = 1; j < bh - 1; j++) for (let i = 1, k = j * bw + 1; i < bw - 1; i++, k++) if (depth[k]) depth[k] = Math.min(depth[k], depth[k - 1] + 1, depth[k - bw] + 1, depth[k - bw - 1] + D, depth[k - bw + 1] + D);
    for (let j = bh - 2; j > 0; j--) for (let i = bw - 2, k = j * bw + i; i > 0; i--, k--) if (depth[k]) depth[k] = Math.min(depth[k], depth[k + 1] + 1, depth[k + bw] + 1, depth[k + bw + 1] + D, depth[k + bw - 1] + D);
    // Relieve: canto redondo que se aplana hacia el centro
    const radius = puff * unit;
    let relief = new Float32Array(bw * bh);
    for (let k = 0; k < depth.length; k++) {
      const u = Math.min(1, depth[k] / radius);
      relief[k] = depth[k] ? radius * Math.sqrt(1 - (1 - u) ** 2) : 0;
    }
    for (let pass = 0; pass < 3; pass++) relief = soften(relief, bw, bh);

    if (!flat) this.#castShadow(depth, x0, y0, bw, bh);
    const own = this.#rampId(ramp);
    const others = coats.map((coat) => this.#rampId(coat));
    const [fx, fy] = [Math.cos(flow), Math.sin(flow)];
    for (let j = 1; j < bh - 1; j++) {
      for (let i = 1, k = j * bw + 1; i < bw - 1; i++, k++) {
        if (!depth[k]) continue;
        const nx = relief[k - 1] - relief[k + 1];
        const ny = relief[k - bw] - relief[k + bw];
        const length = Math.hypot(nx, ny, 2);
        const lambert = (nx * LIGHT[0] + ny * LIGHT[1] + 2 * LIGHT[2]) / length;
        const [x, y] = [(i + x0) / unit, (j + y0) / unit];
        let tone = 0.76 - lambert * 0.7 + shade;
        if (fur) {
          const [along, across] = [x * fx + y * fy, -x * fy + y * fx];
          tone += (noise(along / grain, across * 1.5, seed) - 0.5) * fur + (noise(along / (grain * 2.6), across / 2, seed + 3) - 0.5) * fur * 0.7;
        }
        if (scallop) tone += plume(x * fx + y * fy, -x * fy + y * fx, scallop) * 0.2;
        const at = (j + y0) * w + i + x0;
        this.tone[at] = tone;
        const mark = marks ? marks(x, y) : 0;
        this.ramp[at] = mark ? others[mark - 1] : own;
      }
    }
    return this;
  }

  /** Lo que queda detrás de una parte nueva se oscurece junto a su borde. @param {Float32Array} depth @param {number} x0 @param {number} y0 @param {number} bw @param {number} bh */
  #castShadow(depth, x0, y0, bw, bh) {
    const reach = 5;
    const { w, h } = this;
    for (let j = 1; j < bh + reach; j++) {
      for (let i = -reach; i < bw + reach; i++) {
        const [x, y] = [i + x0, j + y0];
        if (x < 0 || y < 0 || x >= w || y >= h || !this.ramp[y * w + x]) continue;
        const inside = i >= 0 && i < bw && j < bh && depth[j * bw + i];
        if (inside) continue;
        for (let r = 1; r <= reach; r++) {
          const [sx, sy] = [i - Math.round(r * 0.5), j - r];
          if (sx >= 0 && sx < bw && sy >= 0 && sy < bh && depth[sy * bw + sx]) {
            this.tone[y * w + x] += 0.3 * (1 - (r - 1) / reach);
            break;
          }
        }
      }
    }
  }

  /** Miembro que sigue un camino y cambia de grosor. @param {string} path @param {number[]} widths grosor en cada punto @param {Color[]} ramp @param {Skin} [skin] */
  limb(path, widths, ramp, skin = {}) {
    const spine = points(path);
    /** @type {Point[]} */ const left = [];
    /** @type {Point[]} */ const right = [];
    spine.forEach(([x, y], i) => {
      const [ax, ay] = spine[Math.max(0, i - 1)];
      const [bx, by] = spine[Math.min(spine.length - 1, i + 1)];
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const half = widths[Math.min(i, widths.length - 1)] / 2;
      left.push([x + ((by - ay) / length) * half, y - ((bx - ax) / length) * half]);
      right.unshift([x - ((by - ay) / length) * half, y + ((bx - ax) / length) * half]);
    });
    return this.part([...left, ...right], ramp, { puff: Math.max(...widths) / 2, ...skin });
  }

  /** Píxeles puestos a mano. @param {string} map filas separadas por "/" @param {number} x @param {number} y @param {Record<string, string>} colors */
  stamp(map, x, y, colors) {
    map.split('/').forEach((row, j) => [...row].forEach((char, i) => { if (colors[char]) this.#details.push([Math.round(x * this.scale) + i, Math.round(y * this.scale) + j, rgb(colors[char]), 1]); }));
    return this;
  }

  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} color @param {number} [alpha] */
  detail(x, y, w, h, color, alpha = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.#details.push([Math.round(x * this.scale) + i, Math.round(y * this.scale) + j, rgb(color), alpha]);
    return this;
  }

  /** Reduce a tamaño final. */
  toCanvas() {
    const { width, height, w } = this;
    const ids = new Uint8Array(width * height);
    const steps = new Int8Array(width * height);
    const votes = new Uint8Array(this.#ramps.length + 1);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        votes.fill(0);
        for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) votes[this.ramp[(y * S + j) * w + x * S + i]]++;
        if (votes[0] > (S * S) / 2) continue;
        let id = 1;
        for (let k = 2; k < votes.length; k++) if (votes[k] > votes[id]) id = k;
        let sum = 0;
        let count = 0;
        for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
          const at = (y * S + j) * w + x * S + i;
          if (this.ramp[at] === id) { sum += this.tone[at]; count++; }
        }
        const at = y * width + x;
        ids[at] = id;
        steps[at] = Math.round(clamp(sum / count) * (this.#ramps[id - 1].length - 1));
      }
    }
    clean(ids, steps, width, height);

    const canvas = createCanvas(width, height);
    const image = new ImageData(width, height);
    const empty = (/** @type {number} */ x, /** @type {number} */ y) => x < 0 || y < 0 || x >= width || y >= height || !ids[y * width + x];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const at = y * width + x;
        if (!ids[at]) continue;
        const ramp = this.#ramps[ids[at] - 1];
        const lit = empty(x, y - 1) || (empty(x - 1, y) && !empty(x + 1, y));
        const dark = empty(x, y + 1) || empty(x + 1, y);
        const last = ramp.length - 1;
        let color = ramp[Math.min(last, steps[at] + (dark && !lit ? 2 : 0))];
        if (lit && !dark) color = blend(ramp[Math.max(0, steps[at] - 1)], this.rim, this.rimPower * (1 - steps[at] / (last + 1)));
        if (this.ambient) color = blend(color, this.ambient, this.tint * (steps[at] / last));
        image.data.set([color[0], color[1], color[2], 255], at * 4);
      }
    }
    for (const [x, y, color, alpha] of this.#details) {
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const o = (y * width + x) * 4;
      const under = /** @type {Color} */ (image.data[o + 3] ? [image.data[o], image.data[o + 1], image.data[o + 2]] : color);
      image.data.set([...blend(under, color, alpha), 255], o);
    }
    context(canvas).putImageData(image, 0, 0);
    return canvas;
  }
}

/** Quita píxeles huérfanos: los tonos quedan en manchas limpias. @param {Uint8Array} ids @param {Int8Array} steps @param {number} width @param {number} height */
function clean(ids, steps, width, height) {
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = y * width + x;
      if (!ids[at]) continue;
      const near = [at - 1, at + 1, at - width, at + width].filter((k) => ids[k] === ids[at]);
      if (near.length < 3 || near.some((k) => steps[k] === steps[at])) continue;
      steps[at] = Math.round(near.reduce((sum, k) => sum + steps[k], 0) / near.length);
    }
  }
}

/** @param {Float32Array} source @param {number} w @param {number} h */
function soften(source, w, h) {
  const out = new Float32Array(source.length);
  for (let j = 1; j < h - 1; j++) for (let i = 1, k = j * w + 1; i < w - 1; i++, k++) if (source[k]) out[k] = (source[k] * 2 + source[k - 1] + source[k + 1] + source[k - w] + source[k + w]) / 6;
  return out;
}

/** Hileras de plumas o escamas: claro en la punta, oscuro en la unión. @param {number} u @param {number} v @param {number} size */
function plume(u, v, size) {
  const row = Math.floor(u / size);
  const across = (v / size + (row % 2 ? 0.5 : 0)) % 1;
  const arc = Math.abs((across < 0 ? across + 1 : across) - 0.5) * 2;
  const along = u / size - row - (1 - arc * arc) * 0.45;
  return along < 0.12 && along > -0.12 ? 0.9 : along < 0 ? 0.25 : -0.3;
}
