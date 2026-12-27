/** Emisor de eventos mínimo y tipado. @template {Record<string, any>} Events */
export class Emitter {
  /** @type {Map<keyof Events, Set<(payload: any) => void>>} */
  #listeners = new Map();

  /** @template {keyof Events} K @param {K} name @param {(payload: Events[K]) => void} listener @returns {() => void} */
  on(name, listener) {
    const set = this.#listeners.get(name) ?? new Set();
    this.#listeners.set(name, set.add(listener));
    return () => set.delete(listener);
  }

  /** @template {keyof Events} K @param {K} name @param {Events[K]} payload */
  emit(name, payload) {
    for (const listener of [...(this.#listeners.get(name) ?? [])]) listener(payload);
  }

  clear() {
    this.#listeners.clear();
  }
}
