/** Evita que la pantalla se apague durante la partida. Si se apagara la de quien aloja, la mesa entera se detendría. */

/** @type {WakeLockSentinel|null} */
let lock = null;
let wanted = false;

async function acquire() {
  if (!wanted || lock || document.hidden) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
    if (!wanted) await lock?.release();
  } catch { /* no disponible o batería baja: se juega igual */ }
}

// El sistema lo suelta al cambiar de app: hay que pedirlo otra vez al volver.
document.addEventListener('visibilitychange', acquire);

/** @param {boolean} awake */
export function keepAwake(awake) {
  wanted = awake;
  if (awake) acquire();
  else lock?.release().catch(() => {});
}
