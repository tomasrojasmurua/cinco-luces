/** @typedef {() => number} Rng  Devuelve un número en [0, 1). */

/** Generador determinista (mulberry32): misma semilla, misma partida. @param {number} seed @returns {Rng} */
export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Semilla impredecible para partidas reales. */
export const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

/** Fisher–Yates sobre una copia. @template T @param {readonly T[]} items @param {Rng} rng @returns {T[]} */
export function shuffle(items, rng) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
