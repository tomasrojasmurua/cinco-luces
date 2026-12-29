"""Los quince paisajes en tres tamaños: todos aparecen y nada se sale."""
from lib import button

LANDSCAPES = 15
OUTSIDE = """() => [...document.querySelectorAll('#app *')].filter((element) => {
  const { left, right, width } = element.getBoundingClientRect();
  return width && (left < -1 || right > innerWidth + 1);
}).length + Math.max(0, document.documentElement.scrollHeight - innerHeight)"""


def run(lab):
    shots = []
    for width, height in ((390, 780), (320, 568), (1280, 720)):
        page = lab.phone(f'{width}x{height}', width, height, scale=1, mobile=False)
        page.goto(lab.url)
        button(page, 'Paisajes').tap()
        names, broken = set(), []
        for _ in range(LANDSCAPES):
            name = page.locator('.gallery-card h2').inner_text()
            names.add(name)
            if page.evaluate(OUTSIDE):
                broken.append(name)
            page.evaluate("document.querySelector('[aria-label=Siguiente]').click()")
        lab.check(len(names) == LANDSCAPES, f'{width}×{height}: {LANDSCAPES} paisajes distintos', len(names))
        lab.check(not broken, f'{width}×{height}: nada se sale', broken)
        button(page, 'Pintura', exact=True).tap()
        page.locator('.scene-layer.shown').wait_for(timeout=15000)
        page.wait_for_timeout(1400)
        shots.append(lab.capture(page, f'{width}'))
        page.context.close()
    lab.sheet(shots)
