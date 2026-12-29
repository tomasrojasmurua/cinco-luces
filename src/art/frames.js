/** Marcos de interfaz de nueve cortes. Se publican como variables CSS para usarlos en border-image. */
import { INK, mix } from './palette.js';
import { Pixels } from './pixels.js';

const SIZE = 24;
export const FRAME_SLICE = 8;
const SCALE = 4;

/**
 * @typedef {{ edge: string, light: string, fill: string, shade: string, rivet?: string, lift?: number }} FrameStyle
 */

/** Marcos que no cambian con el paisaje. @type {Record<string, FrameStyle>} */
const STYLES = {
  paper: { edge: '#8a5a3c', light: '#fff8e2', fill: '#f5e3bd', shade: '#d8b98a' },
  gold: { edge: INK, light: '#ffe89a', fill: '#ffc044', shade: '#d9782c', lift: 3 },
  'gold-down': { edge: INK, light: '#ffc044', fill: '#f0a636', shade: '#c4662a' },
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

/** @param {string} name @param {FrameStyle} style */
const publish = (name, style) => document.documentElement.style.setProperty(`--frame-${name}`, `url(${drawFrame(style).toURL(SCALE)})`);

/** Marcos comunes: se publican una sola vez. */
export function installFrames() {
  document.documentElement.style.setProperty('--frame-slice', String(FRAME_SLICE * SCALE));
  for (const [name, style] of Object.entries(STYLES)) publish(name, style);
}

/** Marcos y colores que cambian con el paisaje. @param {import('./landscapes/index.js').Theme} theme */
export function installTheme({ panel, button }) {
  const root = document.documentElement.style;
  root.setProperty('--panel', panel.fill);
  root.setProperty('--panel-dark', panel.shade);
  root.setProperty('--panel-light', panel.light);
  root.setProperty('--glass', `${panel.shade}6b`);
  publish('panel', { ...panel, rivet: '#ffe28a' });
  publish('teal', { edge: INK, ...button, lift: 3 });
  publish('teal-down', { edge: INK, light: button.fill, fill: mix(button.fill, button.shade, 0.35), shade: button.shade });
}
