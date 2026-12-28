import { BRASS, INK, LANTERNS } from './palette.js';
import { Pixels } from './pixels.js';

/** @type {HTMLCanvasElement[]} */
const sprites = [];

/** Farolito de papel que sube al cielo. @param {number} color */
export function skyLantern(color) {
  const [core, light, mid, dark] = LANTERNS[color].lit;
  return (sprites[color] ??= new Pixels(11, 14)
    .stamp('..mmmmm../.mllllld./mllcclldd/mlccccldd/mlccccldd/mlccccldd/.lcccldd./..lcldd../...ooo...', 1, 1, {
      m: mid, l: light, c: core, d: dark, o: BRASS[1],
    }).outline(INK).toCanvas());
}
