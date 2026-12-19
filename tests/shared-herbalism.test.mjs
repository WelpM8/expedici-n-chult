// 1.39.0: con Armería y Botica Ampliadas activa (que trae el Herbolario completo: Hamund, Medica Plantarum, flora de
// Amethyst Dragon, botica), Expedición no abre un segundo herbolario: sus botones abren el de Armería y Botica.
// Un ajuste del mundo («Usar el Herbolario de Armería y Botica») permite volver al propio.
import assert from "node:assert/strict";

let aaActive = true, shared = true;
const opened = [];
globalThis.game = {
  modules: { get: (id) => (id === "armas-ampliadas" ? { active: aaActive } : null) },
  settings: { get: (mod, key) => (mod === "expedicion-chult" && key === "sharedHerbalism" ? shared : undefined) },
  i18n: { lang: "es", localize: (k) => k, format: (k) => k },
  release: { generation: 14 }
};
globalThis.HerbolarioAlquimia = { openHerbalism: (actorId) => { opened.push(actorId ?? null); return "aa"; } };
globalThis.foundry = { utils: { deepClone: (x) => structuredClone(x), mergeObject: (a, b) => ({ ...a, ...b }) } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };

const { sharedHerbalism } = await import("../scripts/compat.mjs");

// 1. Armería y Botica activa, con su herbolario, y el ajuste por defecto: se usa el suyo.
assert.equal(sharedHerbalism(), globalThis.HerbolarioAlquimia);
assert.equal(sharedHerbalism().openHerbalism("actor1"), "aa");
assert.deepEqual(opened, ["actor1"]);

// 2. El ajuste apagado: el propio de Expedición.
shared = false;
assert.equal(sharedHerbalism(), null);
shared = true;

// 3. Sin Armería y Botica, o sin su API: el propio.
aaActive = false;
assert.equal(sharedHerbalism(), null);
aaActive = true;
const api = globalThis.HerbolarioAlquimia;
globalThis.HerbolarioAlquimia = {};
assert.equal(sharedHerbalism(), null, "sin openHerbalism, no se usa");
globalThis.HerbolarioAlquimia = api;

// 4. Un ajuste aún sin registrar (arranque) cuenta como activado.
game.settings.get = () => { throw new Error("sin registrar"); };
assert.equal(sharedHerbalism(), globalThis.HerbolarioAlquimia);

console.log("shared-herbalism: OK");
