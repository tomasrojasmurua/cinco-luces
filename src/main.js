import { Scene } from './art/scene.js';
import { installTextures } from './art/textures.js';
import { unlockAudio } from './audio/audio.js';
import { currentLandscape } from './session/rewards.js';
import { App } from './ui/app.js';
import { startBlinking } from './ui/components.js';
import { dress } from './ui/theme.js';

/** @template {HTMLElement} T @param {string} id @returns {T} */
const byId = (id) => /** @type {T} */ (document.getElementById(id));

const landscape = currentLandscape();
installTextures();
dress(landscape);
startBlinking();
addEventListener('pointerdown', unlockAudio);
addEventListener('keydown', unlockAudio);

// Safari en iPhone a veces ignora touch-action al tocar rápido dos veces.
document.addEventListener('dblclick', (event) => event.preventDefault());

const scene = new Scene(/** @type {HTMLCanvasElement} */ (byId('scene')), landscape);
new App(byId('app'), scene).start();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* sin modo offline */ });
}
