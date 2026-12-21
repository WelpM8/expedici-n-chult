/**
 * 1.43.0: retocar las tiradas del campamento antes de aplicarlas.
 *  - Actividades (campamento y marcha): «Añadir» un dado o un número (Guía, inspiración bárdica, una dote…) mientras
 *    el campamento no se ha resuelto. Si un fallo pasa a éxito, se tira entonces lo conseguido.
 *  - Refugio y fuego: se tira (pruebas de Supervivencia de dnd5e), se puede añadir a cada prueba y el DJ resuelve
 *    (o se resuelve solo al resolver el campamento). El escalofrío pasa por la tarjeta de salvaciones.
 * Uso: node tests/camp-adjust.test.mjs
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
settings.set("dnd5e.primaryParty", { actor: { system: { members: party.map(actor => ({ actor })) } } });
game.actors = { get: (id) => party.find(a => a.id === id), contents: party, find: (f) => party.find(f), filter: (f) => party.filter(f) };
const { DEFAULT_RULES } = await imp("data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));

const camp = await imp("camp.mjs");
const SF = await imp("shelter-fire.mjs");
const S = await imp("saves.mjs");
const { initSocket } = await imp("socket.mjs");
const { getState, updateState } = await imp("state.mjs");
initSocket(); camp.initCamp(); S.initSaves(); SF.initShelterFire();

// ---------- A. Actividades ----------
const fail = { key: "hunt", actorId: "ana", success: false, total: 11, dc: 13, food: 0, water: 0, raw: 0, cache: false, boil: false, herbs: 0 };
await updateState({ phase: "camp", camp: { choices: { ana: "hunt" }, results: { ana: fail }, resolved: false } });
// 1. Guía 1d4 (sale 3): 11 → 14, pasa a éxito y se tira entonces la caza.
nextDie = 3;
let r = await camp.addToActivity("ana", "results", { formula: "1d4", reason: "Guía" });
assert.equal(r.total, 14); assert.equal(r.success, true);
assert.ok(r.food > 0, "se tiró la comida de la caza");
assert.deepEqual(r.adds, [{ formula: "1d4", value: 3, reason: "Guía" }]);
assert.equal(getState().camp.results.ana.total, 14, "el DM lo guarda");
// 2. Añadir a un éxito: solo sube el total (no se vuelve a tirar la comida).
const food = r.food;
r = await camp.addToActivity("ana", "results", { formula: "2" });
assert.equal(r.total, 16); assert.equal(r.food, food);
// 3. Un añadido no puede convertir un éxito en fallo.
await assert.rejects(() => camp.addToActivity("ana", "results", { formula: "-5" }), /Camp\.AddCantUndo/);
await assert.rejects(() => camp.addToActivity("ana", "results", { formula: "patata" }), /Save\.BadFormula/);
// 4. Quien no lleva al personaje no puede.
game.user = away;
await assert.rejects(() => camp.addToActivity("ana", "results", { formula: "1" }), /Errors\.notOwner/);
game.user = gm;
// 5. Marcha (de día): forrajear 9 contra 10, +1 → éxito con comida y agua sin hervir.
await updateState({ phase: "travel", camp: { march: { beto: { key: "forage", actorId: "beto", success: false, total: 9, dc: 10, march: true, food: 0, water: 0, raw: 0, herbs: 0 } } } });
r = await camp.addToActivity("beto", "march", { formula: "1" });
assert.equal(r.success, true); assert.ok(r.food > 0 && r.raw > 0);
// 6. Con el campamento resuelto, ya no.
await updateState({ phase: "night", camp: { resolved: true } });
await assert.rejects(() => camp.addToActivity("ana", "results", { formula: "1" }), /Camp\.AddClosed/);

// ---------- B. Refugio y fuego ----------
const storm = { sky: "storm", temp: "humid" };
const shDC = (await imp("weather.mjs")).shelterDC(storm);
await updateState({ phase: "camp", camp: { resolved: false, shelter: null, shelterFire: null } });
// 7. Se tira con Supervivencia de dnd5e (marcada para Inspiración Heroica) y no se aplica nada todavía.
ana.skillTotals = [shDC - 2, 30];
let p = await SF.rollShelterFire({ actor: ana, actors: party, weather: storm, rules: DEFAULT_RULES, reserve: { tinderbox: 0 } });
assert.equal(ana.lastSkill.config.skill, "sur");
assert.equal(ana.lastSkill.message?.data?.flags?.["inspiracion-heroica"]?.managed, "expedicion-chult");
assert.equal(p.shelter.total, shDC - 2); assert.equal(p.resolved, false);
assert.ok(party.every(a => a.system.attributes.exhaustion === 0), "nada aplicado");
const sfMsg = game.messages.get(p.messageId);
assert.match(sfMsg.content, /exp-sf-add/); assert.match(sfMsg.content, /exp-sf-resolve/);
// 8. Añadir Guía al refugio: lo salva.
nextDie = 3;
p = await SF.addToShelterFire("shelter", { formula: "1d4", reason: "Guía" });
assert.equal(p.shelter.total, shDC + 1);
// 9. Resolver: refugio logrado → −3 a la CD del fuego; nadie se cansa; se guarda para la turbonada.
p = await SF.resolveShelterFire();
assert.equal(p.resolved, true); assert.equal(p.shelter.success, true);
assert.equal(p.fire.dc, p.fire.baseDC + 3 - 3, "sin yesquero +3, refugio −3");
assert.equal(getState().camp.shelter.success, true);
assert.ok(party.every(a => a.system.attributes.exhaustion === 0));
assert.ok(!/exp-sf-add|exp-sf-resolve/.test(game.messages.get(p.messageId).content), "resuelto: sin botones");
await assert.rejects(() => SF.addToShelterFire("fire", { formula: "1" }), /Camp\.AddClosed/);
// 10. Fallo por 5 o más: +2 de cansancio a todo el grupo (al resolver), y de noche no se va con el descanso.
await updateState({ camp: { shelterFire: null, shelter: null } });
ana.skillTotals = [shDC - 6, 1];
await SF.rollShelterFire({ actor: ana, actors: party, weather: storm, rules: DEFAULT_RULES, reserve: { tinderbox: 0 } });
assert.ok(party.every(a => a.system.attributes.exhaustion === 0));
await SF.resolveShelterFire();
assert.ok(party.every(a => a.system.attributes.exhaustion === 2), "+2 a todos");
assert.equal(ana.getFlag("expedicion-chult", "exhaustionNight"), 20);
// 11. Fallo por 1–4: salvación de escalofrío de quien montó el refugio en la tarjeta; si la falla, +1 a todo el grupo.
for (const a of party) a.system.attributes.exhaustion = 0;
await updateState({ camp: { shelterFire: null, shelter: null } });
ana.skillTotals = [shDC - 2, 1];
await SF.rollShelterFire({ actor: ana, actors: party, weather: storm, rules: DEFAULT_RULES, reserve: { tinderbox: 0 } });
await SF.resolveShelterFire();
const chill = messages.filter(m => m.flags?.["expedicion-chult"]?.saves?.[0]?.kind === "shelterChill").at(-1);
assert.ok(chill, "tarjeta de salvación");
assert.deepEqual(chill.flags["expedicion-chult"].saves[0].group, ["ana", "beto"]);
ana.nextSave = 1;
await S.rollSave("ana", "shelterChill", { messageId: chill.id, index: 0 });
await S.resolveSaves(chill);
assert.ok(party.every(a => a.system.attributes.exhaustion === 1), "falló el escalofrío: +1 a todos");
// 12. Al resolver el campamento, lo de refugio y fuego que quede sin resolver se resuelve solo.
await updateState({ camp: { shelterFire: null, shelter: null } });
ana.skillTotals = [shDC + 5, 30];
await SF.rollShelterFire({ actor: ana, actors: party, weather: storm, rules: DEFAULT_RULES, reserve: { tinderbox: 0 } });
const done = await SF.resolvePendingShelterFire();
assert.equal(done, true); assert.equal(getState().camp.shelterFire.resolved, true);
assert.equal(await SF.resolvePendingShelterFire(), false, "nada pendiente");

console.log("camp-adjust OK");
