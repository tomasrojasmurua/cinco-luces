"""Hornea los retratos en assets/faces. Uso: npm start, y en otra terminal python3 tools/portraits/bake.py (requiere playwright)."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(__file__).parents[2] / 'assets' / 'faces'
SCRIPT = """async () => {
  const { PORTRAITS, portrait, SIZE } = await import('/tools/portraits/portraits.js');
  const out = {};
  for (const id of Object.keys(PORTRAITS)) for (const mood of ['open', 'closed', 'happy']) {
    const big = Object.assign(document.createElement('canvas'), { width: SIZE * 4, height: SIZE * 4 });
    const ctx = big.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(portrait(id, mood), 0, 0, SIZE * 4, SIZE * 4);
    out[`${id}-${mood}`] = big.toDataURL().split(',')[1];
  }
  return out;
}"""

with sync_playwright() as p:
    page = p.chromium.launch().new_page()
    page.goto('http://localhost:8080/')
    images = page.evaluate(SCRIPT)
OUT.mkdir(exist_ok=True)
for name, data in images.items():
    (OUT / f'{name}.png').write_bytes(base64.b64decode(data))
print(len(images), 'retratos,', sum(f.stat().st_size for f in OUT.iterdir()) // 1024, 'KB')
