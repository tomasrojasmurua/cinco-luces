/** @typedef {import('./types.js').Tile} Tile */

export const TILE_COUNT = 60;
export const COLOR_COUNT = 5;
export const HAND_SIZE = 5;
export const NOTCH_COUNT = HAND_SIZE + 1;
export const MIN_PLAYERS = 2;
/** Con más de seis casi no quedan pistas: la partida acaba antes de que todos jueguen un turno. */
export const MAX_PLAYERS = 6;

/** Los colores se reparten en ciclo: 1 coral, 2 ámbar, 3 jade, 4 cielo, 5 lila, 6 coral… */
export const COLOR_IDS = /** @type {const} */ (['coral', 'ambar', 'jade', 'cielo', 'lila']);

/** @param {Tile} tile */
export const colorOf = (tile) => (tile - 1) % COLOR_COUNT;

/** Chispas de un farol: 1, 2 o 3, en ciclo dentro de cada color. @param {Tile} tile */
export const sparksOf = (tile) => (Math.floor((tile - 1) / COLOR_COUNT) % 3) + 1;

/** Los doce números de un color, en orden. @param {number} color @returns {Tile[]} */
export const tilesOfColor = (color) =>
  Array.from({ length: TILE_COUNT / COLOR_COUNT }, (_, i) => i * COLOR_COUNT + color + 1);
