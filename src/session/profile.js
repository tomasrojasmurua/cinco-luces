/** Identidad y preferencias de quien juega en este dispositivo. */
import { MAX_PLAYERS } from '../core/tiles.js';
import { local, tab } from './storage.js';

export const NAME_LENGTH = 10;

/** @param {unknown} text */
export const cleanText = (text) =>
  (String(text ?? '').replace(/[^\p{L}\p{N} .\-_!]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH)) || 'Farolero';

const DEFAULTS = {
  name: '',
  avatar: 0,
  sound: true,
  music: true,
  vibration: true,
  seenRules: false,
  soloRivals: 1,
  soloLevel: /** @type {import('../core/types.js').BotLevel} */ (1),
  wins: 0,
  coins: 0,
  /** Paisajes y personajes comprados. */ owned: /** @type {string[]} */ ([]),
  landscape: 'laguna',
  /** Última partida cobrada: recargar el resultado no paga dos veces. */ paidGame: '',
  games: 0,
};

/** @typedef {typeof DEFAULTS} Profile */

/** @type {Profile} */
export const profile = { ...DEFAULTS, ...local.get('profile', {}) };

profile.soloRivals = Math.min(profile.soloRivals, MAX_PLAYERS - 1);

/** @param {Partial<Profile>} changes */
export function updateProfile(changes) {
  Object.assign(profile, changes);
  local.set('profile', profile);
}

/** Identificador estable por pestaña: sobrevive a recargas. */
export function clientId() {
  const id = tab.get('id', '') || crypto.randomUUID();
  tab.set('id', id);
  return id;
}

/** @param {string} [id] @returns {import('../core/types.js').Player} */
export const asPlayer = (id = clientId()) => ({
  id, name: cleanText(profile.name), avatar: profile.avatar, kind: 'human', online: true,
});
