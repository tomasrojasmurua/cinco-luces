/** Compañía tranquila: gatos, cisnes, grullas, panda, palomas y renos. */
import { rampOf } from '../painting.js';
import { Sculpture } from '../sculpt.js';

const INK = '#1c1424';
const SNOW = rampOf('#ffffff', '#f4f4ff', '#d0d4f0', '#a0a8d4', '#7078ac', '#485080');
const ORANGE = rampOf('#ffe4a8', '#ffb868', '#ec8844', '#bc5c38', '#843c38', '#502838');

/** Ala que nace entre dos puntos del lomo y termina en punta. @param {[number, number]} front @param {[number, number]} back @param {[number, number]} tip @param {number} deep ancho de la pluma @returns {[number, number][]} */
function wingShape([ax, ay], [bx, by], [tx, ty], deep) {
  return [[ax, ay], [ax * 0.45 + tx * 0.55 + deep * 0.3, ay * 0.45 + ty * 0.55], [tx, ty], [tx * 0.7 + bx * 0.3 - deep, ty * 0.62 + by * 0.38], [tx * 0.3 + bx * 0.7 - deep * 0.6, ty * 0.25 + by * 0.75], [bx, by]];
}

export function swan() {
  const art = new Sculpture(58, 50, { rim: '#fff8dc', ambient: '#5c6cb0' });
  art.part('3,31 9,28 14,34 12,41 7,37', SNOW, { puff: 3, scallop: 3, flow: 2.6 });
  art.part('6,36 12,30 24,27 38,29 46,34 46,42 38,48 22,49 11,45', SNOW, { puff: 10, scallop: 4, flow: 3 });
  art.limb('42,36 48,30 49,22 43,15 41,8 45,4', [11, 7.4, 5.4, 4.6, 4.4, 4.6], SNOW, { fur: 0.12 });
  art.part('5,29 12,21 24,18 35,21 40,28 36,36 24,40 13,37', SNOW, { puff: 7, scallop: 5, flow: 2.9 });
  art.part('8,24 16,17 26,17 32,22 24,27 14,29', SNOW, { puff: 4, scallop: 4.6, flow: 2.8 });
  art.part('41,5 44,1 49,2 51,5 48,8 43,8', SNOW, { puff: 3 });
  art.part('49,3 54,5 57,8 52,8 49,7', rampOf('#ffcc70', '#f88c40', '#c05430'), { puff: 1.6 });
  art.detail(49, 3, 2, 2, INK).detail(47, 4, 1, 1, INK);
  return art.toCanvas();
}

export function cygnet() {
  const down = rampOf('#fffaf0', '#ecdcd0', '#c4b0b0', '#948494', '#645a78');
  const art = new Sculpture(24, 20, { rim: '#fff8dc' });
  art.part('1,14 5,10 13,10 18,13 17,18 10,19 4,18', down, { puff: 5, fur: 0.4, flow: 0.2, grain: 2, ragged: 0.4 });
  art.limb('15,13 17,8 16,5', [5, 3.4, 3.4], down, { fur: 0.2 });
  art.part('13,4 16,1 20,2 21,5 18,7 14,7', down, { puff: 3, fur: 0.2, grain: 2 });
  art.part('20,3 24,5 20,6', rampOf('#c88c70', '#8c5050'), { puff: 1, sharp: true }).detail(18, 3, 1, 1, INK);
  return art.toCanvas();
}

/** Gata sentada. @param {number} tail */
export function sittingCat(tail) {
  const white = rampOf('#ffffff', '#fff4ec', '#ecd4d4', '#c0a0b4', '#8c7094', '#5c4870');
  const pink = rampOf('#ffc8c8', '#f09ca4', '#c06c84');
  const art = new Sculpture(46, 56, { rim: '#fff0d0', ambient: '#8c4c80' });
  const fur = { fur: 0.26, grain: 4, ragged: 0.3 };
  art.limb(`14,50 6,49 ${4 + tail},42 ${7 + tail * 2},34 ${5 + tail * 3},28`, [6, 5.4, 5, 4.6, 3.4], ORANGE, { fur: 0.4, flow: 1.4, grain: 3 });
  art.part('11,44 13,33 19,25 27,25 32,32 33,43 31,52 22,54 13,53', white, { puff: 9, flow: 1.5, ...fur });
  art.part('10,48 12,40 18,38 23,43 24,51 19,54 12,54', white, { puff: 5, flow: 1.2, ...fur, coats: [ORANGE], marks: (x, y) => (x < 17 && y < 47 ? 1 : 0) });
  art.part('25,34 31,33 31,45 33,53 27,54 26,46', white, { puff: 3, fur: 0.16, flow: 1.5 });
  art.part('31,36 35,36 34,46 37,53 32,54 31,46', white.slice(1), { puff: 3, fur: 0.16, flow: 1.5 });
  art.part('18,13 18,2 21,3 27,9', ORANGE, { puff: 2.4, fur: 0.3, flow: 1.5 }).part('20,10 20,5 24,9', pink, { puff: 1, flat: true });
  art.part('31,9 37,2 40,3 39,14', white, { puff: 2.4, fur: 0.2, flow: 1.5 }).part('34,9 37,5 38,11', pink, { puff: 1, flat: true });
  art.part('17,17 20,10 28,8 36,10 41,16 40,23 34,28 26,28 19,24', white, { puff: 8, flow: 0.3, ...fur, coats: [ORANGE], marks: (x, y) => (x + y * 0.6 < 32 && y < 18 ? 1 : 0) });
  art.stamp('#...#/.###.', 21, 18, { '#': INK }).stamp('#...#/.###.', 31, 18, { '#': INK });
  art.detail(28, 21, 3, 1, '#f07c8c').detail(29, 22, 1, 1, '#c04c64').stamp('#..#..#/.##.##.', 26, 23, { '#': '#7c5468' });
  art.detail(17, 21, 3, 1, '#ffffff', 0.7).detail(39, 21, 4, 1, '#ffffff', 0.7);
  return art.toCanvas();
}

/** Gato enroscado que respira. @param {number} breath 0 a 2 */
export function sleepingCat(breath) {
  const cream = rampOf('#ffffff', '#fff0dc', '#ecc8b0', '#b88c8c');
  const art = new Sculpture(82, 44, { rim: '#ffd89c', rimPower: 0.7, ambient: '#3c2454' });
  const tiger = { fur: 0.36, grain: 5, ragged: 0.3, coats: [ORANGE.slice(2)], marks: (/** @type {number} */ x, /** @type {number} */ y) => (Math.abs(((x + (y - 24) ** 2 / 34) % 9) - 4.5) < 1.1 && y < 27 && x > 30 ? 1 : 0) };
  const up = breath * 0.7;
  art.part([[26, 38], [27, 24 - up], [36, 14 - up], [50, 10 - up], [64, 13 - up], [74, 22 - up * 0.5], [77, 33], [70, 41], [50, 43], [34, 42]], ORANGE, { puff: 14, flow: 0.4, ...tiger });
  art.part('48,42 52,31 62,26 72,30 76,37 68,42', ORANGE, { puff: 7, fur: 0.36, flow: 0.6, grain: 4 });
  art.limb('74,36 66,42 50,42 34,42 24,41', [6, 6.4, 6, 5.4, 4], ORANGE, { fur: 0.4, coats: [ORANGE.slice(2)], marks: (x) => (Math.abs((x % 8) - 4) < 1 ? 1 : 0) });
  art.limb('36,38 26,40 18,40', [7, 5.6, 5], ORANGE, { fur: 0.24 }).part('14,38 20,37 23,40 19,43 14,42', cream, { puff: 2.4, flat: true });
  art.part('10,22 7,12 10,11 17,17', ORANGE, { puff: 2.4, fur: 0.3 }).part('11,19 9,14 14,17', rampOf('#ffb8b0', '#d8808c'), { puff: 1, flat: true });
  art.part('24,15 31,9 33,11 31,22', ORANGE, { puff: 2.4, fur: 0.3 }).part('27,16 30,12 30,18', rampOf('#f0a0a0', '#b8606c'), { puff: 1, flat: true });
  art.part('6,28 9,19 18,15 28,17 34,25 33,34 24,40 13,39 7,35', ORANGE, { puff: 9, fur: 0.3, flow: 0.3, grain: 4, ragged: 0.3, coats: [ORANGE.slice(2)], marks: (x, y) => (y < 22 && [16, 20, 24].some((s) => Math.abs(x - s) < 0.9) ? 1 : 0) });
  art.part('8,31 13,29 20,30 21,35 15,38 9,36', cream, { puff: 3.4, fur: 0.14, flat: true });
  art.stamp('#..#/.##.', 9, 27, { '#': INK }).stamp('#...#/.###.', 19, 27, { '#': INK }).detail(12, 30, 3, 1, '#e8687c').stamp('#.#.#/.#.#.', 11, 32, { '#': '#8c5458' });
  return art.toCanvas();
}

/** @param {number} wing −1 a 1 */
export function dove(wing) {
  const art = new Sculpture(38, 34, { rim: '#fff4dc', ambient: '#8c5ca0' });
  const y = 18 - wing * 13;
  art.part(wingShape([25, 17], [17, 19], [19, y + 2], 4), SNOW.slice(1), { puff: 3, scallop: 4, flow: 2.6 });
  art.part('12,18 5,16 1,18 1,22 6,23 13,22', SNOW, { puff: 3, scallop: 4, flow: 3 });
  art.part('10,20 16,15 25,14 30,17 28,23 20,26 13,24', SNOW, { puff: 5, fur: 0.12 });
  art.part('26,16 28,11 33,10 36,13 34,17 30,19', SNOW, { puff: 3.6 });
  art.part(wingShape([24, 18], [13, 20], [13, y - 2], 4), SNOW, { puff: 3, scallop: 4, flow: 2.4 });
  art.detail(36, 13, 2, 1, '#f0986c').detail(33, 12, 1, 1, INK);
  return art.toCanvas();
}

/** Panda que mastica bambú. @param {number} chew */
export function panda(chew) {
  const white = rampOf('#ffffff', '#fcfcec', '#dce0cc', '#a8b4a4', '#74867c');
  const black = rampOf('#7c8c94', '#4c5c68', '#303c4a', '#1f2834', '#121820');
  const art = new Sculpture(56, 62, { rim: '#fbffd8', ambient: '#2c5c48' });
  const fur = { fur: 0.28, grain: 3.6, ragged: 0.45 };
  art.part('8,46 11,34 20,28 34,28 44,34 48,46 44,57 28,60 12,57', white, { puff: 14, flow: 1.4, ...fur });
  art.part('9,38 14,30 26,33 40,30 46,38 38,38 28,40 18,39', black, { puff: 5, flow: 0.1, ...fur, flat: true });
  art.part('3,55 6,47 14,46 20,51 19,59 10,61 4,60', black, { puff: 6, flow: 0.8, ...fur }).part('5,53 9,51 13,54 12,58 7,58', rampOf('#c8a8a4', '#8c6c74', '#5c4854'), { puff: 2, flat: true });
  art.part('36,51 42,46 50,47 53,55 51,60 44,61 37,59', black, { puff: 6, flow: 2, ...fur }).part('43,54 47,51 50,54 49,58 44,58', rampOf('#c8a8a4', '#8c6c74', '#5c4854'), { puff: 2, flat: true });
  art.part('9,12 8,5 13,1 19,4 18,11', black, { puff: 4, ...fur }).part('37,11 37,4 43,1 48,5 47,12', black, { puff: 4, ...fur });
  art.part('8,20 11,10 20,5 34,5 44,10 48,20 45,29 36,34 20,34 11,29', white, { puff: 12, flow: 0.2, ...fur });
  art.part('13,20 17,15 23,16 23,22 17,26 13,25', black, { puff: 3, fur: 0.2, flat: true }).part('33,16 39,15 43,20 43,25 39,26 33,22', black, { puff: 3, fur: 0.2, flat: true });
  art.part('21,25 28,22 35,25 34,31 28,33 22,31', rampOf('#ffffff', '#f4f0e0', '#c8c4b4'), { puff: 4, flat: true });
  art.stamp('w#/##', 18, 18, { '#': '#0c1018', w: '#ffffff' }).stamp('w#/##', 36, 18, { '#': '#0c1018', w: '#ffffff' });
  art.stamp('####/.##.', 26, 24, { '#': '#1c1c24' }).detail(26, 28 + chew, 4, 1, '#4c3840');
  art.limb(`27,${31 + chew} 36,${27 + chew} 48,${19 + chew}`, [2.6, 2.6, 2.2], rampOf('#d8f48c', '#8cc454', '#4c8440'), {});
  art.part(`46,${20 + chew} 50,${13 + chew} 56,${12 + chew} 52,${18 + chew}`, rampOf('#e8ff9c', '#9cd85c', '#4c9444'), { puff: 1.6 }).part(`47,${20 + chew} 54,${20 + chew} 56,${25 + chew} 50,${23 + chew}`, rampOf('#c8f07c', '#74b84c', '#3c7c40'), { puff: 1.6 });
  art.part('32,38 38,31 45,33 45,40 38,44 33,43', black, { puff: 5, flow: 2.6, ...fur });
  return art.toCanvas();
}

/** Grulla en vuelo. @param {number} wing −1 a 1 */
export function flyingCrane(wing) {
  const art = new Sculpture(52, 34, { rim: '#fff4e0' });
  const tip = rampOf('#5c607c', '#30344c', '#1c1c30');
  const y = 17 - wing * 12;
  art.limb('16,18 8,19 1,20', [1.6, 1.2, 1], tip, { flat: true });
  art.part(wingShape([31, 16], [23, 18], [26, y + 3], 4), SNOW.slice(1), { puff: 2.4, scallop: 3.6, flow: 2.5, coats: [tip], marks: (_, v) => (Math.abs(v - 17) > Math.abs(y + 3 - 17) * 0.62 ? 1 : 0) });
  art.part('13,18 20,14 29,14 34,17 27,21 18,21', SNOW, { puff: 4 });
  art.limb('31,16 39,14 46,13', [4, 2.4, 2.2], SNOW, { flat: true });
  art.part(wingShape([30, 17], [18, 19], [19, y - 2], 5), SNOW, { puff: 2.6, scallop: 3.6, flow: 2.3, coats: [tip], marks: (_, v) => (Math.abs(v - 17) > Math.abs(y - 2 - 17) * 0.62 ? 1 : 0) });
  art.detail(46, 12, 2, 1, '#e8483c').detail(48, 13, 3, 1, '#d8b070').detail(47, 13, 1, 1, INK).detail(41, 14, 4, 1, '#30344c');
  return art.toCanvas();
}

/** Grulla de pie en la orilla. @param {boolean} preening */
export function standingCrane(preening) {
  const art = new Sculpture(44, 64, { rim: '#fff4e0', ambient: '#4c6c8c' });
  const legs = rampOf('#7c7c8c', '#4c4c60', '#2c2c40');
  const tail = rampOf('#6c7090', '#3c4060', '#20203c');
  art.limb('19,36 20,48 19,62', [2, 1.4, 1.4], legs, { flat: true }).limb('23,36 25,47 24,62', [2, 1.4, 1.4], legs, { flat: true });
  art.part('2,40 6,32 13,30 16,35 10,42', tail, { puff: 3, scallop: 4, flow: 2.2 });
  art.part('7,33 13,26 23,23 31,26 32,32 24,38 14,38', SNOW, { puff: 7, scallop: 4, flow: 2.9 });
  if (preening) {
    art.limb('29,27 35,21 34,13 27,12 22,17 20,24', [6, 3.6, 3, 2.8, 2.6, 2.6], SNOW, { coats: [tail], marks: (x, y) => (y < 20 && x > 27 ? 1 : 0) });
    art.part('17,23 20,21 23,23 22,27 18,27', SNOW, { puff: 2 }).detail(19, 21, 3, 1, '#e8483c').limb('19,27 17,33', [1.6, 1], rampOf('#e8c888', '#a88858'), { flat: true }).detail(21, 24, 1, 1, INK);
  } else {
    art.limb('29,27 34,21 33,12 32,5', [6, 3.8, 2.8, 2.8], SNOW, { coats: [tail], marks: (_, y) => (y > 7 && y < 19 ? 1 : 0) });
    art.part('30,5 32,2 36,3 36,6 32,7', SNOW, { puff: 2 }).detail(31, 2, 4, 1, '#e8483c').limb('36,4.5 43,6', [1.8, 1], rampOf('#e8c888', '#a88858'), { flat: true }).detail(35, 4, 1, 1, INK);
  }
  return art.toCanvas();
}

/** Reno en la nieve. @param {boolean} grazing */
export function reindeer(grazing) {
  const coat = rampOf('#f4e4dc', '#d0b0a8', '#a07c80', '#74546a', '#4c3854', '#2f2440');
  const mane = rampOf('#ffffff', '#f0ecf4', '#c4bcd4', '#9084ac');
  const horn = rampOf('#fff0d0', '#d8b898', '#a07c74', '#6c5060');
  const far = coat.slice(2);
  const art = new Sculpture(72, 76, { rim: '#c8fff0', rimPower: 0.7, ambient: '#1c4470', tint: 0.3 });
  const fur = { fur: 0.36, grain: 3.6, ragged: 0.4 };
  const leg = (/** @type {number} */ x, /** @type {typeof coat} */ ramp) => { art.part(`${x - 4},48 ${x + 4},48 ${x + 2},58 ${x + 2},70 ${x + 3},74 ${x - 1},74 ${x - 1},60`, ramp, { puff: 2.4, fur: 0.2 }).detail(x - 1, 72, 4, 2, '#201830'); };
  leg(19, far); leg(43, far);
  art.part('5,40 8,34 18,31 30,32 40,29 48,33 49,43 42,51 28,53 13,52 7,48', coat, { puff: 10, flow: 0.15, ...fur });
  art.part('4,40 8,37 9,44 6,46', mane, { puff: 2, ...fur });
  leg(12, coat); leg(36, coat);
  const antler = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s, /** @type {typeof horn} */ ramp) => {
    art.limb(`${x},${y} ${x - 5 * s},${y - 8} ${x - 3 * s},${y - 17} ${x + 4 * s},${y - 23}`, [2.4, 2.2, 1.9, 1.4], ramp, { flat: true });
    for (const [dx, dy, ex, ey] of [[-5, -8, 2, -11], [-4, -13, -10, -17], [-3, -17, -7, -23], [0, -20, 6, -17]]) art.limb(`${x + dx * s},${y + dy} ${x + ex * s},${y + ey}`, [1.7, 1.2], ramp, { flat: true });
  };
  if (grazing) {
    art.part('40,34 48,34 56,44 60,56 56,60 48,52 41,46', mane, { puff: 5, flow: 1, ...fur });
    antler(55, 52, 0.7, horn.slice(1)); antler(59, 52, 0.7, horn);
    art.part('52,53 58,52 64,59 67,67 64,71 58,68 53,60', coat, { puff: 4, fur: 0.2 }).detail(64, 68, 3, 2, INK).detail(59, 58, 2, 1, INK);
  } else {
    antler(50, 21, 0.9, horn.slice(1));
    art.part('39,38 42,28 48,20 55,21 55,30 52,42 46,48', mane, { puff: 6, flow: 1.4, ...fur });
    antler(55, 20, 1, horn);
    art.part('46,22 41,19 42,17 49,19', coat, { puff: 1.8 });
    art.part('47,20 52,17 58,19 65,25 67,29 63,32 55,30 49,27', coat, { puff: 4.4, fur: 0.2, flow: 0.4 });
    art.part('60,24 65,25 67,29 63,32 59,30', mane, { puff: 2, flat: true }).detail(65, 26, 2, 2, INK).detail(56, 21, 2, 2, INK).detail(56, 21, 1, 1, '#ffffff');
  }
  return art.toCanvas();
}
