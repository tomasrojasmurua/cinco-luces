/** Stickers de 20×20 para reaccionar. El orden coincide con STICKER_NAMES. */
import { INK } from './palette.js';
import { Pixels } from './pixels.js';

const SIZE = 22;
const YELLOW = ['#fff3a0', '#ffd34f', '#f3a52e', '#c56f22'];

/** @type {((art: Pixels) => void)[]} */
const DRAWINGS = [
  (art) => { // risa
    art.ball(11, 11, 9, 9, YELLOW);
    for (const x of [5, 13]) art.stamp('.##./#..#', x, 8, { '#': INK });
    art.stamp('##########/#wwwwwwww#/.#rrrrrr#./..#rrrr#../...####...', 6, 12, { '#': INK, w: '#fffaf0', r: '#d8484a' });
    art.ball(2.5, 13, 2, 3, ['#d6f4ff', '#6cc4f5', '#3a8fd0']).ball(19.5, 13, 2, 3, ['#d6f4ff', '#6cc4f5', '#3a8fd0']);
  },
  (art) => { // fuego
    art.polygon([[11, 0], [16, 7], [19, 6], [20, 14], [15, 21], [7, 21], [2, 14], [4, 7], [7, 9]], (x, y) => (y < 8 ? '#f8664f' : '#ee4a3c'));
    art.ball(11, 14.5, 6, 6.5, ['#ffd34f', '#ffb02e', '#f58a2c']).ball(11, 17, 3, 3.6, ['#fffbe0', '#fff0a0', '#ffd34f']);
  },
  (art) => { // ampolleta
    art.ball(11, 9, 7.5, 8, ['#fffde8', '#fff0a0', '#ffd34f', '#f3a52e']);
    art.rect(8, 16, 6, 2, '#c9d2da').rect(8, 18, 6, 1, '#8a97a5').rect(9, 19, 4, 2, '#5b6675');
    art.stamp('#...#/.#.#./.#.#./..#..', 9, 9, { '#': '#c56f22' });
  },
  (art) => { // ojos
    for (const x of [6, 16]) art.ball(x, 11, 4.6, 7.5, ['#ffffff', '#fbf4e8', '#d8cdd2']).ball(x + 1.2, 13, 2.3, 3.4, ['#3a2b40', '#1b0f1c']).set(x + 1, 11, '#ffffff');
  },
  (art) => { // calavera
    art.ball(11, 9.5, 9, 8.5, ['#fffaf0', '#efe6dc', '#cbbfc8', '#94879c']).rect(6, 15, 10, 5, '#efe6dc').rect(6, 19, 10, 1, '#cbbfc8');
    for (const x of [7, 15]) art.ball(x, 10, 2.6, 3, [INK, INK]);
    art.rect(10, 13, 2, 2, INK);
    for (const x of [8, 11, 14]) art.rect(x - 1, 17, 1, 3, INK);
  },
  (art) => { // corona
    art.polygon([[2, 5], [7, 11], [11, 2], [15, 11], [20, 5], [18, 18], [4, 18]], (x, y) => (y > 14 ? '#f3a52e' : (x + y) % 7 === 0 ? '#fff3a0' : '#ffd34f'));
    art.rect(4, 17, 14, 2, '#c56f22').rect(4, 16, 14, 1, '#fff3a0');
    art.ball(11, 13, 1.8, 2, ['#ffb0b8', '#e4483f']).ball(6.5, 14, 1.3, 1.4, ['#9fe2ff', '#43a9f0']).ball(15.5, 14, 1.3, 1.4, ['#a8f0a0', '#3fc47e']);
  },
  (art) => { // caracol
    art.ball(4.5, 15, 3.4, 5, ['#e8f0a8', '#b6cf6a', '#7fa04a']).rect(3, 17, 17, 3, '#b6cf6a').rect(3, 19, 17, 1, '#7fa04a');
    art.rect(2, 6, 1, 5, '#7fa04a').rect(6, 6, 1, 5, '#7fa04a').set(2, 5, INK).set(6, 5, INK).set(4, 14, INK);
    art.ball(13, 11, 6.8, 6.8, ['#ffd0a0', '#ee9a58', '#c0643a', '#823c34']);
    art.stamp('..#####./.#.....#/#..###.#/#.#..#.#/#.#.##.#/#.#....#/.#.####.', 9, 8, { '#': '#6b2f30' });
  },
  (art) => { // corazón
    art.ball(7, 8, 5.4, 5.4, ['#ffc0c8', '#f8667c', '#d83a5a']).ball(15, 8, 5.4, 5.4, ['#ff9aa8', '#f0506c', '#b82a50']);
    art.polygon([[2, 10], [20, 10], [11, 20]], (x, y) => (x + y > 24 ? '#b82a50' : '#e8486a')).rect(5, 5, 2, 2, '#fff0f0');
  },
];

/** @type {string[]} */
const urls = [];

/** @param {number} index */
export function stickerUrl(index) {
  if (urls[index]) return urls[index];
  const art = new Pixels(SIZE, SIZE);
  DRAWINGS[index](art);
  return (urls[index] = art.outline(INK).toURL(4));
}
