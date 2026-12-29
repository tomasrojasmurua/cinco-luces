/** Viste todo el juego según el paisaje: marcos, vidrios y música. */
import { installTheme } from '../art/frames.js';
import { setTune } from '../audio/audio.js';

/** @param {import('../art/landscapes/index.js').LandscapeInfo} landscape */
export function dress({ theme, tune }) {
  installTheme(theme);
  setTune(tune);
}
