/**
 * 1.17.0: el tratamiento caduca al amanecer siguiente y herramienta del DJ para corregir cuidados (tratada, remedio,
 * fase). Uso: node tests/care-tools.test.mjs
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
const _withHG = (on) => { game.modules.get = (id) => (on && id === "heridas-graves" ? hgModule : null); };




const D = await imp("diseases.mjs");
const C = await imp("disease-care.mjs");
const S = await imp("saves.mjs");
const T = await imp("tools.mjs");
C.initDiseaseCare();
const MOD = "expedicion-chult";
const rules = structuredClone(DEFAULT_RULES);
const setDay = (n) => settings.set("dnd-tomb-annihilation.day", n);

await D.applyDisease(ana, "dysentery");
await D.setDiseaseStage(ana, "dysentery", 2);
await D.applyDisease(beto, "shivering");

// 1. El tratamiento vale para la salvación de la mañana siguiente, no para siempre.
setDay(10);
await C.treatDisease(ana, "dysentery", { result: "advantage", healerName: "Caro" });
assert.equal(D.isTreated(ana, "dysentery"), true);
setDay(11);
assert.equal(D.isTreated(ana, "dysentery"), true, "la mañana siguiente sigue valiendo");
assert.equal(S.saveSpec("dysenteryCure", ana, { rules }).advantage, true);
setDay(12);
assert.equal(D.isTreated(ana, "dysentery"), false, "dos días después ya no");
assert.equal(S.saveSpec("dysenteryCure", ana, { rules }).advantage, false);

// 2. Al amanecer sin descanso largo (no hay salvación) se pierde; con descanso, se queda para la salvación.
setDay(12);
await C.treatDisease(ana, "dysentery", { result: "advantage", healerName: "Caro" });
await D.expireTreatments({ rested: true });
assert.equal(D.isTreated(ana, "dysentery"), true);
await D.expireTreatments({ rested: false });
assert.equal(!!ana.getFlag(MOD, "treated.dysentery"), false);
// Los caducados se limpian también con descanso.
await ana.setFlag(MOD, "treated.dysentery", { by: "Caro", day: 5 });
await D.expireTreatments({ rested: true });
assert.equal(!!ana.getFlag(MOD, "treated.dysentery"), false);
// El remedio no caduca: es una dosis tomada, espera a la salvación.
await ana.setFlag(MOD, "remedy.dysentery", true);
await D.expireTreatments({ rested: false });
assert.equal(!!ana.getFlag(MOD, "remedy.dysentery"), true);

// 3. Herramienta del DJ: cuidados de cada enfermo (tratada, remedio y fase).
let rows = T.careRows();
const dys = rows.find(r => r.actorId === "ana" && r.key === "dysentery");
assert.deepEqual({ staged: dys.staged, stage: dys.stage, treated: dys.treated, remedy: dys.remedy }, { staged: true, stage: 2, treated: false, remedy: true });
const shiv = rows.find(r => r.actorId === "beto" && r.key === "shivering");
assert.equal(shiv.staged, false);
assert.equal(rows.some(r => r.actorId === "caro"), false, "sólo los enfermos");

const exhBefore = ana.system.attributes.exhaustion;
const changed = await T.applyCare([
  { actorId: "ana", key: "dysentery", treated: true, remedy: false, stage: 3 },
  { actorId: "beto", key: "shivering", treated: false, remedy: true }
]);
assert.equal(changed, 2);
assert.equal(D.isTreated(ana, "dysentery"), true);
assert.equal(!!ana.getFlag(MOD, "remedy.dysentery"), false);
assert.equal(D.diseaseStage(ana, "dysentery"), 3);
assert.equal(ana.system.attributes.exhaustion, exhBefore, "corregir la fase no da agotamiento");
assert.equal(!!beto.getFlag(MOD, "remedy.shivering"), true);
// Sin cambios no hace nada.
assert.equal(await T.applyCare([{ actorId: "ana", key: "dysentery", treated: true, remedy: false, stage: 3 }]), 0);
// Fase 0 desde la herramienta: se cura.
await T.applyCare([{ actorId: "ana", key: "dysentery", treated: true, remedy: false, stage: 0 }]);
assert.equal(D.diseaseStage(ana, "dysentery"), 0);
// Sólo el DM.
game.user.isGM = false;
await assert.rejects(() => T.applyCare([]), /gmOnly/);
game.user.isGM = true;

// 4. La tarjeta de la mañana dice de dónde sale la ventaja.
assert.ok(S.specLabel({ dc: 11, advantage: true, treated: true }).includes("Save.AdvantageTreated"));
assert.ok(S.specLabel({ dc: 11, advantage: true, nursed: true }).includes("Save.AdvantageNursed"));
assert.ok(S.specLabel({ dc: 11, advantage: true }).includes("Save.Advantage"));
assert.ok(!S.specLabel({ dc: 11, advantage: true }).includes("Treated"));

// 5. Al perderse un tratamiento por no descansar, queda en el diario quién lo pierde.
await D.applyDisease(caro, "flyPox");
setDay(20);
await C.treatDisease(caro, "flyPox", { result: "advantage", healerName: "Ana" });
const lost = await D.expireTreatments({ rested: false });
assert.deepEqual(lost, [{ name: "caro", key: "flyPox" }]);
const st = JSON.parse(JSON.stringify(settings.get("expedicion-chult.state")));
assert.ok(st.log.some(e => String(e.text).includes("Log.treatmentLost")));

console.log("care-tools OK");
