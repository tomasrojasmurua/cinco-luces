"""Pruebas en un navegador de verdad. Cada una levanta su propio servidor, así corren a la vez.

npm run test:browser                        todas
npm run test:browser -- lobby calls         solo esas
npm run measure                             medidas de rendimiento, de a una
npm run measure -- perf --against 96b9298   compara con otro commit
"""
import argparse
import importlib
import os
import subprocess
import sys
import time
import traceback
from concurrent.futures import ThreadPoolExecutor, as_completed

from lib import CAPTURES, Lab

# Las más largas primero, para que ninguna quede sola al final.
TESTS = ['screens', 'screens_large', 'calls', 'network', 'looks', 'lobby', 'coins', 'notes', 'turns', 'gallery', 'offline', 'fallback', 'characters', 'welcome', 'finale', 'audio']
MEASURES = ['perf', 'paint']
LIMIT_S = 300


def run_one(name, against):
    """Corre una prueba en este proceso."""
    module = importlib.import_module(name)
    print(f'{name}: {module.__doc__.splitlines()[0]}')
    with Lab(name) as lab:
        try:
            module.run(lab, against) if against and name == 'perf' else module.run(lab)
        except Exception:
            lab.check(False, 'llegó hasta el final', traceback.format_exc())
            for context in lab.browser.contexts:
                for page in context.pages:
                    lab.capture(page, f'falla-{lab.browser.contexts.index(context)}')
        lab.check(not lab.errors, 'sin errores en la consola', lab.errors)
        return not lab.failures


def launch(name, extra=()):
    """Corre una prueba en un proceso aparte, para que no comparta nada con las demás."""
    start = time.time()
    command = [sys.executable, '-u', __file__, '--here', name, *extra]
    try:
        done = subprocess.run(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=LIMIT_S)
        output, passed = done.stdout, done.returncode == 0
    except subprocess.TimeoutExpired as slow:
        output, passed = f"{(slow.stdout or b'').decode()}  ✗ {name} superó {LIMIT_S} s\n", False
    return name, passed, f'{output}  ({time.time() - start:.0f} s)\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('names', nargs='*', metavar='prueba', help=', '.join(TESTS + MEASURES))
    parser.add_argument('--measure', action='store_true', help='corre las medidas de rendimiento')
    parser.add_argument('--against', metavar='COMMIT', help='en perf, mide también ese commit')
    parser.add_argument('--jobs', type=int, default=max(1, (os.cpu_count() or 2) - 1), help='pruebas a la vez')
    parser.add_argument('--here', action='store_true', help=argparse.SUPPRESS)
    options = parser.parse_args()
    names = options.names or (MEASURES if options.measure else TESTS)
    unknown = set(names) - {*TESTS, *MEASURES}
    if unknown:
        parser.error(f"no existe: {', '.join(sorted(unknown))}. Hay: {', '.join(TESTS + MEASURES)}")
    if options.here:
        sys.exit(not run_one(names[0], options.against))

    # Medir con otras pruebas al lado daría cifras falsas.
    jobs = 1 if set(names) & set(MEASURES) else options.jobs
    extra = ['--against', options.against] if options.against else []
    failed = []
    with ThreadPoolExecutor(jobs) as pool:
        for done in as_completed([pool.submit(launch, name, extra) for name in names]):
            name, passed, output = done.result()
            print(output, flush=True)
            if not passed:
                failed.append(name)
    print(f"Fallaron: {', '.join(failed)}" if failed else f'Todo bien: {len(names)} de {len(names)}')
    if CAPTURES.exists():
        print(f'Capturas en {CAPTURES}')
    sys.exit(bool(failed))


if __name__ == '__main__':
    main()
