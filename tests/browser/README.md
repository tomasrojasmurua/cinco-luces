# Pruebas en el navegador

Abren el juego en Chromium, lo juegan como una persona y avisan si algo se rompe. Requieren Python 3.10 o superior, solo para esto:

```
pip install -r tests/browser/requirements.txt
python3 -m playwright install chromium
```

```
npm run test:browser                        # todas, cerca de minuto y medio
npm run test:browser -- lobby calls         # solo esas
npm run measure                             # rendimiento, sin aprobar ni reprobar
npm run measure -- perf --against 96b9298   # compara con otro commit
python3 tests/browser/fauna.py garden "swan();panda(0)" 5   # lámina de animales
```

No hay que encender nada antes: cada prueba levanta sus servidores en puertos libres. Las capturas quedan en `tests/browser/capturas`, fuera de git; si algo falla, también se guarda cómo estaba cada pantalla.

## Qué correr según el cambio

| Cambio | Pruebas |
| --- | --- |
| Estilos o pantallas | `screens`, `screens_large` y `looks`, y mirar las capturas |
| Partida | `notes`, `turns`, `calls`, `welcome`, `finale` |
| Red o sesiones | `lobby`, `network`, `calls`, `turns` |
| Paisajes | `gallery`, `fallback`, y medir `paint` |
| Animales | `fauna.py` |
| Monedas o compras | `coins`, `characters`, `lobby` |
| Versión sin conexión | `offline` |
| Música | `audio` |
| Rendimiento | medir `perf` con `--against` |

## Para tener en cuenta

- `network` y `calls` pierden 15 % de los mensajes a propósito y al azar. Si una falla, repetirla antes de buscar un error.
- Las medidas dependen del computador: solo sirven comparadas en la misma máquina.
- En 320×568, 375×553 y en horizontal la partida se desplaza hacia abajo: `screens` lo acepta.
- Solo se prueba Chromium. Safari hay que mirarlo en un iPhone.

## Agregar una prueba

Un archivo con una descripción en la primera línea y una función `run(lab)`, y su nombre en `TESTS`, en `run.py`. `lab.phone()` abre un teléfono, `lab.seed()` deja una partida lista, `lab.relay()` enciende las salas y `lab.check()` comprueba.
