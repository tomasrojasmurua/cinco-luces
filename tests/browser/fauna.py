"""Lámina ampliada de animales, para revisar el dibujo.

python3 tests/browser/fauna.py garden "swan();panda(0)" [aumento] [color de fondo]
"""
import sys

from lib import CAPTURES, Lab

DRAW = """async ([module, calls, zoom]) => {
  const animals = await import(`/src/art/fauna/${module}.js`);
  for (const call of calls.split(';')) {
    const canvas = Function('animals', `with (animals) { return ${call}; }`)(animals);
    for (const scale of [zoom, 1.33]) {
      const copy = document.createElement('canvas');
      copy.width = canvas.width;
      copy.height = canvas.height;
      copy.getContext('2d').drawImage(canvas, 0, 0);
      copy.style.cssText = `image-rendering: pixelated; width: ${canvas.width * scale}px`;
      document.body.append(copy);
    }
  }
}"""

if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    module, calls, zoom, color = (sys.argv[1:] + ['7', '#7fb8a0'][len(sys.argv) - 3:])[:4]
    with Lab('fauna') as lab:
        page = lab.phone(width=1500, height=900, scale=1, mobile=False)
        page.goto(f'{lab.url}manifest.webmanifest')
        page.evaluate('html => { document.documentElement.innerHTML = html; }',
                      f'<body style="margin:0;background:{color};display:flex;flex-wrap:wrap;gap:16px;align-items:end;padding:10px"></body>')
        page.evaluate(DRAW, [module, calls, float(zoom)])
        lab.capture(page, module)
        print(CAPTURES / f'fauna-{module}.png', *lab.errors, sep='\n')
