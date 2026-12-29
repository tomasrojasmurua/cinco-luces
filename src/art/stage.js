/**
 * Escenario: anima un paisaje y le agrega lo que provoca la partida (faroles que suben,
 * fuegos artificiales, destellos y lluvia). No toca la página: funciona igual dentro de un worker.
 */
import { LANTERNS } from './palette.js';
import { skyLantern } from './sky-lantern.js';

/** Cuadros por segundo: pleno en los menús, algo menos en la partida para cuidar la batería. */
const FULL_FPS = 30;
const CALM_FPS = 24;
/** Si dibujar un cuadro toma más que esto, el teléfono va justo y se baja el ritmo. */
const HEAVY_MS = 16;
/** Los movimientos se afinaron a este paso; con otro ritmo se compensan. */
const STEP_MS = 1000 / 14;

/** @typedef {import('./landscapes/index.js').Landscape} Landscape */

/** @type {(callback: (time: number) => void) => void} */
const nextFrame = typeof requestAnimationFrame === 'function'
  ? (callback) => requestAnimationFrame(callback)
  : (callback) => { setTimeout(() => callback(performance.now()), 16); };

/** @typedef {'run'|'setCalm'|'setRain'|'release'|'releaseMany'|'celebrate'} Order */

export class Stage {
  /** @type {CanvasRenderingContext2D} */ #ctx;
  /** @type {Landscape} */ #landscape;
  /** @type {{ x: number, y: number, vx: number, vy: number, life: number, color: string }[]} */ #sparks = [];
  /** Faroles que la partida ha soltado al cielo. @type {{ x: number, y: number, vy: number, sway: number, sprite: HTMLCanvasElement }[]} */ #released = [];
  #flash = { color: '', power: 0 };
  /** Lluvia de 0 a 1. */ #rain = 0;
  #raining = false;
  #calm = false;
  #running = false;
  #still;
  #lastFrame = 0;
  #step = 1;
  /** Promedio de lo que cuesta dibujar un cuadro, en milisegundos. */ #cost = 4;

  /** @param {HTMLCanvasElement} canvas @param {(width: number, height: number) => Landscape} create @param {boolean} still la persona prefiere poco movimiento */
  constructor(canvas, create, still) {
    this.width = canvas.width;
    this.height = canvas.height;
    this.#ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d', { alpha: false }));
    this.#landscape = create(this.width, this.height);
    this.#still = still;
    this.#draw(performance.now() / 1000);
  }

  /** Las órdenes llegan por nombre, también desde otro hilo. @param {Order} order @param {any} value */
  do(order, value) {
    /** @type {(value: any) => void} */ (this[order]).call(this, value);
  }

  /** @param {boolean} running */
  run(running) {
    if (running === this.#running) return;
    this.#running = running;
    if (running) nextFrame((time) => this.#loop(time));
  }

  /** @param {boolean} calm */
  setCalm(calm) {
    this.#calm = calm;
  }

  /** @param {boolean} raining */
  setRain(raining) {
    this.#raining = raining;
  }

  /** El mundo responde a un farol recién destapado: se tiñe y uno igual sube al cielo. @param {number} color */
  release(color) {
    if (this.#still) return;
    this.#flash = { color: LANTERNS[color].glow, power: 0.2 };
    this.#lift(color);
  }

  /** @param {number} color */
  #lift(color) {
    this.#released = [...this.#released, {
      x: this.width * (0.12 + Math.random() * 0.72), y: this.#landscape.shore - 6, vy: 0.2 + Math.random() * 0.2, sway: Math.random() * 6, sprite: skyLantern(color),
    }].slice(-40);
  }

  /** Suelta un enjambre de faroles, sin teñir el paisaje. @param {number} count */
  releaseMany(count) {
    if (this.#still) return;
    for (let i = 0; i < count; i++) setTimeout(() => this.#lift(i % LANTERNS.length), i * 130);
  }

  /** Fuegos artificiales. @param {number} bursts */
  celebrate(bursts) {
    for (let i = 0; i < bursts; i++) setTimeout(() => this.#burst(), i * 420);
  }

  #burst() {
    const cx = this.width * (0.15 + Math.random() * 0.7);
    const cy = this.#landscape.shore * (0.12 + Math.random() * 0.4);
    const { lit } = LANTERNS[Math.floor(Math.random() * LANTERNS.length)];
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2;
      const speed = 1.2 + (i % 3) * 0.6 + Math.random() * 0.3;
      this.#sparks.push({ x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color: lit[i % 3] });
    }
  }

  /** @param {number} time */
  #loop(time) {
    if (!this.#running) return;
    nextFrame((t) => this.#loop(t));
    if (this.#still && !this.#sparks.length) return;
    const fps = (this.#calm && !this.#sparks.length ? CALM_FPS : FULL_FPS) / (this.#cost > HEAVY_MS ? 2 : 1);
    if (time - this.#lastFrame < 1000 / fps - 4) return;
    this.#step = Math.min(3, (time - this.#lastFrame) / STEP_MS);
    this.#lastFrame = time;
    const start = performance.now();
    this.#draw(time / 1000);
    this.#cost += (Math.min(80, performance.now() - start) - this.#cost) * 0.06;
  }

  /** @param {number} t segundos */
  #draw(t) {
    this.#ctx.imageSmoothingEnabled = false;
    this.#landscape.draw(this.#ctx, t);
    this.#drawReleased(t);
    this.#drawSparks();
    this.#drawFlash();
    this.#drawRain(t);
  }

  /** @param {number} t */
  #drawReleased(t) {
    if (!this.#released.length) return;
    for (const lantern of this.#released) {
      lantern.y -= lantern.vy * this.#step;
      this.#ctx.drawImage(lantern.sprite, Math.round(lantern.x + Math.sin(t * 0.7 + lantern.sway) * 5), Math.round(lantern.y));
    }
    this.#released = this.#released.filter(({ y }) => y > -16);
  }

  #drawSparks() {
    if (!this.#sparks.length) return;
    const step = this.#step;
    for (const spark of this.#sparks) {
      spark.x += spark.vx * step;
      spark.y += spark.vy * step;
      spark.vy += 0.03 * step;
      spark.vx *= 0.96 ** step;
      spark.life -= 0.022 * step;
      if (spark.life < 0.35 && Math.random() < 0.5) continue;
      this.#ctx.fillStyle = spark.color;
      const size = spark.life > 0.6 ? 2 : 1;
      this.#ctx.fillRect(Math.round(spark.x), Math.round(spark.y), size, size);
    }
    this.#sparks = this.#sparks.filter(({ life }) => life > 0);
  }

  #drawFlash() {
    if (this.#flash.power < 0.01) return;
    this.#ctx.globalAlpha = this.#flash.power;
    this.#ctx.fillStyle = this.#flash.color;
    this.#ctx.fillRect(0, 0, this.width, this.height);
    this.#ctx.globalAlpha = 1;
    this.#flash.power *= 0.9 ** this.#step;
  }

  /** @param {number} t */
  #drawRain(t) {
    this.#rain += ((this.#raining ? 1 : 0) - this.#rain) * 0.03 * this.#step;
    if (this.#rain < 0.02) return;
    const { width, height } = this;
    const ctx = this.#ctx;
    ctx.fillStyle = `rgba(9, 20, 38, ${0.4 * this.#rain})`;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#a9c4d4';
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < width * 0.6 * this.#rain; i++) {
      const y = (i * 53 + t * (240 + (i % 5) * 26)) % height;
      const x = (i * 37 - y * 0.18 + width * 2) % width;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 5 + (i % 4));
    }
    ctx.globalAlpha = 1;
  }
}
