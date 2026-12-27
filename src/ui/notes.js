/** Libreta: los 60 números. Solo la persona los tacha, tocando o arrastrando: el juego nunca marca por ella. */
import { play, vibrate } from '../audio/audio.js';
import { COLOR_COUNT, sparksOf, tilesOfColor } from '../core/tiles.js';
import { emblem } from '../art/lantern.js';
import { local } from '../session/storage.js';
import { h } from './dom.js';

/** @typedef {import('../core/types.js').GameView} GameView */

export class Notes {
  /** @type {Map<number, HTMLElement>} */ #cells = new Map();
  /** @type {Set<number>} */ #crossed = new Set();
  /** Cuántos quedan sin tachar en cada color. */ #counts = Array.from({ length: COLOR_COUNT }, () => h('b', { class: 'notes-count' }));
  #gameId = '';
  /** @type {boolean|null} */ #brush = null;
  /** @type {() => void} */ #onChange;

  /** @param {{ onChange: () => void }} options */
  constructor({ onChange }) {
    this.#onChange = onChange;
    this.element = h('div', { class: 'notes', role: 'group', 'aria-label': 'Libreta' },
      Array.from({ length: COLOR_COUNT }, (_, color) => [
        h('img', { class: 'notes-emblem', src: emblem(color), alt: '' }),
        ...tilesOfColor(color).map((tile) => this.#cell(tile, color)),
        this.#counts[color],
      ]).flat());
    this.element.addEventListener('pointerdown', (event) => this.#start(event));
    this.element.addEventListener('pointermove', (event) => this.#paintAt(event));
    for (const name of ['pointerup', 'pointercancel']) this.element.addEventListener(name, () => { this.#brush = null; });
    this.element.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      const tile = this.#tileOf(event.target);
      if (tile) this.#mark(tile, !this.#crossed.has(tile));
    });
  }

  /** @param {number} tile */
  isCrossed(tile) {
    return this.#crossed.has(tile);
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
      this.#crossed = new Set(saved.id === view.id ? saved.tiles : []);
    }
    this.#render();
  }

  get isEmpty() {
    return this.#crossed.size === 0;
  }

  erase() {
    this.#crossed.clear();
    this.#save();
    this.#render();
    this.#onChange();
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
    if (!tile) return;
    this.#brush = !this.#crossed.has(tile);
    this.#mark(tile, this.#brush);
  }

  /** @param {PointerEvent} event */
  #paintAt(event) {
    if (this.#brush === null) return;
    const tile = this.#tileOf(document.elementFromPoint(event.clientX, event.clientY));
    if (tile && this.#crossed.has(tile) !== this.#brush) this.#mark(tile, this.#brush);
  }

  /** @param {number} tile @param {boolean} crossed */
  #mark(tile, crossed) {
    if (crossed) this.#crossed.add(tile);
    else this.#crossed.delete(tile);
    play('mark', crossed ? 0 : 5);
    vibrate(6);
    this.#save();
    this.#render();
    this.#onChange();
  }

  #save() {
    local.set('notes', { id: this.#gameId, tiles: [...this.#crossed] });
  }

  #render() {
    this.#counts.forEach((count, color) => {
      const left = tilesOfColor(color).filter((tile) => !this.isCrossed(tile)).length;
      count.textContent = String(left);
      count.classList.toggle('few', left <= 3);
      count.setAttribute('aria-label', `quedan ${left}`);
    });
    for (const [tile, cell] of this.#cells) {
      const crossed = this.isCrossed(tile);
      cell.classList.toggle('crossed', crossed);
      cell.setAttribute('aria-label', `${tile}${crossed ? ', tachado' : ''}`);
      cell.setAttribute('aria-pressed', String(crossed));
    }
  }
}
