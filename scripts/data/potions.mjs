/**
 * Pociones de expedición (8 horas / jornada o turno completo) con 3 niveles de rareza.
 */
import { coinOf, priceGp } from "./price-book.mjs";
import { MODULE_ID, PHASE, loc } from "../constants.mjs";
import { L, expCard, rarityPill } from "./item-card.mjs";

export const EXPEDITION_POTIONS = Object.freeze({
  explorer_1: { key: "explorer_1", kind: "explorer", tier: 1, rarity: "common", die: "1d4", price: 25, img: "icons/svg/regen.svg" },
  explorer_2: { key: "explorer_2", kind: "explorer", tier: 2, rarity: "uncommon", die: "1d6", price: 75, img: "icons/consumables/potions/potion-bottle-corked-labeled-green.webp" },
  explorer_3: { key: "explorer_3", kind: "explorer", tier: 3, rarity: "rare", die: "1d8", noDis: true, price: 250, img: "icons/consumables/potions/potion-flask-corked-green.webp" },
  watcher_1: { key: "watcher_1", kind: "watcher", tier: 1, rarity: "common", passive: 2, price: 25, img: "icons/consumables/potions/potion-bottle-corked-blue.webp" },
  watcher_2: { key: "watcher_2", kind: "watcher", tier: 2, rarity: "uncommon", passive: 3, noPenalty: true, price: 75, img: "icons/consumables/potions/potion-flask-corked-blue.webp" },
  watcher_3: { key: "watcher_3", kind: "watcher", tier: 3, rarity: "rare", passive: 5, noPenalty: true, noSurprise: true, price: 250, img: "icons/consumables/potions/potion-flask-corked-blue.webp" },
  restorative_1: { key: "restorative_1", kind: "restorative", tier: 1, rarity: "common", clearTired: true, price: 25, img: "icons/svg/heal.svg" },
  restorative_2: { key: "restorative_2", kind: "restorative", tier: 2, rarity: "uncommon", clearTired: true, die: "1d4", price: 75, img: "icons/consumables/potions/potion-bottle-corked-labeled-orange.webp" },
  restorative_3: { key: "restorative_3", kind: "restorative", tier: 3, rarity: "rare", clearTired: true, die: "1d6", exhaustion: 1, price: 250, img: "icons/consumables/potions/potion-flask-corked-orange.webp" },
  seeker_1: { key: "seeker_1", kind: "seeker", tier: 1, rarity: "common", cacheMod: 2, price: 25, img: "icons/consumables/potions/potion-bottle-corked-labeled-yellow.webp" },
  seeker_2: { key: "seeker_2", kind: "seeker", tier: 2, rarity: "uncommon", cacheMod: 3, price: 75, img: "icons/consumables/potions/potion-flask-corked-yellow.webp" },
  seeker_3: { key: "seeker_3", kind: "seeker", tier: 3, rarity: "rare", cacheMod: 5, cacheAdv: true, bonusCacheOnAdv: true, price: 250, img: "icons/consumables/potions/potion-flask-corked-gold.webp" },
  shelterer_1: { key: "shelterer_1", kind: "shelterer", tier: 1, rarity: "common", shelterDCMod: -2, price: 25, img: "icons/consumables/potions/potion-bottle-corked-brown.webp" },
  shelterer_2: { key: "shelterer_2", kind: "shelterer", tier: 2, rarity: "uncommon", shelterDCMod: -3, chillAdv: true, price: 75, img: "icons/consumables/potions/potion-flask-corked-brown.webp" },
  shelterer_3: { key: "shelterer_3", kind: "shelterer", tier: 3, rarity: "rare", shelterDCMod: -5, chillImmune: true, price: 250, img: "icons/consumables/potions/potion-bottle-corked-red.webp" },
  acclimate_1: { key: "acclimate_1", kind: "acclimate", tier: 1, rarity: "common", heatBonus: 2, price: 25, img: "icons/consumables/potions/potion-bottle-corked-teal.webp" },
  acclimate_2: { key: "acclimate_2", kind: "acclimate", tier: 2, rarity: "uncommon", heatAdv: true, price: 75, img: "icons/consumables/potions/potion-flask-corked-teal.webp" },
  acclimate_3: { key: "acclimate_3", kind: "acclimate", tier: 3, rarity: "rare", heatAuto: true, halfWater: true, price: 250, img: "icons/consumables/potions/potion-bottle-corked-cyan.webp" }
});

export const potionSpec = (key) => EXPEDITION_POTIONS[key] ?? null;

/** Fases de cada turno: la marcha (antes de salir y de viaje) y el campamento (campamento y guardia). */
const TURN_OF_PHASE = { [PHASE.IDLE]: "march", [PHASE.TRAVEL]: "march", [PHASE.CAMP]: "camp", [PHASE.NIGHT]: "camp" };

/**
 * Pociones activas de un personaje ahora mismo: { explorer?, watcher?, restorative? }. Duran su turno (8 h): lo bebido
 * en marcha vale durante la marcha y lo bebido en el campamento, durante el campamento y la guardia. El día nuevo las
 * borra todas. Las guardadas sin turno (versiones anteriores) valen siempre.
 */
export function activePotions(state, actorId) {
  const all = state?.camp?.potions?.[actorId] ?? {};
  const turn = TURN_OF_PHASE[state?.phase];
  return Object.fromEntries(Object.entries(all).filter(([, p]) => p && (!p.scope || !turn || p.scope === turn)));
}

/** Id fijo de la actividad «Beber» (16 caracteres, como pide Foundry). */
export const DRINK_ACTIVITY_ID = "expPotionDrink01";

/**
 * ¿Es una poción de expedición? Las del módulo llevan su bandera; para las creadas a mano se exige además que sean un
 * consumible de tipo poción (así no cuelan el «Paquete de explorador» ni un «Mapa del explorador»).
 */
export function isExpeditionPotion(item) {
  if (!item) return false;
  if (EXPEDITION_POTIONS[item.flags?.[MODULE_ID]?.potion ?? item.flags?.["armas-ampliadas"]?.potion]) return true;
  return item.type === "consumable" && item.system?.type?.value === "potion" && !!potionKeyOf(item);
}

export function potionKeyOf(item) {
  // La de una tienda o un botín de Armería y Botica lleva su marca.
  const flagged = item?.flags?.[MODULE_ID]?.potion ?? item?.flags?.["armas-ampliadas"]?.potion;
  if (flagged && EXPEDITION_POTIONS[flagged]) return flagged;
  const name = String(item?.name ?? "").toLowerCase();
  if (!name) return null;
  if (/explorer|explorador/.test(name)) return /superior|rare|rara/.test(name) ? "explorer_3" : /menor|lesser|common|com[uú]n/.test(name) ? "explorer_1" : "explorer_2";
  if (/watcher|vig[ií]a/.test(name)) return /superior|rare|rara/.test(name) ? "watcher_3" : /menor|lesser|common|com[uú]n/.test(name) ? "watcher_1" : "watcher_2";
  if (/restorative|reconstituyente/.test(name)) return /superior|rare|rara/.test(name) ? "restorative_3" : /menor|lesser|common|com[uú]n/.test(name) ? "restorative_1" : "restorative_2";
  if (/seeker|buscador|tesoro|treasure/.test(name)) return /superior|rare|rara/.test(name) ? "seeker_3" : /menor|lesser|common|com[uú]n/.test(name) ? "seeker_1" : "seeker_2";
  if (/shelterer|refugio|campamento/.test(name)) return /superior|rare|rara/.test(name) ? "shelterer_3" : /menor|lesser|common|com[uú]n/.test(name) ? "shelterer_1" : "shelterer_2";
  if (/acclimate|aclimat|termorregul|sangre fr[ií]a/.test(name)) return /superior|rare|rara/.test(name) ? "acclimate_3" : /menor|lesser|common|com[uú]n/.test(name) ? "acclimate_1" : "acclimate_2";
  return null;
}

/** Pone al día la ficha de una poción repartida antes de la 1.57.1, o null. Solo las que llevan nuestro texto antiguo. */
export function potionUpgrade(it) {
  const key = isExpeditionPotion(it) ? potionKeyOf(it) : null;
  if (!key || !/(Hace efecto durante la marcha o la acampada|El módulo aplica el efecto|The module applies the effect)/.test(it.system?.description?.value ?? "")) return null;
  return { "system.description.value": potionItemData(key).system.description.value };
}

/** Cómo es y qué hace. */
export const potionText = (key) => `<p>${loc(`Potion.${key}.Look`)}</p><p>${loc(`Potion.${key}.Desc`)}</p>`;

export function potionItemData(key, qty = 1) {
  const spec = potionSpec(key);
  if (!spec) return null;
  const name = loc(`Potion.${key}.Name`);
  return {
    name,
    type: "consumable",
    img: spec.img,
    system: {
      type: { value: "potion" },
      rarity: spec.rarity,
      quantity: qty,
      weight: { value: 0.5, units: "lb" },
      price: coinOf(Math.round(priceGp(`ec_pot_${key}`, spec.price) * 100)),
      uses: { max: "1", spent: 0, autoDestroy: true, recovery: [] },
      description: {
        value: expCard({
          pills: [
            { text: L({ es: "Poción de expedición", en: "Expedition potion" }), kind: "type", icon: "fa-solid fa-flask" },
            rarityPill(spec.rarity),
            { text: L({ es: "1 uso", en: "1 use" }), kind: "uses", icon: "fa-solid fa-bolt" }
          ],
          body: potionText(key),
          rule: loc("Potion.DrinkRule")
        })
      },
      // «Usar» desde la hoja (o un HUD): el módulo la intercepta y la bebe como los botones de Marcha y Campamento.
      activities: {
        [DRINK_ACTIVITY_ID]: {
          _id: DRINK_ACTIVITY_ID, type: "utility", name: "", sort: 0,
          activation: { type: "action", value: 1, condition: "", override: false },
          consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
          duration: { units: "inst", concentration: false, override: false },
          range: { units: "self", override: false },
          target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "self" }, override: false, prompt: false },
          roll: { formula: "", name: "", prompt: false, visible: false }
        }
      }
    },
    flags: { [MODULE_ID]: { potion: key } }
  };
}
