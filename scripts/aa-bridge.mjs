/**
 * Puente de catálogo para Armas y Armaduras Ampliadas (opcional):
 * Expone las pociones de expedición, los remedios de Chult y el equipo de viaje para el Generador de Botín y las
 * Tiendas/Mercaderes. Las hierbas las pone su propio Herbolario.
 */
import { loc } from "./constants.mjs";
import { EXPEDITION_POTIONS, potionItemData } from "./data/potions.mjs";
import { REMEDIES, remedyItemData, remedyRarity } from "./data/remedies.mjs";
import { MEALS, MEAL_BY_ID, mealItemData } from "./data/meals.mjs";
import { SHELTER_GEAR_ITEMS, SHELTER_GEAR_BY_KEY, buildShelterGearItem, shelfOf } from "./data/shelter-gear.mjs";
import { ownCp, priceGp } from "./data/price-book.mjs";
import { SUPPLIES } from "./data/supplies.mjs";
import { supplyItemData } from "./prices.mjs";

let _cacheLang = null;
let _cacheList = null;

/**
 * El catálogo de Expedición por Chult con los precios de hoy. `fixed`: el precio lo ha puesto el DJ y la tienda no le suma la Picadora.
 * `shelf`: su estantería en la tienda de expedición.
 */
export function chultCatalogEntries() {
  return baseCatalog().map(e => ({ ...e, cost: priceGp(e.id, e.cost), fixed: ownCp(e.id) !== null }));
}
/** El mismo con los precios de fábrica. */
export function baseCatalog() {
  const lang = globalThis.game?.i18n?.lang ?? "es";
  if (_cacheList && _cacheLang === lang) return _cacheList;

  const out = [];

  for (const p of Object.values(EXPEDITION_POTIONS)) {
    const name = loc(`Potion.${p.key}.Name`);
    out.push({
      id: `ec_pot_${p.key}`,
      rawId: p.key,
      source: "chult",
      chultKind: "expPotion",
      book: "expedicionChult",
      cat: "potions",
      es: name,
      en: name,
      rarity: p.rarity || "common",
      cost: Math.max(1, Number(p.price) || 25),
      tags: ["expedition", p.kind],
      img: p.img || "icons/svg/regen.svg"
    });
  }

  for (const [disease, r] of Object.entries(REMEDIES)) {
    const name = loc(`Remedy.${disease}.Name`);
    out.push({
      id: `ec_rem_${disease}`,
      rawId: disease,
      source: "chult",
      chultKind: "remedy",
      book: "expedicionChult",
      cat: "potions",
      es: name,
      en: name,
      rarity: remedyRarity(r),
      cost: Math.max(1, Number(r.price) || 10),
      tags: ["expedition", "remedy"],
      img: r.img || "icons/svg/regen.svg"
    });
  }

  for (const sg of SHELTER_GEAR_ITEMS) {
    out.push({
      id: `ec_shlt_${sg.key}`,
      rawId: sg.key,
      source: "chult",
      chultKind: "shelterGear",
      book: "expedicionChult",
      cat: "gear",
      es: sg.name,
      en: sg.en,
      rarity: sg.rarity ?? "common",
      cost: sg.cost,
      shelf: shelfOf(sg.key),
      tags: ["expedition", "shelter"],
      img: sg.img
    });
  }

  for (const m of MEALS) {
    out.push({
      id: `ec_meal_${m.id}`, rawId: m.id, source: "chult", chultKind: "meal", book: "expedicionChult", cat: "gear",
      es: m.name, en: m.en, rarity: m.rarity ?? "common", cost: m.cost, tags: ["expedition", "food"], img: m.img
    });
  }

  _cacheLang = lang;
  _cacheList = Object.freeze(out);
  return _cacheList;
}

/** Construye los datos completos de ítem Foundry dnd5e 6.1+ para cualquier entrada del catálogo de Chult. */
export function buildChultCatalogItem(id, qty = 1) {
  const q = Math.max(1, Number(qty) || 1);
  if (!id || typeof id !== "string") return null;

  if (id.startsWith("ec_pot_")) {
    const raw = id.slice(7);
    return EXPEDITION_POTIONS[raw] ? potionItemData(raw, q) : null;
  }
  if (id.startsWith("ec_rem_")) {
    const raw = id.slice(7);
    return REMEDIES[raw] ? remedyItemData(raw, q) : null;
  }
  if (id.startsWith("ec_sup_")) return SUPPLIES[id.slice(7)] ? supplyItemData(id.slice(7), q) : null;
  if (id.startsWith("ec_meal_")) return mealItemData(MEAL_BY_ID[id.slice(8)], q);
  if (id.startsWith("ec_shlt_")) {
    const raw = id.slice(8);
    return SHELTER_GEAR_BY_KEY[raw] ? buildShelterGearItem(SHELTER_GEAR_BY_KEY[raw], q) : null;
  }
  return null;
}
