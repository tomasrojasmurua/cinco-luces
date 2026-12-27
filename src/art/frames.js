/** Marcos de interfaz de nueve cortes. Se publican como variables CSS para usarlos en border-image. */
import { INK } from './palette.js';
import { Pixels } from './pixels.js';

const SIZE = 24;
export const FRAME_SLICE = 8;
const SCALE = 4;

/**
 * @typedef {{ edge: string, light: string, fill: string, shade: string, rivet?: string, lift?: number }} FrameStyle
 */

/** @type {Record<string, FrameStyle>} */
const STYLES = {
  panel: { edge: '#c98d3e', light: '#1d5060', fill: '#123644', shade: '#0b2531', rivet: '#ffe28a' },
  paper: { edge: '#8a5a3c', light: '#fff8e2', fill: '#f5e3bd', shade: '#d8b98a' },
  gold: { edge: INK, light: '#ffe89a', fill: '#ffc044', shade: '#d9782c', lift: 3 },
  'gold-down': { edge: INK, light: '#ffc044', fill: '#f0a636', shade: '#c4662a' },
  teal: { edge: INK, light: '#5cb8b2', fill: '#2b8488', shade: '#175560', lift: 3 },
  'teal-down': { edge: INK, light: '#2b8488', fill: '#23727a', shade: '#134652' },
  coral: { edge: INK, light: '#ff9d80', fill: '#ee5a4a', shade: '#a82f3f', lift: 3 },
  'coral-down': { edge: INK, light: '#ee5a4a', fill: '#d64a43', shade: '#8f2739' },
};

/** @param {FrameStyle} style */
function drawFrame({ edge, light, fill, shade, rivet, lift = 1 }) {
  const art = new Pixels(SIZE, SIZE);
  const inset = [3, 1, 1];
  const span = (/** @type {number} */ y) => inset[Math.min(y, SIZE - 1 - y)] ?? 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = span(y); x < SIZE - span(y); x++) {
      const near = Math.min(y, x - span(y), SIZE - 1 - span(y) - x);
      const fromBottom = SIZE - 1 - y;
      let color = fill;
      if (near === 0 || fromBottom === 0) color = edge;
      else if (fromBottom <= lift) color = shade;
      else if (y === 1 || x - span(y) === 1) color = light;
      else if (SIZE - 1 - span(y) - x === 1) color = shade;
      art.set(x, y, color);
    }
  }
  if (rivet) for (const [x, y] of [[4, 4], [SIZE - 5, 4], [4, SIZE - 5], [SIZE - 5, SIZE - 5]]) art.set(x, y, rivet).set(x, y + 1, shade);
  return art;
}

export function installFrames() {
  const root = document.documentElement.style;
  for (const [name, style] of Object.entries(STYLES)) root.setProperty(`--frame-${name}`, `url(${drawFrame(style).toURL(SCALE)})`);
  root.setProperty('--frame-slice', String(FRAME_SLICE * SCALE));
}
