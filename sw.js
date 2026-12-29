/**
 * Guarda el juego completo en el teléfono: abre al instante, también sin internet.
 * VERSION y FILES los escribe `npm run stamp`; al cambiar, el navegador baja la versión nueva entera.
 */
const VERSION = '84732f0b56';
const FILES = [
  './assets/faces/ajolote-closed.png',
  './assets/faces/ajolote-happy.png',
  './assets/faces/ajolote-open.png',
  './assets/faces/buho-closed.png',
  './assets/faces/buho-happy.png',
  './assets/faces/buho-open.png',
  './assets/faces/carpincho-closed.png',
  './assets/faces/carpincho-happy.png',
  './assets/faces/carpincho-open.png',
  './assets/faces/dragon-closed.png',
  './assets/faces/dragon-happy.png',
  './assets/faces/dragon-open.png',
  './assets/faces/elefante-closed.png',
  './assets/faces/elefante-happy.png',
  './assets/faces/elefante-open.png',
  './assets/faces/flamenco-closed.png',
  './assets/faces/flamenco-happy.png',
  './assets/faces/flamenco-open.png',
  './assets/faces/gato-closed.png',
  './assets/faces/gato-happy.png',
  './assets/faces/gato-open.png',
  './assets/faces/llama-closed.png',
  './assets/faces/llama-happy.png',
  './assets/faces/llama-open.png',
  './assets/faces/lobo-closed.png',
  './assets/faces/lobo-happy.png',
  './assets/faces/lobo-open.png',
  './assets/faces/loro-closed.png',
  './assets/faces/loro-happy.png',
  './assets/faces/loro-open.png',
  './assets/faces/luna-closed.png',
  './assets/faces/luna-happy.png',
  './assets/faces/luna-open.png',
  './assets/faces/mapache-closed.png',
  './assets/faces/mapache-happy.png',
  './assets/faces/mapache-open.png',
  './assets/faces/panda-closed.png',
  './assets/faces/panda-happy.png',
  './assets/faces/panda-open.png',
  './assets/faces/pinguino-closed.png',
  './assets/faces/pinguino-happy.png',
  './assets/faces/pinguino-open.png',
  './assets/faces/pudu-closed.png',
  './assets/faces/pudu-happy.png',
  './assets/faces/pudu-open.png',
  './assets/faces/pulpo-closed.png',
  './assets/faces/pulpo-happy.png',
  './assets/faces/pulpo-open.png',
  './assets/faces/rana-closed.png',
  './assets/faces/rana-happy.png',
  './assets/faces/rana-open.png',
  './assets/faces/tigre-closed.png',
  './assets/faces/tigre-happy.png',
  './assets/faces/tigre-open.png',
  './assets/faces/tucan-closed.png',
  './assets/faces/tucan-happy.png',
  './assets/faces/tucan-open.png',
  './assets/faces/zorro-closed.png',
  './assets/faces/zorro-happy.png',
  './assets/faces/zorro-open.png',
  './assets/farol.ttf',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './css/base.css',
  './css/game.css',
  './css/menus.css',
  './index.html',
  './manifest.webmanifest',
  './src/ai/banter.js',
  './src/ai/bot.js',
  './src/art/avatars.js',
  './src/art/fauna/garden.js',
  './src/art/fauna/jungle.js',
  './src/art/fauna/patagonia.js',
  './src/art/fauna/savanna.js',
  './src/art/fauna/sea.js',
  './src/art/frames.js',
  './src/art/icons.js',
  './src/art/landscapes/abyss.js',
  './src/art/landscapes/aurora.js',
  './src/art/landscapes/bamboo.js',
  './src/art/landscapes/blossom.js',
  './src/art/landscapes/desert.js',
  './src/art/landscapes/index.js',
  './src/art/landscapes/ink.js',
  './src/art/landscapes/jungle.js',
  './src/art/landscapes/lagoon.js',
  './src/art/landscapes/oil.js',
  './src/art/landscapes/patagonia.js',
  './src/art/landscapes/patio.js',
  './src/art/landscapes/port.js',
  './src/art/landscapes/rainy-window.js',
  './src/art/landscapes/reef.js',
  './src/art/landscapes/savanna.js',
  './src/art/landscapes/sea-life.js',
  './src/art/landscapes/water.js',
  './src/art/lantern.js',
  './src/art/logo.js',
  './src/art/painting.js',
  './src/art/palette.js',
  './src/art/pixels.js',
  './src/art/scene-worker.js',
  './src/art/scene.js',
  './src/art/sculpt.js',
  './src/art/sky-lantern.js',
  './src/art/stage.js',
  './src/art/stickers.js',
  './src/art/textures.js',
  './src/audio/ambient.js',
  './src/audio/audio.js',
  './src/core/deduction.js',
  './src/core/emotes.js',
  './src/core/game.js',
  './src/core/rng.js',
  './src/core/tiles.js',
  './src/core/types.js',
  './src/main.js',
  './src/net/channel.js',
  './src/net/mqtt.js',
  './src/net/secret.js',
  './src/session/emitter.js',
  './src/session/guest.js',
  './src/session/host.js',
  './src/session/profile.js',
  './src/session/rewards.js',
  './src/session/session.js',
  './src/session/solo.js',
  './src/session/storage.js',
  './src/session/table.js',
  './src/ui/app.js',
  './src/ui/call.js',
  './src/ui/choreography.js',
  './src/ui/components.js',
  './src/ui/dom.js',
  './src/ui/emote-sheet.js',
  './src/ui/fx.js',
  './src/ui/log.js',
  './src/ui/motion.js',
  './src/ui/notes.js',
  './src/ui/rack.js',
  './src/ui/rules.js',
  './src/ui/screens/characters.js',
  './src/ui/screens/gallery.js',
  './src/ui/screens/game.js',
  './src/ui/screens/home.js',
  './src/ui/screens/lobby.js',
  './src/ui/screens/online.js',
  './src/ui/screens/solo.js',
  './src/ui/settings.js',
  './src/ui/strings.js',
  './src/ui/theme.js',
  './src/ui/vista.js',
  './src/ui/wakelock.js',
  './src/update.js',
];
const CACHE = `cinco-luces-${VERSION}`;

self.addEventListener('install', (event) => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async (file) => {
    // La versión en la dirección evita las copias viejas que guarda GitHub Pages por unos minutos.
    const response = await fetch(`${file}?v=${VERSION}`, { cache: 'reload' });
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    await cache.put(file, response);
  }));
  // Primera visita, o venía de la versión antigua sin aviso de actualización: se activa de inmediato.
  const old = (await caches.keys()).filter((name) => name.startsWith('cinco-luces-') && name !== CACHE);
  if (!old.length || old.includes('cinco-luces-v1')) await self.skipWaiting();
})()));

self.addEventListener('message', ({ data }) => { if (data === 'activate') self.skipWaiting(); });

self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('cinco-luces-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  event.respondWith((async () => {
    const path = request.mode === 'navigate' ? './index.html' : url.origin + url.pathname;
    const cache = await caches.open(CACHE);
    return (await cache.match(path)) ?? fetch(request);
  })());
});
