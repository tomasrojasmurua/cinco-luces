"""Genera assets/farol.ttf, la tipografía pixel original del juego. Uso: python3 tools/build_font.py

Cada glifo es una lista de filas separadas por "/". La última fila de las mayúsculas se apoya
en la línea base; las letras con descendente añaden filas marcadas con "_" al final.
"""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

PX = 100  # unidades por píxel; el em mide 10 píxeles

UPPER = {
    'A': '.###./#...#/#...#/#####/#...#/#...#/#...#', 'B': '####./#...#/#...#/####./#...#/#...#/####.',
    'C': '.###./#...#/#..../#..../#..../#...#/.###.', 'D': '####./#...#/#...#/#...#/#...#/#...#/####.',
    'E': '#####/#..../#..../####./#..../#..../#####', 'F': '#####/#..../#..../####./#..../#..../#....',
    'G': '.###./#...#/#..../#.###/#...#/#...#/.###.', 'H': '#...#/#...#/#...#/#####/#...#/#...#/#...#',
    'I': '###/.#./.#./.#./.#./.#./###', 'J': '..###/...#./...#./...#./...#./#..#./.##..',
    'K': '#...#/#..#./#.#../##.../#.#../#..#./#...#', 'L': '#..../#..../#..../#..../#..../#..../#####',
    'M': '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', 'N': '#...#/##..#/#.#.#/#.#.#/#..##/#...#/#...#',
    'O': '.###./#...#/#...#/#...#/#...#/#...#/.###.', 'P': '####./#...#/#...#/####./#..../#..../#....',
    'Q': '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#', 'R': '####./#...#/#...#/####./#.#../#..#./#...#',
    'S': '.####/#..../#..../.###./....#/....#/####.', 'T': '#####/..#../..#../..#../..#../..#../..#..',
    'U': '#...#/#...#/#...#/#...#/#...#/#...#/.###.', 'V': '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
    'W': '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', 'X': '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
    'Y': '#...#/#...#/.#.#./..#../..#../..#../..#..', 'Z': '#####/....#/...#./..#../.#.../#..../#####',
}
LOWER = {
    'a': '.###./....#/.####/#...#/.####', 'b': '#..../#..../####./#...#/#...#/#...#/####.',
    'c': '.###/#.../#.../#.../.###', 'd': '....#/....#/.####/#...#/#...#/#...#/.####',
    'e': '.###./#...#/#####/#..../.###.', 'f': '..##/.#../####/.#../.#../.#../.#..',
    'g': '.####/#...#/#...#/#...#/.####/_....#/_.###.', 'h': '#..../#..../####./#...#/#...#/#...#/#...#',
    'i': '#/./#/#/#/#/#', 'j': '..#/.../..#/..#/..#/..#/..#/_..#/_##.', 'k': '#.../#.../#..#/#.#./##../#.#./#..#',
    'l': '#./#./#./#./#./#./.#', 'm': '##.#./#.#.#/#.#.#/#.#.#/#.#.#', 'n': '####./#...#/#...#/#...#/#...#',
    'o': '.###./#...#/#...#/#...#/.###.', 'p': '####./#...#/#...#/#...#/####./_#..../_#....',
    'q': '.####/#...#/#...#/#...#/.####/_....#/_....#', 'r': '#.##/##../#.../#.../#...',
    's': '.###/#.../.##./...#/###.', 't': '.#../.#../####/.#../.#../.#../..##', 'u': '#...#/#...#/#...#/#...#/.####',
    'v': '#...#/#...#/#...#/.#.#./..#..', 'w': '#...#/#.#.#/#.#.#/#.#.#/.#.#.', 'x': '#...#/.#.#./..#../.#.#./#...#',
    'y': '#...#/#...#/#...#/#...#/.####/_....#/_.###.', 'z': '#####/...#./..#../.#.../#####', 'ı': '#/#/#/#/#',
}
DIGITS = {
    '0': '.###./#...#/#..##/#.#.#/##..#/#...#/.###.', '1': '..#../.##../..#../..#../..#../..#../.###.',
    '2': '.###./#...#/....#/...#./..#../.#.../#####', '3': '####./....#/....#/.###./....#/....#/####.',
    '4': '...#./..##./.#.#./#..#./#####/...#./...#.', '5': '#####/#..../####./....#/....#/#...#/.###.',
    '6': '.###./#..../#..../####./#...#/#...#/.###.', '7': '#####/....#/...#./..#../..#../..#../..#..',
    '8': '.###./#...#/#...#/.###./#...#/#...#/.###.', '9': '.###./#...#/#...#/.####/....#/....#/.###.',
}
MARKS = {
    '.': '#', ',': '#/#/_#', ':': '#/././#/.', ';': '#/././#/_#', '!': '#/#/#/#/#/./#', '¡': '#/./#/#/#/_#/_#',
    '?': '.###./#...#/....#/...#./..#../...../..#..', '¿': '..#../...../..#../.#.../#..../_#...#/_.###.',
    '-': '###/.../...', '–': '####/..../....', '—': '#####/...../.....', '_': '#####', '‹': '..#/.#./#../.#./..#/...', '+': '..#../..#../#####/..#../..#..',
    '=': '####/..../####/....', '≠': '...#/####/.##./####/#...', '/': '....#/....#/...#./..#../.#.../#..../#....',
    '(': '.#/#./#./#./#./#./.#', ')': '#./.#/.#/.#/.#/.#/#.',
    '"': '#.#/#.#/.../.../.../.../...', '%': '##..#/##..#/...#./..#../.#.../#..##/#..##', '·': '#/././.',
    '…': '#.#.#', '•': '##/##/../..', '×': '#...#/.#.#./..#../.#.#./#...#', '→': '..#../...#./#####/...#./..#..',
    '←': '..#../.#.../#####/.#.../..#..', '✓': '....#/...##/#.##./###../.#...', '«': '.#.#/#.#./.#.#/....',
    '»': '#.#./.#.#/#.#./....', '#': '.#.#./#####/.#.#./.#.#./#####/.#.#.', '&': '.##../#..#./.##../#.#.#/#..#./.##.#',
    '@': '.###./#...#/#.###/#.#.#/#.###/#..../.###.', '*': '#.#/.#./#.#/.../...', '°': '##/##/../../../../..',
}
ACUTE, GRAVE, TILDE, DIAERESIS = '..#./.#..', '.#../..#.', '.#.#/#.#.', '#.#/...'


def rows(spec):
    """Devuelve [(fila_y, texto)], con y=0 justo sobre la línea base."""
    lines = spec.split('/')
    above = [line for line in lines if not line.startswith('_')]
    below = [line[1:] for line in lines if line.startswith('_')]
    return [(len(above) - 1 - i, t) for i, t in enumerate(above)] + [(-1 - i, t) for i, t in enumerate(below)]


def with_mark(base, mark, gap=0):
    base_rows = rows(base)
    top = max(y for y, _ in base_rows) + 1 + gap
    width = max(len(t) for _, t in base_rows)
    mark_lines = mark.split('/')
    pad = max(0, (width - len(mark_lines[0]) + 1) // 2)
    return base_rows + [(top + len(mark_lines) - 1 - i, '.' * pad + t) for i, t in enumerate(mark_lines)]


glyphs = {c: rows(s) for table in (UPPER, LOWER, DIGITS, MARKS) for c, s in table.items()}
glyphs["'"] = [(6, '#'), (5, '#')]
for letter, marked in zip('aeıou', 'áéíóú'):
    glyphs[marked] = with_mark(LOWER[letter], ACUTE if letter != 'ı' else '.#/#.')
for letter, marked in zip('AEIOU', 'ÁÉÍÓÚ'):
    glyphs[marked] = with_mark(UPPER[letter], ACUTE)
glyphs['ñ'], glyphs['Ñ'] = with_mark(LOWER['n'], TILDE), with_mark(UPPER['N'], TILDE)
glyphs['ü'], glyphs['Ü'] = with_mark(LOWER['u'], '#...#/.....'), with_mark(UPPER['U'], '#...#/.....')


def outline(cells):
    pen = TTGlyphPen(None)
    for y, text in cells:
        x = 0
        while x < len(text):
            if text[x] != '#':
                x += 1
                continue
            end = x
            while end < len(text) and text[end] == '#':
                end += 1
            left, right, low, high = x * PX, end * PX, y * PX, (y + 1) * PX
            pen.moveTo((left, low)); pen.lineTo((left, high)); pen.lineTo((right, high)); pen.lineTo((right, low))
            pen.closePath()
            x = end
    return pen.glyph()


names = {c: f'uni{ord(c):04X}' for c in glyphs}
order = ['.notdef', 'space'] + list(names.values())
fb = FontBuilder(10 * PX, isTTF=True)
fb.setupGlyphOrder(order)
fb.setupCharacterMap({32: 'space', 160: 'space', **{ord(c): n for c, n in names.items()}})
fb.setupGlyf({'.notdef': outline([]), 'space': outline([]), **{names[c]: outline(g) for c, g in glyphs.items()}})
fb.setupHorizontalMetrics({
    '.notdef': (4 * PX, 0), 'space': (4 * PX, 0),
    **{names[c]: ((max(len(t.rstrip('.')) for _, t in g) + 1) * PX, 0) for c, g in glyphs.items()},
})
fb.setupHorizontalHeader(ascent=900, descent=-200)
fb.setupNameTable({'familyName': 'Farol', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=900, sTypoDescender=-200, usWinAscent=900, usWinDescent=200, sxHeight=500, sCapHeight=700)
fb.setupPost()
target = Path(__file__).parent.parent / 'assets' / 'farol.ttf'
fb.save(target)
print(target, target.stat().st_size)
