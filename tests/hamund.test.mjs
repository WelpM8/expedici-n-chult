import assert from "node:assert/strict";

globalThis.game ??= {
  settings: { get: () => undefined, set: async () => {} },
  modules: new Map(),
  actors: { get: () => null, find: () => null },
  i18n: { localize: k => k, format: k => k, lang: "es" }
};
globalThis.foundry ??= { utils: { mergeObject: (a, b) => ({ ...a, ...b }), deepClone: x => structuredClone(x) } };

const { HAMUND_HERBS, HAMUND_TABLES, HERB_ACTIVITY_ID, HERB_BIOMES, herbItemData, zoneToHerbBiomes } = await import("../scripts/data/hamund-herbs.mjs");
const { hamundExtraDocs } = await import("../scripts/data/hamund-extras.mjs");
const { evalDiceFormula, herbsFromForage, rollBiomeHerb, tinctureCost, toxicityDC } = await import("../scripts/hamund.mjs");
const { CACHE_TABLE, LOOT_EXTRA } = await import("../scripts/data/tables.mjs");

// 1. 168 hierbas únicas en 8 biomas (6 comunes + 15 raras cada uno)
assert.equal(HAMUND_HERBS.length, 247);
assert.equal(new Set(HAMUND_HERBS.map(h => h.id)).size, 247);
for (const b of HERB_BIOMES) {
  assert.ok(HAMUND_TABLES[b].common.length >= 6, `Bioma ${b} comunes`);
  assert.ok(HAMUND_TABLES[b].rare.length >= 15, `Bioma ${b} raras`);
}

// 2. Constructor de ítem y tintura válido para dnd5e 6.1+
const item = herbItemData("hagsHair", 2);
assert.equal(item.type, "consumable");
assert.equal(item.system.quantity, 2);
assert.ok(item.system.activities[HERB_ACTIVITY_ID]);
assert.equal(HERB_ACTIVITY_ID.length, 16);

const tinc = herbItemData("hagsHair", 1, { tincture: true });
assert.equal(tinc.system.type.value, "potion");
assert.equal(tinc.system.price.value, 20);

// 3. Forrajeo y dados
assert.equal(herbsFromForage(15, "forest").length, 0);
assert.equal(herbsFromForage(16, "forest").length, 1);
assert.equal(herbsFromForage(16, "forest")[0].rarity, "common");
assert.equal(herbsFromForage(21, "swamp").length, 2);
assert.equal(herbsFromForage(21, "swamp")[1].rarity, "rare");
assert.equal(evalDiceFormula("1d8+4", { max: true }), 12);
assert.ok(rollBiomeHerb("mountain", "rare", () => 0.5));
assert.deepEqual(zoneToHerbBiomes("jungle"), ["forest", "swamp"]);

// 4. Toxicidad y coste de tintura
assert.equal(toxicityDC(1), 15);
assert.equal(toxicityDC(2), 20);
assert.equal(tinctureCost("hagsHair"), 20);
assert.equal(tinctureCost("hagsHair", { mona: true }), 24);

// 5. Extras y compendio de objetos
const extras = hamundExtraDocs();
assert.equal(extras.length, 6);
for (const d of extras) assert.equal(d._id.length, 16);
const { itemDocs } = await import("../scripts/items-pack.mjs");
const packDocs = itemDocs();
assert.equal(packDocs.length, 533);
assert.equal(new Set(packDocs.map(d => d._id)).size, packDocs.length);

// 6. Alijos y botín contienen hierbas de Hamund
assert.ok(CACHE_TABLE.results.some(r => r.give.some(g => g.source === "hamund")));
assert.ok(LOOT_EXTRA.results.some(r => r.give.some(g => g.source === "hamund")));

console.log("HAMUND_TESTS_OK");

// Cobertura 168/168 de descripciones completas, iconos botánicos, actividad de salvación y tienda de Harry
const { HAMUND_DESCRIPTIONS } = await import("../scripts/data/hamund-descriptions.mjs");
const { harryPrice } = await import("../scripts/hamund.mjs");
assert.equal(Object.keys(HAMUND_DESCRIPTIONS).length, 247);
for (const h of HAMUND_HERBS) {
  const full = HAMUND_DESCRIPTIONS[h.id];
  assert.ok(full?.lore && full?.effect, `Falta texto completo en ${h.id}`);
  const item = herbItemData(h.id);
  assert.ok(item.system.description.value.includes(full.lore.slice(0, 24)), `Descripción no incluida en ${h.id}`);
}
const pine = herbItemData("pineconeOfCold");
assert.equal(pine.system.activities[HERB_ACTIVITY_ID].type, "save");
assert.equal(harryPrice("everfrostRoot", { discount: false }), 1000);
assert.equal(harryPrice("everfrostRoot", { discount: true }), 800);
console.log("HAMUND_POLISH_OK");

// Apilado automático en giveHamundHerb para hierbas sin cargas aleatorias
const { giveHamundHerb } = await import("../scripts/hamund.mjs");
let updatedQty = 0;
const fakeItems = [{
  flags: { "expedicion-chult": { hamundHerb: "nofallLeaves", tincture: false } },
  system: { quantity: 1 },
  update: async (u) => { updatedQty = u["system.quantity"]; }
}];
const fakeActor = { items: fakeItems, createEmbeddedDocuments: async () => [] };
await giveHamundHerb(fakeActor, "nofallLeaves", 2);
assert.equal(updatedQty, 3, "Debe apilar hierbas sin cargas");
console.log("HAMUND_STACK_OK");

// Active Effects automáticos + Midi-QOL / AC5e / Nik's
const { HERB_EFFECT_SPECS, buildHerbEffectData, hamundRollState } = await import("../scripts/data/hamund-effects.mjs");
const { useHamundHerb } = await import("../scripts/hamund.mjs");

assert.ok(Object.keys(HERB_EFFECT_SPECS).length >= 34);
const fakeChar = {
  uuid: "Actor.1",
  system: { attributes: { ac: { value: 12 }, movement: { walk: 30 }, hp: { tempmax: 0 } }, details: { level: 5 } },
  effects: [],
  flags: {},
  getFlag(ns, k) { return this.flags?.[ns]?.[k]; },
  async setFlag(ns, k, v) { (this.flags[ns] ??= {})[k] = v; },
  async unsetFlag(ns, k) { if (this.flags[ns]) delete this.flags[ns][k]; },
  async createEmbeddedDocuments(_t, docs) { for (const d of docs) this.effects.push({ ...d, id: "ef_" + (this.effects.length + 1) }); return this.effects; },
  async deleteEmbeddedDocuments(_t, ids) { this.effects = this.effects.filter(e => !ids.includes(e.id)); }
};

const efIron = buildHerbEffectData(fakeChar, HAMUND_HERBS.find(h => h.id === "ironleafThicket"));
assert.equal(efIron.type, "base");
assert.ok(efIron.changes.some(c => c.key === "system.attributes.ac.bonus" && c.value === "2"));

const efMint = buildHerbEffectData(fakeChar, HAMUND_HERBS.find(h => h.id === "mordenkainensMint"));
assert.ok(efMint.changes.some(c => c.key === "system.attributes.concentration.roll.mode" && c.value === "1"));
await fakeChar.createEmbeddedDocuments("ActiveEffect", [efMint]);
assert.equal(hamundRollState(fakeChar, "concentration").adv, true);

const fakeHerbItem = {
  id: "it1",
  flags: { "expedicion-chult": { hamundHerb: "winterlightBloom", tincture: false } },
  system: { uses: { spent: 0, max: 1 }, quantity: 1 },
  async update() {},
  async delete() {}
};
const useRes = await useHamundHerb(fakeChar, fakeHerbItem);
assert.equal(useRes.ok, true);
assert.equal(useRes.effectApplied, true);
assert.equal(fakeChar.effects.length, 1);
assert.equal(fakeChar.effects[0].flags["expedicion-chult"].hamundEffect, "winterlightBloom");
console.log("HAMUND_AE_OK");

// Cargas máximas en compendio, handleSheetHerbUse (toxicidad desde hoja) y clearActiveHerb
const thaw = herbItemData("thawBud");
assert.equal(thaw.system.uses.max, "6");
const { handleSheetHerbUse, clearActiveHerb } = await import("../scripts/hamund.mjs");
const sheetRes = await handleSheetHerbUse(fakeChar, { flags: { "expedicion-chult": { hamundHerb: "ironleafThicket", tincture: false } } }, { rollConSave: async () => 5 });
assert.equal(sheetRes.poisoned, true);
assert.equal(fakeChar.effects.length, 0);
await clearActiveHerb(fakeChar);
assert.equal(fakeChar.getFlag("expedicion-chult", "hamundActive"), undefined);
console.log("HAMUND_POLISH_2_OK");

const { herbStatus } = await import("../scripts/hamund.mjs");
const hs = herbStatus(fakeChar);
assert.equal(hs.active, null);
assert.ok(hs.nextDC >= 15);
console.log("HAMUND_STATUS_OK");

const { UPDATE_NOTES } = await import("../scripts/update-notes.mjs");
const { VERSION } = await import("../scripts/constants.mjs");
for (const v of ["1.20.1", "1.20.2", "1.20.3", "1.20.4", "1.20.5", "1.20.6", VERSION]) {
  assert.ok(Array.isArray(UPDATE_NOTES[v]) && UPDATE_NOTES[v].length > 0, `Missing UPDATE_NOTES for ${v}`);
}
console.log("HAMUND_UPDATES_OK");

const {
  HERBAL_MEDICINE_ITEMS,
  hasCodex,
  hasApothecary,
  apothecaryDC,
  giveMedicinalHerbs,
  forageMedicinalHerbs,
  makePoultice,
  craftHerbalMedicine,
  useHerbalMedicine,
  medicinalHerbsQty
} = await import("../scripts/hamund.mjs");
assert.equal(HERBAL_MEDICINE_ITEMS.length, 34);
assert.equal(itemDocs().length, 533);

const apothActor = {
  id: "a2",
  uuid: "Actor.2",
  system: {
    attributes: { prof: 3, ac: { value: 12 }, movement: { walk: 30 }, senses: {} },
    abilities: { int: { value: 16, mod: 3 }, wis: { value: 14, mod: 2 } },
    currency: { gp: 200 }
  },
  items: [
    { id: "c1", name: "Códice de Medicina Herbal", flags: { "expedicion-chult": { herbalMedExtra: "codex" } } }
  ],
  effects: [],
  flags: {},
  async update(patch) {
    if ("system.currency.gp" in patch) this.system.currency.gp = patch["system.currency.gp"];
  },
  async createEmbeddedDocuments(_t, docs) {
    const out = [];
    for (const d of docs) {
      if (_t === "Item") {
        const it = {
          ...d,
          id: "it_" + (this.items.length + 1),
          async update(p) {
            if ("system.quantity" in p) this.system.quantity = p["system.quantity"];
            if ("system.uses.spent" in p) this.system.uses.spent = p["system.uses.spent"];
          },
          async delete() {
            apothActor.items = apothActor.items.filter(x => x.id !== this.id);
          }
        };
        this.items.push(it);
        out.push(it);
      } else {
        const ef = { ...d, id: "ef_" + (this.effects.length + 1) };
        this.effects.push(ef);
        out.push(ef);
      }
    }
    return out;
  },
  async deleteEmbeddedDocuments(_t, ids) {
    this.effects = this.effects.filter(e => !ids.includes(e.id));
  }
};

assert.equal(hasCodex(apothActor), true);
assert.equal(hasApothecary(apothActor), true);
assert.equal(apothecaryDC(apothActor), 14);
const foragedLbs = await forageMedicinalHerbs(apothActor, { rand: () => 0.5 }); // 4 + 2 = 6 lb
assert.equal(foragedLbs, 6);
assert.equal(medicinalHerbsQty(apothActor), 0, "recién forrajeadas, aún no se sabe qué son");
assert.equal((await makePoultice(apothActor)).ok, false);
apothActor.items.find(i => i.system?.identified === false).system.identified = true;
assert.equal(medicinalHerbsQty(apothActor), 6);
const poult = await makePoultice(apothActor);
assert.equal(poult.ok, true);
assert.equal(medicinalHerbsQty(apothActor), 5);

const craftRes = await craftHerbalMedicine(apothActor, "hmSneezingPowder", { batch: true, useCodex: true });
assert.equal(craftRes.ok, true);
assert.equal(craftRes.qty, 2);
assert.equal(craftRes.cost, 50); // 50 * 0.5 * 2 = 50 gp
const craftedItem = apothActor.items.find(i => i.flags?.["expedicion-chult"]?.herbalMed === "hmSneezingPowder");
assert.equal(craftedItem.system.activities.expHmSave0000001.save.dc.formula, "14");

await giveMedicinalHerbs(apothActor, 5);
const craftStyp = await craftHerbalMedicine(apothActor, "hmTrollStyptic", { useHerbs: true });
assert.equal(craftStyp.ok, true);
const stypItem = apothActor.items.find(i => i.flags?.["expedicion-chult"]?.herbalMed === "hmTrollStyptic");
const useStyp = await useHerbalMedicine(apothActor, stypItem);
assert.equal(useStyp.ok, true);
assert.equal(useStyp.effectApplied, true);
assert.ok(apothActor.effects[0].changes.some(c => c.key === "flags.midi-qol.OverTime"));
console.log("HERBAL_MEDICINE_OK");

// Toxicidad compartida, adicción, recuperación en descanso largo y +1 agotamiento al caducar
const { handleEffectEnded, resetHamundLongRest } = await import("../scripts/hamund.mjs");
const toxActor = {
  id: "a3",
  uuid: "Actor.3",
  system: {
    attributes: { prof: 2, exhaustion: 0, hp: { tempmax: 0 }, ac: { value: 12 }, movement: { walk: 30 }, senses: {} },
    abilities: { int: { value: 10, mod: 0 }, wis: { value: 10, mod: 0 } },
    details: { level: 5 }
  },
  items: [],
  effects: [],
  flags: {},
  statuses: new Set(),
  getFlag(ns, k) { return this.flags?.[ns]?.[k]; },
  async setFlag(ns, k, v) { (this.flags[ns] ??= {})[k] = v; },
  async unsetFlag(ns, k) { if (this.flags[ns]) delete this.flags[ns][k]; },
  async update(patch) {
    if ("system.attributes.exhaustion" in patch) this.system.attributes.exhaustion = patch["system.attributes.exhaustion"];
  },
  async toggleStatusEffect(st, { active }) {
    if (active) this.statuses.add(st); else this.statuses.delete(st);
  },
  async createEmbeddedDocuments(_t, docs) {
    const out = [];
    for (const d of docs) {
      const ef = { ...d, id: "ef_" + (this.effects.length + 1) };
      this.effects.push(ef);
      out.push(ef);
    }
    return out;
  },
  async deleteEmbeddedDocuments(_t, ids) {
    this.effects = this.effects.filter(e => !ids.includes(e.id));
  }
};

const flayItem = { id: "fl1", flags: { "expedicion-chult": { herbalMed: "hmFlayleaf" } }, system: { uses: { max: 10, spent: 0 }, quantity: 1 }, async update() {}, async delete() {} };
const flRes = await useHerbalMedicine(toxActor, flayItem, { rollConSave: async () => 5 });
assert.equal(flRes.ok, true);
assert.equal(flRes.addicted, true);
assert.equal(herbStatus(toxActor).addictions.length, 1);

// Al caducar el ActiveEffect de Flayleaf, suma +1 agotamiento
const flEff = toxActor.effects.find(e => e.flags["expedicion-chult"]?.hmExhaustOnEnd === 1);
await handleEffectEnded(toxActor, flEff);
assert.equal(toxActor.system.attributes.exhaustion, 1);

// Descanso largo cura adicción al superar CON CD 11 y resetea toxicidad
await resetHamundLongRest(toxActor, { rollConSave: async () => 15 });
assert.equal(herbStatus(toxActor).addictions.length, 0);
assert.equal(herbStatus(toxActor).used, 0);

// Estíptico de trol aplica envenenado si falla CON CD 15
const stypFailItem = { id: "st2", flags: { "expedicion-chult": { herbalMed: "hmTrollStyptic" } }, system: { uses: { max: 1, spent: 0 }, quantity: 1 }, async update() {}, async delete() {} };
const stRes = await useHerbalMedicine(toxActor, stypFailItem, { rollConSave: async () => 8 });
assert.equal(stRes.hmPoisoned, true);
assert.equal(toxActor.statuses.has("poisoned"), true);

// Toxicidad compartida: usar hmAmbrosia con otra sustancia activa evalúa toxicidad de Hamund
await toxActor.setFlag("expedicion-chult", "hamundActive", { id: "winterlightBloom", name: "Flor luzinvernal" });
const ambItem = { id: "am1", flags: { "expedicion-chult": { herbalMed: "hmAmbrosia" } }, system: { uses: { max: 1, spent: 0 }, quantity: 1 }, async update() {}, async delete() {} };
const ambRes = await useHerbalMedicine(toxActor, ambItem, { rollConSave: async () => 5 });
assert.equal(ambRes.poisoned, true);
console.log("HM_TOXICITY_ADAPT_OK");

const { wildHerbalMedForage, giveWildHerbalMed } = await import("../scripts/hamund.mjs");
assert.equal(wildHerbalMedForage(15, "forest", () => 0.1), null);
const wildFound = wildHerbalMedForage(18, "forest", () => 0.1);
assert.ok(wildFound && wildFound.wildBiomes.includes("forest"));
await giveWildHerbalMed(apothActor, wildFound.id, 1);
assert.ok(apothActor.items.some(i => i.flags?.["expedicion-chult"]?.herbalMed === wildFound.id));
console.log("HM_WILD_FORAGE_OK");

assert.equal(toxicityDC(1, { meatgrinder: true }), 17);
console.log("HM_MEATGRINDER_OK");

// Switch independiente hamundMeatgrinder + fix de pestañas switchTab
import fs from "node:fs";
const appSrc = fs.readFileSync("scripts/apps/hamund-app.mjs", "utf8");
assert.ok(!appSrc.includes('data-action="tab"'), "No debe usar data-action='tab' reservado por ApplicationV2");
assert.ok(appSrc.includes('data-action="switchTab"'), "Usa switchTab para cambiar de pestaña");
const { isHamundMeatgrinder } = await import("../scripts/settings.mjs");
assert.equal(typeof isHamundMeatgrinder, "function");
console.log("HM_SWITCH_AND_TABS_OK");

// Medica Plantarum (v1.0)
const mp = await import("../scripts/medica-plantarum.mjs");
assert.equal(mp.MP_BIOMES.length, 10, "10 biomas en Medica Plantarum");
assert.equal(mp.MP_STANDARD_IDS.length, 5, "5 recetas estándar");
assert.ok(mp.MP_RECIPES.length >= 39, "Al menos 39 recetas");
assert.ok(mp.MP_INGREDIENTS.length >= 90, "Al menos 90 ingredientes");

const thNorm = mp.mpForageThresholds({ meatgrinder: false });
const thMg = mp.mpForageThresholds({ meatgrinder: true });
assert.equal(thNorm.common, 5);
assert.equal(thMg.common, 7);
assert.equal(thMg.uncommon, 13);
assert.equal(thMg.rare, 20);
assert.equal(mp.mpForageCandidates("tropicalForest", 6, { meatgrinder: true }).length, 0);
assert.ok(mp.mpForageCandidates("tropicalForest", 7, { meatgrinder: true }).length > 0);

// Cuaderno + sustitución de Kudzu en Poción de trepar + elaboración
const mpActor = {
  flags: { "expedicion-chult": {} },
  items: [
    { id: "i1", name: "Kudzu", system: { quantity: 2 }, flags: { "expedicion-chult": { mpIngredient: "kudzu" } }, update: async function(d) { this.system.quantity = d["system.quantity"]; }, delete: async function() { this.deleted = true; } }
  ],
  getFlag(m, k) { return this.flags?.[m]?.[k]; },
  async setFlag(m, k, v) { this.flags[m][k] = v; },
  async createEmbeddedDocuments(_t, docs) { return docs; }
};
const nb0 = mp.mpNotebook(mpActor);
assert.equal(nb0.count, 5);
const craftClimb = await mp.mpCraftPotion(mpActor, "mpClimbing");
assert.equal(craftClimb.ok, true, "2× Kudzu sustituyen vid y pasiflora en Poción de trepar");
assert.equal(mpActor.items[0].deleted, true, "Consume los 2 Kudzu");
console.log("MEDICA_PLANTARUM_OK");

// Medica Plantarum activities, effects y descripciones
const { mpIngredientItemData, mpPotionItemData } = await import("../scripts/data/medica-plantarum.mjs");
const healPot = mpPotionItemData("mpHealingBasic");
assert.equal(healPot.system.activities.expMpHeal0000001.type, "heal");
assert.equal(healPot.system.activities.expMpHeal0000001.healing.number, 2);
const firePotMg = mpPotionItemData("mpFireBreath", 1, { meatgrinder: true });
assert.equal(firePotMg.system.activities.expMpSave0000001.save.dc.formula, "15");
const luckyPot = mpPotionItemData("mpLuckyCat");
assert.equal(luckyPot.effects.length, 1);
assert.equal(luckyPot.effects[0].changes.length, 6);
const ingItem = mpIngredientItemData("carolinaReaper");
assert.ok(ingItem.system.description.value.includes("Selva tropical"));
assert.ok(ingItem.system.description.value.includes("Fuego"));
console.log("MP_ITEMS_ACTIVITIES_OK");

// Compatibilidad Foundry v14 + dnd5e 6.1.1 + Midi-QOL + AC5e
const climbPot = mpPotionItemData("mpClimbing");
assert.equal(climbPot.effects[0].changes[0].key, "system.attributes.movement.speeds.climb");
assert.equal(climbPot.effects[0].changes[0].type, "upgrade");
const acadPot = mpPotionItemData("mpAcademicPursuit");
assert.ok(acadPot.effects[0].changes.some(c => c.key.includes("midi-qol")));
assert.ok(acadPot.effects[0].changes.some(c => c.key === "system.abilities.int.check.roll.mode" && c.value === "1"));
assert.equal(luckyPot.effects[0].flags["expedicion-chult"].hmLuckyCatOnEnd, true);
console.log("MP_COMPAT_V14_MIDI_AC5E_OK");

// Deformulación
const potActor = {
  flags: { "expedicion-chult": {} },
  items: [
    { id: "alc", name: "Suministros de alquimista", type: "tool", system: { type: { value: "art" } } },
    { id: "pot", name: "Poción de vuelo", system: { quantity: 1 }, delete: async function() { this.deleted = true; } }
  ],
  getFlag(m, k) { return this.flags?.[m]?.[k]; },
  async setFlag(m, k, v) { this.flags[m][k] = v; }
};
const defRes = await mp.mpDeformulate(potActor, "pot", "mpFlying");
assert.equal(defRes.ok, true);
assert.equal(potActor.items[1].deleted, true);
assert.ok(mp.mpNotebook(potActor).knownSet.has("mpFlying"));
console.log("MP_DEFORMULATE_OK");

// Puente de catálogo para Armas Ampliadas
const bridge = await import("../scripts/aa-bridge.mjs");
const cat = bridge.chultCatalogEntries();
assert.equal(cat.length, 499);
const ids = new Set(cat.map(x => x.id));
assert.equal(ids.size, 499);
const builtHerb = bridge.buildChultCatalogItem(cat.find(x => x.chultKind === "herb").id);
assert.equal(builtHerb.type, "consumable");
const builtPot = bridge.buildChultCatalogItem(cat.find(x => x.chultKind === "mpPotion").id, 1, { meatgrinder: true });
assert.equal(builtPot.type, "consumable");
const builtIng = bridge.buildChultCatalogItem(cat.find(x => x.chultKind === "mpIngredient").id, 2);
assert.equal(builtIng.system.quantity, 2);
console.log("AA_BRIDGE_OK");

// Compendio organizado por carpetas/zonas y herramientas tipadas
const packMod = await import("../scripts/items-pack.mjs");
const folders = packMod.itemFolders();
const docs = packMod.itemDocs();
assert.equal(folders.length, 22);
const folderIds = new Set(folders.map(f => f._id));
assert.equal(folderIds.size, 22);
assert.equal(docs.length, 533);
const docIds = new Set(docs.map(d => d._id));
assert.equal(docIds.size, 533);
assert.ok(docs.every(d => folderIds.has(d.folder)));
for (const f of folders) {
  const count = docs.filter(d => d.folder === f._id).length;
  assert.ok(count > 0, `Carpeta vacía en compendio objetos: ${f.name}`);
}
const herbTool = docs.find(d => d._id === "expToolHerbal001");
const alcTool = docs.find(d => d._id === "expToolAlchem001");
assert.equal(herbTool?.type, "tool");
assert.equal(herbTool?.system?.type?.value, "herb");
assert.equal(alcTool?.type, "tool");
assert.equal(alcTool?.system?.type?.value, "art");
console.log("ITEMS_PACK_FOLDERS_OK");
