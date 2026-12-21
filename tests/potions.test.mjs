/**
 * Expedición por Chult 1.13.1: las pociones de expedición se beben también desde la hoja (o cualquier HUD que use la
 * actividad del objeto), igual que con los botones de Marcha y Campamento; y no se gastan si no es momento.
 * Uso: node tests/potions.test.mjs
 */
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function mergeObject(a, b) { const out = structuredClone(a ?? {}); for (const [k, v] of Object.entries(b ?? {})) out[k] = isObj(v) && isObj(out[k]) ? mergeObject(out[k], v) : structuredClone(v); return out; }
const setProperty = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };

const chats = [];
globalThis.Hooks = { on() {}, once() {}, callAll() {} };
globalThis.ChatMessage = { create: async (d) => { chats.push(d); return { id: `m${chats.length}`, ...d }; } };
globalThis.foundry = { utils: { escapeHTML: (s) => String(s ?? ""), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty: (o, k) => k.split(".").reduce((x, p) => x?.[p], o), randomID: () => "rid" },
  applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null } } } };
globalThis.CONFIG = { DND5E: {} };
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
const settings = new Map([["expedicion-chult.state", {}]]);
globalThis.game = {
  user: { id: "gm", isGM: true, isActiveGM: true }, users: { activeGM: null, get: (id) => (id === "gm" ? game.user : null), filter: () => [game.user] },
  i18n: { lang: "es", localize: (k) => k, format: (k) => k, has: () => false },
  modules: { get: () => null }, scenes: { get: () => null },
  settings: { get: (m, k) => { const key = `${m}.${k}`; if (!settings.has(key)) throw new Error(`sin ajuste ${key}`); return structuredClone(settings.get(key)); },
    set: async (m, k, v) => { settings.set(`${m}.${k}`, structuredClone(v)); return v; } }
};
game.users.activeGM = game.user;

const { potionItemData, isExpeditionPotion } = await imp("data/potions.mjs");
const { onPreUsePotion, potionItemsOf } = await imp("provisions.mjs");
const { initMarch } = await imp("march.mjs");
const { PHASE } = await imp("constants.mjs");
initMarch();

// La poción trae una actividad que gasta un uso, para que la hoja ofrezca «Usar».
const data = potionItemData("explorer_2", 2);
const acts = Object.values(data.system.activities ?? {});
assert.equal(acts.length, 1, "una actividad");
assert.equal(acts[0].type, "utility");
assert.equal(acts[0]._id.length, 16, "id de 16 caracteres");
assert.equal(acts[0].consumption.targets[0].type, "itemUses");
assert.equal(data.system.uses.max, "1");

// Actor con la poción, el Paquete de explorador y un trasto con nombre parecido.
function mkItem(id, d) {
  const it = { id, ...structuredClone(d), actor: null };
  it.update = async (patch) => { for (const [k, v] of Object.entries(patch)) setProperty(it, k, v); };
  it.delete = async () => { const i = ana.items.indexOf(it); if (i >= 0) ana.items.splice(i, 1); };
  return it;
}
const ana = { id: "ana", name: "Ana", isOwner: true, items: [], system: { attributes: { exhaustion: 0 } }, testUserPermission: () => true, update: async () => {} };
ana.items.get = (id) => ana.items.find(i => i.id === id);
const potion = mkItem("pot1", data); potion.actor = ana;
const pack = mkItem("pack1", { name: "Paquete de explorador", type: "container", system: { quantity: 1 } }); pack.actor = ana;
const junk = mkItem("junk1", { name: "Mapa del explorador", type: "loot", system: { quantity: 1 } }); junk.actor = ana;
ana.items.push(potion, pack, junk);
game.actors = { get: (id) => (id === "ana" ? ana : undefined) };

assert.equal(isExpeditionPotion(potion), true);
assert.equal(isExpeditionPotion(pack), false, "el Paquete de explorador no es una poción");
assert.equal(isExpeditionPotion(junk), false, "un objeto suelto con «explorador» en el nombre tampoco");
assert.deepEqual(potionItemsOf(ana).map(p => p.item.id), ["pot1"]);

// Fuera del viaje (sin expedición en marcha): no se bebe y no se gasta.
settings.set("expedicion-chult.state", { phase: "ended" });
assert.equal(onPreUsePotion({ item: potion }), false, "la actividad normal se cancela");
await new Promise(r => setTimeout(r, 20));
assert.equal(potion.system.quantity, 2, "no se gasta si no es momento");

// En marcha: se bebe por el mismo camino que el botón (efecto en el estado, tarjeta) y se gasta una.
settings.set("expedicion-chult.state", { phase: PHASE.TRAVEL });
assert.equal(onPreUsePotion({ item: potion }), false);
await new Promise(r => setTimeout(r, 20));
assert.equal(potion.system.quantity, 1);
assert.equal(settings.get("expedicion-chult.state").camp?.potions?.ana?.explorer?.key, "explorer_2");
assert.ok(chats.length >= 1, "tarjeta de poción");

// Cualquier otro objeto sigue su camino normal.
assert.equal(onPreUsePotion({ item: pack }), undefined);
assert.equal(onPreUsePotion({ item: null }), undefined);

// Duración (manual: «toda la jornada de marcha o el turno completo de campamento»): lo bebido en marcha no sigue de
// noche, y lo bebido en el campamento cubre el campamento y la guardia.
const { activePotions } = await imp("data/potions.mjs");
const st = (phase, potions) => ({ phase, camp: { potions: { ana: potions } } });
const watchMarch = { watcher: { key: "watcher_2", tier: 2, scope: "march" } };
assert.equal(activePotions(st(PHASE.TRAVEL, watchMarch), "ana").watcher?.key, "watcher_2", "en marcha, activa");
assert.equal(activePotions(st(PHASE.IDLE, watchMarch), "ana").watcher?.key, "watcher_2");
assert.equal(activePotions(st(PHASE.CAMP, watchMarch), "ana").watcher, undefined, "en el campamento ya no");
assert.equal(activePotions(st(PHASE.NIGHT, watchMarch), "ana").watcher, undefined, "ni en la guardia");
const campPots = { restorative: { key: "restorative_2", tier: 2, scope: "camp" }, watcher: { key: "watcher_1", tier: 1, scope: "camp" } };
assert.equal(activePotions(st(PHASE.CAMP, campPots), "ana").restorative?.key, "restorative_2");
assert.equal(activePotions(st(PHASE.NIGHT, campPots), "ana").watcher?.key, "watcher_1", "la del campamento cubre la guardia");
assert.equal(activePotions(st(PHASE.TRAVEL, { explorer: { key: "explorer_1" } }), "ana").explorer?.key, "explorer_1", "sin turno guardado (versiones anteriores): vale");
assert.deepEqual(activePotions(st(PHASE.TRAVEL, {}), "nadie"), {});

// Poción del vigía normal: anula el −5 de noche (manual), no sólo niebla y ritmo rápido.
const { encounterCard } = await imp("encounters.mjs");
const night = { slot: "night", draw: { name: "Algo", detect: { dc: 15, night: { dc: 14, disadvantage: true } } } };
const html = encounterCard(night, { watchers: [{ name: "Ana", passive: 16, noPenalty: true }, { name: "Beto", passive: 16, noPenalty: false }] });
assert.match(html, /exp-good">Ana \(16\)/, "Ana, con la poción, ve venir el encuentro de noche");
assert.match(html, /exp-bad">Beto/, "Beto, sin ella, sigue con el −5");

// Clima vivo: la noche estrellada da +5 a los vigías de noche; la calima, −5 de día (con su nota).
const starry = encounterCard(night, { watchers: [{ name: "Beto", passive: 16, noPenalty: false }], weatherWatch: { n: 5, label: "Noche" } });
assert.match(starry, /exp-good">Beto \(21\)/, "estrellas: 16 + 5, y aun con el −5 de la noche llega a 14");
assert.match(starry, /EXP\.Enc\.WeatherWatch/);
const morning = { slot: "morning", draw: { name: "Algo", detect: { dc: 15 } } };
const hazy = encounterCard(morning, { watchers: [{ name: "Ana", passive: 16 }], weatherWatch: { n: -5, label: "Calima" } });
assert.match(hazy, /exp-bad">Ana \(11\)/, "calima: 16 − 5");
assert.match(encounterCard(morning, { watchers: [{ name: "Ana", passive: 16 }] }), /exp-good">Ana \(16\)/, "sin clima, igual que antes");

console.log("potions.test.mjs: all assertions passed");
