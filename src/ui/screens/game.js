/**
 * Tablero. Recibe instantáneas de la sesión, las encola y las muestra una a una con su animación.
 *
 * @typedef {import('../../core/types.js').Snapshot} Snapshot
 * @typedef {import('../../core/types.js').GameEvent} GameEvent
 * @typedef {import('../../core/types.js').Action} Action
 */
import { avatar, button, confirmDialog, describe, icon, iconButton, lantern, openDialog, toast } from '../components.js';
import { stickerUrl } from '../../art/stickers.js';
import { play, vibrate } from '../../audio/audio.js';
import { COLOR_COUNT, colorOf, TILE_COUNT } from '../../core/tiles.js';
import { profile, updateProfile } from '../../session/profile.js';
import { collect, currentLandscape, prizeFor } from '../../session/rewards.js';
import { openCallSheet, presentCall } from '../call.js';
import { h, reducedMotion, wait } from '../dom.js';
import { compareTile, revealTile, setTempo, sortTile } from '../choreography.js';
import { openLog } from '../log.js';
import { capture } from '../motion.js';
import { Notes } from '../notes.js';
import { compactRack, rackElement } from '../rack.js';
import { openRules } from '../rules.js';
import { openSettings } from '../settings.js';
import { openEmotes } from '../emote-sheet.js';
import { readEmote } from '../../core/emotes.js';
import { COLOR_NAMES, LINKS } from '../strings.js';
import { clearTable, setTable, welcome } from '../vista.js';

const BEAT_MS = 260;
const BUBBLE_MS = 2000;
const EMOTE_PAUSE_MS = 1000;
/** Si alguien se distrae en su turno, se le recuerda. Pensar es parte del juego: sin apuro. */
/** Sin tocar nada este rato, se recuerda el turno. */
const IDLE_MS = 30000;
const MAX_NUDGES = 3;
const ACTIVITY = ['pointerdown', 'pointerup', 'pointermove', 'keydown'];
/** Si tocó la pantalla hace menos que esto, está ocupada en algo. */
const BUSY_MS = 2500;
const TOUCH_REST_MS = 400;
/** Con más de esta cantidad de novedades en espera, se muestra directo el estado final. */
const MAX_BACKLOG = 3;

/** @typedef {{ close: () => void }} Closable */

export class GameScreen {
  #app;
  #session;
  /** @type {{ snapshot: Snapshot, events: GameEvent[] }[]} */ #queue = [];
  /** @type {Snapshot} */ #shown;
  /** Farol destapado con el que se va a preguntar. @type {number|null} */ #selected = null;
  /** @type {Closable|null} */ #pauseDialog = null;
  /** @type {Closable|null} */ #callSheet = null;
  /** @type {Closable|null} */ #results = null;
  /** Ya se celebró y se contó el final de esta partida. */ #settled = false;
  /** El paisaje ya festejó esta victoria. */ #celebrated = false;
  /** Se escondió el resultado para mirar la mesa. */ #reviewing = false;
  /** Contra la IA, dejar la app no regala turnos. */
  #pauseWhenHidden = () => { if (document.hidden && this.#session.role === 'solo') this.#session.setPaused(true); };
  /** @type {ReturnType<typeof setTimeout>|undefined} */ #nudge;
  /** Recordatorios dados en este turno. */ #nudges = 0;
  /** Último toque en la pantalla. */ #lastTouch = -Infinity;
  #lastEmote = -EMOTE_PAUSE_MS;
  #presenting = false;
  /** Monedas ganadas en esta partida. */ #prize = 0;
  /** Prefiere jugar con la libreta plegada. */ #wantsFolded = false;
  #disposed = false;

  #turn = h('button', { class: 'turn', type: 'button', 'aria-live': 'polite', onclick: () => openLog(this.#shown) });
  #rivals = h('div', { class: 'rivals' });
  #supply = h('div', { class: 'supply', role: 'group', 'aria-label': 'Reserva' });
  #pool = h('div', { class: 'pool', role: 'group', 'aria-label': 'Faroles destapados' });
  #prompt = h('div', { class: 'prompt' });
  #rack = h('div', { class: 'my-rack' });
  #link = h('div', { class: 'link', role: 'status', hidden: true });
  #callButton;
  #passButton;
  /** @type {Notes} */ #notes;

  /** @param {import('../app.js').App} app @param {import('../../session/session.js').Session} session */
  constructor(app, session) {
    this.#app = app;
    this.#session = session;
    this.#shown = /** @type {Snapshot} */ (session.snapshot);
    this.#notes = new Notes({ onChange: () => this.#renderRack() });
    this.#callButton = button('¡Cinco luces!', () => this.#openCall(), { tone: 'coral', wide: true });
    this.#passButton = button('Pasar turno', () => this.#act({ type: 'pass' }), { tone: 'gold', wide: true, icon: 'next' });
    this.#passButton.classList.add('pass-button');
    const resultButton = button('Ver resultado', () => this.#setReviewing(false, true), { tone: 'gold', wide: true, icon: 'crown' });
    resultButton.classList.add('result-button');

    const openButton = button('Libreta', () => this.#fold(false), { icon: 'pencil' });
    openButton.classList.add('open-notes');
    const foldButton = iconButton('mountain', 'Plegar la libreta y ver el paisaje', () => this.#fold(true));
    foldButton.classList.add('fold-notes');
    const eraseButton = iconButton('eraser', 'Borrar mis marcas', () => this.#confirmErase());
    eraseButton.classList.add('erase-notes');

    this.element = h('section', { class: 'game' },
      h('header', { class: 'topbar' },
        iconButton('pause', 'Pausa', () => session.setPaused(true)),
        this.#turn,
        h('span', { class: 'topbar-end' },
          iconButton('chat', 'Decir algo', () => openEmotes((emote) => this.#sendEmote(emote))),
          iconButton('log', 'Bitácora', () => openLog(this.#shown)))),
      this.#link, this.#rivals,
      h('div', { class: 'table' }, this.#supply, this.#prompt, this.#pool),
      h('div', { class: 'deck' }, this.#rack, this.#notes.element,
        h('footer', { class: 'dock' }, openButton, this.#passButton, this.#callButton, resultButton,
          foldButton, eraseButton)));

    session.on('game', (update) => {
      this.#queue.push(update);
      if (this.#presenting) {
        // Si la novedad es mía, lo que se esté mostrando no debe hacerme esperar.
        const mine = update.events.some((event) => event.type !== 'turn' && event.type !== 'over' && event.seat === this.#view.me);
        setTempo(mine ? 3.5 : 2);
      }
      this.#drain();
    });
    session.on('emote', ({ seat, emote }) => this.#showEmote(seat, emote));
    session.on('link', (link) => {
      this.#link.hidden = link === 'online';
      this.#link.textContent = LINKS[link];
    });
    document.addEventListener('visibilitychange', this.#pauseWhenHidden);
    for (const name of ACTIVITY) document.addEventListener(name, this.#noteTouch, { passive: true });
    this.#app.scene.setCalm(true);
    this.#render();
    this.#syncPause();
    if (this.#shown.view.phase === 'over') this.#showResults();
    else if (this.#untouched) this.#open();
  }

  dispose() {
    this.#disposed = true;
    clearTimeout(this.#nudge);
    this.#app.scene.setWeather('calm');
    this.#app.scene.setCalm(false);
    document.removeEventListener('visibilitychange', this.#pauseWhenHidden);
    for (const name of ACTIVITY) document.removeEventListener(name, this.#noteTouch);
    this.#pauseDialog?.close();
    this.#callSheet?.close();
    this.#results?.close();
  }

  get #view() { return this.#shown.view; }
  get #myRack() { return this.#view.racks[this.#view.me]; }
  /** Último farol destapado, mientras siga en la mesa. */
  get #newest() {
    const reveal = this.#view.log.findLast((entry) => entry.type === 'reveal');
    return reveal && this.#view.pool.includes(reveal.tile) ? reveal.tile : null;
  }

  /** Última pregunta de la mesa. */
  get #lastClue() { return this.#view.log.findLast((entry) => entry.type === 'sort' || entry.type === 'compare') ?? null; }

  get #myTurn() { return this.#view.turn === this.#view.me && this.#myRack.status === 'playing' && this.#view.phase !== 'over'; }

  /** Nadie ha jugado todavía: es el momento de presentar el paisaje. */
  get #untouched() { return this.#view.log.length === 0 && !this.#shown.pausedBy; }

  /* ---------- Llegada de novedades ---------- */

  /** Muestra el paisaje antes que la mesa. Lo que pase mientras tanto espera en la cola. */
  async #open() {
    this.#presenting = true;
    await welcome(this.element, currentLandscape());
    this.#presenting = false;
    if (!this.#disposed) this.#drain();
  }

  async #drain() {
    if (this.#presenting) return;
    this.#presenting = true;
    while (this.#queue.length && !this.#disposed) {
      const update = /** @type {{ snapshot: Snapshot, events: GameEvent[] }} */ (this.#queue.shift());
      setTempo(1 + this.#queue.length * 0.8);
      await this.#present(update, this.#queue.length >= MAX_BACKLOG);
    }
    this.#presenting = false;
    setTempo(1);
  }

  /** @param {{ snapshot: Snapshot, events: GameEvent[] }} update @param {boolean} hurried */
  async #present({ snapshot, events }, hurried) {
    const isNewGame = snapshot.view.id !== this.#view.id;
    if (isNewGame) {
      this.#results?.close();
      this.#callSheet?.close();
      this.#selected = null;
      this.#settled = false;
      this.#celebrated = false;
      this.#prize = 0;
      this.#setReviewing(false);
      this.#app.scene.setWeather('calm');
    }
    const call = events.find((event) => event.type === 'call');
    if (call) {
      // Un fallo ajeno no borra lo que estabas armando.
      if (call.success) this.#callSheet?.close();
      clearTable(this.element);
      await presentCall(snapshot.players[call.seat], call, { mine: call.seat === snapshot.view.me, onTriumph: () => this.#celebrate() });
      if (this.#disposed) return;
    }
    const clue = events.find((event) => event.type === 'sort' || event.type === 'compare' || event.type === 'reveal');
    const before = capture(this.element);
    const wasMyTurn = this.#myTurn && !isNewGame;
    this.#shown = snapshot;
    if (this.#selected !== null && !this.#view.pool.includes(this.#selected)) this.#selected = null;
    this.#render();
    this.#syncPause();
    if (call && this.#view.phase !== 'over') await setTable(this.element);
    if (isNewGame && !hurried && this.#untouched) await welcome(this.element, currentLandscape());
    if (clue && !hurried) await this.#animate(clue, before);
    if (this.#disposed) return;
    if (this.#myTurn && !wasMyTurn && !this.#shown.pausedBy) this.#announceTurn();
    if (clue && !hurried) await wait(BEAT_MS);
    if (this.#view.phase === 'over' && !this.#reviewing) this.#showResults();
  }

  /** @param {Extract<GameEvent, { type: 'reveal'|'sort'|'compare' }>} event @param {Map<string, DOMRect>} before */
  async #animate(event, before) {
    const { tile, seat } = event;
    const mine = seat === this.#view.me;
    if (event.type === 'reveal') {
      const target = this.#query(this.#pool, `[data-key="t${tile}"]`);
      const source = this.#query(this.#supply, `[data-color="${colorOf(tile)}"] .lantern`);
      this.#app.scene.release(colorOf(tile));
      if (target && source) await revealTile({ tile, source, target, stage: this.#pool });
      return;
    }
    const from = before.get(`t${tile}`);
    const board = mine ? this.#rack : this.#query(this.#rivals, `[data-seat="${seat}"]`);
    const piece = board && this.#query(board, `[data-key="t${tile}"]`);
    const target = /** @type {HTMLElement|null} */ (piece?.closest('.comparison') ?? piece);
    if (!from || !board || !target) return;
    const owned = /** @type {HTMLElement[]} */ ([...board.querySelectorAll(mine ? '.slot > .lantern, .slot-button > .lantern' : '.mini-slot > .lantern')]);
    if (event.type === 'sort') {
      await sortTile({ tile, from, target, neighbors: owned, notch: event.notch });
      if (mine) this.#say(event.neighbor, '¡Va aquí!');
    } else {
      await compareTile({ tile, from, own: owned[event.slot], target, match: event.match });
      if (mine) this.#say(event.neighbor, event.match ? 'Sí, iguales' : 'No');
    }
  }

  /** @param {ParentNode} root @param {string} selector @returns {HTMLElement|null} */
  #query(root, selector) { return root.querySelector(selector); }

  /** Cinta breve sobre la mesa. Si la persona ya está tocando algo, basta con el sonido y la barra dorada. */
  #announceTurn() {
    play('turn');
    vibrate([25, 50, 25]);
    this.element.querySelector('.ribbon')?.remove();
    this.#nudges = 0;
    this.#watchIdle();
    if (performance.now() - this.#lastTouch < BUSY_MS) return;
    const ribbon = h('div', { class: 'ribbon', 'aria-hidden': 'true' }, h('span', null, '¡Tu turno!'));
    ribbon.addEventListener('animationend', (event) => { if (event.target === ribbon) ribbon.remove(); });
    this.element.append(ribbon);
  }

  /** Cualquier toque cuenta como estar pensando: la espera parte de nuevo. */
  #noteTouch = () => {
    const now = performance.now();
    if (now - this.#lastTouch < TOUCH_REST_MS) return; // al arrastrar llegan cientos por segundo
    this.#lastTouch = now;
    if (this.element.classList.contains('nudge')) this.element.classList.remove('nudge');
    if (this.#myTurn) this.#watchIdle();
  };

  /** Recuerda el turno solo tras un rato sin tocar nada, y cada vez con menos insistencia. */
  #watchIdle() {
    clearTimeout(this.#nudge);
    if (this.#nudges >= MAX_NUDGES) return;
    this.#nudge = setTimeout(() => {
      if (!this.#myTurn || this.#shown.pausedBy || this.#disposed) return;
      this.#nudges += 1;
      play('tick', 7);
      vibrate(20);
      this.element.classList.remove('nudge');
      void this.element.offsetWidth; // reinicia la animación
      this.element.classList.add('nudge');
      this.#watchIdle();
    }, IDLE_MS * (this.#nudges + 1));
  }

  /** @param {number} seat @param {string} text @param {string} [kind] */
  #say(seat, text, kind = '') {
    if (!text) return;
    const anchor = seat === this.#view.me ? this.#turn : this.#rivals.querySelector(`[data-seat="${seat}"]`);
    if (!anchor) return;
    if (kind === 'emote') play('emote');
    anchor.querySelector('.bubble')?.remove();
    const bubble = h('span', { class: `bubble ${kind}` }, text);
    anchor.append(bubble);
    setTimeout(() => bubble.remove(), BUBBLE_MS);
  }

  /* ---------- Dibujo ---------- */

  #render() {
    this.#renderRivals();
    this.#renderTable();
    this.#notes.update(this.#view);
    this.#notes.reveal(this.#view.phase === 'over' ? this.#myRack.slots.map(({ tile }) => tile) : []);
    this.#renderRack();
    this.#renderPrompt();
    this.#renderTurn();
    this.element.classList.toggle('my-turn', this.#myTurn);
    this.#renderPass();
    this.#callButton.disabled = this.#myRack.status !== 'playing' || this.#view.phase === 'over';
  }

  /** Con la pista en la mano, el único apuro es el propio: nadie juega hasta que pases. */
  #renderPass() {
    const marking = this.#myTurn && this.#view.phase === 'mark';
    this.element.classList.toggle('marking', marking);
    this.#passButton.disabled = !marking || this.#session.busy;
    this.#arrangeNotes();
  }

  /** @param {boolean} folded */
  #fold(folded) {
    play('whoosh');
    this.#wantsFolded = folded;
    this.#arrangeNotes();
  }

  /** La libreta plegada deja ver el paisaje; se abre sola cuando toca tachar y al terminar. */
  #arrangeNotes() {
    const { phase } = this.#view;
    const folded = this.#wantsFolded && phase !== 'over' && !(this.#myTurn && phase === 'mark');
    if (folded === this.element.classList.contains('folded')) return;
    const before = this.#rack.getBoundingClientRect().top;
    this.element.classList.toggle('folded', folded);
    if (reducedMotion() || !this.element.isConnected) return;
    const shift = before - this.#rack.getBoundingClientRect().top;
    const timing = { duration: 300, easing: 'cubic-bezier(.2, .8, .3, 1)' };
    this.#rack.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], timing);
    if (!folded) this.#notes.element.animate([{ transform: `translateY(${shift}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], timing);
  }

  #renderTurn() {
    const { players } = this.#shown;
    const { winner } = this.#view;
    const player = players[winner ?? this.#view.turn];
    const bubble = this.#turn.querySelector('.bubble');
    this.#turn.classList.toggle('mine', this.#myTurn);
    const step = { reveal: 0, clue: 1, mark: 2, final: 3, over: 3 }[this.#view.phase];
    this.#turn.replaceChildren(avatar(player.avatar, 'small'),
      h('span', { class: 'turn-text' }, h('b', null, winner === this.#view.me ? '¡Ganaste!' : winner !== null ? `Ganó ${player.name}` : this.#myTurn ? 'Tu turno' : player.name), h('small', null, this.#hint())),
      h('span', { class: 'steps', 'aria-hidden': 'true' }, [0, 1, 2].map((i) => h('i', { class: i === step ? 'now' : i < step ? 'done' : '' }))));
    if (bubble) this.#turn.append(bubble);
  }

  #renderRivals() {
    const { racks, me, turn, phase } = this.#view;
    const count = racks.length;
    /** @type {Map<string, Element>} */
    const bubbles = new Map([...this.#rivals.querySelectorAll('.bubble')].map((b) => [b.closest('.rival')?.getAttribute('data-seat') ?? '', b]));
    // En sentido horario a partir de mí, como alrededor de una mesa.
    const seats = Array.from({ length: count - 1 }, (_, i) => (me + 1 + i) % count);
    this.#rivals.dataset.count = String(seats.length);
    this.#rivals.replaceChildren(...seats.map((seat) => {
      const player = this.#shown.players[seat];
      const rack = racks[seat];
      const panel = h('button', {
        type: 'button', 'data-seat': seat, 'aria-label': `Ver pistas de ${player.name}`, onclick: () => this.#openRival(seat),
        class: `rival ${rack.status}${turn === seat && phase !== 'over' ? ' active' : ''}${player.online === false ? ' offline' : ''}`,
      },
      h('span', { class: 'rival-head' }, avatar(player.avatar, 'small'), h('span', { class: 'rival-name' }, player.name), player.online === false && icon('offline', '#ff9d80')),
      compactRack(rack, this.#lastClue?.seat === seat ? this.#lastClue.tile : null));
      const bubble = bubbles.get(String(seat));
      if (bubble) panel.append(bubble);
      return panel;
    }));
  }

  #renderTable() {
    const { supply, pool, phase } = this.#view;
    const revealing = this.#myTurn && phase === 'reveal' && !this.#session.busy;
    const asking = this.#myTurn && phase === 'clue' && !this.#session.busy;
    this.#supply.classList.toggle('ready', revealing);
    this.#pool.classList.toggle('ready', asking);
    const perColor = TILE_COUNT / COLOR_COUNT - this.#view.racks.length - 1;
    const newest = this.#newest;
    this.#supply.replaceChildren(...supply.map((left, color) => h('button', {
      type: 'button', class: 'stack-button', 'data-color': color, disabled: !revealing || left === 0,
      'aria-label': `Destapar ${COLOR_NAMES[color]}, quedan ${left}`, onclick: () => this.#act({ type: 'reveal', color }),
    }, lantern({ color }), h('b', null, left), h('span', { class: 'pips', 'aria-hidden': 'true' }, Array.from({ length: perColor }, (_, i) => h('i', { class: i < left ? 'on' : '' }))))));
    this.#pool.replaceChildren(...pool.map((tile) => h('button', {
      type: 'button', class: `pool-button${tile === this.#selected ? ' selected' : ''}${tile === newest ? ' newest' : ''}`, disabled: !asking,
      'aria-label': describe((tile - 1) % 5, tile), 'aria-pressed': String(tile === this.#selected), onclick: () => this.#select(tile),
    }, tile === newest && h('i', { class: 'halo' }), lantern({ tile, key: `t${tile}` }))));
  }

  #renderRack() {
    const comparing = this.#selected !== null && this.#myTurn;
    this.#rack.classList.toggle('comparing', comparing);
    this.#rack.replaceChildren(rackElement(this.#myRack, {
      pencil: (color) => this.#notes.solved(color),
      onPick: comparing ? (slot) => this.#act({ type: 'compare', tile: /** @type {number} */ (this.#selected), slot }) : undefined,
    }));
  }

  /** Acciones del momento. Ocupan el lugar de la reserva, que mientras tanto no se usa. */
  #renderPrompt() {
    const actions = this.#promptActions();
    this.#prompt.replaceChildren(...actions);
    this.#prompt.parentElement?.classList.toggle('prompting', actions.length > 0);
  }

  /** @returns {Node[]} */
  #promptActions() {
    const { phase, turn } = this.#view;
    const player = this.#shown.players[turn];
    if (phase === 'over') return [];
    const absent = !this.#myTurn && player.online === false && !player.autopilot && this.#session.role === 'host';
    if (phase === 'mark' && !absent) return [this.#markingNote()];
    if (this.#myTurn) {
      const tile = this.#selected;
      if (phase !== 'clue' || tile === null || this.#session.busy) return [];
      return [button('Ordenar', () => this.#act({ type: 'sort', tile }), { tone: 'gold', icon: 'sort' }), h('span', null, 'o compara', h('br'), 'con uno tuyo')];
    }
    if (!absent) return [];
    const host = /** @type {import('../../session/host.js').HostSession} */ (this.#session);
    return [h('span', null, `${player.name} se fue`), button('Juega la IA', () => host.coverSeat(turn), { icon: 'bot' })];
  }

  /** Explica la espera a quien espera, y la calma a quien tacha. */
  #markingNote() {
    if (this.#myTurn) return h('span', { class: 'marking-note' }, h('b', null, 'Tacha con calma'), h('small', null, 'Nadie juega hasta que pases'));
    const { racks, turn, me } = this.#view;
    let next = turn;
    do next = (next + 1) % racks.length; while (racks[next].status !== 'playing');
    return h('span', { class: 'marking-note' }, icon('pencil', '#ffe28a'),
      h('b', null, `${this.#shown.players[turn].name} está tachando`),
      h('small', null, next === me ? 'Prepárate: sigues tú' : `Después juega ${this.#shown.players[next].name}`));
  }

  /** Qué está pasando, en pocas palabras. */
  #hint() {
    const { phase } = this.#view;
    if (phase === 'over') return 'Así quedó la mesa';
    if (this.#myRack.status === 'out') return 'Estás fuera';
    if (phase === 'final') return this.#myTurn ? 'Sin pistas: ¡canta!' : 'Sin pistas: canta';
    if (phase === 'mark') return this.#myTurn ? 'Tacha y pasa' : 'Está tachando…';
    if (!this.#myTurn) return phase === 'reveal' ? this.#lastClueText() ?? 'Destapando…' : `Destapó ${this.#newest ?? ''}`;
    if (this.#session.busy) return 'Enviando…';
    if (phase === 'reveal') return 'Destapa un color';
    return this.#selected === null ? 'Elige un farol' : 'Ordena o compara';
  }

  /** Relata la última pregunta de un rival. */
  #lastClueText() {
    const clue = this.#lastClue;
    if (!clue || clue.seat === this.#view.me) return null;
    const { name } = this.#shown.players[clue.seat];
    return clue.type === 'sort' ? `${name} ordenó ${clue.tile}` : `${name}: ${clue.tile} ${clue.match ? 'igual' : 'distinto'}`;
  }

  /* ---------- Acciones ---------- */

  /** @param {number} tile */
  #select(tile) {
    this.#selected = this.#selected === tile ? null : tile;
    play('select');
    vibrate(8);
    this.#renderTable();
    this.#renderRack();
    this.#renderPrompt();
    this.#renderTurn();
  }

  /** @param {Action} action */
  #act(action) {
    vibrate(12);
    this.element.querySelector('.ribbon')?.remove();
    clearTimeout(this.#nudge);
    if (this.#session.act(action)) {
      // Un toque de más mientras el tablero se actualiza no es un error de la persona.
      if (action.type !== 'call') return;
      play('error');
      toast('No llegó. Canta otra vez');
      return;
    }
    this.#watchIdle();
    if (!this.#session.busy) return;
    // Online: se bloquea el tablero hasta que quien aloja confirme.
    if (action.type !== 'call') this.#selected = null;
    this.#renderTable();
    this.#renderRack();
    this.#renderPrompt();
    this.#renderTurn();
    this.#renderPass();
  }

  #confirmErase() {
    if (this.#notes.isEmpty) return;
    confirmDialog('¿Borrar tus marcas?', 'Borrar', () => this.#notes.erase());
  }

  #openCall() {
    this.#callSheet = openCallSheet(this.#view, this.#notes, (numbers) => this.#act({ type: 'call', numbers }));
  }

  /** @param {number} seat */
  #openRival(seat) {
    const player = this.#shown.players[seat];
    openDialog({ title: player.name, class: 'rival-detail', body: [rackElement(this.#view.racks[seat])] });
  }

  /** @param {number} emote */
  #sendEmote(emote) {
    const now = performance.now();
    if (now - this.#lastEmote < EMOTE_PAUSE_MS) return;
    this.#lastEmote = now;
    this.#session.sendEmote(emote);
  }

  /** @param {number} seat @param {number} id */
  #showEmote(seat, id) {
    const emote = readEmote(id);
    if (!emote) return;
    if ('text' in emote) return this.#say(seat, emote.text, 'emote');
    const anchor = seat === this.#view.me ? this.#turn : this.#rivals.querySelector(`[data-seat="${seat}"]`);
    if (!anchor) return;
    play('emote');
    const rect = anchor.getBoundingClientRect();
    const sticker = h('img', { class: 'sticker-pop', src: stickerUrl(emote.sticker), alt: '', style: `left:${rect.left + Math.min(rect.width / 2, 60)}px;top:${rect.top + rect.height / 2}px` });
    sticker.addEventListener('animationend', () => sticker.remove());
    document.body.append(sticker);
  }

  #syncPause() {
    const { pausedBy } = this.#shown;
    if (!pausedBy) {
      this.#pauseDialog?.close();
      this.#pauseDialog = null;
      return;
    }
    if (this.#pauseDialog) return;
    this.#callSheet?.close();
    const online = this.#session.role !== 'solo';
    this.#pauseDialog = openDialog({
      title: 'Pausa', class: 'pause', dismissible: false,
      body: [online && h('p', { class: 'hint' }, `Pausó ${pausedBy}`)],
      actions: [
        button('Seguir', () => this.#session.setPaused(false), { tone: 'gold', wide: true, icon: 'play' }),
        button('Reglas', () => openRules(), { wide: true, icon: 'help' }),
        button('Ajustes', () => openSettings(() => this.#render()), { wide: true, icon: 'gear' }),
        button(online ? 'Dejar la sala' : 'Salir al inicio', () => (online ? this.#app.leaveRoom() : this.#app.goHome()), { tone: 'coral', wide: true, icon: 'back' }),
      ],
    });
  }

  /** Alterna entre el resultado y la mesa tal como terminó. @param {boolean} reviewing @param {boolean} [andShow] */
  #setReviewing(reviewing, andShow = false) {
    this.#reviewing = reviewing;
    this.element.classList.toggle('review', reviewing);
    if (reviewing) this.#results?.close();
    else if (andShow) this.#showResults();
  }

  /** Fuegos y faroles sobre el paisaje, una vez por partida. */
  #celebrate() {
    if (this.#celebrated) return;
    this.#celebrated = true;
    this.#app.scene.celebrate(10);
    this.#app.scene.releaseMany(26);
  }

  /** Celebración, clima y estadísticas: una sola vez por partida. @param {boolean} won */
  #settle(won) {
    if (this.#settled) return;
    this.#settled = true;
    if (won) {
      if (!this.#celebrated) play('win');
      this.#celebrate();
    } else {
      this.#app.scene.setWeather('rain');
    }
    const { view, players } = this.#shown;
    if (won) this.#prize = collect(view.id, prizeFor(players, view.me));
    if (this.#session.role === 'solo') updateProfile({ games: profile.games + 1, wins: profile.wins + Number(won) });
  }

  #showResults() {
    if (this.#results || this.#disposed) return;
    const { view, players } = this.#shown;
    const winner = /** @type {number} */ (view.winner);
    const won = winner === view.me;
    this.#callSheet?.close();
    this.element.classList.add('ended');
    this.element.classList.remove('away');
    this.#app.scene.setCalm(false);
    this.#settle(won);

    const role = this.#session.role;
    const order = [winner, ...players.keys()].filter((seat, i, all) => all.indexOf(seat) === i);
    this.#results = openDialog({
      class: 'results', dismissible: false,
      body: [
        h('div', { class: 'winner' }, icon('crown', '#ffcf5c'), avatar(players[winner].avatar, 'big', 'happy')),
        h('h2', { class: won ? 'won' : '' }, won ? '¡Ganaste!' : `Ganó ${players[winner].name}`),
        h('ul', { class: 'final-racks' }, order.map((seat) => h('li', { class: view.racks[seat].status },
          avatar(players[seat].avatar, 'small'), h('span', { class: 'rival-tiles' }, view.racks[seat].slots.map(({ color, tile }) => lantern({ color, tile })))))),
        this.#prize > 0 && h('p', { class: 'prize' }, icon('coin', '#ffcf5c'), `+${this.#prize}`),
        role === 'solo' && h('p', { class: 'hint' }, `Victorias: ${profile.wins} de ${profile.games}`),
        role === 'guest' && h('p', { class: 'hint' }, `${players[0].name} puede dar la revancha`),
      ],
      actions: [
        h('div', { class: 'row' },
          role !== 'guest' && button('Revancha', () => this.#session.rematch(), { tone: 'gold', icon: 'play' }),
          button('Ver mesa', () => this.#setReviewing(true), { tone: role === 'guest' ? 'gold' : 'teal', icon: 'eye' })),
        h('div', { class: 'row' },
          role === 'host' && button('Sala', () => /** @type {import('../../session/host.js').HostSession} */ (this.#session).openLobby(), { icon: 'people' }),
          button(role === 'solo' ? 'Inicio' : 'Salir', () => (role === 'solo' ? this.#app.goHome() : this.#app.leaveRoom()), { icon: 'back' })),
      ],
      onClose: () => {
        this.#results = null;
        this.element.classList.remove('ended');
        this.#app.scene.setCalm(true);
      },
    });
  }
}
