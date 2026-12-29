/** Monedas: se ganan ganando y se gastan en paisajes y personajes. */
import { character } from '../art/avatars.js';
import { LANDSCAPES, landscapeById } from '../art/landscapes/index.js';
import { profile, updateProfile } from './profile.js';

const BASE = 10;
const PER_RIVAL = 5;
const PER_FRIEND = 10;
const LEVEL_BONUS = [0, 5, 15];

/**
 * Premio por ganar: más rivales, amigos de verdad y una IA más dura valen más.
 * @param {import('../core/types.js').Player[]} players @param {number} me
 */
export function prizeFor(players, me) {
  const rivals = players.filter((_, seat) => seat !== me);
  const friends = rivals.filter((p) => p.kind === 'human').length;
  const toughest = Math.max(0, ...rivals.map((p) => (p.kind === 'bot' ? LEVEL_BONUS[p.level ?? 1] : 0)));
  return BASE + rivals.length * PER_RIVAL + friends * PER_FRIEND + toughest;
}

/** Paga una sola vez por partida. Devuelve lo ganado. @param {string} gameId @param {number} prize */
export function collect(gameId, prize) {
  if (profile.paidGame === gameId) return 0;
  updateProfile({ paidGame: gameId, coins: profile.coins + prize });
  return prize;
}

/** @param {string} key @param {number} price */
const has = (key, price) => price === 0 || profile.owned.includes(key);

/** @param {string} key @param {number} price */
function purchase(key, price) {
  if (has(key, price) || profile.coins < price) return false;
  updateProfile({ coins: profile.coins - price, owned: [...profile.owned, key] });
  return true;
}

/** @param {string} id */
export const owns = (id) => has(id, landscapeById(id).price);
/** @param {string} id */
export const buy = (id) => purchase(id, landscapeById(id).price);

const characterKey = (/** @type {number} */ index) => `personaje:${character(index).id}`;
/** @param {number} index */
export const ownsCharacter = (index) => has(characterKey(index), character(index).price);
/** @param {number} index */
export const buyCharacter = (index) => purchase(characterKey(index), character(index).price);

/** Paisaje en uso, si todavía es tuyo. */
export const currentLandscape = () => (owns(profile.landscape) ? landscapeById(profile.landscape) : LANDSCAPES[0]);
