/** Libreta: los 60 números. Se tachan tocando o arrastrando. */
import { play, vibrate } from '../audio/audio.js';
import { possibleTiles, visibleTiles } from '../core/deduction.js';
import { COLOR_COUNT, sparksOf, tilesOfColor } from '../core/tiles.js';
import { emblem } from '../art/lantern.js';
import { profile } from '../session/profile.js';
import { local } from '../session/storage.js';
import { h } from './dom.js';

/** @typedef {import('../core/types.js').GameView} GameView */

export class Notes {
  /** @type {Map<number, HTMLElement>} */ #cells = new Map();
  /** @type {Set<number>} */ #manual = new Set();
  /** @type {Set<number>} */ #auto = new Set();
  #gameId = '';
  /** @type {boolean|null} */ #brush = null;
  /** @type {() => void} */ #onChange;
  #allowLogic;

  /** @param {{ allowLogic: boolean, onChange: () => void }} options */
  constructor({ allowLogic, onChange }) {
    this.#allowLogic = allowLogic;
    this.#onChange = onChange;
    this.element = h('div', { class: 'notes', role: 'group', 'aria-label': 'Libreta' },
      Array.from({ length: COLOR_COUNT }, (_, color) => [
        h('img', { class: 'notes-emblem', src: emblem(color), alt: '' }),
        ...tilesOfColor(color).map((tile) => this.#cell(tile, color)),
      ]).flat());
    this.element.addEventListener('pointerdown', (event) => this.#start(event));
    this.element.addEventListener('pointermove', (event) => this.#paintAt(event));
    for (const name of ['pointerup', 'pointercancel']) this.element.addEventListener(name, () => { this.#brush = null; });
    this.element.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      const tile = this.#tileOf(event.target);
      if (tile) this.#mark(tile, !this.#manual.has(tile));
    });
  }

  /** @param {number} tile */
  isCrossed(tile) {
    return this.#auto.has(tile) || this.#manual.has(tile);
  }

  /** Número que queda para un color, si ya es uno solo. @param {number} color */
  solved(color) {
    const left = tilesOfColor(color).filter((tile) => !this.isCrossed(tile));
    return left.length === 1 ? left[0] : null;
  }

  /** @param {GameView} view */
  update(view) {
    if (view.id !== this.#gameId) {
      this.#gameId = view.id;
      const saved = local.get('notes', { id: '', tiles: /** @type {number[]} */ ([]) });
      this.#manual = new Set(saved.id === view.id ? saved.tiles : []);
    }
    this.#auto = this.#deduce(view);
    this.#render();
  }

  erase() {
    this.#manual.clear();
    this.#save();
    this.#render();
    this.#onChange();
  }

  /** @param {GameView} view @returns {Set<number>} */
  #deduce(view) {
    if (profile.notes === 'manual') return new Set();
    if (profile.notes === 'logic' && this.#allowLogic && view.racks[view.me].status === 'playing') {
      const possible = possibleTiles(view);
      return new Set([...this.#cells.keys()].filter((tile) => !possible.has(tile)));
    }
    return visibleTiles(view);
  }

  /** @param {number} tile @param {number} color */
  #cell(tile, color) {
    const cell = h('button', { type: 'button', class: 'note', 'data-tile': tile, 'data-color': color },
      h('b', null, tile), h('i', { 'data-sparks': sparksOf(tile) }));
    this.#cells.set(tile, cell);
    return cell;
  }

  /** @param {EventTarget|Element|null} target */
  #tileOf(target) {
    const cell = target instanceof Element ? /** @type {HTMLElement|null} */ (target.closest('.note')) : null;
    return Number(cell?.dataset.tile ?? 0);
  }

  /** @param {PointerEvent} event */
  #start(event) {
    const tile = this.#tileOf(event.target);
    if (!tile || this.#auto.has(tile)) return;
    this.#brush = !this.#manual.has(tile);
    this.#mark(tile, this.#brush);
  }

  /** @param {PointerEvent} event */
  #paintAt(event) {
    if (this.#brush === null) return;
    const tile = this.#tileOf(document.elementFromPoint(event.clientX, event.clientY));
    if (tile && !this.#auto.has(tile) && this.#manual.has(tile) !== this.#brush) this.#mark(tile, this.#brush);
  }

  /** @param {number} tile @param {boolean} crossed */
  #mark(tile, crossed) {
    if (crossed) this.#manual.add(tile);
    else this.#manual.delete(tile);
    play('mark', crossed ? 0 : 5);
    vibrate(6);
    this.#save();
    this.#render();
    this.#onChange();
  }

  #save() {
    local.set('notes', { id: this.#gameId, tiles: [...this.#manual] });
  }

  #render() {
    for (const [tile, cell] of this.#cells) {
      const crossed = this.isCrossed(tile);
      cell.classList.toggle('crossed', crossed);
      cell.classList.toggle('auto', this.#auto.has(tile));
      cell.setAttribute('aria-label', `${tile}${crossed ? ', tachado' : ''}`);
      cell.setAttribute('aria-pressed', String(crossed));
    }
  }
}
