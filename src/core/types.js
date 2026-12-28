/**
 * Tipos compartidos por todo el juego. Este archivo no contiene lógica.
 *
 * @typedef {number} Tile   Un farol se identifica por su número, de 1 a 60.
 * @typedef {'playing'|'out'|'won'} RackStatus
 * @typedef {'reveal'|'clue'|'mark'|'final'|'over'} Phase  `mark`: ya preguntó y tacha con calma antes de pasar.
 *
 * @typedef {{ tile: Tile, match: boolean }} Comparison
 *
 * @typedef {object} Rack
 * @property {Tile[]} tiles            Cinco faroles en orden ascendente.
 * @property {Tile[][]} sorted         Seis muescas con los faroles ordenados.
 * @property {Comparison[][]} compared Cinco posiciones con sus comparaciones.
 * @property {RackStatus} status
 *
 * @typedef {object} GameState
 * @property {string} id
 * @property {Rack[]} racks
 * @property {Tile[][]} supply  Reserva barajada, separada por color.
 * @property {Tile[]} pool      Faroles descubiertos disponibles.
 * @property {number} turn      Asiento que juega.
 * @property {number} turnCount
 * @property {Phase} phase
 * @property {number|null} winner
 * @property {LogEntry[]} log   Todo lo que la mesa ha visto, en orden.
 *
 * @typedef {{ type: 'reveal', color: number }
 *   | { type: 'sort', tile: Tile }
 *   | { type: 'compare', tile: Tile, slot: number }
 *   | { type: 'pass' }
 *   | { type: 'call', numbers: Tile[] }} Action
 *
 * @typedef {{ type: 'reveal', seat: number, tile: Tile }
 *   | { type: 'sort', seat: number, tile: Tile, notch: number, neighbor: number }
 *   | { type: 'compare', seat: number, tile: Tile, slot: number, match: boolean, neighbor: number }
 *   | { type: 'call', seat: number, numbers: Tile[], hits: boolean[], success: boolean }
 *   | { type: 'turn', seat: number }
 *   | { type: 'over', winner: number }} GameEvent
 *
 * @typedef {Extract<GameEvent, { type: 'reveal'|'sort'|'compare'|'call' }>} LogEntry
 *
 * @typedef {{ color: number, tile: Tile|null }} Slot  `tile` es null si no puedes verlo.
 *
 * @typedef {object} RackView
 * @property {Slot[]} slots
 * @property {Tile[][]} sorted
 * @property {Comparison[][]} compared
 * @property {RackStatus} status
 *
 * @typedef {object} GameView  Lo que un asiento tiene derecho a ver.
 * @property {string} id
 * @property {number} me
 * @property {RackView[]} racks
 * @property {number[]} supply  Cantidad restante por color.
 * @property {Tile[]} pool
 * @property {number} turn
 * @property {number} turnCount
 * @property {Phase} phase
 * @property {number|null} winner
 * @property {LogEntry[]} log
 *
 * @typedef {0|1|2} BotLevel
 *
 * @typedef {object} Player
 * @property {string} id
 * @property {string} name
 * @property {number} avatar
 * @property {'human'|'bot'} kind
 * @property {BotLevel} [level]
 * @property {boolean} [online]
 * @property {boolean} [autopilot]  La IA juega sus turnos mientras vuelve.
 *
 * @typedef {object} Snapshot
 * @property {GameView} view
 * @property {Player[]} players
 * @property {string|null} pausedBy
 */
export {};
