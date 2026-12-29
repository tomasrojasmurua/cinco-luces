/** El paisaje sin nada encima: la mesa espera fuera de la pantalla y entra cuando corresponde. */
import { h, reducedMotion, wait } from './dom.js';

const WELCOME_MS = 2300;
const ENTER_MS = 460;
const STAGGER_MS = 50;

/** Retira la mesa y deja el paisaje solo. @param {HTMLElement} game */
export function clearTable(game) { game.classList.add('away'); }

/** Trae la mesa: lo de arriba baja y lo de abajo sube, desde los bordes hacia el centro. @param {HTMLElement} game */
export async function setTable(game) {
  game.classList.remove('away');
  if (reducedMotion()) return;
  const pieces = /** @type {HTMLElement[]} */ ([...game.children]).filter((piece) => !piece.classList.contains('vista'));
  pieces.forEach((piece, i) => {
    const fromTop = i < pieces.length / 2;
    const delay = STAGGER_MS * (fromTop ? i : pieces.length - 1 - i);
    piece.animate([{ transform: `translateY(${fromTop ? -60 : 90}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: ENTER_MS - delay, delay, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' });
  });
  await wait(ENTER_MS);
}

/**
 * Presenta el paisaje con su nombre y después trae la mesa. Un toque la trae de inmediato.
 * @param {HTMLElement} game @param {import('../art/landscapes/index.js').LandscapeInfo} landscape
 */
export async function welcome(game, { name, motto }) {
  const vista = h('div', { class: 'vista' }, h('h2', null, name), h('p', null, motto));
  clearTable(game);
  game.append(vista);
  await Promise.race([wait(WELCOME_MS), new Promise((resolve) => vista.addEventListener('click', resolve, { once: true }))]);
  vista.classList.add('leaving');
  await setTable(game);
  vista.remove();
}
