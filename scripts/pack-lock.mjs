/**
 * Abrir y cerrar compendios sin pisarse con otros módulos.
 *
 * `CompendiumCollection#configure` lee entero el ajuste del mundo `core.compendiumConfiguration`, cambia su compendio
 * y lo escribe entero. Si dos módulos lo hacen a la vez (al cargar, varios ponen al día sus compendios), la segunda
 * escritura parte de una copia vieja y deshace la primera: un compendio recién abierto vuelve a quedar bloqueado y
 * Foundry rechaza el trabajo («You may not delete documents in the locked compendium …»).
 *
 * - Las escrituras pasan por una cola común (en `globalThis`, con una clave compartida que pueden usar otros módulos).
 * - Si aun así otro módulo vuelve a bloquear el compendio a mitad de trabajo, se abre otra vez y se reintenta.
 * - Al terminar, el compendio queda como estaba.
 */
const QUEUE = Symbol.for("foundry.compendiumConfiguration.queue");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/** `pack.configure(settings)` en la cola común (una escritura detrás de otra). */
export function configureQueued(pack, settings) {
  const prev = globalThis[QUEUE] ?? Promise.resolve();
  const next = prev.catch(() => {}).then(() => pack.configure(settings));
  globalThis[QUEUE] = next.catch(() => {});
  return next;
}

/** ¿Es el rechazo de Foundry por compendio bloqueado? */
export const isLockError = (err) => /locked compendium/i.test(String(err?.message ?? err ?? ""));

/**
 * Ejecuta `fn` con el compendio abierto y lo deja como estaba. `fn` debe poder repetirse desde el principio (relee lo
 * que necesite): si otro módulo vuelve a bloquear el compendio, se abre otra vez y se repite, hasta `tries` veces.
 */
export async function withUnlocked(pack, fn, { tries = 4, wait = 250 } = {}) {
  const wasLocked = !!pack.locked;
  try {
    for (let attempt = 1; ; attempt++) {
      if (attempt > 1 || pack.locked) await configureQueued(pack, { locked: false });
      try {
        return await fn();
      } catch (err) {
        if (!isLockError(err) || attempt >= tries) throw err;
        console.warn(`${pack.collection}: otro módulo volvió a bloquear el compendio a mitad de trabajo; reintento ${attempt}/${tries - 1}`);
        await sleep(wait * 2 ** (attempt - 1));
      }
    }
  } finally {
    if (wasLocked) await configureQueued(pack, { locked: true }).catch(err => console.error(`${pack.collection}: no se pudo volver a bloquear`, err));
  }
}
