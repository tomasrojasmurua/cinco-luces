/** Personajes para jugar. Los retratos se dibujan en tools/portraits y vienen listos en assets/faces. */

/** @typedef {'open'|'closed'|'happy'} Mood */
/** @typedef {{ id: string, name: string, price: number, motto: string }} Character */

/** El orden identifica al personaje en las partidas: los nuevos van siempre al final. @type {Character[]} */
export const CHARACTERS = [
  { id: 'zorro', name: 'Zorro', price: 0, motto: 'Ya sabe lo que vas a cantar' },
  { id: 'pinguino', name: 'Pingüino', price: 0, motto: 'Cabeza fría, siempre' },
  { id: 'gato', name: 'Gato', price: 0, motto: 'Capitán de su propia siesta' },
  { id: 'buho', name: 'Búho', price: 0, motto: 'Piensa mejor de noche' },
  { id: 'pudu', name: 'Pudú', price: 0, motto: 'Chiquito, pero no se le pasa una' },
  { id: 'pulpo', name: 'Pulpo', price: 0, motto: 'Tacha con ocho brazos' },
  { id: 'loro', name: 'Loro', price: 0, motto: 'Repite todas las pistas' },
  { id: 'llama', name: 'Llama', price: 0, motto: 'Si la molestas, responde' },
  { id: 'rana', name: 'Rana', price: 40, motto: 'Salta a las conclusiones' },
  { id: 'panda', name: 'Panda', price: 60, motto: 'Mastica cada pista' },
  { id: 'carpincho', name: 'Carpincho', price: 80, motto: 'Nada lo apura, ni tú' },
  { id: 'mapache', name: 'Mapache', price: 100, motto: 'No estaba mirando tus números' },
  { id: 'tucan', name: 'Tucán', price: 120, motto: 'Mete el pico en todo' },
  { id: 'flamenco', name: 'Flamenco', price: 130, motto: 'Gana parado en una pata' },
  { id: 'ajolote', name: 'Ajolote', price: 150, motto: 'Sonríe hasta cuando pierde' },
  { id: 'elefante', name: 'Elefante', price: 160, motto: 'No olvida un solo número' },
  { id: 'tigre', name: 'Tigre', price: 180, motto: 'Espera, espera… y canta' },
  { id: 'lobo', name: 'Lobo', price: 220, motto: 'Le aúlla a la última luz' },
  { id: 'luna', name: 'Luna', price: 260, motto: 'Zorra de otro cielo' },
  { id: 'dragon', name: 'Dragón', price: 350, motto: 'Enciende faroles de un soplo' },
];

export const AVATAR_COUNT = CHARACTERS.length;

/** @param {number} index */
export const character = (index) => CHARACTERS[Math.abs(Math.trunc(index)) % AVATAR_COUNT];
/** @param {number} index */
export const avatarName = (index) => character(index).name;
/** @param {number} index @param {Mood} [mood] */
export const avatarUrl = (index, mood = 'open') => new URL(`../../assets/faces/${character(index).id}-${mood}.png`, import.meta.url).href;
