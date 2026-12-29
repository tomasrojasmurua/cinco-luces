"""La libreta se pliega, se abre sola al tachar y respeta lo elegido."""
from lib import button, resume


def run(lab):
    page = lab.phone(height=664)
    lab.seed(page, 2, 8, False)
    resume(page)

    def notes_are(visible, when):
        page.wait_for_timeout(400)
        folded = 'folded' in page.locator('.game').get_attribute('class')
        lab.check(folded != visible and page.locator('.notes').is_visible() == visible,
                  f"{when}: libreta {'abierta' if visible else 'plegada'}")

    notes_are(True, 'al empezar')
    page.locator('.fold-notes').tap()
    notes_are(False, 'al plegarla')
    page.locator('.game.my-turn .supply.ready').wait_for(timeout=20000)
    page.locator('.supply.ready .stack-button:enabled').first.tap()
    page.locator('.pool.ready').wait_for(timeout=10000)
    notes_are(False, 'al destapar')
    page.locator('.pool.ready .pool-button:enabled').first.tap()
    button(page, 'Ordenar').tap()
    page.locator('.game.marking').wait_for(timeout=10000)
    notes_are(True, 'cuando toca tachar')
    note = page.locator('.note[data-tile="30"]')
    lab.check('crossed' not in note.get_attribute('class'), 'el juego no tacha solo')
    note.tap()
    lab.check('crossed' in note.get_attribute('class'), 'tachar funciona')
    page.wait_for_timeout(1500)
    lab.check(page.locator('.game.marking').count() == 1, 'el turno espera a "Pasar turno"')
    button(page, 'Pasar turno').tap()
    notes_are(False, 'al pasar')
    page.locator('.open-notes').tap()
    notes_are(True, 'al abrirla')
