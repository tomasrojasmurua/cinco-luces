/**
 * Catálogo de paisajes. Cada uno trae su pintura (que se carga aparte), los colores de la interfaz y su música.
 *
 * @typedef {{ shore: number, draw: (ctx: CanvasRenderingContext2D, t: number) => void }} Landscape
 *
 * @typedef {object} Theme
 * @property {{ edge: string, light: string, fill: string, shade: string }} panel
 * @property {{ light: string, fill: string, shade: string }} button
 *
 * @typedef {'water'|'wind'|'night'|'birds'|'rain'|'deep'} Ambience
 * @typedef {{ root: number, scale: number[], tempo: number, ambience: Ambience[] }} Tune
 *
 * @typedef {'naturaleza'|'mar'|'pintura'|'lugares'} Collection
 *
 * @typedef {object} LandscapeInfo
 * @property {string} id
 * @property {string} name
 * @property {Collection} collection
 * @property {string} motto
 * @property {number} price
 * @property {number} [grain]  Tamaño de píxel propio, en puntos de pantalla.
 * @property {() => Promise<(width: number, height: number) => Landscape>} load  Trae la pintura solo al usarla.
 * @property {Theme} theme
 * @property {Tune} tune
 */

const CALM = [0, 2, 4, 7, 9];
const TENDER = [0, 3, 5, 7, 10];
const HAZY = [0, 2, 5, 7, 9];
const DEEP = [0, 2, 3, 7, 8];

/** @type {LandscapeInfo[]} */
export const LANDSCAPES = [
  {
    id: 'laguna', name: 'Laguna del alba', motto: 'La niebla no tiene apuro', collection: 'naturaleza', price: 0, load: async () => (await import('./lagoon.js')).createLagoon,
    theme: {
      panel: { edge: '#d9b47c', light: '#4f6f84', fill: '#2f4a5e', shade: '#1c3040' }, button: { light: '#8fb4be', fill: '#4d7f90', shade: '#2c5568' },
    },
    tune: { root: 57, scale: CALM, tempo: 1, ambience: ['water', 'birds'] },
  },
  {
    id: 'cerezos', name: 'Luna de cerezos', motto: 'Todo pétalo sabe soltar', collection: 'naturaleza', price: 60, load: async () => (await import('./blossom.js')).createBlossom,
    theme: {
      panel: { edge: '#f0a9b8', light: '#6b4a86', fill: '#44305f', shade: '#2a1c40' }, button: { light: '#d79ac0', fill: '#96609a', shade: '#61396e' },
    },
    tune: { root: 58, scale: TENDER, tempo: 0.92, ambience: ['water', 'night'] },
  },
  {
    id: 'selva', name: 'Cascada escondida', motto: 'El agua siempre encuentra por dónde', collection: 'naturaleza', price: 100, load: async () => (await import('./jungle.js')).createJungle,
    theme: {
      panel: { edge: '#d0e88c', light: '#34705c', fill: '#1c4a42', shade: '#0f302e' }, button: { light: '#94d084', fill: '#3c8a62', shade: '#1f5a4c' },
    },
    tune: { root: 57, scale: CALM, tempo: 1.02, ambience: ['water', 'birds'] },
  },
  {
    id: 'bambu', name: 'Bosque de bambú', motto: 'Se dobla y no se quiebra', collection: 'naturaleza', price: 120, load: async () => (await import('./bamboo.js')).createBamboo,
    theme: {
      panel: { edge: '#d8dc8a', light: '#4a7254', fill: '#2b4f3e', shade: '#18342a' }, button: { light: '#a4cf7c', fill: '#568a52', shade: '#315c3e' },
    },
    tune: { root: 60, scale: CALM, tempo: 0.95, ambience: ['wind', 'birds', 'water'] },
  },
  {
    id: 'patagonia', name: 'Torres del viento', motto: 'La montaña no se apura', collection: 'naturaleza', price: 140, load: async () => (await import('./patagonia.js')).createPatagonia,
    theme: {
      panel: { edge: '#ffb890', light: '#5a5688', fill: '#3a3862', shade: '#242240' }, button: { light: '#f0a48c', fill: '#b0606c', shade: '#703c58' },
    },
    tune: { root: 55, scale: CALM, tempo: 0.9, ambience: ['wind', 'water', 'birds'] },
  },
  {
    id: 'sabana', name: 'Sabana dorada', motto: 'A paso de elefante también se llega', collection: 'naturaleza', price: 160, load: async () => (await import('./savanna.js')).createSavanna,
    theme: {
      panel: { edge: '#ffc870', light: '#84484c', fill: '#54303e', shade: '#341e2e' }, button: { light: '#ffb068', fill: '#c0644c', shade: '#7c3a40' },
    },
    tune: { root: 50, scale: CALM, tempo: 0.86, ambience: ['wind', 'night'] },
  },
  {
    id: 'aurora', name: 'Noche de auroras', motto: 'El frío también abriga', collection: 'naturaleza', price: 200, load: async () => (await import('./aurora.js')).createAurora,
    theme: {
      panel: { edge: '#a8e8dc', light: '#34608a', fill: '#1d3c60', shade: '#112640' }, button: { light: '#86d8d0', fill: '#3a8a98', shade: '#205868' },
    },
    tune: { root: 53, scale: DEEP, tempo: 0.82, ambience: ['wind', 'night'] },
  },
  {
    id: 'desierto', name: 'Desierto florido', motto: 'Florece quien supo esperar', collection: 'naturaleza', price: 300, load: async () => (await import('./desert.js')).createDesert,
    theme: {
      panel: { edge: '#ffb47c', light: '#74406e', fill: '#4a2652', shade: '#2d1638' }, button: { light: '#f0a08a', fill: '#b4586a', shade: '#74324e' },
    },
    tune: { root: 52, scale: TENDER, tempo: 0.88, ambience: ['wind', 'night'] },
  },
  {
    id: 'arrecife', name: 'Jardín de corales', motto: 'Bajo el agua todo flota, hasta la pena', collection: 'mar', price: 120, load: async () => (await import('./reef.js')).createReef,
    theme: {
      panel: { edge: '#ffc0a0', light: '#287c98', fill: '#155470', shade: '#0c3850' }, button: { light: '#ffa898', fill: '#dc5c70', shade: '#8c345c' },
    },
    tune: { root: 60, scale: CALM, tempo: 0.88, ambience: ['deep', 'water'] },
  },
  {
    id: 'abismo', name: 'Templo de medusas', motto: 'En lo más hondo también hay luz', collection: 'mar', price: 240, load: async () => (await import('./abyss.js')).createAbyss,
    theme: {
      panel: { edge: '#a0e4ff', light: '#2c448c', fill: '#18285c', shade: '#0e183c' }, button: { light: '#b890f4', fill: '#6c4cc0', shade: '#402c7c' },
    },
    tune: { root: 48, scale: DEEP, tempo: 0.76, ambience: ['deep'] },
  },
  {
    id: 'tinta', name: 'Tinta y silencio', motto: 'Lo que no se pinta también respira', collection: 'pintura', price: 90, load: async () => (await import('./ink.js')).createInk,
    theme: {
      panel: { edge: '#c8372d', light: '#5a5450', fill: '#37343a', shade: '#201f26' }, button: { light: '#d86a58', fill: '#a8352f', shade: '#6a1f24' },
    },
    tune: { root: 62, scale: TENDER, tempo: 0.78, ambience: ['wind', 'water'] },
  },
  {
    id: 'oleo', name: 'Jardín al óleo', motto: 'Pinta como si nadie te apurara', collection: 'pintura', price: 220, load: async () => (await import('./oil.js')).createOil,
    theme: {
      panel: { edge: '#ffe0a0', light: '#4c7898', fill: '#305474', shade: '#1c384e' }, button: { light: '#ffb890', fill: '#d86e70', shade: '#8c4060' },
    },
    tune: { root: 58, scale: HAZY, tempo: 1, ambience: ['birds', 'wind'] },
  },
  {
    id: 'puerto', name: 'Puerto de cerros', motto: 'Mil ventanas, un mismo mar', collection: 'lugares', price: 0, grain: 2, load: async () => (await import('./port.js')).createPort,
    theme: {
      panel: { edge: '#c98d3e', light: '#1d5060', fill: '#123644', shade: '#0b2531' }, button: { light: '#5cb8b2', fill: '#2b8488', shade: '#175560' },
    },
    tune: { root: 55, scale: HAZY, tempo: 1.05, ambience: ['water'] },
  },
  {
    id: 'ventana', name: 'Ventana con lluvia', motto: 'Que llueva: hay té y hay gato', collection: 'lugares', price: 70, load: async () => (await import('./rainy-window.js')).createRainyWindow,
    theme: {
      panel: { edge: '#ffc07c', light: '#5c4070', fill: '#3c284e', shade: '#241832' }, button: { light: '#f0a070', fill: '#b4604c', shade: '#74383c' },
    },
    tune: { root: 53, scale: HAZY, tempo: 0.8, ambience: ['rain'] },
  },
  {
    id: 'patio', name: 'Patio de los arcos', motto: 'La sombra también es casa', collection: 'lugares', price: 180, load: async () => (await import('./patio.js')).createPatio,
    theme: {
      panel: { edge: '#ffd8a0', light: '#94587c', fill: '#64385c', shade: '#3e223e' }, button: { light: '#80ccc8', fill: '#3c8c9c', shade: '#205c74' },
    },
    tune: { root: 56, scale: HAZY, tempo: 0.94, ambience: ['water', 'birds'] },
  },
];

/** Orden y nombre de las colecciones en la galería. @type {[Collection, string][]} */
export const COLLECTIONS = [['naturaleza', 'Natural'], ['mar', 'Mar'], ['pintura', 'Pintura'], ['lugares', 'Lugares']];

/** @param {string} id */
export const landscapeById = (id) => LANDSCAPES.find((landscape) => landscape.id === id) ?? LANDSCAPES[0];
