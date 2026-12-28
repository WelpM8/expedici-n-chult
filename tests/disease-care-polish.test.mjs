/**
 * Pulido 1.15.1: dar remedios a otro (objetivo o clínica de HG), remedios en el compendio y en los alijos, y el HUD
 * con tratamiento y remedio. Uso: node tests/disease-care-polish.test.mjs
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
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 371), debounce: (f) => f },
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
settings.set("dnd5e.primaryParty", { actor: { system: { members: party.map(actor => ({ actor })) } } });
game.actors = { get: (id) => party.find(a => a.id === id), contents: party };
const { DEFAULT_RULES } = await imp("data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));


// Heridas Graves de mentira: sólo lo que usa el puente (registro de proveedores e historial).
const hgLogged = [];
let provider = null;
const hgModule = { active: true, api: { afflictions: {
  register: (p) => { provider = p; return p.id; },
  log: async (actor, text, opts) => { hgLogged.push({ actor: actor.id, text, tone: opts?.tone }); }
}, openClinic: (o) => { hgOpened.push(o); } } };
const hgOpened = [];
const withHG = (on) => { game.modules.get = (id) => (on && id === "heridas-graves" ? hgModule : null); };


const D = await imp("diseases.mjs");
const C = await imp("disease-care.mjs");
const _S = await imp("saves.mjs");
const P = await imp("items-pack.mjs");
const H = await imp("hud.mjs");
C.initDiseaseCare();
const MOD = "expedicion-chult";
const _rules = structuredClone(DEFAULT_RULES);

function mkItem(owner, id, remedy, qty = 1) {
  const it = { id, name: `Remedio ${remedy}`, actor: owner, flags: { [MOD]: { remedy } }, system: { quantity: qty } };
  it.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(it, k, v); };
  it.delete = async () => { owner.items = owner.items.filter(x => x !== it); it.deleted = true; };
  owner.items = [...(owner.items ?? []), it];
  return it;
}
for (const a of party) { a.items = []; a.testUserPermission = () => true; }

await D.applyDisease(ana, "dysentery");
await D.applyDisease(beto, "malaria", { incubate: false });

// 1. Existencias de remedios de un personaje, por enfermedad.
const salts = mkItem(caro, "i1", "dysentery", 2);
mkItem(caro, "i2", "malaria", 1);
assert.equal(C.remedyStock(caro, "dysentery"), 2);
assert.equal(C.remedyStock(caro, "malaria"), 1);
assert.equal(C.remedyStock(caro, "fungal"), 0);

// 2. Dar un remedio a otro: gasta el de quien lo da y el +1d4 va al paciente.
await C.applyRemedy(salts, ana);
assert.equal(salts.system.quantity, 1);
assert.equal(!!ana.getFlag(MOD, "remedy.dysentery"), true);
assert.equal(!!caro.getFlag(MOD, "remedy.dysentery"), false);
assert.ok(posted.at(-1).content.includes("Remedy.Given"), "tarjeta: X le da el remedio a Y");
// Si el paciente no tiene esa enfermedad, o ya lleva uno, no se gasta.
await assert.rejects(() => C.applyRemedy(salts, beto), /Remedy.NotSick/);
await assert.rejects(() => C.applyRemedy(salts, ana), /Remedy.Already/);
assert.equal(salts.system.quantity, 1);

// 3. Desde la hoja con un objetivo del grupo: se lo da a él; sin objetivo, a sí mismo.
const bark = caro.items.find(i => i.id === "i2");
game.user.targets = new Set([{ actor: beto }]);
assert.equal(C.remedyTarget(bark), beto);
game.user.targets = new Set();
assert.equal(C.remedyTarget(bark), caro);
game.user.targets = new Set([{ actor: { id: "orco" } }, { actor: beto }]);
assert.equal(C.remedyTarget(bark), caro, "con varios objetivos, a sí mismo");
game.user.targets = new Set();

// 4. Proveedor de HG: existencias del sanador y «Dar remedio» desde la clínica.
withHG(true);
C.registerWithHG();
assert.equal(provider.remedyStock(caro, "malaria"), 1);
const [mal] = provider.list(beto);
assert.equal(mal.remedy, false);
await provider.giveRemedy(beto, "malaria", { healer: caro });
assert.equal(!!beto.getFlag(MOD, "remedy.malaria"), true);
assert.equal(provider.remedyStock(caro, "malaria"), 0, "el último se borra");
assert.equal(provider.list(beto)[0].remedy, true);
await assert.rejects(() => provider.giveRemedy(beto, "malaria", { healer: caro }), /Remedy.NoneLeft/);

// 5. Compendio: las 9 pociones y los 9 remedios (desde la 1.16.0), con _id fijo de 16 caracteres.
const docs = P.itemDocs();
assert.equal(docs.length, 135); // 16 provisiones desde la 1.86.0; sin hierbas desde la 1.56.0; 42 de equipo y 15 platos desde la 1.57.0; 10 mapas de Volo desde la 1.83.0
const remedyDocs = docs.filter(d => d.flags[MOD].remedy);
assert.equal(remedyDocs.length, 32);
for (const d of docs) assert.equal(d._id.length, 16, d._id);
assert.equal(new Set(docs.map(d => d._id)).size, docs.length);

// 6. HUD: el tooltip dice si está tratada o lleva remedio.
await ana.setFlag(MOD, "treated.dysentery", { by: "Caro", day: 10 });
const chip = H.memberChipHTML(ana);
assert.ok(chip.includes("Hud.Treated"), "tratada");
assert.ok(chip.includes("Hud.Remedy"), "remedio");
assert.ok(chip.includes("exp-hud-cared"), "marca visible");

// 7. Alijos: «Botiquín del explorador» trae un remedio de la selva (uno concreto o al azar).
const Tb = await imp("tables.mjs");
const { CACHE_TABLE, TABLES_VERSION } = await imp("data/tables.mjs");
assert.equal(Tb.pickRemedy({ key: "fungal" }), "fungal");
assert.equal(Tb.pickRemedy({}, () => 0), "malaria");
assert.equal(Tb.pickRemedy({}, () => 0.999), "tyrantBlood");
const kit = CACHE_TABLE.results.find(x => x.range[0] === 15);
assert.ok(kit.give.some(g => g.source === "remedy"));
assert.ok(TABLES_VERSION >= 3, "las tablas del mundo se rehacen");

console.log("disease-care-polish OK");
