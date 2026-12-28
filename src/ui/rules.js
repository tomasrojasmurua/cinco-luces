import { updateProfile } from '../session/profile.js';
import { button, lantern, openDialog } from './components.js';
import { h } from './dom.js';

/** @param {number[]} colors */
const backs = (colors) => colors.map((color) => lantern({ color }));

/** @type {{ title: string, text: string, art: () => Node[] }[]} */
const CARDS = [
  {
    title: 'Tus cinco luces',
    text: 'Tus faroles van de menor a mayor. Todos ven sus números, menos tú.',
    art: () => backs([2, 0, 4, 1, 3]),
  },
  {
    title: '1. Destapa',
    text: 'En tu turno, elige un color y descubre un farol.',
    art: () => [lantern({ color: 3 }), h('b', null, '→'), lantern({ tile: 34 })],
  },
  {
    title: '2. Pregunta: Ordenar',
    text: 'Un farol destapado se ubica en tu fila: sabrás entre cuáles cae.',
    art: () => [lantern({ color: 2 }), lantern({ color: 0 }), lantern({ tile: 27, class: 'mini drop' }), lantern({ color: 4 }), lantern({ color: 1 })],
  },
  {
    title: '…o Comparar',
    text: '¿Tu farol tiene las mismas chispas? Cada número tiene 1, 2 o 3.',
    art: () => [lantern({ tile: 12 }), h('b', null, '=?'), lantern({ color: 4 })],
  },
  {
    title: '¡Cinco luces!',
    text: 'Tacha tú lo imposible y pasa el turno cuando termines. ¿Los tienes? Canta cuando quieras, pero solo una vez.',
    art: () => [8, 21, 35, 42, 59].map((tile) => lantern({ tile })),
  },
];

/** @param {() => void} [onClose] */
export function openRules(onClose) {
  const track = h('div', { class: 'cards', tabIndex: 0 }, CARDS.map(({ title, text, art }) =>
    h('article', { class: 'card' }, h('div', { class: 'card-art' }, art()), h('h3', null, title), h('p', null, text))));
  const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, CARDS.map(() => h('i', null)));
  const page = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
  const next = button('Siguiente', () => {
    if (page() >= CARDS.length - 1) dialog.close();
    else track.scrollTo({ left: (page() + 1) * track.clientWidth, behavior: 'smooth' });
  }, { tone: 'gold', wide: true });
  const label = /** @type {HTMLElement} */ (next.querySelector('span'));
  const refresh = () => {
    const current = page();
    [...dots.children].forEach((dot, i) => dot.classList.toggle('on', i === current));
    label.textContent = current === CARDS.length - 1 ? '¡A jugar!' : 'Siguiente';
  };
  track.addEventListener('scroll', refresh, { passive: true });
  const dialog = openDialog({
    title: 'Cómo se juega',
    class: 'rules',
    body: [track, dots],
    actions: [next],
    onClose: () => { updateProfile({ seenRules: true }); onClose?.(); },
  });
  refresh();
}
