/** Lo que se dice en la mesa. Los números viajan por la red: agregar siempre al final de cada lista. */

/** @typedef {{ name: string, phrases: string[] }} Mood */

/** @type {Mood[]} */
export const MOODS = [
  { name: 'Lucirse', phrases: ['Ya casi las tengo', 'Se me prendió la ampolleta', 'Canto en la próxima', 'Mis luces brillan solas', 'Esta ronda era mía'] },
  { name: 'Molestar', phrases: ['Si vieras lo que yo veo…', 'Eso era puro farol', '¿Te presto una vela?', 'Estás a oscuras', 'Pasa el turno, po'] },
  { name: 'Opinar', phrases: ['¡Qué buena pista!', 'Ese número me servía', 'Gracias por el dato', 'Tacha con calma', 'Tibio, tibio…'] },
  { name: 'Sufrir', phrases: ['Taché el que no era', 'No me cuadra nada', 'Necesito más luz', 'Mi libreta es un caos', '¿Quién apagó la luz?'] },
];

const PHRASES = MOODS.flatMap(({ phrases }) => phrases);
const STICKER_BASE = 100;

/** Stickers dibujados en art/stickers.js, en el mismo orden. */
export const STICKER_NAMES = /** @type {const} */ (['risa', 'fuego', 'ampolleta', 'ojos', 'calavera', 'corona', 'caracol', 'corazon']);

export const STICKER = /** @type {Record<typeof STICKER_NAMES[number], number>} */ (
  Object.fromEntries(STICKER_NAMES.map((name, i) => [name, STICKER_BASE + i])));

/** @param {string} phrase */
export const emoteId = (phrase) => PHRASES.indexOf(phrase);

/** @param {number} id @returns {{ text: string }|{ sticker: number }|null} */
export function readEmote(id) {
  if (PHRASES[id]) return { text: PHRASES[id] };
  const sticker = id - STICKER_BASE;
  return STICKER_NAMES[sticker] ? { sticker } : null;
}
