/**
 * Colección de paisajes. Cada uno trae su pintura, los materiales de la mesa y su música.
 *
 * @typedef {{ shore: number, draw: (ctx: CanvasRenderingContext2D, t: number, showForeground: boolean) => void }} Landscape
 *
 * @typedef {object} Theme
 * @property {string[]} slat   Madera de los rivales, de clara a oscura.
 * @property {string[]} deck   Superficie donde juegas.
 * @property {{ edge: string, light: string, fill: string, shade: string }} panel
 * @property {{ light: string, fill: string, shade: string }} button
 * @property {[string, string, string]} veil  Velo sobre el paisaje durante la partida: arriba, medio, abajo.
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
 * @property {(width: number, height: number) => Landscape} create
 * @property {Theme} theme
 * @property {Tune} tune
 */
import { createAbyss } from './abyss.js';
import { createAurora } from './aurora.js';
import { createBamboo } from './bamboo.js';
import { createBlossom } from './blossom.js';
import { createDesert } from './desert.js';
import { createInk } from './ink.js';
import { createJungle } from './jungle.js';
import { createLagoon } from './lagoon.js';
import { createOil } from './oil.js';
import { createPatagonia } from './patagonia.js';
import { createPatio } from './patio.js';
import { createPort } from './port.js';
import { createRainyWindow } from './rainy-window.js';
import { createReef } from './reef.js';
import { createSavanna } from './savanna.js';

const CALM = [0, 2, 4, 7, 9];
const TENDER = [0, 3, 5, 7, 10];
const HAZY = [0, 2, 5, 7, 9];
const DEEP = [0, 2, 3, 7, 8];

/** @type {LandscapeInfo[]} */
export const LANDSCAPES = [
  {
    id: 'laguna', name: 'Laguna del alba', motto: 'La niebla no tiene apuro', collection: 'naturaleza', price: 0, create: createLagoon,
    theme: {
      slat: ['#7f9aa8', '#4a6578', '#3b5468', '#223546'], deck: ['#8f7468', '#5e4a4c', '#4c3b42', '#2a2028'],
      panel: { edge: '#d9b47c', light: '#4f6f84', fill: '#2f4a5e', shade: '#1c3040' }, button: { light: '#8fb4be', fill: '#4d7f90', shade: '#2c5568' },
      veil: ['rgba(18,32,50,.42)', 'rgba(18,32,50,.12)', 'rgba(18,32,50,.4)'],
    },
    tune: { root: 57, scale: CALM, tempo: 1, ambience: ['water', 'birds'] },
  },
  {
    id: 'cerezos', name: 'Luna de cerezos', motto: 'Todo pétalo sabe soltar', collection: 'naturaleza', price: 60, create: createBlossom,
    theme: {
      slat: ['#8a6a9c', '#5b4279', '#4a3569', '#2b1f45'], deck: ['#8c5a6e', '#643c58', '#52304c', '#2e1a30'],
      panel: { edge: '#f0a9b8', light: '#6b4a86', fill: '#44305f', shade: '#2a1c40' }, button: { light: '#d79ac0', fill: '#96609a', shade: '#61396e' },
      veil: ['rgba(26,18,58,.42)', 'rgba(40,20,60,.1)', 'rgba(26,18,58,.4)'],
    },
    tune: { root: 58, scale: TENDER, tempo: 0.92, ambience: ['water', 'night'] },
  },
  {
    id: 'selva', name: 'Cascada escondida', motto: 'El agua siempre encuentra por dónde', collection: 'naturaleza', price: 100, create: createJungle,
    theme: {
      slat: ['#6ca07c', '#2f6a58', '#245648', '#113430'], deck: ['#8a7050', '#5c4a3a', '#483a32', '#241f20'],
      panel: { edge: '#d0e88c', light: '#34705c', fill: '#1c4a42', shade: '#0f302e' }, button: { light: '#94d084', fill: '#3c8a62', shade: '#1f5a4c' },
      veil: ['rgba(6,40,40,.5)', 'rgba(8,44,40,.24)', 'rgba(6,40,40,.46)'],
    },
    tune: { root: 57, scale: CALM, tempo: 1.02, ambience: ['water', 'birds'] },
  },
  {
    id: 'bambu', name: 'Bosque de bambú', motto: 'Se dobla y no se quiebra', collection: 'naturaleza', price: 120, create: createBamboo,
    theme: {
      slat: ['#7fa06a', '#466b4c', '#375840', '#1d3a2e'], deck: ['#8a7a4e', '#5e5538', '#4b4530', '#28261c'],
      panel: { edge: '#d8dc8a', light: '#4a7254', fill: '#2b4f3e', shade: '#18342a' }, button: { light: '#a4cf7c', fill: '#568a52', shade: '#315c3e' },
      veil: ['rgba(10,40,34,.5)', 'rgba(14,50,38,.22)', 'rgba(10,40,34,.45)'],
    },
    tune: { root: 60, scale: CALM, tempo: 0.95, ambience: ['wind', 'birds', 'water'] },
  },
  {
    id: 'patagonia', name: 'Torres del viento', motto: 'La montaña no se apura', collection: 'naturaleza', price: 140, create: createPatagonia,
    theme: {
      slat: ['#8c86b4', '#54507e', '#444068', '#28243f'], deck: ['#9c6a58', '#6c4448', '#573640', '#2f1f2c'],
      panel: { edge: '#ffb890', light: '#5a5688', fill: '#3a3862', shade: '#242240' }, button: { light: '#f0a48c', fill: '#b0606c', shade: '#703c58' },
      veil: ['rgba(26,24,60,.42)', 'rgba(30,24,60,.1)', 'rgba(26,24,60,.42)'],
    },
    tune: { root: 55, scale: CALM, tempo: 0.9, ambience: ['wind', 'water', 'birds'] },
  },
  {
    id: 'sabana', name: 'Sabana dorada', motto: 'A paso de elefante también se llega', collection: 'naturaleza', price: 160, create: createSavanna,
    theme: {
      slat: ['#b87a68', '#7c4a50', '#663a48', '#3a2232'], deck: ['#b07848', '#7a4c3c', '#613a34', '#352026'],
      panel: { edge: '#ffc870', light: '#84484c', fill: '#54303e', shade: '#341e2e' }, button: { light: '#ffb068', fill: '#c0644c', shade: '#7c3a40' },
      veil: ['rgba(40,18,50,.42)', 'rgba(50,20,44,.12)', 'rgba(40,18,50,.42)'],
    },
    tune: { root: 50, scale: CALM, tempo: 0.86, ambience: ['wind', 'night'] },
  },
  {
    id: 'aurora', name: 'Noche de auroras', motto: 'El frío también abriga', collection: 'naturaleza', price: 200, create: createAurora,
    theme: {
      slat: ['#6f9ab4', '#33587c', '#284868', '#142a44'], deck: ['#6d7f98', '#46566f', '#38465e', '#1d2738'],
      panel: { edge: '#a8e8dc', light: '#34608a', fill: '#1d3c60', shade: '#112640' }, button: { light: '#86d8d0', fill: '#3a8a98', shade: '#205868' },
      veil: ['rgba(4,12,34,.4)', 'rgba(4,14,36,.08)', 'rgba(4,12,34,.42)'],
    },
    tune: { root: 53, scale: DEEP, tempo: 0.82, ambience: ['wind', 'night'] },
  },
  {
    id: 'desierto', name: 'Desierto florido', motto: 'Florece quien supo esperar', collection: 'naturaleza', price: 300, create: createDesert,
    theme: {
      slat: ['#a8607a', '#6b3560', '#572a54', '#321738'], deck: ['#a8685a', '#743f4a', '#5f3342', '#351b2a'],
      panel: { edge: '#ffb47c', light: '#74406e', fill: '#4a2652', shade: '#2d1638' }, button: { light: '#f0a08a', fill: '#b4586a', shade: '#74324e' },
      veil: ['rgba(18,10,48,.38)', 'rgba(26,12,50,.08)', 'rgba(18,10,48,.42)'],
    },
    tune: { root: 52, scale: TENDER, tempo: 0.88, ambience: ['wind', 'night'] },
  },
  {
    id: 'arrecife', name: 'Jardín de corales', motto: 'Bajo el agua todo flota, hasta la pena', collection: 'mar', price: 120, create: createReef,
    theme: {
      slat: ['#5cb0c0', '#26708c', '#1c5c78', '#0f3850'], deck: ['#d0a888', '#94706c', '#78585c', '#40323e'],
      panel: { edge: '#ffc0a0', light: '#287c98', fill: '#155470', shade: '#0c3850' }, button: { light: '#ffa898', fill: '#dc5c70', shade: '#8c345c' },
      veil: ['rgba(4,44,76,.42)', 'rgba(6,56,90,.12)', 'rgba(4,44,76,.42)'],
    },
    tune: { root: 60, scale: CALM, tempo: 0.88, ambience: ['deep', 'water'] },
  },
  {
    id: 'abismo', name: 'Templo de medusas', motto: 'En lo más hondo también hay luz', collection: 'mar', price: 240, create: createAbyss,
    theme: {
      slat: ['#5470b4', '#28407c', '#1e3268', '#101c40'], deck: ['#50548c', '#343664', '#282a52', '#15162e'],
      panel: { edge: '#a0e4ff', light: '#2c448c', fill: '#18285c', shade: '#0e183c' }, button: { light: '#b890f4', fill: '#6c4cc0', shade: '#402c7c' },
      veil: ['rgba(4,8,36,.4)', 'rgba(4,10,40,.06)', 'rgba(4,8,36,.42)'],
    },
    tune: { root: 48, scale: DEEP, tempo: 0.76, ambience: ['deep'] },
  },
  {
    id: 'tinta', name: 'Tinta y silencio', motto: 'Lo que no se pinta también respira', collection: 'pintura', price: 90, create: createInk,
    theme: {
      slat: ['#a89c88', '#6e665e', '#5a544e', '#343230'], deck: ['#8c7460', '#5c4c44', '#4a3e3a', '#282224'],
      panel: { edge: '#c8372d', light: '#5a5450', fill: '#37343a', shade: '#201f26' }, button: { light: '#d86a58', fill: '#a8352f', shade: '#6a1f24' },
      veil: ['rgba(40,36,40,.42)', 'rgba(44,40,44,.3)', 'rgba(40,36,40,.42)'],
    },
    tune: { root: 62, scale: TENDER, tempo: 0.78, ambience: ['wind', 'water'] },
  },
  {
    id: 'oleo', name: 'Jardín al óleo', motto: 'Pinta como si nadie te apurara', collection: 'pintura', price: 220, create: createOil,
    theme: {
      slat: ['#88a8a0', '#4c7484', '#3e6072', '#223a4c'], deck: ['#b08c74', '#7c5e5c', '#644a50', '#362a36'],
      panel: { edge: '#ffe0a0', light: '#4c7898', fill: '#305474', shade: '#1c384e' }, button: { light: '#ffb890', fill: '#d86e70', shade: '#8c4060' },
      veil: ['rgba(24,40,70,.42)', 'rgba(28,44,72,.16)', 'rgba(24,40,70,.42)'],
    },
    tune: { root: 58, scale: HAZY, tempo: 1, ambience: ['birds', 'wind'] },
  },
  {
    id: 'puerto', name: 'Puerto de cerros', motto: 'Mil ventanas, un mismo mar', collection: 'lugares', price: 0, grain: 2, create: createPort,
    theme: {
      slat: ['#2f6470', '#1d4b58', '#163d4a', '#0d2935'], deck: ['#5a4048', '#46323c', '#3a2932', '#22171f'],
      panel: { edge: '#c98d3e', light: '#1d5060', fill: '#123644', shade: '#0b2531' }, button: { light: '#5cb8b2', fill: '#2b8488', shade: '#175560' },
      veil: ['rgba(6,18,28,.5)', 'rgba(6,18,28,.25)', 'rgba(6,18,28,.5)'],
    },
    tune: { root: 55, scale: HAZY, tempo: 1.05, ambience: ['water'] },
  },
  {
    id: 'ventana', name: 'Ventana con lluvia', motto: 'Que llueva: hay té y hay gato', collection: 'lugares', price: 70, create: createRainyWindow,
    theme: {
      slat: ['#8c6484', '#5a3c60', '#4a304f', '#291a30'], deck: ['#a06c50', '#6a4440', '#533436', '#2c1c24'],
      panel: { edge: '#ffc07c', light: '#5c4070', fill: '#3c284e', shade: '#241832' }, button: { light: '#f0a070', fill: '#b4604c', shade: '#74383c' },
      veil: ['rgba(20,14,40,.42)', 'rgba(22,14,42,.16)', 'rgba(20,14,40,.42)'],
    },
    tune: { root: 53, scale: HAZY, tempo: 0.8, ambience: ['rain'] },
  },
  {
    id: 'patio', name: 'Patio de los arcos', motto: 'La sombra también es casa', collection: 'lugares', price: 180, create: createPatio,
    theme: {
      slat: ['#d09090', '#94586c', '#7c485e', '#462a40'], deck: ['#d49c80', '#9c645c', '#7e4e50', '#442c38'],
      panel: { edge: '#ffd8a0', light: '#94587c', fill: '#64385c', shade: '#3e223e' }, button: { light: '#80ccc8', fill: '#3c8c9c', shade: '#205c74' },
      veil: ['rgba(60,26,70,.4)', 'rgba(64,28,70,.1)', 'rgba(60,26,70,.4)'],
    },
    tune: { root: 56, scale: HAZY, tempo: 0.94, ambience: ['water', 'birds'] },
  },
];

/** Orden y nombre de las colecciones en la galería. @type {[Collection, string][]} */
export const COLLECTIONS = [['naturaleza', 'Natural'], ['mar', 'Mar'], ['pintura', 'Pintura'], ['lugares', 'Lugares']];

/** @param {string} id */
export const landscapeById = (id) => LANDSCAPES.find((landscape) => landscape.id === id) ?? LANDSCAPES[0];
