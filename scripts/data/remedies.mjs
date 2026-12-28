/**
 * Remedios de la selva: uno por enfermedad (las seis de la selva y las tres del libro), de herbolario. Dan +1d4 a la
 * siguiente salvación de esa enfermedad. Con Heridas Graves 3.9+ se fabrican en su clínica (Suministros); sin él, con la
 * actividad «Preparar pociones» del campamento. También están en el compendio y en algún alijo.
 */
import { coinOf, priceGp } from "./price-book.mjs";
import { MODULE_ID, loc } from "../constants.mjs";
import { L, expCard, rarityPill } from "./item-card.mjs";

/** Id fijo de la actividad «Tomar» (16 caracteres, como pide Foundry). */
export const REMEDY_ACTIVITY_ID = "expRemedyTake001";

/** Por enfermedad: clave del remedio, icono, tipo de consumible y precio (po). */
export const REMEDIES = Object.freeze({
  malaria: { key: "bitterBark", img: "icons/commodities/wood/kindling-stick-brown.webp", type: "potion", price: 10 },
  dysentery: { key: "rehydrationSalts", img: "icons/consumables/potions/potion-flask-corked-blue.webp", type: "potion", price: 5 },
  bogRot: { key: "dryingPowder", img: "icons/consumables/plants/leaf-herb-green.webp", type: "trinket", price: 5 },
  fungal: { key: "herbalVapour", img: "icons/consumables/plants/leaf-herb-green.webp", type: "trinket", price: 10 },
  flyPox: { key: "pustuleSalve", img: "icons/commodities/materials/liquid-orange.webp", type: "trinket", price: 10 },
  blinding: { key: "eyeDrops", img: "icons/consumables/potions/potion-flask-corked-blue.webp", type: "potion", price: 10 },
  // Las tres del libro.
  shivering: { key: "gingerTonic", img: "icons/svg/heal.svg", type: "potion", price: 10 },
  leeches: { key: "saltGargle", img: "icons/consumables/potions/potion-bottle-corked-labeled-green.webp", type: "potion", price: 5 },
  mist: { key: "blueLotusTea", img: "icons/consumables/potions/bottle-round-corked-green.webp", type: "potion", price: 10 },
  // Las 11 nuevas de Chult.
  bloodRot: { key: "cauterizingSalve", img: "icons/svg/blood.svg", type: "trinket", price: 15 },
  cackleFever: { key: "valerianDraught", img: "icons/svg/daze.svg", type: "potion", price: 15 },
  boneAche: { key: "willowPoultice", img: "icons/consumables/plants/leaf-herb-green.webp", type: "trinket", price: 10 },
  greenRot: { key: "ashVinePaste", img: "icons/commodities/materials/liquid-green.webp", type: "trinket", price: 15 },
  dengue: { key: "papayaLeafTea", img: "icons/consumables/potions/bottle-round-corked-green.webp", type: "potion", price: 10 },
  venomFever: { key: "bezoarInfusion", img: "icons/consumables/potions/potion-flask-corked-green.webp", type: "potion", price: 20 },
  jungleScab: { key: "neemTarOil", img: "icons/commodities/materials/liquid-orange.webp", type: "trinket", price: 10 },
  riverBlind: { key: "chamomileWash", img: "icons/consumables/potions/potion-flask-corked-blue.webp", type: "potion", price: 15 },
  ashLung: { key: "honeyMintSyrup", img: "icons/svg/regen.svg", type: "potion", price: 15 },
  redSlough: { key: "dragonBloodTonic", img: "icons/svg/heal.svg", type: "potion", price: 25 },
  swampMadness: { key: "sageClarityBrew", img: "icons/consumables/potions/potion-bottle-corked-blue.webp", type: "potion", price: 15 },
  // 1.54.0.
  yellowFever: { key: "sweetPalmDraught", img: "icons/consumables/potions/potion-flask-corked-blue.webp", type: "potion", price: 15 },
  chikungunya: { key: "redGingerRub", img: "icons/commodities/materials/liquid-orange.webp", type: "trinket", price: 10 },
  sandflyUlcer: { key: "copalPlaster", img: "icons/commodities/materials/liquid-orange.webp", type: "trinket", price: 10 },
  sleepingSickness: { key: "sentinelCoffee", img: "icons/consumables/potions/bottle-corked-brown.webp", type: "potion", price: 15 },
  snailFever: { key: "pumpkinPurge", img: "icons/consumables/potions/potion-bottle-corked-labeled-green.webp", type: "potion", price: 10 },
  typhoid: { key: "riceBroth", img: "icons/consumables/potions/potion-flask-corked-blue.webp", type: "potion", price: 10 },
  rabies: { key: "dogrootTincture", img: "icons/consumables/potions/bottle-corked-brown.webp", type: "potion", price: 20 },
  tombPallor: { key: "myrrhBalm", img: "icons/commodities/materials/liquid-green.webp", type: "trinket", price: 20 },
  mazeDream: { key: "straightIncense", img: "icons/commodities/wood/kindling-stick-brown.webp", type: "trinket", price: 15 },
  serpentMolt: { key: "aloeBath", img: "icons/consumables/potions/bottle-round-corked-green.webp", type: "trinket", price: 15 },
  orchidFever: { key: "herbalistVinegar", img: "icons/consumables/potions/potion-flask-corked-green.webp", type: "trinket", price: 10 },
  tyrantBlood: { key: "passionflowerBrew", img: "icons/consumables/potions/potion-bottle-corked-blue.webp", type: "potion", price: 15 }
});

/** Enfermedad que trata un objeto (por su bandera), o null. */
export const remedyOf = (item) => {
  // El de una tienda o un botín de Armería y Botica lleva su marca: vale igual.
  const key = item?.flags?.[MODULE_ID]?.remedy ?? item?.flags?.["armas-ampliadas"]?.remedy;
  return key && REMEDIES[key] ? key : null;
};

/** Rareza de un remedio: por lo que cuesta. */
export const remedyRarity = (r) => r.rarity ?? (r.price >= 20 ? "rare" : r.price >= 10 ? "uncommon" : "common");

/** Pone al día la ficha de un remedio repartido antes de la 1.57.1 (hablaba de la clínica de otro módulo), o null. */
export function remedyUpgrade(it) {
  const key = remedyOf(it), desc = String(it?.system?.description?.value ?? "");
  if (!key || !/(clínica de Heridas Graves|Grievous Wounds clinic)/.test(desc)) return null;
  const { system } = remedyItemData(key);
  return { "system.description.value": system.description.value, "system.rarity": system.rarity };
}

/** Datos de objeto del remedio de una enfermedad. */
export function remedyItemData(disease, qty = 1) {
  const r = REMEDIES[disease];
  if (!r) return null;
  return {
    name: loc(`Remedy.${disease}.Name`),
    type: "consumable",
    img: r.img,
    system: {
      type: { value: r.type },
      rarity: remedyRarity(r),
      quantity: qty,
      weight: { value: 0.25, units: "lb" },
      price: coinOf(Math.round(priceGp(`ec_rem_${disease}`, r.price) * 100)),
      uses: { max: "1", spent: 0, autoDestroy: true, recovery: [] },
      description: {
        value: expCard({
          pills: [
            { text: L({ es: "Remedio herbal", en: "Herbal remedy" }), kind: "type", icon: "fa-solid fa-mortar-pestle" },
            rarityPill(remedyRarity(r)),
            { text: L({ es: "1 uso", en: "1 use" }), kind: "uses", icon: "fa-solid fa-bolt" }
          ],
          body: `<p>${loc(`Remedy.${disease}.Desc`)}</p>`,
          rule: `<strong>${L({ es: "Aplicación", en: "How to Use It" })}:</strong> ${loc("Remedy.Rule", { disease: loc(`Save.${disease}`) })}`
        })
      },
      // «Usar» desde la hoja: el módulo lo intercepta y lo aplica a la próxima salvación.
      activities: {
        [REMEDY_ACTIVITY_ID]: {
          _id: REMEDY_ACTIVITY_ID, type: "utility", name: "", sort: 0,
          activation: { type: "minute", value: 1, condition: "", override: false },
          consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }], scaling: { allowed: false, max: "" }, spellSlot: true },
          duration: { units: "inst", concentration: false, override: false },
          range: { units: "self", override: false },
          target: { template: { contiguous: false, units: "ft" }, affects: { choice: false, type: "self" }, override: false, prompt: false },
          roll: { formula: "", name: "", prompt: false, visible: false }
        }
      }
    },
    flags: { [MODULE_ID]: { remedy: disease } }
  };
}
