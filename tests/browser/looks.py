"""Capturas de inicio, galería y partida en seis paisajes."""
from lib import button, resume

GAMES = [(3, 7, True, 'laguna'), (4, 8, False, 'cerezos'), (3, 8, True, 'bambu'),
         (2, 8, False, 'aurora'), (3, 9, False, 'desierto'), (4, 12, False, 'puerto')]


def run(lab):
    page = lab.phone(height=664)
    owned = ['cerezos', 'bambu', 'aurora', 'desierto']
    shots = []
    lab.seed(page, 3, 4, False, coins=135, landscape='laguna', owned=owned)
    page.wait_for_timeout(900)
    shots.append(lab.capture(page, 'inicio'))
    button(page, 'Paisajes').tap()
    for _ in range(2):
        button(page, 'Siguiente').tap()
    page.wait_for_timeout(1300)
    shots.append(lab.capture(page, 'galeria'))
    page.goto(lab.url)
    for players, turns, marking, landscape in GAMES:
        lab.seed(page, players, turns, marking, coins=135, landscape=landscape, owned=owned)
        resume(page)
        page.wait_for_timeout(900)
        shots.append(lab.capture(page, landscape))
        lab.check(page.locator('.rival:visible').count() == players - 1, f'{landscape}: rivales a la vista')
        if landscape == 'laguna':
            button(page, 'Decir algo').tap()
            page.wait_for_timeout(400)
            shots.append(lab.capture(page, 'mensajes'))
        page.goto(lab.url)
    lab.sheet(shots)
