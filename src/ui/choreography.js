/**
 * Coreografía de los faroles: cada jugada se cuenta con un viaje claro, de dónde salió y dónde quedó.
 * El tablero ya está dibujado en su estado final; aquí solo se oculta el destino hasta que llega la copia viajera.
 */
import { play } from '../audio/audio.js';
import { colorOf } from '../core/tiles.js';
import { lantern } from './components.js';
import { h, reducedMotion, wait } from './dom.js';
import { burst, trail } from './fx.js';

const BASE_WIDTH = 44;
const BASE_HEIGHT = 56;

/** @typedef {{ x: number, y: number, width: number }} Spot  Centro y ancho en pantalla. */
/** @typedef {{ spot: Spot, at: number, flip?: number, easing?: string }} Stop */

/** Viajes en curso. @type {Set<Animation>} */
const journeys = new Set();

/** Ritmo actual: sube cuando hay novedades esperando, para que nadie mire una mesa atrasada. */
let tempo = 1;

/** @param {number} rate */
export function setTempo(rate) {
  tempo = rate;
  for (const animation of journeys) animation.updatePlaybackRate(rate);
}

/** @param {DOMRect} rect @param {number} [width] @returns {Spot} */
const spotOf = (rect, width = rect.width) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width });

/** @param {Stop} stop @returns {Keyframe} */
const keyframe = ({ spot, at, flip = 1, easing = 'ease-in-out' }) => {
  const scale = spot.width / BASE_WIDTH;
  return {
    offset: at, easing,
    transform: `translate(${spot.x - BASE_WIDTH / 2}px, ${spot.y - BASE_HEIGHT / 2}px) scale(${scale * flip}, ${scale})`,
  };
};

/** @param {HTMLElement} node @param {Stop[]} stops @param {number} duration @param {number} color */
async function fly(node, stops, duration, color) {
  const animation = node.animate(stops.map(keyframe), { duration, fill: 'forwards' });
  animation.playbackRate = tempo;
  // En segundo plano el navegador congela las animaciones: la partida no puede quedarse esperando.
  const rescue = setTimeout(() => animation.finish(), duration + 1500);
  journeys.add(animation);
  let alive = true;
  let last = node.getBoundingClientRect();
  const follow = () => {
    if (!alive) return;
    const now = node.getBoundingClientRect();
    if (Math.hypot(now.left - last.left, now.top - last.top) > 3) trail(now, color);
    last = now;
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
  await animation.finished.catch(() => {});
  clearTimeout(rescue);
  alive = false;
  journeys.delete(animation);
}

/**
 * Oculta el destino, corre el viaje y lo descubre al llegar.
 * @param {HTMLElement} target @param {HTMLElement} node @param {() => Promise<void>} journey
 */
async function escorted(target, node, journey) {
  node.classList.add('traveler');
  document.body.append(node);
  target.style.visibility = 'hidden';
  try {
    await journey();
  } finally {
    target.style.visibility = '';
    node.remove();
  }
}

/** Sale de la reserva de espaldas, crece al centro, se da vuelta y se cuelga en la mesa. @param {{ tile: number, source: Element, target: HTMLElement, stage: Element }} props */
export async function revealTile({ tile, source, target, stage }) {
  const color = colorOf(tile);
  if (reducedMotion()) return play('reveal', tile / 6);
  const from = spotOf(source.getBoundingClientRect());
  const to = spotOf(target.getBoundingClientRect());
  const area = stage.getBoundingClientRect();
  const middle = { x: area.left + area.width / 2, y: area.top + area.height / 2 - 6, width: 112 };
  const back = h('span', { class: 'face' }, lantern({ color }));
  const front = h('span', { class: 'face hidden' }, h('i', { class: 'halo' }), lantern({ tile }));
  const node = h('div', null, back, front);

  await escorted(target, node, async () => {
    play('draw');
    await fly(node, [{ spot: from, at: 0 }, { spot: middle, at: 0.72 }, { spot: middle, at: 1, flip: 0.02, easing: 'ease-in' }], 430, color);
    back.classList.add('hidden');
    front.classList.remove('hidden');
    play('reveal', tile / 6); // el tono sube con el número
    burst(node.getBoundingClientRect(), color, 10, 0.8);
    burst(new DOMRect(middle.x, middle.y, 0, 0), color, 38, 1.5);
    await fly(node, [
      { spot: middle, at: 0, flip: 0.02 }, { spot: { ...middle, width: 124 }, at: 0.16, easing: 'ease-out' }, { spot: middle, at: 0.26 },
      { spot: middle, at: 0.62, easing: 'cubic-bezier(.5,0,.3,1)' }, { spot: to, at: 1 },
    ], 1050, color);
  });
  land(target, color);
}

/** Recorre la fila de menor a mayor y cae en su muesca. @param {{ tile: number, from: DOMRect, target: HTMLElement, neighbors: HTMLElement[], notch: number }} props */
export async function sortTile({ tile, from, target, neighbors, notch }) {
  const color = colorOf(tile);
  if (reducedMotion()) return play('sort');
  const to = target.getBoundingClientRect();
  const row = neighbors.map((element) => element.getBoundingClientRect());
  const width = Math.max(to.width, row[0].width) * 0.95;
  const railY = row[0].top + row[0].height / 2 - row[0].height * 0.2;
  const start = { x: row[0].left - width * 0.4, y: railY, width };
  const above = { x: to.left + to.width / 2, y: railY, width };
  const duration = 900 + notch * 90;

  const node = h('div', null, lantern({ tile }));
  await escorted(target, node, async () => {
    play('whoosh');
    // Cada farol que deja atrás responde: «soy menor».
    for (let i = 0; i < notch; i++) {
      setTimeout(() => {
        play('tick', i * 2);
        neighbors[i].animate([{ transform: 'none' }, { transform: 'translateY(-5px)' }, { transform: 'none' }], 200);
      }, (duration / tempo) * (0.4 + (0.36 * (i + 0.5)) / Math.max(1, notch)));
    }
    await fly(node, [
      { spot: spotOf(from), at: 0, easing: 'ease-out' }, { spot: start, at: 0.38 }, { spot: above, at: 0.78 },
      { spot: spotOf(to), at: 1, easing: 'ease-in' },
    ], duration, color);
  });
  play('sort');
  land(target, color);
}

/** Se pone frente al farol comparado, aparece el veredicto y se guarda debajo. @param {{ tile: number, from: DOMRect, own: HTMLElement, target: HTMLElement, match: boolean }} props */
export async function compareTile({ tile, from, own, target, match }) {
  const color = colorOf(tile);
  if (reducedMotion()) return play(match ? 'yes' : 'no');
  const rival = own.getBoundingClientRect();
  const width = Math.max(rival.width, 30);
  const face = { x: rival.left + rival.width / 2, y: rival.top - width * 0.35, width };
  const seat = target.querySelector('.lantern') ?? target;
  const node = h('div', null, lantern({ tile }));

  await escorted(target, node, async () => {
    play('whoosh');
    await fly(node, [{ spot: spotOf(from), at: 0, easing: 'cubic-bezier(.4,0,.2,1)' }, { spot: face, at: 1 }], 460, color);
    const stamp = h('b', { class: `stamp ${match ? 'same' : 'different'}`, style: `left:${face.x}px;top:${rival.top + rival.height * 0.45}px` }, match ? '=' : '≠');
    document.body.append(stamp);
    play(match ? 'yes' : 'no');
    if (match) burst(rival, color, 24, 1.1);
    own.animate(match
      ? [{ filter: 'brightness(1)' }, { filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }]
      : [{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 320);
    await wait(520 / tempo);
    stamp.remove();
    await fly(node, [{ spot: face, at: 0 }, { spot: spotOf(seat.getBoundingClientRect()), at: 1, easing: 'ease-in' }], 260, color);
  });
  land(target, color);
}

/** @param {HTMLElement} target @param {number} color */
function land(target, color) {
  if (!target.isConnected) return; // el tablero se redibujó durante el viaje
  burst(target.getBoundingClientRect(), color, 10, 0.6);
  target.animate([{ filter: 'brightness(2.4)' }, { filter: 'brightness(1)' }], { duration: 420, easing: 'steps(5)' });
}
