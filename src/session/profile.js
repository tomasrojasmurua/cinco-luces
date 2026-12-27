/** Identidad y preferencias de quien juega en este dispositivo. */
import { local, tab } from './storage.js';

export const NAME_LENGTH = 10;
export const NOTE_MODES = /** @type {const} */ (['manual', 'visible', 'logic']);

/** @param {unknown} text */
export const cleanText = (text) =>
  (String(text ?? '').replace(/[^\p{L}\p{N} .\-_!]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH)) || 'Farolero';

const DEFAULTS = {
  name: '',
  avatar: 0,
  sound: true,
  music: true,
  vibration: true,
  notes: /** @type {typeof NOTE_MODES[number]} */ ('visible'),
  seenRules: false,
  soloRivals: 1,
  soloLevel: /** @type {import('../core/types.js').BotLevel} */ (1),
  wins: 0,
  games: 0,
};

/** @typedef {typeof DEFAULTS} Profile */

/** @type {Profile} */
export const profile = { ...DEFAULTS, ...local.get('profile', {}) };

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
