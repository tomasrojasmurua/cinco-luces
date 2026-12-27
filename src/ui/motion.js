/** Dónde está cada farol en pantalla, para animar su viaje tras redibujar. */

/** @param {ParentNode} root */
export function capture(root) {
  /** @type {Map<string, DOMRect>} */
  const rects = new Map();
  for (const element of /** @type {NodeListOf<HTMLElement>} */ (root.querySelectorAll('[data-key]'))) {
    rects.set(element.dataset.key ?? '', element.getBoundingClientRect());
  }
  return rects;
}
