/**
 * 1.42.1: salvaciones del campamento y cansancio.
 * - Las salvaciones de la tarjeta se apuntan y se aplican una sola vez aunque lleguen a la vez.
 * - El cansancio que se gana en el campamento o de noche (deshidratación, desnutrición, calor, humo, tormenta,
 *   refugio fallido, enfermedades…) no se va con el descanso largo de esa noche.
 * Uso: node tests/night-exhaustion.test.mjs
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

globalThis.Roll = class { constructor(f) { this.formula = f; } async evaluate() { this.total = 1; return this; } };
globalThis.Hooks = { on() {}, once() {}, callAll() {}, call() { return true; } };
const messages = [];
globalThis.ChatMessage = { create: async (d) => { const m = { id: `m${messages.length + 1}`, ...structuredClone(d) }; m.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(m, k, structuredClone(v)); }; messages.push(m); return m; }, getSpeaker: () => ({}) };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 18) },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } } };
globalThis.CONFIG = { DND5E: {} };
globalThis.ui = { notifications: { warn() {}, info() {} } };
const settings = new Map([["expedicion-chult.state", {}], ["dnd-tomb-annihilation.day", 20], ["expedicion-chult.preset", "custom"], ["expedicion-chult.meatgrinder", false], ["expedicion-chult.publicCards", {}]]);
globalThis.game = {
  user: { id: "gm", isGM: true, isActiveGM: true, targets: new Set() }, users: { activeGM: null, get: (id) => (id === "gm" ? game.user : null), filter: (f) => [game.user].filter(f), [Symbol.iterator]: function* () { yield game.user; } },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d ?? {})}`, has: () => true },
  modules: { get: () => null }, scenes: { get: () => null },
  messages: { get: (id) => messages.find(m => m.id === id) ?? null, [Symbol.iterator]: () => messages[Symbol.iterator](), get contents() { return messages; } },
  settings: { get: (m, k) => { const key = `${m}.${k}`; if (!settings.has(key)) throw new Error(`sin ajuste ${key}`); return m === "dnd5e" ? settings.get(key) : structuredClone(settings.get(key)); },
    set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
game.users.activeGM = game.user;
function mkActor(id) {
  const a = { id, name: id, type: "character", flags: {}, items: [], effects: [], isOwner: true,
    system: { attributes: { exhaustion: 0, hp: { value: 10, max: 30 } }, abilities: { con: { save: 0 } }, skills: { sur: { total: 0 } } } };
  a.getFlag = (m, k) => getProperty(a.flags?.[m] ?? {}, k);
  a.setFlag = async (m, k, v) => { a.flags[m] ??= {}; setProperty(a.flags[m], k, v); };
  a.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(a, k, v); };
  a.testUserPermission = () => true;
  return a;
}
const party = [mkActor("ana"), mkActor("beto")];
const [ana, beto] = party;
settings.set("dnd5e.primaryParty", { actor: { system: { members: party.map(actor => ({ actor })) } } });
game.actors = { get: (id) => party.find(a => a.id === id), contents: party, find: (f) => party.find(f) };
const { DEFAULT_RULES } = await imp("data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));

const S = await imp("saves.mjs");
const { updateState } = await imp("state.mjs");
const D = await imp("diseases.mjs");
S.initSaves();   // registra «saveResult» (el DM resuelve)

// 1. Cansancio ganado en la jornada (viaje, campamento o noche): queda marcado con el día. Antes de salir, no: esas
// salvaciones son de anoche y su descanso ya pasó.
await updateState({ phase: "idle" });
await S.addExhaustion(ana, 1, "storm");
assert.equal(ana.getFlag("expedicion-chult", "exhaustionNight"), undefined, "antes de salir, no");
await updateState({ phase: "travel" });
await S.addExhaustion(beto, 1, "storm");
assert.equal(beto.getFlag("expedicion-chult", "exhaustionNight"), 20, "de viaje, también");
await updateState({ phase: "camp" });
await S.addExhaustion(ana, 1, "dehydration");
assert.equal(ana.getFlag("expedicion-chult", "exhaustionNight"), 20);
await updateState({ phase: "night" });
await S.addExhaustion(beto, 1, "heat");
assert.equal(beto.getFlag("expedicion-chult", "exhaustionNight"), 20);
// … y el descanso largo de esa noche no lo quita (también el de otras fuentes: refugio fallido).
assert.equal(D.exhaustionLocked(ana, 20), true);
assert.equal(D.exhaustionLocked(ana, 21), false, "la noche siguiente ya no");
// Un descanso pedido a mano por la mañana, con el día ya cambiado, sigue siendo el de anoche.
await updateState({ phase: "idle" });
assert.equal(D.exhaustionLocked(ana, 21), true, "por la mañana no se escapa");
assert.equal(D.exhaustionLocked(ana, 22), false);
await updateState({ phase: "night" });
const { runShelterAndFireCheck } = await imp("weather.mjs");
const caro = mkActor("caro");
await updateState({ phase: "camp" });
await runShelterAndFireCheck({ actor: caro, actors: [caro], weather: { sky: "storm" }, rules: DEFAULT_RULES, useTinderbox: false, postChat: false, rollFn: async () => 1 });
assert.equal(caro.system.attributes.exhaustion, 2, "refugio fallido por 5 o más: 2 niveles");
assert.equal(caro.getFlag("expedicion-chult", "exhaustionNight"), 20);

// 2. Tarjeta de salvaciones: tirada a la vez desde dos sitios (doble clic, dos clientes): se apunta y se aplica una vez.
S.initSaves();
ana.system.attributes.exhaustion = 0;
ana.rollSavingThrow = async () => [{ total: 2, options: { advantageMode: 0 } }];
const msg = await S.requestSaves([{ actorId: "ana", kind: "dehydration" }]);
await Promise.all([S.rollSave("ana", "dehydration", { messageId: msg.id, index: 0 }), S.rollSave("ana", "dehydration", { messageId: msg.id, index: 0 })]);
assert.equal(msg.flags["expedicion-chult"].saves[0].rolled, true);
await Promise.all([S.resolveSaves(msg), S.resolveSaves(msg)]);
assert.equal(ana.system.attributes.exhaustion, 1, "falló: +1, una sola vez");

// 3. Ungüento repelente al empezar el día: con ungüento en la reserva, la ventana sale también en modo automático
// (se elige quién se lo pone); sin ungüento, aviso al DJ de que hoy nadie va protegido.
{
  const R = await imp("repellent.mjs");
  for (const a of party) { a.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const e = { id: Math.random().toString(36).slice(2), disabled: false, ...d }; a.effects.push(e); return e; }); }
  const partyActor = settings.get("dnd5e.primaryParty").actor;
  partyActor.flags = { "expedicion-chult": { reserve: { repellent: 1 } } };
  partyActor.getFlag = (m, k) => getProperty(partyActor.flags?.[m] ?? {}, k);
  partyActor.setFlag = async (m, k, v) => { partyActor.flags[m] ??= {}; setProperty(partyActor.flags[m], k, v); };
  partyActor.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(partyActor, k, v); };
  settings.set("expedicion-chult.mode", "auto");
  let asked = 0;
  foundry.applications.api.DialogV2 = { wait: async (cfg) => { asked++; return ["beto"]; } };
  const who = await R.startOfDaySalve();
  assert.equal(asked, 1, "en automático también pregunta");
  assert.deepEqual(who, ["beto"]);
  assert.equal(partyActor.flags["expedicion-chult"].reserve.repellent, 0, "gasta 1");
  // Sin ungüento: no pregunta, avisa.
  for (const a of party) a.effects = [];
  const notes = [];
  ui.notifications.warn = (t) => notes.push(t);
  asked = 0;
  assert.deepEqual(await R.startOfDaySalve(), []);
  assert.equal(asked, 0);
  assert.ok(notes.some(t => /Repel\.salve\.NoneLeft/.test(t)), "aviso de que no queda ungüento");
}

console.log("night-exhaustion OK");
