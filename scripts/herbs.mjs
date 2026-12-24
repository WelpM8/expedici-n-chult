/**
 * Las hierbas son del Herbolario de Armería y Botica Ampliadas: su tabla por bioma, sus fichas, su identificación y su
 * toxicidad. Expedición solo las busca (forrajeo y alijos) y se las pide. Sin ese módulo no salen: queda la comida, el agua
 * y las «Hierbas medicinales de Chult» de la actividad «Recolectar hierbas», que son de aquí y gasta Heridas Graves.
 */
import { AA, sharedHerbalism } from "./compat.mjs";
import { MODULE_ID, loc } from "./constants.mjs";
import { getRules } from "./settings.mjs";
import { log } from "./state.mjs";

/** ¿Salen hierbas? Con el Herbolario activo y la regla encendida. */
export function herbsOn(rules = null) {
  if (!sharedHerbalism()) return false;
  try { return (rules ?? getRules())?.extras?.hamundHerbs !== false; } catch { return true; }
}

/** ¿Llegan sin identificar? Lo dice el ajuste del Herbolario. */
export function herbsArriveUnknown() {
  try { return game.settings.get(AA, "requireHerbIdentification") !== false; } catch { return true; }
}

const told = (h) => ({ id: h.id, name: (game.i18n?.lang === "en" ? h.en ?? h.enName : null) ?? h.name });

/** Lo que aparece con esa tirada de forrajeo en esa zona: { hamundHerbs?, wildHerbalMed?, mpIngredient? } (`[{ id, name }]`). */
export function forageFinds(actor, total, zone) {
  const api = sharedHerbalism(), H = api?.hamund, MP = api?.medicaPlantarum, out = {};
  if (!H) return out;
  const biome = H.zoneToHerbBiomes(zone)[0] ?? "forest", found = H.herbsFromForage(total, biome), wild = H.wildHerbalMedForage(total, biome);
  if (found.length) out.hamundHerbs = found.map(told);
  if (wild) out.wildHerbalMed = told(wild);
  const ing = Math.random() < 0.35 ? MP?.mpRollForage(MP.zoneToMpBiomes(zone)[0] ?? "tropicalForest", total, { actor }) : null;
  if (ing) out.mpIngredient = told(ing);
  return out;
}

/** Con la dote Boticario, el forrajeo trae además hierbas medicinales a granel. */
export const foragesBulk = (actor) => !!sharedHerbalism()?.hamund?.hasApothecary?.(actor);

/** Una hierba al azar de la zona de hoy, para un alijo: { id, name } o null. */
export function lootHerb(rarity = "common") {
  const h = sharedHerbalism()?.hamund?.pickHerbForLoot?.({ rarity });
  return h ? told(h) : null;
}

/** Entrega con las fichas del Herbolario. `kind`: "hamund", "wild", "mp" o "bulk" (libras). `known`: sin él, lo decide su ajuste. */
export async function giveHerb(kind, actor, id, qty = 1, { known = false } = {}) {
  const api = sharedHerbalism(), as = { identified: known ? true : null };
  const give = { hamund: api?.hamund?.giveHamundHerb, wild: api?.hamund?.giveWildHerbalMed, bulk: api?.hamund?.giveMedicinalHerbs, mp: api?.medicaPlantarum?.giveMpIngredient }[kind];
  if (!give || !actor) return null;
  return kind === "bulk" ? give(actor, qty, as) : give(actor, id, qty, as);
}

/** Abre el Herbolario (botón de Herramientas, campamento, HUD y API). */
export function openHerbalism(actorId = null) {
  const api = sharedHerbalism();
  if (api) return api.openHerbalism(actorId);
  ui.notifications?.warn?.(loc("Herbs.NeedsAA"));
  return null;
}

/* -------------------------------------------- */
/*  Lo que Expedición repartió cuando llevaba su propio herbolario */
/* -------------------------------------------- */

/** Marcas que el Herbolario lee en su propio nombre, con las mismas claves. */
const ITEM_KEYS = ["hamundHerb", "tincture", "herbalMed", "mpIngredient", "mpPotion", "saveDC", "hamundExtra", "herbalMedExtra", "rarity"];
const EFFECT_KEYS = ["hamundEffect", "hmAddiction", "hmExhaustOnEnd", "hmLuckyCatOnEnd", "roll"];
const LISTS = ["mpNotebook", "mpSeen"];
const all = (c) => [...(c?.contents ?? c ?? [])];
const mine = (doc) => doc?.flags?.[MODULE_ID] ?? {};

/** Cambio que pasa esas marcas al Herbolario, o null si no hay ninguna. */
function rename(doc, keys, extra = {}) {
  const f = mine(doc), own = keys.filter(k => f[k] !== undefined && f[k] !== null);
  if (!own.length || doc.flags?.[AA]?.[own[0]] !== undefined) return null;
  return { [`flags.${AA}`]: { ...(doc.flags?.[AA] ?? {}), ...Object.fromEntries(own.map(k => [k, f[k]])), ...extra } };
}

/** Las que van en montones se cambian por las suyas, con su cantidad y sus cargas. */
function stackOf(item) {
  const f = mine(item);
  if (f.tincture || item.flags?.[AA]?.hamundHerb || item.flags?.[AA]?.herbalMed || item.flags?.[AA]?.mpIngredient) return null;
  if (f.hamundHerb) return ["hamund", f.hamundHerb];
  if (f.herbalMed) return ["wild", f.herbalMed];
  if (f.mpIngredient) return ["mp", f.mpIngredient];
  return f.herbalMedExtra === "medicinalHerbs" && !item.flags?.[AA]?.herbalMedExtra ? ["bulk", null] : null;
}

/**
 * Al arrancar, el DJ pasa al Herbolario todo lo de antes: hierbas, remedios e ingredientes (por los suyos), tinturas,
 * pociones, dotes y conjuros (cambiando la marca), y de cada personaje sus fórmulas aprendidas y sus adicciones. Devuelve
 * cuántos objetos. Lo que no se pueda crear se queda como estaba.
 */
export async function adoptHerbs(actors = all(game.actors), loose = all(game.items)) {
  const api = sharedHerbalism();
  if (!api) return 0;
  let n = 0;
  const retag = async (item) => {
    const patch = item.type && rename(item, ITEM_KEYS, item.system?.identified === false ? { identified: false } : {});
    if (patch) { await item.update(patch); n++; }
  };
  for (const actor of actors) {
    for (const item of all(actor.items)) {
      const kind = stackOf(item), qty = Number(item.system?.quantity ?? 1) || 0;
      if (!kind || qty <= 0) { await retag(item); continue; }
      const made = [await giveHerb(kind[0], actor, kind[1], qty, { known: item.system?.identified !== false })].flat()[0];
      if (!made) continue;
      const max = Number(item.system?.uses?.max) || 1;
      if (max > 1) await made.update?.({ "system.uses.max": String(max), "system.uses.spent": Number(item.system?.uses?.spent) || 0 });
      await item.delete?.();
      n++;
    }
    for (const e of all(actor.effects)) { const patch = rename(e, EFFECT_KEYS); if (patch) await e.update?.(patch); }
    for (const key of LISTS) {
      const old = mine(actor)[key];
      if (!Array.isArray(old) || !old.length) continue;
      const have = actor.flags?.[AA]?.[key] ?? [], next = [...new Set([...have, ...old])];
      if (next.length > have.length) await actor.setFlag(AA, key, next);
      await actor.unsetFlag(MODULE_ID, key);
    }
  }
  for (const item of loose) await retag(item);
  if (n) {
    // Botones, dosis y efectos de su versión; nombres y textos, como estén.
    await api.refreshHerbalItems?.({ texts: false });
    const text = loc("Herbs.Adopted", { n });
    await log("tools", text);
    ui.notifications?.info?.(text);
  }
  return n;
}
