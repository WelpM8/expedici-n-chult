/**
 * El módulo se carga igual que en Foundry: «game» existe, pero aún sin idiomas, ajustes ni datos. Una traducción o un
 * ajuste leídos mientras se carga un archivo tumban el módulo entero (pasó en Heridas Graves 3.19.40). En su propio proceso.
 */
import assert from "node:assert/strict";
import fs from "node:fs";

const hooks = {};
class Base { static DEFAULT_OPTIONS = {}; static PARTS = {}; }
const any = () => new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => "" : k === "prototype" ? Base.prototype : any()), apply: () => any(), construct: () => ({}) });
const on = (k, f) => { (hooks[k] ??= []).push(f); return 1; };
globalThis.game = {};
globalThis.Hooks = { on, once: on, off() {}, callAll() {}, call: () => true };
globalThis.CONFIG = {}; globalThis.CONST = {}; globalThis.ui = {};
globalThis.foundry = {
  utils: { escapeHTML: String, deepClone: structuredClone, mergeObject: (a, b) => Object.assign(a, b), debounce: f => f },
  abstract: { TypeDataModel: Base, DataModel: Base }, data: { fields: any(), regionBehaviors: { RegionBehaviorType: Base } }, documents: any(), dice: any(),
  applications: { api: { ApplicationV2: Base, DialogV2: Base, HandlebarsApplicationMixin: B => B }, ux: any(), sheets: any() }
};
globalThis.HTMLElement = class {};
globalThis.document = { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: { add() {} } }), body: {} };
globalThis.window = globalThis;

const root = new URL("../", import.meta.url);
const { esmodules } = JSON.parse(fs.readFileSync(new URL("module.json", root), "utf8"));
for (const file of esmodules) await import(new URL(file, root).href);
assert.ok(hooks.init?.length && hooks.ready?.length, "se registran los ganchos de inicio");
console.log("EC_LOAD_OK");
