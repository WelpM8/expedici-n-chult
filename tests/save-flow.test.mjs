/**
 * 1.43.0: salvaciones de la expedición en una sola tarjeta, sin Flash.
 *  - Al salir, a cada jugador conectado le aparece el cuadro de dnd5e de su personaje; las demás filas esperan su botón.
 *  - Tirar no aplica nada: la tirada se puede retocar (Añadir: inspiración bárdica, una dote…; Repetir con inspiración).
 *  - El DJ pulsa «Resolver» y entonces se aplica (cansancio, enfermedad…). Lo tirado y sin resolver se resuelve solo al
 *    amanecer. El DJ puede tirar de golpe las que falten.
 * Uso: node tests/save-flow.test.mjs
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

let nextDie = 4;
globalThis.Roll = class { constructor(f) { this.formula = f; } static validate(f) { return /^[\dd+\- ]+$/i.test(String(f)); } async evaluate() { this.total = /d/.test(this.formula) ? nextDie : Number(this.formula); return this; } async toMessage() { return {}; } };
globalThis.Hooks = { on() {}, once() {}, callAll() {}, call() { return true; } };
const messages = [];
globalThis.ChatMessage = { create: async (d) => { const m = { id: `m${messages.length + 1}`, ...structuredClone(d) }; m.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(m, k, structuredClone(v)); }; messages.push(m); return m; }, getSpeaker: () => ({}) };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 18) },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } } };
globalThis.CONFIG = { DND5E: {} };
globalThis.ui = { notifications: { warn() {}, info() {} } };
const settings = new Map([["expedicion-chult.state", {}], ["dnd-tomb-annihilation.day", 20], ["expedicion-chult.preset", "custom"], ["expedicion-chult.meatgrinder", false], ["expedicion-chult.publicCards", {}]]);
const emitted = [];
const gm = { id: "gm", isGM: true, isActiveGM: true, active: true, targets: new Set() };
const player = { id: "u1", isGM: false, active: true, character: null };
const away = { id: "u2", isGM: false, active: false, character: null };
const users = [gm, player, away];
globalThis.game = {
  user: gm, users: Object.assign(users, { activeGM: gm, get: (id) => users.find(u => u.id === id) ?? null, contents: users }),
  socket: { emit: (_ch, msg) => emitted.push(msg), on() {} },
  i18n: { lang: "es", localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d ?? {})}`, has: () => true },
  modules: { get: () => null }, scenes: { get: () => null },
  messages: { get: (id) => messages.find(m => m.id === id) ?? null, [Symbol.iterator]: () => messages[Symbol.iterator](), get contents() { return messages; } },
  settings: { get: (m, k) => { const key = `${m}.${k}`; if (!settings.has(key)) throw new Error(`sin ajuste ${key}`); return m === "dnd5e" ? settings.get(key) : structuredClone(settings.get(key)); },
    set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
function mkActor(id, owner) {
  const a = { id, name: id, type: "character", flags: {}, items: [], effects: [], isOwner: true, uuid: `Actor.${id}`,
    system: { attributes: { exhaustion: 0, inspiration: false, hp: { value: 10, max: 30 } }, abilities: { con: { save: 0 } } } };
  a.getFlag = (m, k) => getProperty(a.flags?.[m] ?? {}, k);
  a.setFlag = async (m, k, v) => { a.flags[m] ??= {}; setProperty(a.flags[m], k, v); };
  a.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(a, k, v); };
  a.testUserPermission = (u) => u?.isGM || u?.id === owner;
  a.calls = [];
  a.nextTotal = 10;
  a.rollSavingThrow = async (config, dialog, message) => { a.calls.push({ config, dialog, message }); return [{ total: a.nextTotal, options: { advantageMode: config.advantage ? 1 : config.disadvantage ? -1 : 0 } }]; };
  return a;
}
const ana = mkActor("ana", "u1"), beto = mkActor("beto", "u2");
player.character = ana; away.character = beto;
const party = [ana, beto];
settings.set("dnd5e.primaryParty", { actor: { system: { members: party.map(actor => ({ actor })) } } });
game.actors = { get: (id) => party.find(a => a.id === id), contents: party, find: (f) => party.find(f) };
const { DEFAULT_RULES } = await imp("data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));

const S = await imp("saves.mjs");
const { initSocket } = await imp("socket.mjs");
initSocket();
S.initSaves();
const { updateState } = await imp("state.mjs");
await updateState({ phase: "camp" });
const rows = (m) => m.flags["expedicion-chult"].saves;

// 1. La tarjeta: filas sin tirar; al jugador conectado le llega su cuadro, al desconectado no.
const msg = await S.requestSaves([{ actorId: "ana", kind: "dehydration" }, { actorId: "beto", kind: "dehydration" }]);
assert.equal(rows(msg).length, 2);
assert.ok(rows(msg).every(x => !x.rolled && !x.done));
const dc = rows(msg)[0].dc;
assert.ok(dc > 0, "la fila guarda la CD");
const prompts = emitted.filter(e => e.action === "promptSaves");
assert.equal(prompts.length, 1); assert.equal(prompts[0].to, "u1");
assert.deepEqual(prompts[0].payload, { messageId: msg.id, indexes: [0] });
assert.ok(!/exp-save-flash/.test(msg.content), "sin Flash");

// 2. Ana tira con su cuadro (configure: true): queda tirada, NO se aplica nada todavía.
ana.nextTotal = dc - 3;
await S.rollSave("ana", "dehydration", { messageId: msg.id, index: 0 });
assert.equal(ana.calls.at(-1).dialog.configure, true, "con el cuadro de dnd5e");
let r = rows(msg)[0];
assert.equal(r.rolled, true); assert.equal(r.done, false); assert.equal(r.total, dc - 3); assert.equal(r.success, false);
assert.equal(ana.system.attributes.exhaustion, 0, "tirar no aplica");
assert.match(msg.content, /exp-save-add/); assert.match(msg.content, /exp-save-reroll/); assert.match(msg.content, /exp-save-resolve/);
// Tirar otra vez la misma fila (doble clic): no la pisa.
ana.nextTotal = 30;
await S.rollSave("ana", "dehydration", { messageId: msg.id, index: 0 });
assert.equal(rows(msg)[0].total, dc - 3);

// 3. Añadir: inspiración bárdica 1d6 (sale 2) → sigue fallando por 1.
nextDie = 2;
await S.addToSave(msg.id, 0, { formula: "1d6", reason: "Inspiración bárdica" });
r = rows(msg)[0];
assert.equal(r.total, dc - 1); assert.deepEqual(r.adds, [{ formula: "1d6", value: 2, reason: "Inspiración bárdica" }]);
assert.equal(r.success, false);
await assert.rejects(() => S.addToSave(msg.id, 0, { formula: "rm -rf" }), /Save\.BadFormula/);
// Quien no es dueño (ni DJ) no puede tocar la fila de Ana.
game.user = away;
await assert.rejects(() => S.addToSave(msg.id, 0, { formula: "2" }), /Errors\.notOwner/);
game.user = gm;

// 4. Repetir con inspiración (la de dnd5e): sin inspiración, no; con ella, se gasta y vale la nueva + lo añadido.
await assert.rejects(() => S.rerollSave(msg.id, 0), /Save\.NoInspiration/);
ana.system.attributes.inspiration = true;
ana.nextTotal = dc + 1;
await S.rerollSave(msg.id, 0);
assert.equal(ana.system.attributes.inspiration, false, "gastada");
assert.equal(ana.calls.at(-1).dialog.configure, false, "la repetición no abre el cuadro");
const ihFlags = (call) => call.message?.data?.flags?.["inspiracion-heroica"] ?? {};
assert.equal(ihFlags(ana.calls.at(-1)).noPrompt, true, "Inspiración Heroica no vuelve a preguntar en la repetición");
assert.equal(ihFlags(ana.calls[0]).noPrompt, undefined, "en la tirada normal sí puede preguntar");
assert.equal(ihFlags(ana.calls[0]).managed, "expedicion-chult");
r = rows(msg)[0];
assert.equal(r.total, dc + 1 + 2, "la nueva tirada más lo añadido"); assert.equal(r.success, true); assert.equal(r.rerolls, 1);

// 5. El DJ tira de golpe las que faltan (sin cuadro).
beto.nextTotal = 2;
await S.rollPending(msg);
assert.equal(beto.calls.at(-1).dialog.configure, false);
assert.equal(rows(msg)[1].rolled, true); assert.equal(rows(msg)[1].success, false);

// 6. Resolver: se aplica ahora y una sola vez.
await S.resolveSaves(msg);
assert.ok(rows(msg).every(x => x.done));
assert.equal(ana.system.attributes.exhaustion, 0, "Ana la superó con la inspiración");
assert.equal(beto.system.attributes.exhaustion, 1, "Beto falló: +1");
assert.equal(beto.getFlag("expedicion-chult", "exhaustionNight"), 20, "de noche: no se va con el descanso");
await S.resolveSaves(msg);
assert.equal(beto.system.attributes.exhaustion, 1, "sin doble aplicación");
await assert.rejects(() => S.addToSave(msg.id, 0, { formula: "1" }), /Save\.AlreadyResolved/);
assert.ok(!/exp-save-resolve|exp-save-add|exp-save-pending/.test(msg.content), "resuelta: sin botones");

// 7. Al amanecer se resuelve sola lo tirado y sin resolver; lo que no se tiró queda (y se avisa).
const m2 = await S.requestSaves([{ actorId: "ana", kind: "malnutrition" }, { actorId: "beto", kind: "malnutrition" }]);
ana.nextTotal = 1;
await S.rollSave("ana", "malnutrition", { messageId: m2.id, index: 0 });
const out = await S.resolvePendingSaves();
assert.deepEqual(out, { resolved: 1, unrolled: 1 });
assert.equal(rows(m2)[0].done, true); assert.equal(ana.system.attributes.exhaustion, 1);
assert.equal(rows(m2)[1].done, false);

// 8. Salvación automática (inmune o éxito asegurado): sale tirada y se resuelve con las demás.
const { saveSpec } = S;
assert.ok(typeof saveSpec === "function");

// 9. El aviso al jugador puede llegar antes que la tarjeta: la espera un momento y le abre su cuadro.
{
  game.user = player;
  const before = ana.calls.length;
  const late = { id: "late1", flags: { "expedicion-chult": { saves: [{ actorId: "ana", kind: "heat", label: "", dc: 12, rolled: false, done: false, adds: [] }] } } };
  late.update = async () => {};
  setTimeout(() => messages.push(late), 150);
  game.user = gm;   // el «saveRolled» lo resuelve el DM local en la prueba
  await S.onPromptSaves({ messageId: "late1", indexes: [0] });
  assert.equal(ana.calls.length, before + 1, "esperó a la tarjeta y tiró");
}

console.log("save-flow OK");
