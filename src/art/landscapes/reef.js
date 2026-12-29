/** Arrecife: jardín de corales bajo el sol, con tortuga, mantarraya y cardúmenes que van y vienen. */
import { createRng } from '../../core/rng.js';
import { blend, branch, clamp, fbm, foliage, gradient, noise, Painting, place, rampOf, rgb, smooth, stones, stopsOf } from '../painting.js';
import { bubbles, drowned, fish, manta, sunbeams, turtle } from './sea-life.js';

const SEA = stopsOf([[0, '#c8fff0'], [0.07, '#6fe4e0'], [0.28, '#2bb0d0'], [0.6, '#1878b0'], [1, '#12497e']]);
const CORALS = [
  rampOf('#ffe0c8', '#ff9a7a', '#e2525e', '#8a2c58'), rampOf('#ffe6f4', '#ff8cc0', '#c8489c', '#6a2a78'),
  rampOf('#fff6b8', '#ffc84a', '#e08a34', '#8a4a40'), rampOf('#ecd8ff', '#b088f4', '#6e50c0', '#383480'), rampOf('#d8ffd8', '#6ce0a8', '#2a9a94', '#185a78'),
];

/** Coral cerebro. @param {Painting} art @param {number} x @param {number} y @param {number} r @param {import('../painting.js').Color[]} ramp */
function brain(art, x, y, r, ramp) {
  art.ball(x, y - r * 0.5, r, r * 0.8, ramp);
  for (let j = -r; j < r; j++) for (let i = -r; i < r; i++) {
    if ((i / r) ** 2 + (j / (r * 0.8)) ** 2 < 0.86 && Math.abs(noise((x + i) / 4, (y + j) / 4, 5) - 0.5) < 0.09) art.dot(x + i, y - r * 0.5 + j, ramp[3], 0.55);
  }
}

/** Esponjas tubulares. @param {Painting} art @param {number} x @param {number} y @param {number} h @param {import('../painting.js').Color[]} ramp @param {() => number} rng */
function tubes(art, x, y, h, ramp, rng) {
  for (let i = 0; i < 5; i++) {
    const [tx, tall, r] = [x + (i - 2) * h * 0.19, h * (0.55 + rng() * 0.5), h * 0.1];
    art.limb(x + (i - 2) * h * 0.1, y, tx, y - tall, r * 0.8, r, ramp);
    art.ball(tx, y - tall, r * 1.15, r * 0.6, [ramp[0], ramp[1]]);
    art.ball(tx, y - tall, r * 0.65, r * 0.32, [ramp[3], ramp[3]]);
  }
}

/** Abanico de mar. @param {Painting} art @param {number} x @param {number} y @param {number} r @param {import('../painting.js').Color[]} ramp */
function fan(art, x, y, r, ramp) {
  for (let a = -1.25; a <= 1.25; a += 0.05) {
    const reach = r * (0.82 + noise(a * 5, x, 4) * 0.32);
    for (let k = 2; k < reach; k++) {
      const [px, py] = [x + Math.sin(a) * k, y - Math.cos(a) * k];
      const vein = Math.abs(((a + 1.25) * 6 + Math.sin(k / 5) * 0.2) % 1 - 0.5) < 0.12 + (1 - k / reach) * 0.3;
      if (vein || Math.round(k + a * 9) % 4 === 0) art.dot(px, py, ramp[vein ? (a < 0 ? 0 : 1) : 2]);
    }
  }
}

/** @param {Painting} art @param {number} x @param {number} y @param {number} size @param {import('../painting.js').Color[]} ramp @param {() => number} rng */
function anyCoral(art, x, y, size, ramp, rng) {
  const kind = rng();
  if (kind < 0.24) brain(art, x, y, size * 0.62, ramp);
  else if (kind < 0.44) tubes(art, x, y, size * 1.4, ramp, rng);
  else if (kind < 0.64) fan(art, x, y, size * 1.35, ramp);
  else if (kind < 0.86) {
    const tips = [];
    for (let i = -1; i <= 1; i++) tips.push(...branch(art, { x, y, angle: -Math.PI / 2 + i * 0.5, length: size * 0.62, width: size * 0.2, depth: 1 }, [ramp[1], ramp[2]], rng));
    for (const tip of tips) art.ball(tip.x, tip.y, 1.5, 1.5, [ramp[0], ramp[1]]);
  } else foliage(art, x, y - size * 0.35, size * 0.8, size * 0.45, ramp, rng, 1.8);
}

/** @param {number} width @param {number} height */
export function createReef(width, height) {
  const rng = createRng(3030);
  const shore = Math.round(height * 0.6);
  const s = Math.min(width, 380) / 290;
  const art = new Painting(width, height);
  const water = rgb('#2596c0');

  art.fill((x, y) => {
    const v = y / height;
    const wave = smooth(0.52, 0.6, noise(x / 15 + y / 9, y / 4, 6)) * smooth(0.1, 0, v);
    return blend(gradient(SEA, v), [240, 255, 250], wave * 0.8);
  });
  art.glow(width * 0.55, -10, 200 * s, [220, 255, 230], 0.55);

  // Arrecifes lejanos
  for (const [k, far] of [[0.36, 0.86], [0.46, 0.72]]) {
    const deep = blend(rgb('#103c68'), water, far);
    for (let x = 0; x < width; x++) {
      const top = height * k + (fbm(x / 34, k * 30, 5, 4) - 0.5) * 100 * s - Math.abs(x / width - 0.5) * 60 * s;
      for (let y = Math.floor(top); y < height; y++) art.dot(x, y, blend(blend(deep, water, -0.15), gradient(SEA, y / height), smooth(top, top + 150 * s, y)));
      if (rng() < 0.16) anyCoral(art, x, top + 3, (7 + rng() * 7) * s, drowned(CORALS[Math.floor(rng() * 5)], blend(water, deep, 0.35), far - 0.06), rng);
    }
  }

  // Paredes de roca que enmarcan el agua abierta
  const inner = (/** @type {number} */ y, /** @type {number} */ side) => {
    const v = y / height;
    const reach = side < 0 ? smooth(0.17, 0.62, v) * 0.33 : smooth(0.29, 0.62, v) * 0.36;
    return (reach + (fbm(y / 33, side * 9, 17, 4) - 0.5) * 0.17 * smooth(0.12, 0.35, v)) * width;
  };
  const floor = (/** @type {number} */ x) => shore + 5 + (noise(x / 30, 3, 9) - 0.5) * 15 * s;
  art.fill((x, y) => {
    const left = inner(y, -1) - x;
    const right = x - (width - inner(y, 1));
    const inside = Math.max(left, right);
    if (y > floor(x)) { // arena
      const v = (y - floor(x)) / (height - shore);
      const rippled = Math.sin(y / (1.4 + v * 3) + Math.sin(x / 19) * 2.4 + noise(x / 13, y / 9, 3) * 5) * 0.5 + 0.5;
      return blend(blend(rgb('#a8e0d0'), rgb('#4c94a4'), clamp(rippled * 0.5 + v * 0.25)), rgb('#1a5a86'), smooth(0.35, 1.1, v) * 0.75);
    }
    if (inside < 0) return art.at(x, y);
    const [shade, crack] = stones(x / (15 * s), y / (12 * s), 8);
    const lit = clamp(0.15 + shade * 0.5 + (inside / (60 * s)) * 0.35 + noise(x / 3, y / 3, 4) * 0.2);
    return blend(blend(rgb('#7cc0b8'), rgb('#1c4a70'), lit), rgb('#0e2c50'), smooth(0.16, 0.02, crack) * 0.75);
  });
  /** Un coral en cada saliente, de atrás hacia delante. */
  for (let y = height * 0.19; y < shore; y += 5.5 * s) for (const side of [-1, 1]) {
    const reach = inner(y, side);
    for (let k = 0; k < 2; k++) {
      if (reach < 7 || rng() < 0.18) continue;
      const x = reach * (k ? rng() * 0.8 : 0.86 + rng() * 0.14);
      anyCoral(art, side < 0 ? x : width - x, y + 5, (6 + rng() * 9) * s, drowned(CORALS[Math.floor(rng() * 5)], water, 0.2 - (y / shore) * 0.16), rng);
    }
  }
  for (let i = 0; i < 34 * (width / 290); i++) {
    const v = i / (34 * (width / 290));
    const x = rng() * width;
    const y = shore + 9 + v ** 1.4 * (height - shore);
    if (Math.abs(x / width - 0.5) < 0.24 && v < 0.9 && rng() < 0.85) continue;
    anyCoral(art, x, y, (10 + v * 17 + rng() * 6) * s, CORALS[Math.floor(rng() * 5)], rng);
  }
  for (const [x, y, r] of [[0.42, 0.68, 6], [0.61, 0.76, 8], [0.36, 0.86, 9]]) starfish(art, width * x, height * y, r * s);

  const still = art.toCanvas();
  const life = {
    turtle: turtle(), manta: manta(),
    gold: fish(11, rampOf('#fff8b0', '#ffd23e', '#e0902c')), blue: fish(18, rampOf('#a8dcff', '#2f78f0', '#1c3ca0', '#141c50'), { fin: '#ffd23e', tall: 0.6 }),
    clown: fish(16, rampOf('#ffd08a', '#ff8534', '#d04a24'), { stripes: '#fff8ee', tall: 0.62 }), angel: fish(23, rampOf('#fffbe0', '#ffe27a', '#e8a83e'), { stripes: '#2a2c4c', tall: 0.95 }),
  };
  const school = Array.from({ length: 24 }, () => ({ dx: rng() * 88 - 44, dy: rng() * 44 - 22, phase: rng() * 9 }));
  const kelp = Array.from({ length: Math.round(width / 11) }, (_, i) => ({ x: i % 2 ? rng() * width * 0.24 : width * (0.78 + rng() * 0.22), y: height * (0.6 + rng() * 0.34), h: (44 + rng() * 74) * s, phase: rng() * 9, warm: rng() < 0.3 }));
  const nest = { x: width * 0.73, y: shore + 22 * s };

  return {
    shore,
    /** @param {CanvasRenderingContext2D} ctx @param {number} t @param {boolean} showFloor */
    draw(ctx, t, showFloor) {
      ctx.drawImage(still, 0, 0);
      sunbeams(ctx, t, width, height * 0.72, '#c8ffe8', 0.085);
      const pose = Math.floor(t * 2.4) % 4;
      ctx.globalAlpha = 0.72;
      place(ctx, life.manta[Math.floor(t * 1.8) % 4], width * 1.2 - ((t * 7 + 90) % (width * 1.5)), height * 0.17 + Math.sin(t * 0.4) * 9);
      ctx.globalAlpha = 1;
      const center = { x: width * (0.5 + Math.sin(t * 0.11) * 0.36), y: height * (0.37 + Math.sin(t * 0.19) * 0.07) };
      const heading = Math.cos(t * 0.11) < 0;
      for (const { dx, dy, phase } of school) place(ctx, life.gold[Math.floor(t * 6 + phase) % 2], center.x + dx * (1 + Math.sin(t * 0.3) * 0.2) + Math.sin(t + phase) * 3, center.y + dy + Math.cos(t * 0.8 + phase) * 3, heading);
      place(ctx, life.turtle[pose], ((t * 8 + 130) % (width + 120)) - 60, height * 0.29 + Math.sin(t * 0.5) * 9);
      for (let i = 0; i < 5; i++) place(ctx, life.blue[Math.floor(t * 5 + i) % 2], width * 1.1 - ((t * 13 + i * 24) % (width * 1.3)), height * (0.49 + (i % 3) * 0.025) + Math.sin(t + i) * 3, true);
      for (let i = 0; i < 2; i++) place(ctx, life.angel[Math.floor(t * 3 + i) % 2], width * (0.44 + i * 0.13) + Math.sin(t * 0.26 + i) * 50 * s, height * (0.44 + i * 0.05) + Math.sin(t * 0.7 + i * 2) * 5, Math.cos(t * 0.26 + i) < 0);
      bubbles(ctx, t, width, height, '#e8fffa');
      if (!showFloor) return;
      sway(ctx, kelp, t);
      anemone(ctx, nest.x, nest.y, 15 * s, t);
      for (let i = 0; i < 3; i++) place(ctx, life.clown[Math.floor(t * 6 + i) % 2], nest.x + Math.sin(t * 0.7 + i * 2.2) * 21 * s, nest.y - 12 * s + Math.cos(t * 0.9 + i * 2) * 8, Math.cos(t * 0.7 + i * 2.2) < 0);
    },
  };
}

/** @param {Painting} art @param {number} x @param {number} y @param {number} r */
function starfish(art, x, y, r) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - 1.3;
    art.limb(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.62, r * 0.32, r * 0.12, rampOf('#ffd0a0', '#ff7a5a', '#b83a54'));
  }
}

/** Algas largas que la corriente mece. @param {CanvasRenderingContext2D} ctx @param {{ x: number, y: number, h: number, phase: number, warm: boolean }[]} kelp @param {number} t */
function sway(ctx, kelp, t) {
  for (const { x, y, h, phase, warm } of kelp) {
    for (let k = 0; k < h; k += 2) {
      const u = k / h;
      const px = Math.round(x + Math.sin(t * 0.8 + phase + u * 3) * u * 11);
      ctx.fillStyle = warm ? (u > 0.6 ? '#f0b45c' : '#a86a44') : u > 0.6 ? '#7ce0a0' : u > 0.25 ? '#2c9a88' : '#1a6474';
      ctx.fillRect(px, Math.round(y - k), 2, 2);
      if (k % 8 < 2 && u > 0.1) ctx.fillRect(px + (k % 16 < 8 ? 2 : -4), Math.round(y - k), 4, 2);
    }
  }
}

/** @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} r @param {number} t */
function anemone(ctx, x, y, r, t) {
  for (let i = 0; i < 22; i++) {
    const u = (i / 21) * 2 - 1;
    const long = r * (1.05 - Math.abs(u) * 0.35);
    for (let k = 0; k < long; k += 1.5) {
      ctx.fillStyle = k > long - 3 ? '#fff0ff' : k > long * 0.5 ? '#e08cf0' : '#8a4cb8';
      ctx.fillRect(Math.round(x + u * r + u * k * 0.55 + Math.sin(t * 1.3 + i * 0.7 + k * 0.08) * (k / long) * 4), Math.round(y - k), 2, 2);
    }
  }
}
