import assert from "node:assert/strict";

const hookHandlers = new Map();
const addHook = (name, fn, once = false) => {
  if (!hookHandlers.has(name)) hookHandlers.set(name, []);
  hookHandlers.get(name).push({ fn, once });
};

globalThis.Hooks = {
  on: (name, fn) => addHook(name, fn, false),
  once: (name, fn) => addHook(name, fn, true),
  callAll: (name, ...args) => {
    const list = hookHandlers.get(name) ?? [];
    for (const h of [...list]) {
      if (h.once) {
        const idx = list.indexOf(h);
        if (idx >= 0) list.splice(idx, 1);
      }
      h.fn(...args);
    }
  }
};

globalThis.CONST = {
  ACTIVE_EFFECT_MODES: { ADD: 2, OVERRIDE: 5, UPGRADE: 4, DOWNGRADE: 3, MULTIPLY: 1 },
  CHAT_MESSAGE_STYLES: { OTHER: 0, OOC: 1, IC: 2, EMOTE: 3 }
};

globalThis.CONFIG = {
  DND5E: {
    statusEffects: {},
    conditionTypes: {},
    abilities: {},
    skills: {}
  },
  statusEffects: []
};

const modRecord = { id: "expedicion-chult", active: true, api: null };
globalThis.game = {
  user: { isGM: false },
  settings: {
    register: () => {},
    registerMenu: () => {},
    get: () => undefined,
    set: async () => {}
  },
  keybindings: { register: () => {} },
  modules: new Map([["expedicion-chult", modRecord]]),
  actors: { get: () => null, find: () => null, filter: () => [] },
  packs: new Map(),
  tables: { getName: () => null },
  macros: { filter: () => [] },
  journal: { getName: () => null },
  socket: { on: () => {}, emit: () => {} },
  i18n: { localize: k => k, format: k => k, lang: "es" }
};

class DummyApp {}
globalThis.Application = DummyApp;
globalThis.FormApplication = DummyApp;
globalThis.Dialog = class {};
globalThis.ui = { notifications: { info: () => {}, warn: () => {}, error: () => {} } };

globalThis.foundry = {
  applications: {
    api: {
      ApplicationV2: DummyApp,
      HandlebarsApplicationMixin: (Base) => class extends Base {}
    }
  },
  utils: {
    mergeObject: (a, b) => ({ ...a, ...b }),
    deepClone: (x) => structuredClone(x),
    randomID: () => "0123456789abcdef",
    debounce: (fn) => fn
  }
};

await import("../scripts/main.mjs");

Hooks.callAll("init");
assert.ok(globalThis.ExpedicionChult, "ExpedicionChult debe quedar registrado en globalThis");
assert.equal(modRecord.api, globalThis.ExpedicionChult, "mod.api debe apuntar al API");
assert.equal(typeof globalThis.ExpedicionChult.openHerbalism, "function");
assert.equal(typeof globalThis.ExpedicionChult.chultCatalog, "function");
assert.equal(typeof globalThis.ExpedicionChult.buildCatalogItem, "function");
assert.equal(typeof globalThis.ExpedicionChult.syncItemsPack, "function");

Hooks.callAll("ready");

// 1.72.1: el arreglo de efectos viejos recorre todas las fichas de todas las escenas, así que se hace una sola vez por mundo.
{
  const { rollModesOnce } = await import("../scripts/main.mjs"), saved = new Map(), old = game.settings;
  let built = 0;
  game.settings = { ...old, get: (_m, k) => saved.get(k), set: async (_m, k, v) => { saved.set(k, v); } };
  game.actors = []; game.items = []; game.scenes = [{ tokens: [{ actorLink: false, get actor() { built++; return { effects: [], items: [] }; } }] }];
  await rollModesOnce(); assert.ok(built > 0); assert.equal(saved.get("rollModesDone"), true);
  built = 0; assert.equal(await rollModesOnce(), 0); assert.equal(built, 0, "la segunda vez no monta ninguna ficha");
  game.settings = old;
}
console.log("BOOT_MAIN_OK");
