/** Logotipo: CINCO en bronce y LUCES sobre cinco faroles encendidos. */
import { lanternBody } from './lantern.js';
import { INK } from './palette.js';
import { dithered, Pixels } from './pixels.js';

const LETTERS = {
  C: '..######./.########/###...###/###...###/###....../###....../###....../###....../###...###/###...###/.########/..######.',
  I: '######/######/..##../..##../..##../..##../..##../..##../..##../..##../######/######',
  N: '###...###/####..###/####..###/#####.###/#####.###/###.#####/###.#####/###..####/###..####/###...###/###...###/###...###',
  O: '..#####../.#######./###...###/###...###/###...###/###...###/###...###/###...###/###...###/###...###/.#######./..#####..',
  L: '###....../###....../###....../###....../###....../###....../###....../###....../###....../###....../#########/#########',
  U: '###...###/###...###/###...###/###...###/###...###/###...###/###...###/###...###/###...###/###...###/.#######./..#####..',
  E: '#########/#########/###....../###....../###....../#######../#######../###....../###....../###....../#########/#########',
  S: '.########/#########/###....../###....../########./.########/......###/......###/......###/......###/#########/########.',
};
const SHINE = ['#fffbe0', '#ffe28a', '#ffc044', '#e5862d', '#b9502c'];

/** Dibuja una letra al doble de grano, con brillo y canto. @param {Pixels} art @param {keyof typeof LETTERS} letter @param {number} x @param {number} y */
function bronzeLetter(art, letter, x, y) {
  const rows = LETTERS[letter].split('/');
  rows.forEach((row, j) => [...row].forEach((cell, i) => {
    if (cell !== '#') return;
    for (let v = 0; v < 2; v++) {
      for (let u = 0; u < 2; u++) {
        const px = x + i * 2 + u;
        const py = y + j * 2 + v;
        art.set(px, py, dithered(SHINE, (j * 2 + v) / 24, px, py, 0.9));
      }
    }
  }));
  // Bisel: luz arriba, sombra abajo.
  for (let py = y; py < y + 24; py++) {
    for (let px = x; px < x + rows[0].length * 2; px++) {
      if (!art.get(px, py)) continue;
      if (!art.get(px, py - 1)) art.set(px, py, '#fffdf0');
    }
  }
}

export function logoTop() {
  const word = /** @type {(keyof typeof LETTERS)[]} */ ([...'CINCO']);
  const width = word.reduce((sum, l) => sum + LETTERS[l].indexOf('/') * 2 + 4, 0);
  const art = new Pixels(width + 4, 32);
  let x = 3;
  for (const letter of word) {
    bronzeLetter(art, letter, x, 2);
    x += LETTERS[letter].indexOf('/') * 2 + 4;
  }
  art.outline(INK).outline(INK);
  // Canto inferior para dar volumen.
  for (let y = art.height - 1; y > 1; y--) {
    for (let i = 0; i < art.width; i++) if (!art.get(i, y) && art.get(i, y - 1) === INK && y > 26) art.set(i, y, '#5b2030');
  }
  return art.toURL(3);
}

/** Un farol por letra. @param {number} index @param {boolean} lit */
export function logoLantern(index, lit) {
  const letter = /** @type {keyof typeof LETTERS} */ ('LUCES'[index]);
  const art = lanternBody(30, 38, index, lit);
  const rows = LETTERS[letter].split('/');
  rows.forEach((row, j) => [...row].forEach((cell, i) => {
    if (cell === '#') art.rect(6 + i * 2, 8 + j * 2, 2, 2, lit ? INK : '#1b0f1c88');
  }));
  return art.toURL(3);
}

