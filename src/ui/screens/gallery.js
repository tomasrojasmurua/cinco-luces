import { COLLECTIONS, LANDSCAPES } from '../../art/landscapes/index.js';
import { play, vibrate } from '../../audio/audio.js';
import { profile, updateProfile } from '../../session/profile.js';
import { buy, currentLandscape, owns } from '../../session/rewards.js';
import { button, coins, icon, iconButton } from '../components.js';
import { h } from '../dom.js';
import { dress } from '../theme.js';

const SWIPE_PX = 45;

/** El fondo de la pantalla es la vitrina: cada paisaje se recorre a tamaño real. @param {import('../app.js').App} app */
export function galleryScreen(app) {
  let index = LANDSCAPES.indexOf(currentLandscape());
  const purse = h('span', { class: 'purse' });
  const card = h('div', { class: 'panel gallery-card' });
  const dots = h('div', { class: 'dots', 'aria-hidden': 'true' });
  const tabs = h('div', { class: 'segments', role: 'group', 'aria-label': 'Colecciones' }, COLLECTIONS.map(([id, label]) =>
    h('button', { type: 'button', class: 'segment', 'data-collection': id, onclick: () => open(LANDSCAPES.findIndex(({ collection }) => collection === id)) }, label)));

  const leave = () => {
    const chosen = currentLandscape();
    app.scene.show(chosen).then(() => app.scene.tidy());
    dress(chosen);
    app.goHome();
  };

  const choose = (/** @type {string} */ id) => {
    updateProfile({ landscape: id });
    play('turn');
    render();
  };

  const purchase = (/** @type {string} */ id) => {
    if (!buy(id)) return;
    vibrate([30, 40, 80]);
    play('win');
    app.scene.celebrate(5);
    app.scene.releaseMany(15);
    choose(id);
  };

  const action = () => {
    const { id, price } = LANDSCAPES[index];
    if (profile.landscape === id && owns(id)) return button('En uso', () => {}, { wide: true, disabled: true });
    if (owns(id)) return button('Usar este', () => choose(id), { tone: 'gold', wide: true });
    const missing = price - profile.coins;
    return missing > 0
      ? h('div', { class: 'locked' }, icon('lock', '#ffe28a'), h('span', null, `Te faltan ${missing}`), coins(price))
      : button(`Comprar por ${price}`, () => purchase(id), { tone: 'gold', wide: true, icon: 'coin' });
  };

  function render() {
    const { name, motto, collection } = LANDSCAPES[index];
    purse.replaceChildren(coins(profile.coins));
    card.replaceChildren(h('h2', null, name), h('p', { class: 'hint' }, motto), action());
    const siblings = LANDSCAPES.filter((landscape) => landscape.collection === collection);
    dots.replaceChildren(...siblings.map(({ id }) => h('i', { class: `${owns(id) ? 'owned' : ''} ${id === LANDSCAPES[index].id ? 'on' : ''}` })));
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(/** @type {HTMLElement} */ (tab).dataset.collection === collection));
  }

  const neighbor = (/** @type {number} */ step) => LANDSCAPES[(index + step + LANDSCAPES.length) % LANDSCAPES.length];
  /** Muestra el actual y deja listos los de al lado, para que pasar sea inmediato. */
  const exhibit = () => {
    app.scene.show(LANDSCAPES[index]);
    app.scene.prepare([neighbor(1), neighbor(-1)]);
    dress(LANDSCAPES[index]);
  };

  const open = (/** @type {number} */ next) => {
    if (next === index) return;
    index = next;
    play('select');
    render();
    exhibit();
  };
  const move = (/** @type {number} */ step) => open((index + step + LANDSCAPES.length) % LANDSCAPES.length);

  let startX = 0;
  const screen = h('section', {
    class: 'screen gallery',
    onpointerdown: (/** @type {PointerEvent} */ event) => { startX = event.clientX; },
    onpointerup: (/** @type {PointerEvent} */ event) => {
      const dx = event.clientX - startX;
      if (Math.abs(dx) > SWIPE_PX) move(dx < 0 ? 1 : -1);
    },
  },
  h('header', { class: 'header' }, iconButton('back', 'Volver', leave), h('h1', null, 'Paisajes'), purse),
  tabs,
  h('div', { class: 'gallery-view' }, iconButton('back', 'Anterior', () => move(-1)), h('span', { class: 'mirrored' }, iconButton('back', 'Siguiente', () => move(1)))),
  dots, card);
  render();
  exhibit();
  return screen;
}
