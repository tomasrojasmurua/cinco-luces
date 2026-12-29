/** Lienzo de píxeles con primitivas sombreadas y tramado, para construir sprites por código. */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

/** Umbral de tramado ordenado 4×4. @param {number} x @param {number} y */
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

/** Elige un tono de una rampa con tramado. @param {readonly string[]} ramp @param {number} t @param {number} x @param {number} y @param {number} [amount] */
export function dithered(ramp, t, x, y, amount = 1) {
  const position = Math.max(0, Math.min(0.9999, t)) * (ramp.length - 1);
  const index = Math.floor(position + (bayer(x, y) - 0.5) * amount + 0.5);
  return ramp[Math.max(0, Math.min(ramp.length - 1, index))];
}

/** Sirve igual en la página y en un worker, donde no hay documento. @param {number} width @param {number} height @returns {HTMLCanvasElement} */
export function createCanvas(width, height) {
  if (typeof document === 'undefined') return /** @type {HTMLCanvasElement} */ (/** @type {unknown} */ (new OffscreenCanvas(width, height)));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** @param {HTMLCanvasElement} canvas */
export const context = (canvas) => /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));

/** @type {Map<string, number>} */
const packedColors = new Map();

/** Color hexadecimal como entero de 32 bits, en el orden que usa ImageData. @param {string} hex */
function packed(hex) {
  let value = packedColors.get(hex);
  if (value === undefined) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    value = ((hex.length > 7 ? parseInt(hex.slice(7, 9), 16) : 255) * 2 ** 24 + (b << 16) + (g << 8) + r) >>> 0;
    packedColors.set(hex, value);
  }
  return value;
}

export class Pixels {
  /** @type {(string|null)[]} */ #cells;

  /** @param {number} width @param {number} height */
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.#cells = new Array(width * height).fill(null);
  }

  /** @param {number} x @param {number} y */
  get(x, y) {
    return x < 0 || y < 0 || x >= this.width || y >= this.height ? null : this.#cells[y * this.width + x];
  }

  /** @param {number} x @param {number} y @param {string|null} color */
  set(x, y, color) {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.#cells[y * this.width + x] = color;
    return this;
  }

  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {string|null} color */
  rect(x, y, w, h, color) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, color);
    return this;
  }

  /** Elipse con volumen: luz desde arriba a la izquierda. @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {readonly string[]} ramp de claro a oscuro */
  ball(cx, cy, rx, ry, ramp) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) this.set(x, y, dithered(ramp, 0.42 + nx * 0.3 + ny * 0.48, x, y, 0.55));
      }
    }
    return this;
  }

  /** Polígono relleno. @param {[number, number][]} points @param {string|((x: number, y: number) => string)} color */
  polygon(points, color) {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        let inside = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [xi, yi] = points[i];
          const [xj, yj] = points[j];
          if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.set(x, y, typeof color === 'string' ? color : color(x, y));
      }
    }
    return this;
  }

  /** Dibuja un mapa de texto: cada carácter busca su color. @param {string} map filas separadas por "/" @param {number} x @param {number} y @param {Record<string, string>} colors */
  stamp(map, x, y, colors) {
    map.split('/').forEach((row, j) => [...row].forEach((char, i) => {
      if (colors[char]) this.set(x + i, y + j, colors[char]);
    }));
    return this;
  }

  /** Copia la mitad izquierda sobre la derecha. */
  mirror() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width / 2; x++) this.set(this.width - 1 - x, y, this.get(x, y));
    }
    return this;
  }

  /** Contorno exterior de un píxel. @param {string} color */
  outline(color) {
    const edge = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) edge.push([x, y]);
      }
    }
    for (const [x, y] of edge) this.set(x, y, color);
    return this;
  }

  /** Mantiene solo lo que cumple la condición. @param {(x: number, y: number) => boolean} keep */
  clip(keep) {
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) if (!keep(x, y)) this.set(x, y, null);
    return this;
  }

  /** @param {number} [scale] */
  toCanvas(scale = 1) {
    const { width, height } = this;
    const small = createCanvas(width, height);
    const image = new ImageData(width, height);
    const cells = new Uint32Array(image.data.buffer);
    for (let i = 0; i < cells.length; i++) {
      const color = this.#cells[i];
      if (color) cells[i] = packed(color);
    }
    context(small).putImageData(image, 0, 0);
    if (scale === 1) return small;
    const canvas = createCanvas(width * scale, height * scale);
    const ctx = context(canvas);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, width * scale, height * scale);
    return canvas;
  }

  /** Ampliada para que el navegador nunca la suavice. @param {number} [scale] */
  toURL(scale = 4) {
    return this.toCanvas(scale).toDataURL();
  }
}
