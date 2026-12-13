/**
 * Expedición por Chult 1.8.1: al abrir un alijo se anuncia `expedicion-chult.cacheOpened` para otros módulos
 * (Armas y Armaduras Ampliadas lo usa para añadir hallazgos de su arsenal).
 * Uso: node tests/cache-hook.test.mjs
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function mergeObject(a, b) {
  const out = structuredClone(a ?? {});
  for (const [k, v] of Object.entries(b ?? {})) out[k] = isObj(v) && isObj(out[k]) ? mergeObject(out[k], v) : structuredClone(v);
  return out;
}
const setProperty = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };

/* Tiradas: cola por fórmula; si se acaba, 1. */
const queue = {};
const plan = (formula, ...totals) => { queue[formula] = [...(queue[formula] ?? []), ...totals]; };
globalThis.Roll = class {
  constructor(formula) { this.formula = String(formula); }
  async evaluate() { const q = queue[this.formula]; this.total = q?.length ? q.shift() : Number(this.formula) || 1; return this; }
};

const hooks = [];
globalThis.Hooks = { on() {}, once() {}, callAll: (name, ...args) => { hooks.push({ name, args }); return true; } };
const chats = [];
globalThis.ChatMessage = { create: async (d) => { chats.push(d); return { id: `msg${chats.length}`, ...d }; } };
globalThis.foundry = {
  utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, randomID: () => "rid" },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } }
};
globalThis.CONFIG = { DND5E: {}, ToA: {} };
globalThis.fromUuid = async () => null;
globalThis.fromUuidSync = () => null;

function makeActor(id, name) {
  const items = [];
  return {
    id, name, type: "character", items, system: { currency: { gp: 0 } },
    createEmbeddedDocuments: async (_t, docs) => { items.push(...structuredClone(docs)); return docs; },
    update: async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(ana, k, v); }
  };
}
const ana = makeActor("ana", "Ana");
const settings = new Map(Object.entries({
  "expedicion-chult.meatgrinder": false,
  "dnd5e.primaryParty": { actor: { id: "party", system: { members: [{ actor: ana }] } } },
  "dnd-tomb-annihilation.day": 12
}));
globalThis.game = {
  user: { id: "gm", isGM: true, isActiveGM: true },
  users: { activeGM: null, filter: () => [{ id: "gm" }] },
  actors: { get: (id) => (id === "ana" ? ana : undefined), contents: [ana] },
  modules: { get: () => null },
  scenes: { get: () => null },
  journal: { get: () => null },
  i18n: { lang: "es", localize: (k) => k, format: (k) => k, has: () => false },
  settings: {
    get: (mod, key) => { const k = `${mod}.${key}`; if (!settings.has(k)) throw new Error(`sin ajuste ${k}`); return mod === "expedicion-chult" ? structuredClone(settings.get(k)) : settings.get(k); },
    set: async (mod, key, v) => { settings.set(`${mod}.${key}`, structuredClone(v)); return v; }
  }
};
game.users.activeGM = game.user;
settings.set("expedicion-chult.state", {});
settings.set("expedicion-chult.tables", null);
settings.set("expedicion-chult.rules", {});

const { openCache } = await import(pathToFileURL(path.join(ROOT, "scripts/tables.mjs")).href);
const opened = () => hooks.filter(h => h.name === "expedicion-chult.cacheOpened").map(h => h.args[0]);

/* ---------- alijo normal: 19 = «Bolsa de monedas» ---------- */
plan("1d20", 19); plan("2d6", 7);
await openCache({ finderId: "ana" });
assert.equal(ana.system.currency.gp, 70, "el alijo reparte igual aunque nadie escuche el aviso");
assert.equal(opened().length, 1, "un aviso por alijo abierto");
const a = opened()[0];
assert.equal(a.name, "Bolsa de monedas");
assert.equal(a.total, 19);
assert.deepEqual(a.rolls, [19]);
assert.equal(a.extra, null);
assert.equal(a.meatgrinder, false);
assert.equal(a.recipientId, "ana");
assert.equal(a.finderId, "ana");
assert.equal(a.day, 12);
assert.equal(a.messageId, `msg${chats.length}`, "id de la tarjeta del resultado");
for (const k of ["text", "zone", "terrain", "terrainLabel"]) assert.ok(k in a, `falta ${k}`);

/* ---------- con la picadora de carne: dos tiradas, la mejor, y el botín extra ---------- */
settings.set("expedicion-chult.meatgrinder", true);
plan("1d20", 3, 19); plan("2d6", 2); plan("1d10", 6);
await openCache({});
const b = opened()[1];
assert.deepEqual(b.rolls, [3, 19]);
assert.equal(b.total, 19);
assert.equal(b.meatgrinder, true);
assert.deepEqual(b.extra, { total: 6, name: "Gema" });
assert.equal(b.finderId, null, "sin buscador (encuentro del día)");
assert.equal(b.recipientId, "ana");

/* ---------- botín extra 9: poción de expedición, ya con su actividad para beberla desde la hoja ---------- */
plan("1d20", 19); plan("2d6", 1); plan("1d10", 9);
await openCache({});
const pot = ana.items.find(i => i.flags?.["expedicion-chult"]?.potion === "explorer_2");
assert.ok(pot, "la poción del alijo llega al inventario");
assert.equal(Object.values(pot.system?.activities ?? {})[0]?.type, "utility", "y se puede usar desde la hoja");

console.log("cache-hook.test.mjs: all assertions passed");
