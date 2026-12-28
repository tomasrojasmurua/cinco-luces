import { stickerUrl } from '../art/stickers.js';
import { play } from '../audio/audio.js';
import { button, openDialog } from './components.js';
import { h } from './dom.js';
import { emoteId, MOODS, STICKER, STICKER_NAMES } from '../core/emotes.js';

/** Recuerda la última intención elegida. */
let lastMood = 0;

/** @param {(emote: number) => void} onSend */
export function openEmotes(onSend) {
  const send = (/** @type {number} */ emote) => {
    dialog.close();
    onSend(emote);
  };
  const phrases = h('div', { class: 'phrases' });
  const tabs = MOODS.map(({ name }, i) => h('button', {
    type: 'button', class: 'segment', role: 'tab', onclick: () => { play('tap'); show(i); },
  }, name));
  const show = (/** @type {number} */ index) => {
    lastMood = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-checked', String(i === index));
      tab.setAttribute('aria-selected', String(i === index));
    });
    phrases.replaceChildren(...MOODS[index].phrases.map((text) => button(text, () => send(emoteId(text)), { wide: true })));
  };
  const dialog = openDialog({
    class: 'emotes', title: 'Di algo',
    body: [
      h('div', { class: 'stickers' }, STICKER_NAMES.map((name, i) => h('button', {
        type: 'button', 'aria-label': name, onclick: () => send(STICKER[name]),
      }, h('img', { src: stickerUrl(i), alt: '' })))),
      h('div', { class: 'segments', role: 'tablist' }, tabs),
      phrases,
    ],
  });
  show(lastMood);
}
