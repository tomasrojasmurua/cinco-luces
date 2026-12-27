/**
 * Servidor MQTT sobre WebSocket en memoria, solo para desarrollo y pruebas sin internet.
 * Uso: node tools/relay.mjs → abrir el juego con ?relay=ws://localhost:9001
 */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { concat, packet, readPackets } from '../src/net/mqtt.js';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
/** Red mala a propósito: LOSS=0.2 JITTER=400 node tools/relay.mjs */
const LOSS = Number(process.env.LOSS ?? 0);
const JITTER_MS = Number(process.env.JITTER ?? 0);
/** @type {Map<import('node:stream').Duplex, Set<string>>} */
const clients = new Map();

function frame(payload) {
  const size = payload.length;
  const head = size < 126 ? [0x82, size] : [0x82, 126, size >> 8, size & 255];
  return Buffer.from(concat(head, payload));
}

/** Extrae los mensajes completos de un búfer de WebSocket. */
function readFrames(buffer) {
  const messages = [];
  let at = 0;
  while (at + 6 <= buffer.length) {
    const opcode = buffer[at] & 15;
    let size = buffer[at + 1] & 127;
    let head = at + 2;
    if (size === 126) { size = buffer.readUInt16BE(head); head += 2; }
    if (head + 4 + size > buffer.length) break;
    const mask = buffer.subarray(head, head + 4);
    messages.push({ opcode, data: Uint8Array.from(buffer.subarray(head + 4, head + 4 + size), (b, i) => b ^ mask[i & 3]) });
    at = head + 4 + size;
  }
  return { messages, rest: buffer.subarray(at) };
}

function handle(socket, { type, body }) {
  const reply = (bytes) => socket.write(frame(bytes));
  const text = (from) => Buffer.from(body.slice(from + 2, from + 2 + ((body[from] << 8) | body[from + 1]))).toString();
  if (type === 1) reply(packet(0x20, new Uint8Array([0, 0])));
  else if (type === 8) { clients.get(socket)?.add(text(2)); reply(packet(0x90, new Uint8Array([body[0], body[1], 0]))); }
  else if (type === 12) reply(new Uint8Array([0xd0, 0]));
  else if (type === 3) {
    for (const [other, topics] of clients) {
      if (!topics.has(text(0)) || Math.random() < LOSS) continue;
      const send = () => { if (!other.destroyed) other.write(frame(packet(0x30, body))); };
      setTimeout(send, Math.random() * JITTER_MS);
      if (Math.random() < LOSS) setTimeout(send, Math.random() * JITTER_MS * 2); // duplicado
    }
  }
}

const server = createServer();
server.on('upgrade', (request, socket) => {
  const accept = createHash('sha1').update(request.headers['sec-websocket-key'] + GUID).digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\nSec-WebSocket-Protocol: mqtt\r\n\r\n`);
  clients.set(socket, new Set());
  let raw = Buffer.alloc(0);
  let mqtt = new Uint8Array(0);
  socket.on('data', (chunk) => {
    const frames = readFrames(Buffer.concat([raw, chunk]));
    raw = frames.rest;
    for (const { opcode, data } of frames.messages) {
      if (opcode === 8) return socket.end();
      const { packets, rest } = readPackets(concat(mqtt, data));
      mqtt = rest;
      packets.forEach((p) => handle(socket, p));
    }
  });
  socket.on('error', () => {});
  socket.on('close', () => clients.delete(socket));
});
const port = Number(process.env.RELAY_PORT ?? 9001);
server.listen(port, () => console.log(`Relevo de pruebas en ws://localhost:${port}`));
