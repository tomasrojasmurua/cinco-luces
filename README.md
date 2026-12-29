# Cinco Luces

Juego de deducción en pixel art para 2 a 4 personas, pensado para celulares. Se juega online con un código de sala o contra la IA.

Todos ven los números de tus cinco faroles menos tú. Pregunta, descarta y canta «¡Cinco luces!» antes que el resto.

## Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a la raíz de un repositorio público.
2. En **Settings → Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En un par de minutos el juego queda en `https://TU-USUARIO.github.io/TU-REPOSITORIO/`.

No hay que compilar ni instalar nada.

## Reglas

- Hay 60 faroles: números del 1 al 60, cinco colores y 1, 2 o 3 chispas.
- Cada persona recibe uno de cada color, de espaldas y de menor a mayor.
- En tu turno **destapas** un farol y luego **preguntas** con uno de los que están a la vista:
  - **Ordenar:** el farol se ubica en tu fila, entre los que corresponde.
  - **Comparar:** sabes si tiene las mismas chispas que uno tuyo.
- Después tachas con calma y tocas **Pasar turno**. Nadie juega hasta entonces, y el resto ve que sigues tachando.
- La libreta es manual: cada quien tacha los números que van saliendo.
- Cada número tachado abre una ventanita al paisaje. La libreta se puede plegar para verlo completo, y se abre sola cuando te toca tachar.
- La bitácora cuenta la partida jugada por jugada, solo con lo que ya vio toda la mesa.
- Puedes **cantar** en cualquier momento, incluso fuera de turno, una sola vez. Si aciertas, ganas. Si fallas, quedas fuera.
- Si solo queda una persona sin fallar, gana.

## Paisajes, personajes y monedas

Hay quince paisajes animados, en cuatro colecciones: natural, mar, pintura y lugares. Dos vienen abiertos y el resto se compra con monedas. Cada uno cambia los materiales de la mesa, la música y los sonidos de fondo, y cada persona ve el suyo.

- Solo dan monedas las victorias: 10 de base, 5 por rival, 10 más por cada rival humano y hasta 15 por la dificultad de la IA.
- Hay veinte personajes: ocho gratuitos y doce que se compran.
- Las monedas, los paisajes y los personajes se guardan en el teléfono.
- Para agregar un paisaje: un archivo en `src/art/landscapes` y su entrada en `index.js`.
- Para agregar un personaje: su retrato en `tools/portraits/portraits.js`, `python3 tools/portraits/bake.py` y su entrada al final de `src/art/avatars.js`.

## Cómo funciona el online

Quien crea la sala tiene la partida en su teléfono, valida las jugadas y envía a cada persona solo lo que puede ver. Los mensajes viajan cifrados, con una clave derivada del código de sala, por servidores MQTT públicos y gratuitos. El juego usa varios a la vez para tolerar la caída de alguno.

- Si alguien recarga o cambia de aplicación, recupera su lugar.
- Si alguien no vuelve, quien creó la sala puede dejar que la IA juegue sus turnos.
- Quien creó la sala debe mantener el juego abierto. La pantalla no se apaga sola durante la partida, si el teléfono lo permite.
- Entre partidas, «Sala» vuelve a la sala de espera para sumar o cambiar gente.
- Los servidores son de cortesía, sin garantía de servicio. Se cambian en `RELAYS`, en `src/net/channel.js`.

## Rendimiento

- Cada paisaje se pinta y anima en un worker, sobre un lienzo propio. El cambio de uno a otro es un fundido de opacidad que hace la GPU. Sin `OffscreenCanvas`, el mismo código corre en la página.
- En la mesa solo hay animaciones de `transform` y `opacity`, y nunca una dentro de otra.
- `sw.js` guarda el juego completo por versión. La versión nueva se baja de fondo y se estrena en el inicio, no en medio de una partida.
- **Antes de publicar:** `npm run stamp`. Actualiza la lista de archivos de `sw.js`; si se olvida, `npm test` avisa.

## Desarrollo

Requiere Node 20 o superior. No tiene dependencias.

```
npm start            # http://localhost:8080
npm test             # reglas, IA y red
npm run test:browser # el juego completo en un navegador, ver tests/browser
npm run typecheck    # requiere TypeScript instalado
node tools/relay.mjs # servidor de salas local: abrir con ?relay=ws://localhost:9001
```

| Carpeta | Contenido |
| --- | --- |
| `src/core` | Reglas y deducción: funciones puras, sin interfaz ni red |
| `src/ai` | Decisiones de la IA, con la misma información que una persona |
| `src/session` | Partida en solitario, como anfitrión o como invitado |
| `src/net` | Conexión, códigos y cifrado |
| `src/ui` | Pantallas y componentes |
| `src/art`, `src/audio` | Gráficos y sonido generados por código |
| `tools` | Tipografía, servidor local y servidor de salas de prueba |
| `tests`, `tests/browser` | Pruebas del código y pruebas del juego en un navegador |

## Créditos

Proyecto de fans, sin fines de lucro. La mecánica se inspira en el juego de mesa *Got Five!*, de Yoann Levet (Blue Orange). Nombre, personajes, gráficos, tipografía, música y textos son originales. No está afiliado a sus autores ni a su editorial.
