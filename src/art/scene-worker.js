/** Pinta y anima un paisaje en su propio hilo, para que la mesa responda siempre al tacto. */
import { landscapeById } from './landscapes/index.js';
import { Stage } from './stage.js';

/** @typedef {{ start: { canvas: HTMLCanvasElement, id: string, still: boolean } }} Start */
/** @typedef {{ call: import('./stage.js').Order, value: any }} Call */

/** @type {Promise<Stage>|null} */
let stage = null;

onmessage = async (/** @type {MessageEvent<Start|Call>} */ { data }) => {
  if ('start' in data) {
    const { canvas, id, still } = data.start;
    stage = landscapeById(id).load().then((create) => new Stage(canvas, create, still));
    await stage;
    postMessage('ready');
  } else {
    (await stage)?.do(data.call, data.value);
  }
};
