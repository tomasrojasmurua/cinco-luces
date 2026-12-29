"""Teléfonos sin OffscreenCanvas, o donde falla el worker: el paisaje se ve igual."""
from lib import button

BROKEN = {
    'sin OffscreenCanvas': 'delete HTMLCanvasElement.prototype.transferControlToOffscreen; delete window.OffscreenCanvas;',
    'worker que falla': "window.Worker = class extends Worker { constructor() { super(URL.createObjectURL(new Blob(['throw 1']))); } };",
}


def run(lab):
    shots = []
    for index, (name, script) in enumerate(BROKEN.items()):
        page = lab.phone(name, scale=1)
        page.add_init_script(script)
        page.goto(lab.url)
        page.locator('.scene-layer.shown').wait_for(timeout=15000)
        button(page, 'Paisajes').tap()
        button(page, 'Siguiente').tap()
        page.wait_for_timeout(4000)
        lab.check(page.locator('.scene-layer.shown').count() == 1, f'{name}: hay paisaje y cambia')
        shots.append(lab.capture(page, str(index)))
        page.context.close()
    lab.sheet(shots)
