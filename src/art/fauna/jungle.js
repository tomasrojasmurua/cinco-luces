/** Fauna de la selva. */
import { rampOf } from '../painting.js';
import { Sculpture } from '../sculpt.js';

const INK = '#1c1420';

/** Carpincho en calma: `chew` mueve el hocico. @param {number} chew */
export function capybara(chew) {
  const fur = rampOf('#f4c890', '#d89c62', '#b27647', '#865238', '#5a3630', '#38222a');
  const far = fur.slice(2);
  const art = new Sculpture(66, 46, { rim: '#ffe9b8', ambient: '#1f4a48' });
  const coat = { puff: 9, fur: 0.34, flow: 0.12, grain: 5, ragged: 0.35 };
  art.part('15,30 22,30 21,38 21,42 24,45 15,45 15,38', far, { puff: 3, fur: 0.2 });
  art.part('42,28 49,28 48,38 48,42 51,45 43,45 43,38', far, { puff: 3, fur: 0.2 });
  art.part('3,27 4,18 10,11 20,8 31,8 41,10 47,15 48,24 44,32 34,36 20,37 9,35', fur, coat);
  art.part('4,28 6,19 13,16 20,20 22,29 18,37 9,37', fur, { puff: 8, fur: 0.3, flow: 0.5, grain: 5, flat: true });
  art.part('6,30 16,31 14,37 13,42 16,46 6,46 7,39', fur, { puff: 4, fur: 0.24, flow: 1.5 });
  art.part('34,28 43,29 41,38 40,42 43,46 34,46 34,39', fur, { puff: 4, fur: 0.24, flow: 1.5 });
  art.part(`38,20 38,11 42,5 48,3 55,4 61,${8 + chew} 63,${13 + chew} 61,${19 + chew} 55,${21 + chew} 48,23 42,25`, fur, { puff: 7, fur: 0.26, flow: 0.2, grain: 4, ragged: 0.2 });
  art.part(`55,${8 + chew} 60,${8 + chew} 63,${12 + chew} 61,${18 + chew} 56,${19 + chew} 53,14`, rampOf('#d8a878', '#a87450', '#7c4e3c', '#523430'), { puff: 4, fur: 0.12, flat: true });
  art.part('41,7 40,2 43,0 46,3 45,7', fur.slice(1), { puff: 2 });
  art.detail(42, 3, 2, 2, '#6a3c38').detail(61, 9 + chew, 2, 2, INK).detail(60, 10 + chew, 1, 1, '#4a2a2c').detail(56, 17 + chew, 6, 1, '#3c2228');
  art.stamp('.###./#...#', 49, 8, { '#': INK });
  for (const x of [9, 12, 37, 40]) art.detail(x, 44, 1, 2, '#38222a');
  return art.toCanvas();
}

/** @param {number} tilt */
export function toucan(tilt) {
  const black = rampOf('#7890a8', '#465a74', '#2c3a52', '#1b2438', '#111626');
  const art = new Sculpture(54, 62, { rim: '#d8f4e0', ambient: '#123c40' });
  art.part('8,40 12,37 17,40 14,52 11,61 7,61 6,52', black, { puff: 3, scallop: 5, flow: 1.7 });
  art.part('9,28 13,17 21,13 28,16 29,26 26,37 19,43 12,41 8,35', black, { puff: 7, scallop: 3.4, flow: 1.5 });
  art.part('22,16 28,16 30,22 28,29 23,30 20,24', rampOf('#ffffff', '#fff4c8', '#ffd876', '#f0a848', '#c4743c'), { puff: 5, fur: 0.16, flow: 1.4, flat: true });
  art.part('20,31 26,30 25,34 21,36', rampOf('#ff9a7a', '#f0503c', '#b82c34'), { puff: 2, flat: true });
  art.part('10,25 15,21 20,25 20,34 15,42 10,46 8,36', black, { puff: 4, scallop: 4.4, flow: 1.75 });
  art.part(`16,${15 + tilt} 16,${8 + tilt} 21,${3 + tilt} 27,${4 + tilt} 30,${9 + tilt} 28,${15 + tilt} 22,${18 + tilt}`, black, { puff: 5 });
  art.part(`28,${5 + tilt} 36,${3 + tilt} 45,${5 + tilt} 51,${11 + tilt} 52,${17 + tilt} 47,${14 + tilt} 38,${13 + tilt} 29,${14 + tilt}`, rampOf('#fff6a0', '#ffd548', '#ff9f34', '#e8662c', '#a83a30'), { puff: 5 });
  art.part(`29,${12 + tilt} 38,${12 + tilt} 47,${13 + tilt} 51,${17 + tilt} 43,${18 + tilt} 32,${17 + tilt}`, rampOf('#ffb050', '#f07a30', '#b84a2c', '#702c30'), { puff: 2 });
  art.part(`47,${8 + tilt} 51,${12 + tilt} 52,${18 + tilt} 48,${14 + tilt}`, rampOf('#5a4a58', '#2c2030', '#180f1c'), { puff: 2, flat: true });
  art.part(`20,${7 + tilt} 24,${5 + tilt} 27,${8 + tilt} 26,${12 + tilt} 22,${12 + tilt}`, rampOf('#c8f8ff', '#62d0f0', '#2c8cc4'), { puff: 2, flat: true });
  art.stamp('.##./#w##/####/.##.', 22, 7 + tilt, { '#': INK, w: '#ffffff' });
  art.stamp('##..##./.#...#./###.###', 15, 42, { '#': '#7cb0dc' });
  return art.toCanvas();
}

/** @param {number} wing −1 a 1 */
export function hummingbird(wing) {
  const green = rampOf('#e0ffc0', '#7cf0a0', '#24b888', '#107c78', '#0c4a5c');
  const art = new Sculpture(34, 26, { rim: '#f4ffd8' });
  art.part('8,16 4,20 1,25 4,25 8,22 12,18', green.slice(1), { puff: 2, scallop: 3, flow: 2.4 });
  art.part('8,17 11,11 17,8 21,9 21,14 17,19 11,20', green, { puff: 4, scallop: 2.6, flow: 2.2 });
  art.part('13,18 17,14 21,13 19,18 15,20', rampOf('#ffffff', '#dcefe0', '#9cc8bc'), { puff: 3, flat: true });
  art.part('17,9 19,5 23,5 25,8 23,11 19,12', green, { puff: 3 });
  art.part('20,10 24,9 23,13 20,13', rampOf('#ffb0d0', '#ff4a84', '#b81c5c'), { puff: 2, scallop: 1.6, flat: true });
  art.limb('24,7.5 29,7 33,7.5', [1.4, 1, 0.8], rampOf('#5a4a58', '#1c1420'), { flat: true });
  const y = -wing * 9;
  art.part([[14, 11], [10, 11 + y * 0.5], [5, 13 + y], [0, 11 + y * 1.1], [4, 7 + y * 0.85], [12, 6 + y * 0.3]], rampOf('#ffffff', '#c8f4ec', '#84ccc8', '#4a949c'), { puff: 2, scallop: 3, flow: 3.1 });
  art.detail(22, 7, 1, 1, INK).detail(22, 6, 1, 1, '#ffffff');
  return art.toCanvas();
}

export function chick() {
  const down = rampOf('#fffcc8', '#ffe468', '#f8bc3c', '#c8802c', '#7c4c2c');
  const art = new Sculpture(14, 13);
  art.part('1,8 2,5 6,4 10,6 11,9 8,12 4,12', down, { puff: 4, fur: 0.3, flow: 0.4, grain: 2 });
  art.part('6,5 7,1 10,1 12,4 10,7 7,7', down, { puff: 3, fur: 0.2, grain: 2 });
  art.part('11,3 14,4.5 11,5.5', rampOf('#ffb060', '#e8702c'), { puff: 1, sharp: true });
  art.detail(9, 3, 1, 1, INK);
  return art.toCanvas();
}
