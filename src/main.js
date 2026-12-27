import { installFrames } from './art/frames.js';
import { Scene } from './art/scene.js';
import { unlockAudio } from './audio/audio.js';
import { App } from './ui/app.js';

/** @template {HTMLElement} T @param {string} id @returns {T} */
const byId = (id) => /** @type {T} */ (document.getElementById(id));

installFrames();
addEventListener('pointerdown', unlockAudio);
addEventListener('keydown', unlockAudio);

// Safari en iPhone a veces ignora touch-action al tocar rápido dos veces.
document.addEventListener('dblclick', (event) => event.preventDefault());

const scene = new Scene(/** @type {HTMLCanvasElement} */ (byId('scene')));
new App(byId('app'), scene).start();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* sin modo offline */ });
}
