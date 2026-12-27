/**
 * Canal de una sala. Mantiene varias rutas públicas abiertas a la vez y descarta duplicados,
 * así una caída o un bloqueo de red en una de ellas no corta la partida.
 */
import { Emitter } from '../session/emitter.js';
import { MqttConnection } from './mqtt.js';
import { deriveSecret } from './secret.js';

const RELAYS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
  'wss://mqtt.eclipseprojects.io/mqtt', // puerto 443: pasa por redes restrictivas
];
const MAX_RETRY_MS = 15000;
const MEMORY = 400;
/** Tras este tiempo en segundo plano el sistema suele matar las conexiones sin avisar. */
const STALE_MS = 8000;

/** En desarrollo local, `?relay=ws://localhost:9001` usa el servidor de pruebas. */
function relayUrls() {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const override = local && new URLSearchParams(location.search).get('relay');
  return override ? [override] : RELAYS;
}

/**
 * @typedef {{ id: string, from: string, to: string|null, type: string, data: any }} Message
 * @extends {Emitter<{ message: Message, link: boolean }>}
 */
export class Channel extends Emitter {
  /** @type {Map<string, { connection: MqttConnection|null, retry: number, timer: any }>} */
  #routes = new Map();
  /** @type {Set<string>} */ #seen = new Set();
  /** @type {Awaited<ReturnType<typeof deriveSecret>>|null} */ #secret = null;
  #closed = false;
  #online = false;
  #hiddenAt = 0;
  #wake = () => {
    if (document.visibilityState !== 'visible') {
      this.#hiddenAt = Date.now();
      return;
    }
    this.#reconnectNow(this.#hiddenAt > 0 && Date.now() - this.#hiddenAt > STALE_MS);
    this.#hiddenAt = 0;
  };

  /** @param {string} me */
  constructor(me) {
    super();
    this.me = me;
  }

  /** @param {string} code */
  async open(code) {
    this.#secret = await deriveSecret(code);
    if (this.#closed) return;
    document.addEventListener('visibilitychange', this.#wake);
    addEventListener('online', this.#wake);
    for (const url of relayUrls()) {
      this.#routes.set(url, { connection: null, retry: 0, timer: 0 });
      this.#connect(url);
    }
  }

  /** @param {string} type @param {any} [data] @param {string|null} [to] */
  async send(type, data = null, to = null) {
    if (!this.#secret || this.#closed) return;
    const id = crypto.randomUUID();
    this.#remember(id);
    const bytes = await this.#secret.seal({ id, from: this.me, to, type, data });
    for (const { connection } of this.#routes.values()) connection?.publish(bytes);
  }

  close() {
    this.#closed = true;
    document.removeEventListener('visibilitychange', this.#wake);
    removeEventListener('online', this.#wake);
    for (const route of this.#routes.values()) {
      clearTimeout(route.timer);
      route.connection?.close();
    }
    this.clear();
  }

  /** @param {string} url */
  #connect(url) {
    const route = this.#routes.get(url);
    if (!route || this.#closed || !this.#secret) return;
    clearTimeout(route.timer);
    const scheduleRetry = () => {
      route.connection = null;
      this.#updateLink();
      if (this.#closed) return;
      const wait = Math.min(MAX_RETRY_MS, 800 * 2 ** route.retry++);
      route.timer = setTimeout(() => this.#connect(url), wait);
    };
    try {
      route.connection = new MqttConnection(url, this.#secret.topic, {
        onReady: () => {
          route.retry = 0;
          this.#updateLink();
        },
        onMessage: (payload) => this.#receive(payload),
        onClose: scheduleRetry,
      });
    } catch {
      scheduleRetry();
    }
  }

  /** Al volver de otra app (por ejemplo WhatsApp) no espera el siguiente reintento. @param {boolean} stale */
  #reconnectNow(stale) {
    for (const [url, route] of this.#routes) {
      if (stale) route.connection?.close();
      if (!route.connection) {
        route.retry = 0;
        this.#connect(url);
      }
    }
    if (this.#online) this.emit('link', true);
  }

  #updateLink() {
    const online = [...this.#routes.values()].some(({ connection }) => connection?.ready);
    if (online === this.#online) return;
    this.#online = online;
    this.emit('link', online);
  }

  /** @param {Uint8Array} payload */
  async #receive(payload) {
    const message = await this.#secret?.open(payload);
    if (!message || this.#closed || this.#seen.has(message.id)) return;
    this.#remember(message.id);
    if (message.from !== this.me && (message.to === null || message.to === this.me)) this.emit('message', message);
  }

  /** @param {string} id */
  #remember(id) {
    this.#seen.add(id);
    if (this.#seen.size > MEMORY) this.#seen.delete(this.#seen.values().next().value ?? '');
  }
}
