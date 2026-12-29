"""Pasar turno y mensajes entre dos teléfonos."""
from lib import button
from online import create_room, join_by_link, wait_seats


def run(lab):
    lab.relay()
    host, guest = lab.phone('anfitrión', height=700), lab.phone('invitado', height=700)
    code = create_room(lab, host, 'Tomás')
    join_by_link(lab, guest, code, 'Cami')
    wait_seats(host, 2)
    button(host, 'Empezar').tap()
    guest.locator('.game').wait_for(timeout=15000)
    guest.wait_for_timeout(2500)
    playing, waiting = (host, guest) if host.locator('.my-turn').count() else (guest, host)

    playing.locator('.supply.ready .stack-button:enabled').first.tap()
    playing.locator('.pool.ready .pool-button:enabled').first.tap(timeout=10000)
    button(playing, 'Ordenar').tap()
    waiting.locator('.marking-note').wait_for(timeout=15000)
    lab.check(waiting.locator('.marking-note').is_visible(), 'quien espera ve por qué')
    waiting.wait_for_timeout(3000)
    lab.check(waiting.locator('.my-turn').count() == 0 and not waiting.locator('.pass-button').is_visible(), 'el turno no avanza solo')

    shots = []
    button(playing, 'Decir algo').tap()
    playing.locator('.stickers button').first.tap()
    waiting.locator('.sticker-pop').wait_for(timeout=5000)
    shots.append(lab.capture(waiting, 'mensaje'))
    button(waiting, 'Decir algo').tap()
    waiting.get_by_text('Molestar').tap()
    waiting.locator('.phrases button').last.tap()
    playing.locator('.bubble.emote').wait_for(timeout=5000)
    shots.append(lab.capture(playing, 'broma'))
    lab.check(True, 'llegan el dibujo y la frase')

    button(playing, 'Pasar turno').tap()
    waiting.locator('.my-turn').wait_for(timeout=9000)
    lab.check(playing.locator('.my-turn').count() == 0, 'el turno pasa al tocar "Pasar turno"')
    waiting.wait_for_timeout(350)
    shots.append(lab.capture(waiting, 'turno'))
    lab.sheet(shots)
