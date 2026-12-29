"""Al empezar se presenta el paisaje; después entra la mesa, y un toque la apura."""
from lib import button

SIZES = [('laguna', 390, 780), ('selva', 320, 568), ('tinta', 375, 553), ('arrecife', 1280, 800), ('oleo', 780, 390)]


def start(page):
    button(page, 'Contra la IA').tap()
    button(page, 'Jugar').tap()
    page.locator('.vista').wait_for()


def run(lab):
    shots = []
    for landscape, width, height in SIZES:
        page = lab.phone(width=width, height=height, scale=1)
        page.goto(lab.url)
        page.evaluate("profile => { localStorage['cinco-luces:profile'] = JSON.stringify(profile) }",
                      {'seenRules': True, 'name': 'Tú', 'owned': [landscape], 'landscape': landscape})
        page.reload()
        start(page)
        page.wait_for_timeout(900)
        shots.append(lab.capture(page, landscape))
        title = page.locator('.vista h2').bounding_box()
        lab.check(title['x'] >= 0 and title['x'] + title['width'] <= width and title['y'] >= 0, f'{landscape}: el nombre cabe')
        if landscape != 'laguna':
            page.context.close()
            continue
        lab.check(page.locator('.game.away').count() == 1, 'la mesa espera fuera')
        page.locator('.vista').wait_for(state='detached', timeout=4000)
        lab.check(page.locator('.topbar').evaluate('bar => getComputedStyle(bar).opacity') == '1', 'la mesa entra sola')
        shots.append(lab.capture(page, 'mesa'))

        page.reload()
        button(page, 'Continuar').wait_for()
        start(page)
        page.locator('.vista').tap()
        page.wait_for_timeout(700)
        lab.check(page.locator('.vista').count() == 0, 'un toque trae la mesa de inmediato')
        page.context.close()
    lab.sheet(shots)
