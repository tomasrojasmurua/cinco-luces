/** Código de sala, y cifrado derivado de él: el servidor intermediario solo ve bytes ilegibles. */
import { concat } from './mqtt.js';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0/O, 1/I/L
export const CODE_LENGTH = 5;
const ITERATIONS = 60000;
const IV_LENGTH = 12;

export const createCode = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(CODE_LENGTH)), (n) => ALPHABET[n % ALPHABET.length]).join('');

/** @param {string} text */
export const cleanCode = (text) =>
  [...text.toUpperCase()].filter((c) => ALPHABET.includes(c)).join('').slice(0, CODE_LENGTH);

/** @param {string} code */
export async function deriveSecret(code) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('cinco-luces/v1'), iterations: ITERATIONS }, base, 384));
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const topic = `cincoluces/2/${Array.from(bits.slice(32), (b) => b.toString(16).padStart(2, '0')).join('')}`;

  return {
    topic,
    /** @param {unknown} message */
    async seal(message) {
      const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
      const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(message)));
      return concat(iv, new Uint8Array(data));
    },
    /** @param {Uint8Array} bytes @returns {Promise<any>} null si no se puede leer */
    async open(bytes) {
      try {
        const data = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: bytes.slice(0, IV_LENGTH) }, key, bytes.slice(IV_LENGTH));
        return JSON.parse(new TextDecoder().decode(data));
      } catch {
        return null;
      }
    },
  };
}
