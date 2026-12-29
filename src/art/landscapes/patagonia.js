/** Torres al amanecer: granito encendido, lengas rojas, lupinos, flamencos y un cóndor que planea. */
import { createRng } from '../../core/rng.js';
import { blend, clamp, conifer, fbm, figure, foliage, gradient, mistBank, mountain, noise, Painting, place, rampOf, rgb, ridge, smooth, stopsOf } from '../painting.js';
import { drift, ripple, Water } from './water.js';

const SKY = stopsOf([[0, '#2f4f86'], [0.3, '#6f86bb'], [0.55, '#c3a2c0'], [0.78, '#f8b69c'], [1, '#ffe2b4']]);
const LENGA = rampOf('#ffb45a', '#e8683c', '#a83a3c', '#542a44');
const GRASS = rampOf('#d8c26a', '#93994e', '#4c6a4c', '#24433f');

/** Torres de roca: cada una con su ancho, alto y hombro. @param {number} width @param {number} shore */
function towers(width, shore) {
  const spires = [[0.3, 0.075, 0.46], [0.4, 0.062, 0.56], [0.505, 0.07, 0.5], [0.62, 0.05, 0.31], [0.2, 0.08, 0.27]];
  return Float32Array.from({ length: width }, (_, x) => {
    const u = x / width;
    let rise = 0.2 + 0.12 * Math.sin(u * 4.4 + 0.4) + (fbm(u * 9, 2, 6) - 0.5) * 0.12;
    for (const [at, half, tall] of spires) {
      const d = Math.abs(u - at) / half;
      const jag = (noise(x / 2.3, at * 90, 3) - 0.5) * 0.03;
      if (d < 1.5) rise = Math.max(rise, tall * (d < 0.62 ? 1 - d * 0.16 : 1 - 0.1 - (d - 0.62) * 0.8) + jag);
    }
    return shore * (1 - rise * 1.28);
  });
}

/** @param {boolean} feeding */
const flamingo = (feeding) => figure(26, 34, (art) => {
  const [pink, leg, beak] = [rampOf('#ffe0dc', '#ff9fa6', '#e8637e', '#a03a62'), rampOf('#f58a9a', '#b04a68'), rgb('#2a1c34')];
  art.limb(12, 20, 12, 33, 0.7, 0.6, leg);
  art.limb(14, 20, 15, 26, 0.7, 0.6, leg);
  art.limb(15, 26, 13, 33, 0.6, 0.6, leg);
  art.ball(12, 17, 7, 4.4, pink);
  art.limb(8, 16, 3, 19, 2.6, 1, pink);
  if (feeding) {
    art.limb(17, 15, 21, 17, 1.6, 1.3, pink); art.limb(21, 17, 21, 27, 1.3, 1.1, pink); art.ball(21, 28, 2, 1.8, pink); art.rect(20, 30, 2, 2, beak);
  } else {
    art.limb(17, 15, 20, 10, 1.7, 1.3, pink); art.limb(20, 10, 17, 5, 1.3, 1.2, pink); art.limb(17, 5, 20, 3, 1.2, 1.2, pink); art.ball(21, 3.5, 2.2, 1.9, pink); art.rect(23, 4, 2, 2, rgb('#ffe9c8')); art.rect(24, 5, 1, 2, beak); art.dot(21, 3, beak);
  }
});

/** @param {number} wing −1 a 1 */
const condor = (wing) => figure(58, 24, (art) => {
  const [black, white] = [rampOf('#5a5f78', '#2a2c40', '#12131f'), rampOf('#ffffff', '#c9c4d6')];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 25; k++) {
      const y = 11 - Math.sin(k / 16) * 5 * wing - k * 0.08;
      const deep = 5.5 - k * 0.1;
      for (let j = 0; j < deep; j++) if (k < 20 || j % 2 === 0) art.dot(29 + side * (k + 2), y + j, j < 1.6 && k < 18 ? white[k > 12 ? 1 : 0] : black[j < 3 ? 1 : 2]);
    }
  }
  art.ball(29, 13, 3, 5.5, black);
  art.rect(27, 8, 5, 1, white[0]);
  art.ball(29, 6.5, 1.6, 1.8, rampOf('#f0a08a', '#a8505a'));
});

/** Zorro culpeo sentado. */
const fox = () => figure(30, 32, (art) => {
  const [fur, cream, dark] = [rampOf('#ffc27a', '#d8803f', '#8f4a34', '#4a2834'), rampOf('#fff4de', '#e0c0a0'), rgb('#2a1a26')];
  art.limb(8, 27, 2, 21, 4, 2.4, fur);
  art.ball(2.5, 19.5, 2.4, 2.4, rampOf('#5a4048', dark.length ? '#2a1a26' : '#2a1a26'));
  art.ball(13, 23, 6.5, 8, fur);
  art.limb(17, 19, 18, 30, 2.2, 1.4, fur);
  art.ball(17.5, 19, 2.4, 5, cream);
  art.limb(14, 27, 14, 30, 2.4, 1.5, fur);
  art.ball(18, 10.5, 5.6, 4.8, fur);
  art.polygon([[13, 8], [13, 1], [17, 6]], () => fur[1]);
  art.polygon([[19, 6], [23, 1], [23, 8]], () => fur[1]);
  art.dot(14, 5, dark); art.dot(22, 5, dark);
  art.ball(22, 12.5, 3.4, 2.2, cream);
  art.rect(25, 11, 2, 1, dark); art.rect(20, 9, 1, 2, dark); art.rect(16, 9, 1, 2, dark);
});

/** @param {number} width @param {number} height */
export function createPatagonia(width, height) {
  const rng = createRng(5151);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);

  art.fill((x, y) => {
    const v = y / shore;
    const lens = smooth(0.52, 0.72, fbm(x / 92, y / 9, 14, 4)) * (1 - v) * 1.5; // nubes lenticulares
    return blend(gradient(SKY, v), [255, 196, 184], clamp(lens) * 0.75);
  });
  art.glow(width * 0.82, shore * 0.7, 170 * s, [255, 180, 120], 0.5);

  mountain(art, ridge(width, { base: shore * 0.98, height: shore * 0.36, scale: 58 * s, seed: 8 }), shore, { lit: '#c09ab4', dark: '#7478a8', mist: '#f3b8a4', fog: 0.95, seed: 4, snow: '#ffe8e4', snowLine: 22 * s });
  const peaks = towers(width, shore);
  for (let x = 0; x < width; x++) {
    const slope = (peaks[Math.min(width - 1, x + 3)] - peaks[Math.max(0, x - 3)]) / 9;
    for (let y = Math.floor(peaks[x]); y < shore; y++) {
      const depth = (y - peaks[x]) / shore;
      const crack = noise(x / 1.9, y / 17, 31) * 0.55 + noise(x / 6, y / 30, 7) * 0.45;
      const facing = clamp(0.52 - slope * 0.55 + (crack - 0.5) * 1.2);
      const granite = blend(rgb('#5a4d7c'), rgb('#ffb58c'), facing);
      const strata = y > shore * (0.6 + Math.sin(x / 40) * 0.04) ? 0.4 : 0;
      let color = blend(granite, rgb('#4a4a74'), clamp(depth * 1.3) * 0.6 + strata * 0.4);
      const ice = smooth(0.5, 0.62, fbm(x / 20, y / 9, 44, 3)) * smooth(shore * 0.5, shore * 0.64, y) * (1 - smooth(shore * 0.74, shore * 0.84, y));
      color = blend(color, facing > 0.5 ? [255, 236, 232] : [176, 186, 222], ice);
      art.dot(x, y, blend(color, rgb('#e6b0a8'), smooth(shore * 0.66, shore, y) * 0.8));
    }
  }

  // Bosque de lengas en otoño
  for (const [k, back] of [[0.86, 0.45], [0.93, 0.15]]) {
    const hill = ridge(width, { base: shore * 1.01, height: shore * (1 - k) * 1.5, scale: 50 * s, seed: Math.round(k * 100) });
    for (let x = 0; x < width; x++) for (let y = Math.floor(hill[x]); y < shore; y++) art.dot(x, y, blend(rgb('#6a4a4c'), rgb('#e6b0a8'), back));
    for (let n = 0; n < width / 3; n++) {
      const x = rng() * width;
      const y = hill[Math.floor(x)] + rng() * 13 * s;
      const size = (4 + rng() * 4) * (back > 0.3 ? 0.8 : 1.3) * s;
      if (rng() < 0.2) conifer(art, x, y, size * 3, rampOf('#5a8a6c', '#2e5c54', '#1c3c44').map((c) => blend(c, rgb('#e6b0a8'), back)), rng);
      else foliage(art, x, y - size * 0.5, size, size * 0.8, LENGA.map((c) => blend(c, rgb('#e6b0a8'), back)), rng, 1.6, 1);
    }
  }

  // Orilla con coirón y lupinos
  const bank = (/** @type {number} */ x) => shore + 2 - (Math.max(0, 0.3 - x / width) * 70 + Math.max(0, x / width - 0.76) * 60 + noise(x / 9, 4, 4) * 3) * s;
  for (let x = 0; x < width; x++) for (let y = Math.floor(bank(x)); y < shore + 2; y++) art.dot(x, y, blend(GRASS[1], GRASS[3], clamp((y - bank(x)) / 12)));
  for (let i = 0; i < width * 1.4; i++) {
    const x = rng() * width;
    if (bank(x) > shore - 1) continue;
    const y = bank(x) + rng() * 8;
    const tall = (3 + rng() * 5) * s;
    for (let k = 0; k < tall; k++) art.dot(x + Math.sin(i) * k * 0.3, y - k, GRASS[k > tall * 0.6 ? 0 : 1]);
  }
  const LUPINS = [rampOf('#f2dcff', '#b98af0', '#6a48b8'), rampOf('#ffe0ee', '#f58ac0', '#a83c8c'), rampOf('#fff6e8', '#f4d0ea', '#a88ad0')];
  for (let i = 0; i < 34; i++) {
    const x = i % 2 ? rng() * width * 0.27 : width * (0.8 + rng() * 0.2);
    const base = bank(x) + rng() * 9;
    const tall = (12 + rng() * 15) * s;
    const color = LUPINS[i % 3];
    art.limb(x, base, x, base - tall * 0.4, 0.7, 0.5, GRASS);
    for (let k = 0; k < tall * 0.7; k++) {
      const half = (1 - k / (tall * 0.7)) * 2.6 * s + 0.4;
      for (let dx = -half; dx <= half; dx++) if ((k + Math.round(dx)) % 3) art.dot(x + dx, base - tall * 0.35 - k, color[dx < -0.5 ? 0 : dx < 1 ? 1 : 2]);
    }
  }

  const still = art.toCanvas();
  const water = new Water(width, height, shore, { far: 'rgba(120,196,206,.34)', near: 'rgba(16,82,108,.84)', glint: '#fff0dc', calm: 0.9, clarity: 0.9 });
  const banks = [mistBank(width * 2, Math.round(30 * s), '#ffd8c8', 81, 0.7), mistBank(width * 2, Math.round(18 * s), '#ffe6d6', 83, 0.7)];
  const birds = { feeding: flamingo(true), upright: flamingo(false), condor: [-0.7, -0.2, 0.5].map(condor), fox: fox() };
  const flock = Array.from({ length: 6 }, (_, i) => ({ x: width * (0.36 + i * 0.075 + rng() * 0.03), y: shore + (5 + rng() * 22) * s, phase: rng() * 9, flip: rng() < 0.4 }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t @param {boolean} showWater */
    draw(ctx, t, showWater) {
      ctx.drawImage(still, 0, 0);
      drift(ctx, banks[0], shore * 0.64, t * 2, 0.75);
      const a = t * 0.13;
      const beat = Math.sin(t * 0.7) > 0.8 ? 1 + Math.round(Math.sin(t * 7)) : 1;
      place(ctx, birds.condor[beat], width * (0.55 + Math.cos(a) * 0.32), shore * (0.24 + Math.sin(a * 1.7) * 0.07), Math.sin(a) > 0);
      place(ctx, birds.condor[1], width * (0.4 - Math.cos(a * 0.8 + 2) * 0.3), shore * (0.17 + Math.sin(a) * 0.04));
      drift(ctx, banks[1], shore - 14 * s, -t * 3, 0.75);
      place(ctx, birds.fox, width * 0.19, bank(width * 0.19) + 5);
      if (!showWater) return;
      water.draw(ctx, t);
      for (const { x, y, phase, flip } of flock) {
        const pose = Math.sin(t * 0.35 + phase) > 0 ? birds.feeding : birds.upright;
        ripple(ctx, x, y, (t * 0.25 + phase) % 1, '#fff4e6');
        ctx.globalAlpha = 0.25; // reflejo
        ctx.fillStyle = '#ff9fb0';
        for (let k = 0; k < 9; k++) ctx.fillRect(Math.round(x - 4 + Math.sin(t * 2 + k) * 1.5), Math.round(y + 2 + k * 2), 8, 1);
        ctx.globalAlpha = 1;
        place(ctx, pose, x, y, flip);
      }
    },
  };
}
