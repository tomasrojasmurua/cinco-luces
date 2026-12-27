/**
 * Fondo vivo: un puerto de cerros al anochecer. Lo estático se dibuja una sola vez;
 * cada cuadro solo anima agua, estrellas, ventanas, ascensor y faroles flotantes.
 */
import { createRng } from '../core/rng.js';
import { BRASS, INK, LANTERNS, SEA, SKY, mix } from './palette.js';
import { context, createCanvas, dithered, Pixels } from './pixels.js';

const FRAME_MS = 1000 / 14;
const HOUSE_COLORS = ['#d8574a', '#e79a3c', '#e6c65a', '#4fa37c', '#3f8fb0', '#8f6bb8', '#d77a8e', '#e8dcc0', '#5f7fc0'];
const DUSK = '#123243';
const WINDOW = '#ffd877';

/** @typedef {(x: number, y: number, color: string, width?: number, height?: number) => void} Dot */
/** @typedef {{ x: number, y: number, vx: number, vy: number, life: number, color: string }} Spark */

/** Farolito de papel que sube al cielo. @param {number} color */
function skyLantern(color) {
  const [core, light, mid, dark] = LANTERNS[color].lit;
  return new Pixels(11, 14)
    .stamp('..mmmmm../.mllllld./mllcclldd/mlccccldd/mlccccldd/mlccccldd/.lcccldd./..lcldd../...ooo...', 1, 1, {
      m: mid, l: light, c: core, d: dark, o: BRASS[1],
    }).outline(INK).toCanvas();
}

export class Scene {
  /** @type {HTMLCanvasElement} */ #canvas;
  /** @type {CanvasRenderingContext2D} */ #ctx;
  /** @type {HTMLCanvasElement} */ #still = createCanvas(1, 1);
  /** @type {{ x: number, y: number, phase: number }[]} */ #stars = [];
  /** @type {{ x: number, y: number, phase: number }[]} */ #windows = [];
  /** @type {{ x: number, y: number, speed: number, sway: number, sprite: HTMLCanvasElement }[]} */ #floaters = [];
  /** @type {Spark[]} */ #sparks = [];
  #funicular = { x0: 0, y0: 0, x1: 0, y1: 0 };
  #lighthouse = { x: 0, y: 0 };
  #shore = 0;
  #lastFrame = 0;
  #reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.#canvas = canvas;
    this.#ctx = context(canvas);
    this.#resize();
    addEventListener('resize', () => this.#resize());
    requestAnimationFrame((t) => this.#loop(t));
  }

  /** Fuegos artificiales de celebración. @param {number} [bursts] */
  celebrate(bursts = 7) {
    for (let i = 0; i < bursts; i++) setTimeout(() => this.#burst(), i * 420);
  }

  #burst() {
    const { width } = this.#canvas;
    const cx = width * (0.15 + Math.random() * 0.7);
    const cy = this.#shore * (0.12 + Math.random() * 0.4);
    const { lit } = LANTERNS[Math.floor(Math.random() * LANTERNS.length)];
    for (let i = 0; i < 44; i++) {
      const angle = (i / 44) * Math.PI * 2;
      const speed = 1.1 + (i % 3) * 0.55 + Math.random() * 0.25;
      this.#sparks.push({ x: cx, y: cy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color: lit[i % 3] });
    }
  }

  #resize() {
    const scale = innerWidth > 900 ? 3 : 2;
    const width = Math.ceil(innerWidth / scale);
    const height = Math.ceil(innerHeight / scale);
    // La barra del navegador móvil aparece y desaparece: no vale la pena redibujar por eso.
    if (width === this.#canvas.width && height <= this.#canvas.height) return;
    this.#canvas.width = width;
    this.#canvas.height = height;
    this.#canvas.style.width = `${width * scale}px`;
    this.#canvas.style.height = `${height * scale}px`;
    this.#paintStill(width, height);
    this.#draw(0);
  }

  /** @param {number} width @param {number} height */
  #paintStill(width, height) {
    const rng = createRng(1536);
    this.#still = createCanvas(width, height);
    const ctx = context(this.#still);
    const shore = (this.#shore = Math.round(height * 0.69));
    const dot = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ color, w = 1, h = 1) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };

    for (let y = 0; y < shore; y++) {
      for (let x = 0; x < width; x++) dot(x, y, dithered(SKY, (y / (shore * 0.93)) ** 1.25, x, y));
    }
    this.#paintMoon(dot, width * 0.8, height * 0.075);
    this.#paintClouds(dot, width, shore, rng);
    this.#paintMountains(dot, width, shore, rng);
    this.#stars = Array.from({ length: Math.round(width / 3) }, () => ({
      x: Math.floor(rng() * width), y: Math.floor(rng() ** 1.4 * shore * 0.55), phase: rng() * 9,
    }));
    this.#paintHills(dot, width, shore, rng);
    this.#paintPier(dot, width, shore);

    for (let y = shore; y < height; y++) {
      for (let x = 0; x < width; x++) dot(x, y, dithered(SEA, (y - shore) / (height - shore), x, y));
    }
    this.#floaters = LANTERNS.map((_, color) => ({
      x: width * (0.1 + color * 0.2), y: rng() * shore, speed: 0.05 + rng() * 0.07, sway: rng() * 6,
      sprite: skyLantern(color),
    }));
  }

  /** @param {Dot} dot @param {number} cx @param {number} cy */
  #paintMoon(dot, cx, cy) {
    const radius = 10;
    for (let y = -26; y <= 26; y++) {
      for (let x = -26; x <= 26; x++) {
        const d = Math.hypot(x, y);
        if (d <= radius) dot(cx + x, cy + y, dithered(['#fffbe6', '#ffedbd', '#f0c98d'], 0.3 + (x + y) / 34, x + 32, y + 32));
        else if (d < 26 && dithered(['1', '0'], (d - radius) / 17, x + 32, y + 32) === '1') dot(cx + x, cy + y, d < 17 ? '#25505f' : '#163c4e');
      }
    }
    for (const [x, y, r] of [[-3, -2, 2], [3, 3, 2], [2, -5, 1], [-4, 4, 1]]) dot(cx + x, cy + y, '#e3b982', r, r);
  }

  /** @param {Dot} dot @param {number} width @param {number} shore @param {() => number} rng */
  #paintClouds(dot, width, shore, rng) {
    for (let i = 0; i < 7; i++) {
      const cy = shore * (0.42 + rng() * 0.26);
      const cx = rng() * width;
      const half = 14 + rng() * 26;
      for (let x = -half; x < half; x++) {
        const thickness = Math.round((1 - (x / half) ** 2) * 3 + Math.sin(x * 0.7 + i) * 0.8);
        if (thickness < 1) continue;
        dot(cx + x, cy - thickness, mix('#f0a878', SKY[5], 0.35));
        dot(cx + x, cy - thickness + 1, mix('#a87a70', SKY[4], 0.35), 1, thickness);
      }
    }
  }

  /** @param {Dot} dot @param {number} width @param {number} shore @param {() => number} rng */
  #paintMountains(dot, width, shore, rng) {
    const offset = rng() * 9;
    for (let x = 0; x < width; x++) {
      const ridge = Math.abs(((x * 0.021 + offset) % 2) - 1) * 34 + Math.abs(((x * 0.057 + offset) % 2) - 1) * 14 + Math.sin(x * 0.9) * 1.6;
      const top = Math.round(shore * 0.72 - ridge);
      for (let y = top; y < shore; y++) {
        const depth = y - top;
        const snow = depth < 9 + Math.sin(x * 0.8) * 4 && ridge > 20;
        const lightSide = ((x * 0.021 + offset) % 2) < 1;
        dot(x, y, snow ? (lightSide ? '#e8b79a' : '#a98286')
          : dithered(lightSide ? ['#5b6470', '#405863', '#2a4b58'] : ['#465663', '#324d5a', '#234453'], depth / 60, x, y));
      }
    }
  }

  /** @param {Dot} dot @param {number} width @param {number} shore @param {() => number} rng */
  #paintHills(dot, width, shore, rng) {
    this.#windows = [];
    const crest = (/** @type {number} */ x) => {
      const t = x / width;
      return shore * 0.27 * (0.42 + 0.58 * Math.abs(Math.cos(t * 3.5 + 0.25)) ** 1.1) + Math.sin(x * 0.13) * 2;
    };
    for (let x = 0; x < width; x++) {
      const top = Math.round(shore - crest(x));
      for (let y = top; y < shore; y++) dot(x, y, dithered(['#24505a', '#173f4a', '#0f303c'], (y - top) / 60, x, y));
    }
    const step = 9;
    const rows = Math.ceil((shore * 0.28) / step);
    for (let row = rows; row >= 0; row--) {
      let x = -4 - rng() * 8;
      while (x < width) {
        const w = 9 + Math.floor(rng() * 8);
        const h = 9 + Math.floor(rng() * 7);
        const base = shore - 3 - row * step - Math.floor(rng() * 3);
        if (shore - base < crest(x + w / 2) - 3 && rng() > 0.07) this.#paintHouse(dot, Math.round(x), base, w, h, row / rows, rng);
        x += w + Math.floor(rng() * 3) - 1;
      }
    }
    this.#paintFunicular(dot, width, shore, crest);
  }

  /** @param {Dot} dot @param {number} x @param {number} base @param {number} w @param {number} h @param {number} depth @param {() => number} rng */
  #paintHouse(dot, x, base, w, h, depth, rng) {
    const wall = mix(HOUSE_COLORS[Math.floor(rng() * HOUSE_COLORS.length)], DUSK, 0.3 + depth * 0.34);
    const shade = mix(wall, '#0b2230', 0.38);
    const light = mix(wall, '#ffd9a8', 0.22);
    const top = base - h;
    dot(x, top, wall, w, h);
    for (let i = 2; i < w; i += 3) dot(x + i, top, mix(wall, shade, 0.4), 1, h); // calamina
    dot(x, top, light, 1, h);
    dot(x + w - 3, top, shade, 3, h);
    dot(x, base, '#0a2430', w, 2);

    const roof = mix(rng() > 0.5 ? '#8a3a3a' : '#40566a', DUSK, 0.25 + depth * 0.35);
    if (rng() > 0.55) {
      for (let i = 0; i < 4; i++) dot(x - 1 + i * 2, top - 1 - i, i === 3 ? mix(roof, '#ffd9a8', 0.25) : roof, Math.max(1, w + 2 - i * 4), 1);
    } else {
      dot(x - 1, top - 2, mix(roof, '#ffd9a8', 0.25), w + 2, 1);
      dot(x - 1, top - 1, roof, w + 2, 1);
    }
    for (let wy = top + 2; wy < base - 4; wy += 5) {
      for (let wx = x + 2; wx < x + w - 4; wx += 4) {
        const lit = rng() > 0.42;
        dot(wx - 1, wy - 1, light, 4, 1);
        dot(wx, wy, lit ? WINDOW : '#173a49', 2, 3);
        if (lit) {
          dot(wx, wy, '#fff0b8', 1, 1);
          if (rng() > 0.8) this.#windows.push({ x: wx, y: wy, phase: rng() * 20 });
        }
      }
    }
  }

  /** @param {Dot} dot @param {number} width @param {number} shore @param {(x: number) => number} crest */
  #paintFunicular(dot, width, shore, crest) {
    const x0 = Math.round(width * 0.24);
    const x1 = Math.round(width * 0.09);
    const y0 = shore - 4;
    const y1 = Math.round(shore - crest(x1) + 4);
    this.#funicular = { x0, y0, x1, y1 };
    const length = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= length; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / length);
      const y = Math.round(y0 + ((y1 - y0) * i) / length);
      dot(x - 3, y, '#0b2531', 10, 1);
      dot(x - 2, y, '#7d6a58');
      dot(x + 5, y, '#7d6a58');
      if (i % 4 === 0) dot(x - 3, y, '#4b3b3c', 9, 1);
    }
    dot(x1 - 6, y1 - 9, '#c9534a', 15, 9);
    dot(x1 - 7, y1 - 11, '#6d2f3a', 17, 2);
    dot(x1 - 3, y1 - 6, WINDOW, 9, 4);
  }

  /** @param {Dot} dot @param {number} width @param {number} shore */
  #paintPier(dot, width, shore) {
    dot(0, shore - 3, '#3a3036', width, 3);
    dot(0, shore - 3, '#8a6a55', width, 1);
    for (let x = 2; x < width; x += 9) dot(x, shore - 2, '#231d26', 2, 5);

    const x = Math.round(width * 0.9);
    const top = shore - 46;
    this.#lighthouse = { x, y: top - 5 };
    for (let y = 0; y < 44; y++) {
      const half = 4 + Math.floor(y / 14);
      const stripe = Math.floor(y / 9) % 2 ? '#c9474a' : '#f0e2c8';
      dot(x - half, top + y, stripe, half * 2, 1);
      dot(x - half, top + y, mix(stripe, '#ffffff', 0.25), 1, 1);
      dot(x + half - 3, top + y, mix(stripe, DUSK, 0.5), 3, 1);
    }
    dot(x - 6, top - 1, '#2a2530', 12, 2);
    dot(x - 3, top - 8, '#ffe9a3', 6, 7);
    dot(x - 4, top - 10, '#8f3040', 8, 2);
    dot(x - 2, top - 12, '#8f3040', 4, 2);
  }

  /** @param {number} time */
  #loop(time) {
    requestAnimationFrame((t) => this.#loop(t));
    if (document.hidden || time - this.#lastFrame < FRAME_MS) return;
    if (this.#reducedMotion && this.#lastFrame && !this.#sparks.length) return;
    this.#lastFrame = time;
    this.#draw(time / 1000);
  }

  /** @param {number} t segundos */
  #draw(t) {
    const ctx = this.#ctx;
    const { width, height } = this.#canvas;
    ctx.drawImage(this.#still, 0, 0);

    for (const { x, y, phase } of this.#stars) {
      const glow = Math.sin(t * 1.6 + phase);
      if (glow < -0.6) continue;
      ctx.fillStyle = glow > 0.55 ? '#fff6d8' : '#6f9aa0';
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = '#1a3f4c';
    for (const { x, y, phase } of this.#windows) if ((t * 0.12 + phase) % 5 < 1.4) ctx.fillRect(x, y, 2, 3);

    this.#drawFunicular(t);
    this.#drawBeam(t);
    for (const f of this.#floaters) {
      const y = ((f.y - t * f.speed * 30) % (this.#shore + 30) + this.#shore + 30) % (this.#shore + 30) - 20;
      ctx.drawImage(f.sprite, Math.round(f.x + Math.sin(t * 0.5 + f.sway) * 6), Math.round(y));
    }
    this.#drawSparks();
    this.#drawWater(t, width, height);
    this.#drawBoat(width * 0.5 + Math.sin(t * 0.15) * 5, this.#shore + 9 + Math.sin(t * 1.3) * 0.9, '#d8574a');
    this.#drawBoat(width * 0.16 + Math.sin(t * 0.11 + 2) * 4, this.#shore + 17 + Math.sin(t * 1.1 + 1) * 0.9, '#3f8fb0');
  }

  /** @param {number} t */
  #drawFunicular(t) {
    const { x0, y0, x1, y1 } = this.#funicular;
    const progress = (1 - Math.cos(t * 0.35)) / 2;
    const x = Math.round(x0 + (x1 - x0) * progress);
    const y = Math.round(y0 + (y1 - y0) * progress);
    const ctx = this.#ctx;
    ctx.fillStyle = '#1b0f1c';
    ctx.fillRect(x - 4, y - 10, 12, 11);
    ctx.fillStyle = '#e9b24c';
    ctx.fillRect(x - 3, y - 9, 10, 9);
    ctx.fillStyle = '#b0672f';
    ctx.fillRect(x - 3, y - 3, 10, 2);
    ctx.fillStyle = '#fff0b8';
    for (const dx of [-2, 1, 4]) ctx.fillRect(x + dx, y - 7, 2, 3);
  }

  /** @param {number} t */
  #drawBeam(t) {
    const { x, y } = this.#lighthouse;
    const turn = Math.sin(t * 0.7);
    const reach = Math.abs(turn) * this.#canvas.width * 0.6;
    const direction = Math.sign(turn);
    const ctx = this.#ctx;
    ctx.fillStyle = 'rgba(255, 233, 163, 0.13)';
    for (let i = 0; i < reach; i += 2) {
      const spread = 1 + Math.floor(i / 11);
      ctx.fillRect(x + direction * i, y - spread, 2, spread * 2);
    }
    ctx.fillStyle = '#fffbe6';
    ctx.fillRect(x - 2, y - 2, 4, 5);
  }

  #drawSparks() {
    for (const spark of this.#sparks) {
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vy += 0.035;
      spark.vx *= 0.96;
      spark.life -= 0.03;
      if (spark.life < 0.35 && Math.random() < 0.5) continue;
      this.#ctx.fillStyle = spark.color;
      const size = spark.life > 0.6 ? 2 : 1;
      this.#ctx.fillRect(Math.round(spark.x), Math.round(spark.y), size, size);
    }
    this.#sparks = this.#sparks.filter(({ life }) => life > 0);
  }

  /** Reflejo invertido, ondulado fila por fila. @param {number} t @param {number} width @param {number} height */
  #drawWater(t, width, height) {
    const ctx = this.#ctx;
    const shore = this.#shore;
    const depth = height - shore;
    for (let row = 1; row < depth; row++) {
      const source = shore - 2 - Math.floor(row * 1.35);
      if (source < 0) break;
      const wobble = Math.round(Math.sin(row * 0.7 + t * 2.2) * (0.7 + row / 26));
      ctx.globalAlpha = Math.max(0, 0.5 * (1 - row / (depth * 0.95)));
      ctx.drawImage(this.#canvas, 0, source, width, 1, wobble, shore + row, width, 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#8fc7c0';
    for (let i = 0; i < width / 5; i++) {
      const row = (i * 37) % depth;
      const x = (i * 61 + Math.floor(t * 3 + i)) % width;
      if (Math.sin(t * 1.4 + i * 1.7) > 0.72) ctx.fillRect(x, shore + row, 2 + Math.floor(row / 22), 1);
    }
  }

  /** @param {number} cx @param {number} cy @param {string} color */
  #drawBoat(cx, cy, color) {
    const ctx = this.#ctx;
    const x = Math.round(cx);
    const y = Math.round(cy);
    const block = (/** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x + dx, y + dy, w, h);
    };
    block(-14, -5, 28, 1, '#1b0f1c');
    block(-13, -4, 26, 2, color);
    block(-13, -4, 26, 1, mix(color, '#ffffff', 0.35));
    block(-11, -2, 22, 1, '#f0e2c8');
    block(-10, -1, 20, 2, mix(color, '#0b2230', 0.5));
    block(-3, -11, 10, 6, '#f0e2c8');
    block(4, -11, 3, 6, '#b9a992');
    block(-4, -13, 12, 2, mix(color, '#0b2230', 0.3));
    block(-1, -9, 3, 3, WINDOW);
    block(-9, -17, 1, 12, '#6d5248');
    block(-11, -17, 4, 4, BRASS[1]);
    block(-10, -16, 2, 2, '#fff6cf');
  }
}
