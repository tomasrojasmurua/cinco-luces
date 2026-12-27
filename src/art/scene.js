/**
 * Fondo vivo: un puerto de cerros al anochecer. Lo estático se dibuja una sola vez;
 * cada cuadro anima el agua, la luz y a quienes viven aquí.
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

const CLOUD_HEIGHT = 7;

/** @param {number} half @param {number} a @param {number} b */
function cloud(half, a, b) {
  const art = new Pixels(half * 2, CLOUD_HEIGHT + 1);
  for (let i = 0; i < half * 2; i++) {
    const u = i / half - 1;
    const thickness = Math.min(CLOUD_HEIGHT, Math.round((1 - u * u) * 3.4 + Math.sin(i * 0.45 + a) * 0.9 + Math.sin(i * 0.17 + b) * 0.9));
    if (thickness < 1) continue;
    const top = CLOUD_HEIGHT - thickness;
    art.rect(i, top, 1, thickness + 1, '#3b5c66').rect(i, top + 1, 1, Math.max(1, thickness >> 1), '#6b6e72').set(i, top, '#b98f7c');
  }
  return art.toCanvas();
}

export class Scene {
  /** @type {HTMLCanvasElement} */ #canvas;
  /** @type {CanvasRenderingContext2D} */ #ctx;
  /** @type {HTMLCanvasElement} */ #still = createCanvas(1, 1);
  /** @type {{ x: number, y: number, phase: number }[]} */ #stars = [];
  /** @type {{ x: number, y: number, phase: number }[]} */ #windows = [];
  /** @type {{ x: number, y: number, speed: number, sway: number, sprite: HTMLCanvasElement }[]} */ #floaters = [];
  /** @type {Spark[]} */ #sparks = [];
  /** Faroles que la partida ha soltado al cielo. @type {{ x: number, y: number, vy: number, sway: number, sprite: HTMLCanvasElement }[]} */ #released = [];
  /** @type {{ x: number, y: number }[]} */ #chimneys = [];
  /** @type {{ x: number, speed: number, coat: string, phase: number }[]} */ #strollers = [];
  /** @type {{ x: number, y: number, half: number, speed: number, sprite: HTMLCanvasElement }[]} */ #clouds = [];
  /** @type {{ x: number, y: number }[]} */ #lamps = [];
  /** Destello de color que tiñe el puerto cuando aparece un farol. */ #flash = { color: '', power: 0 };
  /** Lluvia de 0 a 1. */ #rain = 0;
  #raining = false;
  #waterVisible = true;
  /** Copia del cuadro para reflejarlo: leer y escribir el mismo lienzo es lento en Safari. */ #mirror = createCanvas(1, 1);
  #funicular = { x0: 0, y0: 0, x1: 0, y1: 0 };
  #lighthouse = { x: 0, y: 0 };
  #shore = 0;
  #lastFrame = 0;
  #reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.#canvas = canvas;
    this.#ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d', { alpha: false }));
    this.#resize();
    addEventListener('resize', () => this.#resize());
    requestAnimationFrame((t) => this.#loop(t));
  }

  /** El puerto responde a un farol recién destapado: se tiñe y uno igual sube al cielo. @param {number} color */
  release(color) {
    if (this.#reducedMotion) return;
    this.#flash = { color: LANTERNS[color].glow, power: 0.3 };
    this.#released = [...this.#released, {
      x: this.#canvas.width * (0.12 + Math.random() * 0.72), y: this.#shore - 6, vy: 0.22 + Math.random() * 0.2, sway: Math.random() * 6, sprite: skyLantern(color),
    }].slice(-40);
  }

  /** Suelta un enjambre de faroles. @param {number} [count] */
  releaseMany(count = 24) {
    for (let i = 0; i < count; i++) setTimeout(() => this.release(i % LANTERNS.length), i * 130);
  }

  /** En el teléfono, el muelle tapa el agua durante la partida: no vale la pena dibujarla. @param {boolean} visible */
  showWater(visible) {
    this.#waterVisible = visible || innerWidth > 480;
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
    this.#clouds = Array.from({ length: 8 }, () => {
      const half = 12 + Math.floor(rng() * 26);
      return { x: rng() * width, y: Math.round(shore * (0.3 + rng() * 0.36)), half, speed: 0.35 + rng() * 0.9, sprite: cloud(half, rng() * 6, rng() * 6) };
    });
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
    this.#chimneys = [];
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
    this.#paintTrees(dot, width, shore, crest, rng);
    this.#paintGarlands(dot, width, shore, crest);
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
    if (rng() > 0.72) { // chimenea
      const cx = x + 2 + Math.floor(rng() * (w - 5));
      dot(cx, top - 6, shade, 2, 5);
      dot(cx, top - 6, light, 2, 1);
      if (rng() > 0.45 && this.#chimneys.length < 10) this.#chimneys.push({ x: cx + 1, y: top - 7 });
    } else if (rng() > 0.86) this.#paintCat(dot, x + 2 + Math.floor(rng() * (w - 6)), top - 3);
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

  /** Gato de tejado. @param {Dot} dot @param {number} x @param {number} y */
  #paintCat(dot, x, y) {
    dot(x, y - 1, '#0b141f', 4, 2);
    dot(x + 3, y - 3, '#0b141f', 2, 2);
    dot(x + 3, y - 4, '#0b141f');
    dot(x - 1, y - 3, '#0b141f', 1, 3);
  }

  /** @param {Dot} dot @param {number} width @param {number} shore @param {(x: number) => number} crest @param {() => number} rng */
  #paintTrees(dot, width, shore, crest, rng) {
    for (let i = 0; i < width / 22; i++) {
      const x = Math.floor(rng() * width);
      const y = Math.round(shore - crest(x) * (0.15 + rng() * 0.85)) + 2;
      if (rng() > 0.6) { // palma
        dot(x, y - 11, '#4a3a36', 1, 12);
        for (const [dx, dy] of [[-4, 1], [-3, 0], [-2, -1], [-1, -1], [1, -1], [2, -1], [3, 0], [4, 1], [0, -2], [-2, 1], [2, 1]]) dot(x + dx, y - 12 + dy, dx < 0 ? '#3f8a62' : '#23604f');
      } else {
        for (let dy = 0; dy < 6; dy++) dot(x - 2 + (dy === 0 || dy === 5 ? 1 : 0), y - 7 + dy, dy < 2 ? '#3a7d5c' : '#1d5247', dy === 0 || dy === 5 ? 3 : 5);
        dot(x, y - 1, '#3b2d30', 1, 2);
      }
    }
  }

  /** Guirnaldas de ampolletas entre los cerros. @param {Dot} dot @param {number} width @param {number} shore @param {(x: number) => number} crest */
  #paintGarlands(dot, width, shore, crest) {
    const posts = [0.3, 0.48, 0.66, 0.84].map((t) => ({ x: Math.round(width * t), y: Math.round(shore - crest(width * t) * 0.55 - 12) }));
    posts.forEach((from, i) => {
      dot(from.x, from.y, '#2c2530', 1, 14);
      const to = posts[i + 1];
      if (!to) return;
      const span = to.x - from.x;
      for (let k = 0; k <= span; k++) {
        const t = k / span;
        const y = from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * 7;
        dot(from.x + k, y, '#1a2530');
        if (k % 5 === 2) dot(from.x + k, y + 1, LANTERNS[(k + i) % 5].lit[1], 1, 2);
      }
    });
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

    this.#lamps = [];
    for (let x = 14; x < width * 0.82; x += 34) {
      this.#lamps.push({ x, y: shore - 17 });
      dot(x, shore - 15, '#1f1a26', 1, 13);
      dot(x - 1, shore - 3, '#1f1a26', 3, 1);
      dot(x - 2, shore - 16, '#2c2530', 5, 1);
      dot(x - 1, shore - 19, '#ffe9a3', 3, 3);
      dot(x - 1, shore - 20, '#2c2530', 3, 1);
    }
    const coats = ['#d8574a', '#4fa37c', '#e79a3c', '#8f6bb8'];
    this.#strollers = coats.map((coat, i) => ({ x: width * (0.1 + i * 0.21), speed: (i % 2 ? -1 : 1) * (2.2 + i * 0.7), coat, phase: i * 1.7 }));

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
    this.#drawShootingStar(t, width);
    this.#drawClouds(t, width);
    this.#drawGulls(t, width);
    ctx.fillStyle = '#1a3f4c';
    for (const { x, y, phase } of this.#windows) if ((t * 0.12 + phase) % 5 < 1.4) ctx.fillRect(x, y, 2, 3);

    this.#drawSmoke(t);
    this.#drawFunicular(t);
    this.#drawLamps(t);
    this.#drawStrollers(t, width);
    this.#drawBeam(t);
    for (const f of this.#floaters) {
      const y = ((f.y - t * f.speed * 30) % (this.#shore + 30) + this.#shore + 30) % (this.#shore + 30) - 20;
      ctx.drawImage(f.sprite, Math.round(f.x + Math.sin(t * 0.5 + f.sway) * 6), Math.round(y));
    }
    this.#drawReleased(t);
    this.#drawSparks();
    if (this.#waterVisible) this.#drawSea(t, width, height);
    this.#drawFlash(width, height);
    this.#drawRain(t, width, height);
  }

  /** @param {number} t @param {number} width @param {number} height */
  #drawSea(t, width, height) {
    this.#drawWater(t, width, height);
    this.#drawFish(t, width, height);
    this.#drawBoat(width * 0.5 + Math.sin(t * 0.15) * 5, this.#shore + 9 + Math.sin(t * 1.3) * 0.9, '#d8574a');
    this.#drawBoat(width * 0.16 + Math.sin(t * 0.11 + 2) * 4, this.#shore + 17 + Math.sin(t * 1.1 + 1) * 0.9, '#3f8fb0');
  }

  /** Nubes teñidas por el último sol, que derivan muy lento. @param {number} t @param {number} width */
  #drawClouds(t, width) {
    for (const { x, y, half, speed, sprite } of this.#clouds) {
      this.#ctx.drawImage(sprite, Math.round(((x + t * speed) % (width + half * 2)) - half * 2), y - CLOUD_HEIGHT);
    }
  }

  /** Una estrella fugaz de tanto en tanto. @param {number} t @param {number} width */
  #drawShootingStar(t, width) {
    const cycle = t % 13;
    if (cycle > 0.9) return;
    const seed = Math.floor(t / 13);
    const x = width * (0.2 + ((seed * 0.37) % 0.6)) + cycle * 70;
    const y = 12 + ((seed * 17) % 30) + cycle * 26;
    for (let i = 0; i < 12; i++) {
      this.#ctx.fillStyle = i < 2 ? '#ffffff' : i < 6 ? '#cfe9e4' : '#4d7c86';
      this.#ctx.fillRect(Math.round(x - i * 2), Math.round(y - i * 0.75), i < 3 ? 2 : 1, 1);
    }
  }

  /** Bandada de gaviotas. @param {number} t @param {number} width */
  #drawGulls(t, width) {
    const ctx = this.#ctx;
    for (let i = 0; i < 5; i++) {
      const x = Math.round(((t * (7 + i * 0.6) + i * 23) % (width + 120)) - 40);
      const y = Math.round(this.#shore * 0.34 + Math.sin(t * 0.6 + i) * 6 + i * 4);
      const up = Math.sin(t * 6 + i * 1.3) > 0;
      ctx.fillStyle = '#f3e9dc';
      ctx.fillRect(x, y, 2, 1);
      ctx.fillRect(x - 2, y + (up ? -1 : 0), 2, 1);
      ctx.fillRect(x + 2, y + (up ? -1 : 0), 2, 1);
      ctx.fillRect(x - 3, y + (up ? -2 : 1), 1, 1);
      ctx.fillRect(x + 4, y + (up ? -2 : 1), 1, 1);
    }
  }

  /** @param {number} t */
  #drawSmoke(t) {
    const ctx = this.#ctx;
    this.#chimneys.forEach(({ x, y }, index) => {
      for (let i = 0; i < 5; i++) {
        const age = (t * 0.35 + i / 5 + index * 0.13) % 1;
        ctx.globalAlpha = 0.5 * (1 - age);
        ctx.fillStyle = '#a9b4b8';
        const size = 1 + Math.floor(age * 3);
        ctx.fillRect(Math.round(x + Math.sin(age * 5 + index) * 2 + age * 5), Math.round(y - age * 15), size, size);
      }
    });
    ctx.globalAlpha = 1;
  }

  /** Halo tembloroso de los faroles del muelle. @param {number} t */
  #drawLamps(t) {
    const ctx = this.#ctx;
    ctx.fillStyle = '#ffcf5c';
    this.#lamps.forEach(({ x, y }, i) => {
      const flicker = 0.5 + 0.5 * Math.sin(t * 3 + i * 2) * Math.sin(t * 7.3 + i);
      for (const [radius, alpha] of [[8, 0.07], [5, 0.12], [3, 0.2]]) {
        ctx.globalAlpha = alpha * (0.75 + flicker * 0.4);
        ctx.fillRect(x - radius + 1, y - radius + 2, radius * 2 - 1, radius * 2 - 3);
        ctx.fillRect(x - radius + 2, y - radius + 1, radius * 2 - 3, radius * 2 - 1);
      }
    });
    ctx.globalAlpha = 1;
  }

  /** Gente que pasea por el muelle con su farolito. @param {number} t @param {number} width */
  #drawStrollers(t, width) {
    const ctx = this.#ctx;
    const range = width * 0.8;
    this.#strollers.forEach(({ x, speed, coat, phase }, i) => {
      const px = Math.round((((x + t * speed) % range) + range) % range);
      const base = this.#shore - 3;
      const step = Math.sin(t * 7 + phase) > 0;
      const ahead = speed > 0 ? 1 : -1;
      ctx.fillStyle = '#1b1522';
      ctx.fillRect(px - 1, base - 2, 1, step ? 2 : 1);
      ctx.fillRect(px + 1, base - 2, 1, step ? 1 : 2);
      ctx.fillStyle = coat;
      ctx.fillRect(px - 1, base - 6, 3, 4);
      ctx.fillStyle = '#e9b48c';
      ctx.fillRect(px - 1 + (ahead > 0 ? 1 : 0), base - 8, 2, 2);
      ctx.fillStyle = '#2c2530';
      ctx.fillRect(px - 1, base - 9, 3, 1);
      ctx.fillStyle = LANTERNS[i % 5].lit[1];
      ctx.fillRect(px + ahead * 3, base - 5, 2, 2);
    });
  }

  /** @param {number} t */
  #drawReleased(t) {
    for (const lantern of this.#released) {
      lantern.y -= lantern.vy;
      this.#ctx.drawImage(lantern.sprite, Math.round(lantern.x + Math.sin(t * 0.7 + lantern.sway) * 5), Math.round(lantern.y));
    }
    this.#released = this.#released.filter(({ y }) => y > -16);
  }

  /** Un pez que salta. @param {number} t @param {number} width @param {number} height */
  #drawFish(t, width, height) {
    const cycle = t % 7;
    const seed = Math.floor(t / 7);
    const x0 = width * (0.2 + ((seed * 0.29) % 0.6));
    const y0 = this.#shore + (height - this.#shore) * (0.35 + ((seed * 0.13) % 0.4));
    const ctx = this.#ctx;
    if (cycle < 0.9) {
      const x = Math.round(x0 + cycle * 16);
      const y = Math.round(y0 - Math.sin((cycle / 0.9) * Math.PI) * 13);
      ctx.fillStyle = '#d7ece4';
      ctx.fillRect(x, y, 5, 2);
      ctx.fillStyle = '#7fb0b3';
      ctx.fillRect(x, y + 1, 5, 1);
      ctx.fillRect(x - 2, y - 1, 2, 1);
      ctx.fillRect(x - 2, y + 2, 2, 1);
    }
    for (const [at, dx] of [[0, 0], [0.9, 16]]) {
      const age = cycle - at;
      if (age < 0 || age > 0.8) continue;
      const radius = Math.round(2 + age * 9);
      ctx.fillStyle = '#9fd0ca';
      ctx.fillRect(Math.round(x0 + dx - radius), Math.round(y0 + 2), Math.max(1, radius >> 1), 1);
      ctx.fillRect(Math.round(x0 + dx + radius - (radius >> 1)), Math.round(y0 + 2), Math.max(1, radius >> 1), 1);
    }
  }

  /** @param {number} width @param {number} height */
  #drawFlash(width, height) {
    if (this.#flash.power < 0.01) return;
    this.#ctx.globalAlpha = this.#flash.power;
    this.#ctx.fillStyle = this.#flash.color;
    this.#ctx.fillRect(0, 0, width, height);
    this.#ctx.globalAlpha = 1;
    this.#flash.power *= 0.86;
  }

  /** @param {number} t @param {number} width @param {number} height */
  #drawRain(t, width, height) {
    this.#rain += ((this.#raining ? 1 : 0) - this.#rain) * 0.04;
    if (this.#rain < 0.02) return;
    const ctx = this.#ctx;
    ctx.fillStyle = `rgba(9, 20, 32, ${0.42 * this.#rain})`;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#7fa3b0';
    ctx.globalAlpha = 0.55;
    const drops = Math.round(width * 0.7 * this.#rain);
    for (let i = 0; i < drops; i++) {
      const y = (i * 53 + t * (190 + (i % 5) * 22)) % height;
      const x = (i * 37 - y * 0.18 + width * 2) % width;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 4 + (i % 3));
    }
    ctx.globalAlpha = 1;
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
    if (this.#mirror.width !== width || this.#mirror.height !== shore) {
      this.#mirror.width = width;
      this.#mirror.height = shore;
    }
    context(this.#mirror).drawImage(this.#canvas, 0, 0);
    for (let row = 1; row < depth; row++) {
      const source = shore - 2 - Math.floor(row * 1.35);
      if (source < 0) break;
      const wobble = Math.round(Math.sin(row * 0.7 + t * 2.2) * (0.7 + row / 26));
      ctx.globalAlpha = Math.max(0, 0.5 * (1 - row / (depth * 0.95)));
      ctx.drawImage(this.#mirror, 0, source, width, 1, wobble, shore + row, width, 1);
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
