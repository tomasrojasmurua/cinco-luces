"""Cuatro teléfonos con mala red y caída del servidor: nadie se atasca y todos ven lo mismo."""
import time

from playwright.sync_api import Error

from lib import button
from online import full_table, join_by_link, table

BAD = {'LOSS': 0.15, 'JITTER': 300}
TURNS = 10
STUCK_S = 25
BOARD = """() => JSON.stringify([
  [...document.querySelectorAll('.pool [data-key]')].map((element) => element.dataset.key),
  [...document.querySelectorAll('.stack-button b')].map((element) => element.textContent),
])"""


def play(page, choice):
    """Hace la jugada que toque en ese teléfono, si le toca. Devuelve si jugó."""
    try:
        done = page.locator('.marking .pass-button:enabled')
        if done.count():
            done.tap(timeout=500)
            return True
        stacks = page.locator('.supply.ready .stack-button:enabled')
        if stacks.count():
            stacks.nth(choice % stacks.count()).tap(timeout=500)
            return True
        pool = page.locator('.pool.ready .pool-button:enabled')
        if pool.count():
            pool.nth(choice % pool.count()).tap(timeout=500)
            if choice % 2:
                page.locator('.slot-button').nth(choice % 5).tap(timeout=500)
            else:
                button(page, 'Ordenar').tap(timeout=500)
            return True
    except Error:
        pass  # la pantalla cambió mientras tocaba: se reintenta en la próxima vuelta
    return False


def run(lab):
    relay = lab.relay(**BAD)
    phones, code = full_table(lab)
    host = phones['A']
    lab.check(True, 'entran cuatro con el código')

    fifth = lab.phone('X', height=700, scale=1)
    join_by_link(lab, fifth, code, 'X')
    fifth.locator('.home').wait_for(timeout=20000)
    lab.check(host.locator('.seat:not(.empty)').count() == 4, 'no cabe una quinta persona')
    fifth.context.close()

    button(host, 'Empezar').tap()
    host.locator('.game').wait_for()
    moves, turn, moved_at, restarted = 0, 0, time.time(), False
    while turn < TURNS and time.time() - moved_at < STUCK_S:
        for page in phones.values():
            moves += play(page, moves)
        host.wait_for_timeout(100)
        current = table(host)['state']['turnCount']
        if current != turn:
            turn, moved_at = current, time.time()
        if turn >= TURNS // 2 and not restarted:
            restarted = True
            relay.stop()
            host.wait_for_timeout(3000)
            relay.start(**BAD)
            moved_at = time.time()
    lab.check(turn >= TURNS, f'se juegan {TURNS} turnos, con el servidor caído 3 segundos a la mitad', f'quedó en el turno {turn}')

    for _ in range(80):
        boards = {page.evaluate(BOARD) for page in phones.values()}
        if len(boards) == 1:
            break
        host.wait_for_timeout(250)
    lab.check(len(boards) == 1, 'las cuatro pantallas muestran la misma mesa', boards)
