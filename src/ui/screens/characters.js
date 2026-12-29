import { avatarUrl, character, CHARACTERS } from '../../art/avatars.js';
import { play, vibrate } from '../../audio/audio.js';
import { profile, updateProfile } from '../../session/profile.js';
import { buyCharacter, ownsCharacter } from '../../session/rewards.js';
import { button, coins, icon, iconButton } from '../components.js';
import { h } from '../dom.js';

/** Vitrina de personajes: arriba el elegido en grande, abajo todos. @param {import('../app.js').App} app @param {() => void} onBack */
export function charactersScreen(app, onBack) {
  let shown = profile.avatar;
  const purse = h('span', { class: 'purse' });
  const face = h('img', { class: 'hero-face', alt: '' });
  const words = h('div', { class: 'hero-words' });
  const action = h('div', { class: 'hero-action' });

  const cells = CHARACTERS.map(({ name }, i) => h('button', {
    type: 'button', class: 'face-cell', 'aria-label': name, onclick: () => { play('select'); shown = i; render(); },
  }, h('img', { src: avatarUrl(i), alt: '', loading: 'lazy' }), h('span', { class: 'face-tag' })));

  const choose = () => {
    updateProfile({ avatar: shown });
    play('turn');
    render('happy');
  };
  const purchase = () => {
    if (!buyCharacter(shown)) return;
    vibrate([30, 40, 80]);
    app.scene.celebrate(4);
    play('win');
    choose();
  };

  const actionFor = () => {
    const { price } = character(shown);
    if (ownsCharacter(shown)) return profile.avatar === shown ? button('En uso', () => {}, { wide: true, disabled: true }) : button('Jugar con este', choose, { tone: 'gold', wide: true });
    const missing = price - profile.coins;
    return missing > 0
      ? h('div', { class: 'locked' }, icon('lock', '#ffe28a'), h('span', null, `Te faltan ${missing}`), coins(price))
      : button(`Comprar por ${price}`, purchase, { tone: 'gold', wide: true, icon: 'coin' });
  };

  /** @param {import('../../art/avatars.js').Mood} [mood] */
  function render(mood = 'open') {
    const { name, motto } = character(shown);
    purse.replaceChildren(coins(profile.coins));
    face.src = avatarUrl(shown, mood);
    words.replaceChildren(h('h2', null, name), h('p', { class: 'hint' }, motto));
    action.replaceChildren(actionFor());
    cells.forEach((cell, i) => {
      const owned = ownsCharacter(i);
      cell.classList.toggle('shown', i === shown);
      cell.classList.toggle('owned', owned);
      cell.setAttribute('aria-pressed', String(i === shown));
      cell.lastElementChild?.replaceChildren(owned ? (i === profile.avatar ? '✓' : '') : String(CHARACTERS[i].price));
    });
  }

  render();
  return h('section', { class: 'screen characters' },
    h('header', { class: 'header' }, iconButton('back', 'Volver', onBack), h('h1', null, 'Personajes'), purse),
    h('div', { class: 'panel hero' }, face, words, action),
    h('div', { class: 'face-grid' }, cells));
}
