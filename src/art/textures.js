/** Materiales del tablero: madera, papel, cuerda y luz. Se publican como variables CSS. */
import { createRng } from '../core/rng.js';
import { BRASS } from './palette.js';
import { dithered, Pixels } from './pixels.js';

/** Tablas horizontales con vetas, uniones y clavos. @param {string[]} ramp de clara a oscura @param {number} width @param {number} plank alto de cada tabla @param {number} rows */
function planks(ramp, width, plank, rows) {
  const rng = createRng(77);
  const art = new Pixels(width, plank * rows);
  for (let row = 0; row < rows; row++) {
    const top = row * plank;
    const base = 0.42 + rng() * 0.22;
    for (let y = 0; y < plank; y++) {
      const grain = rng() < 0.3 ? 0.13 : 0;
      for (let x = 0; x < width; x++) {
        const wave = Math.sin((x / width) * Math.PI * 2 + row * 2 + y * 0.6) * 0.06;
        art.set(x, top + y, y === 0 ? ramp[0] : y === plank - 1 ? ramp[ramp.length - 1] : dithered(ramp, base + grain + wave, x, y, 0.35));
      }
    }
    const seam = Math.floor(((row * 0.41) % 1) * width);
    art.rect(seam, top, 1, plank, ramp[ramp.length - 1]).rect((seam + 1) % width, top + 1, 1, plank - 2, ramp[0]);
    for (const dx of [3, width - 3]) art.set((seam + dx) % width, top + (plank >> 1), ramp[ramp.length - 1]).set((seam + dx) % width, top + (plank >> 1) - 1, ramp[0]);
    for (let i = 0; i < 3; i++) { // vetas
      const start = Math.floor(rng() * width);
      const y = top + 2 + Math.floor(rng() * (plank - 4));
      for (let x = start; x < start + 6 + rng() * 14; x++) art.set(x % width, y, ramp[Math.min(ramp.length - 1, 2)]);
    }
  }
  return art;
}

/** Papel con fibras y pequeñas manchas. */
function paper() {
  const rng = createRng(5);
  const art = new Pixels(48, 48);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) art.set(x, y, dithered(['#fbeecb', '#f1deb2', '#e6cf9f'], 0.34 + rng() * 0.12, x, y, 0.6));
  for (let i = 0; i < 22; i++) art.rect(Math.floor(rng() * 48), Math.floor(rng() * 48), 1 + Math.floor(rng() * 3), 1, '#dcc493');
  return art;
}

/** Tramo de cuerda que cuelga entre dos faroles. */
function rope() {
  const art = new Pixels(29, 7);
  for (let x = 0; x < 29; x++) {
    const y = Math.round(4 * (1 - ((x - 14) / 14) ** 2));
    art.set(x, y, x % 3 ? BRASS[2] : BRASS[1]).set(x, y + 1, BRASS[3]);
  }
  return art;
}

/** Rayos de luz en dos tonos, para el farol recién destapado. */
function halo() {
  const size = 48;
  const art = new Pixels(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - size / 2;
      const dy = y + 0.5 - size / 2;
      const distance = Math.hypot(dx, dy) / (size / 2);
      const ray = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 16) % 2;
      if (distance > 1 || (!ray && distance > 0.62)) continue;
      const alpha = Math.round((1 - distance) * (ray ? 5 : 3)) * 36;
      if (alpha > 0) art.set(x, y, `#ffe28a${alpha.toString(16).padStart(2, '0')}`);
    }
  }
  return art;
}

/** Tachado a mano: tres trazos distintos para que la libreta no parezca impresa. @param {number} seed */
function scribble(seed) {
  const rng = createRng(seed);
  const art = new Pixels(14, 13);
  let y = 10 + rng() * 1.5;
  for (let x = 1; x < 13; x++) {
    art.rect(x, Math.round(y), 1, 2, '#3b1d33d0');
    if (rng() < 0.4) art.set(x, Math.round(y) - 1, '#5a3350');
    y -= 0.62 + rng() * 0.34;
  }
  return art;
}

export function installTextures() {
  const root = document.documentElement.style;
  const publish = (/** @type {string} */ name, /** @type {Pixels} */ art) => root.setProperty(`--tex-${name}`, `url(${art.toURL(3)})`);
  publish('deck', planks(['#5a4048', '#46323c', '#3a2932', '#22171f'], 96, 13, 4));
  publish('slat', planks(['#2f6470', '#1d4b58', '#163d4a', '#0d2935'], 80, 12, 3));
  publish('beam', planks(['#ffd98a', '#d9983f', '#a8692f', '#5b3323'], 64, 8, 1));
  publish('paper', paper());
  publish('rope', rope());
  publish('halo', halo());
  [11, 23, 42].forEach((seed, i) => publish(`mark${i}`, scribble(seed)));
}
