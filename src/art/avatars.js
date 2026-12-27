/** Los ocho faroleros: retratos originales de 32×32. */
import { INK } from './palette.js';
import { Pixels } from './pixels.js';

const SIZE = 32;
const EYE = '#fff8e8';

/** @typedef {'open'|'closed'|'happy'} Mood */

/** Párpado cerrado o sonrisa con los ojos. @param {Pixels} art @param {number} x @param {number} y @param {number} width @param {Mood} mood */
function lid(art, x, y, width, mood) {
  if (mood === 'closed') art.rect(x, y, width, 1, INK);
  else art.rect(x, y - 1, width, 1, INK).set(x - 1, y, INK).set(x + width, y, INK);
}

/** @param {Pixels} art @param {Mood} mood @param {number} x @param {number} y @param {number} [gap] */
function eyes(art, mood, x, y, gap = 10) {
  for (const left of [x, x + gap]) {
    if (mood === 'open') art.rect(left, y, 2, 3, INK).set(left, y, EYE);
    else lid(art, left, y + 1, 2, mood);
  }
}

/** @type {{ name: string, sky: string[], draw: (art: Pixels, mood: Mood) => void }[]} */
const CHARACTERS = [
  {
    name: 'Zorro',
    sky: ['#2b6a73', '#17414f'],
    draw(art, mood) {
      const fur = ['#ffc27a', '#ee8a3c', '#c95c2a', '#8a3423'];
      art.ball(16, 34, 12, 9, fur);
      art.polygon([[5, 14], [6, 2], [14, 9]], fur[2]).polygon([[27, 14], [26, 2], [18, 9]], fur[3]);
      art.polygon([[7, 12], [7, 5], [12, 9]], '#4a2030').polygon([[25, 12], [25, 5], [20, 9]], '#4a2030');
      art.ball(16, 16, 11, 9, fur);
      art.polygon([[5, 16], [13, 18], [15, 26], [10, 24]], '#fff0d8').polygon([[27, 16], [19, 18], [17, 26], [22, 24]], '#ecd3bd');
      art.polygon([[12, 18], [20, 18], [18, 26], [14, 26]], '#fff0d8');
      art.rect(14, 22, 4, 2, INK).rect(15, 24, 2, 1, INK).set(14, 22, '#6b5560');
      eyes(art, mood, 9, 15, 12);
      art.rect(5, 26, 22, 3, '#2fa58c').rect(5, 28, 22, 1, '#1c7568').rect(20, 29, 4, 3, '#2fa58c').rect(23, 29, 1, 3, '#1c7568');
    },
  },
  {
    name: 'Pingüino',
    sky: ['#e08a5e', '#a04c4c'],
    draw(art, mood) {
      const coat = ['#54708c', '#30465f', '#1d2c42', '#121b2c'];
      art.ball(16, 33, 13, 10, coat).ball(16, 36, 9, 9, ['#fffaf0', '#f2ead8', '#cfc4b8']);
      art.ball(16, 16, 10, 10, coat);
      art.ball(11.5, 17, 4.5, 5.5, ['#fffaf0', '#f2ead8', '#d8cdbf']).ball(20.5, 17, 4.5, 5.5, ['#fffaf0', '#f2ead8', '#c5b9ae']);
      art.polygon([[12, 18], [20, 18], [16, 25]], '#f5a43a').rect(13, 20, 6, 1, '#b8632a');
      eyes(art, mood, 10, 15, 10);
      art.ball(16, 8, 10.5, 6, ['#ff8c74', '#e4483f', '#b02a3a', '#781c30']).rect(5, 10, 22, 3, '#ffe9c9').rect(5, 12, 22, 1, '#d6b795');
      for (let x = 7; x < 27; x += 4) art.rect(x, 10, 1, 2, '#d6b795');
      art.ball(16, 2.5, 2.5, 2.5, ['#fffaf0', '#ffe9c9', '#d6b795']);
    },
  },
  {
    name: 'Gato',
    sky: ['#e7b658', '#b8703a'],
    draw(art, mood) {
      const fur = ['#c8d0d8', '#93a0b0', '#64718a', '#3f4964'];
      art.ball(16, 35, 13, 9, ['#3b6aa8', '#28497f', '#1b315c']);
      art.polygon([[5, 16], [5, 5], [13, 11]], fur[1]).polygon([[27, 16], [27, 5], [19, 11]], fur[2]);
      art.polygon([[7, 14], [7, 9], [11, 12]], '#e79aa0').polygon([[25, 14], [25, 9], [21, 12]], '#c97683');
      art.ball(16, 19, 11.5, 8.5, fur).ball(16, 23, 5, 3.6, ['#fffaf0', '#efe6dc', '#cfc4c0']);
      for (const y of [18, 20]) art.rect(5, y, 3, 1, fur[3]).rect(24, y, 3, 1, fur[3]);
      art.rect(15, 21, 2, 1, '#e4707a').rect(15, 22, 2, 1, INK).set(14, 23, INK).set(17, 23, INK);
      for (const x of [10, 19]) {
        if (mood === 'open') art.rect(x, 17, 3, 3, '#bfe86a').rect(x + 1, 17, 1, 3, INK);
        else lid(art, x, 18, 3, mood);
      }
      art.ball(16, 9, 11, 5, ['#fffaf0', '#f0e8dc', '#c9bfc4']).rect(6, 10, 20, 3, '#1b315c').rect(8, 13, 16, 1, INK);
      art.stamp('.#./###/.#.', 15, 10, { '#': '#ffcf5c' });
    },
  },
  {
    name: 'Búho',
    sky: ['#6b4a96', '#3b2a66'],
    draw(art, mood) {
      const down = ['#d9a878', '#a87350', '#76493c', '#4a2c30'];
      art.ball(16, 34, 13, 10, down);
      for (let y = 27; y < 32; y += 2) for (let x = 8 + (y % 4); x < 25; x += 4) art.rect(x, y, 2, 1, '#f0d2a0');
      art.polygon([[5, 12], [5, 2], [14, 8]], down[1]).polygon([[27, 12], [27, 2], [18, 8]], down[2]);
      art.ball(16, 16, 12, 10, down);
      art.ball(10.5, 16, 5.5, 5.5, ['#fff2d4', '#f3d9ac', '#d3aa7c']).ball(21.5, 16, 5.5, 5.5, ['#fff2d4', '#f3d9ac', '#c0946c']);
      for (const x of [8, 19]) {
        if (mood === 'open') art.ball(x + 2.5, 16, 3, 3, ['#ffcf5c', '#ffb02e', '#e08620']).rect(x + 2, 15, 2, 3, INK).set(x + 2, 15, EYE);
        else lid(art, x + 1, 16, 4, mood);
      }
      art.polygon([[14, 18], [18, 18], [16, 23]], '#f0a040');
      art.rect(15, 14, 2, 1, '#ffe9a3').rect(4, 13, 1, 6, '#e9b24c').rect(27, 13, 1, 6, '#e9b24c');
    },
  },
  {
    name: 'Pudú',
    sky: ['#4f9c74', '#246152'],
    draw(art, mood) {
      const fur = ['#d79a68', '#a86540', '#7a4232', '#4b2830'];
      art.ball(16, 35, 12, 9, fur);
      art.rect(11, 2, 2, 7, '#f3dcb0').rect(9, 3, 2, 2, '#f3dcb0').rect(19, 2, 2, 7, '#cfae84').rect(21, 3, 2, 2, '#cfae84');
      art.ball(5.5, 13, 5, 4, fur).ball(26.5, 13, 5, 4, fur).ball(5.5, 13.5, 3, 2, ['#f2b8a0', '#d98c80']).ball(26.5, 13.5, 3, 2, ['#e8a596', '#c07770']);
      art.ball(16, 15, 9, 8.5, fur).ball(16, 21, 6.5, 5.5, ['#f0c79a', '#d49a6c', '#a86a4c']);
      art.rect(14, 19, 4, 3, INK).rect(14, 19, 2, 1, '#6b5560').rect(15, 23, 2, 1, '#6d3a34');
      for (const x of [9, 20]) {
        if (mood === 'open') art.rect(x, 13, 3, 4, INK).rect(x, 13, 2, 1, EYE);
        else lid(art, x, 15, 3, mood);
      }
      art.rect(6, 27, 20, 3, '#ffcf5c').rect(6, 29, 20, 1, '#d08c34').rect(9, 30, 4, 2, '#ffcf5c');
    },
  },
  {
    name: 'Pulpo',
    sky: ['#3d84b8', '#1f4a80'],
    draw(art, mood) {
      const skin = ['#ffb0b8', '#f0708c', '#bf4478', '#7d2a60'];
      art.ball(5, 28, 4, 4, skin).ball(27, 28, 4, 4, skin).ball(11, 30, 4.5, 4, skin).ball(21, 30, 4.5, 4, skin);
      for (const [x, y] of [[4, 28], [10, 30], [20, 30], [26, 28]]) art.rect(x, y, 2, 2, '#ffd6d0');
      art.ball(16, 16, 11.5, 12, skin);
      for (const x of [8, 18]) {
        if (mood === 'open') art.ball(x + 3, 17, 3.6, 4, ['#fffaf0', '#fff1dc', '#e0ccd0']).rect(x + 2, 16, 3, 4, INK).rect(x + 2, 16, 1, 2, EYE);
        else lid(art, x + 1, 17, 4, mood);
      }
      art.rect(14, 23, 4, 1, '#7d2a60').set(13, 22, '#7d2a60').set(18, 22, '#7d2a60').rect(6, 21, 2, 1, '#ff96a0').rect(24, 21, 2, 1, '#e0607c');
      art.ball(16, 6, 7, 4, ['#fffaf0', '#efe6dc', '#cbbfc8']).rect(7, 7, 18, 3, '#fffaf0').rect(7, 9, 18, 1, '#cbbfc8').rect(7, 7, 18, 1, '#3b6aa8');
    },
  },
  {
    name: 'Loro',
    sky: ['#f0c060', '#c97a3c'],
    draw(art, mood) {
      const green = ['#b6f07a', '#5cc05a', '#2a8a55', '#17564a'];
      art.ball(16, 35, 13, 11, green).ball(16, 36, 7, 8, ['#ffd76a', '#f2a83a', '#c96a2a']);
      art.polygon([[12, 8], [8, 0], [16, 5]], '#e4483f').polygon([[16, 6], [16, 0], [21, 5]], '#ff7a5c');
      art.ball(16, 14, 10.5, 10, green);
      art.ball(16, 7, 6, 3, ['#ff8c74', '#e4483f', '#b02a3a']);
      art.ball(10, 14, 4.5, 4.5, ['#fffaf0', '#f2ead8', '#d8cdbf']).ball(22, 14, 4.5, 4.5, ['#fffaf0', '#f2ead8', '#c5b9ae']);
      eyes(art, mood, 9, 13, 12);
      art.polygon([[12, 14], [20, 14], [20, 20], [16, 26], [13, 21]], '#4a3a4c').rect(13, 15, 3, 2, '#7d6a80').rect(13, 20, 7, 1, '#2c2030');
    },
  },
  {
    name: 'Llama',
    sky: ['#d77a8e', '#8a3f6a'],
    draw(art, mood) {
      const wool = ['#fffaf0', '#f3e6cf', '#d3bd9f', '#a08872'];
      art.ball(16, 34, 12, 11, wool);
      art.polygon([[9, 9], [7, 0], [13, 7]], wool[1]).polygon([[23, 9], [25, 0], [19, 7]], wool[2]);
      art.polygon([[9, 7], [8, 3], [11, 6]], '#e79aa0').polygon([[23, 7], [24, 3], [21, 6]], '#c97683');
      art.ball(16, 14, 8.5, 9.5, wool).ball(11.5, 7, 4, 3.5, wool).ball(20.5, 7, 4, 3.5, wool).ball(16, 6, 4.5, 4, wool);
      art.ball(16, 19, 6, 4.8, ['#fff3dc', '#e8cfa8', '#c4a37c']);
      art.rect(14, 17, 1, 2, INK).rect(17, 17, 1, 2, INK).rect(14, 21, 4, 1, '#8a5a4a');
      eyes(art, mood, 10, 12, 10);
      art.rect(7, 26, 18, 3, '#d8483f').rect(7, 28, 18, 1, '#8f2739');
      for (const [i, c] of ['#ffcf5c', '#4fc0b0', '#ffcf5c', '#4fc0b0'].entries()) art.rect(8 + i * 5, 29, 2, 3, c);
    },
  },
];

/** @param {(typeof CHARACTERS)[number]} character @param {Mood} mood */
function portrait({ sky, draw }, mood) {
  const art = new Pixels(SIZE, SIZE);
  draw(art, mood);
  art.outline(INK);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) if (!art.get(x, y)) art.set(x, y, (x + y) % 8 < 2 && y < 20 ? sky[0] : y < 18 ? sky[0] : sky[1]);
  }
  const corner = [3, 2, 1];
  return art.clip((x, y) => {
    const inset = corner[Math.min(y, SIZE - 1 - y)] ?? 0;
    return x >= inset && x < SIZE - inset;
  });
}

/** @type {Map<string, string>} */
const urls = new Map();

export const AVATAR_COUNT = CHARACTERS.length;
/** @param {number} index */
export const avatarName = (index) => CHARACTERS[index % AVATAR_COUNT].name;
/** @param {number} index @param {Mood} [mood] */
export function avatarUrl(index, mood = 'open') {
  const i = Math.abs(Math.trunc(index)) % AVATAR_COUNT;
  const key = `${i}${mood}`;
  const url = urls.get(key) ?? portrait(CHARACTERS[i], mood).toURL(4);
  urls.set(key, url);
  return url;
}
