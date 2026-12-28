/**
 * La IA recibe la misma vista que una persona: no hace trampa.
 *
 * @typedef {import('../core/types.js').GameView} GameView
 * @typedef {import('../core/types.js').Action} Action
 * @typedef {import('../core/types.js').BotLevel} BotLevel
 * @typedef {import('../core/types.js').Tile} Tile
 * @typedef {import('../core/rng.js').Rng} Rng
 */
import { notchFor } from '../core/game.js';
import { HAND_SIZE, NOTCH_COUNT, sparksOf } from '../core/tiles.js';
import { possibleHands, rivalUncertainty } from '../core/deduction.js';

/** Qué tan buenas son sus preguntas y cuánto tarda en cantar cuando ya lo sabe. */
const PROFILES = [
  { blunder: 0.7, callDelay: 14000 },
  { blunder: 0.25, callDelay: 7000 },
  { blunder: 0, callDelay: 3500 },
];

/** @param {BotLevel} level */
export const callDelay = (level) => PROFILES[level].callDelay;

/** @template T @param {readonly T[]} items @param {Rng} rng */
const pick = (items, rng) => items[Math.floor(rng() * items.length)];

/** Información esperada, en bits, de una respuesta que reparte las manos en grupos. @param {number[]} groups */
function entropy(groups) {
  const total = groups.reduce((a, b) => a + b, 0);
  return groups.reduce((sum, n) => (n === 0 ? sum : sum - (n / total) * Math.log2(n / total)), 0);
}

/** @param {GameView} view @param {Tile[][]} hands @returns {{ action: Action, value: number }[]} */
function rankClues(view, hands) {
  return view.pool.flatMap((tile) => {
    const notches = new Array(NOTCH_COUNT).fill(0);
    const matches = new Array(HAND_SIZE).fill(0);
    for (const hand of hands) {
      notches[notchFor(hand, tile)] += 1;
      hand.forEach((own, slot) => { if (sparksOf(own) === sparksOf(tile)) matches[slot] += 1; });
    }
    return [
      { action: /** @type {Action} */ ({ type: 'sort', tile }), value: entropy(notches) },
      ...matches.map((yes, slot) => ({
        action: /** @type {Action} */ ({ type: 'compare', tile, slot }),
        value: entropy([yes, hands.length - yes]),
      })),
    ];
  }).sort((a, b) => b.value - a.value);
}

/** Destapa el color donde más dudas tiene. @param {GameView} view @param {Tile[][]} hands @returns {Action} */
function chooseReveal(view, hands) {
  const doubts = view.racks[view.me].slots
    .map(({ color }, slot) => ({ color, options: new Set(hands.map((hand) => hand[slot])).size }))
    .filter(({ color }) => view.supply[color] > 0)
    .sort((a, b) => b.options - a.options);
  return { type: 'reveal', color: doubts[0].color };
}

/** Jugada de turno. @param {GameView} view @param {BotLevel} level @param {Rng} rng @returns {Action} */
export function chooseMove(view, level, rng) {
  if (view.phase === 'mark') return { type: 'pass' };
  const hands = possibleHands(view);
  const blunders = rng() < PROFILES[level].blunder;
  if (view.phase === 'reveal') {
    const available = view.supply.flatMap((count, color) => (count > 0 ? [color] : []));
    return blunders ? { type: 'reveal', color: pick(available, rng) } : chooseReveal(view, hands);
  }
  const clues = rankClues(view, hands);
  return (blunders ? pick(clues, rng) : clues[0]).action;
}

/**
 * Decide si cantar. El nivel experto arriesga entre dos opciones cuando un rival está por ganar.
 * @param {GameView} view @param {BotLevel} level @param {Rng} rng @returns {Action|null}
 */
export function chooseCall(view, level, rng) {
  const hands = possibleHands(view);
  const mustGamble = (view.phase === 'final' && view.turn === view.me) || (level === 2 && hands.length === 2 &&
    view.racks.some((rack, seat) => seat !== view.me && rack.status === 'playing' && rivalUncertainty(view, seat) === 1));
  return hands.length === 1 || mustGamble ? { type: 'call', numbers: pick(hands, rng) } : null;
}
