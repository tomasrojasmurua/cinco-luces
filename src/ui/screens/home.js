import { logoLantern, logoTop } from '../../art/logo.js';
import { savedSeat } from '../../session/guest.js';
import { savedRoom } from '../../session/host.js';
import { savedSolo } from '../../session/solo.js';
import { profile } from '../../session/profile.js';
import { play } from '../../audio/audio.js';
import { avatar, button, coins } from '../components.js';
import { h } from '../dom.js';
import { openRules } from '../rules.js';
import { openSettings } from '../settings.js';

const logo = () => h('h1', { class: 'logo', 'aria-label': 'Cinco Luces' },
  h('img', { src: logoTop(), alt: '', class: 'logo-top' }),
  h('span', { class: 'logo-lights' }, [0, 1, 2, 3, 4].map((i) => h('span', { style: `--i:${i}` },
    h('img', { src: logoLantern(i, false), alt: '' }), h('img', { src: logoLantern(i, true), alt: '', class: 'lit' })))));

/** @param {import('../app.js').App} app */
export function homeScreen(app) {
  const room = savedRoom();
  const seat = savedSeat();
  return h('section', { class: 'screen home' },
    h('header', { class: 'home-top' },
      h('button', { type: 'button', class: 'home-face', onclick: () => { play('tap'); app.goCharacters(); } }, avatar(profile.avatar), h('span', null, 'Personajes')),
      coins(profile.coins)),
    logo(),
    h('nav', { class: 'menu' },
      room && button(`Volver a sala ${room.code}`, () => app.resumeRoom(room), { tone: 'gold', wide: true, icon: 'play' }),
      !room && seat && button(`Volver a sala ${seat.code}`, () => app.joinRoom(seat.code, seat.me.id), { tone: 'gold', wide: true, icon: 'play' }),
      savedSolo() && button('Continuar', () => app.resumeSolo(), { tone: 'gold', wide: true, icon: 'play' }),
      button('Con amigos', () => app.goOnline(), { tone: 'coral', wide: true, icon: 'people' }),
      button('Contra la IA', () => app.goSolo(), { wide: true, icon: 'bot' }),
      h('div', { class: 'row shortcuts' },
        button('Paisajes', () => app.goGallery(), { icon: 'mountain' }),
        button('Reglas', () => openRules(), { icon: 'help' }),
        button('Ajustes', () => openSettings(), { icon: 'gear' }))));
}
