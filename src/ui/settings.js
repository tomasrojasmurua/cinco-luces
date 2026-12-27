import { AVATAR_COUNT, avatarName, avatarUrl } from '../art/avatars.js';
import { applyVolume, play, vibrate } from '../audio/audio.js';
import { NAME_LENGTH, NOTE_MODES, profile, updateProfile } from '../session/profile.js';
import { button, choice, openDialog } from './components.js';
import { h } from './dom.js';
import { NOTE_LABELS } from './strings.js';

const ON_OFF = [{ value: true, label: 'Sí' }, { value: false, label: 'No' }];

/** @param {() => void} [onClose] */
export function openSettings(onClose) {
  openDialog({
    title: 'Ajustes',
    onClose,
    body: [
      choice('Música', ON_OFF, profile.music, (music) => { updateProfile({ music }); applyVolume(); }),
      choice('Efectos', ON_OFF, profile.sound, (sound) => { updateProfile({ sound }); applyVolume(); }),
      choice('Vibración', ON_OFF, profile.vibration, (vibration) => { updateProfile({ vibration }); vibrate(30); }),
      choice('Tachar solo', NOTE_MODES.map((value) => ({ value, label: NOTE_LABELS[value] })), profile.notes, (notes) => updateProfile({ notes })),
      h('p', { class: 'hint' }, '«Todo» deduce por ti. Solo contra la IA.'),
    ],
  });
}

/** Selector de personaje. */
export function avatarPicker() {
  const options = Array.from({ length: AVATAR_COUNT }, (_, i) => h('button', {
    type: 'button', class: 'avatar-option', role: 'radio', 'aria-checked': String(i === profile.avatar), 'aria-label': avatarName(i),
    onclick: () => {
      play('select');
      updateProfile({ avatar: i });
      options.forEach((o, j) => o.setAttribute('aria-checked', String(i === j)));
    },
  }, h('img', { src: avatarUrl(i), alt: '' })));
  return h('div', { class: 'avatar-picker', role: 'radiogroup', 'aria-label': 'Personaje' }, options);
}

export const nameInput = () => h('input', {
  id: 'player-name', class: 'input', value: profile.name, maxLength: NAME_LENGTH, placeholder: 'Tu nombre', 'aria-label': 'Tu nombre',
  autocomplete: 'nickname', enterKeyHint: 'done',
  oninput: (/** @type {Event} */ event) => updateProfile({ name: /** @type {HTMLInputElement} */ (event.target).value }),
});

/** Pide nombre y personaje antes de entrar a una sala. @param {string} action @param {() => void} onReady @param {() => void} [onCancel] */
export function askIdentity(action, onReady, onCancel) {
  let ready = false;
  const input = nameInput();
  const submit = () => {
    if (!profile.name.trim()) return input.focus();
    ready = true;
    dialog.close();
    onReady();
  };
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter') submit(); });
  const dialog = openDialog({
    title: '¿Quién eres?',
    body: [avatarPicker(), input],
    actions: [button(action, submit, { tone: 'gold', wide: true })],
    onClose: () => { if (!ready) onCancel?.(); },
  });
}
