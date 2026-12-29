"""Invitar, volver atrás, llegar tarde, terminar, revancha y sala vencida."""
from lib import button, fill_call, saved, tap_if_present
from online import create_room, join_by_link, tiles_of, wait_seats


def run(lab):
    lab.relay()
    host, guest, late = (lab.phone(name, height=664) for name in ('anfitrión', 'invitado', 'tarde'))
    code = create_room(lab, host, 'Sebastián')
    join_by_link(lab, guest, code, 'Cami')
    wait_seats(host, 2)
    button(host, 'Empezar').tap()
    guest.locator('.game').wait_for(timeout=15000)
    guest.wait_for_timeout(500)

    for attempt in ('primera', 'segunda'):
        guest.go_back()
        guest.locator('dialog[open]').wait_for()
        lab.check(guest.locator('.game').count() == 1, f'volver atrás pregunta antes de salir ({attempt} vez)')
        button(guest, 'Cancelar').tap()
        guest.wait_for_timeout(300)

    join_by_link(lab, late, code, 'Tarde')
    late.locator('.toast').wait_for(timeout=15000)
    lab.check(late.locator('.game').count() == 0, 'quien llega tarde recibe un aviso', late.locator('.toast').inner_text())

    fill_call(host, tiles_of(host, 'Sebastián'))
    button(host, '¡Encender!').tap()
    for page in (host, guest):
        page.locator('.results').wait_for(timeout=20000)
    host.wait_for_timeout(900)
    shots = [lab.capture(host, 'gana'), lab.capture(guest, 'pierde')]
    lab.check(True, 'ambos ven el resultado')

    # 10 de base, 5 por el rival y 10 más porque es una persona.
    lab.check(saved(host, 'profile')['coins'] == 25, 'ganarle a una persona paga 25 monedas')
    host.reload()
    host.locator('.results').wait_for(timeout=15000)
    lab.check(saved(host, 'profile')['coins'] == 25, 'recargar el resultado no paga dos veces')

    button(host, 'Sala', exact=True).tap()
    for page in (host, guest):
        page.locator('.lobby').wait_for(timeout=15000)
    lab.check(host.locator('dialog[open]').count() + guest.locator('dialog[open]').count() == 0, 'ambos vuelven a la sala, sin diálogos abiertos')

    late.goto('about:blank')
    late.goto(f'{lab.online_url}#sala={code}')
    late.wait_for_timeout(500)
    if late.locator('#player-name').count():
        button(late, 'Entrar a').tap()
    wait_seats(host, 3)
    button(host, 'Empezar').tap()
    late.locator('.game').wait_for(timeout=15000)
    lab.check(host.locator('.rival').count() == 2, 'en la siguiente partida ya son tres')
    guest.locator('.game').wait_for(timeout=15000)
    guest.wait_for_timeout(600)
    shots.append(lab.capture(guest, 'tres'))
    lab.sheet(shots)

    room = saved(guest, 'guest')
    lab.check(room is not None, 'el invitado guarda la sala')
    guest.evaluate("""() => {
      const room = JSON.parse(localStorage['cinco-luces:guest']);
      localStorage['cinco-luces:guest'] = JSON.stringify({ ...room, at: Date.now() - 7 * 3600e3 });
    }""")
    guest.goto('about:blank')
    guest.goto(lab.online_url)
    guest.locator('.home').wait_for()
    lab.check(button(guest, 'Volver a sala').count() == 0, 'una sala de hace 7 horas ya no se ofrece')

    button(guest, 'Contra la IA').tap()
    tap_if_present(guest, 'Cerrar')
    button(guest, 'Jugar').tap()
    guest.locator('.game').wait_for()
    guest.wait_for_timeout(500)
    guest.go_back()
    guest.locator('.pause').wait_for()
    lab.check(guest.locator('.game').count() == 1, 'contra la IA, volver atrás pausa')
    button(guest, 'Salir al inicio').tap()
    guest.locator('.home').wait_for()
    lab.check(button(guest, 'Continuar').count() == 1, 'la partida queda para continuar')
