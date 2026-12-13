/**
 * Expedición por Chult 1.8.2: el manual se pone al día sin pisarse con otros módulos que abren y cierran sus
 * compendios a la vez al cargar (el ajuste `core.compendiumConfiguration` es uno para todos).
 * Uso: node tests/pack-lock.test.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const { configureQueued, withUnlocked, isLockError } = await import(pathToFileURL(path.join(ROOT, "scripts/pack-lock.mjs")).href);

let world = {};
const makePack = (collection) => ({
  collection,
  get locked() { return world[collection]?.locked ?? true; },
  async configure(settings) { const cfg = structuredClone(world); await sleep(5); cfg[collection] = { ...(cfg[collection] ?? {}), ...settings }; world = cfg; }
});

// Sin cola, dos módulos a la vez: uno pisa al otro. Con la cola, los dos quedan bien.
const a = makePack("expedicion-chult.manual"), b = makePack("armas-ampliadas.armas");
await Promise.all([a.configure({ locked: false }), b.configure({ locked: false })]);
assert.notEqual(a.locked, b.locked, "sin cola se pierde una escritura");
world = {};
await Promise.all([configureQueued(a, { locked: false }), configureQueued(b, { locked: false })]);
assert.equal(a.locked, false); assert.equal(b.locked, false);

// Otro módulo lo vuelve a bloquear a mitad: se abre otra vez, se repite y al final queda bloqueado.
world = {};
let tries = 0;
const done = await withUnlocked(a, async () => {
  tries++;
  if (tries === 1) { world[a.collection] = { locked: true }; throw new Error(`You may not delete documents in the locked compendium "${a.collection}".`); }
  assert.equal(a.locked, false, "abierto mientras trabaja");
  return "ok";
});
assert.equal(done, "ok"); assert.equal(tries, 2); assert.equal(a.locked, true);
assert.ok(isLockError(new Error('You may not create documents in the locked compendium "x".')));

// El manual pasa por aquí y no abre el compendio por su cuenta.
const src = fs.readFileSync(path.join(ROOT, "scripts/manual.mjs"), "utf8");
assert.match(src, /withUnlocked\(pack,/);
assert.doesNotMatch(src, /pack\.configure\(/);

// De punta a punta: el manual se rehace aunque otro módulo lo bloquee una vez a mitad.
{
  const setProperty = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
  const getProperty = (o, k) => k.split(".").reduce((x, p) => x?.[p], o);
  globalThis.foundry = { utils: { setProperty, getProperty, deepClone: (o) => structuredClone(o), escapeHTML: (s) => String(s ?? ""), mergeObject: (x, y) => ({ ...x, ...y }) } };
  globalThis.Hooks = { on() {}, once() {}, callAll() {} };
  world = {};
  const manual = makePack("expedicion-chult.manual");
  const store = new Map([["viejo", { _id: "viejo" }]]);
  let fails = 1;
  manual.getIndex = async () => [...store.values()].map(d => ({ _id: d._id, flags: d.flags }));
  manual.documentClass = {
    deleteDocuments: async (ids) => { if (fails-- > 0) { world[manual.collection] = { locked: true }; throw new Error(`You may not delete documents in the locked compendium "${manual.collection}".`); } if (manual.locked) throw new Error("locked compendium"); ids.forEach(i => store.delete(i)); },
    createDocuments: async (docs) => { if (manual.locked) throw new Error("locked compendium"); docs.forEach(d => store.set(d._id, d)); }
  };
  globalThis.game = { packs: { get: (k) => (k === manual.collection ? manual : null) }, modules: { get: () => ({ version: "1.8.2" }) },
    i18n: { lang: "es", localize: (k) => k, format: (k) => k, has: () => false }, user: { isGM: true } };
  const { syncManual } = await import(pathToFileURL(path.join(ROOT, "scripts/manual.mjs")).href);
  const rules = JSON.parse(fs.readFileSync(path.join(ROOT, "journal/reglas-de-viaje-chult-v3.json"), "utf8"));
  assert.equal(await syncManual({ rules }), "updated");
  assert.ok(!store.has("viejo") && store.size > 0, "manual rehecho");
  assert.equal(manual.locked, true, "y bloqueado otra vez");
}

console.log("pack-lock.test.mjs: all assertions passed");
