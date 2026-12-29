"""Pantallas y diálogos en celulares: nada se sale y siempre se puede cantar."""
from lib import button

SMALL = [(320, 568), (360, 640), (375, 553), (375, 667), (390, 664), (390, 700)]
# Aquí la partida no cabe entera y se desplaza hacia abajo: es sabido.
SCROLLS = {(320, 568), (375, 553), (844, 390)}
GAMES = [(2, 13, False), (2, 13, True), (3, 13, True), (4, 14, False), (4, 17, True)]
LONG_NAMES = ['Tú', 'Pingüino', 'WWWWWWWWWW', 'Pulpo']

# El brillo detrás de los faroles puede asomarse: es decorativo.
LAYOUT = """() => {
  const outside = [...document.querySelectorAll('#app *, dialog[open] *')].filter((element) => {
    const { left, right, width } = element.getBoundingClientRect();
    return width && getComputedStyle(element).visibility !== 'hidden' && !element.closest('.cards, .halo') && (left < -1 || right > innerWidth + 1);
  });
  const call = [...document.querySelectorAll('.dock .button')].filter((element) => element.offsetWidth).at(-1);
  const page = document.documentElement;
  return {
    outside: [...new Set(outside.map((element) => String(element.className)))].slice(0, 4),
    down: page.scrollHeight - innerHeight,
    sideways: page.scrollWidth - innerWidth,
    callVisible: !call || call.getBoundingClientRect().bottom <= innerHeight,
  };
}"""


def run(lab, sizes=SMALL):
    for size in sizes:
        problems = []
        page = lab.phone(f'{size[0]}x{size[1]}', *size, scale=1, mobile=False, reduced_motion='reduce')

        def inspect(place, may_scroll=size in SCROLLS):
            page.wait_for_timeout(150)
            layout = page.evaluate(LAYOUT)
            if layout['outside'] or layout['sideways'] > 0 or (not may_scroll and (layout['down'] > 0 or not layout['callVisible'])):
                problems.append((place, layout))

        page.goto(lab.url)
        inspect('inicio')
        button(page, 'Paisajes').click()
        inspect('paisajes')
        page.goto(lab.url)
        button(page, 'Personajes').click()
        inspect('personajes', may_scroll=True)
        page.goto(lab.url)
        for players, turns, marking in GAMES:
            where = f'{players} jugadores, turno {turns}'
            lab.seed(page, players, turns, marking, LONG_NAMES)
            button(page, 'Continuar').click()
            button(page, 'Pausa').click()
            inspect(f'pausa, {where}')
            button(page, 'Seguir').click()
            inspect(f'partida, {where}')
            button(page, '¡Cinco luces!').click()
            inspect(f'canto, {where}')
            page.keyboard.press('Escape')
            button(page, 'Decir algo').click()
            inspect(f'mensajes, {where}')
            page.goto(lab.url)
        lab.check(not problems, f'{size[0]}×{size[1]}', problems)
        page.context.close()
