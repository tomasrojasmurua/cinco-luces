/**
 * Motor de reglas. Funciones puras: reciben un estado y devuelven otro.
 * No conoce la interfaz, la red ni la IA.
 *
 * @typedef {import('./types.js').GameState} GameState
 * @typedef {import('./types.js').GameEvent} GameEvent
 * @typedef {import('./types.js').GameView} GameView
 * @typedef {import('./types.js').Action} Action
 * @typedef {import('./types.js').Rack} Rack
 * @typedef {import('./types.js').Tile} Tile
 */
import {
  COLOR_COUNT, HAND_SIZE, MAX_PLAYERS, MIN_PLAYERS, NOTCH_COUNT, TILE_COUNT,
  colorOf, sparksOf, tilesOfColor,
} from './tiles.js';
import { createRng, shuffle } from './rng.js';

/** Jugada no permitida por las reglas. */
export class RuleError extends Error {
  /** @param {string} code */
  constructor(code) {
    super(code);
    this.name = 'RuleError';
    this.code = code;
  }
}

const ACTION_TYPES = ['reveal', 'sort', 'compare', 'pass', 'call'];

/** @param {unknown} condition @param {string} code @returns {asserts condition} */
function rule(condition, code) {
  if (!condition) throw new RuleError(code);
}

/**
 * Prepara una partida: un farol de cada color por persona, en orden, y uno de cada color a la vista.
 * @param {number} playerCount
 * @param {number} seed
 * @returns {GameState}
 */
export function createGame(playerCount, seed) {
  rule(playerCount >= MIN_PLAYERS && playerCount <= MAX_PLAYERS, 'player-count');
  const rng = createRng(seed);
  const supply = Array.from({ length: COLOR_COUNT }, (_, color) => shuffle(tilesOfColor(color), rng));
  const drawOneOfEach = () => supply.map((stack) => /** @type {Tile} */ (stack.pop()));

  /** @type {Rack[]} */
  const racks = Array.from({ length: playerCount }, () => ({
    tiles: drawOneOfEach().sort((a, b) => a - b),
    sorted: Array.from({ length: NOTCH_COUNT }, () => []),
    compared: Array.from({ length: HAND_SIZE }, () => []),
    status: 'playing',
  }));

  return {
    id: seed.toString(36),
    racks,
    supply,
    pool: drawOneOfEach(),
    turn: Math.floor(rng() * playerCount),
    turnCount: 1,
    phase: 'reveal',
    winner: null,
    log: [],
  };
}

/** Muesca que ocupa un farol dentro de una mano ordenada. @param {readonly Tile[]} hand @param {Tile} tile */
export const notchFor = (hand, tile) => hand.filter((own) => own < tile).length;

/**
 * Aplica una jugada.
 * @param {GameState} previous
 * @param {number} seat
 * @param {Action} action
 * @returns {{ state: GameState, events: GameEvent[] }}
 */
export function applyAction(previous, seat, action) {
  const result = resolveAction(previous, seat, action);
  const seen = result.events.filter((event) => event.type !== 'turn' && event.type !== 'over');
  result.state.log = [...(previous.log ?? []), ...seen]; // una partida guardada antigua no lo trae
  return result;
}

/** @param {GameState} previous @param {number} seat @param {Action} action @returns {{ state: GameState, events: GameEvent[] }} */
function resolveAction(previous, seat, action) {
  rule(previous.phase !== 'over', 'game-over');
  rule(ACTION_TYPES.includes(action?.type), 'unknown-action');
  const state = structuredClone(previous);
  const rack = state.racks[seat];
  rule(rack, 'unknown-seat');
  rule(rack.status === 'playing', 'eliminated');

  /** @type {GameEvent[]} */
  const events = [];
  if (action.type === 'call') {
    resolveCall(state, seat, action.numbers, events);
    return { state, events };
  }

  rule(state.turn === seat, 'not-your-turn');
  if (action.type === 'reveal') {
    rule(state.phase === 'reveal', 'wrong-phase');
    rule(Number.isInteger(action.color), 'empty-color');
    const tile = state.supply[action.color]?.pop();
    rule(tile, 'empty-color');
    state.pool.push(tile);
    state.phase = 'clue';
    events.push({ type: 'reveal', seat, tile });
    return { state, events };
  }

  if (action.type === 'pass') {
    rule(state.phase === 'mark', 'wrong-phase');
    passTurn(state, events);
    return { state, events };
  }

  rule(state.phase === 'clue', 'wrong-phase');
  const index = state.pool.indexOf(action.tile);
  rule(index >= 0, 'tile-not-available');
  const { tile } = action;
  const neighbor = (seat + 1) % state.racks.length;

  if (action.type === 'sort') {
    const notch = notchFor(rack.tiles, tile);
    rack.sorted[notch].push(tile);
    events.push({ type: 'sort', seat, tile, notch, neighbor });
  } else {
    rule(Number.isInteger(action.slot), 'unknown-slot');
    const own = rack.tiles[action.slot];
    rule(own, 'unknown-slot');
    const match = sparksOf(own) === sparksOf(tile);
    rack.compared[action.slot].push({ tile, match });
    events.push({ type: 'compare', seat, tile, slot: action.slot, match, neighbor });
  }
  state.pool.splice(index, 1);
  state.phase = 'mark'; // el turno no avanza hasta que quien preguntó termine de tachar
  return { state, events };
}

/** @param {GameState} state @param {number} seat @param {Tile[]} numbers @param {GameEvent[]} events */
function resolveCall(state, seat, numbers, events) {
  const rack = state.racks[seat];
  rule(Array.isArray(numbers) && numbers.length === HAND_SIZE, 'bad-call');
  rule(numbers.every((n, i) => Number.isInteger(n) && n >= 1 && n <= TILE_COUNT && (i === 0 || n > numbers[i - 1])), 'bad-call');

  const hits = rack.tiles.map((tile, i) => tile === numbers[i]);
  const success = hits.every(Boolean);
  events.push({ type: 'call', seat, numbers: [...numbers], hits, success });
  if (success) {
    finish(state, seat, events);
    return;
  }

  rack.status = 'out';
  const remaining = state.racks.flatMap((r, i) => (r.status === 'playing' ? [i] : []));
  if (remaining.length === 1) finish(state, remaining[0], events);
  else if (state.turn === seat) passTurn(state, events);
}

/** @param {GameState} state @param {number} winner @param {GameEvent[]} events */
function finish(state, winner, events) {
  state.racks[winner].status = 'won';
  state.winner = winner;
  state.phase = 'over';
  events.push({ type: 'over', winner });
}

/** @param {GameState} state @param {GameEvent[]} events */
function passTurn(state, events) {
  do state.turn = (state.turn + 1) % state.racks.length;
  while (state.racks[state.turn].status !== 'playing');
  state.turnCount += 1;
  state.phase = nextPhase(state);
  events.push({ type: 'turn', seat: state.turn });
}

/** Sin reserva se sigue preguntando con lo que quede a la vista; sin nada, se canta por turnos. @param {GameState} state @returns {import('./types.js').Phase} */
function nextPhase(state) {
  if (state.supply.some((stack) => stack.length > 0)) return 'reveal';
  return state.pool.length > 0 ? 'clue' : 'final';
}

/**
 * Recorta el estado a lo que un asiento puede ver. Sus propios números nunca salen de aquí
 * mientras siga jugando.
 * @param {GameState} state
 * @param {number} seat
 * @returns {GameView}
 */
export function viewFor(state, seat) {
  const mayPeek = state.phase === 'over' || state.racks[seat].status !== 'playing';
  return structuredClone({
    id: state.id,
    me: seat,
    racks: state.racks.map((rack, i) => ({
      slots: rack.tiles.map((tile) => ({ color: colorOf(tile), tile: i !== seat || mayPeek ? tile : null })),
      sorted: rack.sorted,
      compared: rack.compared,
      status: rack.status,
    })),
    supply: state.supply.map((stack) => stack.length),
    pool: state.pool,
    turn: state.turn,
    turnCount: state.turnCount,
    phase: state.phase,
    winner: state.winner,
    log: state.log ?? [],
  });
}
