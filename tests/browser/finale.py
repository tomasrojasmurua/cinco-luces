"""El canto sobre el paisaje: faroles apagados, se revelan de a uno y, si acertaste, ¡Ganaste!"""
from lib import button, fill_call, resume, saved

# Paisaje, tamaño y si el canto es correcto.
CASES = [('cerezos', 390, 780, True), ('puerto', 390, 664, False), ('selva', 320, 568, True), ('aurora', 1280, 800, True)]


def run(lab):
    shots = []
    for landscape, width, height, right in CASES:
        page = lab.phone(width=width, height=height, scale=1)
        lab.seed(page, 4, 8, True, landscape=landscape, owned=[landscape])
        resume(page)
        tiles = saved(page, 'solo')['state']['racks'][0]['tiles']
        fill_call(page, tiles if right else [*tiles[:4], tiles[4] + 5 if tiles[4] <= 55 else tiles[4] - 5])
        button(page, '¡Encender!').tap()
        page.locator('.showdown').wait_for()
        page.wait_for_timeout(700)
        lab.check(page.locator('.showdown-lights .back').count() == 5, f'{landscape}: parten los cinco sin revelar')
        shots.append(lab.capture(page, f'{landscape}-1'))
        page.locator('.showdown-lights .front').nth(2).wait_for()
        lab.check(page.locator('.showdown-lights .back').count() > 0, 'se revelan de a uno')
        shots.append(lab.capture(page, f'{landscape}-2'))
        page.locator('.showdown.success, .showdown.failure').wait_for()
        page.wait_for_timeout(1500)
        said = page.locator('.showdown h2').inner_text()
        lab.check(said == ('¡Ganaste!' if right else 'Fallaste'), 'el desenlace es el que corresponde', said)
        lab.check(page.locator('.results').count() == 0, 'el resultado espera')
        shots.append(lab.capture(page, f'{landscape}-3'))
        page.locator('.showdown').wait_for(state='detached')
        if right:
            page.locator('.results').wait_for(timeout=3000)
            button(page, 'Ver mesa').tap()
        page.wait_for_timeout(800)
        lab.check(page.locator('.game.away').count() == 0 and page.locator('.rivals').evaluate('e => getComputedStyle(e).opacity') == '1', 'la mesa vuelve')
        shots.append(lab.capture(page, f'{landscape}-4'))
        page.context.close()
    lab.sheet(shots, columns=4)
