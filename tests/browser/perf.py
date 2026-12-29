"""Rendimiento con el procesador frenado 4 veces: cambio de paisaje, uso del hilo y tareas largas."""
from lib import button, resume

FRAMES = """() => {
  window.frames_ = [];
  window.tasks_ = [];
  let last = performance.now();
  const tick = () => { const now = performance.now(); frames_.push(now - last); last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  new PerformanceObserver((list) => tasks_.push(...list.getEntries().map((entry) => Math.round(entry.duration)))).observe({ entryTypes: ['longtask'] });
}"""
WORST_FRAME = '() => Math.round(Math.max(0, ...frames_.splice(0).slice(1)))'
LONG_TASKS = '() => tasks_.splice(0).sort((a, b) => b - a)'
PARTS = {'TaskDuration': 'total', 'ScriptDuration': 'código', 'RecalcStyleDuration': 'estilos', 'LayoutDuration': 'posiciones'}


def measure(lab, url):
    page = lab.phone(scale=3)
    page.goto(url)
    client = page.context.new_cdp_session(page)
    client.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    client.send('Performance.enable')
    metrics = lambda: {item['name']: item['value'] for item in client.send('Performance.getMetrics')['metrics']}

    def thread(seconds):
        before = metrics()
        page.wait_for_timeout(seconds * 1000)
        after = metrics()
        return ', '.join(f'{label} {(after[key] - before[key]) / seconds * 100:.1f} %' for key, label in PARTS.items())

    lab.seed(page, 4, 9, True)  # con 9 turnos, quien tacha es la persona
    page.locator('.home').wait_for()
    page.evaluate(FRAMES)
    page.wait_for_timeout(2500)
    lab.note(f'hilo en el inicio: {thread(4)}')
    button(page, 'Paisajes').tap()
    page.wait_for_timeout(1500)
    changes = []
    for _ in range(4):
        page.evaluate(WORST_FRAME)
        button(page, 'Siguiente').tap()
        page.wait_for_timeout(1800)
        changes.append(page.evaluate(WORST_FRAME))
    lab.note(f'peor cuadro en cada cambio de paisaje, en ms: {changes}')
    button(page, 'Volver').tap()
    page.wait_for_timeout(2000)
    page.evaluate(LONG_TASKS)
    resume(page)
    page.wait_for_timeout(1500)
    lab.note(f'tareas largas al entrar a la partida, en ms: {page.evaluate(LONG_TASKS)}')
    lab.note(f'hilo mientras se tacha: {thread(4)}')
    button(page, 'Pasar turno').tap()
    page.evaluate(LONG_TASKS)
    lab.note(f'hilo mientras juega la IA: {thread(12)}')
    lab.note(f'tareas largas en esos 12 s, en ms: {page.evaluate(LONG_TASKS)}')
    page.context.close()


def run(lab, against=None):
    if against:
        lab.note(f'— {against} —')
        measure(lab, f'http://localhost:{lab.serve(lab.copy(against)).port}/')
        lab.note('— versión actual —')
    measure(lab, lab.url)
