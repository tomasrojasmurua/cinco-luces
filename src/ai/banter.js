/**
 * Los bots también conversan: poco, y con sentido según lo que pasó en la mesa.
 *
 * @typedef {import('../core/types.js').Player} Player
 * @typedef {import('../core/types.js').GameEvent} GameEvent
 * @typedef {{ seat: number, emote: number, delay: number }} Line
 */
import { emoteId, STICKER } from '../core/emotes.js';

/** @template T @param {readonly T[]} items */
const pick = (items) => items[Math.floor(Math.random() * items.length)];

/** @param {Player[]} players @param {number} [except] */
const bots = (players, except = -1) => players.flatMap((p, seat) => (p.kind === 'bot' && seat !== except ? [seat] : []));

const AFTER_FAILURE = [emoteId('¿Te presto una vela?'), emoteId('Eso era puro farol'), STICKER.risa, STICKER.calavera];
const AFTER_MATCH = [emoteId('¡Qué buena pista!'), emoteId('Se me prendió la ampolleta'), STICKER.ampolleta];
const AFTER_CLUE = [emoteId('Ya casi las tengo'), emoteId('No me cuadra nada'), emoteId('Necesito más luz'), emoteId('Gracias por el dato'), STICKER.ojos];
const AFTER_WIN = [emoteId('Esta ronda era mía'), STICKER.corona, STICKER.fuego];
const ANSWERS = [emoteId('Si vieras lo que yo veo…'), emoteId('Estás a oscuras'), emoteId('Tacha con calma'), STICKER.risa, STICKER.ojos, STICKER.corazon];

/** @param {GameEvent[]} events @param {Player[]} players @returns {Line|null} */
export function banter(events, players) {
  const over = events.find((event) => event.type === 'over');
  if (over) return players[over.winner].kind === 'bot' ? { seat: over.winner, emote: pick(AFTER_WIN), delay: 900 } : null;
  const failure = events.find((event) => event.type === 'call' && !event.success);
  if (failure && failure.type === 'call') {
    const witnesses = bots(players, failure.seat);
    return witnesses.length ? { seat: pick(witnesses), emote: pick(AFTER_FAILURE), delay: 7000 } : null;
  }
  const clue = events.find((event) => event.type === 'sort' || event.type === 'compare');
  if (!clue || !('seat' in clue) || players[clue.seat].kind !== 'bot' || Math.random() > 0.16) return null;
  const matched = clue.type === 'compare' && clue.match;
  return { seat: clue.seat, emote: pick(matched ? AFTER_MATCH : AFTER_CLUE), delay: 2100 };
}

/** @param {number} seat @param {number} _emote @param {Player[]} players @returns {Line|null} */
export function reply(seat, _emote, players) {
  const others = bots(players, seat);
  if (players[seat]?.kind === 'bot' || !others.length || Math.random() > 0.55) return null;
  return { seat: pick(others), emote: pick(ANSWERS), delay: 1300 + Math.random() * 900 };
}
