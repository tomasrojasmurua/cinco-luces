"""Costo de pintar y animar cada paisaje, en milisegundos."""

WORKER = """
import { LANDSCAPES } from '%ssrc/art/landscapes/index.js';
const result = [];
for (const { id, load } of LANDSCAPES) {
  const create = await load();
  const context = new OffscreenCanvas(293, 586).getContext('2d', { alpha: false });
  let start = performance.now();
  const landscape = create(293, 586);
  const paint = performance.now() - start;
  for (let i = 0; i < 5; i++) landscape.draw(context, i);
  start = performance.now();
  for (let i = 0; i < 40; i++) landscape.draw(context, 10 + i / 30);
  context.getImageData(0, 0, 1, 1);
  result.push([id, paint, (performance.now() - start) / 40]);
}
postMessage(result);
"""
RUN = """(source) => new Promise((resolve, reject) => {
  const worker = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })), { type: 'module' });
  worker.onmessage = ({ data }) => resolve(data);
  worker.onerror = ({ message }) => reject(new Error(message));
})"""


def run(lab):
    page = lab.phone()
    page.goto(lab.url)
    for name, paint, frame in page.evaluate(RUN, WORKER % lab.url):
        lab.note(f'{name:10} pintar {paint:5.0f}   cuadro {frame:5.2f}')
