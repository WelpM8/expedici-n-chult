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
const { encounterCategory, encounterCard } = await import("../scripts/encounters.mjs");
await import("../scripts/apps/encounter-gen.mjs");
assert.equal(encounterCategory({ name: "Alijo abandonado" }), "cache");
assert.equal(encounterCategory({ name: "Abandoned Cache" }), "cache");
assert.equal(encounterCategory({ name: "Chwinga" }), "exploration");
assert.equal(encounterCategory({ name: "Estatua de Ubtao" }), "exploration");
assert.equal(encounterCategory({ name: "Tiranosaurio" }), "battle");
const manualCardHtml = encounterCard({ slot: "morning", manual: true, zone: "jungle", draw: { name: "Tiranosaurio", total: 99, modifier: 0, cache: false } }, {});
assert.ok(manualCardHtml.includes("Generador manual") || manualCardHtml.includes("Manual generator"));

// 3. Pruebas por separado (cada una monta sus propios simulacros de Foundry).
const { spawnSync } = await import("node:child_process");
for (const f of ["cache-hook.test.mjs", "pack-lock.test.mjs", "potions.test.mjs", "diseases.test.mjs", "diseases-care.test.mjs", "disease-hg.test.mjs", "disease-care-polish.test.mjs", "brew-remedies.test.mjs", "care-tools.test.mjs"]) {
  const r = spawnSync(process.execPath, [path.join(root, "tests", f)], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, `${f} falló:\n${r.stdout}${r.stderr}`);
}

console.log(`TESTS_OK (${esKeys.size} i18n keys, 9 potions, encounter-gen, cache hook, pack lock & potions from the sheet verified)`);
