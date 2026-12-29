"""Ganar monedas, comprar un paisaje y recordatorio de turno."""
from lib import button, fill_call, resume, saved


def run(lab):
    page = lab.phone()
    profile = lambda: saved(page, 'profile')
    shots = []
    lab.seed(page, 4, 8, True, coins=45, owned=[], landscape='desierto')
    resume(page)
    fill_call(page, saved(page, 'solo')['state']['racks'][0]['tiles'])
    button(page, '¡Encender!').tap()
    page.locator('.results').wait_for(timeout=20000)
    page.wait_for_timeout(1800)
    shots.append(lab.capture(page, 'gana'))
    # 10 de base y 5 por cada uno de los tres rivales; la IA fácil no suma.
    lab.check(profile()['coins'] == 45 + 25, 'ganar paga 25 monedas', profile()['coins'])
    page.reload()
    page.locator('.home').wait_for()
    lab.check(button(page, 'Continuar').count() == 0, 'una partida terminada no se puede repetir para cobrar de nuevo')

    page.goto(lab.url)
    button(page, 'Paisajes').tap()
    button(page, 'Siguiente').tap()
    page.wait_for_timeout(1200)
    shots.append(lab.capture(page, 'antes'))
    page.locator('.gallery-card button').tap()
    page.wait_for_timeout(1600)
    shots.append(lab.capture(page, 'compra'))
    bought = profile()
    lab.check((bought['coins'], bought['owned'], bought['landscape']) == (10, ['cerezos'], 'cerezos'), 'comprar descuenta y deja puesto el paisaje', bought)
    button(page, 'Siguiente').tap()
    page.wait_for_timeout(1300)
    shots.append(lab.capture(page, 'caro'))
    button(page, 'Volver').tap()
    page.locator('.home').wait_for()
    lab.check(profile()['landscape'] == 'cerezos', 'mirar otro paisaje no cambia el propio')
    lab.sheet(shots)

    page.clock.install()
    lab.seed(page, 3, 7, True)
    button(page, 'Continuar').tap()
    page.clock.run_for(3000)
    nudged = lambda: page.locator('.game.nudge').count() == 1
    for note in range(6):
        page.clock.run_for(10000)
        page.locator('.note').nth(note).tap()
    lab.check(not nudged(), 'un minuto tachando no molesta')
    page.clock.run_for(31000)
    lab.check(nudged(), 'tras 30 segundos quieto, recuerda el turno')
    page.locator('.note').nth(9).tap()
    lab.check(not nudged(), 'al tocar, el aviso se va')
