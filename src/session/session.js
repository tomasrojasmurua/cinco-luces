/**
 * Contrato común de una partida para la interfaz. Hay tres implementaciones:
 * SoloSession, HostSession y GuestSession.
 *
 * @typedef {import('../core/types.js').Action} Action
 * @typedef {import('../core/types.js').GameEvent} GameEvent
 * @typedef {import('../core/types.js').Player} Player
 * @typedef {import('../core/types.js').Snapshot} Snapshot
 *
 * @typedef {{ code: string, players: Player[], started: boolean, seq: number }} Lobby
 *
 * @typedef {object} SessionEvents
 * @property {{ snapshot: Snapshot, events: GameEvent[] }} game
 * @property {Lobby} lobby
 * @property {{ seat: number, emote: number }} emote
 * @property {'online'|'connecting'|'waiting-host'} link
 * @property {'full'|'started'|'version'|'closed'|'kicked'|'taken-over'} ended
 */
import { Emitter } from './emitter.js';

/** @extends {Emitter<SessionEvents>} */
export class Session extends Emitter {
  /** @type {Snapshot|null} */ snapshot = null;
  /** @type {'solo'|'host'|'guest'} */ role = 'solo';
  /** Hay jugada enviada sin confirmar. */ busy = false;

  /** @param {Action} _action @returns {string|null} motivo de rechazo inmediato */
  act(_action) { throw new Error('not implemented'); }
  /** @param {boolean} _paused */
  setPaused(_paused) { throw new Error('not implemented'); }
  rematch() {}
  /** @param {number} _emote */
  sendEmote(_emote) {}
  /** Libera recursos sin abandonar la partida: se podrá retomar. */
  close() { this.clear(); }
  /** Abandona definitivamente. */
  leave() { this.close(); }
}
