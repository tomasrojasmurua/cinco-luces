/**
 * Fondo del juego. Cada paisaje vive en su propia capa y, si el navegador lo permite, en su propio
 * hilo: pintar uno nuevo nunca congela la pantalla, y el cambio es un fundido que hace la GPU.
 */
import { createCanvas } from './pixels.js';
import { Stage } from './stage.js';

/** @typedef {import('./landscapes/index.js').LandscapeInfo} LandscapeInfo */
/** @typedef {import('./scene-worker.js').Call} Call */

/** Tamaño aproximado de cada píxel del paisaje, en puntos de pantalla. */
const FINE_GRAIN = 1.4;
const FADE_MS = 600;
/** Capas ya pintadas que se conservan: la visible y sus vecinas de la galería. */
const MAX_LAYERS = 4;

const canUseWorkers = (() => {
  try {
    return typeof Worker === 'function' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype && Boolean(new OffscreenCanvas(1, 1).getContext('2d'));
  } catch {
    return false;
  }
})();

/** Un paisaje en su lienzo, manejado por un worker o, si no hay, por la propia página. */
class Layer {
  /** @type {Worker|null} */ #worker = null;
  /** @type {Stage|null} */ #stage = null;
  #alive = true;

  /** @param {LandscapeInfo} info @param {{ width: number, height: number, grain: number }} size @param {boolean} still */
  constructor(info, size, still) {
    this.info = info;
    this.size = size;
    this.still = still;
    this.canvas = this.#createCanvas();
    this.ready = (canUseWorkers ? this.#startWorker() : this.#startHere());
  }

  #createCanvas() {
    const { width, height, grain } = this.size;
    const canvas = createCanvas(width, height);
    canvas.className = 'scene-layer';
    canvas.style.width = `${width * grain}px`;
    canvas.style.height = `${height * grain}px`;
    return canvas;
  }

  /** @returns {Promise<void>} */
  #startWorker() {
    return new Promise((resolve) => {
      const worker = new Worker(new URL('./scene-worker.js', import.meta.url), { type: 'module' });
      this.#worker = worker;
      worker.onmessage = () => resolve();
      worker.onerror = () => { // sin worker también se juega
        worker.terminate();
        this.#worker = null;
        const spare = this.#createCanvas();
        this.canvas.replaceWith(spare);
        this.canvas = spare;
        resolve(this.#startHere());
      };
      const canvas = /** @type {any} */ (this.canvas).transferControlToOffscreen();
      worker.postMessage({ start: { canvas, id: this.info.id, still: this.still } }, [canvas]);
    });
  }

  async #startHere() {
    const create = await this.info.load();
    if (this.#alive) this.#stage = new Stage(this.canvas, create, this.still);
  }

  /** @param {Call['call']} name @param {any} value */
  call(name, value) {
    if (this.#worker) this.#worker.postMessage({ call: name, value });
    else this.ready.then(() => this.#stage?.do(name, value));
  }

  dispose() {
    this.#alive = false;
    this.#worker?.terminate();
    this.#stage?.run(false);
    this.canvas.remove();
  }
}

export class Scene {
  /** @type {HTMLElement} */ #host;
  /** Capas pintadas, de la usada hace más tiempo a la más reciente. @type {Map<string, Layer>} */ #layers = new Map();
  /** @type {LandscapeInfo} */ #wanted;
  /** @type {Layer|null} */ #visible = null;
  #calm = false;
  #raining = false;
  #still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** @param {HTMLElement} host @param {LandscapeInfo} info */
  constructor(host, info) {
    this.#host = host;
    this.#wanted = info;
    this.show(info);
    addEventListener('resize', () => this.#resize());
    document.addEventListener('visibilitychange', () => this.#visible?.call('run', !document.hidden));
  }

  /** Funde hacia otro paisaje apenas esté pintado; mientras, el actual sigue vivo. @param {LandscapeInfo} info */
  async show(info) {
    this.#wanted = info;
    const layer = this.#layer(info);
    await layer.ready;
    if (this.#wanted !== info || this.#layers.get(info.id) !== layer || this.#visible === layer) return;
    const before = this.#visible;
    this.#visible = layer;
    layer.call('setCalm', this.#calm);
    layer.call('setRain', this.#raining);
    layer.call('run', !document.hidden);
    this.#host.append(layer.canvas); // la última capa queda encima
    layer.canvas.getAnimations().forEach((animation) => animation.cancel());
    layer.canvas.classList.add('shown');
    if (!before) return;
    if (!this.#still) await layer.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease-in-out' }).finished.catch(() => {});
    if (this.#visible === before) return;
    before.canvas.classList.remove('shown');
    before.call('run', false);
  }

  /** Pinta de antemano, de a uno, los paisajes que probablemente se pidan. @param {LandscapeInfo[]} infos */
  async prepare(infos) {
    const wanted = this.#wanted;
    for (const info of infos) {
      await this.#layers.get(this.#wanted.id)?.ready;
      if (this.#wanted !== wanted) return;
      await this.#layer(info).ready;
    }
  }

  /** @param {LandscapeInfo} info */
  #layer(info) {
    const layer = this.#layers.get(info.id) ?? new Layer(info, this.#sizeFor(info), this.#still);
    if (!layer.canvas.isConnected) this.#host.prepend(layer.canvas);
    this.#layers.delete(info.id);
    this.#layers.set(info.id, layer);
    for (const [id, old] of this.#layers) {
      if (this.#layers.size <= MAX_LAYERS) break;
      if (old === this.#visible || old === layer || id === this.#wanted.id) continue;
      old.dispose();
      this.#layers.delete(id);
    }
    return layer;
  }

  /** Suelta lo que no se ve. */
  tidy() {
    for (const [id, layer] of this.#layers) {
      if (layer === this.#visible || id === this.#wanted.id) continue;
      layer.dispose();
      this.#layers.delete(id);
    }
  }

  /** Puntos de pantalla por píxel, ajustados a la densidad real para que todos midan lo mismo. @param {LandscapeInfo} info */
  #sizeFor(info) {
    const wanted = (info.grain ?? FINE_GRAIN) * (innerWidth > 900 ? 1.5 : 1);
    const grain = Math.max(1, Math.round(wanted * devicePixelRatio)) / devicePixelRatio;
    return { width: Math.ceil(innerWidth / grain), height: Math.ceil(innerHeight / grain), grain };
  }

  #resize() {
    const current = this.#layers.get(this.#wanted.id);
    if (!current) return;
    const { width, height } = this.#sizeFor(this.#wanted);
    // La barra del navegador móvil aparece y desaparece: no vale la pena repintar por eso.
    if (width === current.size.width && height <= current.size.height) return;
    for (const layer of this.#layers.values()) if (layer !== this.#visible) layer.dispose();
    const before = this.#visible;
    this.#layers.clear();
    this.show(this.#wanted).then(() => { if (this.#visible !== before) before?.dispose(); });
  }

  /** @param {boolean} calm */
  setCalm(calm) {
    this.#calm = calm;
    this.#visible?.call('setCalm', calm);
  }

  /** @param {'calm'|'rain'} weather */
  setWeather(weather) {
    this.#raining = weather === 'rain';
    this.#visible?.call('setRain', this.#raining);
  }

  /** @param {number} color */
  release(color) { this.#visible?.call('release', color); }

  /** @param {number} [count] */
  releaseMany(count = 24) { this.#visible?.call('releaseMany', count); }

  /** @param {number} [bursts] */
  celebrate(bursts = 7) { this.#visible?.call('celebrate', bursts); }
}
