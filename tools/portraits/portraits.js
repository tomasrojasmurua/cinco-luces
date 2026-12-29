/**
 * Retratos de los personajes, esculpidos en 48×48. Aquí se dibujan; el juego usa las imágenes ya
 * horneadas en assets/faces (python3 tools/portraits/bake.py), así elegir personaje no cuesta nada.
 */
import { blend, rampOf, rgb, stones } from '../../src/art/painting.js';
import { Sculpture } from '../../src/art/sculpt.js';

/** @typedef {import('../../src/art/painting.js').Color} Color */
/** @typedef {import('../../src/art/sculpt.js').Skin} Skin */
/** @typedef {'open'|'closed'|'happy'} Mood */

export const SIZE = 48;
const INK = '#1a1222';
const WHITE = rampOf('#ffffff', '#fdf8f0', '#e4d8dc', '#b8a8bc', '#8478a0');
const NIGHT = rampOf('#7c8ca4', '#4c5a78', '#303a56', '#1e263e', '#121829');
const PINK = rampOf('#ffd0d0', '#f49ca8', '#c86c88', '#8c4468');
const GOLD = rampOf('#fff8c0', '#ffd860', '#f0a438', '#b86c30', '#744030');

/** Cara de frente: lo que se dibuja a un lado se repite al otro. */
class Face extends Sculpture {
  /** @param {Mood} mood */
  constructor(mood) {
    super(SIZE, SIZE, { rim: '#fff4dc', rimPower: 0.5 });
    this.mood = mood;
  }

  /** @param {string} shape mitad izquierda @param {Color[]} ramp @param {Skin} [skin] */
  pair(shape, ramp, skin = {}) {
    const flipped = shape.trim().split(/\s+/).map((p) => { const [x, y] = p.split(',').map(Number); return `${SIZE - x},${y}`; }).join(' ');
    this.part(shape, ramp, skin);
    return this.part(flipped, ramp, { ...skin, shade: (skin.shade ?? 0) + 0.1, flow: Math.PI - (skin.flow ?? 0) });
  }

  /** Dos ojos según el ánimo. @param {number} x del izquierdo @param {number} y @param {{ iris?: string, size?: number, ink?: string }} [look] */
  eyes(x, y, { iris, size = 4, ink = INK } = {}) {
    for (const left of [x, SIZE - x - size]) {
      if (this.mood === 'open') {
        this.detail(left, y, size, size + 1, ink).detail(left, y, 1, 1, ink, 0.4).detail(left + size - 1, y, 1, 1, ink, 0.4);
        if (iris) this.detail(left, y + 1, size, size - 1, iris).detail(left + 1, y + 1, size - 2, size - 1, ink);
        this.detail(left + 1, y + 1, 2, size > 4 ? 2 : 1, '#ffffff').detail(left + size - 2, y + size - 1, 1, 1, '#ffffff', 0.28);
      } else if (this.mood === 'closed') {
        this.detail(left - 1, y + 2, 1, 1, ink).detail(left, y + 3, size, 1, ink).detail(left + size, y + 2, 1, 1, ink);
      } else {
        this.detail(left - 1, y + 3, 1, 1, ink).detail(left, y + 2, 1, 1, ink).detail(left + 1, y + 1, size - 2, 1, ink).detail(left + size - 1, y + 2, 1, 1, ink).detail(left + size, y + 3, 1, 1, ink);
      }
    }
    return this;
  }

  /** @param {number} y @param {string} [color] @param {number} [x] */
  blush(y, color = '#ff8c8c', x = 8) {
    return this.detail(x, y, 4, 2, color, 0.5).detail(SIZE - x - 4, y, 4, 2, color, 0.5);
  }
}

/** @type {Record<string, { sky: [string, string], draw: (art: Face) => void }>} */
export const PORTRAITS = {
  zorro: { sky: ['#3f8f94', '#163c50'], draw(art) {
    const fur = rampOf('#ffd894', '#fca858', '#e4783c', '#b44e34', '#783438', '#4c2434');
    const coat = { fur: 0.34, grain: 4, ragged: 0.4 };
    art.part('8,48 12,40 24,37 36,40 40,48', fur, { puff: 7, ...coat });
    art.pair('6,20 6,2 10,3 19,12', fur, { puff: 3, ...coat, flow: 1.2 }).pair('9,15 9,6 15,12', rampOf('#5c3448', '#341c30'), { puff: 1, flat: true });
    art.part('5,24 9,14 17,10 24,9 31,10 39,14 43,24 38,33 30,39 24,42 18,39 10,33', fur, { puff: 11, ...coat, flow: 1.5 });
    art.pair('4,25 10,26 17,29 22,34 23,41 16,38 9,33', WHITE, { puff: 4, fur: 0.3, flow: 0.8, ragged: 0.4, flat: true });
    art.part('19,30 24,24 29,30 28,38 24,41 20,38', fur, { puff: 5, fur: 0.2 }).part('19,35 24,33 29,35 27,40 24,41 21,40', WHITE, { puff: 2.4, flat: true });
    art.eyes(12, 21).detail(22, 33, 4, 3, INK).detail(22, 33, 2, 1, '#8c7488').detail(23, 37, 2, 1, INK);
    art.part('6,42 24,46 42,42 44,48 4,48', rampOf('#8cf0d0', '#38b89c', '#1c7c78', '#124c58'), { puff: 3, fur: 0.3, flow: 0.1 }).part('31,44 38,43 40,48 32,48', rampOf('#6cdcbc', '#289c88', '#145c60'), { puff: 2 });
  } },
  pinguino: { sky: ['#f4a878', '#a04c5c'], draw(art) {
    art.part('5,48 9,38 24,34 39,38 43,48', NIGHT, { puff: 8, scallop: 3, flow: 1.5 }).part('14,48 17,40 24,38 31,40 34,48', WHITE, { puff: 5 });
    art.part('8,26 11,14 24,8 37,14 40,26 35,37 24,40 13,37', NIGHT, { puff: 11, fur: 0.14 });
    art.pair('11,27 13,20 20,19 24,24 24,36 17,37 12,33', WHITE, { puff: 5, flat: true });
    art.part('19,28 24,26 29,28 25,34 23,34', GOLD, { puff: 2.4 }).detail(20, 30, 8, 1, '#8c4c30');
    art.eyes(14, 22).blush(30, '#ff8c8c', 13);
    art.part('9,16 12,7 24,3 36,7 39,16 24,14', rampOf('#ffb09c', '#f46858', '#c83c48', '#8c2844'), { puff: 7, fur: 0.4, flow: 1.5, grain: 3 });
    art.part('8,14 24,11 40,14 41,19 24,16 7,19', WHITE, { puff: 2.4, fur: 0.5, flow: 1.5, grain: 2 }).part('20,3 21,0 27,0 28,3 24,6', WHITE, { puff: 3, fur: 0.4 });
  } },
  gato: { sky: ['#ffd484', '#c07840'], draw(art) {
    const fur = rampOf('#f0f4fc', '#c0cce0', '#94a4c0', '#68789c', '#485478', '#303858');
    const tiger = { coats: [fur.slice(3)], marks: (/** @type {number} */ x, /** @type {number} */ y) => ((y < 17 && Math.abs((Math.abs(x - 24) % 6) - 1) < 1.1) || (Math.abs(x - 24) > 13 && Math.abs(((y + 2) % 6) - 3) < 0.9 && y > 22) ? 1 : 0) };
    art.part('7,48 11,39 24,36 37,39 41,48', rampOf('#7cb0ec', '#4478c0', '#2c5494', '#1c3868'), { puff: 7, fur: 0.16 }).part('18,37 24,44 30,37 28,48 20,48', WHITE, { puff: 2 }).part('21,42 27,42 25,48 23,48', rampOf('#f46858', '#b83448'), { puff: 2 });
    art.pair('6,22 6,5 9,5 19,14', fur, { puff: 3, fur: 0.3, flow: 1.3 }).pair('9,18 9,9 15,14', PINK, { puff: 1, flat: true });
    art.part('5,27 9,16 24,11 39,16 43,27 38,36 24,40 10,36', fur, { puff: 11, fur: 0.3, grain: 4, flow: 0.2, ragged: 0.3, ...tiger });
    art.part('15,33 18,29 24,28 30,29 33,33 29,38 24,39 19,38', WHITE, { puff: 4, fur: 0.16, flat: true });
    art.eyes(12, 22, { iris: '#a8e858', size: 5 }).detail(22, 29, 4, 2, '#f07c8c').stamp('#..#..#/.##.##.', 20, 32, { '#': '#5c4860' });
    art.detail(3, 29, 6, 1, '#ffffff', 0.7).detail(4, 32, 5, 1, '#ffffff', 0.7).detail(39, 29, 6, 1, '#ffffff', 0.7).detail(39, 32, 5, 1, '#ffffff', 0.7);
    art.part('10,14 12,6 24,2 36,6 38,14 24,12', WHITE, { puff: 6 }).part('9,13 24,10 39,13 38,17 24,14 10,17', rampOf('#5078b0', '#2c4c84', '#182c54'), { puff: 2 }).stamp('.#./###/.#.', 23, 10, { '#': '#ffd860' });
  } },
  buho: { sky: ['#8c64c0', '#342860'], draw(art) {
    const down = rampOf('#f4d0a0', '#d4a070', '#a87454', '#7c4e48', '#54343c', '#362230');
    art.part('6,48 9,36 24,32 39,36 42,48', down, { puff: 9, scallop: 4.4, flow: 1.57 });
    art.pair('6,18 6,3 12,8 20,13', down, { puff: 3, scallop: 3, flow: 1.2 });
    art.part('6,24 10,13 24,9 38,13 42,24 37,35 24,39 11,35', down, { puff: 11, scallop: 3.6, flow: 1.57 });
    const disc = rampOf('#fffcec', '#f8e4bc', '#dcb488', '#a87c60');
    art.pair('6,24 9,16 17,14 23,19 23,28 17,34 9,32', disc, { puff: 5, fur: 0.4, grain: 3, flow: 1.2 });
    art.pair('9,24 12,18 18,18 21,23 19,29 13,30', rampOf('#fff0a0', '#ffc83c', '#e88c24', '#a8541c'), { puff: 3, flat: true });
    art.eyes(13, 21, { size: 5 }).part('21,27 24,24 27,27 24,35', GOLD, { puff: 2 });
    art.pair('17,12 21,10 24,16 22,17', down.slice(2), { puff: 2 });
    art.detail(3, 21, 2, 9, '#f0b84c').detail(43, 21, 2, 9, '#c88430').detail(23, 11, 2, 2, '#ffe9a3');
  } },
  pudu: { sky: ['#8cd494', '#246858'], draw(art) {
    const fur = rampOf('#fcd8a8', '#e0a874', '#b87c54', '#8c5844', '#5c3a3a', '#3c262e');
    const coat = { fur: 0.36, grain: 4, ragged: 0.3 };
    art.part('8,48 13,39 24,36 35,39 40,48', fur, { puff: 8, ...coat, flow: 1.5 });
    art.limb('18,13 16,7 17,1', [3.4, 2.8, 1.4], rampOf('#fff4d8', '#dcc09c', '#a08470')).limb('30,13 32,7 31,1', [3.4, 2.8, 1.4], rampOf('#fff4d8', '#dcc09c', '#a08470'));
    art.pair('13,22 6,22 0,15 1,10 8,10 15,16', fur, { puff: 4, ...coat, flow: 0.4 }).pair('11,20 6,19 3,14 8,13', PINK, { puff: 2, flat: true });
    art.part('10,22 14,13 24,10 34,13 38,22 34,32 30,39 24,41 18,39 14,32', fur, { puff: 10, ...coat, flow: 1.5 });
    art.part('16,33 19,28 24,27 29,28 32,33 29,39 24,41 19,39', rampOf('#fff0d8', '#f0cca4', '#c49474', '#8c6054'), { puff: 5, fur: 0.16, flat: true });
    art.part('20,30 24,28 28,30 27,34 24,35 21,34', rampOf('#5c4c60', '#2c2034', '#180f1e'), { puff: 2.4 }).detail(21, 30, 2, 1, '#a894ac').detail(23, 37, 2, 1, '#5c3a3a');
    art.eyes(13, 21, { size: 5 }).blush(28, '#ff8c8c', 14);
    for (const [x, y] of [[19, 14], [27, 13], [23, 17], [30, 17], [17, 18]]) art.detail(x, y, 2, 1, '#fff0d8', 0.6);
    art.part('7,42 24,46 41,42 42,47 24,48 6,47', GOLD, { puff: 2.6, fur: 0.3 }).part('12,44 17,44 18,48 11,48', GOLD, { puff: 2 });
  } },
  pulpo: { sky: ['#68bce0', '#204c88'], draw(art) {
    const skin = rampOf('#ffd8d4', '#ff9cac', '#ec6488', '#b84078', '#7c2c68', '#4c1c4c');
    for (const [x, s] of [[5, 1], [43, -1]]) art.limb(`${x + 9 * s},36 ${x + 2 * s},40 ${x},46 ${x + 5 * s},47`, [8, 7, 6, 4], skin, {}).limb(`${x + 15 * s},38 ${x + 11 * s},44 ${x + 13 * s},48`, [8, 7, 6], skin, {});
    for (const [x, y] of [[6, 42], [5, 46], [15, 43], [32, 43], [41, 42], [42, 46]]) art.detail(x, y, 2, 2, '#ffe4e0', 0.85);
    art.part('7,24 10,12 24,6 38,12 41,24 38,34 30,40 18,40 10,34', skin, { puff: 14, fur: 0.1 });
    for (const [x, y, s] of [[11, 17, 3], [34, 15, 2], [36, 20, 3], [13, 13, 2]]) art.detail(x, y, s, s, '#ffc8cc', 0.5);
    art.pair('10,27 12,21 18,20 22,25 21,32 14,34', WHITE, { puff: 4, flat: true });
    art.eyes(14, 24, { size: 5 }).detail(21, 35, 6, 1, '#7c2c68').detail(20, 34, 1, 1, '#7c2c68').detail(27, 34, 1, 1, '#7c2c68').blush(32, '#ff5c80');
    art.part('11,13 14,6 24,2 34,6 37,13 24,10', WHITE, { puff: 6 }).part('10,12 24,8 38,12 37,17 24,12 11,17', rampOf('#6ca0e4', '#3c6cb4', '#244880'), { puff: 2.4 });
    art.part('34,11 43,10 41,16 36,15', rampOf('#5c8cd0', '#2c5498'), { puff: 1.6 });
  } },
  loro: { sky: ['#ffe07c', '#d88440'], draw(art) {
    const green = rampOf('#dcff9c', '#94e868', '#48bc5c', '#24885c', '#185c58', '#123c48');
    art.part('6,48 9,38 24,33 39,38 42,48', green, { puff: 9, scallop: 4, flow: 1.57 }).part('15,48 18,39 24,37 30,39 33,48', rampOf('#fff0a0', '#ffc84c', '#f0903c', '#b45c34'), { puff: 5, scallop: 3.4, flow: 1.57 });
    for (const [t, c] of /** @type {[string, Color[]][]} */ ([['20,10 11,6 9,-1 17,2 24,8', rampOf('#ff9c84', '#e84c48', '#a82c44')], ['28,10 36,5 37,-1 30,1 24,8', rampOf('#ff9c84', '#d83c44', '#982840')], ['20,10 19,0 24,-2 28,1 27,10', rampOf('#ffc0a0', '#fc6c54', '#c03c48')]])) art.part(t, c, { puff: 3, scallop: 4, flow: -1.5 });
    art.part('8,22 12,11 24,7 36,11 40,22 36,33 24,38 12,33', green, { puff: 12, scallop: 3, flow: 1.57 });
    art.pair('9,25 11,18 18,17 22,22 20,29 14,31', WHITE, { puff: 4, fur: 0.24, flow: 0.2, flat: true });
    art.eyes(13, 21, { iris: '#ffb43c', size: 5 });
    art.part('17,24 24,20 31,24 32,31 28,38 24,43 20,38 16,31', rampOf('#a89cb0', '#6c6078', '#443a54', '#2a2238', '#181224'), { puff: 7 }).detail(17, 32, 14, 1, '#181224').detail(21, 24, 1, 1, INK).detail(26, 24, 1, 1, INK);
  } },
  llama: { sky: ['#f4a4b8', '#94447c'], draw(art) {
    const wool = rampOf('#ffffff', '#fff4e0', '#ecd4b8', '#c4a08c', '#947070', '#644c5c');
    const curly = { puff: 5, fur: 0.5, grain: 2, ragged: 0.8, flow: 0.8 };
    art.part('10,48 13,36 24,33 35,36 38,48', wool, { ...curly, puff: 8 });
    art.pair('12,16 9,-1 13,0 19,10', wool, { puff: 3, fur: 0.3 }).pair('13,12 12,3 16,10', PINK, { puff: 1, flat: true });
    art.part('12,22 15,13 24,10 33,13 36,22 33,33 24,39 15,33', wool, { puff: 9, fur: 0.24, grain: 3 });
    for (const [x, y, r] of [[14, 14, 5], [34, 14, 5], [20, 9, 5], [28, 9, 5], [24, 13, 5]]) art.part(`${x - r},${y} ${x},${y - r} ${x + r},${y} ${x},${y + r}`, wool, curly);
    art.part('16,30 19,24 24,23 29,24 32,30 29,37 24,39 19,37', rampOf('#fff4dc', '#ecc4a4', '#c09c80', '#886860'), { puff: 6, fur: 0.14 });
    art.detail(21, 27, 2, 2, '#4c343c').detail(26, 27, 2, 2, '#4c343c').detail(23, 30, 2, 2, '#885c5c').detail(20, 33, 8, 1, '#885c5c').detail(19, 32, 1, 1, '#885c5c').detail(28, 32, 1, 1, '#885c5c');
    art.eyes(14, 19).detail(12, 18, 2, 1, INK).detail(34, 18, 2, 1, INK).blush(26, '#ff8c8c', 15);
    art.part('8,41 24,44 40,41 41,48 7,48', rampOf('#ff9c84', '#e4504c', '#a83048'), { puff: 3 });
    for (const [i, c] of ['#ffd860', '#58d0c0', '#ffd860', '#58d0c0', '#ffd860'].entries()) art.detail(9 + i * 7, 44, 3, 3, c).detail(10 + i * 7, 47, 1, 1, c);
  } },
  rana: { sky: ['#b8e88c', '#3c8c74'], draw(art) {
    const skin = rampOf('#f0ffa8', '#b4ec64', '#70c44c', '#3c9450', '#246850', '#18444c');
    art.part('5,48 8,40 24,36 40,40 43,48', skin, { puff: 8 }).part('15,48 18,41 24,40 30,41 33,48', rampOf('#fffce0', '#f0ecb0', '#bccc80'), { puff: 4, flat: true });
    art.pair('7,18 8,9 14,6 20,9 21,18 14,22', skin, { puff: 6 });
    art.part('3,28 7,19 24,15 41,19 45,28 39,37 24,41 9,37', skin, { puff: 11, coats: [skin.slice(2)], marks: (x, y) => (stones(x / 9, y / 8, 4)[0] > 0.72 && y < 24 ? 1 : 0) });
    art.part('6,31 24,33 42,31 37,38 24,41 11,38', rampOf('#fffce0', '#f0ecb0', '#bccc80', '#7ca068'), { puff: 5, flat: true });
    art.pair('9,16 11,10 16,10 19,15 15,20 11,19', WHITE, { puff: 4, flat: true });
    art.eyes(12, 12, { size: 5 }).detail(8, 30, 32, 1, '#24584c').detail(7, 29, 1, 1, '#24584c').detail(40, 29, 1, 1, '#24584c').detail(22, 24, 1, 1, '#24584c').detail(26, 24, 1, 1, '#24584c').blush(26, '#ff9c6c');
    art.part('19,8 24,2 30,7 26,10', rampOf('#ffe0ec', '#ff94b8', '#d85c94'), { puff: 2.4 }).part('14,9 18,3 25,6 23,11', rampOf('#fff0f4', '#ffb0cc', '#e070a4'), { puff: 2.4 }).part('22,11 27,6 35,8 30,12', rampOf('#ffe0ec', '#ff9cc0', '#d060a0'), { puff: 2.4 }).detail(23, 8, 3, 2, '#ffe060');
  } },
  panda: { sky: ['#a0dcb0', '#38705c'], draw(art) {
    const fur = { fur: 0.28, grain: 3.6, ragged: 0.4 };
    art.part('5,48 9,38 24,34 39,38 43,48', NIGHT, { puff: 9, ...fur, flow: 1.5 });
    art.pair('5,17 5,8 11,5 17,9 16,17', NIGHT, { puff: 4, ...fur });
    art.part('4,26 8,15 24,9 40,15 44,26 39,36 24,41 9,36', WHITE, { puff: 13, ...fur, flow: 0.2 });
    art.pair('10,29 11,22 17,19 22,22 20,29 14,33', NIGHT, { puff: 4, fur: 0.2, flat: true });
    art.part('17,33 20,30 24,29 28,30 31,33 28,38 24,39 20,38', WHITE, { puff: 4, flat: true });
    art.eyes(14, 23).detail(21, 31, 6, 2, INK).detail(22, 33, 4, 1, INK).detail(22, 31, 2, 1, '#8c8498').detail(23, 36, 2, 1, '#5c5068').blush(33);
    if (art.mood !== 'open') for (const x of [14, 30]) art.detail(x - 1, 24, 6, 3, '#f0ecf0', 0.18);
    art.limb('28,38 37,33 46,25', [2.8, 2.8, 2.4], rampOf('#e4fc9c', '#9cd45c', '#549448')).part('43,28 46,19 48,18 48,26', rampOf('#e8ff9c', '#8ccc54', '#3c8444'), { puff: 1.6 }).part('38,32 39,24 43,22 42,30', rampOf('#d0f484', '#74b84c', '#347840'), { puff: 1.6 });
  } },
  carpincho: { sky: ['#ffd8a0', '#5c9c94'], draw(art) {
    const fur = rampOf('#f8d4a0', '#dca46c', '#b87e50', '#8c5a40', '#603c38', '#3c262c');
    const coat = { fur: 0.38, grain: 4, ragged: 0.3 };
    art.part('6,48 9,39 24,35 39,39 42,48', fur, { puff: 9, ...coat, flow: 1.5 });
    art.pair('9,16 8,8 13,6 18,10 17,16', fur.slice(1), { puff: 3, ...coat }).pair('11,14 11,10 15,11', rampOf('#a86860', '#6c3c44'), { puff: 1, flat: true });
    art.part('8,24 11,14 24,10 37,14 40,24 39,34 33,41 24,43 15,41 9,34', fur, { puff: 11, ...coat, flow: 1.5 });
    art.part('13,33 16,26 24,24 32,26 35,33 31,40 24,42 17,40', rampOf('#e8bc8c', '#c49068', '#986850', '#684440'), { puff: 6, fur: 0.16, flat: true });
    art.detail(18, 29, 3, 3, INK).detail(27, 29, 3, 3, INK).detail(18, 29, 1, 1, '#7c5c60').detail(23, 34, 2, 3, '#684440').detail(20, 37, 8, 1, '#684440');
    art.eyes(12, 20).blush(28, '#ff8c8c', 10);
    art.part('17,11 18,5 24,2 30,5 31,11 24,14', rampOf('#ffe8a0', '#ffb848', '#f08c30', '#b85c30'), { puff: 6, fur: 0.1 }).part('24,3 29,-1 33,1 28,4', rampOf('#c8f084', '#64ac54', '#347048'), { puff: 1.4 }).detail(23, 2, 2, 2, '#4c7c44').detail(20, 6, 2, 1, '#fff8d8', 0.8);
  } },
  mapache: { sky: ['#7c94c8', '#34386c'], draw(art) {
    const fur = rampOf('#f0f0f8', '#c0c4d8', '#9094b4', '#686c90', '#484a6c', '#2e2e4c');
    const coat = { fur: 0.42, grain: 4, ragged: 0.6 };
    art.part('6,48 10,39 24,36 38,39 42,48', fur, { puff: 8, ...coat, flow: 1.5 });
    art.pair('7,18 6,6 11,5 18,12', fur.slice(1), { puff: 3, ...coat }).pair('9,15 9,9 14,13', WHITE, { puff: 1, flat: true });
    art.part('4,27 8,16 24,11 40,16 44,27 37,35 24,41 11,35', fur, { puff: 11, ...coat, flow: 0.4 });
    art.pair('5,24 10,18 18,18 23,23 20,25 11,27', WHITE, { puff: 3, fur: 0.3, flow: 0.3, flat: true });
    art.pair('4,30 9,23 17,22 23,26 21,32 13,34', NIGHT, { puff: 4, fur: 0.3, flow: 0.4, flat: true });
    art.part('16,34 20,28 24,24 28,28 32,34 28,39 24,41 20,39', WHITE, { puff: 5, fur: 0.2, flat: true }).part('22,12 24,11 26,12 25,26 23,26', NIGHT, { puff: 2, fur: 0.2, flat: true });
    art.eyes(13, 24, { iris: '#ffd860' }).detail(21, 31, 6, 3, INK).detail(22, 31, 2, 1, '#8c84a0').detail(20, 37, 8, 1, '#686c90');
    art.part('8,40 24,44 40,40 39,47 24,48 9,47', rampOf('#ff9c84', '#e04c50', '#982c48'), { puff: 3, fur: 0.2, coats: [WHITE], marks: (x, y) => (Math.floor(x / 4) % 2 === 0 && Math.floor(y / 3) % 2 === 0 ? 1 : 0) });
  } },
  tucan: { sky: ['#ffb87c', '#38847c'], draw(art) {
    const bill = rampOf('#fff8a8', '#ffdc50', '#ffa83c', '#ec7030', '#ac4030');
    art.part('4,48 7,37 18,32 30,37 34,48', NIGHT, { puff: 9, scallop: 4, flow: 1.4 });
    art.part('14,46 15,34 22,31 28,36 28,48', rampOf('#ffffff', '#fff4c4', '#ffd070', '#e89c4c'), { puff: 6, fur: 0.2, flow: 1.5, flat: true });
    art.part('4,22 7,11 16,6 26,9 31,18 28,29 19,35 9,32', NIGHT, { puff: 11, scallop: 3, flow: 1.5 });
    art.part('13,20 16,14 23,14 27,19 24,26 17,27', rampOf('#d8fcff', '#6cd8f4', '#3098cc', '#1c5c94'), { puff: 4, flat: true });
    art.part('25,16 32,9 41,10 47,18 48,30 44,28 36,26 27,27', bill, { puff: 8 }).part('27,25 36,25 44,27 47,31 38,32 29,31', rampOf('#ffb850', '#f07c30', '#b04c2c', '#6c2c30'), { puff: 3 });
    art.part('43,16 47,19 48,31 44,27', rampOf('#6c5468', '#342438', '#1c1220'), { puff: 2, flat: true });
    const y = 18;
    if (art.mood === 'open') art.detail(18, y, 5, 5, INK).detail(18, y, 1, 1, '#3098cc').detail(22, y, 1, 1, '#3098cc').detail(19, y + 1, 2, 1, '#ffffff');
    else if (art.mood === 'closed') art.detail(17, y + 3, 7, 1, INK).detail(16, y + 2, 1, 1, INK).detail(24, y + 2, 1, 1, INK);
    else art.detail(18, y + 1, 5, 1, INK).detail(17, y + 2, 1, 1, INK).detail(23, y + 2, 1, 1, INK).detail(16, y + 3, 1, 1, INK).detail(24, y + 3, 1, 1, INK);
    art.part('5,12 9,2 17,3 21,9', rampOf('#c8f084', '#64ac54', '#347048'), { puff: 2, fur: 0.4, flow: 1 }).part('4,9 8,4 13,6 11,11', rampOf('#ffd0e0', '#ff6c9c', '#b83c78'), { puff: 2.4 }).detail(8, 7, 2, 2, '#ffe060');
  } },
  flamenco: { sky: ['#fff0c0', '#e88ca0'], draw(art) {
    const pink = rampOf('#fff4f0', '#ffc8cc', '#ff94ac', '#e86488', '#b04478', '#743060');
    art.part('3,48 6,39 16,35 30,38 38,48', pink, { puff: 9, scallop: 4.4, flow: 1.4 });
    art.limb('17,46 9,38 8,28 14,19', [12, 11, 9.6, 10], pink, { fur: 0.2 });
    art.part('8,18 11,8 21,5 31,9 34,18 29,26 18,27 11,25', pink, { puff: 9, fur: 0.2, flow: 0.3, grain: 3 });
    art.part('28,13 36,14 42,20 42,29 36,31 33,25 27,24', WHITE, { puff: 5 }).part('37,24 43,22 44,31 39,37 34,34 35,29', rampOf('#6c5468', '#342438', '#1c1220'), { puff: 4 });
    art.detail(33, 17, 2, 1, '#b8a8bc').part('19,17 22,13 28,14 30,19 26,23 20,22', rampOf('#fffce0', '#ffe8a0', '#e8b87c'), { puff: 3, flat: true });
    const [x, y] = [23, 16];
    if (art.mood === 'open') art.detail(x, y, 4, 5, INK).detail(x + 1, y + 1, 2, 1, '#ffffff');
    else if (art.mood === 'closed') art.detail(x - 2, y + 3, 7, 1, INK);
    else art.detail(x, y + 1, 4, 1, INK).detail(x - 1, y + 2, 1, 1, INK).detail(x + 4, y + 2, 1, 1, INK).detail(x - 2, y + 3, 1, 1, INK).detail(x + 5, y + 3, 1, 1, INK);
    art.detail(x - 2, y - 1, 2, 1, INK).detail(15, 21, 4, 2, '#ff5c84', 0.45);
    for (const plume of ['12,9 6,3 9,-1 16,5', '16,7 14,-1 19,-2 20,6', '20,7 24,0 28,1 24,8']) art.part(plume, pink, { puff: 2.4, scallop: 3, flow: -1.4 });
  } },
  ajolote: { sky: ['#a8ecf0', '#4c6cb8'], draw(art) {
    const skin = rampOf('#fffafa', '#ffdce0', '#ffb4c4', '#ec84a4', '#b45c8c', '#743c6c');
    const gill = rampOf('#ffb0c0', '#f45c84', '#c03470', '#7c2458');
    art.part('8,48 12,40 24,37 36,40 40,48', skin, { puff: 8 });
    for (const [a, b, r] of [[1, 9, 5], [0, 20, 5], [2, 31, 4.6]]) for (const s of [1, -1]) {
      const fx = (/** @type {number} */ x) => (s > 0 ? x : SIZE - x);
      art.limb(`${fx(12)},${20 + (b - 20) * 0.45} ${fx((12 + a) / 2)},${(b + 20) / 2} ${fx(a)},${b}`, [r, r * 0.8, 2], gill, { fur: 0.5, grain: 2, ragged: 1.3, flow: s > 0 ? 0.6 : 2.5 });
    }
    art.part('6,26 10,15 24,10 38,15 42,26 37,35 24,40 11,35', skin, { puff: 13 });
    art.eyes(11, 23).detail(21, 31, 6, 1, '#b45c8c').detail(20, 30, 1, 1, '#b45c8c').detail(27, 30, 1, 1, '#b45c8c').blush(29, '#ff6c94');
    for (const [x, y] of [[18, 15], [28, 14], [33, 18], [15, 18], [24, 18]]) art.detail(x, y, 2, 1, '#ffffff', 0.8);
    art.part('19,11 21,6 24,9 27,6 29,11 24,13', GOLD, { puff: 1.6 }).detail(24, 9, 1, 1, '#f45c84');
  } },
  elefante: { sky: ['#ffd08c', '#a8586c'], draw(art) {
    const hide = rampOf('#f0dce4', '#c8b0c4', '#9c84a4', '#745f84', '#524364', '#362c48');
    const skin = { fur: 0.2, grain: 2.6, flow: 1.4 };
    art.part('9,48 13,40 24,37 35,40 39,48', hide, { puff: 8, ...skin });
    art.pair('15,34 5,36 -2,27 -1,12 7,7 16,12', hide, { puff: 5, ...skin }).pair('12,31 6,31 2,24 3,15 9,12 14,16', PINK, { puff: 3, fur: 0.24, flow: 1.2, flat: true });
    art.part('10,20 14,10 24,6 34,10 38,20 34,30 24,34 14,30', hide, { puff: 11, ...skin });
    art.limb('24,24 24,33 23,41 27,47', [15, 11, 8.4, 6], hide, { fur: 0.44, flow: 0.05, grain: 7 });
    art.limb('17,31 15,37 17,42', [4, 3.4, 1.6], WHITE).limb('31,31 33,37 31,42', [4, 3.4, 1.6], WHITE);
    art.eyes(14, 19).blush(26, '#ff8c8c', 12);
    art.part('16,10 24,7 32,10 28,17 24,20 20,17', rampOf('#ff9c84', '#e04c58', '#982c50'), { puff: 3 }).part('22,11 24,9 26,11 24,14', GOLD, { puff: 1.6 }).detail(16, 12, 2, 1, '#ffd860').detail(30, 12, 2, 1, '#ffd860').detail(24, 17, 1, 2, '#ffd860');
  } },
  tigre: { sky: ['#ffbc6c', '#8c3454'], draw(art) {
    const fur = rampOf('#ffe49c', '#ffb850', '#f48c38', '#c46032', '#883e34', '#542834');
    const stripes = { coats: [NIGHT.slice(1)], marks: (/** @type {number} */ x, /** @type {number} */ y) => { const d = Math.abs(x - 24); return (y < 19 && Math.abs(((d + y * 0.5) % 7) - 3) < 1.1 && d > 1.5) || (d > 12 && Math.abs(((y - d * 0.25) % 6) - 3) < 1.1) ? 1 : 0; } };
    art.part('5,48 9,39 24,35 39,39 43,48', fur, { puff: 9, fur: 0.34, flow: 1.5, ...stripes });
    art.pair('6,18 5,9 10,5 17,9 17,16', fur, { puff: 4, fur: 0.3 }).pair('8,15 8,10 13,10', NIGHT, { puff: 1.4, flat: true });
    art.part('4,27 8,15 24,9 40,15 44,27 38,36 24,41 10,36', fur, { puff: 12, fur: 0.32, grain: 4, ragged: 0.6, ...stripes });
    art.pair('4,30 10,28 17,30 22,35 17,38 9,36', WHITE, { puff: 4, fur: 0.3, ragged: 0.5, flat: true });
    art.part('16,33 19,27 24,24 29,27 32,33 28,39 24,40 20,39', WHITE, { puff: 5, fur: 0.2, flat: true }).part('20,18 24,15 28,18 27,29 21,29', fur, { puff: 4, fur: 0.2, flat: true });
    art.eyes(12, 21, { iris: '#ffe058', size: 5 }).detail(21, 28, 6, 2, '#f07c8c').detail(23, 30, 2, 1, '#b84c6c').stamp('#..#..#/.##.##.', 20, 33, { '#': INK });
    art.detail(12, 18, 5, 1, '#fff8e8', 0.9).detail(31, 18, 5, 1, '#fff8e8', 0.9);
  } },
  lobo: { sky: ['#6c94c0', '#1c2c5c'], draw(art) {
    const fur = rampOf('#f4fcff', '#c4d8ec', '#94acd0', '#6880ac', '#465884', '#2c385c');
    const coat = { fur: 0.44, grain: 5, ragged: 0.9 };
    art.part('4,48 8,38 24,33 40,38 44,48', WHITE, { puff: 9, ...coat, flow: 1.5 });
    art.pair('7,21 5,0 9,0 20,12', fur, { puff: 3, ...coat, flow: 1.2 }).pair('9,16 8,5 15,12', NIGHT, { puff: 1, flat: true });
    art.part('3,27 9,14 24,9 39,14 45,27 38,33 30,38 24,42 18,38 10,33', fur, { puff: 11, ...coat, flow: 1.4 });
    art.pair('3,28 10,26 16,28 21,33 22,40 15,37 8,34', WHITE, { puff: 4, ...coat, flow: 0.8, flat: true });
    art.pair('10,18 14,16 20,19 21,22 15,20', WHITE, { puff: 2, fur: 0.3, flat: true });
    art.part('18,31 21,24 24,22 27,24 30,31 28,38 24,41 20,38', fur, { puff: 5, fur: 0.24, flow: 1.5 }).part('19,35 24,33 29,35 27,40 24,41 21,40', WHITE, { puff: 2.4, flat: true });
    art.eyes(12, 21, { iris: '#8cf0ff' }).detail(21, 32, 6, 3, INK).detail(22, 32, 2, 1, '#8c98b8').detail(23, 37, 2, 1, INK);
    art.part('22,12 24,10 26,12 25,17 23,17', rampOf('#e0fcff', '#8ce0fc', '#4c9cdc'), { puff: 1.4 });
  } },
  luna: { sky: ['#a884e0', '#241c54'], draw(art) {
    const fur = rampOf('#ffffff', '#f8f0ff', '#dcccf4', '#b4a0dc', '#8470b4', '#54447c');
    const coat = { fur: 0.32, grain: 5, ragged: 0.6 };
    for (const [a, w] of /** @type {[string, number][]} */ ([['14,50 3,42 1,29 8,17', 11], ['34,50 45,42 47,29 40,17', 11]])) art.limb(a, [w, w + 1, w - 1, 2], fur.slice(1), { ...coat, flow: 1.4 });
    art.part('9,48 13,40 24,37 35,40 39,48', fur, { puff: 7, ...coat, flow: 1.5 });
    art.pair('8,20 9,0 12,1 20,12', fur, { puff: 3, ...coat, flow: 1.2 }).pair('11,15 11,5 16,12', rampOf('#ff9cb8', '#c85c94'), { puff: 1, flat: true });
    art.part('6,24 11,14 24,10 37,14 42,24 37,32 29,38 24,41 19,38 11,32', fur, { puff: 11, ...coat, flow: 1.5 });
    art.eyes(13, 21, { iris: '#ffd860' });
    art.pair('10,20 13,18 18,20 14,20', rampOf('#ff7c94', '#d83c68'), { puff: 1, flat: true }).pair('6,27 12,28 11,30 6,29', rampOf('#ff7c94', '#d83c68'), { puff: 1, flat: true });
    art.part('22,13 24,11 26,13 24,18', rampOf('#ff7c94', '#d83c68'), { puff: 1.4, flat: true }).detail(22, 33, 4, 2, INK).detail(23, 36, 2, 1, '#8470b4');
    art.part('17,7 21,4 27,4 31,7 27,9 21,9', GOLD, { puff: 2 }).part('21,5 24,2 27,5 24,7', rampOf('#fffce0', '#ffe48c', '#f0b04c'), { puff: 2 });
  } },
  dragon: { sky: ['#ff9c5c', '#5c1c4c'], draw(art) {
    const scale = rampOf('#c8ffe0', '#6ce8b8', '#30b89c', '#1c8488', '#18586c', '#143850');
    const belly = rampOf('#fffce0', '#ffe8a0', '#e8b868', '#a87c54');
    art.part('5,48 9,38 24,34 39,38 43,48', scale, { puff: 9, scallop: 4.4, flow: 1.57 }).part('16,48 19,40 24,38 29,40 32,48', belly, { puff: 4, fur: 0.4, flow: 0, grain: 9, flat: true });
    art.limb('15,13 9,8 10,1 15,-1', [5, 4.4, 3.4, 1.6], GOLD, { fur: 0.24, flow: 1 }).limb('33,13 39,8 38,1 33,-1', [5, 4.4, 3.4, 1.6], GOLD, { fur: 0.24, flow: 2, shade: 0.08 });
    art.pair('10,24 1,20 0,26 4,28 1,33 11,31', rampOf('#ffc08c', '#f47c54', '#b8404c', '#742c4c'), { puff: 3, fur: 0.3, flow: 0.2 });
    art.part('8,23 12,13 24,9 36,13 40,23 37,32 32,38 24,41 16,38 11,32', scale, { puff: 11, scallop: 3.4, flow: 1.57 });
    for (const [x, y, r] of [[24, 7, 3.4], [24, 12, 3], [24, 17, 2.4]]) art.part(`${x - r * 0.8},${y + r} ${x},${y - r * 1.5} ${x + r * 0.8},${y + r}`, rampOf('#ffc08c', '#f47c54', '#b8404c'), { puff: 1.6 });
    art.part('14,34 17,28 24,26 31,28 34,34 30,39 24,41 18,39', scale, { puff: 6, scallop: 2.6, flow: 1.57 }).part('16,37 24,36 32,37 28,41 24,42 20,41', belly, { puff: 2, flat: true });
    art.detail(19, 31, 2, 2, '#143850').detail(27, 31, 2, 2, '#143850').detail(17, 36, 14, 1, '#143850').detail(17, 37, 1, 2, '#ffffff').detail(30, 37, 1, 2, '#ffffff');
    art.eyes(12, 21, { iris: '#ffe040', size: 5 }).pair('10,20 14,17 20,19 15,20', scale, { puff: 1.6 });
    art.limb('14,34 8,37 5,43', [1.8, 1.4, 1], GOLD, { flat: true }).limb('34,34 40,37 43,43', [1.8, 1.4, 1], GOLD, { flat: true });
  } },
};

/** Retrato completo con su cielo y esquinas redondeadas. @param {string} id @param {Mood} mood */
export function portrait(id, mood) {
  const { sky, draw } = PORTRAITS[id];
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const [light, deep] = sky.map(rgb);
  const corner = [4, 3, 2, 1];
  for (let y = 0; y < SIZE; y++) {
    const inset = corner[Math.min(y, SIZE - 1 - y)] ?? 0;
    for (let x = inset; x < SIZE - inset; x++) {
      const glow = Math.hypot(x - 17, y - 13) / 44;
      const step = Math.round(Math.min(1, glow) * 6 + ((x + y) % 2 ? 0.2 : -0.2)) / 6;
      ctx.fillStyle = `rgb(${blend(light, deep, step).map(Math.round)})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const art = new Face(mood);
  draw(art);
  const figure = art.toCanvas();
  const shadow = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const under = /** @type {CanvasRenderingContext2D} */ (shadow.getContext('2d'));
  under.drawImage(figure, 0, 0);
  under.globalCompositeOperation = 'source-in';
  under.fillStyle = `rgb(${blend(deep, [10, 6, 24], 0.55).map(Math.round)})`;
  under.fillRect(0, 0, SIZE, SIZE);
  ctx.globalCompositeOperation = 'source-atop';
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.drawImage(shadow, dx, dy);
  ctx.drawImage(figure, 0, 0);
  return canvas;
}
