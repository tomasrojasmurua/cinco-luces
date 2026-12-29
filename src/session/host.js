/**
 * @typedef {import('../core/types.js').Action} Action
 * @typedef {import('../core/types.js').GameEvent} GameEvent
 * @typedef {import('../core/types.js').Player} Player
 * @typedef {import('./table.js').SavedTable} SavedTable
 * @typedef {{ code: string, players: Player[], table: SavedTable|null, seq: number, at?: number }} SavedRoom
 */
import { MAX_PLAYERS, MIN_PLAYERS } from '../core/tiles.js';
import { AVATAR_COUNT, CHARACTERS } from '../art/avatars.js';
import { Channel } from '../net/channel.js';
import { cleanText } from './profile.js';
import { Session } from './session.js';
import { local, ROOM_LIFETIME_MS } from './storage.js';
import { Table } from './table.js';

const SAVE_KEY = 'host';
const HEARTBEAT_MS = 3000;
const OFFLINE_MS = 11000;

/** Sala guardada, si sigue siendo válida para las reglas actuales. */
export function savedRoom() {
  const saved = /** @type {SavedRoom|null} */ (local.get(SAVE_KEY, null));
  const fresh = saved && Date.now() - (saved.at ?? 0) < ROOM_LIFETIME_MS;
  return saved && fresh && saved.players.length <= MAX_PLAYERS ? saved : null;
}

/** Nadie repite personaje en la mesa; si el pedido está tomado, se ofrece uno de los gratuitos. @param {Player[]} seated @param {number} wanted */
function freeAvatar(seated, wanted) {
  const options = [wanted, ...CHARACTERS.flatMap(({ price }, i) => (price ? [] : [i]))];
  return options.find((avatar) => !seated.some((p) => p.avatar % AVATAR_COUNT === avatar % AVATAR_COUNT)) ?? wanted;
}

/** Aloja la sala: tiene la mesa, valida cada jugada y envía a cada persona solo lo que puede ver. */
export class HostSession extends Session {
  /** @type {Channel} */ #channel;
  /** @type {Table|null} */ #table = null;
  /** @type {Map<string, number>} */ #lastSeen = new Map();
  /** Última jugada aplicada por persona, para no repetirla si llega dos veces. @type {Map<string, number>} */ #acks = new Map();
  /** @type {ReturnType<typeof setInterval>|undefined} */ #heartbeat;
  /** Suelta el candado de pestaña única. @type {(() => void)|undefined} */ #release;
  #seq = 0;
  #lastBeat = Date.now();
  /** @type {Player[]} */ players;
  role = /** @type {const} */ ('host');

  /** @param {Player} me @param {string} code @param {SavedRoom|null} [saved] */
  constructor(me, code, saved = null) {
    super();
    this.code = code;
    this.players = saved?.players.map((p) => ({ ...p, online: p.kind === 'bot' || p.id === me.id })) ?? [{ ...me, online: true }];
    this.#seq = saved ? saved.seq + 1000 : 0; // salto para que nadie confunda una versión vieja con la nueva
    if (saved?.table) {
      this.#table = new Table({ ...saved.table, players: this.players }, (events) => this.#publish(events));
      this.snapshot = this.#table.snapshotFor(0);
      this.#listen();
    }
    this.#channel = new Channel(me.id);
  }

  get lobby() {
    return { code: this.code, players: this.players, started: Boolean(this.#table), seq: this.#seq };
  }

  async open() {
    this.#claimTab();
    this.#channel.on('message', (message) => this.#receive(message));
    this.#channel.on('link', (online) => {
      this.emit('link', online ? 'online' : 'connecting');
      if (online) this.#broadcastLobby();
    });
    this.#heartbeat = setInterval(() => this.#beat(), HEARTBEAT_MS);
    this.#persist();
    await this.#channel.open(this.code);
  }

  get canStart() {
    return this.players.length >= MIN_PLAYERS;
  }

  start() {
    if (this.#table || !this.canStart) return;
    this.#deal();
  }

  rematch() {
    this.#table?.close();
    // Quienes se fueron liberan su lugar antes de repartir de nuevo.
    this.players = this.players.filter((p) => p.kind === 'bot' || p.online);
    if (this.canStart) this.#deal();
    else this.openLobby();
  }

  /** Vuelve a la sala de espera, para sumar o cambiar gente entre partidas. */
  openLobby() {
    this.#table?.close();
    this.#table = null;
    this.snapshot = null;
    this.#seq += 1;
    this.players = this.players.map((p) => ({ ...p, autopilot: false }));
    this.#broadcastLobby();
  }

  /** @param {Player} bot */
  addBot(bot) {
    if (this.players.length >= MAX_PLAYERS || this.#table) return;
    this.players = [...this.players, { ...bot, online: true }];
    this.#broadcastLobby();
  }

  /** @param {string} id */
  remove(id) {
    if (this.#table || id === this.players[0].id) return;
    this.#channel.send('end', 'kicked', id);
    this.players = this.players.filter((p) => p.id !== id);
    this.#broadcastLobby();
  }

  /** Deja que la IA juegue los turnos de alguien desconectado hasta que vuelva. @param {number} seat */
  coverSeat(seat) {
    this.#table?.updatePlayer(seat, { autopilot: true });
  }

  /** @param {Action} action */
  act(action) { return this.#table?.act(0, action) ?? null; }

  /** @param {boolean} paused */
  setPaused(paused) { this.#table?.setPaused(paused ? this.players[0].name : null); }

  /** @param {number} emote */
  sendEmote(emote) { this.#relayEmote(0, emote); }

  close() {
    clearInterval(this.#heartbeat);
    this.#release?.();
    this.#table?.close();
    this.#channel.close();
    super.close();
  }

  leave() {
    local.remove(SAVE_KEY);
    this.#channel.send('end', 'closed').finally(() => this.close());
  }

  #deal() {
    this.#acks.clear();
    this.#table = Table.deal(this.players, (events) => this.#publish(events));
    this.#listen();
    this.#publish([]);
  }

  /** Si la misma sala se abre en otra pestaña, manda la más nueva. */
  #claimTab() {
    navigator.locks?.request(`cinco-luces:${this.code}`, { steal: true }, () =>
      new Promise((resolve) => { this.#release = () => resolve(null); }),
    ).catch(() => {
      this.emit('ended', 'taken-over');
      this.close();
    });
  }

  /** @param {import('../net/channel.js').Message} message */
  #receive({ from, type, data }) {
    const seat = this.players.findIndex((p) => p.id === from);
    if (type === 'hello') return this.#welcome(from, seat, data);
    if (seat < 0) return;
    this.#lastSeen.set(from, Date.now());
    this.#setPresence(seat, true);

    if (type === 'ping' && this.#table && data?.seq !== this.#seq) this.#sync(seat, []);
    else if (type === 'act' && this.#table) this.#applyRemote(seat, data);
    else if (type === 'pause') this.#table?.setPaused(data ? this.players[seat].name : null);
    else if (type === 'emote') this.#relayEmote(seat, Number(data) || 0);
    else if (type === 'leave') this.#dismiss(seat);
  }

  /** @param {string} id @param {number} seat @param {any} data */
  #welcome(id, seat, data) {
    this.#lastSeen.set(id, Date.now());
    if (seat < 0) {
      if (this.#table) return void this.#channel.send('end', 'started', id);
      if (this.players.length >= MAX_PLAYERS) return void this.#channel.send('end', 'full', id);
      this.players = [...this.players, {
        id, kind: 'human', online: true, name: cleanText(data?.name), avatar: freeAvatar(this.players, Number(data?.avatar) || 0),
      }];
    } else {
      if (!this.#table) {
        const others = this.players.filter((p) => p.id !== id);
        const changes = { name: cleanText(data?.name), avatar: freeAvatar(others, Number(data?.avatar) || 0) };
        this.players = this.players.map((p, i) => (i === seat ? { ...p, ...changes } : p));
      }
      this.#setPresence(seat, true);
    }
    this.#broadcastLobby();
    if (this.#table) this.#sync(this.players.findIndex((p) => p.id === id), []);
  }

  /** @param {number} seat @param {{ nonce: number, action: Action }} data */
  #applyRemote(seat, data) {
    const { id } = this.players[seat];
    if (!(data?.nonce > (this.#acks.get(id) ?? 0))) return this.#sync(seat, []);
    this.#acks.set(id, data.nonce);
    // Si no es válida, reenviar el estado real corrige la pantalla de quien la envió.
    if (this.#table?.act(seat, data.action)) this.#sync(seat, []);
  }

  /** @param {number} seat */
  #dismiss(seat) {
    if (this.#table) return this.#setPresence(seat, false);
    this.players = this.players.filter((_, i) => i !== seat);
    this.#broadcastLobby();
  }

  /** @param {number} seat @param {boolean} online */
  #setPresence(seat, online) {
    const player = this.players[seat];
    if (player.kind === 'bot' || (player.online === online && !(online && player.autopilot))) return;
    const changes = online ? { online, autopilot: false } : { online };
    this.players = this.players.map((p, i) => (i === seat ? { ...p, ...changes } : p));
    if (this.#table) this.#table.updatePlayer(seat, changes);
    else this.#broadcastLobby();
  }

  #beat() {
    this.#channel.send('beat', { seq: this.#seq, started: Boolean(this.#table) });
    const now = Date.now();
    // Si este teléfono estuvo dormido, el silencio fue nuestro: nadie más se desconectó.
    if (now - this.#lastBeat > OFFLINE_MS) this.#lastSeen.clear();
    this.#lastBeat = now;
    this.players.forEach((player, seat) => {
      if (seat === 0 || player.kind === 'bot' || !player.online) return;
      const seen = this.#lastSeen.get(player.id);
      if (seen === undefined) this.#lastSeen.set(player.id, now);
      else if (now - seen > OFFLINE_MS) this.#setPresence(seat, false);
    });
  }

  #listen() {
    if (this.#table) this.#table.onTalk = (seat, emote) => this.#relayEmote(seat, emote);
  }

  /** @param {number} seat @param {number} emote */
  #relayEmote(seat, emote) {
    this.#table?.hear(seat, emote);
    this.#channel.send('emote', { seat, emote });
    this.emit('emote', { seat, emote });
  }

  #broadcastLobby() {
    this.#persist();
    this.#channel.send('lobby', this.lobby);
    this.emit('lobby', this.lobby);
  }

  /** @param {GameEvent[]} events */
  #publish(events) {
    if (!this.#table) return;
    this.#seq += 1;
    this.players = this.#table.players;
    this.snapshot = this.#table.snapshotFor(0);
    this.#persist();
    this.players.forEach((player, seat) => { if (seat > 0 && player.kind === 'human') this.#sync(seat, events); });
    this.emit('game', { snapshot: this.snapshot, events });
  }

  /** @param {number} seat @param {GameEvent[]} events */
  #sync(seat, events) {
    if (!this.#table || seat < 0) return;
    const { id } = this.players[seat];
    this.#channel.send('sync', {
      seq: this.#seq, ack: this.#acks.get(id) ?? 0, events, snapshot: this.#table.snapshotFor(seat),
    }, id);
  }

  #persist() {
    local.set(SAVE_KEY, { code: this.code, players: this.players, table: this.#table?.save() ?? null, seq: this.#seq, at: Date.now() });
  }
}
