/** Cascada en la selva: tucán, mariposas azules, un colibrí y carpinchos que no se apuran por nada. */
import { createRng } from '../../core/rng.js';
import { capybara, chick, hummingbird, toucan } from '../fauna/jungle.js';
import { blend, clamp, fbm, foliage, frond, gradient, leaf, mistBank, noise, Painting, place, rampOf, rgb, smooth, stones, stopsOf } from '../painting.js';
import { lily } from './lagoon.js';
import { drift, ripple, Water } from './water.js';

const AIR = stopsOf([[0, '#2f8a7c'], [0.25, '#7fcfa0'], [0.5, '#e2f6bc'], [0.8, '#a8dca0'], [1, '#5aa880']]);
const LUSH = rampOf('#d6f28a', '#7cc85a', '#2f8a50', '#125044', '#0a2f36');
const DEEP = rampOf('#5fae62', '#277050', '#0f4440', '#082a32');

/** @param {number} width @param {number} height */
export function createJungle(width, height) {
  const rng = createRng(777);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);
  const fall = { x: width * 0.57, half: 22 * s, top: shore * 0.27 };

  art.fill((x, y) => {
    const d = Math.hypot((x - fall.x) / width, (y - shore * 0.24) / shore);
    return blend(gradient(AIR, y / shore), [255, 255, 226], clamp(0.95 - d * 1.9));
  });
  // Selva lejana, apagada por la bruma
  for (const [far, base, count] of [[0.78, 0.4, 26], [0.55, 0.54, 22]]) {
    for (let i = 0; i < count * (width / 290); i++) foliage(art, rng() * width, shore * (base + rng() * 0.12), (17 + rng() * 15) * s, (13 + rng() * 11) * s, LUSH.slice(1).map((c) => blend(c, rgb('#d8f2b8'), far)), rng, 2.4);
  }

  // Paredes de roca a cada lado del salto
  const edge = (/** @type {number} */ y, /** @type {number} */ side) => fall.x + side * (fall.half * (1 + ((y - fall.top) / shore) * 0.6) + (fbm(y / 21, side * 5, side + 9, 3) - 0.45) * 13 * s);
  art.fill((x, y) => {
    const crest = shore * (0.25 + noise(x / 21, 7, 3) * 0.07 + Math.abs(x - fall.x) / width * 0.12);
    const wall = x < edge(y, -1) || x > edge(y, 1);
    const old = art.at(x, y);
    if (!wall || y < crest) return old;
    const [shade, crack] = stones(x / (13 * s) + noise(y / 9, 1, 2) * 0.4, y / (8 * s), 12);
    const ledge = clamp(shade * 0.55 + noise(x / 4, y / 6, 14) * 0.3 + (y / shore - 0.3) * 0.25);
    const rock = blend(blend(rgb('#c4c8a4'), rgb('#2c5654'), ledge), rgb('#123238'), smooth(0.2, 0.02, crack) * 0.8);
    const moss = smooth(0.46, 0.62, fbm(x / 17, y / 12, 21, 3));
    return blend(rock, blend(LUSH[1], LUSH[3], ledge), moss * 0.9);
  }, shore * 0.2, shore);
  for (let i = 0; i < 120 * (width / 290); i++) {
    const side = rng() < 0.5 ? -1 : 1;
    const y = shore * (0.27 + rng() * 0.7);
    const x = edge(y, side) + side * rng() * width * 0.42;
    if (rng() < 0.5) foliage(art, x, y, (7 + rng() * 9) * s, (4 + rng() * 5) * s, LUSH, rng, 1.9);
    else for (let k = 0; k < 5; k++) frond(art, x, y, -Math.PI * (0.12 + k * 0.19), (12 + rng() * 9) * s, LUSH, { reach: 0.24, gap: 2 });
  }
  // Agua que cae: base fija, el movimiento va aparte
  art.fill((x, y) => {
    if (x < edge(y, -1) || x > edge(y, 1)) return art.at(x, y);
    const strand = noise(x / 2.4, y / 60, 5) * 0.65 + noise(x / 7, y / 30, 6) * 0.35;
    return blend([250, 255, 250], rgb('#86c8c4'), clamp(strand * 1.4 - 0.4));
  }, fall.top, shore);
  art.glow(fall.x, shore - 5, 74 * s, [230, 255, 235], 0.7);

  // Orilla
  for (let x = 0; x < width; x++) {
    const near = Math.abs(x - fall.x) / width;
    const top = shore - (near > 0.14 ? 7 + noise(x / 15, 2, 5) * 7 : 0) * s;
    for (let y = Math.floor(top); y < shore; y++) art.dot(x, y, blend(LUSH[1], LUSH[4], clamp((y - top) / 10)));
  }
  for (const [x, rx] of [[0.42, 13], [0.72, 11], [0.36, 8]]) {
    art.ball(width * x, shore - 2, rx * s, rx * 0.6 * s, rampOf('#c8d0b0', '#7f9688', '#3f605f', '#1c3c44'));
    foliage(art, width * x, shore - rx * 0.55 * s, rx * 0.7 * s, 2.4 * s, LUSH, rng, 1.5);
  }

  // Primer plano: rama del tucán, palmas, monsteras y flores
  const perch = { x: width * 0.2, y: shore * 0.42 };
  art.limb(-4, perch.y + 14 * s, perch.x, perch.y + 2, 5 * s, 3 * s, rampOf('#a88a68', '#6a4c42', '#38282e'));
  art.limb(perch.x, perch.y + 2, width * 0.36, perch.y - 9 * s, 3 * s, 1.2, rampOf('#a88a68', '#6a4c42', '#38282e'));
  for (let i = 0; i < 6; i++) leaf(art, width * (0.2 + i * 0.03), perch.y - i * 1.6 * s, i % 2 ? 0.9 : -0.9, 15 * s, 7 * s, LUSH);
  for (let i = 0; i < 9; i++) { // lianas
    const x = rng() * width;
    if (Math.abs(x - fall.x) < 30 * s) continue;
    const long = shore * (0.14 + rng() * 0.3);
    for (let k = 0; k < long; k++) {
      const vx = x + Math.sin(k / 23 + i) * 4;
      art.dot(vx, k, DEEP[1]);
      if (k % 7 === 0) leaf(art, vx, k, k % 2 ? 0.7 : 2.4, 5 * s, 3 * s, LUSH);
    }
  }
  for (let i = 0; i < 8; i++) frond(art, i % 2 ? width + 6 : -6, shore * (0.03 + i * 0.035), i % 2 ? Math.PI * (1.02 - i * 0.045) : i * 0.09 - 0.1, (76 + rng() * 34) * s, i < 4 ? DEEP : LUSH, { droop: 0.95, reach: 0.3 });
  for (const [x, y, angle, size] of [[0, 0.7, -0.7, 52], [0, 0.82, -0.25, 58], [0, 0.93, 0.1, 50], [1, 0.72, 3.8, 50], [1, 0.84, 3.4, 60], [1, 0.95, 3.05, 48]]) leaf(art, x * width, shore * y, angle, size * s, size * 0.46 * s, LUSH, 0.75);
  for (const [x, y] of [[0.09, 0.79], [0.2, 0.9], [0.91, 0.8], [0.82, 0.92], [0.05, 0.62]]) flower(art, width * x, shore * y, (5 + rng() * 2) * s);

  const still = art.toCanvas();
  const water = new Water(width, height, shore, { far: 'rgba(150,220,170,.22)', near: 'rgba(6,60,64,.84)', glint: '#f4ffe0', calm: 1.5, clarity: 0.86 });
  const banks = [mistBank(width * 2, Math.round(34 * s), '#f0ffdc', 101, 0.6), mistBank(width * 2, Math.round(24 * s), '#e2ffe8', 104, 0.7)];
  const animals = { capybara: [capybara(0), capybara(1)], chick: chick(), toucan: [toucan(0), toucan(1)], hummingbird: [1, 0.1, -0.9].map(hummingbird) };
  const morphos = Array.from({ length: 6 }, (_, i) => ({ a: rng() * 9, b: rng() * 9, x: rng() * width, y: shore * (0.3 + rng() * 0.55), warm: i % 3 === 2 }));
  const streaks = Array.from({ length: Math.round(54 * s) }, () => ({ u: rng() * 2 - 1, at: rng(), speed: 0.55 + rng() * 0.6, long: 7 + rng() * 17 }));
  const pads = Array.from({ length: Math.round(width / 20) }, () => ({ x: rng() * width, y: shore + (height - shore) * (0.25 + rng() * 0.7), bloom: rng() < 0.55 }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t */
    draw(ctx, t) {
      ctx.drawImage(still, 0, 0);
      for (const { u, at, speed, long } of streaks) {
        const v = (at + t * speed) % 1;
        const y = fall.top + v * v * (shore - fall.top);
        ctx.globalAlpha = 0.4 + v * 0.5;
        ctx.fillStyle = u * 7 % 1 > 0.4 ? '#ffffff' : '#a4dcd4';
        ctx.fillRect(Math.round(fall.x + u * fall.half * (0.86 + v * 0.3)), Math.round(y), 1, Math.round(Math.min(long * (0.4 + v), shore - y)));
      }
      for (let i = 0; i < 26; i++) { // espuma
        const age = (t * 0.7 + i * 0.137) % 1;
        const size = 2 + Math.round(age * 5);
        ctx.globalAlpha = 0.7 * (1 - age);
        ctx.fillStyle = '#f4fff4';
        ctx.fillRect(Math.round(fall.x + Math.sin(i * 7) * fall.half * (0.9 + age)), Math.round(shore - 3 - age * (9 + (i % 5) * 4)), size, size);
      }
      ctx.globalAlpha = 1;
      drift(ctx, banks[0], shore * 0.52, t * 2.4, 0.7);
      drift(ctx, banks[1], shore - 21 * s, -t * 3.4, 0.75);
      place(ctx, animals.toucan[Math.sin(t * 0.8) > 0.55 ? 1 : 0], perch.x + 5, perch.y + 17);
      const herd = width * 0.25;
      place(ctx, animals.capybara[Math.sin(t * 3) > 0.4 ? 1 : 0], herd, shore + 1);
      place(ctx, animals.chick, herd - 9, shore - 36 + (Math.sin(t * 2.2) > 0.9 ? -1 : 0));
      place(ctx, animals.capybara[0], width * 0.87, shore + 2, true);
      const hover = { x: width * 0.8 + Math.sin(t * 0.6) * 22 * s, y: shore * 0.62 + Math.sin(t * 1.3) * 7 };
      place(ctx, animals.hummingbird[Math.floor(t * 18) % 3], hover.x, hover.y, Math.cos(t * 0.6) < 0);
      for (const m of morphos) {
        const x = m.x + Math.sin(t * 0.33 + m.a) * 42 * s;
        const y = m.y + Math.sin(t * 0.9 + m.b) * 13 + Math.sin(t * 3 + m.a) * 3;
        butterfly(ctx, x, y, Math.abs(Math.sin(t * 7 + m.b)), m.warm);
      }
      water.draw(ctx, t);
      for (let i = 0; i < 3; i++) ripple(ctx, fall.x, shore + 7 * s, ((t * 0.5 + i / 3) % 1), '#f4fff0');
      for (const { x, y, bloom } of pads) lily(ctx, x, y, 0.8 + ((y - shore) / (height - shore)) * 1.7, bloom);
    },
  };
}

/** Hibisco. @param {Painting} art @param {number} x @param {number} y @param {number} r */
function flower(art, x, y, r) {
  const petals = rampOf('#ffd0dc', '#ff6a94', '#d42c6c', '#7c1c50');
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - 1.2;
    art.ball(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.6, r * 0.62, r * 0.55, petals);
  }
  art.ball(x, y, r * 0.28, r * 0.28, rampOf('#7c1c50', '#5a1440'));
  art.limb(x, y, x + r * 0.7, y - r * 0.7, 0.8, 0.8, rampOf('#fff0a0', '#ffc83a'));
}

/** @param {CanvasRenderingContext2D} ctx @param {number} cx @param {number} cy @param {number} open @param {boolean} [warm] */
export function butterfly(ctx, cx, cy, open, warm = false) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const w = 1 + open * 4.4;
  const [edge, wing, shine] = warm ? ['#7a3420', '#ff9a3a', '#ffe08a'] : ['#1a3c8a', '#2f8cf0', '#a8f0ff'];
  const spans = [[-4, 0.95], [-3, 1], [-2, 0.85], [-1, 0.55], [0, 0.6], [1, 0.72], [2, 0.5]];
  for (const [dy, reach] of spans) {
    const half = Math.max(1, Math.round(w * reach));
    ctx.fillStyle = edge;
    ctx.fillRect(x - half, y + dy, half * 2 + 1, 1);
    if (half < 2) continue;
    ctx.fillStyle = dy === -2 || dy === 1 ? shine : wing;
    ctx.fillRect(x - half + 1, y + dy, half * 2 - 1, 1);
  }
  ctx.fillStyle = '#1a1420';
  ctx.fillRect(x, y - 4, 1, 7);
}
