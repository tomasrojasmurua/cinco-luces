/** Fauna del sur: flamencos, cóndor, zorro culpeo y guanacos. */
import { rampOf } from '../painting.js';
import { Sculpture } from '../sculpt.js';

const INK = '#1c1424';
const PINK = rampOf('#fff0ec', '#ffc4c4', '#ff94a4', '#e8647c', '#b4406c', '#742c5c');

/** @param {boolean} feeding */
export function flamingo(feeding) {
  const art = new Sculpture(44, 58, { rim: '#fff4e4', ambient: '#5a4a8c' });
  const legs = rampOf('#ff9cac', '#d85c7c', '#8c3860');
  art.limb('19,30 21,42 20,56', [2.4, 1.8, 1.5], legs, { flat: true });
  art.limb('22,30 27,40 22,47 22,49', [2.4, 1.8, 1.5, 1.5], legs, { flat: true });
  art.part('5,27 10,21 19,17 28,18 33,23 31,29 23,33 13,32', PINK, { puff: 7, scallop: 4, flow: 3 });
  art.part('2,30 6,24 16,20 25,22 24,27 15,31', PINK, { puff: 4, scallop: 4.6, flow: 3 });
  art.part('1,31 5,28 10,29 5,33', rampOf('#5c4058', '#2c1c30'), { puff: 1.5, flat: true });
  const bill = rampOf('#fff8e8', '#ffd8c0', '#c88c80');
  if (feeding) {
    art.limb('30,24 36,24 38,31 35,39 36,46', [6, 4.4, 3.4, 3, 3.2], PINK);
    art.part('33,45 38,44 41,47 40,51 35,51', PINK, { puff: 2.6 });
    art.part('35,50 40,50 38,55 34,56 33,53', bill, { puff: 2, flat: true });
    art.detail(33, 54, 3, 2, INK).detail(38, 47, 1, 1, INK);
  } else {
    art.limb('30,24 37,21 38,14 32,9 32,4 35,2', [6.4, 4.6, 3.4, 3, 3, 3.2], PINK);
    art.part('32,3 35,0 39,1 41,4 38,6 33,6', PINK, { puff: 2.6 });
    art.part('39,2 43,5 43,9 41,8 38,6', bill, { puff: 2, flat: true });
    art.detail(41, 8, 2, 2, INK).detail(37, 2, 1, 1, INK);
  }
  return art.toCanvas();
}

/** Cóndor planeando. @param {number} flap −1 a 1 */
export function condor(flap) {
  const art = new Sculpture(92, 40, { rim: '#ffd8c0', ambient: '#2c2c5c' });
  const plume = rampOf('#8c94b0', '#5c6484', '#3c4260', '#282c44', '#181a2c');
  const white = rampOf('#ffffff', '#e4e4f4', '#b4b4d4', '#7c80a8');
  for (const side of [-1, 1]) {
    const at = (/** @type {number} */ d, /** @type {number} */ y) => /** @type {[number, number]} */ ([46 + side * d, y - (d / 44) ** 1.6 * flap * 15 + 4]);
    for (let i = 0; i < 5; i++) { // remeras abiertas como dedos
      const [x0, y0] = at(29 - i * 0.6, 12 + i * 1.5);
      const [x1, y1] = at(44 - i * 1.6, 5 + i * 3.4);
      art.limb(`${x0},${y0} ${(x0 + x1) / 2},${(y0 + y1) / 2 - 1} ${x1},${y1}`, [4, 3, 1.6], plume, { flat: true });
    }
    art.part([at(2, 12), at(14, 9), at(26, 9), at(33, 12), at(31, 18), at(23, 22), at(12, 24), at(3, 24)], plume, { puff: 5, scallop: 5, flow: Math.PI / 2 });
    art.part([at(10, 14), at(22, 12), at(33, 14), at(26, 19), at(14, 20)], white, { puff: 4, scallop: 5, flow: Math.PI / 2, flat: true });
  }
  art.part('41,16 46,13 51,16 50,28 53,37 46,39 39,37 42,28', plume, { puff: 5, scallop: 4, flow: Math.PI / 2 });
  art.part('42,13 46,11 50,13 49,17 46,18 43,17', white, { puff: 2.4, fur: 0.3 });
  art.part('43,8 46,5 49,8 48,13 44,13', rampOf('#ffc0a8', '#d87c74', '#94485c'), { puff: 2.4 });
  art.detail(45, 5, 2, 1, '#f4e0b8').detail(44, 8, 1, 1, INK).detail(47, 8, 1, 1, INK);
  return art.toCanvas();
}

export function fox() {
  const fur = rampOf('#ffdc9c', '#f8ac60', '#d87c40', '#a85434', '#743838', '#462434');
  const cream = rampOf('#ffffff', '#fff0d8', '#e8cca8', '#b89080');
  const dark = rampOf('#7c5458', '#4c3040', '#2c1c2c');
  const art = new Sculpture(50, 52, { rim: '#fff0d0', ambient: '#4c4478' });
  const coat = { fur: 0.4, grain: 4, ragged: 0.5 };
  art.part('4,46 2,38 6,31 13,31 18,37 24,43 30,46 28,50 16,51 8,50', fur, { puff: 6, flow: 0.7, ...coat });
  art.part('24,44 30,45 34,48 30,51 24,50', cream, { puff: 3, fur: 0.4, flow: 0.2, ragged: 0.4, flat: true });
  art.part('13,46 12,34 16,25 24,20 31,22 34,30 33,40 30,48 21,50', fur, { puff: 9, flow: 1.4, ...coat });
  art.part('27,24 33,24 35,31 33,38 29,38 26,31', cream, { puff: 4, flow: 1.5, ...coat, flat: true });
  art.part('26,34 31,34 31,44 34,49 27,50 26,43', fur, { puff: 3, fur: 0.2 });
  art.part('32,34 36,35 35,44 38,49 32,49 32,43', fur.slice(1), { puff: 3, fur: 0.2 });
  art.detail(28, 45, 4, 4, '#3c2430', 0.75).detail(33, 45, 4, 4, '#2c1c2c', 0.8);
  art.part('20,10 19,1 23,3 27,10', fur.slice(1), { puff: 2, fur: 0.3, flow: 1.5 });
  art.part('21,8 21,4 24,8', dark, { puff: 1, flat: true });
  art.part('20,15 23,9 30,8 36,11 42,16 46,19 45,22 38,24 29,25 22,22', fur, { puff: 6, flow: 0.4, fur: 0.3, grain: 3 });
  art.part('29,10 31,1 35,4 36,12', fur, { puff: 2, fur: 0.3, flow: 1.5 });
  art.part('31,9 32,4 34,9', dark, { puff: 1, flat: true });
  art.part('27,21 34,19 41,19 46,20 44,23 36,25 29,25', cream, { puff: 3, fur: 0.2, flat: true });
  art.detail(45, 18, 3, 2, INK).stamp('##/w#/##', 34, 13, { '#': INK, w: '#fff4e0' }).detail(39, 22, 5, 1, '#8c5c50', 0.7);
  return art.toCanvas();
}

/** @param {boolean} grazing */
export function guanaco(grazing) {
  const wool = rampOf('#ffe4b4', '#f0b87c', '#cc8850', '#9c5c40', '#6c3c3c', '#422636');
  const cream = rampOf('#ffffff', '#fff0dc', '#e4c4a4', '#a88478');
  const far = wool.slice(2);
  const art = new Sculpture(62, 66, { rim: '#ffd0a0', rimPower: 0.7, ambient: '#542c64' });
  const coat = { fur: 0.42, grain: 3.4, ragged: 0.6 };
  const leg = (/** @type {number} */ x, /** @type {typeof wool} */ ramp) => {
    art.part(`${x - 4},40 ${x + 4},40 ${x + 2},50 ${x + 2},63 ${x + 4},65 ${x - 1},65 ${x - 1},52`, ramp, { puff: 2.4, fur: 0.2 });
    art.detail(x - 1, 64, 4, 2, '#3c2430');
  };
  leg(18, far);
  leg(42, far);
  art.part('4,32 2,38 6,40 9,34', wool.slice(1), { puff: 2, ...coat });
  art.part('5,34 8,27 17,23 28,24 38,22 45,26 46,35 41,43 29,46 15,45 7,41', wool, { puff: 10, flow: 0.15, ...coat });
  art.part('12,42 26,43 40,41 34,47 20,48', cream, { puff: 3, ...coat, flat: true });
  leg(11, wool);
  leg(34, wool);
  if (grazing) {
    art.part('38,26 45,24 52,32 56,46 55,54 50,54 47,46 42,38', wool, { puff: 5, flow: 1, ...coat });
    art.part('49,50 55,48 60,54 60,61 56,64 52,61', rampOf('#b08c84', '#7c5c5c', '#503844', '#2c1c2c'), { puff: 3, fur: 0.2 });
    art.part('50,51 46,45 50,45 53,49', far, { puff: 1.6 }).detail(56, 54, 1, 2, INK);
  } else {
    art.part('38,28 43,20 46,9 49,5 54,8 53,18 51,30 45,37', wool, { puff: 5, flow: 1.4, ...coat });
    art.part('50,10 53,12 52,24 48,34 46,30 50,20', cream, { puff: 2.4, ...coat, flow: 1.5, flat: true });
    art.part('46,6 45,-1 49,1 50,6', wool.slice(1), { puff: 1.6 }).part('50,5 51,-1 54,2 53,7', wool, { puff: 1.6 });
    art.part('46,8 50,4 56,5 61,9 61,13 55,14 49,14', rampOf('#c8a498', '#8c6c68', '#5c444c', '#32222e'), { puff: 4, fur: 0.2 });
    art.detail(53, 7, 2, 2, INK).detail(54, 7, 1, 1, '#ffe8d0').detail(60, 9, 1, 1, INK).detail(57, 12, 4, 1, '#3c2830');
  }
  return art.toCanvas();
}
