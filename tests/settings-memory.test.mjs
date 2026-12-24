// Los ajustes se leen una vez y se olvidan al cambiar; sin usuario (al arrancar) nadie es la autoridad.
import assert from "node:assert/strict";

const store = new Map(), defs = new Map(), hooks = {};
let reads = 0;
globalThis.Hooks = { on: (h, f) => (hooks[h] ??= []).push(f), once() {}, callAll() {}, call: () => true };
const u = { deepClone: (v) => structuredClone(v), mergeObject: (a, b) => Object.assign(a, b), escapeHTML: String };
globalThis.foundry = { ...(globalThis.foundry ?? {}), utils: { ...(globalThis.foundry?.utils ?? {}), ...u } };
globalThis.game = {
  settings: {
    register: (m, k, d) => defs.set(k, d),
    get: (m, k) => { reads++; return store.has(k) ? store.get(k) : defs.get(k)?.default; },
    set: async (m, k, v) => { store.set(k, v); defs.get(k)?.onChange?.(v); return v; }
  }
};
const { registerSettings, getSetting, setSetting } = await import("../scripts/settings.mjs");
registerSettings();
getSetting("state"); getSetting("state"); getSetting("state");
assert.equal(reads, 1, "una lectura, no tres");
getSetting("state").trampa = true;
assert.equal(getSetting("state").trampa, undefined, "los objetos salen en copia");
await setSetting("state", { day: 3 });
assert.equal(getSetting("state").day, 3, "un cambio se nota al momento");
// Quien escucha el cambio ya lee el valor nuevo (el panel se redibuja desde ahí).
let seen = null;
const { onChange } = defs.get("journey");
globalThis.Hooks.callAll = () => { seen = getSetting("journey"); };
getSetting("journey"); store.set("journey", { a: 1 }); onChange({ a: 1 });
assert.deepEqual(seen, { a: 1 });
// Cambio hecho por otro cliente.
getSetting("preset"); store.set("preset", "official"); hooks.updateSetting.forEach(f => f());
assert.equal(getSetting("preset"), "official");

const { isAuthority } = await import("../scripts/socket.mjs");
assert.equal(isAuthority(), false);
console.log("SETTINGS_MEMORY_OK");
