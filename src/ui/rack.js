/** Atril: cinco faroles, seis muescas y las pistas acumuladas debajo. */
import { HAND_SIZE } from '../core/tiles.js';
import { lantern } from './components.js';
import { h } from './dom.js';

/**
 * @param {import('../core/types.js').RackView} rack
 * @param {{ onPick?: (slot: number) => void, pencil?: (color: number) => number|null }} [options]
 */
export function rackElement(rack, { onPick, pencil } = {}) {
  /** @param {number} notch */
  const notch = (notch) => h('div', { class: 'notch', 'data-notch': notch }, h('i', { class: 'peg' }),
    h('div', { class: 'stack' }, rack.sorted[notch].map((tile) => lantern({ tile, key: `t${tile}`, class: 'mini' }))));

  /** @param {number} index */
  const slot = (index) => {
    const { color, tile } = rack.slots[index];
    const guess = tile === null ? pencil?.(color) ?? null : null;
    const face = lantern({ tile, color });
    if (guess !== null) face.append(h('b', { class: 'pencil' }, guess));
    return h('div', { class: 'slot', 'data-slot': index },
      onPick ? h('button', { type: 'button', class: 'slot-button', 'aria-label': `Comparar con tu farol ${index + 1}`, onclick: () => onPick(index) }, face, h('span', { class: 'ask' }, '=?')) : face,
      h('div', { class: 'stack' }, rack.compared[index].map(({ tile: other, match }) =>
        h('div', { class: `comparison ${match ? 'same' : 'different'}` }, lantern({ tile: other, key: `t${other}`, class: 'mini' }), h('b', { 'aria-label': match ? 'iguales' : 'distintas' }, match ? '=' : '≠')))));
  };

  return h('div', { class: 'rack' }, h('div', { class: 'plank', 'aria-hidden': 'true' }, h('span', null, '-'), h('span', null, '+')),
    Array.from({ length: HAND_SIZE }, (_, i) => [notch(i), slot(i)]).flat(), notch(HAND_SIZE));
}
