/**
 * @typedef {import('../core/types.js').Player} Player
 * @typedef {import('../core/types.js').GameEvent} GameEvent
 * @typedef {import('./table.js').SavedTable} SavedTable
 */
import { MAX_PLAYERS } from '../core/tiles.js';
import { Session } from './session.js';
import { Table } from './table.js';
import { local } from './storage.js';

const SAVE_KEY = 'solo';
const ME = 0;

/** Partida guardada, si sigue siendo válida para las reglas actuales. */
export function savedSolo() {
  const saved = /** @type {SavedTable|null} */ (local.get(SAVE_KEY, null));
  return saved && saved.players.length <= MAX_PLAYERS ? saved : null;
}

/** Partida contra la IA en este dispositivo. Se guarda sola tras cada jugada. */
export class SoloSession extends Session {
  /** @type {Table} */ #table;

  /** @param {Player[]} players @param {SavedTable|null} [saved] */
  constructor(players, saved = null) {
    super();
    const onChange = (/** @type {GameEvent[]} */ events) => this.#publish(events);
    this.#table = saved ? new Table(saved, onChange) : Table.deal(players, onChange);
    this.#listen();
    this.snapshot = this.#table.snapshotFor(ME);
    this.#persist();
  }

  /** @param {import('../core/types.js').Action} action */
  act(action) { return this.#table.act(ME, action); }

  /** @param {boolean} paused */
  setPaused(paused) { this.#table.setPaused(paused ? this.#table.players[ME].name : null); }

  /** @param {number} emote */
  sendEmote(emote) {
    this.emit('emote', { seat: ME, emote });
    this.#table.hear(ME, emote);
  }

  #listen() {
    this.#table.onTalk = (seat, emote) => this.emit('emote', { seat, emote });
  }

  rematch() {
    const { players } = this.#table;
    this.#table.close();
    this.#table = Table.deal(players, (events) => this.#publish(events));
    this.#listen();
    this.#publish([]);
  }

  close() {
    this.#table.close();
    super.close();
  }

  leave() {
    local.remove(SAVE_KEY);
    this.close();
  }

  /** @param {GameEvent[]} events */
  #publish(events) {
    this.snapshot = this.#table.snapshotFor(ME);
    this.#persist();
    this.emit('game', { snapshot: this.snapshot, events });
  }

  #persist() {
    if (this.#table.state.phase === 'over') local.remove(SAVE_KEY);
    else local.set(SAVE_KEY, this.#table.save());
  }
}
