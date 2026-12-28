/**
 * Mesa: dueña del estado de una partida. Aplica jugadas, mueve a los bots y maneja la pausa.
 * La usan por igual el modo solitario y quien aloja una sala online.
 *
 * @typedef {import('../core/types.js').Action} Action
 * @typedef {import('../core/types.js').GameEvent} GameEvent
 * @typedef {import('../core/types.js').GameState} GameState
 * @typedef {import('../core/types.js').Player} Player
 * @typedef {import('../core/types.js').Snapshot} Snapshot
 * @typedef {{ state: GameState, players: Player[], pausedBy: string|null }} SavedTable
 */
import { applyAction, createGame, RuleError, viewFor } from '../core/game.js';
import { randomSeed } from '../core/rng.js';
import { banter, reply } from '../ai/banter.js';
import { callDelay, chooseCall, chooseMove } from '../ai/bot.js';

const TICK_MS = 200;
const THINKING_MS = { reveal: 1500, clue: 1900, mark: 2200 };

export class Table {
  /** @type {ReturnType<typeof setInterval>|undefined} */ #timer;
  /** @type {(events: GameEvent[]) => void} */ #onChange;
  /** Un bot comenta algo. @type {(seat: number, emote: number) => void} */ onTalk = () => {};
  /** @type {Set<ReturnType<typeof setTimeout>>} */ #talks = new Set();
  /** Tiempo que cada asiento lleva listo para cantar. @type {number[]} */ #ready = [];
  /** Tiempo que lleva pensando quien tiene el turno. */ #thinking = 0;
  /** Cantos ya calculados para el estado actual. @type {Map<number, Action|null>} */ #calls = new Map();

  /** @param {SavedTable} saved @param {(events: GameEvent[]) => void} onChange */
  constructor(saved, onChange) {
    this.state = saved.state;
    this.players = saved.players;
    this.pausedBy = saved.pausedBy;
    this.#onChange = onChange;
    this.#timer = setInterval(() => this.#tick(), TICK_MS);
  }

  /** @param {Player[]} players @param {(events: GameEvent[]) => void} onChange */
  static deal(players, onChange) {
    return new Table({ state: createGame(players.length, randomSeed()), players, pausedBy: null }, onChange);
  }

  /** @returns {SavedTable} */
  save() {
    return { state: this.state, players: this.players, pausedBy: this.pausedBy };
  }

  /** @param {number} seat @returns {Snapshot} */
  snapshotFor(seat) {
    return { view: viewFor(this.state, seat), players: this.players, pausedBy: this.pausedBy };
  }

  /** Intenta una jugada. Devuelve el motivo si no está permitida. @param {number} seat @param {Action} action @returns {string|null} */
  act(seat, action) {
    if (this.pausedBy) return 'paused';
    try {
      const { state, events } = applyAction(this.state, seat, action);
      this.state = state;
      this.#thinking = 0;
      this.#calls.clear();
      this.#onChange(events);
      this.#speak(banter(events, this.players));
      return null;
    } catch (error) {
      if (error instanceof RuleError) return error.code;
      throw error;
    }
  }

  /** @param {string|null} by Nombre de quien pausa, o null para seguir. */
  setPaused(by) {
    if (this.state.phase === 'over' || Boolean(by) === Boolean(this.pausedBy)) return;
    this.pausedBy = by;
    this.#onChange([]);
  }

  /** @param {number} seat @param {Partial<Player>} changes */
  updatePlayer(seat, changes) {
    const player = this.players[seat];
    if (Object.entries(changes).every(([key, value]) => Reflect.get(player, key) === value)) return;
    this.players = this.players.map((p, i) => (i === seat ? { ...p, ...changes } : p));
    this.#onChange([]);
  }

  /** Alguien dijo algo: quizás un bot conteste. @param {number} seat @param {number} emote */
  hear(seat, emote) {
    this.#speak(reply(seat, emote, this.players));
  }

  /** @param {import('../ai/banter.js').Line|null} line */
  #speak(line) {
    if (!line) return;
    const timer = setTimeout(() => {
      this.#talks.delete(timer);
      if (!this.pausedBy) this.onTalk(line.seat, line.emote);
    }, line.delay);
    this.#talks.add(timer);
  }

  close() {
    for (const timer of this.#talks) clearTimeout(timer);
    clearInterval(this.#timer);
  }

  #tick() {
    if (this.pausedBy || this.state.phase === 'over') return;
    for (const [seat, player] of this.players.entries()) {
      if (player.kind === 'bot' && this.#considerCall(seat, player.level ?? 1)) return;
    }
    this.#considerMove();
  }

  /** @param {number} seat @param {import('../core/types.js').BotLevel} level */
  #considerCall(seat, level) {
    if (this.state.racks[seat].status !== 'playing') return false;
    if (!this.#calls.has(seat)) this.#calls.set(seat, chooseCall(viewFor(this.state, seat), level, Math.random));
    const call = this.#calls.get(seat);
    if (!call) return false;
    this.#ready[seat] = (this.#ready[seat] ?? 0) + TICK_MS;
    return this.#ready[seat] >= callDelay(level) && this.act(seat, call) === null;
  }

  #considerMove() {
    const { phase, turn } = this.state;
    const player = this.players[turn];
    if (player.kind !== 'bot' && !player.autopilot) return;
    if (phase === 'final' && player.autopilot) {
      const call = chooseCall(viewFor(this.state, turn), 1, Math.random);
      if (call) this.act(turn, call);
    }
    if (phase !== 'reveal' && phase !== 'clue' && phase !== 'mark') return;
    this.#thinking += TICK_MS;
    if (this.#thinking >= THINKING_MS[phase]) {
      this.act(turn, chooseMove(viewFor(this.state, turn), player.level ?? 1, Math.random));
    }
  }
}
