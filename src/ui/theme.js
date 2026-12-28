/** Viste todo el juego según el paisaje: mesa, marcos y música. */
import { installFrames } from '../art/frames.js';
import { installTextures } from '../art/textures.js';
import { setTune } from '../audio/audio.js';

/** @param {import('../art/landscapes/index.js').LandscapeInfo} landscape */
export function dress({ theme, tune }) {
  installFrames(theme);
  installTextures(theme);
  setTune(tune);
}
