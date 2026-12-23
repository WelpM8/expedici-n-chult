/**
 * Hierbas de antes: las que Expedición entregó con su propia marca no las veían ni la ventana ni el HUD del Herbolario de
 * Armería y Botica. Al arrancar, el DJ las cambia por las de ese Herbolario, con su cantidad y sus cargas. Las tinturas se
 * quedan como están (ya se sabe qué son y se usan desde la ficha).
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { giveShared, sharedHerbalism } from "./compat.mjs";
import { log } from "./state.mjs";

/** Qué es ese objeto: `[tipo, id]`, o null si no es una hierba de Expedición. */
function herbOf(item) {
  const f = item?.flags?.[MODULE_ID] ?? {};
  if (f.tincture) return null;
  if (f.hamundHerb) return ["hamund", f.hamundHerb];
  if (f.herbalMed) return ["wild", f.herbalMed];
  if (f.mpIngredient) return ["mp", f.mpIngredient];
  return f.herbalMedExtra === "medicinalHerbs" ? ["bulk", null] : null;
}

/** Cambia las hierbas de esos actores. Devuelve cuántas. Si una no se puede crear, la de antes se queda. */
export async function adoptHerbs(actors = [...(game.actors ?? [])].filter(a => a.type === "character")) {
  if (!sharedHerbalism()) return 0;
  let n = 0;
  for (const actor of actors) {
    for (const item of [...(actor.items ?? [])]) {
      const kind = herbOf(item);
      if (!kind) continue;
      const known = item.system?.identified !== false, qty = Number(item.system?.quantity ?? 1) || 0;
      if (qty > 0) {
        const made = [await giveShared(kind[0], actor, kind[1], qty, known)].flat()[0];
        if (!made) continue;
        const max = Number(item.system?.uses?.max) || 1;
        if (max > 1) await made.update?.({ "system.uses.max": String(max), "system.uses.spent": Number(item.system?.uses?.spent) || 0 });
      }
      await item.delete?.();
      n++;
    }
  }
  if (n) {
    const text = loc("Hamund.Adopted", { n });
    await log("tools", text);
    ui.notifications?.info?.(text);
  }
  return n;
}

export function initHerbs() {
  // Sin identificar no se usa: hacerlo diría qué es. (Las del Herbolario de Armería y Botica las para él.)
  Hooks.on("dnd5e.preUseActivity", (activity) => {
    const item = activity?.item;
    if (!herbOf(item) || item.system?.identified !== false) return;
    ui.notifications?.warn?.(loc("Hamund.IdentifyFirst"));
    return false;
  });
}
