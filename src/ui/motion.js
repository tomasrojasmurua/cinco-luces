/** Movimiento de los faroles entre zonas del tablero (técnica FLIP). */
import { reducedMotion } from './dom.js';

const EASE = 'cubic-bezier(.2,.9,.25,1.1)';

/** @param {ParentNode} root */
export function capture(root) {
  /** @type {Map<string, DOMRect>} */
  const rects = new Map();
  for (const element of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-key]'))) {
    rects.set(element.dataset.key ?? '', element.getBoundingClientRect());
  }
  return rects;
}

/** @param {Element} element @param {DOMRect} from @param {number} [duration] @param {boolean} [flip] */
export function flyFrom(element, from, duration = 520, flip = false) {
  const to = element.getBoundingClientRect();
  if (reducedMotion() || !to.width) return;
  const dx = from.left + from.width / 2 - to.left - to.width / 2;
  const dy = from.top + from.height / 2 - to.top - to.height / 2;
  if (Math.abs(dx) + Math.abs(dy) < 2) return;
  const scale = from.width / to.width;
  element.animate([
    { transform: `translate(${dx}px,${dy}px) scale(${flip ? 0 : scale},${scale})`, zIndex: 5 },
    { transform: `translate(${dx * 0.4}px,${dy * 0.4 - 26}px) scale(${(1 + scale) * 0.55})`, zIndex: 5, offset: 0.55 },
    { transform: 'none', zIndex: 5 },
  ], { duration, easing: EASE });
}

/** Lleva cada farol desde donde estaba hasta donde quedó. @param {ParentNode} root @param {Map<string, DOMRect>} before */
export function settle(root, before) {
  for (const element of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-key]'))) {
    const from = before.get(element.dataset.key ?? '');
    if (from) flyFrom(element, from);
  }
}

/** Copia que viaja hasta un destino y desaparece. @param {Element} element @param {DOMRect} from @param {DOMRect} to */
export function sendGhost(element, from, to) {
  if (reducedMotion()) return;
  const ghost = /** @type {HTMLElement} */ (element.cloneNode(true));
  ghost.classList.add('traveler');
  Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(ghost);
  const dx = to.left + to.width / 2 - from.left - from.width / 2;
  const dy = to.top + to.height / 2 - from.top - from.height / 2;
  ghost.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: 1, offset: 0.85 },
    { transform: `translate(${dx}px,${dy}px) scale(.2)`, opacity: 0 },
  ], { duration: 620, easing: 'cubic-bezier(.4,0,.3,1)' }).finished.finally(() => ghost.remove());
}
