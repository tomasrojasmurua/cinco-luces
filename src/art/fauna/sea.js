/** Fauna marina. */
import { noise, rampOf } from '../painting.js';
import { Sculpture } from '../sculpt.js';

const INK = '#101828';
const DEEP = { rim: '#d8fff0', rimPower: 0.5, ambient: '#0f4a80', tint: 0.3 };

/** @typedef {import('../painting.js').Color} Color */
/** @typedef {{ body: Color[], fin: Color[], marks?: (x: number, y: number) => number, coats?: Color[][], tall?: number, tail?: number }} FishLook */

/** Pez en dos poses de aleteo. @param {number} scale @param {FishLook} look */
export function fish(scale, { body, fin, marks, coats, tall = 1, tail = 1 }) {
  return [-1, 1].map((beat) => {
    const h = 9 * tall;
    const cy = h + 5;
    const art = new Sculpture(38, h * 2 + 10, { ...DEEP, scale });
    const y = (/** @type {number} */ v) => cy + v * h;
    art.part(`12,${y(0)} 6,${y(-0.7 * tail) + beat} 1,${y(-0.95 * tail) + beat * 2} 4,${cy + beat * 1.5} 1,${y(0.95 * tail) + beat * 2} 6,${y(0.7 * tail) + beat}`, fin, { puff: 2, fur: 0.3, flow: 0.1, grain: 5 });
    art.part(`13,${y(-0.7)} 17,${y(-1.38)} 26,${y(-1.25)} 28,${y(-0.7)}`, fin, { puff: 2, fur: 0.35, flow: 1.2 });
    art.part(`15,${y(0.7)} 17,${y(1.35)} 23,${y(1.15)} 25,${y(0.7)}`, fin, { puff: 2, fur: 0.35, flow: 1.9 });
    art.part(`9,${y(0)} 14,${y(-0.72)} 22,${y(-1)} 30,${y(-0.78)} 35,${y(-0.18)} 36,${y(0.08)} 33,${y(0.48)} 27,${y(0.88)} 19,${y(0.95)} 13,${y(0.6)}`, body, { puff: 7, scallop: 2.6, flow: Math.PI, marks, coats });
    art.part(`21,${y(0.05)} 16,${y(0.05) + 2} 14,${y(0.4) + beat} 19,${y(0.45)} 23,${y(0.3)}`, fin, { puff: 1.6, fur: 0.3, flow: 0.4 });
    art.detail(30, y(-0.28), 2, 2, INK).detail(30, y(-0.28), 1, 1, '#ffffff').detail(34, y(0.24), 2, 1, INK, 0.6);
    return art.toCanvas();
  });
}

const stripe = (/** @type {number[]} */ ...at) => (/** @type {number} */ x, /** @type {number} */ y) => (at.some((s) => Math.abs(x - s - Math.sin(y / 5) * 0.8) < 1.9) ? 1 : at.some((s) => Math.abs(x - s - Math.sin(y / 5) * 0.8) < 2.7) ? 2 : 0);

/** @type {Record<'gold'|'tang'|'clown'|'angel'|'glow', FishLook>} */
export const FISH = {
  gold: { body: rampOf('#fffcc0', '#ffe45c', '#f8bc34', '#d88428', '#94502c'), fin: rampOf('#ffd45c', '#f09c34', '#b8602c'), tall: 0.8 },
  tang: {
    body: rampOf('#b8ecff', '#5cacff', '#2c6cec', '#2044b4', '#182870'), fin: rampOf('#fff08c', '#ffc83c', '#d8842c'), tall: 1.05,
    coats: [rampOf('#3c4c8c', '#1c2454', '#101430')], marks: (x, y) => (Math.abs(y - 11 - Math.sin(x / 5) * 1.6) < 1.7 && x > 12 && x < 28 ? 1 : 0),
  },
  clown: { body: rampOf('#ffe0a0', '#ffa84c', '#f87430', '#c84824', '#7c2c2c'), fin: rampOf('#ffb45c', '#e8642c', '#5c2428'), tall: 1.02, coats: [rampOf('#ffffff', '#f0f4ff', '#b4c4e0'), rampOf('#3c2430', '#201420')], marks: stripe(15, 22.5, 29) },
  angel: { body: rampOf('#ffffff', '#fff4b8', '#fcd464', '#d89c40', '#8c5c3c'), fin: rampOf('#fff0a0', '#f0b84c', '#a8703c'), tall: 1.62, tail: 0.6, coats: [rampOf('#4c5c84', '#242c4c', '#12162c'), rampOf('#ffffff', '#ece0b0', '#a89878')], marks: stripe(15.5, 23, 30) },
  glow: { body: rampOf('#ffffff', '#c8fcff', '#7cdcfc', '#3c94dc', '#244c9c'), fin: rampOf('#c8fcff', '#5cb4ec', '#2c64b4'), tall: 0.7 },
};

/** Tortuga: aletas en cuatro poses. */
export const turtle = () => [0, 1, 2, 1].map((pose) => {
  const skin = rampOf('#f0ffc0', '#b8dc8c', '#7cac6c', '#4c7c60', '#2c5054', '#1c3444');
  const shell = rampOf('#ffe8a8', '#e0ac68', '#b47c4c', '#845440', '#54383c', '#342430');
  const art = new Sculpture(96, 70, DEEP);
  const lift = [-19, -2, 15][pose];
  art.part([[56, 36], [48, 32 + lift * 0.4], [40, 34 + Math.max(-4, lift * 0.9)], [34, 35 + Math.max(-5, lift * 1.1)], [38, 38 + Math.max(-4, lift)], [48, 41 + lift * 0.4]], skin.slice(2), { puff: 3 });
  art.part([[20, 40], [12, 42 + lift * 0.1], [4, 48 + lift * 0.2], [8, 50 + lift * 0.2], [18, 46]], skin.slice(1), { puff: 2.4 });
  art.part('66,31 74,27 82,25 90,28 92,33 88,38 80,39 70,38', skin, { puff: 5, scallop: 3.4, flow: 0.2 });
  art.part('14,41 24,44 44,46 62,44 72,38 66,48 48,52 28,50', rampOf('#fff8d0', '#e8d898', '#b0a878', '#6c7c68'), { puff: 4 });
  art.part('8,40 14,29 26,21 42,18 57,22 68,31 72,39 64,43 44,45 24,44', shell, {
    puff: 13, fur: 0.14, grain: 3, coats: [shell.slice(2)],
    marks: (x, y) => { // placas del caparazón
      const row = Math.floor((y - 18 + (x - 40) ** 2 / 90) / 8);
      const u = ((x + row * 6) / 12) % 1;
      const v = ((y - 18 + (x - 40) ** 2 / 90) / 8) % 1;
      return Math.min(u, 1 - u) * 12 + Math.min(v, 1 - v) * 3 < 1.5 || v < 0.13 ? 1 : 0;
    },
  });
  art.part([[64, 38], [56, 42 + lift * 0.25], [46, 46 + lift * 0.8], [36, 50 + lift * 1.15], [34, 54 + lift * 1.15], [44, 53 + lift * 0.85], [58, 48 + lift * 0.3], [68, 43]], skin, { puff: 4, scallop: 3.6, flow: 2.8 });
  art.stamp('.##/w##/###', 84, 28, { '#': INK, w: '#ffffff' }).detail(88, 34, 5, 1, '#2c5054');
  return art.toCanvas();
});

/** Mantarraya planeando. */
export const manta = () => [-1, -0.2, 0.7, -0.2].map((flap) => {
  const back = rampOf('#a8ecf4', '#5cacd0', '#3478b0', '#24508c', '#1a3468', '#12244c');
  const art = new Sculpture(108, 58, DEEP);
  const at = (/** @type {number} */ d, /** @type {number} */ y) => /** @type {[number, number]} */ ([54 + d, y + (Math.abs(d) / 50) ** 1.7 * flap * 17]);
  art.limb('54,40 55,48 53,57', [2.4, 1.4, 0.9], back.slice(2), {});
  art.part([at(0, 12), at(10, 13), at(24, 18), at(38, 21), at(51, 20), at(40, 28), at(26, 33), at(12, 40), at(0, 43), at(-12, 40), at(-26, 33), at(-40, 28), at(-51, 20), at(-38, 21), at(-24, 18), at(-10, 13)], back, { puff: 9, fur: 0.12, grain: 6 });
  art.part([at(6, 17), at(20, 21), at(14, 27), at(5, 26)], rampOf('#ffffff', '#c8ecf8', '#88b8dc'), { puff: 2.4, flat: true }).part([at(-6, 17), at(-20, 21), at(-14, 27), at(-5, 26)], rampOf('#ffffff', '#c8ecf8', '#88b8dc'), { puff: 2.4, flat: true });
  art.limb('48,15 45,9 47,5', [4, 3, 2], back).limb('60,15 63,9 61,5', [4, 3, 2], back);
  art.detail(43, 15, 1, 2, INK).detail(64, 15, 1, 2, INK);
  return art.toCanvas();
});

/** Ballena jorobada, con la cola en alto o en bajo. @param {number} scale */
export const whale = (scale) => [-1, 0, 1, 0].map((beat) => {
  const back = rampOf('#a8dcf4', '#64a4d0', '#3c74ac', '#285088', '#1c3868', '#142648');
  const pale = rampOf('#ffffff', '#dceefc', '#a4c8e4', '#6c98c4', '#446c9c');
  const art = new Sculpture(190, 90, { ...DEEP, scale });
  const y = 40 + beat * 5;
  art.part([[22, y], [12, y - 9 - beat * 2], [3, y - 14 - beat * 3], [6, y - 4], [9, y + 1], [4, y + 9 - beat], [2, y + 17 - beat * 2], [13, y + 9], [24, y + 5]], back, { puff: 4 });
  art.part('94,56 82,66 70,78 64,84 72,84 88,76 102,64', back.slice(2), { puff: 4 });
  art.part([[16, y], [34, 36 + beat * 2], [58, 28], [86, 20], [116, 15], [146, 17], [168, 25], [182, 36], [184, 43], [174, 50], [150, 57], [120, 61], [90, 57], [60, 50], [36, 45 + beat * 2], [18, y + 5]], back, { puff: 20, fur: 0.1, grain: 9 });
  art.part('184,43 172,43 152,44 128,46 104,48 84,52 96,58 120,62 148,59 172,52', pale, {
    puff: 9, flat: true, coats: [pale.slice(2)], marks: (x, v) => (Math.abs(((v - 40 - (x - 130) ** 2 / 900) % 3.2) - 1.6) < 0.5 ? 1 : 0),
  });
  art.part('72,25 80,15 87,16 90,21', back.slice(1), { puff: 3 });
  art.part('128,50 116,60 100,72 92,83 98,85 112,78 128,66 138,54', back, { puff: 5, fur: 0.14, flow: 2.3 });
  art.detail(153, 40, 4, 2, INK).detail(154, 40, 1, 1, '#ffffff');
  for (const [x, v] of [[166, 27], [172, 31], [160, 24], [176, 37], [150, 21], [168, 35]]) art.detail(x, v, 1, 1, '#b4e0f4', 0.7);
  return art.toCanvas();
});

/** @type {Record<'kohaku'|'tancho'|'ogon'|'sumi'|'beni', { body: Color[], patch: Color[], seed: number, cut: number }>} */
const KOI = {
  kohaku: { body: rampOf('#ffffff', '#fff4ec', '#ecd0cc', '#b8909c'), patch: rampOf('#ffa078', '#f05c3c', '#c43c34', '#8c2c3c'), seed: 3, cut: 0.47 },
  tancho: { body: rampOf('#ffffff', '#fff4ec', '#ecd0cc', '#b8909c'), patch: rampOf('#5c5c78', '#34344c', '#20202f'), seed: 8, cut: 0.56 },
  ogon: { body: rampOf('#fff4b0', '#fcc850', '#e09434', '#a0602c'), patch: rampOf('#ffe088', '#f0a840', '#b8702c'), seed: 5, cut: 0.6 },
  sumi: { body: rampOf('#ffffff', '#f4ecdc', '#c8bcac', '#8c8480'), patch: rampOf('#5c5c68', '#2c2c38', '#181820'), seed: 12, cut: 0.46 },
  beni: { body: rampOf('#f08c6c', '#d8503c', '#b0342c', '#7c2428'), patch: rampOf('#ffffff', '#f4e8d8', '#c8b0a0'), seed: 21, cut: 0.62 },
};
const KOI_TURNS = 24;
/** @type {Map<string, HTMLCanvasElement>} */
const koiPoses = new Map();

/**
 * Carpa vista desde arriba. Cada pose se esculpe la primera vez que hace falta y se guarda.
 * @param {keyof typeof KOI} kind @param {number} heading hacia dónde nada, en radianes @param {number} sway curva del cuerpo, −1 a 1 @param {number} scale
 */
export function koi(kind, heading, sway, scale) {
  const turn = ((Math.round((heading / (Math.PI * 2)) * KOI_TURNS) % KOI_TURNS) + KOI_TURNS) % KOI_TURNS;
  const bend = Math.round(sway);
  const key = `${kind} ${turn} ${bend} ${scale}`;
  const known = koiPoses.get(key);
  if (known) return known;
  const { body, patch, seed, cut } = KOI[kind];
  const art = new Sculpture(60, 60, { rim: '#ffffff', rimPower: 0.4, scale });
  const angle = (turn / KOI_TURNS) * Math.PI * 2;
  /** Del eje del pez al dibujo. @param {number} u 0 en la nariz, 1 en la cola @param {number} v @returns {[number, number]} */
  const at = (u, v) => {
    const along = 24 - u * 40;
    const side = v + Math.max(0, u - 0.3) ** 2 * bend * 15;
    return [30 + Math.cos(angle) * along - Math.sin(angle) * side, 30 + Math.sin(angle) * along + Math.cos(angle) * side];
  };
  const veil = [body[0], body[1], body[2]];
  const fin = { puff: 1.6, fur: 0.4, grain: 4, flow: angle };
  art.part([at(0.9, 0), at(1.08, -4), at(1.28, -6 + bend * 2), at(1.16, 0), at(1.26, 5 + bend * 2), at(1.06, 3.6)], veil, fin);
  for (const s of [-1, 1]) {
    art.part([at(0.26, 4 * s), at(0.3, 9 * s), at(0.42, 13 * s), at(0.44, 8 * s), at(0.38, 4 * s)], veil, fin);
    art.part([at(0.62, 3 * s), at(0.68, 6.4 * s), at(0.76, 7 * s), at(0.74, 2.6 * s)], veil, fin);
  }
  art.part([at(-0.03, 0), at(0.03, -3.4), at(0.2, -5.6), at(0.42, -5.8), at(0.68, -3.7), at(0.92, -1.5), at(0.97, 0), at(0.92, 1.5), at(0.68, 3.7), at(0.42, 5.8), at(0.2, 5.6), at(0.03, 3.4)], body, {
    puff: 5, scallop: 2.8, flow: angle + Math.PI, coats: [patch],
    marks: (x, y) => {
      const [dx, dy] = [x - 30, y - 30];
      return noise((24 - (dx * Math.cos(angle) + dy * Math.sin(angle))) / 8, (-dx * Math.sin(angle) + dy * Math.cos(angle)) / 7 + 3, seed) > cut ? 1 : 0;
    },
  });
  art.part([at(0.32, 0), at(0.45, -1.5), at(0.66, -0.6), at(0.68, 0.6), at(0.45, 1.5)], body.slice(1), { ...fin, puff: 1 });
  for (const s of [-1, 1]) {
    const [x, y] = at(0.07, 3.2 * s);
    art.detail(x, y, 1, 1, INK);
  }
  const canvas = art.toCanvas();
  koiPoses.set(key, canvas);
  return canvas;
}
