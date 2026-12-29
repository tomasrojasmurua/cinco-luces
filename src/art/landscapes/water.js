/** Agua viva: refleja lo que tiene encima, ondula y brilla. */
import { context, createCanvas } from '../pixels.js';

/** Niveles de transparencia del reflejo: con pocos, muchas filas vecinas se dibujan juntas. */
const FADE_LEVELS = 12;

export class Water {
  /** Reflejo ya volteado y aplastado, listo para copiarse por franjas. */ #mirror;
  #mirrorCtx;
  /** @type {CanvasGradient|null} */ #tint = null;

  /**
   * @param {number} width @param {number} height @param {number} shore
   * @param {{ near: string, far: string, glint: string, calm?: number, clarity?: number, stretch?: number }} look colores rgba del agua cerca y lejos
   */
  constructor(width, height, shore, look) {
    this.width = width;
    this.depth = height - shore;
    this.shore = shore;
    this.look = { calm: 1, clarity: 0.8, stretch: 1.25, ...look };
    this.#mirror = createCanvas(width, this.depth);
    this.#mirrorCtx = context(this.#mirror);
    this.#mirrorCtx.imageSmoothingEnabled = false;
    this.#mirrorCtx.setTransform(1, 0, 0, -1 / this.look.stretch, 0, shore / this.look.stretch);
  }

  /** @param {CanvasRenderingContext2D} ctx @param {number} t */
  draw(ctx, t) {
    const { width, depth, shore, look } = this;
    const rows = Math.min(depth, Math.floor(shore / look.stretch));
    this.#mirrorCtx.drawImage(ctx.canvas, 0, 0, width, shore, 0, 0, width, shore);
    let from = 0;
    let shift = 0;
    let fade = 0;
    for (let row = 0; row <= rows; row++) { // junta las filas vecinas que se mueven igual
      const near = row / depth;
      const wobble = (Math.sin(row * 0.55 + t * 1.5) + Math.sin(row * 0.21 - t * 0.9)) * (0.4 + near * 3.2) * look.calm;
      const nextShift = Math.round(wobble);
      const nextFade = Math.round(near * FADE_LEVELS);
      if (row && row < rows && nextShift === shift && nextFade === fade) continue;
      if (row) {
        ctx.globalAlpha = look.clarity * (1 - (fade / FADE_LEVELS) * 0.55);
        ctx.drawImage(this.#mirror, 0, from, width, row - from, shift - 6, shore + from, width + 12, row - from);
      }
      [from, shift, fade] = [row, nextShift, nextFade];
    }
    ctx.globalAlpha = 1;
    if (!this.#tint) {
      this.#tint = ctx.createLinearGradient(0, shore, 0, shore + depth);
      this.#tint.addColorStop(0, look.far);
      this.#tint.addColorStop(1, look.near);
    }
    ctx.fillStyle = this.#tint;
    ctx.fillRect(0, shore, width, depth);
    ctx.fillStyle = look.glint;
    for (let i = 0; i < width / 4; i++) {
      const row = (i * 41) % depth;
      const near = row / depth;
      if (Math.sin(t * 1.1 + i * 1.7) < 0.62) continue;
      ctx.globalAlpha = 0.25 + near * 0.35;
      ctx.fillRect((i * 67 + Math.floor(t * 2 + i)) % width, shore + row, 2 + Math.floor(near * 7), 1);
    }
    ctx.globalAlpha = 1;
  }
}

/** Anillos que se abren en el agua. @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} age de 0 a 1 @param {string} color */
export function ripple(ctx, x, y, age, color) {
  if (age <= 0 || age >= 1) return;
  const rx = 2 + age * 15;
  const ry = rx * 0.32;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.65 * (1 - age);
  for (let a = 0; a < Math.PI * 2; a += 0.22) ctx.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), 1, 1);
  ctx.globalAlpha = 1;
}

/** Banco de niebla que deriva y se repite. @param {CanvasRenderingContext2D} ctx @param {HTMLCanvasElement} bank @param {number} y @param {number} offset @param {number} [alpha] */
export function drift(ctx, bank, y, offset, alpha = 1) {
  const x = Math.round(((offset % bank.width) + bank.width) % bank.width);
  ctx.globalAlpha = alpha;
  ctx.drawImage(bank, x, Math.round(y));
  ctx.drawImage(bank, x - bank.width, Math.round(y));
  ctx.globalAlpha = 1;
}
