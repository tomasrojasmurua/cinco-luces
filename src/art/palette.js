/** Paleta única del juego. El CSS repite los tonos de interfaz como variables. */
export const INK = '#1b0f1c';
export const CREAM = '#fff1cf';

export const BRASS = ['#ffe9a3', '#e9b24c', '#a8692f', '#5b3323'];

/**
 * Rampas de cada color de farol: `lit` va del centro encendido al borde; `back` es el dorso apagado.
 * El orden coincide con COLOR_IDS.
 */
export const LANTERNS = [
  { lit: ['#ffe3cf', '#ffab8f', '#f8664f', '#b9313f'], back: ['#e8604f', '#b83c43', '#7c2438', '#4a152a'], glow: '#ff6b52' },
  { lit: ['#fff6cf', '#ffe07a', '#fdb52c', '#c0701d'], back: ['#efaf38', '#bf7a24', '#83491d', '#4b2716'], glow: '#ffc044' },
  { lit: ['#eaffd6', '#a8f0a0', '#3fc47e', '#15805f'], back: ['#3fb57a', '#1f8762', '#11594c', '#0a3535'], glow: '#4fe08f' },
  { lit: ['#e2fbff', '#9fe2ff', '#43a9f0', '#1f63b8'], back: ['#4a9fe0', '#2a6bb8', '#1c4384', '#132753'], glow: '#5bbcff' },
  { lit: ['#ffe6ff', '#e6b5ff', '#b070ec', '#6c3bb0'], back: ['#a26be0', '#7443b3', '#4a297f', '#2b184f'], glow: '#c183ff' },
];

export const SKY = ['#07121d', '#0a1c2b', '#0e2a3b', '#143b4c', '#1f505c', '#3f6868', '#83796b', '#cd8d69', '#f7b27a'];
export const SEA = ['#0f3442', '#0c2937', '#091f2c', '#071823'];

/** @param {string} hex */
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Mezcla dos colores. @param {string} a @param {string} b @param {number} t 0 = a, 1 = b */
export function mix(a, b, t) {
  const [from, to] = [channels(a), channels(b)];
  return `#${from.map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
