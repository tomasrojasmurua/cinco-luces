/** Acceso seguro al almacenamiento: en modo privado o incrustado puede fallar y el juego sigue. */
const PREFIX = 'cinco-luces:';

/** @param {'localStorage'|'sessionStorage'} kind */
const area = (kind) => ({
  /** @template T @param {string} key @param {T} fallback @returns {T} */
  get(key, fallback) {
    try {
      const raw = globalThis[kind].getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  /** @param {string} key @param {unknown} value */
  set(key, value) {
    try {
      globalThis[kind].setItem(PREFIX + key, JSON.stringify(value));
    } catch { /* sin almacenamiento */ }
  },
  /** @param {string} key */
  remove(key) {
    try {
      globalThis[kind].removeItem(PREFIX + key);
    } catch { /* sin almacenamiento */ }
  },
});

export const local = area('localStorage');
export const tab = area('sessionStorage');
