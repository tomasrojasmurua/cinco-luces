import { CODE_LENGTH, cleanCode } from '../../net/secret.js';
import { button, header, toast } from '../components.js';
import { h } from '../dom.js';
import { avatarPicker, nameInput } from '../settings.js';
import { profile } from '../../session/profile.js';

/** @param {import('../app.js').App} app */
export function onlineScreen(app) {
  const name = nameInput();
  const named = (/** @type {() => void} */ action) => () => {
    if (profile.name.trim()) return action();
    name.focus();
    toast('Escribe tu nombre');
  };
  const join = named(() => {
    if (code.value.length === CODE_LENGTH) app.joinRoom(code.value);
    else {
      code.focus();
      toast(`El código tiene ${CODE_LENGTH} signos`);
    }
  });
  const code = h('input', {
    id: 'room-code', class: 'input code', placeholder: 'CÓDIGO', 'aria-label': 'Código de sala', autocomplete: 'off', autocapitalize: 'characters',
    spellcheck: false, enterKeyHint: 'go',
    oninput: () => { code.value = cleanCode(code.value); },
    onkeydown: (/** @type {KeyboardEvent} */ event) => { if (event.key === 'Enter') join(); },
  });
  return h('section', { class: 'screen setup' },
    header('Con amigos', () => app.goHome()),
    h('div', { class: 'panel' }, avatarPicker(() => app.goCharacters(() => app.goOnline())), name),
    button('Crear sala', named(() => app.createRoom()), { tone: 'gold', wide: true, icon: 'plus' }),
    h('div', { class: 'panel join' }, code, button('Entrar', join, { tone: 'coral' })));
}
