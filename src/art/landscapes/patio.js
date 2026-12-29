/** Patio de arcos: estuco rosado, buganvilias, una alberca quieta y un gato que cuida la siesta. */
import { createRng } from '../../core/rng.js';
import { blend, clamp, figure, fbm, foliage, frond, gradient, leaf, noise, Painting, place, rampOf, rgb, smooth, stopsOf } from '../painting.js';
import { ripple, Water } from './water.js';

const SKY = stopsOf([[0, '#8a8ad8'], [0.4, '#d8a4d8'], [0.72, '#ffb8a8'], [1, '#ffe4b0']]);
const WALL = rampOf('#ffe0c4', '#f7ae98', '#d87c84', '#94527c', '#5a3868');
const BLOOM = rampOf('#ffc0e4', '#ff5cb0', '#d02c8c', '#7c1c6c');
const GREEN = rampOf('#c8e08a', '#6cae6c', '#2c7464', '#1c4454');

const cat = (/** @type {number} */ tail) => figure(34, 38, (art) => {
  const [fur, dark] = [rampOf('#ffffff', '#fbe8dc', '#d8b0b4', '#9c7494'), rgb('#3a2440')];
  art.limb(8, 33, 2 + tail, 26, 2.2, 1.8, fur);
  art.limb(2 + tail, 26, 5 + tail * 2, 18, 1.8, 1.4, rampOf('#ffb070', '#e07a4a'));
  art.ball(14, 28, 8, 9, fur);
  art.limb(19, 22, 20, 36, 2.8, 1.8, fur);
  art.limb(15, 32, 16, 36, 2.6, 1.8, fur);
  art.ball(13, 23, 4, 4, rampOf('#ffb070', '#e07a4a'));
  art.polygon([[14, 11], [14, 3], [19, 8]], () => rgb('#ffb070'));
  art.polygon([[20, 8], [25, 3], [25, 11]], () => fur[1]);
  art.ball(19.5, 13, 6.4, 5.6, fur);
  art.rect(17, 13, 2, 1, dark); art.rect(22, 13, 2, 1, dark); art.dot(20, 15, rgb('#f07a8a')); art.dot(21, 15, rgb('#f07a8a'));
});

const dove = (/** @type {number} */ wing) => figure(24, 20, (art) => {
  const white = rampOf('#ffffff', '#f4e8ff', '#b8a4d0');
  art.limb(5, 11, 15, 10, 1.4, 3, white);
  art.ball(18, 8.5, 2.6, 2.4, white);
  art.rect(20, 9, 2, 1, rgb('#ff9a6a'));
  for (let k = 0; k < 9; k++) art.rect(9 - k * 0.5, 9 - k * wing, 6 - k * 0.4, 1, white[k > 5 ? 2 : k > 2 ? 1 : 0]);
});

/** @param {number} width @param {number} height */
export function createPatio(width, height) {
  const rng = createRng(8181);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);
  const cx = width * 0.52;
  const sea = shore * 0.72;
  const sun = { x: cx + 8 * s, y: sea - 25 * s, r: 25 * s };

  art.fill((x, y) => {
    if (y < sea) return blend(gradient(SKY, y / sea), [255, 224, 214], smooth(0.52, 0.7, fbm(x / 48, y / 9, 6)) * 0.65);
    const v = (y - sea) / (shore - sea);
    const spark = noise(x / 9, y / 1.6, 4) > 0.66 - Math.max(0, 0.3 - Math.abs(x - sun.x) / width) ? 0.75 : 0;
    return blend(blend(rgb('#ffc4a8'), rgb('#7a86c8'), smooth(0, 0.8, v)), [255, 244, 214], spark);
  }, 0, shore);
  art.glow(sun.x, sun.y, 110 * s, [255, 200, 140], 0.5);
  for (let y = -sun.r; y < sun.r; y++) for (let x = -sun.r; x <= sun.r; x++) if (Math.hypot(x, y) < sun.r && sun.y + y < sea) art.dot(sun.x + x, sun.y + y, blend([255, 252, 226], [255, 188, 140], clamp(y / sun.r * 0.5 + 0.4)));
  for (const [x, w, h] of [[0.38, 34, 9], [0.7, 48, 13]]) for (let i = -w; i < w; i++) art.rect(width * x + i * s, sea - (1 - (i / w) ** 2) * h * s * (0.8 + noise(i / 6, x * 9, 2) * 0.4), 1, (1 - (i / w) ** 2) * h * s + 1, rgb('#b888b8'));

  /**
   * Arco: 0 fuera, 1 vano, 2 espesor del muro visto en perspectiva.
   * @param {number} x @param {number} y @param {number} ax centro @param {number} half @param {number} crown altura del arranque @param {number} deep @param {number} [floor] alféizar
   */
  const arch = (x, y, ax, half, crown, deep, floor = height) => {
    if (y > floor) return 0;
    const inside = (/** @type {number} */ dx, /** @type {number} */ grow) => Math.abs(x - ax - dx) < half - grow && (y > crown || Math.hypot(x - ax - dx, y - crown) < half - grow);
    if (!inside(0, 0)) return 0;
    return inside(deep, deep * 0.3) ? 1 : 2;
  };
  const openings = [[cx, 63 * s, shore * 0.42, 13 * s], [width * 0.105, 24 * s, shore * 0.56, 8 * s], [width * 0.935, 24 * s, shore * 0.56, 8 * s], [width * 0.105, 12 * s, shore * 0.24, 4 * s, shore * 0.355], [width * 0.935, 12 * s, shore * 0.24, 4 * s, shore * 0.355]];
  const roof = shore * 0.105;
  art.fill((x, y) => {
    let kind = 0;
    let hit = openings[0];
    for (const opening of openings) {
      kind = arch(x, y, opening[0], opening[1], opening[2], opening[3], opening[4]);
      if (kind) { hit = opening; break; }
    }
    if (kind === 1 || y < roof) return art.at(x, y);
    const grain = fbm(x / 8, y / 8, 9, 3) - 0.5;
    if (kind === 2) { // intradós: la luz del ocaso lo enciende por dentro
      const under = clamp((hit[2] - y) / hit[1]);
      return blend(blend(rgb('#ffcf94'), rgb('#e87f78'), clamp((x - hit[0]) / hit[1] * 0.6 + 0.5 + grain)), rgb('#a8547c'), under * 0.55);
    }
    let shade = 0.3 + (y / shore) * 0.24 + grain * 0.35;
    const main = Math.hypot((x - cx), Math.min(0, y - openings[0][2]));
    if (y < openings[0][2] ? Math.abs(main - 70 * s) < 3 * s : Math.abs(Math.abs(x - cx) - 70 * s) < 3 * s) shade -= 0.2; // moldura
    if (Math.abs(x - cx) > 98 * s) shade += 0.13; // cuerpos laterales, un paso más atrás
    if (Math.abs(Math.abs(x - cx) - 98 * s) < 1.4) shade += 0.35;
    if (y < roof + 7 * s) shade = y < roof + 2 * s ? 0.05 : 0.62;
    if (Math.abs(y - shore * 0.38) < 2 * s && Math.abs(x - cx) > 98 * s) shade = 0.1;
    if (y > shore * 0.93) shade += 0.2;
    const at = clamp(shade) * (WALL.length - 1);
    const i = Math.min(WALL.length - 2, Math.floor(at));
    return blend(WALL[i], WALL[i + 1], at - i);
  }, 0, shore);
  // Azulejos en el zócalo y peldaños hacia el mar
  for (let y = Math.round(shore * 0.875); y < shore * 0.93; y++) for (let x = 0; x < width; x++) {
    if (openings.some(([ax, half]) => Math.abs(x - ax) < half)) continue;
    const size = Math.max(5, Math.round(6 * s));
    const [u, v] = [Math.abs((x % size) - size / 2), Math.abs((y % size) - size / 2)];
    art.dot(x, y, u + v < size * 0.34 ? rgb('#ffd27a') : u + v < size * 0.56 ? rgb('#3c8ca8') : rgb('#f4f0e4'));
  }
  for (let i = 0; i < 4; i++) for (let y = 0; y < 6 * s; y++) for (let x = -(61 + i * 5) * s; x < (61 + i * 5) * s; x++) art.dot(cx + x, shore - (23 - i * 6) * s + y, blend(y < 2 ? rgb('#ffe4c0') : rgb('#d88a88'), rgb('#94527c'), clamp(noise((cx + x) / 6, i * 4, 3) * 0.35 + (y < 2 ? 0 : 0.2))));

  /** Maceta con planta. @param {number} x @param {number} r */
  const pot = (x, r) => {
    for (let y = 0; y < r * 1.5; y++) { const half = r * (0.68 + (1 - y / (r * 1.5)) * 0.32); for (let i = -half; i < half; i++) { const t = clamp((i / half + 1) / 2); art.dot(x + i, shore - r * 1.5 + y, y < 3 ? blend(rgb('#ffc48c'), rgb('#b85c50'), t) : blend(rgb('#e88a5c'), rgb('#7c3450'), t)); } }
  };
  for (let i = 0; i < 9; i++) leaf(art, width * 0.275, shore - 21 * s, -Math.PI * (0.08 + i * 0.105), (25 + (i % 3) * 7) * s, 7 * s, GREEN, 0.5);
  pot(width * 0.275, 12 * s);
  for (let i = 0; i < 9; i++) frond(art, width * 0.785, shore - 25 * s, -Math.PI * (0.05 + i * 0.112), (39 + (i % 3) * 7) * s, GREEN, { droop: 1.5, reach: 0.26 });
  pot(width * 0.785, 14 * s);
  for (const x of [0.013, 1.0]) { // cipreses
    const tall = shore * 0.5;
    for (let k = 0; k < tall; k++) { const half = 11 * s * Math.sin(Math.PI * clamp(k / tall * 0.82 + 0.1)) ** 0.75; for (let i = -half; i < half; i++) art.dot(width * x + i + noise(k / 3, x, 4) * 2, shore - k, blend(GREEN[1], GREEN[3], clamp((i / half) * 0.4 + 0.35 + noise((x * width + i) / 2, k / 4, 6) * 0.5))); }
  }
  // Buganvilia que cae desde la cornisa
  const vine = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ long, /** @type {number} */ wide) => {
    for (let k = 0; k < long; k += 5 * s) {
      const spread = wide * (1 - (k / long) * 0.7);
      foliage(art, x + (rng() - 0.5) * spread, y + k, spread * 0.42, 5 * s, GREEN, rng, 1.7);
      foliage(art, x + (rng() - 0.5) * spread, y + k + 2, spread * 0.46, 6 * s, BLOOM, rng, 1.7);
    }
  };
  vine(width * 0.2, roof - 3, 104 * s, 44 * s);
  vine(width * 0.33, roof - 5, 45 * s, 52 * s);
  vine(width * 0.06, roof - 3, 62 * s, 42 * s);
  vine(width * 0.83, roof - 3, 78 * s, 40 * s);
  vine(width * 0.96, roof - 4, 128 * s, 34 * s);
  for (let i = 0; i < 40; i++) art.rect(rng() * width, shore - rng() * 5, 2, 1, BLOOM[Math.floor(rng() * 3)]);

  const still = art.toCanvas();
  const water = new Water(width, height, shore, { far: 'rgba(120,210,214,.26)', near: 'rgba(36,96,142,.8)', glint: '#fff2dc', calm: 0.55, clarity: 0.9 });
  const pets = { cat: [cat(0), cat(1.5)], dove: [1, 0.2, -0.7].map(dove) };
  const petals = Array.from({ length: 24 }, () => ({ x: rng() * width, y: rng() * height, fall: 6 + rng() * 7, sway: rng() * 9 }));
  const floating = Array.from({ length: 34 }, () => ({ x: rng() * width, y: shore + 5 + rng() * (height - shore), speed: 0.6 + rng() }));

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t @param {boolean} showWater */
    draw(ctx, t, showWater) {
      ctx.drawImage(still, 0, 0);
      curtain(ctx, openings[0], shore * 0.87, 30 * s, t, 1);
      curtain(ctx, openings[0], shore * 0.87, 23 * s, t + 2, -1);
      for (let i = 0; i < 3; i++) {
        const x = ((t * 16 + i * 31) % (width + 160)) - 60;
        place(ctx, pets.dove[Math.floor(t * 7 + i) % 3], x, shore * (0.24 + i * 0.045) + Math.sin(t * 0.9 + i * 2) * 8);
      }
      place(ctx, pets.cat[Math.sin(t * 0.9) > 0.2 ? 1 : 0], cx - 34 * s, shore - 14 * s);
      if (showWater) {
        water.draw(ctx, t);
        ctx.fillStyle = '#c8f4f0'; // red de luz en el fondo
        for (let i = 0; i < width * 0.8; i++) {
          const y = shore + ((i * 37) % (height - shore));
          const near = (y - shore) / (height - shore);
          const wave = Math.sin(i * 1.7 + t * 1.2) + Math.sin(y * 0.2 - t);
          if (wave < 0.7) continue;
          ctx.globalAlpha = 0.1 + near * 0.13;
          ctx.fillRect(Math.round((i * 29 + Math.sin(t * 0.6 + y / 13) * 7) % width), y, 4 + Math.round(near * 9), 1);
        }
        ctx.globalAlpha = 1;
        for (const { x, y, speed } of floating) { ctx.fillStyle = '#ff7abc'; ctx.fillRect(Math.round((x + t * speed) % width), Math.round(y), 3, 1); ctx.fillStyle = '#ffc0e4'; ctx.fillRect(Math.round((x + t * speed) % width), Math.round(y) - 1, 2, 1); }
        for (let i = 0; i < 3; i++) ripple(ctx, width * (0.2 + i * 0.3), shore + (30 + i * 47) * s, (t * 0.16 + i * 0.33) % 1, '#fff4ec');
      }
      for (const { x, y, fall, sway } of petals) {
        ctx.fillStyle = sway > 5 ? '#ff8cc8' : '#ff5cb0';
        ctx.fillRect(Math.round(x + Math.sin(t * 0.9 + sway) * 13), Math.round((y + t * fall) % height), Math.sin(t * 3 + sway) > 0 ? 2 : 1, 1);
      }
    },
  };
}

/** Lino que la brisa infla: cuelga de la curva del arco. @param {CanvasRenderingContext2D} ctx @param {number[]} opening @param {number} floor @param {number} w @param {number} t @param {number} side 1 desde la izquierda, −1 desde la derecha */
function curtain(ctx, [cx, half, crown], floor, w, t, side) {
  for (let i = 0; i < w; i++) {
    const u = i / w;
    const from = half - 2 - i;
    const top = crown - Math.sqrt(Math.max(0, half * half - from * from));
    const fold = Math.sin(u * 15 + Math.sin(t * 0.6) * 0.9);
    ctx.fillStyle = fold > 0.35 ? '#fffaf0' : fold > -0.4 ? '#ffe4d8' : '#e8b4c4';
    ctx.globalAlpha = 0.52 + fold * 0.14;
    const h = floor - top + fold * 3;
    for (let k = 0; k < h; k += 6) {
      const v = k / h;
      const puff = (Math.sin(t * 0.7 + v * 3) * 0.5 + 0.5) * v * v * 17 * u;
      ctx.fillRect(Math.round(cx + side * (puff - from)), Math.round(top + k), u > 0.4 && v > 0.5 ? 2 : 1, 6);
    }
  }
  ctx.globalAlpha = 1;
}
