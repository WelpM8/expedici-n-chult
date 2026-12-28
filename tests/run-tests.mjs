import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const es = JSON.parse(fs.readFileSync(path.join(root, "lang/es.json"), "utf8"));
const en = JSON.parse(fs.readFileSync(path.join(root, "lang/en.json"), "utf8"));
const getFlat = (obj, p) => p.split(".").reduce((o, k) => o?.[k], obj);

const flatten = (d, prefix = "") => {
  const out = new Set();
  for (const [k, v] of Object.entries(d)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") {
      for (const s of flatten(v, p)) out.add(s);
    } else out.add(p);
  }
  return out;
};

// 1. i18n parity
const esKeys = flatten(es), enKeys = flatten(en);
assert.equal(esKeys.size, enKeys.size, "ES/EN key count mismatch");
for (const k of esKeys) assert.ok(enKeys.has(k), `Missing EN key: ${k}`);

// 2. Foundry globals mock
globalThis.foundry = {
  utils: {
    escapeHTML: (s) => String(s ?? ""),
    deepClone: (o) => structuredClone(o),
    mergeObject: (a, b) => Object.assign({}, a, b),
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => {
      const ks = p.split(".");
      let cur = o;
      for (let i = 0; i < ks.length - 1; i++) cur = (cur[ks[i]] ??= {});
      cur[ks.at(-1)] = v;
    }
  },
  applications: { api: { ApplicationV2: class {}, DialogV2: { confirm: async () => false } } }
};
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.game = {
  user: { isGM: true },
  i18n: {
    localize: (k) => getFlat(es, k) ?? k,
    format: (k, d = {}) => String(getFlat(es, k) ?? k).replace(/\{(\w+)\}/g, (_, n) => d[n] ?? "")
  },
  modules: new Map([["expedicion-chult", { id: "expedicion-chult", version: "1.12.0", active: true }]]),
  settings: { settings: new Map(), get: () => ({}), set: async () => {} },
  packs: new Map([
    ["expedicion-chult.manual", { getIndex: async () => new Map([["1", {}]]) }],
    // de sobra para todo lo que genera el módulo (se compara con itemDocs)
    ["expedicion-chult.objetos", { getIndex: async () => new Map(Array.from({ length: 2000 }, (_, i) => [String(i), {}])) }]
  ]),
  actors: { find: () => null, get: () => null, filter: () => [] },
  tables: { get: () => null }
};

// 3. Rules & Official Patch
const { DEFAULT_RULES, OFFICIAL_PATCH } = await import("../scripts/data/rules.mjs");
for (const key of ["campBrew", "campBrewTier2", "navPreview", "expeditionPotions", "travelSpells", "enhanceAbility", "marchAssist"]) {
  assert.equal(DEFAULT_RULES.extras[key], true, `Expected ${key} enabled by default`);
  assert.equal(OFFICIAL_PATCH.extras[key], false, `Expected ${key} disabled in OFFICIAL_PATCH`);
}

// 4. DCs (navigation + brew tier 1 & tier 2)
const { computeDC } = await import("../scripts/dcs.mjs");
assert.equal(computeDC("brew", { zone: "jungle", rules: DEFAULT_RULES, meatgrinder: false, brewTier: 1 }).dc, 12);
assert.equal(computeDC("brew", { zone: "jungle", rules: DEFAULT_RULES, meatgrinder: false, brewTier: 2 }).dc, 15);
assert.equal(computeDC("brew", { zone: "jungle", rules: DEFAULT_RULES, meatgrinder: true, brewTier: 2 }).dc, 17);

// 5. Potions & Brew Options
const { EXPEDITION_POTIONS, potionItemData, potionKeyOf } = await import("../scripts/data/potions.mjs");
assert.equal(Object.keys(EXPEDITION_POTIONS).length, 18);
for (const k of Object.keys(EXPEDITION_POTIONS)) {
  const item = potionItemData(k, 1);
  assert.equal(potionKeyOf(item), k);
}

const { brewOptionsFor, hasAlchemyTool, herbQty } = await import("../scripts/camp.mjs");
const herbKit = { type: "tool", name: "Útiles de herborista", system: {} };
const basicActor = { items: [{ name: "Hierbas medicinales", system: { quantity: 1 } }, herbKit], system: { tools: {} } };
assert.equal(herbQty(basicActor), 1);
assert.equal(hasAlchemyTool(basicActor), false);
assert.equal(brewOptionsFor(basicActor, { rules: DEFAULT_RULES }).length, 6);
// Sin los útiles encima, o si ya hizo algo de día, no se puede preparar nada.
assert.equal(brewOptionsFor({ ...basicActor, items: [basicActor.items[0]] }, { rules: DEFAULT_RULES }).length, 0);
assert.equal(brewOptionsFor({ ...basicActor, id: "x" }, { rules: DEFAULT_RULES, state: { camp: { march: { x: { key: "hunt" } } } } }).length, 0);

const alchActor = {
  items: [{ name: "Hierbas medicinales", system: { quantity: 2 } }, herbKit],
  system: { tools: { herb: { value: 1 } } }
};
assert.equal(herbQty(alchActor), 2);
assert.equal(hasAlchemyTool(alchActor), true);
assert.equal(brewOptionsFor(alchActor, { rules: DEFAULT_RULES }).length, 12);
assert.equal(brewOptionsFor(alchActor, { rules: { ...DEFAULT_RULES, extras: { ...DEFAULT_RULES.extras, campBrewTier2: false } } }).length, 6);

// 6. Nav preview
const { navPreviewInfo } = await import("../scripts/apps/panel.mjs");
const state = {
  inPlace: false,
  plan: { pace: "slow", navigatorId: "n1", roles: {} },
  weather: { sky: "clear", temp: "humid", fog: true },
  visitedHexes: ["45,63"],
  ground: { key: "45,63", known: true }
};
const prev = navPreviewInfo(state, { zone: "jungle", key: "45,63" }, DEFAULT_RULES, false);
assert.equal(prev.dc, 14);
assert.equal(prev.revisitAdv, true);

// 7. Diagnostics & UI imports
await import("../scripts/apps/camp-app.mjs");
await import("../scripts/apps/march-app.mjs");
const { runDiagnostics } = await import("../scripts/diagnostics.mjs");
const diagRows = await runDiagnostics();
assert.equal(diagRows.find(r => r.id === "objetos").status, "ok");
// Un compendio de antes (sólo las 9 pociones) avisa para rehacerlo.
const objetosPack = game.packs.get("expedicion-chult.objetos");
const fullIndex = objetosPack.getIndex;
objetosPack.getIndex = async () => new Map(Array.from({ length: 9 }, (_, i) => [String(i), {}]));
assert.equal((await runDiagnostics()).find(r => r.id === "objetos").status, "warn");
objetosPack.getIndex = fullIndex;


// 8. Heridas Graves partyWoundSummary integration
const { partyWoundSummary } = await import("../scripts/camp.mjs");
const a1 = { id: "a1" }, a2 = { id: "a2" };
game.modules.set("heridas-graves", { active: true, api: { getWounds: (a) => ({ grievous: a.id === "a2" ? [{ id: "w1", name: "Laceración" }, { id: "w2", name: "Conmoción" }] : [], permanent: a.id === "a1" ? [{ id: "p" }] : [] }) } });
const ws = partyWoundSummary([a1, a2]);
assert.equal(ws.total, 2);
assert.equal(ws.firstPatient?.id, "a2");

// 9. Encounter generator & category classifier
const { encounterCategory, encounterCard, resultInfo } = await import("../scripts/encounters.mjs");
await import("../scripts/apps/encounter-gen.mjs");
assert.equal(encounterCategory({ name: "Alijo abandonado" }), "cache");
assert.equal(encounterCategory({ name: "Abandoned Cache" }), "cache");
assert.equal(encounterCategory({ name: "Chwinga" }), "exploration");
assert.equal(encounterCategory({ name: "Estatua de Ubtao" }), "exploration");
assert.equal(encounterCategory({ name: "Tiranosaurio" }), "battle");
const toaCacheRow = { name: "", description: "<p>@embed[JournalEntry.toaAppBRandomEnc.JournalEntryPage.yQOuZPU1fJFsHsU6 caption=false cite=false]</p>", documentUuid: null };
assert.equal(encounterCategory(toaCacheRow), "cache");
assert.equal(resultInfo(toaCacheRow).name, "Alijo abandonado");
assert.equal(resultInfo(toaCacheRow).uuid, "JournalEntry.toaAppBRandomEnc.JournalEntryPage.yQOuZPU1fJFsHsU6");
const toaChwingaRow = { name: "", description: "<p>@embed[JournalEntry.toaAppBRandomEnc.JournalEntryPage.Lpishpigkf8xj8Yi caption=false cite=false]</p>", documentUuid: null };
assert.equal(encounterCategory(toaChwingaRow), "exploration");
assert.equal(resultInfo(toaChwingaRow).name, "Chwinga");
const manualCardHtml = encounterCard({ slot: "morning", manual: true, zone: "jungle", draw: { name: "Tiranosaurio", total: 99, modifier: 0, cache: false } }, {});
assert.ok(manualCardHtml.includes("Generador manual") || manualCardHtml.includes("Manual generator"));

const statueCard = encounterCard({ slot: "morning", manual: true, zone: "jungle", draw: { name: "Estatua de Ubtao", total: 14, modifier: 0, cache: false } }, {});
assert.ok(statueCard.includes("toaStatueofUbtao"));
assert.ok(statueCard.includes("dmgTreasureDrops"));
const deadExpCard = encounterCard({ slot: "afternoon", manual: true, zone: "jungle", draw: { name: "Exploradores muertos", total: 12, modifier: 0, cache: false } }, {});
assert.ok(deadExpCard.includes("dmgRanEncDeadExp"));
const { ENCOUNTER_TABLES } = await import("../scripts/data/tables.mjs");
for (const [k, tbl] of Object.entries(ENCOUNTER_TABLES)) {
  const covered = new Set();
  for (const row of tbl.results) {
    for (let n = row.range[0]; n <= row.range[1]; n++) {
      assert.ok(!covered.has(n), `Overlap ${n} in ${k}`);
      covered.add(n);
    }
  }
  assert.equal(covered.size, 100, `Table ${k} must cover 1-100`);
}

const { rollSubtable } = await import("../scripts/encounters.mjs");
const subTables = await import("../scripts/data/subtables.mjs");
for (const [label, tbl, maxVal] of [
  ["EXPLORER_SITUATION", subTables.EXPLORER_SITUATION_TABLE, 6],
  ["DEAD_EXPLORERS", subTables.DEAD_EXPLORERS_TABLE, 20],
  ["STATUE_OF_UBTAO", subTables.STATUE_OF_UBTAO_TABLE, 4],
  ["RARE_PLANTS", subTables.RARE_PLANTS_TABLE, 6],
  ["TREASURE_DROPS", subTables.TREASURE_DROPS_TABLE, 100]
]) {
  const seen = new Set();
  for (const r of tbl.results) {
    for (let n = r.range[0]; n <= r.range[1]; n++) {
      assert.ok(!seen.has(n), `Overlap ${n} in ${label}`);
      seen.add(n);
    }
  }
  assert.equal(seen.size, maxVal, `${label} must cover 1-${maxVal}`);
}
const subExp = await rollSubtable("Exploradores");
assert.equal(subExp.kind, "explorers");
const subDead = await rollSubtable("Exploradores muertos");
assert.equal(subDead.kind, "deadExplorers");
assert.ok(subDead.treasure);
const subStatue = await rollSubtable("Estatua de Ubtao");
assert.equal(subStatue.kind, "statue");
const subPlants = await rollSubtable("Plantas raras");
assert.equal(subPlants.kind, "plants");
assert.ok(subPlants.qty >= 1);
const cardWithSub = encounterCard({ slot: "morning", manual: true, zone: "jungle", draw: { name: "Exploradores muertos", total: 12, modifier: 0, cache: false, subtable: subDead } }, {});
assert.ok(cardWithSub.includes("exp-subtable-result"));
const toaDeadRow = { name: "", description: "<p>Chult is strewn with the corpses... @UUID[Compendium.dnd-tomb-annihilation.tables.RollTable.dmgRanEncDeadExp]{Dead Explorers}</p>" };
assert.equal(resultInfo(toaDeadRow).name, "Exploradores muertos");
assert.equal(encounterCategory(toaDeadRow), "exploration");

const v14Doc = {
  name: "",
  description: "<p>@embed[JournalEntry.toaAppBRandomEnc.JournalEntryPage.yQOuZPU1fJFsHsU6 caption=false cite=false]</p>",
  documentUuid: null,
  get documentCollection() { throw new Error("documentCollection accessed!"); },
  get text() { throw new Error("text accessed!"); }
};
assert.equal(encounterCategory(v14Doc), "cache");
assert.equal(resultInfo(v14Doc).name, "Alijo abandonado");




// 10. Barrels & clean/dirty water containers
const { containerOf } = await import("../scripts/inventory.mjs");
assert.equal(containerOf({ name: "Barril", system: { identifier: "barrel" } })?.gallons, 40);
assert.equal(containerOf({ name: "Barrel", system: {} })?.gallons, 40);
assert.equal(containerOf({ name: "Barril de agua", system: {} })?.gallons, 40);
assert.equal(containerOf({ name: "Barril de pólvora", system: {} }), null);
assert.equal(containerOf({ name: "Oil Barrel", system: {} }), null);
assert.equal(containerOf({ name: "Odre", system: { identifier: "waterskin" } })?.gallons, 0.5);


const { applyTransfer, planReturn, waterCapacity } = await import("../scripts/inventory.mjs");
const { campMagic } = await import("../scripts/provisions.mjs");

// 10b. End-to-end barrel transfer (raw vs water), partial return & createWater storedInContainer
const partyFlags = { "expedicion-chult": { reserve: { water: 0, raw: 0, food: 0, feed: 0, repellent: 0, incense: 0, catchers: 0, canoes: 0 } } };
const barrelItem = {
  id: "b1", name: "Barril", system: { identifier: "barrel", quantity: 1 },
  getFlag: (m, k) => partyFlags[m]?.[k],
  setFlag: async (m, k, v) => { (partyFlags[m] ??= {})[k] = v; },
  update: async (u) => { for (const [k, v] of Object.entries(u)) if (k.startsWith("flags.")) (partyFlags[k.split(".")[1]] ??= {})[k.split(".")[2]] = v; }
};
const barrelActor = { id: "ba1", name: "Paco", items: Object.assign([barrelItem], { get: (id) => (id === "b1" ? barrelItem : null) }) };
const partyActor = {
  id: "party1", name: "Grupo",
  getFlag: (m, k) => partyFlags[m]?.[k],
  setFlag: async (m, k, v) => { (partyFlags[m] ??= {})[k] = v; },
  update: async () => {},
  system: { members: [{ actor: barrelActor }] }
};
game.users ??= { activeGM: game.user };
const origActorsGet = game.actors.get;
const origActorsFind = game.actors.find;
const origSettingsGet = game.settings.get;
game.actors.get = (id) => (id === "ba1" ? barrelActor : id === "party1" ? partyActor : origActorsGet(id));
game.actors.find = (fn) => (fn(partyActor) ? partyActor : origActorsFind(fn));
game.settings.get = (m, k) => (k === "primaryParty" ? { actor: partyActor } : origSettingsGet(m, k));

assert.equal(waterCapacity(), 40);
const resRaw = await applyTransfer([{ actorId: "ba1", itemId: "b1", kind: "water", waterKind: "raw", amount: 40, action: "empty" }]);
assert.equal(resRaw.totals.raw, 40);
assert.equal(partyFlags["expedicion-chult"].reserve.raw, 40);
assert.equal(partyFlags["expedicion-chult"].reserve.water, 0);

// Partial return: 25 gal water into a 40 gal emptied barrel
partyFlags["expedicion-chult"].reserve.water = 25;
barrelItem.getFlag = () => true;
const retPlan = planReturn();
assert.equal(retPlan.water.length, 1);
assert.equal(retPlan.water[0].gallons, 25);
assert.equal(retPlan.water[0].partial, true);
assert.equal(retPlan.leftWater, 0);

// campMagic skips water already storedInContainer (createWater -> barrel)
const cm = campMagic({ camp: { magic: [{ key: "createWater", water: 10, storedInContainer: "Barril" }, { key: "createWater", water: 10 }] } }, DEFAULT_RULES);
assert.equal(cm.water, 10);

game.actors.get = origActorsGet;
game.actors.find = origActorsFind;
game.settings.get = origSettingsGet;


// 2b. Regresiones v1.17.5 - v1.17.6 (VERSION, wearChanges v14, navigation DnD5e 6.x, day.mjs gmOnly)
const { VERSION } = await import("../scripts/constants.mjs");
const modJson = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));
assert.equal(VERSION, modJson.version, "constants.mjs VERSION coincide con module.json");

const { wearChanges } = await import("../scripts/feats.mjs");
globalThis.game.release = { generation: 14 };
const wc = wearChanges(5);
assert.ok(wc.every(c => typeof c.type === "string" && c.mode === undefined), "wearChanges usa type en Foundry v14");

const navSrc = fs.readFileSync(path.join(root, "scripts/navigation.mjs"), "utf8");
assert.ok(!navSrc.includes("bonuses?.check") && !navSrc.includes("bonuses?.abilities"), "navigation.mjs sin rutas obsoletas de DnD5e 5.x");

const daySrc = fs.readFileSync(path.join(root, "scripts/day.mjs"), "utf8");
assert.ok(/runCheck\(slot,\s*\{[^}]*gmOnly\s*=/.test(daySrc), "runCheck declara gmOnly en sus opciones");

// 2c. Regresiones v1.17.8 (PNJ exentos por defecto + overrides + actividad forageFeed)
const { needsProfile, setNeedOverride } = await import("../scripts/needs.mjs");
const npcFlags = {};
const npcMock = {
  id: "npc1", name: "Azaka", type: "npc",
  system: { details: { type: { value: "humanoid" } }, traits: {} },
  items: [],
  getFlag: (mod, k) => (mod === "expedicion-chult" ? npcFlags[k] : undefined),
  update: async (patch) => {
    for (const [k, v] of Object.entries(patch)) {
      if (k.startsWith("flags.expedicion-chult.needs.")) {
        const sub = k.split(".").pop();
        npcFlags.needs ??= {};
        npcFlags.needs[sub] = v;
      }
    }
  }
};
const npcDef = needsProfile(npcMock);
assert.equal(npcDef.food, false, "PNJ humanoide no pide comida por defecto");
assert.equal(npcDef.water, false, "PNJ humanoide no pide agua por defecto");
assert.equal(npcDef.diseaseImmune, true, "PNJ humanoide inmune a enfermedades por defecto");
assert.equal(npcDef.exhaustionImmune, true, "PNJ humanoide inmune a cansancio por defecto");
assert.equal(npcDef.heatAdapted, true, "PNJ humanoide adaptado al calor por defecto");
assert.equal(npcDef.acts, true, "PNJ humanoide puede participar en actividades");

await setNeedOverride(npcMock, "food", true);
await setNeedOverride(npcMock, "diseaseImmune", false);
const npcCustom = needsProfile(npcMock);
assert.equal(npcCustom.food, true, "DJ puede activar comida en PNJ");
assert.equal(npcCustom.diseaseImmune, false, "DJ puede quitar inmunidad a enfermedad en PNJ");

const beastMock = {
  id: "beast1", name: "Triceratops", type: "npc",
  system: { details: { type: { value: "beast" } }, traits: {} },
  items: [],
  getFlag: () => undefined
};
const beastDef = needsProfile(beastMock);
assert.equal(beastDef.food, true, "Bestia PNJ mantiene necesidad de comida (pienso)");
assert.equal(beastDef.water, true, "Bestia PNJ mantiene necesidad de agua");
assert.equal(beastDef.acts, false, "Bestia PNJ no hace actividades");
assert.equal(beastDef.diseaseImmune, true, "Bestia PNJ no gasta repelente ni enferma");

const { ACTIVITIES, MARCH_KEYS, campGains, gainsText } = await import("../scripts/camp.mjs");
const { ROLES, UNIQUE_ROLES } = await import("../scripts/day.mjs");
assert.ok(ACTIVITIES.forageFeed, "forageFeed existe en ACTIVITIES");
assert.ok(MARCH_KEYS.includes("forageFeed"), "forageFeed existe en MARCH_KEYS");
assert.ok(ROLES.includes("forageFeed") && UNIQUE_ROLES.includes("forageFeed"), "forageFeed existe en ROLES y UNIQUE_ROLES");
const gFeed = campGains({ camp: { results: { a: { key: "forageFeed", feed: 7 } }, march: { b: { key: "forageFeed", feed: 5 } } } });
assert.equal(gFeed.feed, 12, "campGains suma feed de campamento y marcha");
assert.ok(gainsText({ key: "forageFeed", feed: 7 }).includes("7"), "gainsText incluye feed");

const { AA, FTB, flashAPI, wetBlackpowderParty } = await import("../scripts/compat.mjs");
assert.equal(AA, "armas-ampliadas");
assert.equal(FTB, "flash-rolls-5e");
assert.equal(flashAPI(), null, "flashAPI devuelve null si flash-rolls-5e no está activo");

// Pruebas de nuevos efectos tácticos de clima y armadura en calor.
const clearNavDC = computeDC("nav", { zone: "jungle", weather: { sky: "clear", fog: false }, rules: DEFAULT_RULES });
const heavyNavDC = computeDC("nav", { zone: "jungle", weather: { sky: "heavy", fog: false }, rules: DEFAULT_RULES });
assert.equal(clearNavDC.dc, DEFAULT_RULES.zones.jungle.nav - 2, "Cielo despejado reduce CD de orientación en 2");
assert.equal(heavyNavDC.dc, DEFAULT_RULES.zones.jungle.nav + 2, "Lluvia intensa aumenta CD de orientación en 2");

const lightHuntDC = computeDC("hunt", { zone: "jungle", weather: { sky: "light", fog: false }, rules: DEFAULT_RULES });
const fogHuntDC = computeDC("hunt", { zone: "jungle", weather: { sky: "clear", fog: true }, rules: DEFAULT_RULES });
assert.equal(lightHuntDC.dc, DEFAULT_RULES.zones.jungle.hunt - 2, "Lluvia ligera reduce CD de caza en 2");
assert.equal(fogHuntDC.dc, DEFAULT_RULES.zones.jungle.hunt + 2, "Niebla aumenta CD de caza en 2");

const { saveSpec, heavyArmor, isHeavyArmorOnly } = await import("../scripts/saves.mjs");
const armoredPC = {
  id: "pcArmored", name: "Paladín", type: "character",
  system: { details: {}, traits: {}, attributes: { ac: { equippedArmor: { system: { type: { value: "heavy" } } } } } },
  items: [], getFlag: () => undefined
};
assert.equal(heavyArmor(armoredPC), true);
{
  // Armas Ampliadas: una armadura Transpirable no pide salvación por el calor; la ropa pesada, sí.
  const airy = (cat, flags = {}) => ({ getFlag: (_m, k) => flags[k], system: { attributes: { ac: { equippedArmor: { system: { type: { value: cat }, properties: new Set(["aaBreathable"]) } } } } } });
  assert.equal(heavyArmor(airy("medium")), false);
  assert.equal(isHeavyArmorOnly(airy("heavy")), false);
  assert.equal(heavyArmor(airy("medium", { heavyClothing: true })), true);
}
assert.equal(isHeavyArmorOnly(armoredPC), true);
const heatSpec = saveSpec("heat", armoredPC, { rules: DEFAULT_RULES });
assert.equal(heatSpec.dc, DEFAULT_RULES.saves.heat + 2, "Armadura pesada suma +2 a la CD de calor");
assert.equal(heatSpec.disadvantage, true, "Armadura pesada da desventaja en calor");

// Simulación de Armas Ampliadas (pólvora mojada) y Flash Token Bar rollComplete.
let wetCalls = 0;
globalThis.game.modules = new Map([[AA, { active: true }], [FTB, { active: true, api: { requestRoll: async () => ({}) } }]]);
globalThis.ArmasAmpliadas = { setWet: async (it, v) => { if (v) wetCalls++; return true; } };
const powderActor = { id: "gun1", items: [{ system: { properties: new Set(["aaBlackpowder"]) }, getFlag: () => false }] };
assert.equal(await wetBlackpowderParty([powderActor]), 1, "wetBlackpowderParty moja armas de pólvora");
assert.equal(wetCalls, 1);
delete globalThis.ArmasAmpliadas;
globalThis.game.modules = new Map();

// 3. Pruebas por separado (cada una monta sus propios simulacros de Foundry).
const { spawnSync } = await import("node:child_process");
for (const f of ["city.test.mjs", "prices.test.mjs", "burden.test.mjs", "transfer.test.mjs", "water-room.test.mjs", "my-weather.test.mjs", "inns.test.mjs", "rest-recovery.test.mjs", "guide-places.test.mjs", "inn-regulars.test.mjs", "gear-english.test.mjs", "volo-maps.test.mjs", "ambush.test.mjs", "module-load.test.mjs", "transformed.test.mjs", "ustedes.test.mjs", "shared-settings.test.mjs", "trail.test.mjs", "temper.test.mjs", "meatgrinder.test.mjs", "cast.test.mjs", "tarot.test.mjs", "gear-grime.test.mjs", "dice-themes.test.mjs", "settings-memory.test.mjs", "company.test.mjs", "encounter-names.test.mjs", "new-diseases.test.mjs", "preserve.test.mjs", "guide-paths.test.mjs", "guide-effects.test.mjs", "manual-facts.test.mjs", "herbs-shared.test.mjs", "guide-bond.test.mjs", "calendar-calendaria.test.mjs", "revision-15072.test.mjs", "disease-exhaustion.test.mjs", "weather-scenes.test.mjs", "ui-frame.test.mjs", "panel-frame.test.mjs", "march-camp-frame.test.mjs", "tool-windows-frame.test.mjs", "dialogs-frame.test.mjs", "chat-cards.test.mjs", "hud-card.test.mjs", "css-scope.test.mjs", "reserved-actions.test.mjs", "srd-tools.test.mjs", "cache-hook.test.mjs", "pack-lock.test.mjs", "potions.test.mjs", "diseases.test.mjs", "diseases-care.test.mjs", "disease-hg.test.mjs", "disease-care-polish.test.mjs", "brew-remedies.test.mjs", "care-tools.test.mjs", "boot-main.test.mjs", "test-day.test.mjs", "expedition-gear.test.mjs", "shared-herbalism.test.mjs", "shelter-dialog.test.mjs", "weather-history.test.mjs", "weather-events.test.mjs", "weather-day.test.mjs", "night-exhaustion.test.mjs", "save-flow.test.mjs", "camp-adjust.test.mjs", "journey.test.mjs", "full-days.test.mjs"]) {
  const r = spawnSync(process.execPath, [path.join(root, "tests", f)], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, `${f} falló:\n${r.stdout}${r.stderr}`);
}

console.log(`TESTS_OK (${esKeys.size} i18n keys, 18 potions, encounter-gen, cache hook, pack lock & potions from the sheet verified)`);
