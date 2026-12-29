/** Piezas de interfaz compartidas por todas las pantallas. */
import { avatarName, avatarUrl } from '../art/avatars.js';
import { iconUrl } from '../art/icons.js';
import { lanternBack, lanternFront } from '../art/lantern.js';
import { play, vibrate } from '../audio/audio.js';
import { colorOf, sparksOf } from '../core/tiles.js';
import { h } from './dom.js';
import { COLOR_NAMES } from './strings.js';

/** @param {import('../art/icons.js').IconName} name @param {string} [color] */
export const icon = (name, color) => h('img', { class: 'icon', src: iconUrl(name, color), alt: '', draggable: false, decoding: 'sync' });

/**
 * @param {string} label
 * @param {() => void} onPress
 * @param {{ tone?: 'gold'|'teal'|'coral', icon?: import('../art/icons.js').IconName, disabled?: boolean, wide?: boolean }} [options]
 */
export function button(label, onPress, { tone = 'teal', icon: glyph, disabled = false, wide = false } = {}) {
  return h('button', {
    class: `button ${tone}${wide ? ' wide' : ''}`, type: 'button', disabled,
    onclick: () => { play('tap'); vibrate(8); onPress(); },
  }, glyph && icon(glyph), h('span', null, label));
}

/** @param {import('../art/icons.js').IconName} glyph @param {string} label @param {() => void} onPress */
export const iconButton = (glyph, label, onPress) => h('button', {
  class: 'icon-button', type: 'button', 'aria-label': label,
  onclick: () => { play('tap'); onPress(); },
}, icon(glyph));

/** Descripción hablada de un farol. @param {number} color @param {number|null} tile */
export const describe = (color, tile) => (tile === null
  ? `Farol ${COLOR_NAMES[color]} de espaldas`
  : `${tile}, ${COLOR_NAMES[color]}, ${sparksOf(tile)} ${sparksOf(tile) === 1 ? 'chispa' : 'chispas'}`);

/** @param {{ tile?: number|null, color?: number, key?: string, class?: string }} props */
export function lantern({ tile = null, color = tile === null ? 0 : colorOf(tile), key, class: extra = '' }) {
  return h('span', {
    class: `lantern ${tile === null ? 'back' : 'front'} ${extra}`, 'data-color': color, 'data-key': key,
  }, h('img', { src: tile === null ? lanternBack(color) : lanternFront(tile), alt: describe(color, tile), draggable: false, decoding: 'sync' }));
}

/** @param {number} index @param {string} [extra] @param {import('../art/avatars.js').Mood} [mood] */
export const avatar = (index, extra = '', mood = 'open') => h('img', {
  class: `avatar ${extra}`, src: avatarUrl(index, mood), alt: avatarName(index), draggable: false, decoding: 'sync', 'data-face': mood === 'open' ? index : null,
});

/** De vez en cuando alguien pestañea. */
export function startBlinking() {
  setInterval(() => {
    const faces = /** @type {HTMLImageElement[]} */ ([...document.querySelectorAll('img[data-face]')]);
    const face = faces[Math.floor(Math.random() * faces.length)];
    if (!face || document.hidden) return;
    const index = Number(face.dataset.face);
    const closed = new Image();
    closed.src = avatarUrl(index, 'closed');
    closed.decode().then(() => { // recién con la imagen lista, para que no parpadee en blanco
      if (face.src !== avatarUrl(index)) return;
      face.src = closed.src;
      setTimeout(() => { if (face.src === closed.src) face.src = avatarUrl(index); }, 140);
    }).catch(() => {});
  }, 900);
}

/** @param {number} amount */
export const coins = (amount) => h('span', { class: 'coins', 'aria-label': `${amount} monedas` }, icon('coin', '#ffcf5c'), h('b', null, amount));

/** Cabecera con botón para volver. @param {string} title @param {() => void} onBack */
export const header = (title, onBack) => h('header', { class: 'header' },
  iconButton('back', 'Volver', onBack), h('h1', null, title), h('span', { class: 'icon-button ghost' }));

/**
 * Grupo de opciones excluyentes.
 * @template T
 * @param {string} label @param {{ value: T, label: string }[]} options @param {T} current @param {(value: T) => void} onPick
 */
export function choice(label, options, current, onPick) {
  const buttons = options.map((option) => h('button', {
    type: 'button', class: 'segment', role: 'radio', 'aria-checked': String(option.value === current),
    onclick: () => {
      play('tap');
      buttons.forEach((b, i) => b.setAttribute('aria-checked', String(options[i] === option)));
      onPick(option.value);
    },
  }, option.label));
  return h('div', { class: 'field' }, h('span', { class: 'label' }, label),
    h('div', { class: 'segments', role: 'radiogroup', 'aria-label': label }, buttons));
}

/**
 * Ventana sobre la pantalla actual.
 * @param {{ title?: string, class?: string, body: (Node|string|null|false)[], actions?: Node[], dismissible?: boolean, onClose?: () => void }} options
 */
export function openDialog({ title, class: extra = '', body, actions = [], dismissible = true, onClose }) {
  const dialog = h('dialog', { class: `dialog ${extra}`, 'aria-label': title },
    h('div', { class: 'dialog-box' },
      title && h('div', { class: 'dialog-title' }, h('h2', null, title),
        dismissible && iconButton('close', 'Cerrar', () => close())),
      h('div', { class: 'dialog-body' }, body),
      actions.length > 0 && h('div', { class: 'dialog-actions' }, actions)));
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    dialog.close();
    dialog.remove();
    onClose?.();
  };
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (dismissible) close();
  });
  dialog.addEventListener('pointerdown', (event) => { if (dismissible && event.target === dialog) close(); });
  document.body.append(dialog);
  dialog.showModal();
  return { close, element: dialog };
}

/** @param {string} question @param {string} action @param {() => void} onConfirm @param {() => void} [onClose] */
export function confirmDialog(question, action, onConfirm, onClose) {
  const dialog = openDialog({
    title: question,
    onClose,
    body: [],
    actions: [
      button(action, () => { dialog.close(); onConfirm(); }, { tone: 'coral', wide: true }),
      button('Cancelar', () => dialog.close(), { wide: true }),
    ],
  });
}

/** @type {ReturnType<typeof setTimeout>|undefined} */
let toastTimer;

/** Aviso breve. @param {string} text */
export function toast(text) {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const element = h('div', { class: 'toast', role: 'status' }, text);
  // Dentro de la ventana abierta, si la hay: lo demás queda debajo de ella.
  ([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body).append(element);
  toastTimer = setTimeout(() => element.remove(), 2200);
}
