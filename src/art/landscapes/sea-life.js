/** Habitantes del mar que comparten los paisajes submarinos. */
import { blend, clamp, figure, rampOf, rgb, tone } from '../painting.js';

/** @typedef {import('../painting.js').Color} Color */

/** Pez en dos poses de aleteo. @param {number} length @param {Color[]} ramp @param {{ stripes?: string, fin?: string, tall?: number }} [look] */
export function fish(length, ramp, { stripes, fin, tall = 0.5 } = {}) {
  const h = length * tall;
  return [-1, 1].map((beat) => figure(length + 2, h + 6, (art) => {
    const cy = h / 2 + 3;
    const finTone = fin ? rgb(fin) : ramp[1];
    for (let k = 0; k < length * 0.26; k++) {
      const half = 1 + k * tall * 1.1;
      for (let j = -half; j <= half; j++) art.dot(length * 0.28 - k, cy + j + (beat * k) / 5, Math.abs(j) > half - 1 ? ramp[ramp.length - 1] : finTone);
    }
    for (let k = 0; k < length * 0.34; k++) art.rect(length * 0.42 + k, cy - h * 0.62 + k * 0.12, 1, h * 0.3, finTone);
    art.ball(length * 0.6, cy, length * 0.38, h / 2, ramp);
    if (stripes) for (const at of [0.44, 0.64, 0.8]) for (let y = 0; y < art.height; y++) for (let w = 0; w < Math.max(1, length * 0.07); w++) {
      const x = Math.round(length * at + w);
      if (((x + 0.5 - length * 0.6) / (length * 0.38)) ** 2 + ((y + 0.5 - cy) / (h / 2)) ** 2 < 1) art.dot(x, y, rgb(stripes));
    }
    art.rect(length * 0.82, cy - h * 0.16, Math.max(1, length / 14), Math.max(1, length / 14), rgb('#141826'));
  }));
}

/** Tortuga: aletas en cuatro poses. */
export const turtle = () => [0, 1, 2, 1].map((pose) => figure(74, 50, (art) => {
  const [skin, shell] = [rampOf('#d8eea0', '#8fb86a', '#4c7f5c', '#23504c'), rampOf('#f0c07a', '#b87a48', '#74483c', '#3e2c34')];
  const lift = [-15, -3, 11][pose];
  art.limb(46, 26, 34, 24 - lift * 1.1, 4.5, 2, skin.slice(1));
  art.limb(16, 28, 6, 33 + lift * 0.3, 3.4, 1.6, skin);
  art.ball(33, 24, 23, 12, shell);
  for (let y = 12; y < 37; y++) for (let x = 10; x < 57; x++) {
    const [nx, ny] = [(x - 33) / 23, (y - 24) / 12];
    if (nx * nx + ny * ny > 0.93) continue;
    if (Math.abs(((x + (y % 16 < 8 ? 5 : 0)) % 11) - 5) + Math.abs((y % 8) - 4) < 1.6 || y % 8 === 0) art.dot(x, y, shell[3], 0.55);
  }
  art.limb(14, 32, 52, 32, 2.6, 2.6, skin);
  art.limb(54, 25, 62, 21, 4, 4.4, skin);
  art.ball(65, 20, 5.6, 4.8, skin);
  art.rect(66, 18, 2, 2, rgb('#141826'));
  art.rect(66, 23, 5, 1, skin[3]);
  art.limb(49, 30, 40, 32 + lift, 5, 2.2, skin);
}));

/** Mantarraya vista desde abajo. */
export const manta = () => [-1, -0.3, 0.6, -0.3].map((flap) => figure(84, 46, (art) => {
  const ramp = rampOf('#8fd0e0', '#3f7fa8', '#225080', '#14305c');
  for (let k = -40; k <= 40; k++) {
    const u = Math.abs(k) / 40;
    const depth = 13 * (1 - u) ** 0.7;
    const y = 22 + flap * u * u * 15 - (1 - u) * 2;
    for (let j = -depth * 0.8; j < depth; j++) art.dot(42 + k, y + j, tone(ramp, 0.3 + (j / 13) * 0.4 + u * 0.25));
  }
  for (const side of [-1, 1]) art.limb(42 + side * 5, 13, 42 + side * 6, 7, 1.6, 1, ramp);
  art.limb(42, 34, 43, 45, 0.8, 0.6, ramp);
}));

/** Ballena jorobada. @param {number} k */
export const whale = (k) => figure(170 * k, 74 * k, (art) => {
  const [back, belly] = [rampOf('#86c4e4', '#3c78ac', '#1f4a82', '#122c5c'), rampOf('#eaf8ff', '#a8cfe8', '#5e94c4')];
  for (let x = 6 * k; x < 160 * k; x++) {
    const u = x / (160 * k);
    const half = (u < 0.7 ? 4 + 22 * Math.sin(Math.PI * 0.5 * (u / 0.7) ** 1.2) : 26 * Math.sqrt(1 - ((u - 0.7) / 0.315) ** 2 * 0.92)) * k * 0.86;
    const cy = (34 + (1 - u) ** 2 * 5) * k;
    for (let j = -half; j <= half; j++) {
      const v = j / half;
      const jaw = u > 0.55 ? 0.12 : 0.45 + (0.55 - u);
      const pleat = v > jaw && u > 0.42 && Math.round(j) % 3 === 0 ? 0.35 : 0;
      art.dot(x, cy + j, v > jaw ? tone(belly, 0.1 + (v - jaw) * 0.7 + pleat) : tone(back, 0.18 + (v + 1) * 0.42));
    }
  }
  art.limb(16 * k, 38 * k, 2 * k, 26 * k, 4 * k, 2 * k, back);
  art.limb(16 * k, 38 * k, 3 * k, 47 * k, 4 * k, 2 * k, back);
  art.limb(104 * k, 48 * k, 82 * k, 68 * k, 6 * k, 2.6 * k, back);
  art.polygon([[54 * k, 26 * k], [62 * k, 15 * k], [74 * k, 24 * k]], () => back[2]);
  art.rect(134 * k, 36 * k, 3 * k, 2 * k, rgb('#0c1836'));
});

/**
 * Medusa: campana que late y tentáculos que ondulan.
 * @param {CanvasRenderingContext2D} ctx @param {number} cx @param {number} cy @param {number} r @param {number} t @param {[string, string, string]} colors halo, campana, luz
 */
export function jellyfish(ctx, cx, cy, r, t, [halo, bell, light]) {
  const pulse = Math.sin(t * 1.7);
  const wide = r * (1 + pulse * 0.13);
  const tall = r * (0.86 - pulse * 0.12);
  const [x, y] = [Math.round(cx), Math.round(cy)];
  ctx.fillStyle = halo;
  for (const [k, alpha] of [[2.3, 0.05], [1.8, 0.06], [1.4, 0.09]]) {
    ctx.globalAlpha = alpha;
    for (let j = -r * k; j < r * k; j += 2) {
      const half = Math.sqrt((r * k) ** 2 - j * j);
      ctx.fillRect(Math.round(x - half), Math.round(y + j), Math.round(half * 2), 2);
    }
  }
  const strands = Math.max(5, Math.round(r * 0.7));
  for (let i = 0; i < strands; i++) {
    const u = (i / (strands - 1)) * 2 - 1;
    const long = r * (2 + Math.sin(i * 2.7) * 0.8);
    const inner = Math.abs(u) < 0.45;
    ctx.fillStyle = inner ? light : bell;
    for (let k = 0; k < long; k += 2) {
      ctx.globalAlpha = (inner ? 0.7 : 0.55) * (1 - k / long);
      ctx.fillRect(Math.round(x + u * wide * 0.82 + Math.sin(t * 1.5 - k * 0.14 + i) * (k / long) * 5), Math.round(y + k), inner ? 2 : 1, 2);
    }
  }
  for (let j = 0; j < tall; j++) {
    const v = j / tall;
    const half = Math.round(wide * Math.sqrt(1 - v * v));
    ctx.fillStyle = bell;
    ctx.globalAlpha = 0.5 + v * 0.25;
    ctx.fillRect(x - half, y - j, half * 2, 1);
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x - half, y - j, 1, 1);
    ctx.fillRect(x + half - 1, y - j, 1, 1);
    if (v > 0.35 && v < 0.75) ctx.fillRect(x - Math.round(half * 0.6), y - j, Math.max(1, Math.round(half * 0.28)), 1);
  }
  ctx.globalAlpha = 0.9;
  for (let i = -3; i <= 3; i++) ctx.fillRect(Math.round(x + (i / 3) * wide * 0.9), y + (i % 2 ? 1 : 0), 2, 1);
  ctx.globalAlpha = 1;
}

/** Haces de sol que entran desde la superficie. @param {CanvasRenderingContext2D} ctx @param {number} t @param {number} width @param {number} depth @param {string} color @param {number} power */
export function sunbeams(ctx, t, width, depth, color, power) {
  ctx.globalCompositeOperation = 'lighter';
  const fade = ctx.createLinearGradient(0, 0, 0, depth); // se apagan con la profundidad
  fade.addColorStop(0, color);
  fade.addColorStop(1, `${color}00`);
  ctx.fillStyle = fade;
  for (let i = 0; i < 7; i++) {
    const x = width * (0.02 + i * 0.16) + Math.sin(t * 0.13 + i * 2) * 14;
    const w = 7 + ((i * 13) % 17);
    ctx.globalAlpha = Math.max(0, power * 2.4 * (0.55 + Math.sin(t * 0.37 + i * 1.9) * 0.45));
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + w, 0);
    ctx.lineTo(x + w * 2.3 - depth * 0.3, depth);
    ctx.lineTo(x - w - depth * 0.3, depth);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/** Burbujas que suben por columnas. @param {CanvasRenderingContext2D} ctx @param {number} t @param {number} width @param {number} height @param {string} color */
export function bubbles(ctx, t, width, height, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 26; i++) {
    const vent = [0.14, 0.52, 0.88][i % 3] * width;
    const age = (t * (0.05 + (i % 5) * 0.012) + i * 0.173) % 1;
    const y = Math.round(height * 0.72 * (1 - age));
    const x = Math.round(vent + Math.sin(t * 1.4 + i * 2 + age * 9) * (3 + age * 8));
    const r = 1 + (i % 4 === 0 ? 2 : i % 2);
    ctx.globalAlpha = 0.65;
    if (r < 2) ctx.fillRect(x, y, 1, 1);
    else {
      ctx.fillRect(x - r + 1, y - r, r * 2 - 1, 1);
      ctx.fillRect(x - r + 1, y + r, r * 2 - 1, 1);
      ctx.fillRect(x - r, y - r + 1, 1, r * 2 - 1);
      ctx.fillRect(x + r, y - r + 1, 1, r * 2 - 1);
    }
  }
  ctx.globalAlpha = 1;
}

/** Color visto a través del agua. @param {Color[]} ramp @param {Color} water @param {number} far */
export const drowned = (ramp, water, far) => ramp.map((c) => blend(c, water, clamp(far)));
