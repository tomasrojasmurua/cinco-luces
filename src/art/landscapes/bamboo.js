/** Bosque de bambú: luz que baja en diagonal, un arroyo y luciérnagas entre las cañas. */
import { createRng } from '../../core/rng.js';
import { blend, clamp, foliage, gradient, mistBank, noise, Painting, rgb, smooth, stoneLantern, stopsOf } from '../painting.js';
import { lily } from './lagoon.js';
import { drift, ripple, Water } from './water.js';

const AIR = stopsOf([[0, '#103c3a'], [0.3, '#2f7358'], [0.55, '#8fbf78'], [0.75, '#dceca0'], [1, '#6fa56e']]);
const LEAF = ['#e4f59a', '#9fd06a', '#4f9a56', '#1f5f4a'].map(rgb);
const MOSS = ['#c3dd7c', '#7fae58', '#3d7550', '#173f3b'].map(rgb);

/** Caña con nudos y brillo. @param {Painting} art @param {number} x @param {number} w @param {number} bottom @param {number} haze 0 cerca, 1 lejos @param {() => number} rng */
function cane(art, x, w, bottom, haze, rng) {
  const fog = rgb('#b9d890');
  const tones = ['#d6ee8c', '#86bb58', '#3f8350', '#1a4a40'].map((c) => blend(rgb(c), fog, haze * 0.82));
  const lean = (rng() - 0.5) * 0.05;
  const knot = 17 + w * 5 + rng() * 9;
  const start = rng() * knot;
  for (let y = 0; y < bottom; y++) {
    const cx = x + (y - bottom) * lean;
    const at = (y + start) % knot;
    for (let k = 0; k < w; k++) {
      const u = (k + 0.5) / w;
      let color = u < 0.22 ? tones[1] : u < 0.45 ? tones[0] : u < 0.75 ? tones[1] : tones[2];
      if (at < 1) color = tones[3];
      else if (at < 2.2) color = blend(tones[0], [255, 255, 220], 0.3);
      art.dot(cx + k, y, blend(color, tones[3], noise(x, y / 9, 3) * 0.22));
    }
  }
}

/** Ramo de hojas en punta. @param {Painting} art @param {number} x @param {number} y @param {number} size @param {number} haze @param {() => number} rng */
function sprig(art, x, y, size, haze, rng) {
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI * (0.1 + rng() * 0.8);
    const length = size * (0.6 + rng() * 0.7);
    const color = blend(LEAF[Math.floor(rng() * 3.4)], rgb('#b9d890'), haze * 0.7);
    for (let k = 0; k < length; k++) {
      const w = Math.max(1, Math.round((1 - Math.abs(k / length - 0.4) * 1.5) * size * 0.2));
      art.rect(x + Math.cos(angle) * k, y + Math.sin(angle) * k * 0.8, w, 1, color);
    }
  }
}

/** Panda que mastica sin apuro. @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} t */
function panda(ctx, x, y, t) {
  const chew = Math.sin(t * 5) > 0 ? 1 : 0;
  const blob = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {string} */ c) => {
    ctx.fillStyle = c;
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2));
      ctx.fillRect(x + cx - half, y + cy + dy, half * 2 + 1, 1);
    }
  };
  blob(0, -8, 10, 8, '#d9dfd2');
  blob(-1, -9, 8, 7, '#fbfdf2');
  blob(-7, -2, 4, 3, '#26303a');
  blob(7, -2, 4, 3, '#1c252f');
  blob(0, -13, 9, 3, '#26303a');
  blob(-7, -27, 3, 3, '#26303a');
  blob(7, -27, 3, 3, '#1c252f');
  blob(0, -20, 9, 7, '#d9dfd2');
  blob(-1, -21, 8, 6, '#fbfdf2');
  blob(-4, -20, 2, 2, '#26303a');
  blob(4, -20, 2, 2, '#26303a');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 4, y - 21, 1, 1);
  ctx.fillRect(x + 4, y - 21, 1, 1);
  ctx.fillStyle = '#26303a';
  ctx.fillRect(x - 1, y - 17, 3, 1);
  ctx.fillRect(x - 1, y - 15 + chew, 3, 1);
  ctx.fillStyle = '#5f9f52'; // su merienda
  for (let k = 0; k < 13; k++) ctx.fillRect(x + 3 + k, y - 15 - Math.round(k * 0.7) + chew, 1, 2);
  ctx.fillStyle = '#c8ec84';
  ctx.fillRect(x + 13, y - 26 + chew, 4, 1);
  ctx.fillRect(x + 15, y - 22 + chew, 4, 1);
  blob(9, -12, 3, 2, '#1c252f');
}

/** @param {number} width @param {number} height */
export function createBamboo(width, height) {
  const rng = createRng(515);
  const shore = Math.round(height * 0.62);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);
  const light = { x: width * 0.6, y: shore * 0.55 };

  art.fill((x, y) => {
    const d = Math.hypot((x - light.x) / width, (y - light.y) / shore);
    return blend(gradient(AIR, y / shore), [255, 252, 205], clamp(0.95 - d * 1.7) * 0.85);
  });

  for (const [haze, count, w, ground] of [[0.95, 26, 2, 0.8], [0.74, 18, 3, 0.86], [0.5, 12, 4.4, 0.92]]) {
    for (let i = 0; i < count * (width / 290); i++) cane(art, rng() * width, Math.max(1, Math.round(w * s)), shore * ground + rng() * 12, haze, rng);
    for (let i = 0; i < count * 2.4 * (width / 290); i++) sprig(art, rng() * width, rng() ** 1.5 * shore * 0.62, (5 + w * 1.6) * s, haze, rng);
    const earth = blend(rgb('#5c9560'), rgb('#cfe39a'), haze);
    for (let x = 0; x < width; x++) {
      const top = shore * ground + noise(x / 22, haze * 9, 4) * 11 * s;
      for (let y = top; y < shore; y++) art.dot(x, y, blend(earth, rgb('#2c6450'), clamp((y - top) / (shore - top + 1)) * (1.05 - haze)));
    }
  }

  // Haces de luz
  art.fill((x, y) => {
    const i = (y * width + x) * 3;
    const slant = x + y * 0.55;
    const beam = smooth(0.56, 0.78, noise(slant / (25 * s), 3, 12)) * (1 - y / (shore * 1.05));
    return blend([art.data[i], art.data[i + 1], art.data[i + 2]], [255, 252, 200], clamp(beam) * 0.42);
  }, 0, shore);

  // Rocas con musgo, arbustos y faroles
  for (const [x, dy, rx, ry] of [[0.44, 4, 17, 10], [0.52, 1, 11, 7], [0.36, 1, 8, 5]]) {
    art.ball(width * x, shore - dy * s, rx * s, ry * s, ['#cfd8b8', '#8f9f8c', '#52665f', '#2a4442'].map(rgb));
    foliage(art, width * x - 2, shore - (dy + ry * 0.75) * s, rx * 0.75 * s, ry * 0.32 * s, MOSS, rng, 1.6);
  }
  for (let n = 0; n < 15 * (width / 290); n++) {
    const x = rng() * width;
    if (Math.abs(x - width * 0.52) < 44 * s) continue;
    foliage(art, x, shore - (3 + rng() * 9) * s, (11 + rng() * 14) * s, (4 + rng() * 4) * s, MOSS, rng, 1.9);
  }
  stoneLantern(art, Math.round(width * 0.29), Math.round(shore - 7 * s), 1);
  stoneLantern(art, Math.round(width * 0.8), Math.round(shore - 5 * s), Math.max(1, Math.round(1.5 * s)));

  // Primer plano
  for (const [x, w] of [[0.03, 13], [0.13, 9], [0.93, 15]]) cane(art, width * x, Math.round(w * s), shore + 4, 0, rng);
  for (let i = 0; i < 16; i++) sprig(art, rng() < 0.5 ? rng() * width * 0.3 : width - rng() * width * 0.28, rng() * shore * 0.5, 17 * s, 0, rng);
  foliage(art, width * 0.05, shore - 2, 26 * s, 9 * s, MOSS, rng, 2.1);
  foliage(art, width * 0.97, shore - 2, 24 * s, 10 * s, MOSS, rng, 2.1);

  const still = art.toCanvas();
  const water = new Water(width, height, shore, { far: 'rgba(120,170,110,.18)', near: 'rgba(9,46,50,.82)', glint: '#f4ffd0', calm: 1.1, clarity: 0.9 });
  const banks = [mistBank(width * 2, Math.round(40 * s), '#e9f5c0', 41, 0.6), mistBank(width * 2, Math.round(24 * s), '#d3ecb4', 47, 0.65)];
  const flies = Array.from({ length: Math.round(width / 9) }, () => ({ x: rng() * width, y: shore * (0.3 + rng() * 0.8), a: rng() * 9, b: rng() * 9, r: 7 + rng() * 17 }));
  const leaves = Array.from({ length: Math.round(width / 16) }, () => ({ x: rng() * width, y: rng() * height, fall: 6 + rng() * 9, sway: rng() * 9 }));
  const pads = Array.from({ length: Math.round(width / 22) }, () => ({ x: rng() * width, y: shore + (height - shore) * (0.2 + rng() * 0.75), bloom: rng() < 0.5 }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t @param {boolean} showWater */
    draw(ctx, t, showWater) {
      ctx.drawImage(still, 0, 0);
      drift(ctx, banks[0], shore * 0.6, t * 2, 0.75);
      drift(ctx, banks[1], shore * 0.87, -t * 3, 0.8);
      if (showWater) {
        water.draw(ctx, t);
        for (const { x, y, bloom } of pads) lily(ctx, x, y, 0.7 + ((y - shore) / (height - shore)) * 1.5, bloom);
        for (let i = 0; i < 4; i++) {
          const phase = t / 4.5 + i * 0.25;
          const seed = Math.floor(phase) + i * 9;
          ripple(ctx, ((seed * 47) % 100) / 100 * width, shore + (0.15 + ((seed * 29) % 75) / 100) * (height - shore), (phase % 1) * 1.8, '#eaffd0');
        }
      }
      panda(ctx, Math.round(width * 0.56), Math.round(shore - 1), t);
      for (const { x, y, fall, sway } of leaves) {
        const ly = (y + t * fall) % (height + 8) - 4;
        const turn = Math.sin(t * 2 + sway * 2);
        ctx.fillStyle = turn > 0 ? '#d6ee8c' : '#6fae56';
        ctx.fillRect(Math.round(x + Math.sin(t * 0.8 + sway) * 14), Math.round(ly), turn > 0.3 ? 4 : 2, 1);
      }
      for (const f of flies) {
        const glow = Math.sin(t * 1.4 + f.a * 3) * 0.5 + 0.5;
        if (glow < 0.15) continue;
        const x = Math.round(f.x + Math.sin(t * 0.5 + f.a) * f.r);
        const y = Math.round(f.y + Math.sin(t * 0.7 + f.b) * f.r * 0.6);
        ctx.fillStyle = '#ffe97a';
        ctx.globalAlpha = glow * 0.22;
        ctx.fillRect(x - 3, y - 2, 7, 5);
        ctx.fillRect(x - 2, y - 3, 5, 7);
        ctx.globalAlpha = glow;
        ctx.fillStyle = '#fffbd0';
        ctx.fillRect(x, y, 1, 1);
        ctx.globalAlpha = 1;
      }
    },
  };
}
