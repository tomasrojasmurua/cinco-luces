/** Fauna de la sabana. */
import { rampOf, stones } from '../painting.js';
import { Sculpture } from '../sculpt.js';

const INK = '#1a1220';
const WARM = { rim: '#ffd89a', rimPower: 0.7, ambient: '#5a2450' };

/** Elefante caminando. @param {number} phase de 0 a 1 @param {number} scale */
export function elephant(phase, scale) {
  const hide = rampOf('#e8b8a0', '#c08c88', '#946878', '#6c4c66', '#4a3452', '#30223e');
  const far = hide.slice(3);
  const art = new Sculpture(108, 80, { ...WARM, scale });
  const skin = { fur: 0.2, grain: 2.4, flow: 1.5 };
  const swing = Math.sin(phase * Math.PI * 2);
  const lift = Math.max(0, Math.cos(phase * Math.PI * 2)) * 2.4;
  const leg = (/** @type {number} */ x, /** @type {number} */ step, /** @type {number} */ up, /** @type {typeof hide} */ ramp) => {
    const foot = x + step * 7;
    art.part(`${x - 7},38 ${x + 8},38 ${x + 7 + step * 3},54 ${foot + 6},${66 - up} ${foot + 8},${77 - up} ${foot + 1},${79 - up} ${foot - 7},${77 - up} ${foot - 6},${66 - up} ${x - 7 + step * 3},54`, ramp, { puff: 6, ...skin });
    for (const dx of [2, 5]) art.detail(foot + dx, 76 - up, Math.max(1, Math.round(2 * scale)), 1, '#ecd0b8');
  };
  leg(27, -swing, lift, far);
  leg(66, swing, 0, far);
  art.limb('9,26 5,34 4,44 5,49', [3, 2, 1.4, 3], far, { fur: 0.3, flow: 1.5 });
  art.part('6,36 8,24 17,15 31,11 46,13 60,12 72,17 77,30 74,44 64,51 46,54 28,53 13,49', hide, { puff: 17, ...skin, ragged: 0.12 });
  leg(18, swing, 0, hide);
  leg(58, -swing, lift, hide);
  const sway = Math.sin(phase * Math.PI * 2 + 0.8) * 3;
  art.part('66,18 73,8 83,6 92,11 96,21 94,33 87,40 77,39 69,31', hide, { puff: 12, ...skin });
  art.limb(`90,24 95,35 ${95 + sway * 0.4},47 ${94 + sway},58 ${97 + sway},66 ${102 + sway},67`, [15, 12, 9, 7, 5, 4], hide, { fur: 0.42, flow: 0.15, grain: 5 });
  art.limb('86,36 92,42 99,43', [4, 3, 1.4], rampOf('#fffaf0', '#ffe8c0', '#e0b48c', '#a87868'), { puff: 2 });
  art.part('60,14 68,8 76,12 78,23 75,36 68,46 60,42 56,29 57,19', hide, { puff: 5, fur: 0.24, grain: 6, flow: 1.3, shade: 0.03, ragged: 0.2 });
  art.detail(85, 20, 2, 2, INK).detail(85, 20, 1, 1, '#ffe8d0');
  return art.toCanvas();
}

/** @param {number} bend cuánto agacha la cabeza */
export function giraffe(bend) {
  const coat = rampOf('#fff0c0', '#f8d088', '#e0a45c', '#b07448', '#7c4c40', '#4c2c38');
  const patch = rampOf('#d88c4c', '#b06438', '#884430', '#5c2c30', '#3c1c2c');
  const far = coat.slice(2);
  const art = new Sculpture(84, 134, WARM);
  const spots = (/** @type {number} */ size) => ({ coats: [patch], marks: (/** @type {number} */ x, /** @type {number} */ y) => (stones(x / size, y / size, 5)[1] > 0.2 ? 1 : 0) });
  const leg = (/** @type {number} */ x, /** @type {number} */ knee, /** @type {typeof coat} */ ramp) => {
    art.part(`${x - 5},78 ${x + 6},78 ${x + 3 + knee},94 ${x + 3 + knee},104 ${x + 2},118 ${x + 4},131 ${x - 2},131 ${x - 2},118 ${x - 2 + knee},104 ${x - 3 + knee},94`, ramp, { puff: 3 });
    art.detail(x - 2, 130, 6, 3, '#3c2028');
  };
  leg(25, 1, far);
  leg(54, 2, far);
  art.limb('9,72 6,84 7,95 6,102', [3, 1.8, 1.4, 4], far, {});
  art.part('8,74 12,65 24,61 38,60 50,56 58,62 58,74 52,84 38,87 20,87 11,83', coat, { puff: 11, ...spots(6.5) });
  leg(16, -1, coat);
  leg(47, 1, coat);
  const [hx, hy] = [66 + bend, 16 + Math.abs(bend) * 0.6];
  art.part(`42,64 50,48 56,34 ${hx - 5},${hy + 2} ${hx + 3},${hy + 4} ${hx - 1},${hy + 18} 61,54 59,70 51,76`, coat, { puff: 7, ...spots(5.4) });
  art.limb(`43,58 50,42 55,28 ${hx - 6},${hy - 1}`, [2, 3, 3, 3], rampOf('#c87840', '#8c4c30', '#5c2c30'), { fur: 0.6, flow: 0.4, ragged: 0.6, flat: true });
  art.limb(`${hx - 1},${hy - 2} ${hx - 2},${hy - 9}`, [2, 2.6], patch, {});
  art.limb(`${hx + 3},${hy - 2} ${hx + 3},${hy - 9}`, [2, 2.6], patch, {});
  art.part(`${hx - 6},${hy - 1} ${hx - 13},${hy - 3} ${hx - 11},${hy + 1} ${hx - 5},${hy + 3}`, coat, { puff: 2 });
  art.part(`${hx - 6},${hy} ${hx - 1},${hy - 4} ${hx + 6},${hy - 3} ${hx + 13},${hy + 3} ${hx + 16},${hy + 7} ${hx + 13},${hy + 11} ${hx + 5},${hy + 9} ${hx - 3},${hy + 7}`, coat, { puff: 5 });
  art.part(`${hx + 9},${hy + 2} ${hx + 15},${hy + 6} ${hx + 13},${hy + 11} ${hx + 8},${hy + 9}`, rampOf('#fff4dc', '#e8c49c', '#b08870'), { puff: 3, flat: true });
  art.detail(hx + 2, hy, 3, 2, INK).detail(hx + 3, hy, 1, 1, '#fff4e0').detail(hx + 13, hy + 6, 1, 1, '#5c3438').detail(hx + 10, hy + 9, 4, 1, '#7c4c44');
  return art.toCanvas();
}
