/** Lo que comparten los paisajes submarinos: medusas, haces de sol y burbujas. */
import { blend, clamp } from '../painting.js';

/** @typedef {import('../painting.js').Color} Color */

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
