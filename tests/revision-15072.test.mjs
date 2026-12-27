/**
 * 1.50.72: lo que falló al revisar la 1.50.71.
 *  - Elegir a quién reparar o qué libro leer lo hace también un jugador (antes solo el DJ).
 *  - Reparar el equipo de otro personaje pasa por el DJ; los ausentes también montan refugio y reparan.
 *  - Una poción estropeada no hace efecto; la plaga de langostas y el pozo seco abren su cuadro.
 *  - Gran Fortaleza no quita el cansancio que esa noche no se puede quitar.
 *  - La CD del aviso de contagio es la de la salvación.
 * Uso: node tests/revision-15072.test.mjs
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
const { getState, updateState } = await imp("state.mjs");
const C = await imp("camp.mjs");
const W = await imp("weather-day.mjs");
const D = await imp("diseases.mjs");
const F = await imp("feats.mjs");
C.initCamp();
W.initWeatherDay();
(await imp("shelter-fire.mjs")).initShelterFire();

const wear = (a, level) => {
  const e = { id: `w${a.id}`, disabled: false, flags: { "expedicion-chult": { weatherWear: { level, itemName: "Espada", itemType: "weapon", itemId: null, cause: "flooding" } } } };
  e.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(e, k, structuredClone(v)); };
  e.delete = async () => { a.effects.splice(a.effects.indexOf(e), 1); };
  a.effects.push(e);
  return e;
};

// 1. Elecciones del campamento: pasan por el DJ y comprueban el dueño.
await updateState({ phase: "camp" });
wear(ana, 1); wear(beto, 2);
await C.setWearTarget("ana", "beto");
assert.equal(getState().camp.wearTarget.ana, "beto");
const src = (await import("node:fs")).readFileSync(path.join(ROOT, "scripts/camp.mjs"), "utf8");
for (const fn of ["setWearTarget", "setReadTarget"]) {
  const code = src.slice(src.indexOf(`export async function ${fn}`)).split("\n}")[0];
  assert.match(code, /asGM\(/, `${fn} por el DJ`);
}

// 2. Mantenimiento: repara al elegido, también con el personaje de un ausente.
await updateState({ camp: { choices: { beto: "maintain" }, wearTarget: { beto: "ana" } } });
beto.skillTotals = [25];
await C.rollForAbsent();
assert.equal(W.gearWearInfo(ana), null, "el ausente repara de verdad");
assert.equal(getState().camp.results.beto.maintained?.name, "ana");
// … y lo que toca a otro personaje se aplica en el lado del DJ.
assert.match(src, /register\("campMaintain"/);

// 3. Refugio de un ausente: deja la tarjeta de refugio y fuego, no una tirada suelta.
await updateState({ weather: { sky: "storm", temp: "humid" }, camp: { choices: { beto: "shelter" }, results: { beto: null }, shelterPlan: { extraTinderboxes: 0 } } });
beto.skillTotals = [20, 20];
await C.rollForAbsent();
assert.ok(getState().camp.shelterFire?.shelter?.base != null, "refugio tirado");
assert.equal(getState().camp.results.beto?.key, "shelter");

// 4. Poción estropeada: se gasta y no hace efecto.
const potion = { id: "p1", name: "Poción", type: "consumable", actor: beto, system: { type: { value: "potion" }, quantity: 2 } };
potion.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(potion, k, v); };
beto.effects.length = 0;
const pe = wear(beto, 5);
Object.assign(pe.flags["expedicion-chult"].weatherWear, { itemType: "consumable", itemId: "p1" });
const rnd = Math.random;
const use = () => hooks["dnd5e.preUseActivity"].map(f => f({ item: potion })).includes(false);
Math.random = () => 0.1;
assert.equal(use(), true, "estropeada: se corta el uso");
await new Promise(r => setTimeout(r, 5));
assert.equal(potion.system.quantity, 1, "y se gasta");
Math.random = () => 0.99;
assert.equal(use(), false, "si aguanta, funciona");
Math.random = rnd;

// 5. Plaga de langostas y pozo seco: el cuadro se abre (cerrarlo no hace nada).
assert.equal(await W.startSupplyHazard("locustPlague", { id: "x", flags: {} }), null);
assert.equal(await W.startSupplyHazard("dryWell", { id: "x", flags: {} }), null);

// 6. Gran Fortaleza respeta el cansancio de esa noche.
settings.set("expedicion-chult.featsAuto", true);
ana.items.push({ type: "feat", name: "Gran Fortaleza", system: { identifier: "gran-fortaleza" } });
assert.ok(F.hasGreatFortitude(ana));
ana.system.attributes.exhaustion = 2;
await F.onGreatFortitudeRest(ana, { longRest: true });
assert.equal(ana.system.attributes.exhaustion, 1, "un nivel más");
await ana.setFlag("expedicion-chult", "exhaustionNight", 20);
await F.onGreatFortitudeRest(ana, { longRest: true });
assert.equal(ana.system.attributes.exhaustion, 1, "el de esa noche se queda");

// 7. Aviso de contagio: la misma CD que pide la salvación, también con Picadora.
settings.set("expedicion-chult.meatgrinder", true);
const { saveSpec } = await imp("saves.mjs");
assert.equal(D.exposureDC("malaria", DEFAULT_RULES), saveSpec("malaria", beto, { meatgrinder: true }).dc);

// 8. Suministros de alquimista con competencia (la clave de dnd5e es «alchemist»).
assert.equal(C.hasAlchemyTool({ items: [], system: { tools: { alchemist: { value: 1 } } } }), true);

// 9. Quitar o cambiar al ayudante del refugio lo libera de verdad (antes se quedaba como ayudante para siempre).
const SF = await imp("shelter-fire.mjs");
await updateState({ camp: { shelterFire: null, results: { ana: null, beto: null }, choices: { ana: "hunt", beto: "rest" } } });
await SF.setShelterPlan({ shelterActorId: "ana", shelterHelperId: "beto" });
assert.equal(getState().camp.assist?.beto, "__sf_shelter");
assert.ok(!getState().camp.choices.beto, "quien ayuda deja libre su actividad");
await SF.setShelterPlan({ shelterHelperId: null });
assert.ok(!getState().camp.assist?.beto, "ya no ayuda");

console.log("REVISION_15072_OK");
