"""Abre sin internet y estrena la versión nueva en el inicio, nunca en medio de una partida."""
import subprocess

from lib import button, tap_if_present


def run(lab):
    # Se trabaja sobre una copia: esta prueba simula publicar una versión nueva.
    copy = lab.copy()
    url = f'http://localhost:{lab.serve(copy).port}/?sw'
    page = lab.phone()
    loads = []
    page.on('framenavigated', lambda frame: loads.append(frame.url))
    versions = lambda: page.evaluate('caches.keys()')
    layer = page.locator('.scene-layer.shown')

    page.goto(url)
    page.wait_for_function('navigator.serviceWorker.controller', timeout=15000)
    page.context.set_offline(True)
    page.reload()
    page.locator('.home').wait_for()
    layer.wait_for(timeout=9000)
    lab.check(True, 'abre sin internet, con paisaje')
    button(page, 'Paisajes').tap()
    button(page, 'Siguiente').tap()
    page.wait_for_timeout(1500)
    lab.check(layer.count() == 1, 'cambia de paisaje sin internet')
    page.context.set_offline(False)

    page.goto(url)
    button(page, 'Contra la IA').tap()
    tap_if_present(page, 'Cerrar')
    button(page, 'Jugar').tap()
    page.locator('.game').wait_for()
    page.wait_for_timeout(500)
    before, count = versions(), len(loads)
    with open(copy / 'css' / 'base.css', 'a', encoding='utf-8') as css:
        css.write('\n/* versión nueva */\n')
    subprocess.run(['node', str(copy / 'tools' / 'stamp.mjs')], check=True, stdout=subprocess.DEVNULL)
    page.evaluate('navigator.serviceWorker.getRegistration().then((registration) => registration.update())')
    page.wait_for_timeout(3000)
    lab.check(len(loads) == count and page.locator('.game').count() == 1, 'la versión nueva no interrumpe la partida')
    button(page, 'Pausa').tap()
    button(page, 'Salir al inicio').tap()
    page.wait_for_timeout(2500)
    lab.check(len(loads) > count and versions() != before, 'la versión nueva se estrena en el inicio', versions())
