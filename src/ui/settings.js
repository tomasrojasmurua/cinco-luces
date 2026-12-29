import { avatarName, avatarUrl, CHARACTERS } from '../art/avatars.js';
import { applyVolume, play, vibrate } from '../audio/audio.js';
import { NAME_LENGTH, profile, updateProfile } from '../session/profile.js';
import { ownsCharacter } from '../session/rewards.js';
import { button, choice, icon, openDialog } from './components.js';
import { h } from './dom.js';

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
    ],
  });
}

/** Selector entre los personajes propios. @param {() => void} [onMore] abre la vitrina para conseguir más */
export function avatarPicker(onMore) {
  if (!ownsCharacter(profile.avatar)) updateProfile({ avatar: 0 });
  const mine = CHARACTERS.map((_, i) => i).filter(ownsCharacter);
  const options = mine.map((i) => h('button', {
    type: 'button', class: 'avatar-option', role: 'radio', 'aria-checked': String(i === profile.avatar), 'aria-label': avatarName(i),
    onclick: () => {
      play('select');
      updateProfile({ avatar: i });
      options.forEach((option, k) => option.setAttribute('aria-checked', String(mine[k] === i)));
    },
  }, h('img', { src: avatarUrl(i), alt: '' })));
  return h('div', { class: 'avatar-picker', role: 'radiogroup', 'aria-label': 'Personaje' }, options,
    onMore && h('button', { type: 'button', class: 'avatar-more', 'aria-label': 'Más personajes', onclick: () => { play('tap'); onMore(); } }, icon('plus', '#ffcf5c')));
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
