/** Todos los textos del juego. Frases cortas: el tablero explica el resto. */
export const COLOR_NAMES = ['coral', 'ámbar', 'jade', 'cielo', 'lila'];
export const LEVEL_NAMES = ['Fácil', 'Normal', 'Experto'];
export const EMOTES = ['¡Buena!', 'Mmm…', '¡Apúrate!', '¡Uy!', 'Jajaja', 'Casi…'];
export const NOTE_LABELS = { manual: 'A mano', visible: 'Lo visible', logic: 'Todo' };

export const ENDINGS = {
  full: 'La sala está llena.',
  started: 'Esa partida ya empezó.',
  closed: 'La sala se cerró.',
  kicked: 'Saliste de la sala.',
  'taken-over': 'La sala se abrió en otra pestaña.',
};

export const LINKS = {
  connecting: 'Reconectando…',
  'waiting-host': 'Esperando a quien creó la sala…',
  online: '',
};

/** @param {string} url @param {string} code */
export const invitation = (url, code) => `¡Juguemos Cinco Luces! Sala ${code}\n${url}`;
