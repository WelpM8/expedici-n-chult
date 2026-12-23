/**
 * 1.50.73: el cansancio que da una enfermedad se queda mientras dura la enfermedad; el resto se recupera como siempre.
 * Uso: node tests/disease-exhaustion.test.mjs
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

let nextDie = 3;
globalThis.Roll = class { constructor(f) { this.formula = f; } static validate(f) { return /^[\dd+\- ]+$/i.test(String(f)); } async evaluate() { this.total = /d/.test(this.formula) ? nextDie : Number(this.formula); this.dice = []; return this; } async toMessage() { return {}; } };
globalThis.Hooks = { on() {}, once() {}, callAll() {}, call() { return true; } };
globalThis.CONST = { ACTIVE_EFFECT_MODES: { OVERRIDE: 5, ADD: 2 } };
const messages = [];
globalThis.ChatMessage = { create: async (d) => { const m = { id: `m${messages.length + 1}`, ...structuredClone(d) }; m.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(m, k, structuredClone(v)); }; messages.push(m); return m; }, getSpeaker: () => ({}) };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 18) },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } } };
globalThis.CONFIG = { DND5E: {} };
globalThis.ui = { notifications: { warn() {}, info() {} } };
const settings = new Map([["expedicion-chult.state", {}], ["dnd-tomb-annihilation.day", 20], ["expedicion-chult.preset", "custom"], ["expedicion-chult.meatgrinder", false], ["expedicion-chult.publicCards", {}], ["expedicion-chult.featsAuto", false]]);
const gm = { id: "gm", isGM: true, isActiveGM: true, active: true, targets: new Set() };
const away = { id: "u2", isGM: false, active: false };
const users = [gm, away];
globalThis.game = {
  user: gm, users: Object.assign(users, { activeGM: gm, get: (id) => users.find(u => u.id === id) ?? null, contents: users }),
  socket: { emit() {}, on() {} },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d ?? {})}`, has: () => true },
  modules: { get: () => null }, scenes: { get: () => null },
  messages: { get: (id) => messages.find(m => m.id === id) ?? null, [Symbol.iterator]: () => messages[Symbol.iterator](), get contents() { return messages; } },
  settings: { get: (m, k) => { const key = `${m}.${k}`; if (!settings.has(key)) throw new Error(`sin ajuste ${key}`); return m === "dnd5e" ? settings.get(key) : structuredClone(settings.get(key)); },
    set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
function mkActor(id, owner) {
  const a = { id, name: id, type: "character", flags: {}, items: [], effects: [], isOwner: true, uuid: `Actor.${id}`,
    system: { attributes: { exhaustion: 0, hp: { value: 10, max: 30 } }, abilities: { wis: { mod: 0 }, con: { save: 0 } }, skills: { sur: { total: 2, value: 1 } } } };
  a.items.contents = a.items;
  a.getFlag = (m, k) => getProperty(a.flags?.[m] ?? {}, k);
  a.setFlag = async (m, k, v) => { a.flags[m] ??= {}; setProperty(a.flags[m], k, v); };
  a.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(a, k, v); };
  a.testUserPermission = (u) => u?.isGM || u?.id === owner;
  a.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const it = { id: Math.random().toString(36).slice(2), ...d }; a.items.push(it); return it; });
  a.updateEmbeddedDocuments = async (_t, ups) => ups;
  a.skillTotals = [];
  a.rollSkill = async (config, dialog, message) => { a.lastSkill = { config, dialog, message }; return [{ total: a.skillTotals.shift() ?? 10, dice: [] }]; };
  a.rollSavingThrow = async () => [{ total: a.nextSave ?? 10, options: { advantageMode: 0 } }];
  return a;
}
const ana = mkActor("ana", "u1"), beto = mkActor("beto", "u2");
const party = [ana, beto];
const group = mkActor("group", "gm");
group.system.members = party.map(actor => ({ actor }));
group.unsetFlag = async () => {};
settings.set("dnd5e.primaryParty", { actor: group });
game.actors = { get: (id) => party.find(a => a.id === id), contents: party, find: (f) => party.find(f) };
const { DEFAULT_RULES } = await imp("data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));
const hooks = {};
Hooks.on = (k, f) => { (hooks[k] ??= []).push(f); };
const { updateState } = await imp("state.mjs");
const C = await imp("camp.mjs");
const W = await imp("weather-day.mjs");
const D = await imp("diseases.mjs");
const F = await imp("feats.mjs");
C.initCamp();
W.initWeatherDay();
(await imp("shelter-fire.mjs")).initShelterFire();

const EX = "system.attributes.exhaustion";
const M = "expedicion-chult";
ana.unsetFlag = async (m, k) => { const p = k.split("."); let t = ana.flags[m]; for (const x of p.slice(0, -1)) t = t?.[x]; if (t) delete t[p.at(-1)]; };
ana.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const e = { id: Math.random().toString(36).slice(2), ...d }; ana.effects.push(e); return e; });
ana.updateEmbeddedDocuments = async (_t, ups) => { for (const u of ups) Object.assign(ana.effects.find(e => e.id === u._id), u); return ups; };
ana.deleteEmbeddedDocuments = async (_t, ids) => { ana.effects = ana.effects.filter(e => !ids.includes(e.id)); };
const exh = () => ana.system.attributes.exhaustion;
const Sv = await imp("saves.mjs");
D.initDiseases();
/** Descanso largo de dnd5e: calcula −1, pasa por el gancho y aplica. */
const rest = async () => {
  const result = { type: "long", longRest: true, updateData: { [EX]: Math.max(0, exh() - 1) } };
  for (const f of hooks["dnd5e.preRestCompleted"]) f(ana, result, { type: "long" });
  await ana.update(result.updateData);
};
await updateState({ phase: "idle" });   // lo que ya traían de otros días

// 1. Paludismo en fase 3 da 2 niveles; con 2 más de calor (de día), cada descanso quita uno de los de calor…
await D.setDiseaseStage(ana, "malaria", 3);
const own = exh();
assert.ok(own >= 1, "la enfermedad da cansancio");
assert.equal(D.diseaseExhaustion(ana), own);
await Sv.addExhaustion(ana, 2, "heat");
await rest();
assert.equal(exh(), own + 1, "el descanso quita uno de los otros");
await rest(); await rest(); await rest();
// … pero nunca los de la enfermedad.
assert.equal(exh(), own, "los de la enfermedad se quedan");
// Tampoco con la dote Gran Fortaleza ni con una poción.
settings.set("expedicion-chult.featsAuto", true);
ana.items.push({ type: "feat", name: "Gran Fortaleza", system: { identifier: "gran-fortaleza" } });
await F.onGreatFortitudeRest(ana, { longRest: true });
assert.equal(exh(), own);
assert.equal(D.recoverableExhaustion(ana), 0);

// 2. Aunque mejore de fase, sigue enferma: el cansancio también sigue.
await D.setDiseaseStage(ana, "malaria", 1);
await rest();
assert.equal(exh(), own, "mejorar de fase no lo quita");

// 3. Dos enfermedades suman lo suyo; al curarse una, se suelta solo lo de esa.
await D.setDiseaseStage(ana, "dysentery", 2);
const both = D.diseaseExhaustion(ana);
assert.ok(both > own);
await D.cureDisease(ana, "malaria");
assert.equal(D.diseaseExhaustion(ana), both - own);
await rest();
assert.equal(exh(), both - 1, "lo de la curada ya se recupera");

// 4. Curada del todo, se recupera como cualquier cansancio.
await D.cureDisease(ana, "dysentery");
assert.equal(D.diseaseExhaustion(ana), 0);
await rest();
assert.equal(exh(), Math.max(0, both - 2));

// 5. Si la magia (o el DJ) lo quita, no vuelve: lo nuevo que gane por otra causa ya no cuenta como de la enfermedad.
await ana.update({ [EX]: 0 });
await D.setDiseaseStage(ana, "malaria", 3);
await ana.update({ [EX]: 0 });
for (const f of hooks.updateActor ?? []) await f(ana, { system: { attributes: { exhaustion: 0 } } }, {}, "gm");
await Sv.addExhaustion(ana, 1, "heat");
await rest();
assert.equal(exh(), 0);
await D.cureDisease(ana, "malaria");

// 6. Quien ya estaba enfermo antes de esta versión (sin apunte): cuenta lo que dan las fases por las que pasó.
ana.effects.push({ id: "old", flags: { [M]: { disease: "malaria", stage: 2, maxStage: 3 } } });
await ana.update({ [EX]: 4 });
assert.equal(D.diseaseExhaustion(ana), own);
ana.effects = [];

// 7. El cansancio de esa noche y el de no comer siguen bloqueando ese descanso entero.
await updateState({ phase: "night" });
await Sv.addExhaustion(ana, 1, "storm");
const night = exh();
await rest();
assert.equal(exh(), night, "lo de esta noche no se va con este descanso");
settings.set("dnd-tomb-annihilation.day", 21);
await rest();
assert.equal(exh(), night - 1, "con el de la noche siguiente, sí");
console.log("DISEASE_EXHAUSTION_OK");
