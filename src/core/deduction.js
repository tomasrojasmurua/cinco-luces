/**
 * Razonamiento lógico a partir de una vista. Lo usan la IA y la ayuda de notas.
 *
 * @typedef {import('./types.js').GameView} GameView
 * @typedef {import('./types.js').Tile} Tile
 */
import { sparksOf, tilesOfColor } from './tiles.js';

/** Todos los números que están a la vista de este asiento. @param {GameView} view @returns {Set<Tile>} */
export function visibleTiles(view) {
  const seen = new Set(view.pool);
  for (const rack of view.racks) {
    for (const { tile } of rack.slots) if (tile !== null) seen.add(tile);
    for (const notch of rack.sorted) for (const tile of notch) seen.add(tile);
    for (const slot of rack.compared) for (const { tile } of slot) seen.add(tile);
  }
  return seen;
}

/**
 * Números posibles para cada posición de un atril según color, orden y chispas.
 * @param {GameView} view
 * @param {number} seat
 * @param {Set<Tile>} excluded
 * @returns {Tile[][]}
 */
function slotDomains(view, seat, excluded) {
  const { slots, sorted, compared } = view.racks[seat];
  return slots.map(({ color }, slot) => {
    const floor = Math.max(0, ...sorted.slice(0, slot + 1).flat());
    const ceiling = Math.min(Infinity, ...sorted.slice(slot + 1).flat());
    return tilesOfColor(color).filter((n) =>
      !excluded.has(n) && n > floor && n < ceiling &&
      compared[slot].every(({ tile, match }) => (sparksOf(tile) === sparksOf(n)) === match));
  });
}

/** Combina dominios respetando el orden ascendente. @param {Tile[][]} domains @returns {Tile[][]} */
function ascendingHands(domains) {
  /** @type {Tile[][]} */
  let partial = [[]];
  for (const domain of domains) {
    partial = partial.flatMap((hand) =>
      domain.filter((n) => hand.length === 0 || n > hand[hand.length - 1]).map((n) => [...hand, n]));
  }
  return partial;
}

/** Todas las manos propias compatibles con las pistas. @param {GameView} view @returns {Tile[][]} */
export const possibleHands = (view) =>
  ascendingHands(slotDomains(view, view.me, visibleTiles(view)));

/** Cuántas manos sigue barajando un rival, visto desde fuera. @param {GameView} view @param {number} seat */
export function rivalUncertainty(view, seat) {
  const excluded = visibleTiles(view);
  for (const { tile } of view.racks[seat].slots) if (tile !== null) excluded.delete(tile);
  return ascendingHands(slotDomains(view, seat, excluded)).length;
}

/** Números que aún pueden estar en tu atril. @param {GameView} view @returns {Set<Tile>} */
export const possibleTiles = (view) => new Set(possibleHands(view).flat());
