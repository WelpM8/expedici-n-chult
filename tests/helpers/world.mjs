// Mundo simulado para dibujar las ventanas en Node (1.41.0): grupo de cinco, mapa de Chult con la ficha del grupo en
// un hexágono de selva con no muertos, textos reales en inglés, estado del día configurable.
import { readFileSync } from "node:fs";

const EN = JSON.parse(readFileSync(new URL("../../lang/en.json", import.meta.url), "utf8"));
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
export const T = flat(EN);
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function mergeObject(a, b) { const out = a ?? {}; for (const [k, v] of Object.entries(b ?? {})) out[k] = isObj(v) && isObj(out[k]) ? mergeObject(out[k], v) : structuredClone(v); return out; }
const setProperty = (o, k, v) => { const p = k.split("."); let t = o; for (const x of p.slice(0, -1)) t = (t[x] ??= {}); t[p.at(-1)] = v; };
const getProperty = (o, k) => k.split(".").reduce((x, p) => x?.[p], o);
const fmt = (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), T[k] ?? k);

export const settings = new Map();
globalThis.Hooks = { on() {}, once() {}, callAll() {}, call() { return true; } };
globalThis.CONST = { ACTIVE_EFFECT_MODES: { OVERRIDE: 5, ADD: 2 }, MOVEMENT_DIRECTIONS: { UP: 1, UP_RIGHT: 2, DOWN_RIGHT: 3, DOWN: 4, DOWN_LEFT: 5, UP_LEFT: 6 } };
globalThis.foundry = {
  utils: { escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), mergeObject, deepClone: (o) => structuredClone(o), setProperty, getProperty, randomID: () => Math.random().toString(36).slice(2, 18), debounce: (f) => f, isNewerVersion: () => false },
  applications: { api: { ApplicationV2: class { render() { return this; } }, HandlebarsApplicationMixin: (B) => B, DialogV2: { wait: async () => null, confirm: async () => false, prompt: async () => null } } }
};
globalThis.ui = { notifications: { warn() {}, info() {}, error() {} } };
const svg = (c, l) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><rect width='64' height='64' fill='${c}'/><text x='32' y='42' font-size='28' text-anchor='middle' fill='white' font-family='sans-serif'>${l}</text></svg>`)}`;
function mkActor(id, name, color, exh = 0) {
  const a = { id, name, type: "character", img: svg(color, name[0]), uuid: `Actor.${id}`, isOwner: true, hasPlayerOwner: true, flags: { "expedicion-chult": {} }, system: { attributes: { exhaustion: exh, hp: { value: 20, max: 30 }, prof: 2 }, skills: { sur: { total: 4, passive: 14 }, prc: { passive: 13 }, nat: { total: 2 }, ath: { total: 3 } }, abilities: { con: { save: { value: 2 } } } }, effects: [], items: [], statuses: new Set() };
  a.getFlag = (m, k) => getProperty(a.flags?.[m] ?? {}, k);
  a.items.contents = a.items;
  return a;
}
export const members = [mkActor("a", "Azaka", "#7c4a2d"), mkActor("b", "Brannoc", "#3a5a7a", 2), mkActor("c", "Ciri", "#5a3a7a", 4), mkActor("d", "Dren", "#3a7a4a"), mkActor("e", "Mule", "#7a6a3a")];
export const partyActor = { id: "p", name: "Party", flags: { "expedicion-chult": { reserve: { water: 9, raw: 3, food: 5, feed: 2, repellent: 1, incense: 0, catchers: 0, canoes: 0, tinderbox: 1 } } }, system: { members: members.map(actor => ({ actor })) } };
partyActor.getFlag = (m, k) => getProperty(partyActor.flags?.[m] ?? {}, k);
const scene = { id: "chult", notes: [], tokens: [{ actorId: "p", x: 1000, y: 1000, width: 1, height: 1 }], grid: { sizeX: 100, sizeY: 100, getOffset: () => ({ i: 10, j: 24 }), getAdjacentOffsets: () => [], getShiftedOffset: (o) => o } };
globalThis.CONFIG = { DND5E: { conditionTypes: {} }, ToA: { regionSceneId: "chult", HEXES: { "0010-0024": { terrain: "jungle", threat: "greater" } } } };
export const user = { id: "gm", isGM: true, targets: new Set() };
globalThis.game = {
  user, users: { activeGM: { id: "gm" }, filter: () => [], contents: [] },
  i18n: { lang: "en", localize: (k) => T[k] ?? k, format: fmt, has: (k) => k in T },
  modules: { get: (id) => (id === "dnd-tomb-annihilation" ? { active: true } : null) },
  scenes: { get: (id) => (id === "chult" ? scene : null) }, messages: { get: () => null, contents: [] },
  actors: { get: (id) => members.find(a => a.id === id) ?? (id === "p" ? partyActor : null), contents: members },
  settings: { get: (m, k) => settings.get(`${m}.${k}`), set: async (m, k, v) => { settings.set(`${m}.${k}`, v); } }
};
settings.set("dnd5e.primaryParty", { actor: partyActor });
settings.set("dnd-tomb-annihilation.day", 14);
const { DEFAULT_RULES } = await import("../../scripts/data/rules.mjs");
settings.set("expedicion-chult.rules", structuredClone(DEFAULT_RULES));
settings.set("expedicion-chult.hudPlayers", "full");
settings.set("expedicion-chult.mode", "auto");
settings.set("expedicion-chult.guides", []);

/** Estado del día de prueba: fase y extras. */
export function setState(extra = {}) {
  const base = { phase: "idle", dawnStep: 0, day: 14, plan: { pace: "normal", means: "foot", navigatorId: "a", roles: { b: "forage", c: "hunt" } }, weather: { sky: "heavy", temp: "hot", fog: true, event: "monsoon" }, hexes: { allowed: 3, moved: 0, path: [] }, camp: { choices: {}, results: {}, watches: [[], [], []], magic: [] }, encounters: [], log: [{ kind: "nav", text: "Azaka finds the way." }], visitedHexes: [] };
  settings.set("expedicion-chult.state", mergeObject(structuredClone(base), extra));
}
setState();

/** data-action distintos de un HTML. */
export const actionsOf = (html) => new Set([...html.matchAll(/data-action="([^"]+)"/g)].map(m => m[1]));
