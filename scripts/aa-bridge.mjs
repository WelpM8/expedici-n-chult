/**
 * Puente de catálogo para Armas y Armaduras Ampliadas (opcional):
 * Expone las hierbas de Hamund, ingredientes y pociones de Medica Plantarum,
 * remedios de Medicina Herbal, pociones de expedición y remedios de Chult
 * para el Generador de Botín y las Tiendas/Mercaderes.
 */
import { loc } from "./constants.mjs";
import { isHamundMeatgrinder } from "./settings.mjs";
import { HAMUND_HERBS, HERBS_BY_ID, herbIconFor, herbItemData } from "./data/hamund-herbs.mjs";
import { HERBAL_MEDICINE_ITEMS, HM_BY_ID, hmItemData } from "./data/herbal-medicine.mjs";
import { MP_INGREDIENTS, MP_ING_BY_ID, MP_RECIPES, MP_REC_BY_ID, mpIngredientItemData, mpPotionItemData } from "./data/medica-plantarum.mjs";
import { EXPEDITION_POTIONS, potionItemData } from "./data/potions.mjs";
import { REMEDIES, remedyItemData } from "./data/remedies.mjs";
import { SHELTER_GEAR_ITEMS, SHELTER_GEAR_BY_KEY, buildShelterGearItem } from "./data/shelter-gear.mjs";

const MP_RARITY_COST = { common: 25, uncommon: 75, rare: 200, veryRare: 500, legendary: 1500 };

let _cacheLang = null;
let _cacheList = null;

/** Devuelve el catálogo unificado de objetos botánicos/alquímicos de Expedición por Chult. */
export function chultCatalogEntries() {
  const aaMod = globalThis.game?.modules?.get?.("armas-ampliadas");
  const hya = aaMod?.active ? (aaMod.api?.herbolario ?? globalThis.HerbolarioAlquimia) : null;
  if (hya?.catalog) return hya.catalog();
  const lang = globalThis.game?.i18n?.lang ?? "es";
  if (_cacheList && _cacheLang === lang) return _cacheList;

  const out = [];

  for (const h of HAMUND_HERBS) {
    out.push({
      id: `ec_herb_${h.id}`,
      rawId: h.id,
      source: "chult",
      chultKind: "herb",
      book: "hamund",
      cat: "herbs",
      es: h.name,
      en: h.en || h.name,
      rarity: h.rarity || "common",
      cost: Math.max(1, Number(h.price) || 1),
      env: h.env || "forest",
      tags: Array.isArray(h.tags) ? [...h.tags] : [],
      img: herbIconFor(h)
    });
  }

  for (const hm of HERBAL_MEDICINE_ITEMS) {
    const cost = Math.max(1, Number(hm.price) || 10);
    out.push({
      id: `ec_hm_${hm.id}`,
      rawId: hm.id,
      source: "chult",
      chultKind: "herbalMed",
      book: "herbalMedicine",
      cat: "potions",
      es: hm.name,
      en: hm.enName || hm.name,
      rarity: cost >= 150 ? "rare" : cost >= 30 ? "uncommon" : "common",
      cost,
      tags: ["herbal", hm.ingested ? "ingested" : "topical"],
      img: hm.img || "icons/svg/regen.svg"
    });
  }

  for (const ing of MP_INGREDIENTS) {
    out.push({
      id: `ec_mp_ing_${ing.id}`,
      rawId: ing.id,
      source: "chult",
      chultKind: "mpIngredient",
      book: "medicaPlantarum",
      cat: "herbs",
      es: ing.name,
      en: ing.en || ing.name,
      rarity: "common",
      cost: 2,
      biomes: Array.isArray(ing.biomes) ? [...ing.biomes] : [],
      tags: ["medicaPlantarum", ...(ing.dmg ? [ing.dmg] : [])],
      img: ing.img || "icons/svg/oak.svg"
    });
  }

  for (const rec of MP_RECIPES) {
    const rarity = rec.rarity || "common";
    out.push({
      id: `ec_mp_pot_${rec.id}`,
      rawId: rec.id,
      source: "chult",
      chultKind: "mpPotion",
      book: "medicaPlantarum",
      cat: "potions",
      es: rec.name,
      en: rec.en || rec.name,
      rarity,
      cost: MP_RARITY_COST[rarity] ?? 25,
      tags: ["medicaPlantarum", ...(rec.standard ? ["standard"] : [])],
      img: rec.img || "icons/svg/regen.svg"
    });
  }

  for (const p of Object.values(EXPEDITION_POTIONS)) {
    const label = loc(`Potion.${p.key}.name`);
    const safeName = label && label !== `EXP.Potion.${p.key}.name` ? label : p.key;
    out.push({
      id: `ec_pot_${p.key}`,
      rawId: p.key,
      source: "chult",
      chultKind: "expPotion",
      book: "expedicionChult",
      cat: "potions",
      es: safeName,
      en: safeName,
      rarity: p.rarity || "common",
      cost: Math.max(1, Number(p.price) || 25),
      tags: ["expedition", p.kind],
      img: p.img || "icons/svg/regen.svg"
    });
  }

  for (const [disease, r] of Object.entries(REMEDIES)) {
    const label = loc(`Remedy.${r.key}.name`);
    const safeName = label && label !== `EXP.Remedy.${r.key}.name` ? label : r.key;
    out.push({
      id: `ec_rem_${disease}`,
      rawId: disease,
      source: "chult",
      chultKind: "remedy",
      book: "expedicionChult",
      cat: "potions",
      es: safeName,
      en: safeName,
      rarity: "common",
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
      tags: ["expedition", "shelter"],
      img: sg.img
    });
  }

  _cacheLang = lang;
  _cacheList = Object.freeze(out);
  return _cacheList;
}

/** Construye los datos completos de ítem Foundry dnd5e 6.1+ para cualquier entrada del catálogo de Chult. */
export function buildChultCatalogItem(id, qty = 1, { meatgrinder = null } = {}) {
  const mg = meatgrinder ?? isHamundMeatgrinder();
  const q = Math.max(1, Number(qty) || 1);
  if (!id || typeof id !== "string") return null;

  if (id.startsWith("ec_herb_")) {
    const raw = id.slice(8);
    return HERBS_BY_ID[raw] ? herbItemData(raw, q) : null;
  }
  if (id.startsWith("ec_hm_")) {
    const raw = id.slice(6);
    if (!HM_BY_ID[raw]) return null;
    const base = HM_BY_ID[raw];
    const customDC = mg && base.dc ? base.dc + 2 : null;
    return hmItemData(raw, q, { customDC });
  }
  if (id.startsWith("ec_mp_ing_")) {
    const raw = id.slice(10);
    return MP_ING_BY_ID[raw] ? mpIngredientItemData(raw, q) : null;
  }
  if (id.startsWith("ec_mp_pot_")) {
    const raw = id.slice(10);
    return MP_REC_BY_ID[raw] ? mpPotionItemData(raw, q, { meatgrinder: mg }) : null;
  }
  if (id.startsWith("ec_pot_")) {
    const raw = id.slice(7);
    return EXPEDITION_POTIONS[raw] ? potionItemData(raw, q) : null;
  }
  if (id.startsWith("ec_rem_")) {
    const raw = id.slice(7);
    return REMEDIES[raw] ? remedyItemData(raw, q) : null;
  }
  if (id.startsWith("ec_shlt_")) {
    const raw = id.slice(8);
    return SHELTER_GEAR_BY_KEY[raw] ? buildShelterGearItem(SHELTER_GEAR_BY_KEY[raw], q) : null;
  }
  return null;
}
