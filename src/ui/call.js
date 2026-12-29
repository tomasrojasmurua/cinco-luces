/** El momento decisivo: armar los cinco números y ver cómo se encienden. */
import { play, vibrate } from '../audio/audio.js';
import { colorOf, tilesOfColor } from '../core/tiles.js';
import { avatar, button, describe, lantern, openDialog } from './components.js';
import { h, wait } from './dom.js';
import { burst, smoke } from './fx.js';

/** Al elegir se avanza al farol siguiente: un doble toque no debe elegir también ese. */
const DOUBLE_TAP_MS = 250;

/**
 * @param {import('../core/types.js').GameView} view
 * @param {import('./notes.js').Notes} notes
 * @param {(numbers: number[]) => void} onCall
 */
export function openCallSheet(view, notes, onCall) {
  const { slots } = view.racks[view.me];
  const chosen = slots.map(({ color }) => notes.solved(color));
  let lastPick = -DOUBLE_TAP_MS;
  let active = Math.max(0, chosen.indexOf(null));

  const boxes = h('div', { class: 'call-boxes' });
  const options = h('div', { class: 'call-options' });
  const warning = h('p', { class: 'hint', role: 'status' });
  const confirm = button('¡Encender!', () => {
    dialog.close();
    onCall(/** @type {number[]} */ (chosen));
  }, { tone: 'coral', wide: true });

  const isAscending = () => {
    const filled = chosen.filter((n) => n !== null);
    return filled.every((n, i) => i === 0 || n > filled[i - 1]);
  };

  /** @param {number} tile */
  const choose = (tile) => {
    if (performance.now() - lastPick < DOUBLE_TAP_MS) return;
    lastPick = performance.now();
    chosen[active] = tile;
    play('select');
    const next = chosen.indexOf(null);
    if (next >= 0) active = next;
    render();
  };

  const render = () => {
    boxes.replaceChildren(...slots.map(({ color }, i) => h('button', {
      type: 'button', class: `call-box${i === active ? ' active' : ''}`, 'aria-label': `Posición ${i + 1}: ${describe(color, chosen[i])}`,
      onclick: () => { active = i; lastPick = -DOUBLE_TAP_MS; play('tap'); render(); },
    }, lantern({ tile: chosen[i], color }))));
    options.replaceChildren(...tilesOfColor(slots[active].color).map((tile) => h('button', {
      type: 'button', class: `call-option${notes.isCrossed(tile) ? ' crossed' : ''}${chosen[active] === tile ? ' chosen' : ''}`,
      onclick: () => choose(tile),
    }, lantern({ tile }))));
    const ordered = isAscending();
    confirm.disabled = !ordered || chosen.includes(null);
    warning.textContent = ordered ? 'Un solo intento. Si fallas, quedas fuera.' : 'Deben ir de menor a mayor.';
    warning.classList.toggle('bad', !ordered);
  };

  const dialog = openDialog({ title: '¿Los tienes?', class: 'call', body: [boxes, options, warning], actions: [confirm] });
  render();
  return dialog;
}

/** La espera crece con cada farol: el último es el que más cuesta mirar. */
const SUSPENSE_MS = [520, 560, 640, 780, 1050];

/** Cuánto queda el desenlace en pantalla. Tu victoria se saborea. */
const FAREWELL_MS = 1900;
const TRIUMPH_MS = 4200;

/**
 * Muestra a toda la mesa el canto sobre el paisaje: cinco faroles apagados que se revelan de a uno.
 * Tocar la pantalla lo acelera.
 * @param {import('../core/types.js').Player} player
 * @param {Extract<import('../core/types.js').GameEvent, { type: 'call' }>} event
 * @param {{ mine: boolean, onTriumph: () => void }} options `onTriumph` se llama al ganar tú, para que lo celebre el paisaje.
 */
export async function presentCall(player, { numbers, hits, success }, { mine, onTriumph }) {
  const lights = numbers.map((tile) => lantern({ color: colorOf(tile) }));
  const caller = h('p', { class: 'caller' }, avatar(player.avatar), h('span', null, player.name));
  const headline = h('h2', { role: 'status' }, '¡Cinco luces!');
  const dialog = openDialog({
    class: 'showdown', dismissible: false,
    body: [h('div', { class: 'showdown-lights' }, lights), h('div', { class: 'showdown-words' }, caller, headline)],
  });
  let pace = 1;
  /** Adelanta la espera en curso. */
  let hurry = () => {};
  const pause = (/** @type {number} */ ms) => Promise.race([wait(ms * pace), new Promise((resolve) => { hurry = () => resolve(undefined); })]);
  dialog.element.addEventListener('pointerdown', () => { pace = 0.25; hurry(); });
  play('call');
  vibrate([30, 40, 30]);
  await pause(1100);
  for (const [i, tile] of numbers.entries()) {
    lights[i].classList.add('charging');
    play('charge', i * 2);
    await pause(SUSPENSE_MS[i]);
    const shown = lantern({ tile, class: hits[i] ? 'hit' : 'miss' });
    lights[i].replaceWith(shown);
    if (hits[i]) {
      play('light', i * 2);
      vibrate(20);
      burst(shown.getBoundingClientRect(), colorOf(tile), 30, 1.3);
    } else {
      play('no');
      vibrate(90);
      smoke(shown.getBoundingClientRect());
    }
    await pause(170);
  }
  await pause(250);
  pace = 1; // apurar la revelación no debe saltarse el desenlace
  const won = success && mine;
  headline.textContent = success ? (mine ? '¡Ganaste!' : '¡Ganó!') : mine ? 'Fallaste' : 'Falló';
  if (won) caller.remove();
  else caller.replaceChildren(avatar(player.avatar, '', success ? 'happy' : 'closed'), h('span', null, success ? player.name : mine ? 'Quedas fuera' : `${player.name} queda fuera`));
  dialog.element.classList.add(success ? 'success' : 'failure');
  if (success) for (const light of dialog.element.querySelectorAll('.hit')) burst(light.getBoundingClientRect(), Number(light.getAttribute('data-color')), 24, 1.9);
  if (won) onTriumph();
  play(success ? 'win' : 'fail');
  vibrate(success ? [40, 40, 120] : 160);
  await pause(won ? TRIUMPH_MS : FAREWELL_MS);
  dialog.close();
}
