/**
 * Versión nueva sin interrumpir: se descarga completa de fondo y se estrena en el inicio,
 * nunca en medio de una partida.
 */

/** @type {ServiceWorker|null} */
let waiting = null;
let atHome = false;

function apply() {
  if (waiting && atHome) waiting.postMessage('activate');
}

/** @param {boolean} home */
export function setAtHome(home) {
  atHome = home;
  apply();
}

export async function watchUpdates() {
  if (!('serviceWorker' in navigator) || (location.protocol !== 'https:' && !new URLSearchParams(location.search).has('sw'))) return;
  const updating = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) location.reload(); });
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    const track = (/** @type {ServiceWorker|null} */ worker) => {
      if (!worker || !updating) return;
      const check = () => {
        if (worker.state !== 'installed') return;
        waiting = worker;
        apply();
      };
      worker.addEventListener('statechange', check);
      check();
    };
    track(registration.waiting ?? registration.installing);
    registration.addEventListener('updatefound', () => track(registration.installing));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) registration.update().catch(() => {}); });
  } catch { /* sin modo offline */ }
}
