/**
 * Escenario detrás de todo: muestra el paisaje elegido y le agrega lo que provoca la partida
 * (faroles que suben, fuegos artificiales, destellos y lluvia).
 */
import { LANTERNS } from './palette.js';
import { createCanvas, context } from './pixels.js';
import { skyLantern } from './sky-lantern.js';

/** Ritmo del paisaje: pleno en los menús, sereno en la partida y mínimo si el teléfono va justo. */
const FRAME_MS = { full: 1000 / 20, calm: 1000 / 12, tired: 1000 / 7 };
/** Por sobre este promedio entre cuadros, el teléfono va justo. */
const TIRED_MS = 21;
/** Los movimientos se afinaron a este paso; con otro ritmo se compensan. */
const STEP_MS = 1000 / 14;
/** Tamaño aproximado de cada píxel del paisaje, en puntos de pantalla. */
const FINE_GRAIN = 1.4;
const FADE_MS = 900;

/** @typedef {import('./landscapes/index.js').LandscapeInfo} LandscapeInfo */
/** @typedef {import('./landscapes/index.js').Landscape} Landscape */

export class Scene {
  /** @type {HTMLCanvasElement} */ #canvas;
  /** @type {CanvasRenderingContext2D} */ #ctx;
  /** @type {LandscapeInfo} */ #info;
  /** @type {Landscape} */ #landscape;
  /** Último cuadro del paisaje anterior, para fundirlo con el nuevo. @type {{ image: HTMLCanvasElement, from: number }|null} */ #fading = null;
  /** @type {{ x: number, y: number, vx: number, vy: number, life: number, color: string }[]} */ #sparks = [];
  /** Faroles que la partida ha soltado al cielo. @type {{ x: number, y: number, vy: number, sway: number, sprite: HTMLCanvasElement }[]} */ #released = [];
  #flash = { color: '', power: 0 };
  /** Lluvia de 0 a 1. */ #rain = 0;
  #raining = false;
  #foreground = true;
  #lastFrame = 0;
  #lastTick = 0;
  #step = 1;
  /** Con el dedo en la pantalla, la fluidez es para lo que se está tocando. */ #touching = false;
  /** Promedio móvil entre cuadros de la pantalla. */ #pace = 16;
  #reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** @param {HTMLCanvasElement} canvas @param {LandscapeInfo} info */
  constructor(canvas, info) {
    this.#canvas = canvas;
    this.#ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d', { alpha: false }));
    this.#info = info;
    this.#landscape = this.#build();
    addEventListener('resize', () => this.#resize());
    addEventListener('pointerdown', () => { this.#touching = true; }, { passive: true });
    for (const name of ['pointerup', 'pointercancel']) addEventListener(name, () => { this.#touching = false; }, { passive: true });
    requestAnimationFrame((t) => this.#loop(t));
  }

  /** Cambia de paisaje con un fundido. @param {LandscapeInfo} info */
  show(info) {
    if (info === this.#info) return;
    const image = createCanvas(this.#canvas.width, this.#canvas.height);
    context(image).drawImage(this.#canvas, 0, 0);
    this.#info = info;
    this.#landscape = this.#build();
    this.#released = [];
    this.#fading = this.#reducedMotion ? null : { image, from: performance.now() };
    this.#draw(performance.now() / 1000);
  }

  /** El mundo responde a un farol recién destapado: se tiñe y uno igual sube al cielo. @param {number} color */
  release(color) {
    if (this.#reducedMotion) return;
    this.#flash = { color: LANTERNS[color].glow, power: 0.2 };
    this.#released = [...this.#released, {
      x: this.#canvas.width * (0.12 + Math.random() * 0.72), y: this.#landscape.shore - 6, vy: 0.2 + Math.random() * 0.2, sway: Math.random() * 6, sprite: skyLantern(color),
    }].slice(-40);
  }

  /** Suelta un enjambre de faroles. @param {number} [count] */
  releaseMany(count = 24) {
    for (let i = 0; i < count; i++) setTimeout(() => this.release(i % LANTERNS.length), i * 130);
  }

  /** En el teléfono, la mesa tapa el primer plano durante la partida: no vale la pena dibujarlo. @param {boolean} visible */
  showWater(visible) {
    this.#foreground = visible || innerWidth > 480;
  }

  /** @param {'calm'|'rain'} weather */
  setWeather(weather) {
    this.#raining = weather === 'rain';
  }

  /** Fuegos artificiales de celebración. @param {number} [bursts] */
  celebrate(bursts = 7) {
    for (let i = 0; i < bursts; i++) setTimeout(() => this.#burst(), i * 420);
  }

  #burst() {
    const { width } = this.#canvas;
    const cx = width * (0.15 + Math.random() * 0.7);
    const cy = this.#landscape.shore * (0.12 + Math.random() * 0.4);
    const { lit } = LANTERNS[Math.floor(Math.random() * LANTERNS.length)];
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2;
      const speed = 1.2 + (i % 3) * 0.6 + Math.random() * 0.3;
      this.#sparks.push({ x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color: lit[i % 3] });
    }
  }

  /** Puntos de pantalla por píxel, ajustados a la densidad real para que todos midan lo mismo. */
  get #grain() {
    const wanted = (this.#info.grain ?? FINE_GRAIN) * (innerWidth > 900 ? 1.5 : 1);
    return Math.max(1, Math.round(wanted * devicePixelRatio)) / devicePixelRatio;
  }

  #build() {
    const grain = this.#grain;
    const width = Math.ceil(innerWidth / grain);
    const height = Math.ceil(innerHeight / grain);
    this.#canvas.width = width;
    this.#canvas.height = height;
    this.#canvas.style.width = `${width * grain}px`;
    this.#canvas.style.height = `${height * grain}px`;
    return this.#info.create(width, height);
  }

  #resize() {
    const width = Math.ceil(innerWidth / this.#grain);
    const height = Math.ceil(innerHeight / this.#grain);
    // La barra del navegador móvil aparece y desaparece: no vale la pena repintar por eso.
    if (width === this.#canvas.width && height <= this.#canvas.height) return;
    this.#landscape = this.#build();
    this.#draw(performance.now() / 1000);
  }

  /** @param {number} time */
  #loop(time) {
    requestAnimationFrame((t) => this.#loop(t));
    this.#pace += (Math.min(100, time - this.#lastTick) - this.#pace) * 0.05;
    this.#lastTick = time;
    const rhythm = this.#pace > TIRED_MS || this.#touching ? FRAME_MS.tired : this.#foreground || this.#sparks.length ? FRAME_MS.full : FRAME_MS.calm;
    if (document.hidden || time - this.#lastFrame < rhythm - 4) return;
    if (this.#reducedMotion && this.#lastFrame && !this.#sparks.length) return;
    this.#step = Math.min(3, (time - this.#lastFrame) / STEP_MS);
    this.#lastFrame = time;
    this.#draw(time / 1000);
  }

  /** @param {number} t segundos */
  #draw(t) {
    const ctx = this.#ctx;
    const { width, height } = this.#canvas;
    ctx.imageSmoothingEnabled = false;
    this.#landscape.draw(ctx, t, this.#foreground);
    this.#drawReleased(t);
    this.#drawSparks();
    this.#drawFlash(width, height);
    this.#drawRain(t, width, height);
    if (!this.#fading) return;
    const progress = (performance.now() - this.#fading.from) / FADE_MS;
    if (progress >= 1) this.#fading = null;
    else {
      ctx.globalAlpha = 1 - progress;
      ctx.drawImage(this.#fading.image, 0, 0, width, height);
      ctx.globalAlpha = 1;
    }
  }

  /** @param {number} t */
  #drawReleased(t) {
    for (const lantern of this.#released) {
      lantern.y -= lantern.vy * this.#step;
      this.#ctx.drawImage(lantern.sprite, Math.round(lantern.x + Math.sin(t * 0.7 + lantern.sway) * 5), Math.round(lantern.y));
    }
    this.#released = this.#released.filter(({ y }) => y > -16);
  }

  #drawSparks() {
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

  /** @param {number} width @param {number} height */
  #drawFlash(width, height) {
    if (this.#flash.power < 0.01) return;
    this.#ctx.globalAlpha = this.#flash.power;
    this.#ctx.fillStyle = this.#flash.color;
    this.#ctx.fillRect(0, 0, width, height);
    this.#ctx.globalAlpha = 1;
    this.#flash.power *= 0.9 ** this.#step;
  }

  /** @param {number} t @param {number} width @param {number} height */
  #drawRain(t, width, height) {
    this.#rain += ((this.#raining ? 1 : 0) - this.#rain) * 0.03;
    if (this.#rain < 0.02) return;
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
