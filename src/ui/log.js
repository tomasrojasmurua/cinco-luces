/** Bitácora: la partida contada jugada por jugada, de la más nueva a la más antigua. */
import { h } from './dom.js';
import { avatar, lantern, openDialog } from './components.js';

/** @param {import('../core/types.js').Snapshot} snapshot */
export function openLog({ view, players }) {
  const mini = (/** @type {number} */ tile) => lantern({ tile, class: 'mini' });
  /** @param {import('../core/types.js').LogEntry} entry @returns {(Node|string)[]} */
  const tell = (entry) => {
    const { slots } = view.racks[entry.seat];
    if (entry.type === 'reveal') return ['destapó', mini(entry.tile)];
    if (entry.type === 'compare') {
      const { color, tile } = slots[entry.slot];
      return [mini(entry.tile), h('b', { class: entry.match ? 'same' : 'different' }, entry.match ? '=' : '≠'), lantern({ color, tile, class: 'mini' })];
    }
    if (entry.type === 'sort') {
      const [before, after] = [slots[entry.notch - 1], slots[entry.notch]];
      return [before ? lantern({ ...before, class: 'mini' }) : h('i', null, '-'), h('b', null, '‹'), mini(entry.tile), h('b', null, '‹'), after ? lantern({ ...after, class: 'mini' }) : h('i', null, '+')];
    }
    return [h('b', { class: entry.success ? 'same' : 'different' }, entry.success ? '¡Cinco luces!' : 'Cantó y falló')];
  };
  const left = view.supply.reduce((sum, n) => sum + n, 0);
  openDialog({
    title: 'Bitácora', class: 'log',
    body: [
      h('p', { class: 'hint' }, `Turno ${view.turnCount} · quedan ${left}`),
      view.log.length === 0 && h('p', { class: 'hint' }, 'Aún no pasa nada'),
      h('ol', { class: 'log-list' }, [...view.log].reverse().map((entry) => h('li', { class: entry.type },
        avatar(players[entry.seat].avatar, 'small'), h('span', { class: 'log-name' }, entry.seat === view.me ? 'Tú' : players[entry.seat].name), h('span', { class: 'log-tale' }, tell(entry))))),
    ],
  });
}
