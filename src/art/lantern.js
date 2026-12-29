/** Faroles: las fichas del juego, encendidas por delante y apagadas por detrás. */
import { colorOf, sparksOf } from '../core/tiles.js';
import { BRASS, INK, LANTERNS } from './palette.js';
import { dithered, Pixels } from './pixels.js';

export const LANTERN_WIDTH = 22;
export const LANTERN_HEIGHT = 28;

const DIGITS = [
  '.#####../##...##./##...##./##...##./##...##./##...##./##...##./##...##./##...##./.#####..',
  '...##.../.####.../...##.../...##.../...##.../...##.../...##.../...##.../...##.../.######.',
  '.#####../##...##./.....##./.....##./....##../...##.../..##..../.##...../##....../#######.',
  '.#####../##...##./.....##./.....##./..####../.....##./.....##./.....##./##...##./.#####..',
  '....###./...####./..##.##./.##..##./##...##./#######./.....##./.....##./.....##./.....##.',
  '#######./##....../##....../######../.....##./.....##./.....##./.....##./##...##./.#####..',
  '..####../.##...../##....../##....../######../##...##./##...##./##...##./##...##./.#####..',
  '#######./.....##./.....##./....##../....##../...##.../...##.../..##..../..##..../..##....',
  '.#####../##...##./##...##./##...##./.#####../##...##./##...##./##...##./##...##./.#####..',
  '.#####../##...##./##...##./##...##./##...##./.######./.....##./.....##./....##../.####...',
];

/** Emblema del dorso: distingue cada familia sin depender del color. */
const EMBLEMS = [
  '...###.../...#.#.../...###.../.#######./....#..../#...#...#/##..#..##/.##.#.##./..#####..', // ancla
  '....#..../.#.....#./...###.../..#####../#.#####.#/..#####../...###.../.#.....#./....#....', // sol
  '........./..####..#/.######.#/##.######/#########/#########/.######.#/..####..#/.........', // pez
  '........./..##...../.####..../##..##..#/#....####/...#..../..####.../###..##.#/#....###.', // ola
  '...###.../.###...../.##....../###....../###....../###....#./.####.##./.######../...###...', // luna
];

/** Recorte de esquinas: cada familia tiene su propia silueta. */
const SHAPES = [
  { top: [4, 2, 1, 1], bottom: [4, 2, 1, 1] },
  { top: [3, 2, 1, 0], bottom: [1, 0, 0, 0] },
  { top: [1, 0, 0, 0], bottom: [1, 0, 0, 0] },
  { top: [1, 0, 0, 0], bottom: [3, 2, 1, 0] },
  { top: [5, 3, 2, 1], bottom: [2, 1, 0, 0] },
];

const BODY_TOP = 5;

/**
 * Cuerpo de un farol de cualquier tamaño.
 * @param {number} width @param {number} height @param {number} color @param {boolean} lit
 */
export function lanternBody(width, height, color, lit) {
  const art = new Pixels(width, height);
  const { lit: front, back } = LANTERNS[color];
  const bodyBottom = height - 4;
  const rowCount = bodyBottom - BODY_TOP + 1;
  const middle = width / 2;

  for (let row = 0; row < rowCount; row++) {
    const y = BODY_TOP + row;
    const inset = 1 + Math.max(SHAPES[color].top[row] ?? 0, SHAPES[color].bottom[rowCount - 1 - row] ?? 0);
    for (let x = inset; x < width - inset; x++) {
      const dx = (x + 0.5 - middle) / (width / 2);
      const dy = (row + 0.5 - rowCount * 0.5) / (rowCount / 2);
      const rib = row % 5 === 4 ? 0.07 : 0;
      const tone = lit
        ? dithered(front, Math.hypot(dx * 0.86, dy * 0.8) ** 1.9 * 0.98 + rib, x, y, 0.7)
        : dithered(back, 0.34 + dx * 0.24 + dy * 0.28 + rib, x, y, 0.5);
      art.set(x, y, tone);
    }
  }

  const capHalf = Math.floor(width / 2) - 4;
  const left = Math.floor(middle) - capHalf;
  art.rect(left + 1, 3, capHalf * 2 - 2, 1, BRASS[0]).rect(left, 4, capHalf * 2, 1, BRASS[1]);
  art.rect(left + Math.floor(capHalf), 4, capHalf, 1, BRASS[2]);
  art.stamp('.##./#..#/#..#', Math.floor(middle) - 2, 0, { '#': BRASS[1] });
  art.rect(left, bodyBottom + 1, capHalf * 2, 1, BRASS[1]).rect(left + 1, bodyBottom + 2, capHalf * 2 - 2, 1, BRASS[2]);
  return art.outline(INK);
}

/** @param {Pixels} art @param {number} count @param {number} y */
function stampSparks(art, count, y) {
  const step = 5;
  const start = Math.round(art.width / 2 - ((count - 1) * step) / 2) - 2;
  for (let i = 0; i < count; i++) art.stamp('.#./###/.#.', start + i * step, y, { '#': INK });
}

/** Frente encendido con número y chispas. @param {number} tile */
function front(tile) {
  const art = lanternBody(LANTERN_WIDTH, LANTERN_HEIGHT, colorOf(tile), true);
  const digits = String(tile).split('').map(Number);
  const start = Math.round((LANTERN_WIDTH - (digits.length * 8 - 1)) / 2);
  digits.forEach((digit, i) => art.stamp(DIGITS[digit], start + i * 8, 7, { '#': INK }));
  stampSparks(art, sparksOf(tile), 19);
  return art;
}

/** Dorso apagado con emblema. @param {number} color */
function back(color) {
  const art = lanternBody(LANTERN_WIDTH, LANTERN_HEIGHT, color, false);
  const x = (LANTERN_WIDTH - 9) / 2 | 0;
  art.stamp(EMBLEMS[color], x + 1, 11, { '#': LANTERNS[color].back[3] });
  art.stamp(EMBLEMS[color], x + 1, 10, { '#': BRASS[0] });
  return art;
}

/** @type {Map<string, string>} */
const cache = new Map();

/** @param {string} key @param {() => Pixels} draw */
function cached(key, draw) {
  const url = cache.get(key) ?? draw().toURL();
  cache.set(key, url);
  return url;
}

/** @param {number} tile */
export const lanternFront = (tile) => cached(`f${tile}`, () => front(tile));
/** @param {number} color */
export const lanternBack = (color) => cached(`b${color}`, () => back(color));
/** @param {number} color */
export const emblem = (color) => cached(`e${color}`, () =>
  new Pixels(11, 11).stamp(EMBLEMS[color], 1, 1, { '#': LANTERNS[color].lit[1] }).outline(LANTERNS[color].back[3]));

/** Dibuja de a poco, en los ratos libres, lo que la partida va a pedir de golpe. */
export function warmLanterns() {
  const pending = [...LANTERNS.map((_, color) => () => lanternBack(color)), ...Array.from({ length: 60 }, (_, i) => () => lanternFront(i + 1))];
  const work = () => {
    const start = performance.now();
    while (pending.length && performance.now() - start < 5) pending.shift()?.();
    if (pending.length) setTimeout(work, 30);
  };
  setTimeout(work, 600);
}
