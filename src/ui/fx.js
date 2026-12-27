/** Partículas de píxeles sobre la interfaz. El lienzo solo trabaja mientras haya algo que mostrar. */
import { LANTERNS } from '../art/palette.js';
import { context, createCanvas } from '../art/pixels.js';
import { reducedMotion } from './dom.js';

const SCALE = 2;
const MAX_PARTICLES = 420;

/** @typedef {{ x: number, y: number, vx: number, vy: number, gravity: number, drag: number, life: number, fade: number, size: number, color: string }} Particle */

/** @type {Particle[]} */
let particles = [];
/** @type {HTMLCanvasElement|null} */
let canvas = null;
let running = false;

/** El lienzo vive dentro de la ventana abierta, si la hay: nada puede dibujarse por encima de ella. */
function attach() {
  canvas ??= createCanvas(1, 1);
  canvas.className = 'fx';
  canvas.setAttribute('aria-hidden', 'true');
  const host = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body;
  if (canvas.parentElement !== host) host.append(canvas);
  const width = Math.ceil(innerWidth / SCALE);
  const height = Math.ceil(innerHeight / SCALE);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return canvas;
}

function frame() {
  if (!canvas) return;
  const ctx = context(canvas);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.vx *= p.drag;
    p.vy *= p.drag;
    p.life -= p.fade;
    if (p.life < 0.3 && Math.random() < 0.45) continue; // parpadea antes de apagarse
    const size = p.life > 0.55 ? p.size : Math.max(1, p.size - 1);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), size, size);
  }
  particles = particles.filter((p) => p.life > 0);
  running = particles.length > 0;
  if (running) requestAnimationFrame(frame);
}

/** @param {Particle[]} fresh */
function emit(fresh) {
  if (reducedMotion()) return;
  attach();
  particles = [...particles, ...fresh].slice(-MAX_PARTICLES);
  if (!running) {
    running = true;
    requestAnimationFrame(frame);
  }
}

/** @param {{ left: number, top: number, width: number, height: number }} rect */
const center = (rect) => ({ x: (rect.left + rect.width / 2) / SCALE, y: (rect.top + rect.height / 2) / SCALE });
/** @template T @param {readonly T[]} items */
const pick = (items) => items[Math.floor(Math.random() * items.length)];

/** Estallido de luz del color de un farol. @param {DOMRect} rect @param {number} color @param {number} [count] @param {number} [force] */
export function burst(rect, color, count = 26, force = 1) {
  const { x, y } = center(rect);
  emit(Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
    const speed = (0.9 + Math.random() * 1.7) * force;
    return {
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.4, gravity: 0.045, drag: 0.965,
      life: 1, fade: 0.022 + Math.random() * 0.02, size: Math.random() < 0.35 ? 3 : 2, color: pick(LANTERNS[color].lit.slice(0, 3)),
    };
  }));
}

/** Estela que deja un farol al viajar. @param {DOMRect} rect @param {number} color */
export function trail(rect, color) {
  const { x, y } = center(rect);
  emit([0, 1].map(() => ({
    x: x + (Math.random() - 0.5) * rect.width * 0.3, y: y + (Math.random() - 0.3) * rect.height * 0.3,
    vx: (Math.random() - 0.5) * 0.4, vy: 0.15 + Math.random() * 0.3, gravity: 0.01, drag: 0.98,
    life: 0.9, fade: 0.035, size: 2, color: pick(LANTERNS[color].lit.slice(0, 3)),
  })));
}

/** Humo de un farol que se apaga. @param {DOMRect} rect */
export function smoke(rect) {
  const { x, y } = center(rect);
  emit(Array.from({ length: 16 }, () => ({
    x: x + (Math.random() - 0.5) * 10, y: y - 4, vx: (Math.random() - 0.5) * 0.5, vy: -0.3 - Math.random() * 0.6, gravity: -0.004, drag: 0.985,
    life: 1, fade: 0.014 + Math.random() * 0.01, size: 3, color: pick(['#8a93a0', '#646e80', '#4a5266']),
  })));
}
