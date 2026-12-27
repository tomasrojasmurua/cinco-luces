/** Atril: cinco faroles, seis muescas y las pistas acumuladas debajo. */
import { colorOf, HAND_SIZE } from '../core/tiles.js';
import { lantern } from './components.js';
import { h } from './dom.js';

/**
 * @param {import('../core/types.js').RackView} rack
 * @param {{ onPick?: (slot: number) => void, pencil?: (color: number) => number|null }} [options]
 */
export function rackElement(rack, { onPick, pencil } = {}) {
  /** @param {number} notch */
  const notch = (notch) => h('div', { class: 'notch', 'data-notch': notch },
    notch > 0 && notch < HAND_SIZE && h('b', { class: 'less', 'aria-hidden': 'true' }, '‹'),
    h('div', { class: 'stack' }, rack.sorted[notch].map((tile) => lantern({ tile, key: `t${tile}`, class: 'mini' }))));

  /** @param {number} index */
  const slot = (index) => {
    const { color, tile } = rack.slots[index];
    const guess = tile === null ? pencil?.(color) ?? null : null;
    const face = lantern({ tile, color, class: guess !== null ? 'aglow' : '' });
    if (guess !== null) face.append(h('b', { class: 'pencil' }, guess));
    return h('div', { class: 'slot', 'data-slot': index },
      onPick ? h('button', { type: 'button', class: 'slot-button', 'aria-label': `Comparar con tu farol ${index + 1}`, onclick: () => onPick(index) }, face, h('span', { class: 'ask' }, '=?')) : face,
      h('div', { class: 'stack' }, rack.compared[index].map(({ tile: other, match }) =>
        h('div', { class: `comparison ${match ? 'same' : 'different'}` }, lantern({ tile: other, key: `t${other}`, class: 'mini' }), h('b', { 'aria-label': match ? 'iguales' : 'distintas' }, match ? '=' : '≠')))));
  };

  return h('div', { class: 'rack' }, h('div', { class: 'plank', 'aria-hidden': 'true' }, h('span', null, 'menor'), h('i', { class: 'flow' }), h('span', null, 'mayor')),
    Array.from({ length: HAND_SIZE }, (_, i) => [notch(i), slot(i)]).flat(), notch(HAND_SIZE));
}

/**
 * Atril compacto para los rivales: lo ordenado se ve entre los faroles y lo comparado, debajo.
 * @param {import('../core/types.js').RackView} rack
 * @param {number|null} latest farol de la última pregunta, para destacarlo
 */
export function compactRack(rack, latest) {
  /** @param {number} tile @param {string} [sign] */
  const token = (tile, sign = '') => h('span', {
    class: `token${tile === latest ? ' latest' : ''}`, 'data-color': colorOf(tile), 'data-key': `t${tile}`,
  }, h('b', null, tile), sign && h('i', { class: sign === '=' ? 'same' : 'different' }, sign));
  /** @param {number} index */
  const notch = (index) => h('span', { class: 'mini-notch' }, rack.sorted[index].map((tile) => token(tile)));
  return h('span', { class: 'mini-rack' },
    rack.slots.map(({ color, tile }, i) => [
      notch(i),
      h('span', { class: 'mini-slot' }, lantern({ color, tile }),
        rack.compared[i].map(({ tile: other, match }) => token(other, match ? '=' : '≠'))),
    ]).flat(), notch(HAND_SIZE));
}
