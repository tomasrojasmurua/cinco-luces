"""Pasos compartidos por las pruebas online."""
from lib import button


def create_room(lab, page, name):
    page.goto(lab.online_url)
    button(page, 'Con amigos').tap()
    page.locator('#player-name').fill(name)
    button(page, 'Crear sala').tap()
    page.locator('.room-code').wait_for()
    return page.locator('.room-code').inner_text().replace('\n', '')


def join_by_link(lab, page, code, name):
    page.goto(f'{lab.online_url}#sala={code}')
    page.locator('#player-name').fill(name)
    button(page, 'Entrar a').tap()


def join_by_code(lab, page, code, name):
    page.goto(lab.online_url)
    button(page, 'Con amigos').tap()
    page.locator('#player-name').fill(name)
    page.locator('#room-code').fill(code.lower())
    button(page, 'Entrar').tap()


def wait_seats(host, count):
    host.locator('.seat:not(.empty)').nth(count - 1).wait_for(timeout=30000)


def table(host):
    """Mesa completa, tal como la guarda quien creó la sala."""
    return host.evaluate("JSON.parse(localStorage['cinco-luces:host']).table")


def tiles_of(host, name):
    current = table(host)
    seat = [player['name'] for player in current['players']].index(name)
    return current['state']['racks'][seat]['tiles']


def full_table(lab):
    """Cuatro teléfonos, A crea la sala y el resto entra con el código."""
    phones = {name: lab.phone(name, height=700, scale=1) for name in 'ABCD'}
    code = create_room(lab, phones['A'], 'A')
    for name in 'BCD':
        join_by_code(lab, phones[name], code, name)
    wait_seats(phones['A'], 4)
    return phones, code
