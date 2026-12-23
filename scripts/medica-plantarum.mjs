/**
 * Lógica de «Medica Plantarum (v1.0)» integrada con Hamund y Picadora de carne:
 * - Forrajeo por Inteligencia (Naturaleza) en 10 biomas (con escalado +2 de Picadora y regla opcional «Ya lo he visto»).
 * - Cuaderno de Herbolario (5 recetas estándar + descifrado d100 < 4×recetas).
 * - Elaboración sin tirada de recetas conocidas con soporte de sustituciones y etiquetas de daño/bioma.
 */
import { giveShared } from "./compat.mjs";
import { MODULE_ID } from "./constants.mjs";
import { isHamundMeatgrinder } from "./settings.mjs";
import {
  MP_BIOMES,
  MP_DAMAGE_TYPES,
  MP_ING_BY_ID,
  MP_INGREDIENTS,
  MP_REC_BY_ID,
  MP_RECIPES,
  MP_STANDARD_IDS,
  mpIngredientItemData,
  mpPotionItemData,
  zoneToMpBiomes
} from "./data/medica-plantarum.mjs";

export { MP_BIOMES, MP_INGREDIENTS, MP_ING_BY_ID, MP_RECIPES, MP_REC_BY_ID, MP_STANDARD_IDS, zoneToMpBiomes };

const RARITY_STEP_DOWN = { legendary: "rare", rare: "uncommon", uncommon: "common", common: "common" };

/** Umbrales de Naturaleza para forrajeo de Medica Plantarum (escalados +2 en Picadora). */
export function mpForageThresholds({ meatgrinder = isHamundMeatgrinder() } = {}) {
  const b = meatgrinder ? 2 : 0;
  return { common: 5 + b, uncommon: 11 + b, rare: 18 + b, meatgrinder: !!meatgrinder };
}

/** Devuelve ingredientes elegibles en un bioma según tirada de Naturaleza y regla «Ya lo he visto». */
export function mpForageCandidates(biome, total, { seenIds = [], meatgrinder = isHamundMeatgrinder() } = {}) {
  const th = mpForageThresholds({ meatgrinder });
  if (total < th.common) return [];
  const allowed = new Set(["common"]);
  if (total >= th.uncommon) allowed.add("uncommon");
  if (total >= th.rare) { allowed.add("rare"); allowed.add("legendary"); }
  const seen = new Set(seenIds);
  return MP_INGREDIENTS.filter(i => {
    const baseRarity = i.biomes?.[biome];
    if (!baseRarity) return false;
    const effRarity = seen.has(i.id) ? (RARITY_STEP_DOWN[baseRarity] ?? baseRarity) : baseRarity;
    return allowed.has(effRarity);
  });
}

/** Selecciona 1 ingrediente aleatorio del bioma según la tirada de Naturaleza. */
export function mpRollForage(biome, total, { actor = null, rand = Math.random, meatgrinder = isHamundMeatgrinder() } = {}) {
  const seenIds = [...new Set([...(actor?.getFlag?.(MODULE_ID, "mpSeen") ?? []), ...(actor?.getFlag?.("armas-ampliadas", "mpSeen") ?? [])])];
  const pool = mpForageCandidates(biome, total, { seenIds, meatgrinder });
  if (!pool.length) return null;
  return pool[Math.floor(rand() * pool.length)];
}

/** Añade unidades de un ingrediente de Medica Plantarum al inventario del actor y lo registra en «Ya lo he visto». */
export async function giveMpIngredient(actor, ingId, qty = 1, { identified = true } = {}) {
  if (!actor || !MP_ING_BY_ID[ingId] || qty <= 0) return null;
  const shared = await giveShared("mp", actor, ingId, qty, identified);
  if (shared !== undefined) return shared;
  const seen = new Set(actor.getFlag?.(MODULE_ID, "mpSeen") ?? []);
  if (identified && !seen.has(ingId) && actor.setFlag) {
    seen.add(ingId);
    await actor.setFlag(MODULE_ID, "mpSeen", [...seen]);
  }
  const existing = (actor.items ?? []).find(i => i.flags?.[MODULE_ID]?.mpIngredient === ingId && Boolean(i.system?.identified ?? true) === Boolean(identified));
  if (existing) {
    const cur = Number(existing.system?.quantity ?? 0);
    await existing.update({ "system.quantity": cur + qty });
    return existing;
  }
  const data = mpIngredientItemData(ingId, qty, { identified });
  const created = await actor.createEmbeddedDocuments("Item", [data]);
  return created?.[0] ?? null;
}

/** Estado del Cuaderno de Herbolario de un personaje. */
export function mpNotebook(actor) {
  const saved = actor?.getFlag?.(MODULE_ID, "mpNotebook") ?? [];
  const recipes = [...new Set([...MP_STANDARD_IDS, ...saved.filter(id => MP_REC_BY_ID[id])])];
  const mg = isHamundMeatgrinder();
  const decipherPct = Math.max(4, Math.min(100, 4 * recipes.length - (mg ? 10 : 0)));
  return {
    recipes,
    knownSet: new Set(recipes),
    count: recipes.length,
    decipherPct,
    meatgrinder: mg
  };
}

/** Aprende una receta en el Cuaderno (Común/Poco común directas; Rara+ requiere d100 < 4×N, o -10% en Picadora). */
export async function mpLearnRecipe(actor, recipeId, { gmForce = false, rollPct = null } = {}) {
  const spec = MP_REC_BY_ID[recipeId];
  if (!actor || !spec) return { ok: false, reason: "missing" };
  const nb = mpNotebook(actor);
  if (nb.knownSet.has(recipeId)) return { ok: true, already: true, recipe: spec };

  const complex = spec.rarity === "rare" || spec.rarity === "veryRare" || spec.rarity === "legendary";
  let rolled = rollPct;
  if (complex && !gmForce) {
    if (rolled == null) rolled = Math.floor(Math.random() * 100) + 1;
    if (rolled >= nb.decipherPct) {
      return { ok: false, reason: "decipherFailed", rolled, target: nb.decipherPct, recipe: spec };
    }
  }
  const next = [...new Set([...(actor.getFlag?.(MODULE_ID, "mpNotebook") ?? []), recipeId])];
  await actor.setFlag?.(MODULE_ID, "mpNotebook", next);
  return { ok: true, rolled, target: nb.decipherPct, recipe: spec };
}

/** Resuelve qué ítems de inventario cubren una receta (soporta sustituciones, daño elemental y bioma). */
export function mpMatchIngredients(actor, recipeId) {
  const spec = MP_REC_BY_ID[recipeId];
  if (!actor || !spec) return { ok: false, plan: [], missing: [] };

  const stock = new Map();
  for (const item of actor.items ?? []) {
    const ingId = item.flags?.[MODULE_ID]?.mpIngredient;
    if (!ingId) continue;
    const qty = Number(item.system?.quantity ?? 0);
    if (qty > 0) stock.set(ingId, (stock.get(ingId) ?? 0) + qty);
  }
  const avail = new Map(stock);
  const plan = [];
  const missing = [];
  const subs = spec.substitutes?.anyWith ?? [];

  const take = (id, n) => {
    const cur = avail.get(id) ?? 0;
    if (cur < n) return false;
    avail.set(id, cur - n);
    plan.push({ ingId: id, qty: n });
    return true;
  };

  for (const req of spec.ingredients) {
    if (req.id) {
      if (take(req.id, req.qty)) continue;
      const subId = subs.find(s => (avail.get(s) ?? 0) >= req.qty);
      if (subId && take(subId, req.qty)) continue;
      missing.push(MP_ING_BY_ID[req.id]?.name ?? req.id);
    } else if (req.anyOf) {
      if (req.distinct) {
        const picked = [];
        for (const cand of req.anyOf) {
          if ((avail.get(cand) ?? 0) >= 1 && take(cand, 1)) {
            picked.push(cand);
            if (picked.length === req.qty) break;
          }
        }
        if (picked.length < req.qty) missing.push(req.label ?? "Ingredientes");
      } else {
        const cand = req.anyOf.find(id => (avail.get(id) ?? 0) >= req.qty);
        if (!cand || !take(cand, req.qty)) missing.push(req.label ?? "Ingrediente");
      }
    } else if (req.anyDmg) {
      const pool = new Set(req.anyDmg.flatMap(d => MP_DAMAGE_TYPES[d] ?? []));
      let left = req.qty;
      for (const id of pool) {
        const have = avail.get(id) ?? 0;
        if (have <= 0) continue;
        const used = Math.min(have, left);
        take(id, used);
        left -= used;
        if (left === 0) break;
      }
      if (left > 0) missing.push(req.label ?? "Ingrediente elemental");
    } else if (req.anyBiome) {
      const pool = MP_INGREDIENTS.filter(i => i.biomes?.[req.anyBiome]).map(i => i.id);
      let left = req.qty;
      for (const id of pool) {
        const have = avail.get(id) ?? 0;
        if (have <= 0) continue;
        const used = Math.min(have, left);
        take(id, used);
        left -= used;
        if (left === 0) break;
      }
      if (left > 0) missing.push(req.label ?? "Ingrediente de bioma");
    }
  }
  return { ok: missing.length === 0, plan, missing };
}

/** Elabora una poción de Medica Plantarum (sin tirada si está en el Cuaderno) consumiendo los ingredientes. */
export async function mpCraftPotion(actor, recipeId) {
  const spec = MP_REC_BY_ID[recipeId];
  if (!actor || !spec) return { ok: false, reason: "missing" };
  const nb = mpNotebook(actor);
  if (!nb.knownSet.has(recipeId)) return { ok: false, reason: "notInNotebook", recipe: spec };

  const match = mpMatchIngredients(actor, recipeId);
  if (!match.ok) return { ok: false, reason: "missingIngredients", missing: match.missing, recipe: spec };

  for (const step of match.plan) {
    let rem = step.qty;
    for (const item of [...(actor.items ?? [])]) {
      if (item.flags?.[MODULE_ID]?.mpIngredient !== step.ingId || rem <= 0) continue;
      const cur = Number(item.system?.quantity ?? 0);
      const spend = Math.min(cur, rem);
      if (cur - spend > 0) await item.update({ "system.quantity": cur - spend });
      else await item.delete();
      rem -= spend;
    }
  }

  const potionData = mpPotionItemData(recipeId, 1, { meatgrinder: isHamundMeatgrinder() });
  const created = await actor.createEmbeddedDocuments("Item", [potionData]);
  return { ok: true, recipe: spec, item: created?.[0] ?? null };
}

/** ¿Lleva el actor Suministros de alquimista? */
export const hasAlchemistSupplies = (actor) => (actor?.items ?? []).some(i =>
  /alquimista|alchemist/i.test(i.name ?? "") && (i.type === "tool" || i.system?.type?.value === "art")
);

/** Deformula una poción existente del inventario (requiere Suministros de alquimista; consume 1 dosis). */
export async function mpDeformulate(actor, itemId, recipeId) {
  const spec = MP_REC_BY_ID[recipeId];
  const item = actor?.items?.get?.(itemId) ?? [...(actor?.items ?? [])].find(i => i.id === itemId);
  if (!actor || !spec || !item) return { ok: false, reason: "missing" };
  if (!hasAlchemistSupplies(actor)) return { ok: false, reason: "noAlchemist" };
  const qty = Number(item.system?.quantity ?? 0);
  if (qty <= 0) return { ok: false, reason: "missing" };
  if (qty > 1) await item.update({ "system.quantity": qty - 1 });
  else await item.delete();
  const next = [...new Set([...(actor.getFlag?.(MODULE_ID, "mpNotebook") ?? []), recipeId])];
  await actor.setFlag?.(MODULE_ID, "mpNotebook", next);
  return { ok: true, recipe: spec };
}
