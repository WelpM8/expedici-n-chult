/**
 * 1.16.0: remedios para las enfermedades del libro y preparar remedios en el campamento sin Heridas Graves.
 * Uso: node tests/brew-remedies.test.mjs
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function mergeObject(a, b) { const out = a ?? {}; for (const [k, v] of Object.entries(b ?? {})) out[k] = isObj(v) && isObj(out[k]) ? mergeObject(out[k], v) : structuredClone(v); return out; }
const setProperty = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
const getProperty = (o, k) => k.split(".").reduce((x, p) => x?.[p], o);

globalThis.Roll = class { constructor(f) { this.formula = f; } async evaluate() { this.total = 3; return this; } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.CONST = { ACTIVE_EFFECT_MODES: { OVERRIDE: 5, ADD: 2 } };
const posted = [];
globalThis.ChatMessage = { create: async (d) => { const m = { id: `m${posted.length + 1}`, ...d }; m.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(m, k, v); }; m.setFlag = async (mod, k, v) => { m.flags ??= {}; m.flags[mod] ??= {}; setProperty(m.flags[mod], k, v); }; posted.push(m); return m; }, getSpeaker: () => ({}) };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 18), debounce: (f) => f },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } } };
globalThis.CONFIG = { DND5E: {} };
globalThis.ui = { notifications: { warn() {}, info() {} } };
const settings = new Map([["expedicion-chult.state", {}], ["dnd-tomb-annihilation.day", 10], ["expedicion-chult.preset", "custom"], ["expedicion-chult.meatgrinder", false], ["expedicion-chult.featsAuto", true]]);
globalThis.game = {
  user: { id: "gm", isGM: true, isActiveGM: true, targets: new Set() }, users: { activeGM: null, filter: (f) => [game.user].filter(f) },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d ?? {})}`, has: () => true },
  modules: { get: () => null }, scenes: { get: () => null }, messages: { get: () => null },
  settings: { get: (m, k) => { const key = `${m}.${k}`; if (!settings.has(key)) throw new Error(`sin ajuste ${key}`); return m === "dnd5e" ? settings.get(key) : structuredClone(settings.get(key)); },
    set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
game.users.activeGM = game.user;

function mkActor(id) {
  const a = { id, name: id, type: "character", flags: {}, system: { attributes: { exhaustion: 0, hp: { value: 10, max: 30 } }, skills: { med: { total: 5 } } }, effects: [], isOwner: true };
  a.getFlag = (m, k) => getProperty(a.flags?.[m] ?? {}, k);
  a.setFlag = async (m, k, v) => { a.flags[m] ??= {}; setProperty(a.flags[m], k, v); };
  a.unsetFlag = async (m, k) => { const p = k.split("."); const o = p.slice(0, -1).reduce((x, q) => x?.[q], a.flags[m] ?? {}); if (o) delete o[p.at(-1)]; };
  a.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(a, k, v); };
  a.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const e = { id: foundry.utils.randomID(), disabled: false, ...structuredClone(d) }; a.effects.push(e); return e; });
  a.updateEmbeddedDocuments = async (_t, ups) => ups.map(u => { const e = a.effects.find(x => x.id === u._id); for (const [k, v] of Object.entries(u)) if (k !== "_id") setProperty(e, k, v); return e; });
  a.deleteEmbeddedDocuments = async (_t, ids) => { for (const id of ids) a.effects.splice(a.effects.findIndex(e => e.id === id), 1); };
  return a;
}
const party = ["ana", "beto", "caro"].map(mkActor);
const [ana, beto, caro] = party;
caro.items = [{ id: "herbkit", name: "Kit de herborista", type: "tool", system: { type: { baseItem: "herb" }, proficient: 1, quantity: 1 } }];
settings.set("dnd5e.primaryParty", { actor: { system: { members: party.map(actor => ({ actor })) } } });
game.actors = { get: (id) => party.find(a => a.id === id), contents: party };
const { DEFAULT_RULES } = await imp("data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));


// Heridas Graves de mentira: sólo lo que usa el puente (registro de proveedores e historial).
const hgLogged = [];
let _provider = null;
const hgModule = { active: true, api: { afflictions: {
  register: (p) => { _provider = p; return p.id; },
  log: async (actor, text, opts) => { hgLogged.push({ actor: actor.id, text, tone: opts?.tone }); }
}, openClinic: (o) => { hgOpened.push(o); } } };
const hgOpened = [];
const withHG = (on) => { game.modules.get = (id) => (on && id === "heridas-graves" ? hgModule : null); };



const D = await imp("diseases.mjs");
const C = await imp("disease-care.mjs");
const S = await imp("saves.mjs");
const camp = await imp("camp.mjs");
const { REMEDIES, remedyItemData } = await imp("data/remedies.mjs");
C.initDiseaseCare();
const MOD = "expedicion-chult";
const rules = structuredClone(DEFAULT_RULES);
const ctx = { zone: "jungle", pace: "normal", travelled: true, weather: {}, rules };
for (const a of party) { a.items = []; a.testUserPermission = () => true; a.createEmbeddedDocuments = (old => async (type, docs) => {
  if (type !== "Item") return old(type, docs);
  return docs.map(d => { const it = { id: `it${a.items.length}`, actor: a, ...structuredClone(d) }; it.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(it, k, v); }; a.items.push(it); return it; });
})(a.createEmbeddedDocuments); }

// 1. Remedios para las tres enfermedades del libro (nueve en total).
for (const k of ["shivering", "leeches", "mist"]) {
  assert.ok(REMEDIES[k], k);
  const data = remedyItemData(k);
  assert.equal(data.flags[MOD].remedy, k);
  assert.ok(data.name.includes(`Remedy.${k}.Name`));
}
assert.equal(Object.keys(REMEDIES).length, 20);

// 2. Su +1d4 llega a la salvación de cada mañana de esas enfermedades.
await D.applyDisease(ana, "shivering");
await D.applyDisease(beto, "leeches", { exhaustion: false });
const salve = { id: "x", name: "Tónico", actor: ana, flags: { [MOD]: { remedy: "shivering" } }, system: { quantity: 1 }, update: async () => {}, delete: async () => {} };
await C.takeRemedy(salve);
assert.equal(S.saveSpec("shiveringCure", ana, { rules }).remedy, true);
assert.equal(S.saveSpec("leechesCure", beto, { rules }).remedy, false);
await D.resolveDiseaseSave(ana, "shiveringCure", false, { total: 5, dc: 10 });
assert.equal(!!ana.getFlag(MOD, "remedy.shivering"), false, "la salvación lo gasta");

// 3. Sin Heridas Graves, «Preparar pociones» ofrece el remedio de cada enfermedad que hay en el grupo.
withHG(false);
caro.items.push({ id: "herbkit", name: "Kit de herborista", type: "tool", system: { type: { baseItem: "herb" }, proficient: 1, quantity: 1 } });
let opts = camp.brewOptionsFor(caro, ctx);
assert.ok(opts.includes("remedy:shivering"));
assert.ok(opts.includes("remedy:leeches"));
assert.ok(!opts.includes("remedy:malaria"), "nadie tiene paludismo");
assert.ok(opts.includes("restorative_1"), "las pociones siguen");
assert.equal(camp.brewLabel("remedy:leeches"), "EXP.Remedy.leeches.Name");
assert.equal(camp.brewLabel("explorer_1"), "EXP.Potion.explorer_1.Short");
// Es de nivel 1: CD 12 y ventaja con una hierba, como las pociones menores.
assert.equal(camp.brewTierOf("remedy:leeches"), 1);
assert.equal(camp.activityDC("brew", { ...ctx, brewTier: camp.brewTierOf("remedy:leeches") }).dc, 12);

// 4. Con Heridas Graves (3.9+) los remedios se fabrican en su clínica: aquí no salen.
withHG(true);
opts = camp.brewOptionsFor(caro, ctx);
assert.ok(!opts.some(k => k.startsWith("remedy:")));
withHG(false);

// 5. Lo preparado va al inventario: apila con el que ya tiene y gasta la hierba.
const herb = { id: "h", name: "Hierbas medicinales", actor: caro, system: { quantity: 2 } };
herb.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(herb, k, v); };
herb.delete = async () => { caro.items = caro.items.filter(i => i !== herb); };
caro.items.push(herb);
await camp.giveBrewedPotion(caro, "remedy:leeches", 1);
let mine = caro.items.filter(i => i.flags?.[MOD]?.remedy === "leeches");
assert.equal(mine.length, 1);
assert.equal(mine[0].system.quantity, 1);
assert.equal(herb.system.quantity, 1);
await camp.giveBrewedPotion(caro, "remedy:leeches", 0);
mine = caro.items.filter(i => i.flags?.[MOD]?.remedy === "leeches");
assert.equal(mine.length, 1, "apila");
assert.equal(mine[0].system.quantity, 2);

// 6. La tarjeta y el resumen dicen el nombre del remedio.
assert.ok(camp.gainsText({ key: "brew", brewed: "remedy:leeches" }).includes("Remedy.leeches.Name"));

// 7. Si el enfermo se cura antes de tirar, el remedio elegido deja de valer y vuelve a la poción por defecto.
await D.cureDisease(beto, "leeches");
assert.equal(camp.brewTargetOf(caro.id, { camp: { brewTarget: { caro: "remedy:leeches" } } }, caro, ctx), "restorative_1");

console.log("brew-remedies OK");
