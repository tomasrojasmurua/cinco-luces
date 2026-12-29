/** Navegación y ciclo de vida de las partidas. */
import { cleanCode, CODE_LENGTH, createCode } from '../net/secret.js';
import { GuestSession, savedSeat } from '../session/guest.js';
import { HostSession, savedRoom } from '../session/host.js';
import { asPlayer, clientId, profile } from '../session/profile.js';
import { savedSolo, SoloSession } from '../session/solo.js';
import { tab } from '../session/storage.js';
import { confirmDialog, toast } from './components.js';
import { openRules } from './rules.js';
import { charactersScreen } from './screens/characters.js';
import { GameScreen } from './screens/game.js';
import { galleryScreen } from './screens/gallery.js';
import { homeScreen } from './screens/home.js';
import { lobbyScreen } from './screens/lobby.js';
import { onlineScreen } from './screens/online.js';
import { soloScreen } from './screens/solo.js';
import { askIdentity } from './settings.js';
import { keepAwake } from './wakelock.js';
import { ENDINGS } from './strings.js';
import { setAtHome } from '../update.js';

export class App {
  /** @type {import('../session/session.js').Session|null} */ #session = null;
  /** @type {GameScreen|null} */ #game = null;
  /** Hay una entrada extra en el historial que absorbe el gesto de volver. */ #guarded = false;
  #asking = false;

  /** @param {HTMLElement} root @param {import('../art/scene.js').Scene} scene */
  constructor(root, scene) {
    this.root = root;
    this.scene = scene;
  }

  /** Decide qué mostrar al abrir: una invitación, una sala propia o el inicio. */
  start() {
    addEventListener('hashchange', () => {
      const code = this.#invitedCode();
      if (code && code !== /** @type {any} */ (this.#session)?.code) this.#openInvitation(code);
    });
    addEventListener('popstate', () => this.#catchBack());
    const code = this.#invitedCode();
    if (code) this.#openInvitation(code);
    else this.goHome();
  }

  goHome() {
    this.#endSession();
    this.#setHash('');
    this.#show(homeScreen(this));
  }

  goSolo() {
    this.#show(soloScreen(this));
    if (!profile.seenRules) openRules();
  }

  /** @param {() => void} [onBack] */
  goCharacters(onBack = () => this.goHome()) {
    this.#show(charactersScreen(this, onBack));
  }

  goGallery() {
    this.#show(galleryScreen(this));
  }

  goOnline() {
    this.#show(onlineScreen(this));
  }

  /** @param {import('../core/types.js').Player[]} players */
  startSolo(players) {
    this.#endSession();
    this.#openGame(new SoloSession(players));
  }

  resumeSolo() {
    const saved = savedSolo();
    if (saved) this.#openGame(new SoloSession(saved.players, saved));
    else this.goHome();
  }

  createRoom() {
    this.#enterRoom(new HostSession(asPlayer(), createCode()));
  }

  /** @param {import('../session/host.js').SavedRoom} saved */
  resumeRoom(saved) {
    const [me] = saved.players;
    tab.set('id', me.id);
    this.#enterRoom(new HostSession(me, saved.code, saved));
  }

  /** @param {string} code @param {string} [id] identidad anterior, para recuperar el asiento */
  joinRoom(code, id) {
    const mine = savedRoom();
    if (mine?.code === code) return this.resumeRoom(mine);
    if (id) tab.set('id', id);
    this.#enterRoom(new GuestSession(asPlayer(id), code));
  }

  leaveRoom() {
    if (this.#asking) return;
    this.#asking = true;
    const isHost = this.#session?.role === 'host';
    confirmDialog(isHost ? '¿Cerrar la sala para todos?' : '¿Dejar la sala?', isHost ? 'Cerrar' : 'Dejar', () => {
      const session = this.#session;
      this.#session = null;
      session?.leave();
      this.goHome();
    }, () => { this.#asking = false; });
  }

  #invitedCode() {
    const code = cleanCode(new URLSearchParams(location.hash.slice(1)).get('sala') ?? '');
    return code.length === CODE_LENGTH ? code : null;
  }

  /** @param {string} code */
  #openInvitation(code) {
    this.#endSession();
    const mine = savedRoom();
    if (mine?.code === code) return this.resumeRoom(mine);
    const seat = savedSeat();
    if (seat?.code === code) return this.joinRoom(code, seat.me.id);
    this.#show(homeScreen(this));
    askIdentity(`Entrar a ${code}`, () => this.joinRoom(code), () => this.#setHash(''));
  }

  /** @param {HostSession|GuestSession} session */
  #enterRoom(session) {
    this.#endSession();
    clientId();
    this.#session = session;
    this.#setHash(`sala=${session.code}`);
    this.#guardBack();
    keepAwake(true);
    session.on('ended', (reason) => {
      if (this.#session !== session) return;
      this.#session = null;
      this.goHome();
      toast(ENDINGS[reason]);
    });
    const showLobby = () => {
      this.#closeGame();
      this.#show(lobbyScreen(this, session));
    };
    session.on('lobby', ({ started }) => { if (!started && this.#game) showLobby(); });
    session.on('game', () => { if (!this.#game) this.#openGame(session); });
    if (session.snapshot) this.#openGame(session);
    else showLobby();
    session.open().catch(() => toast('No se pudo abrir la sala'));
  }

  /** @param {import('../session/session.js').Session} session */
  #openGame(session) {
    this.#closeGame();
    this.#session = session;
    this.#guardBack();
    keepAwake(true);
    this.#game = new GameScreen(this, session);
    this.#show(this.#game.element);
  }

  #closeGame() {
    this.#game?.dispose();
    this.#game = null;
  }

  #endSession() {
    this.#closeGame();
    this.#session?.close();
    this.#session = null;
    this.#guarded = false;
    keepAwake(false);
  }

  /** Deslizar desde el borde es «volver» en el teléfono: sin esto, tachar rápido podía sacarte de la partida. */
  #guardBack() {
    if (this.#guarded) return;
    this.#guarded = true;
    try {
      history.pushState(null, '', location.href);
    } catch { /* incrustado */ }
  }

  #catchBack() {
    const session = this.#session;
    if (!session) return;
    if ('code' in session) this.#setHash(`sala=${session.code}`);
    this.#guarded = false;
    this.#guardBack();
    if (session.role === 'solo' && session.snapshot?.view.phase === 'over') this.goHome();
    else if (session.role === 'solo') session.setPaused(true);
    else this.leaveRoom();
  }

  /** @param {HTMLElement} screen */
  #show(screen) {
    this.root.replaceChildren(screen);
    this.root.dataset.screen = screen.classList.contains('game') ? 'game' : 'menu';
    setAtHome(screen.classList.contains('home'));
    scrollTo(0, 0);
  }

  /** @param {string} hash */
  #setHash(hash) {
    try {
      history.replaceState(null, '', hash ? `#${hash}` : location.pathname + location.search);
    } catch { /* incrustado: la dirección no se puede cambiar */ }
  }
}
