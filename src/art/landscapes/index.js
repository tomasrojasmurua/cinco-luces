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
 * @typedef {'water'|'wind'|'night'|'birds'} Ambience
 * @typedef {{ root: number, scale: number[], tempo: number, ambience: Ambience[] }} Tune
 *
 * @typedef {object} LandscapeInfo
 * @property {string} id
 * @property {string} name
 * @property {string} motto
 * @property {number} price
 * @property {number} [grain]  Tamaño de píxel propio, en puntos de pantalla.
 * @property {(width: number, height: number) => Landscape} create
 * @property {Theme} theme
 * @property {Tune} tune
 */
import { createAurora } from './aurora.js';
import { createBamboo } from './bamboo.js';
import { createBlossom } from './blossom.js';
import { createDesert } from './desert.js';
import { createLagoon } from './lagoon.js';
import { createPort } from './port.js';

const CALM = [0, 2, 4, 7, 9];
const TENDER = [0, 3, 5, 7, 10];
const HAZY = [0, 2, 5, 7, 9];
const DEEP = [0, 2, 3, 7, 8];

/** @type {LandscapeInfo[]} */
export const LANDSCAPES = [
  {
    id: 'laguna', name: 'Laguna del alba', motto: 'La niebla no tiene apuro', price: 0, create: createLagoon,
    theme: {
      slat: ['#7f9aa8', '#4a6578', '#3b5468', '#223546'], deck: ['#8f7468', '#5e4a4c', '#4c3b42', '#2a2028'],
      panel: { edge: '#d9b47c', light: '#4f6f84', fill: '#2f4a5e', shade: '#1c3040' }, button: { light: '#8fb4be', fill: '#4d7f90', shade: '#2c5568' },
      veil: ['rgba(18,32,50,.42)', 'rgba(18,32,50,.12)', 'rgba(18,32,50,.4)'],
    },
    tune: { root: 57, scale: CALM, tempo: 1, ambience: ['water', 'birds'] },
  },
  {
    id: 'puerto', name: 'Puerto de cerros', motto: 'Mil ventanas, un mismo mar', price: 0, grain: 2, create: createPort,
    theme: {
      slat: ['#2f6470', '#1d4b58', '#163d4a', '#0d2935'], deck: ['#5a4048', '#46323c', '#3a2932', '#22171f'],
      panel: { edge: '#c98d3e', light: '#1d5060', fill: '#123644', shade: '#0b2531' }, button: { light: '#5cb8b2', fill: '#2b8488', shade: '#175560' },
      veil: ['rgba(6,18,28,.5)', 'rgba(6,18,28,.25)', 'rgba(6,18,28,.5)'],
    },
    tune: { root: 55, scale: HAZY, tempo: 1.05, ambience: ['water'] },
  },
  {
    id: 'cerezos', name: 'Luna de cerezos', motto: 'Todo pétalo sabe soltar', price: 60, create: createBlossom,
    theme: {
      slat: ['#8a6a9c', '#5b4279', '#4a3569', '#2b1f45'], deck: ['#8c5a6e', '#643c58', '#52304c', '#2e1a30'],
      panel: { edge: '#f0a9b8', light: '#6b4a86', fill: '#44305f', shade: '#2a1c40' }, button: { light: '#d79ac0', fill: '#96609a', shade: '#61396e' },
      veil: ['rgba(26,18,58,.42)', 'rgba(40,20,60,.1)', 'rgba(26,18,58,.4)'],
    },
    tune: { root: 58, scale: TENDER, tempo: 0.92, ambience: ['water', 'night'] },
  },
  {
    id: 'bambu', name: 'Bosque de bambú', motto: 'Se dobla y no se quiebra', price: 120, create: createBamboo,
    theme: {
      slat: ['#7fa06a', '#466b4c', '#375840', '#1d3a2e'], deck: ['#8a7a4e', '#5e5538', '#4b4530', '#28261c'],
      panel: { edge: '#d8dc8a', light: '#4a7254', fill: '#2b4f3e', shade: '#18342a' }, button: { light: '#a4cf7c', fill: '#568a52', shade: '#315c3e' },
      veil: ['rgba(10,40,34,.5)', 'rgba(14,50,38,.22)', 'rgba(10,40,34,.45)'],
    },
    tune: { root: 60, scale: CALM, tempo: 0.95, ambience: ['wind', 'birds', 'water'] },
  },
  {
    id: 'aurora', name: 'Noche de auroras', motto: 'El frío también abriga', price: 200, create: createAurora,
    theme: {
      slat: ['#6f9ab4', '#33587c', '#284868', '#142a44'], deck: ['#6d7f98', '#46566f', '#38465e', '#1d2738'],
      panel: { edge: '#a8e8dc', light: '#34608a', fill: '#1d3c60', shade: '#112640' }, button: { light: '#86d8d0', fill: '#3a8a98', shade: '#205868' },
      veil: ['rgba(4,12,34,.4)', 'rgba(4,14,36,.08)', 'rgba(4,12,34,.42)'],
    },
    tune: { root: 53, scale: DEEP, tempo: 0.82, ambience: ['wind', 'night'] },
  },
  {
    id: 'desierto', name: 'Desierto florido', motto: 'Florece quien supo esperar', price: 300, create: createDesert,
    theme: {
      slat: ['#a8607a', '#6b3560', '#572a54', '#321738'], deck: ['#a8685a', '#743f4a', '#5f3342', '#351b2a'],
      panel: { edge: '#ffb47c', light: '#74406e', fill: '#4a2652', shade: '#2d1638' }, button: { light: '#f0a08a', fill: '#b4586a', shade: '#74324e' },
      veil: ['rgba(18,10,48,.38)', 'rgba(26,12,50,.08)', 'rgba(18,10,48,.42)'],
    },
    tune: { root: 52, scale: TENDER, tempo: 0.88, ambience: ['wind', 'night'] },
  },
];

/** @param {string} id */
export const landscapeById = (id) => LANDSCAPES.find((landscape) => landscape.id === id) ?? LANDSCAPES[0];
