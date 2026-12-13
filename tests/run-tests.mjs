import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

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
    // 9 pociones + 9 remedios (1.16.0)
    ["expedicion-chult.objetos", { getIndex: async () => new Map(Array.from({ length: 18 }, (_, i) => [String(i), {}])) }]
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
assert.equal(Object.keys(EXPEDITION_POTIONS).length, 9);
for (const k of Object.keys(EXPEDITION_POTIONS)) {
  const item = potionItemData(k, 1);
  assert.equal(potionKeyOf(item), k);
}

const { brewOptionsFor, hasAlchemyTool, herbQty } = await import("../scripts/camp.mjs");
const basicActor = { items: [{ name: "Hierbas medicinales", system: { quantity: 1 } }], system: { tools: {} } };
assert.equal(herbQty(basicActor), 1);
assert.equal(hasAlchemyTool(basicActor), false);
assert.equal(brewOptionsFor(basicActor, { rules: DEFAULT_RULES }).length, 3);

const alchActor = {
  items: [{ name: "Hierbas medicinales", system: { quantity: 2 } }],
  system: { tools: { herb: { value: 1 } } }
};
assert.equal(herbQty(alchActor), 2);
assert.equal(hasAlchemyTool(alchActor), true);
assert.equal(brewOptionsFor(alchActor, { rules: DEFAULT_RULES }).length, 6);
assert.equal(brewOptionsFor(alchActor, { rules: { ...DEFAULT_RULES, extras: { ...DEFAULT_RULES.extras, campBrewTier2: false } } }).length, 3);

// 6. Nav preview
const { navPreviewInfo } = await import("../scripts/apps/panel.mjs");
const state = {
  inPlace: false,
  plan: { pace: "slow", navigatorId: "n1", roles: {} },
  weather: { sky: "clear", temp: "humid", fog: true },
  visitedHexes: ["45,63"]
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
game.modules.set("heridas-graves", { active: true, api: { getWounds: (a) => (a.id === "a2" ? [{ id: "w1" }, { id: "w2" }] : []) } });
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



// 3. Pruebas por separado (cada una monta sus propios simulacros de Foundry).
const { spawnSync } = await import("node:child_process");
for (const f of ["cache-hook.test.mjs", "pack-lock.test.mjs", "potions.test.mjs", "diseases.test.mjs", "diseases-care.test.mjs", "disease-hg.test.mjs", "disease-care-polish.test.mjs", "brew-remedies.test.mjs", "care-tools.test.mjs"]) {
  const r = spawnSync(process.execPath, [path.join(root, "tests", f)], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, `${f} falló:\n${r.stdout}${r.stderr}`);
}

console.log(`TESTS_OK (${esKeys.size} i18n keys, 9 potions, encounter-gen, cache hook, pack lock & potions from the sheet verified)`);
