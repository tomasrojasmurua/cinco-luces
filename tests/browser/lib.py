"""Base común: levanta el juego en un puerto libre, abre teléfonos simulados y anota lo que falla."""
import contextlib
import os
import shutil
import socket
import subprocess
import tempfile
import time
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
CAPTURES = Path(__file__).parent / 'capturas'

# Deja lista una partida contra la IA, con la misma semilla siempre, para continuarla desde el inicio.
SEED = """async ({ players, turns, marking, names, profile }) => {
  const { applyAction, createGame } = await import('/src/core/game.js');
  let state = createGame(players, 4242);
  state.turn = 0;
  const act = (seat, action) => { state = applyAction(state, seat, action).state; };
  for (let i = 0; i < turns; i++) {
    const seat = state.turn;
    const fullest = Math.max(...state.supply.map((stack) => stack.length));
    act(seat, { type: 'reveal', color: state.supply.findIndex((stack) => stack.length === fullest) });
    act(seat, i % 3 === 2 ? { type: 'compare', tile: state.pool[0], slot: 1 } : { type: 'sort', tile: state.pool[0] });
    if (!marking || i < turns - 1) act(seat, { type: 'pass' });
  }
  const seated = names.slice(0, players).map((name, i) => ({ id: `p${i}`, name, avatar: i, kind: i ? 'bot' : 'human', level: 0, online: true }));
  localStorage['cinco-luces:solo'] = JSON.stringify({ state, players: seated, pausedBy: null });
  localStorage['cinco-luces:profile'] = JSON.stringify({ seenRules: true, name: names[0], ...profile });
}"""
NAMES = ['Tú', 'Pingüino', 'Pulpo', 'Loro']


def free_port():
    with socket.socket() as probe:
        probe.bind(('127.0.0.1', 0))
        return probe.getsockname()[1]


class Server:
    """Un proceso de Node que escucha en un puerto propio. Solo se cierra a sí mismo."""

    def __init__(self, script, port_variable, root=ROOT):
        self.command = ['node', str(Path(root) / 'tools' / script)]
        self.port_variable, self.port, self.process = port_variable, free_port(), None

    def start(self, **settings):
        env = {**os.environ, **{key: str(value) for key, value in settings.items()}, self.port_variable: str(self.port)}
        self.process = subprocess.Popen(self.command, env=env, stdout=subprocess.DEVNULL)
        for _ in range(100):
            with contextlib.suppress(OSError), socket.create_connection(('localhost', self.port), 1):
                return self
            time.sleep(0.1)
        self.stop()
        raise RuntimeError(f'No partió {self.command[-1]}')

    def stop(self):
        if self.process:
            self.process.terminate()
            self.process.wait()
            self.process = None


class Lab:
    """Lo que recibe cada prueba: navegador, servidores, capturas y comprobaciones."""

    def __init__(self, name):
        self.name, self.failures, self.errors, self.servers, self.folders = name, [], [], [], []

    def __enter__(self):
        self.driver = sync_playwright().start()
        try:
            self.browser = self.driver.chromium.launch()
            self.game = self.serve()
        except BaseException:
            self.__exit__()
            raise
        self.url = f'http://localhost:{self.game.port}/'
        return self

    def __exit__(self, *_):
        self.driver.stop()
        for server in self.servers:
            server.stop()
        for folder in self.folders:
            shutil.rmtree(folder, ignore_errors=True)

    # Servidores

    def serve(self, root=ROOT):
        server = Server('serve.mjs', 'PORT', root)
        self.servers.append(server)
        return server.start()

    def relay(self, **settings):
        """Servidor de salas. LOSS pierde mensajes y JITTER los retrasa."""
        server = Server('relay.mjs', 'RELAY_PORT')
        self.servers.append(server)
        self.online_url = f'{self.url}?relay=ws://localhost:{server.port}'
        return server.start(**settings)

    def copy(self, ref=None):
        """Copia del juego en una carpeta temporal: la actual, o la de un commit."""
        folder = Path(tempfile.mkdtemp(prefix='cinco-luces-'))
        self.folders.append(folder)
        if ref:
            archive = subprocess.run(['git', 'archive', ref], cwd=ROOT, check=True, capture_output=True).stdout
            subprocess.run(['tar', '-x', '-C', str(folder)], input=archive, check=True)
        else:
            shutil.copytree(ROOT, folder, dirs_exist_ok=True, ignore=shutil.ignore_patterns('.git', 'node_modules', 'capturas'))
        return folder

    # Navegador

    def phone(self, name='teléfono', width=390, height=780, scale=2, mobile=True, **options):
        context = self.browser.new_context(
            viewport={'width': width, 'height': height}, device_scale_factor=scale, has_touch=True, is_mobile=mobile, **options)
        page = context.new_page()
        page.on('pageerror', lambda error: self.errors.append(f'{name}: {error}'))
        # Los cortes de red son parte de las pruebas; el resto de los errores, no.
        page.on('console', lambda message: self.errors.append(f'{name}: {message.text}')
                if message.type == 'error' and 'WebSocket' not in message.text else None)
        return page

    def seed(self, page, players=4, turns=8, marking=True, names=NAMES, **profile):
        """Siembra la partida y recarga en el inicio. Sin url previa, abre el juego."""
        if not page.url.startswith('http'):
            page.goto(self.url)
        page.evaluate(SEED, {'players': players, 'turns': turns, 'marking': marking, 'names': names, 'profile': profile})
        page.reload()

    # Resultados

    def check(self, passed, what, detail=''):
        if not passed:
            self.failures.append(what)
        print(f"  {'✓' if passed else '✗'} {what}" + (f'  [{detail}]' if detail != '' and not passed else ''))

    def note(self, text):
        print(f'  · {text}')

    def capture(self, page, name):
        CAPTURES.mkdir(exist_ok=True)
        path = CAPTURES / f'{self.name}-{name}.png'
        page.screenshot(path=path)
        return path

    def sheet(self, paths, columns=5, gap=10):
        """Junta capturas en una sola lámina."""
        images = [Image.open(path).convert('RGB') for path in paths]
        width, height = max(i.width for i in images) + gap, max(i.height for i in images) + gap
        columns = min(columns, len(images))
        sheet = Image.new('RGB', (columns * width, -(-len(images) // columns) * height))
        for index, image in enumerate(images):
            sheet.paste(image, (index % columns * width, index // columns * height))
        sheet.save(CAPTURES / f'{self.name}.png')


# Gestos que repiten varias pruebas


def button(page, name, **options):
    return page.get_by_role('button', name=name, **options)


def tap_if_present(page, name):
    if button(page, name).count():
        button(page, name).tap()


def resume(page):
    """Continúa la partida sembrada, sin la pausa."""
    button(page, 'Continuar').tap()
    page.locator('.game').wait_for()
    page.wait_for_timeout(700)
    tap_if_present(page, 'Seguir')


def saved(page, key):
    return page.evaluate("key => JSON.parse(localStorage['cinco-luces:' + key] ?? 'null')", key)


def fill_call(page, tiles):
    """Abre el canto y elige los cinco números, sin encender todavía."""
    button(page, '¡Cinco luces!').tap()
    for slot, tile in enumerate(tiles):
        page.locator('.call-box').nth(slot).tap()
        option = page.locator('.call-option').nth((tile - 1) // 5)
        if 'chosen' not in (option.get_attribute('class') or ''):
            option.tap()
