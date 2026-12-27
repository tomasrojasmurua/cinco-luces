import { MAX_PLAYERS } from '../../core/tiles.js';
import { profile } from '../../session/profile.js';
import { avatar, button, header, icon, iconButton, toast } from '../components.js';
import { h } from '../dom.js';
import { invitation, LINKS } from '../strings.js';
import { createBot } from './solo.js';

const SLOW_CONNECTION_MS = 12000;

/** @param {string} code */
const roomUrl = (code) => `${location.origin}${location.pathname}#sala=${code}`;

/** @param {string} text */
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Copiado');
  } catch {
    toast(text);
  }
}

/**
 * Sala de espera, para quien aloja y para quien llega.
 * @param {import('../app.js').App} app
 * @param {import('../../session/host.js').HostSession | import('../../session/guest.js').GuestSession} session
 */
export function lobbyScreen(app, session) {
  const { code } = session;
  const host = session.role === 'host' ? /** @type {import('../../session/host.js').HostSession} */ (session) : null;
  const url = roomUrl(code);
  const seats = h('ul', { class: 'seats' });
  const status = h('p', { class: 'status', role: 'status' }, 'Conectando…');
  const start = button('Empezar', () => host?.start(), { tone: 'gold', wide: true, icon: 'play' });

  /** @param {number} free */
  const freeRow = (free) => h('li', { class: 'seat empty' }, h('span', { class: 'avatar' }),
    h('span', { class: 'seat-name' }, free === 1 ? '1 lugar libre' : `${free} lugares libres`),
    host && button('IA', () => host.addBot(createBot(host.players, profile.soloLevel)), { icon: 'plus' }));

  /** @param {import('../../core/types.js').Player} player @param {number} i */
  const seatRow = (player, i) => h('li', { class: `seat${player.online ? '' : ' offline'}` }, avatar(player.avatar),
      h('span', { class: 'seat-name' }, player.name),
      i === 0 && icon('crown', '#ffcf5c'),
      !player.online && icon('offline', '#ff9d80'),
      host && i > 0 && iconButton('close', `Quitar a ${player.name}`, () => host.remove(player.id)));

  /** @param {import('../../core/types.js').Player[]} players */
  const render = (players) => {
    seats.replaceChildren(...players.map(seatRow), ...(players.length < MAX_PLAYERS ? [freeRow(MAX_PLAYERS - players.length)] : []));
    start.disabled = players.length < 2;
    if (host) status.textContent = players.length < 2 ? 'Invita a alguien para empezar' : '¡Listos!';
    else if (players.length) status.textContent = `${players[0].name} empieza la partida`;
  };
  render(session.lobby?.players ?? []);
  session.on('lobby', ({ players }) => render(players));
  session.on('link', (link) => {
    if (link === 'connecting') status.textContent = 'Conectando…';
    else if (link === 'waiting-host' && !host && session.lobby) status.textContent = LINKS['waiting-host'];
    else render(session.lobby?.players ?? []);
  });
  if (host) status.textContent = 'Conectando…';
  setTimeout(() => {
    if (!status.isConnected) return;
    if (status.textContent === 'Conectando…') status.textContent = 'Sin conexión. Revisa tu internet';
    else if (!host && !session.lobby) status.textContent = 'Nadie responde. ¿Está bien el código?';
  }, SLOW_CONNECTION_MS);

  return h('section', { class: 'screen lobby' },
    header('Sala', () => app.leaveRoom()),
    h('button', { class: 'room-code', type: 'button', 'aria-label': `Copiar código ${code}`, onclick: () => copy(code) },
      [...code].map((char) => h('span', null, char)), icon('copy')),
    h('div', { class: 'row' },
      h('a', { class: 'button teal whatsapp', href: `https://wa.me/?text=${encodeURIComponent(invitation(url, code))}`, target: '_blank', rel: 'noopener' }, icon('chat'), h('span', null, 'WhatsApp')),
      button('Copiar', () => copy(url), { icon: 'copy' })),
    seats, status, host && start);
}
