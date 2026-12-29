import { Scene } from './art/scene.js';
import { installFrames } from './art/frames.js';
import { warmLanterns } from './art/lantern.js';
import { installTextures } from './art/textures.js';
import { unlockAudio } from './audio/audio.js';
import { currentLandscape } from './session/rewards.js';
import { App } from './ui/app.js';
import { startBlinking } from './ui/components.js';
import { dress } from './ui/theme.js';
import { watchUpdates } from './update.js';

/** @template {HTMLElement} T @param {string} id @returns {T} */
const byId = (id) => /** @type {T} */ (document.getElementById(id));

const landscape = currentLandscape();
installFrames();
installTextures();
dress(landscape);
startBlinking();
addEventListener('pointerdown', unlockAudio);
addEventListener('keydown', unlockAudio);

// Safari en iPhone a veces ignora touch-action al tocar rápido dos veces.
document.addEventListener('dblclick', (event) => event.preventDefault());

const scene = new Scene(byId('scene'), landscape);
new App(byId('app'), scene).start();
warmLanterns();
watchUpdates();
