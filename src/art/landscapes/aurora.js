/** Noche polar: auroras sobre la nieve, un lago helado y una cabaña que espera. */
import { createRng } from '../../core/rng.js';
import { reindeer } from '../fauna/garden.js';
import { blend, conifer, gradient, mistBank, mountain, noise, Painting, place, rgb, ridge, stopsOf } from '../painting.js';
import { context, createCanvas } from '../pixels.js';
import { drift, Water } from './water.js';

const SKY = stopsOf([[0, '#050b22'], [0.35, '#0c1f45'], [0.65, '#1d4467'], [0.88, '#3c7486'], [1, '#78a8a8']]);
const PINE = ['#5b8190', '#24485e', '#0f2740'].map(rgb);
const SNOW = rgb('#e6f2ff');

/** @param {Painting} art @param {number} x @param {number} y @param {number} s */
function cabin(art, x, y, s) {
  const [log, logDark, snow, shade, fire, chimney] = ['#8a5a48', '#4a2f3a', '#eaf5ff', '#8fb0d0', '#ffcf6a', '#5a4a55'].map(rgb);
  const w = Math.round(19 * s);
  const tall = Math.round(13 * s);
  for (let dy = 0; dy < tall; dy++) for (let dx = -w; dx <= w; dx++) art.dot(x + dx, y - dy, dy % 3 === 0 ? logDark : blend(log, logDark, dx > w * 0.4 ? 0.6 : 0.1));
  for (const dx of [-0.62, 0.42]) {
    const wx = x + Math.round(w * dx);
    const ws = Math.round(5 * s);
    art.rect(wx - 1, y - tall + 3, ws + 2, ws + 2, logDark);
    art.rect(wx, y - tall + 4, ws, ws, fire);
    art.rect(wx + (ws >> 1), y - tall + 4, 1, ws, logDark);
    art.glow(wx + ws / 2, y - tall + 6, 27 * s, rgb('#ffa040'), 0.5);
  }
  art.rect(x - 3 * s, y - 9 * s, Math.round(5 * s), Math.round(9 * s), logDark);
  art.rect(x + w * 0.45, y - tall - 15 * s, Math.round(5 * s), Math.round(12 * s), chimney);
  art.rect(x + w * 0.45 - 1, y - tall - 17 * s, Math.round(5 * s) + 2, 2, snow);
  for (let r = 0; r < 13 * s; r++) {
    const reach = w + 5 * s - r * 1.75;
    for (let dx = -reach; dx <= reach; dx++) art.dot(x + dx, y - tall - r, r < 2 ? shade : blend(snow, shade, dx > reach * 0.25 ? 0.7 : 0.05));
  }
}

/** @param {number} width @param {number} height */
export function createAurora(width, height) {
  const rng = createRng(909);
  const shore = Math.round(height * 0.61);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);

  art.fill((x, y) => gradient(SKY, y / shore));
  for (let i = 0; i < width * 1.3; i++) art.dot(rng() * width, rng() * shore * 0.72, blend([190, 220, 255], [255, 236, 210], rng()), 0.2 + rng() ** 2 * 0.8);
  const sky = art.toCanvas(); // la aurora se dibuja entre el cielo y los cerros
  const bare = art.data.slice();

  for (const layer of [
    { base: 0.98, height: 0.47, scale: 62, seed: 3, lit: '#7da0c4', dark: '#2c4a78', mist: '#5f93a4', fog: 0.8, snow: '#eef7ff', snowLine: 62 * s },
    { base: 1, height: 0.33, scale: 50, seed: 29, lit: '#6b90b8', dark: '#1e3a66', mist: '#6ba0ac', fog: 0.7, snow: '#dcecff', snowLine: 44 * s },
  ]) {
    const profile = ridge(width, { ...layer, base: shore * layer.base, height: shore * layer.height, scale: layer.scale * s, sharp: 0.7 });
    mountain(art, profile, shore, layer);
  }
  /** @type {number[]} */
  const bank = Array.from({ length: width }, (_, x) => shore - (15 + noise(x / 44, 1, 6) * 20 + Math.max(0, 0.34 - Math.abs(x / width - 0.72)) * 34) * s);
  for (let n = 0; n < width / 2.6; n++) {
    const x = Math.floor(rng() * width);
    if (Math.abs(x / width - 0.72) < 0.14) continue;
    conifer(art, x, bank[x] + 3, (13 + rng() * 21) * s, PINE, rng, rng() < 0.8 ? SNOW : null);
  }
  for (let x = 0; x < width; x++) for (let y = Math.floor(bank[x]); y < shore; y++) art.dot(x, y, blend(blend(SNOW, rgb('#6f93c4'), (y - bank[x]) / (shore - bank[x])), rgb('#4a6ea6'), noise(x / 12, y / 4, 8) * 0.5));
  cabin(art, Math.round(width * 0.72), Math.round(shore - 19 * s), s);
  for (let n = 0; n < 7; n++) conifer(art, (n < 4 ? rng() * 0.17 : 0.9 + rng() * 0.1) * width, shore - 1, (44 + rng() * 36) * s, PINE.map((c) => blend(c, [6, 16, 34], 0.3)), rng, SNOW);

  const painted = art.toCanvas();
  const deer = [reindeer(false), reindeer(true)];
  // Recorta el cielo de la pintura para poder intercalar la aurora
  const land = createCanvas(width, height);
  const skyline = skylineOf(art, bare, width, shore);
  const landCtx = context(land);
  for (let x = 0; x < width; x++) landCtx.drawImage(painted, x, skyline[x], 1, height - skyline[x], x, skyline[x], 1, height - skyline[x]);

  const curtain = createCanvas(Math.ceil(width / 2), Math.ceil(shore / 2.6));
  const curtainCtx = context(curtain);
  const image = curtainCtx.createImageData(curtain.width, curtain.height);
  const water = new Water(width, height, shore, { far: 'rgba(90,150,170,.25)', near: 'rgba(6,20,48,.74)', glint: '#d8fff0', calm: 0.25, clarity: 0.86 });
  const banks = [mistBank(width * 2, Math.round(28 * s), '#a9d4d8', 61, 0.6), mistBank(width * 2, Math.round(20 * s), '#c5e2ea', 66, 0.6)];
  const flakes = Array.from({ length: Math.round(width / 3) }, () => ({ x: rng() * width, y: rng() * height, fall: 6 + rng() * 15, sway: rng() * 9, big: rng() < 0.22 }));
  const cracks = Array.from({ length: 17 }, () => ({ x: rng() * width, y: shore + (height - shore) * (0.08 + rng() * 0.9), length: 12 + rng() * 34, tilt: (rng() - 0.5) * 0.5 }));

  /** @param {number} t */
  const paintCurtain = (t) => {
    const { width: w, height: h, data } = image;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const fold = Math.sin(u * 5 + t * 0.16) * 0.5 + Math.sin(u * 11 - t * 0.23) * 0.24 + Math.sin(u * 23 + t * 0.37) * 0.1;
      const hem = h * (0.62 + fold * 0.24);
      const strength = 0.45 + 0.55 * Math.sin(u * 7 - t * 0.31 + Math.sin(u * 3 + t * 0.12) * 2);
      const rays = 0.68 + 0.42 * noise(x / 1.7 + t * 0.6, t * 0.25, 5);
      for (let y = 0; y < h; y++) {
        const above = (hem - y) / (h * 0.66);
        const power = above < 0 ? Math.max(0, 1 + above * 9) : Math.max(0, 1 - above) ** 1.35;
        const alpha = Math.max(0, power * strength * rays) * Math.min(1, y / (h * 0.3));
        const o = (y * w + x) * 4;
        const violet = Math.min(1, Math.max(0, above * 1.25));
        data[o] = 70 + violet * 130;
        data[o + 1] = 255 - violet * 150;
        data[o + 2] = 170 + violet * 70;
        data[o + 3] = alpha * 235;
      }
    }
    curtainCtx.putImageData(image, 0, 0);
  };

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t */
    draw(ctx, t) {
      ctx.drawImage(sky, 0, 0);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < width / 9; i++) if (Math.sin(t * 1.7 + i * 2.3) > 0.7) ctx.fillRect((i * 83) % width, (i * 47) % Math.round(shore * 0.55), 1, 1);
      paintCurtain(t);
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(curtain, 0, shore * 0.03, width, shore * 0.8);
      ctx.globalAlpha = 0.55; // segunda cortina, más atrás y a contramano
      ctx.scale(-1, 1);
      ctx.drawImage(curtain, -width, -shore * 0.1, width, shore * 0.72);
      ctx.scale(-1, 1);
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(land, 0, 0);
      const chimney = { x: width * 0.72 + 19 * s * 0.45 + 2, y: shore - 53 * s };
      for (let i = 0; i < 9; i++) {
        const age = (t * 0.16 + i / 9) % 1;
        ctx.globalAlpha = 0.5 * (1 - age);
        ctx.fillStyle = '#cfe0ea';
        const size = 2 + Math.floor(age * 5);
        ctx.fillRect(Math.round(chimney.x + Math.sin(age * 5 + t * 0.3) * 4 + age * 9), Math.round(chimney.y - age * 38 * s), size, size);
      }
      ctx.globalAlpha = 1;
      drift(ctx, banks[0], shore * 0.72, t * 2, 0.7);
      place(ctx, deer[Math.sin(t * 0.27) > 0.3 ? 1 : 0], width * 0.3, shore - 2 * s);
      place(ctx, deer[Math.sin(t * 0.21 + 2) > 0 ? 1 : 0], width * 0.49, shore + 1, true);
      drift(ctx, banks[1], shore - 13 * s, -t * 2.8, 0.75);
      water.draw(ctx, t);
      ctx.fillStyle = '#cfeaf5';
      for (const { x, y, length, tilt } of cracks) {
        ctx.globalAlpha = 0.22;
        for (let k = 0; k < length; k++) ctx.fillRect(Math.round(x + k), Math.round(y + k * tilt + noise(k / 5, y, 2) * 4), 1, 1);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      for (const { x, y, fall, sway, big } of flakes) {
        ctx.globalAlpha = big ? 0.95 : 0.6;
        ctx.fillRect(Math.round((x + Math.sin(t * 0.6 + sway) * 11 + t * 3) % width), Math.round((y + t * fall) % height), big ? 2 : 1, big ? 2 : 1);
      }
      ctx.globalAlpha = 1;
    },
  };
}

/** Primera fila que no es cielo, por columna. @param {Painting} art @param {Float32Array} bare el cielo solo @param {number} width @param {number} shore */
function skylineOf(art, bare, width, shore) {
  return Array.from({ length: width }, (_, x) => {
    let edge = shore;
    for (let y = 0; y < shore; y++) {
      const i = (y * width + x) * 3;
      if (Math.abs(art.data[i] - bare[i]) + Math.abs(art.data[i + 1] - bare[i + 1]) + Math.abs(art.data[i + 2] - bare[i + 2]) > 3) { edge = y; break; }
    }
    return edge;
  });
}
