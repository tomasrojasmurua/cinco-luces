/**
 * Cliente MQTT 3.1.1 mínimo sobre WebSocket: conectar, suscribir y publicar con QoS 0.
 * Es todo lo que necesita una sala y evita cargar una librería externa.
 */
const PACKET = { CONNECT: 0x10, CONNACK: 2, PUBLISH: 3, SUBSCRIBE: 0x82, PINGREQ: 0xc0 };
const KEEP_ALIVE_S = 30;
const CONNECT_TIMEOUT_MS = 8000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** @param {...(Uint8Array|number[])} parts */
export function concat(...parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** @param {string} text */
function utf8(text) {
  const bytes = encoder.encode(text);
  return concat([bytes.length >> 8, bytes.length & 255], bytes);
}

/** @param {number} type @param {Uint8Array} body */
export function packet(type, body) {
  const length = [];
  let n = body.length;
  do {
    length.push((n % 128) | (n > 127 ? 128 : 0));
    n = Math.floor(n / 128);
  } while (n > 0);
  return concat([type, ...length], body);
}

/** Separa los paquetes completos de un búfer. @param {Uint8Array} buffer */
export function readPackets(buffer) {
  /** @type {{ type: number, flags: number, body: Uint8Array }[]} */
  const packets = [];
  let start = 0;
  while (start + 2 <= buffer.length) {
    let length = 0;
    let shift = 0;
    let cursor = start + 1;
    let byte;
    do {
      if (cursor >= buffer.length) return { packets, rest: buffer.slice(start) };
      byte = buffer[cursor++];
      length += (byte & 127) << shift;
      shift += 7;
    } while (byte & 128 && shift < 28);
    if (cursor + length > buffer.length) break;
    packets.push({ type: buffer[start] >> 4, flags: buffer[start] & 15, body: buffer.slice(cursor, cursor + length) });
    start = cursor + length;
  }
  return { packets, rest: buffer.slice(start) };
}

export class MqttConnection {
  /** @type {WebSocket} */ #socket;
  /** @type {Uint8Array} */ #buffer = new Uint8Array(0);
  /** @type {ReturnType<typeof setInterval>|undefined} */ #ping;
  #lastSeen = Date.now();
  #closed = false;
  ready = false;

  /**
   * @param {string} url
   * @param {string} topic
   * @param {{ onReady: () => void, onMessage: (payload: Uint8Array) => void, onClose: () => void }} handlers
   */
  constructor(url, topic, handlers) {
    this.topic = topic;
    this.handlers = handlers;
    this.#socket = new WebSocket(url, 'mqtt');
    this.#socket.binaryType = 'arraybuffer';
    const timeout = setTimeout(() => { if (!this.ready) this.close(); }, CONNECT_TIMEOUT_MS);
    this.#socket.onopen = () => this.#connect();
    this.#socket.onmessage = ({ data }) => this.#receive(new Uint8Array(data));
    this.#socket.onerror = () => this.close();
    this.#socket.onclose = () => {
      clearTimeout(timeout);
      this.close();
    };
  }

  /** @param {Uint8Array} payload */
  publish(payload) {
    if (this.ready) this.#send(packet(PACKET.PUBLISH << 4, concat(utf8(this.topic), payload)));
  }

  close() {
    if (this.#closed) return;
    this.#closed = true;
    this.ready = false;
    clearInterval(this.#ping);
    this.#socket.close();
    this.handlers.onClose();
  }

  #connect() {
    const clientId = `cl${crypto.randomUUID().replaceAll('-', '').slice(0, 20)}`;
    this.#send(packet(PACKET.CONNECT, concat(utf8('MQTT'), [4, 2, 0, KEEP_ALIVE_S], utf8(clientId))));
    this.#ping = setInterval(() => {
      if (Date.now() - this.#lastSeen > KEEP_ALIVE_S * 1500) this.close();
      else this.#send(new Uint8Array([PACKET.PINGREQ, 0]));
    }, (KEEP_ALIVE_S * 1000) / 2);
  }

  /** @param {Uint8Array} bytes */
  #send(bytes) {
    if (this.#socket.readyState === WebSocket.OPEN) this.#socket.send(/** @type {Uint8Array<ArrayBuffer>} */ (bytes));
  }

  /** @param {Uint8Array} chunk */
  #receive(chunk) {
    this.#lastSeen = Date.now();
    const { packets, rest } = readPackets(concat(this.#buffer, chunk));
    this.#buffer = rest;
    for (const { type, flags, body } of packets) {
      if (type === PACKET.CONNACK) {
        if (body[1] !== 0) return this.close();
        this.#send(packet(PACKET.SUBSCRIBE, concat([0, 1], utf8(this.topic), [0])));
      } else if (type === 9) { // SUBACK
        this.ready = true;
        this.handlers.onReady();
      } else if (type === PACKET.PUBLISH) {
        const topicLength = (body[0] << 8) | body[1];
        const headerLength = 2 + topicLength + (flags & 6 ? 2 : 0);
        if (decoder.decode(body.slice(2, 2 + topicLength)) === this.topic) this.handlers.onMessage(body.slice(headerLength));
      }
    }
  }
}
