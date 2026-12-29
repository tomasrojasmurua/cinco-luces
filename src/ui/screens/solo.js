import { AVATAR_COUNT, avatarName } from '../../art/avatars.js';
import { MAX_PLAYERS } from '../../core/tiles.js';
import { asPlayer, profile, updateProfile } from '../../session/profile.js';
import { button, choice, header } from '../components.js';
import { h } from '../dom.js';
import { avatarPicker } from '../settings.js';
import { LEVEL_NAMES } from '../strings.js';

/**
 * Bot con un personaje que no esté en la mesa.
 * @param {import('../../core/types.js').Player[]} seated @param {import('../../core/types.js').BotLevel} level
 * @returns {import('../../core/types.js').Player}
 */
export function createBot(seated, level) {
  const free = Array.from({ length: AVATAR_COUNT }, (_, i) => i).filter((i) => !seated.some((p) => p.avatar === i));
  const face = free[Math.floor(Math.random() * free.length)];
  return { id: crypto.randomUUID(), name: avatarName(face), avatar: face, kind: 'bot', level, online: true };
}

/** @param {import('../app.js').App} app */
export function soloScreen(app) {
  const start = () => {
    const players = [{ ...asPlayer(), name: profile.name.trim() || 'Tú' }];
    while (players.length <= profile.soloRivals) players.push(createBot(players, profile.soloLevel));
    app.startSolo(players);
  };
  return h('section', { class: 'screen setup' },
    header('Contra la IA', () => app.goHome()),
    h('div', { class: 'panel' },
      h('span', { class: 'label' }, 'Tu personaje'), avatarPicker(() => app.goCharacters(() => app.goSolo())),
      choice('Rivales', Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => i + 1).map((value) => ({ value, label: String(value) })), profile.soloRivals, (soloRivals) => updateProfile({ soloRivals })),
      choice('Dificultad', LEVEL_NAMES.map((label, value) => ({ value: /** @type {import('../../core/types.js').BotLevel} */ (value), label })), profile.soloLevel, (soloLevel) => updateProfile({ soloLevel }))),
    button('Jugar', start, { tone: 'gold', wide: true, icon: 'play' }));
}
