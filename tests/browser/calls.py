"""Cantos con mala red: un fallo, dos cantos a la vez, revancha y alguien que se va."""
from lib import button, fill_call
from online import full_table, table, tiles_of


def wrong(tiles):
    """Cinco números que se pueden elegir, de menor a mayor, pero que no son los correctos."""
    guess, last = [], 0
    for tile in tiles:
        last = next(n for n in range(last + 1, 61) if n % 5 == tile % 5)
        guess.append(last)
    return guess


def run(lab):
    lab.relay(LOSS=0.15, JITTER=300)
    phones, _ = full_table(lab)
    a, b, c, d = phones.values()

    for match, start in enumerate(('Empezar', 'Revancha'), 1):
        previous = table(a)['state']['id'] if match > 1 else None
        button(a, start).tap(timeout=20000)
        a.wait_for_function("id => { const t = JSON.parse(localStorage['cinco-luces:host']).table; return t && t.state.id !== id; }", arg=previous)
        a.wait_for_timeout(2500)
        for page in phones.values():
            page.locator('.results').wait_for(state='detached', timeout=15000)
            page.locator('.game').wait_for(timeout=15000)

        guess = wrong(tiles_of(a, 'B'))
        fill_call(c, tiles_of(a, 'C'))
        fill_call(b, guess)
        button(b, '¡Encender!').tap()
        # Si se perdió el mensaje del canto, ese teléfono muestra el estado final sin la animación.
        for page in (a, c, d):
            page.locator('.rival.out').wait_for(state='attached', timeout=40000)
        for page in phones.values():
            page.locator('.showdown').wait_for(state='detached', timeout=40000)
        lab.check(sum(rack['status'] != 'playing' for rack in table(a)['state']['racks']) == 1
                  and button(b, '¡Cinco luces!').is_disabled(), f'partida {match}: quien falla queda fuera')
        lab.check(c.locator('.call').count() == 1, f'partida {match}: un fallo ajeno no cierra el canto que se está armando')

        fill_call(d, tiles_of(a, 'D'))
        for page in (c, d):
            button(page, '¡Encender!').evaluate('element => element.click()')
        for page in phones.values():
            page.locator('.results').wait_for(timeout=30000)
        titles = [page.locator('.results h2').inner_text() for page in phones.values()]
        lab.check(table(a)['state']['winner'] is not None, f'partida {match}: con dos cantos a la vez hay un solo final', titles)

    d.context.close()
    a.wait_for_timeout(16000)  # quien no da señales por 11 segundos queda desconectado
    button(a, 'Revancha').tap()
    a.wait_for_function("JSON.parse(localStorage['cinco-luces:host']).table.state.racks.length === 3", timeout=10000)
    for page in (a, b, c):
        page.locator('.results').wait_for(state='detached', timeout=15000)
    lab.check(all(page.locator('.rival').count() == 2 for page in (a, b, c)), 'la revancha sigue con tres si alguien se fue')
