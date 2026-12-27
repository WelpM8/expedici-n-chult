/**
 * Lo que un descanso no puede quitar, lo guarde quien lo guarde (el mismo archivo en Expedición y en Transformaciones).
 *
 * dnd5e calcula el descanso, avisa en `dnd5e.preRestCompleted` y guarda. Rest Recovery corta ahí: `longRest()` vuelve enseguida, y él
 * calcula de nuevo los PG, los Dados de Golpe y el cansancio, y los guarda un momento después. Así que cambiar `result.updateData` no
 * basta (lo pisa), y seguir en cuanto vuelve `longRest()` es seguir antes de tiempo. Aquí se apunta lo que no puede cambiar y se
 * corrige al guardar (`isRest`), que es el paso por el que pasan los dos.
 */
const held = new Map();
const keyOf = (actor) => actor?.uuid ?? actor?.id ?? null;
const EXH = "system.attributes.exhaustion";

/** `exhaustion`: el mínimo con el que se queda. `hp`: no recupera puntos de golpe. `hitDice`: no recupera Dados de Golpe. */
export function holdRest(actor, { exhaustion = 0, hp = false, hitDice = false } = {}) {
  const h = held.get(keyOf(actor)) ?? { exhaustion: 0, hp: false, hitDice: false };
  held.set(keyOf(actor), { exhaustion: Math.max(h.exhaustion, exhaustion), hp: h.hp || hp, hitDice: h.hitDice || hitDice });
}
/** ¿Está a medias su descanso? (calculado y sin guardar) */
export const restPending = (actor) => held.has(keyOf(actor));

function onActor(actor, changes, options) {
  const h = options?.isRest ? held.get(keyOf(actor)) : null, at = changes?.system?.attributes;
  if (!h || !at) return;
  if (at.exhaustion !== undefined && at.exhaustion < h.exhaustion) at.exhaustion = h.exhaustion;
  if (h.hp && at.hp) delete at.hp.value;
}
function onItem(item, changes, options) {
  if (options?.isRest && held.get(keyOf(item?.parent))?.hitDice && changes?.system?.hd) delete changes.system.hd.spent;
}

/** Se registra antes que los demás ganchos de descanso del módulo: cada descanso empieza sin nada apuntado. */
export function registerRestGuard() {
  Hooks.on("dnd5e.preRestCompleted", (actor, result) => {
    held.delete(keyOf(actor));
    holdRest(actor);
    // Si dnd5e ya había decidido no quitarle cansancio (desnutrido, deshidratado), que tampoco se lo quite otro.
    const now = Number(actor?.system?.attributes?.exhaustion) || 0;
    if (result?.type === "long" && now > 0 && result.updateData && !(EXH in result.updateData)) holdRest(actor, { exhaustion: now });
  });
  Hooks.on("preUpdateActor", onActor);
  Hooks.on("preUpdateItem", onItem);
  Hooks.on("dnd5e.restCompleted", (actor) => { held.delete(keyOf(actor)); });
}

/**
 * Un descanso largo, y no sigue hasta que está guardado de verdad. Si otro módulo se lo quita (Heridas Graves, a quien veló al grupo) no
 * espera; si el que lo guarda se cae, sigue pasado `wait`.
 * @returns {Promise<boolean>} si ha descansado
 */
export async function fullRest(actor, config, { wait = 5000 } = {}) {
  held.delete(keyOf(actor));
  let end, timer, rested = false;
  const done = new Promise(r => { end = r; });
  const listen = (a) => { if (keyOf(a) === keyOf(actor)) { rested = true; end(); } };
  Hooks.on("dnd5e.restCompleted", listen);
  try {
    await actor.longRest?.(config);
    if (restPending(actor)) await Promise.race([done, new Promise(r => { timer = setTimeout(r, wait); })]);
    if (restPending(actor)) { console.warn(`${actor.name}: el descanso no ha terminado de guardarse`); held.delete(keyOf(actor)); }
  } finally { clearTimeout(timer); Hooks.off?.("dnd5e.restCompleted", listen); }
  return rested;
}
