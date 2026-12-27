/**
 * @typedef {import('../core/types.js').Action} Action
 * @typedef {import('../core/types.js').Player} Player
 */
import { Channel } from '../net/channel.js';
import { Session } from './session.js';
import { local } from './storage.js';

const SAVE_KEY = 'guest';
const HEARTBEAT_MS = 3000;
const HOST_SILENT_MS = 11000;

export const savedSeat = () => /** @type {{ code: string, me: Player }|null} */ (local.get(SAVE_KEY, null));

/** Se une a una sala ajena. Muestra lo que envía quien aloja y le pide cada jugada. */
export class GuestSession extends Session {
  /** @type {Channel} */ #channel;
  /** @type {ReturnType<typeof setInterval>|undefined} */ #heartbeat;
  /** @type {{ nonce: number, action: Action }|null} */ #pending = null;
  #seq = -1;
  #hostSeen = 0;
  #joined = false;
  #online = false;
  /** @type {import('./session.js').Lobby|null} */ lobby = null;
  busy = false;
  role = /** @type {const} */ ('guest');

  /** @param {Player} me @param {string} code */
  constructor(me, code) {
    super();
    this.me = me;
    this.code = code;
    this.#channel = new Channel(me.id);
  }

  async open() {
    local.set(SAVE_KEY, { code: this.code, me: this.me });
    this.#channel.on('message', (message) => this.#receive(message));
    this.#channel.on('link', (online) => {
      this.#online = online;
      if (online) this.#hello();
      this.#reportLink();
    });
    this.#heartbeat = setInterval(() => this.#beat(), HEARTBEAT_MS);
    await this.#channel.open(this.code);
  }

  /** @param {Action} action */
  act(action) {
    if (this.busy) return 'busy';
    if (this.snapshot?.pausedBy) return 'paused';
    this.busy = true;
    this.#pending = { nonce: Date.now(), action };
    this.#channel.send('act', this.#pending);
    return null;
  }

  /** @param {boolean} paused */
  setPaused(paused) { this.#channel.send('pause', paused); }

  /** @param {number} emote */
  sendEmote(emote) { this.#channel.send('emote', emote); }

  close() {
    clearInterval(this.#heartbeat);
    this.#channel.close();
    super.close();
  }

  leave() {
    local.remove(SAVE_KEY);
    this.#channel.send('leave').finally(() => this.close());
  }

  #hello() {
    this.#channel.send('hello', { name: this.me.name, avatar: this.me.avatar });
  }

  #beat() {
    if (!this.#joined) this.#hello();
    else if (this.#pending) this.#channel.send('act', this.#pending);
    else this.#channel.send('ping', { seq: this.#seq });
    this.#reportLink();
  }

  #reportLink() {
    if (!this.#online) this.emit('link', 'connecting');
    else this.emit('link', Date.now() - this.#hostSeen > HOST_SILENT_MS ? 'waiting-host' : 'online');
  }

  /** @param {import('../net/channel.js').Message} message */
  #receive({ type, data }) {
    if (type === 'end') {
      local.remove(SAVE_KEY);
      this.emit('ended', data);
      this.close();
      return;
    }
    if (type !== 'beat' && type !== 'lobby' && type !== 'sync' && type !== 'emote') return;
    const wasSilent = Date.now() - this.#hostSeen > HOST_SILENT_MS;
    this.#hostSeen = Date.now();
    if (wasSilent) this.#reportLink();

    if (type === 'lobby') this.#receiveLobby(data);
    else if (type === 'sync') this.#receiveSync(data);
    else if (type === 'emote') this.emit('emote', data);
    else if (type === 'beat' && this.#joined && data.started && data.seq !== this.#seq) this.#channel.send('ping', { seq: this.#seq });
  }

  /** @param {import('./session.js').Lobby} lobby */
  #receiveLobby(lobby) {
    if (lobby.seq < this.#seq) return; // llegó tarde: la partida ya avanzó
    this.#joined = lobby.players.some((p) => p.id === this.me.id);
    this.lobby = lobby;
    if (!lobby.started) this.snapshot = null;
    this.emit('lobby', lobby);
  }

  /** @param {{ seq: number, ack: number, events: import('../core/types.js').GameEvent[], snapshot: import('../core/types.js').Snapshot }} data */
  #receiveSync({ seq, ack, events, snapshot }) {
    if (this.#pending && ack >= this.#pending.nonce) this.#pending = null;
    const wasBusy = this.busy;
    this.busy = Boolean(this.#pending);
    if (seq < this.#seq || (seq === this.#seq && !(wasBusy && !this.busy))) return;
    // Si se perdió algún mensaje, se muestra el estado actual sin animar lo intermedio.
    const contiguous = seq === this.#seq + 1;
    this.#seq = seq;
    this.#joined = true;
    this.snapshot = snapshot;
    this.emit('game', { snapshot, events: contiguous ? events : [] });
  }
}
