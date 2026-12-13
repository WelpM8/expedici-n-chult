/**
 * Enfermedades de la selva (1.14.0): fases, agotamiento al entrar, incubación y recaída del paludismo, ceguera fija.
 * Uso: node tests/diseases.test.mjs
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function mergeObject(a, b) { const out = structuredClone(a ?? {}); for (const [k, v] of Object.entries(b ?? {})) out[k] = isObj(v) && isObj(out[k]) ? mergeObject(out[k], v) : structuredClone(v); return out; }
const setProperty = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
const getProperty = (o, k) => k.split(".").reduce((x, p) => x?.[p], o);

/* Tiradas fijas por fórmula. */
const queue = {};
const plan = (f, ...t) => { queue[f] = [...(queue[f] ?? []), ...t]; };
globalThis.Roll = class { constructor(f) { this.formula = f; } async evaluate() { this.total = queue[this.formula]?.shift() ?? 1; return this; } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.CONST = { ACTIVE_EFFECT_MODES: { OVERRIDE: 5, ADD: 2 } };
globalThis.ChatMessage = { create: async (d) => d };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 18) },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } } };
globalThis.CONFIG = { DND5E: {} };
const settings = new Map([["expedicion-chult.state", {}], ["dnd-tomb-annihilation.day", 10]]);
globalThis.game = {
  user: { id: "gm", isGM: true, isActiveGM: true }, users: { activeGM: null, filter: () => [] },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d ?? {})}`, has: () => true },
  modules: { get: () => null }, scenes: { get: () => null },
  settings: { get: (m, k) => { const key = `${m}.${k}`; if (!settings.has(key)) throw new Error(`sin ajuste ${key}`); return structuredClone(settings.get(key)); },
    set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
game.users.activeGM = game.user;
const setDay = (d) => settings.set("dnd-tomb-annihilation.day", d);

function mkActor(id) {
  const a = { id, name: id, flags: {}, system: { attributes: { exhaustion: 0 } }, effects: [] };
  a.getFlag = (m, k) => getProperty(a.flags?.[m] ?? {}, k);
  a.setFlag = async (m, k, v) => { a.flags[m] ??= {}; setProperty(a.flags[m], k, v); };
  a.unsetFlag = async (m, k) => { const p = k.split("."); const o = p.slice(0, -1).reduce((x, q) => x?.[q], a.flags[m] ?? {}); if (o) delete o[p.at(-1)]; };
  a.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(a, k, v); };
  a.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const e = { id: foundry.utils.randomID(), disabled: false, ...structuredClone(d) }; a.effects.push(e); return e; });
  a.updateEmbeddedDocuments = async (_t, ups) => ups.map(u => { const e = a.effects.find(x => x.id === u._id); for (const [k, v] of Object.entries(u)) if (k !== "_id") setProperty(e, k, v); return e; });
  a.deleteEmbeddedDocuments = async (_t, ids) => { for (const id of ids) a.effects.splice(a.effects.findIndex(e => e.id === id), 1); };
  return a;
}

const D = await imp("diseases.mjs");
const { stageEffects, stageChanges, exposuresFor } = await imp("data/diseases.mjs");
const exh = (a) => a.system.attributes.exhaustion;
const eff = (a, k) => a.effects.find(e => e.flags?.["expedicion-chult"]?.disease === k);

// Datos: efectos acumulados por fase.
assert.deepEqual(stageEffects("dysentery", 1), ["saveDis:con"]);
assert.deepEqual(stageEffects("dysentery", 3), ["saveDis:con", "speed:-10"]);
assert.deepEqual(stageEffects("bogRot", 2), ["speed:-10"], "la velocidad: manda la última");
assert.deepEqual(stageChanges("blinding", 3).statuses, ["blinded"]);
assert.ok(stageChanges("flyPox", 1).changes.some(c => c.key === "flags.midi-qol.disadvantage.ability.save.str"));
assert.ok(stageChanges("bogRot", 1).changes.some(c => c.key === "system.attributes.movement.walk" && c.value === "-5"));
assert.deepEqual(exposuresFor("Estirges (2d4)").sort(), ["flyPox", "malaria"]);
assert.deepEqual(exposuresFor("Vegepigmeos"), ["fungal"]);
assert.deepEqual(exposuresFor("Tiranosaurio"), []);

// Contagio: fase 1; las del libro siguen igual.
const ana = mkActor("ana");
await D.applyDisease(ana, "dysentery");
assert.equal(D.diseaseStage(ana, "dysentery"), 1);
assert.ok(D.diseasesOf(ana).includes("dysentery"));
assert.equal(exh(ana), 0, "fase 1 de disentería no da agotamiento");

// Salvaciones: falla → sube y da agotamiento al entrar en 2; por 5 o más, dos fases.
await D.advanceDisease(ana, "dysentery", { success: false, total: 9, dc: 11 });
assert.equal(D.diseaseStage(ana, "dysentery"), 2); assert.equal(exh(ana), 1);
assert.ok(eff(ana, "dysentery").changes.some(c => c.key === "system.attributes.movement.walk"), "fase 2: −10 pies");
await D.advanceDisease(ana, "dysentery", { success: false, total: 4, dc: 11 });
assert.equal(D.diseaseStage(ana, "dysentery"), 4, "fallo por 7: dos fases"); assert.equal(exh(ana), 3);
await D.advanceDisease(ana, "dysentery", { success: false, total: 1, dc: 11 });
assert.equal(D.diseaseStage(ana, "dysentery"), 4, "tope 4"); assert.equal(exh(ana), 3);
await D.advanceDisease(ana, "dysentery", { success: true, total: 17, dc: 11 });
assert.equal(D.diseaseStage(ana, "dysentery"), 2, "éxito por 6: baja dos"); assert.equal(exh(ana), 3, "bajar no quita agotamiento");
await D.advanceDisease(ana, "dysentery", { success: true, total: 12, dc: 11 });
await D.advanceDisease(ana, "dysentery", { success: true, total: 12, dc: 11 });
assert.equal(eff(ana, "dysentery"), undefined, "fase 0: curada");

// Ceguera: en fase 4 ya no baja con salvaciones.
const beto = mkActor("beto");
await D.applyDisease(beto, "blinding", { stage: 4 });
await D.advanceDisease(beto, "blinding", { success: true, total: 25, dc: 12 });
assert.equal(D.diseaseStage(beto, "blinding"), 4, "sólo con magia");
assert.deepEqual(eff(beto, "blinding").statuses, ["blinded"]);
assert.equal(await D.cureDisease(beto, "blinding"), true, "la magia (o el DM) sí la cura");

// Paludismo: incuba (sin efecto), da la cara al cumplirse el plazo; llegó a 3 → recae una vez.
const caro = mkActor("caro");
setDay(10); plan("1d4+2", 3);
assert.equal(await D.applyDisease(caro, "malaria"), "incubating");
assert.equal(eff(caro, "malaria"), undefined, "incubando: aún sin síntomas");
setDay(12); await D.diseaseOnsets([caro]);
assert.equal(eff(caro, "malaria"), undefined, "día 12: todavía no");
setDay(13); await D.diseaseOnsets([caro]);
assert.equal(D.diseaseStage(caro, "malaria"), 1, "día 13: fase 1");
await D.advanceDisease(caro, "malaria", { success: false, total: 10, dc: 12 });
await D.advanceDisease(caro, "malaria", { success: false, total: 10, dc: 12 });
assert.equal(D.diseaseStage(caro, "malaria"), 3);
plan("2d6", 4);
await D.advanceDisease(caro, "malaria", { success: true, total: 20, dc: 12 });
await D.advanceDisease(caro, "malaria", { success: true, total: 13, dc: 12 });
assert.equal(eff(caro, "malaria"), undefined, "curada");
setDay(16); await D.diseaseOnsets([caro]);
assert.equal(eff(caro, "malaria"), undefined, "la recaída es a los 4 días de curarse (día 17)");
setDay(17); await D.diseaseOnsets([caro]);
assert.equal(D.diseaseStage(caro, "malaria"), 1, "recae");
await D.cureDisease(caro, "malaria");
setDay(40); await D.diseaseOnsets([caro]);
assert.equal(eff(caro, "malaria"), undefined, "sólo una recaída");

// Desde la fase 3, el descanso no quita agotamiento (como las sanguijuelas).
assert.equal(D.locksExhaustion(caro), false);
await D.applyDisease(caro, "fungal", { stage: 3 });
assert.equal(D.locksExhaustion(caro), true);

// Sin Midi-QOL: la desventaja de cada fase la pone el módulo.
const { diseaseDisadvantage } = await imp("compat.mjs");
const dani = mkActor("dani");
await D.applyDisease(dani, "flyPox");
assert.equal(diseaseDisadvantage(dani, "save", { ability: "str" }), true);
assert.equal(diseaseDisadvantage(dani, "skill", { skill: "ath" }), true, "Atletismo es de Fuerza");
assert.equal(diseaseDisadvantage(dani, "skill", { skill: "ste" }), false);
assert.equal(diseaseDisadvantage(dani, "save", { ability: "con" }), false);
await D.applyDisease(dani, "fungal");
assert.equal(diseaseDisadvantage(dani, "skill", { skill: "ste" }), true, "hongos: Sigilo");
assert.equal(diseaseDisadvantage(dani, "attack"), false);
assert.equal(diseaseDisadvantage(mkActor("sano"), "check", { ability: "dex" }), false);

console.log("diseases.test.mjs: all assertions passed");
