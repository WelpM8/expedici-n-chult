/** Mundo de prueba «vivo»: sobre world.mjs, con rejilla, dibujos, dados y mensajes, para jugar días enteros. */
import { partyActor, settings, user } from "./world.mjs";

export { partyActor };
/** Lo que sacan los dados: primero `queue`; luego, siempre `value` (o una función de la fórmula). */
export const dice = { value: 10, queue: [] };
globalThis.Roll = class { constructor(f) { this.formula = String(f); } static validate() { return true; }
  async evaluate() { const s = this.formula.trim().startsWith("-") ? -1 : 1; this.total = dice.queue.length ? dice.queue.shift() : typeof dice.value === "function" ? dice.value(this.formula) : s * dice.value; this.dice = []; return this; } async toMessage() {} };
export const messages = [];
globalThis.ChatMessage = { create: async (d) => { messages.push(d); return { id: `m${messages.length}`, ...d }; }, getSpeaker: () => ({}) };
export const hooks = {};
Hooks.on = (k, f) => { (hooks[k] ??= []).push(f); };
Hooks.callAll = (k, ...a) => { for (const f of hooks[k] ?? []) f(...a); };
user.isSelf = true; user.id = "gm";
Object.assign(game.users, { activeGM: user, get: () => user, some: () => false, find: () => null });
game.modules.get = (id) => (id === "dnd-tomb-annihilation" ? { active: true } : null);
export const scene = game.scenes.get("chult");
const HEX = CONFIG.ToA.HEXES;
export const hexKeyOf = (i, j) => `${String(i).padStart(4, "0")}-${String(j).padStart(4, "0")}`;
for (let i = 5; i < 16; i++) for (let j = 19; j < 30; j++) HEX[hexKeyOf(i, j)] ??= { terrain: i === 5 ? "ocean" : "jungle", threat: null };
const DELTA = { 1: [-1, 0], 2: [-1, 1], 3: [0, 1], 4: [1, 0], 5: [1, -1], 6: [0, -1] };
/** Hexágono donde está el grupo. */
export const here = { i: 10, j: 24 };
Object.assign(scene.grid, {
  getOffset: () => ({ ...here }), getShiftedOffset: (o, d) => ({ i: o.i + DELTA[d][0], j: o.j + DELTA[d][1] }), getCenterPoint: (o) => ({ x: o.i * 100, y: o.j * 100 }),
  getVertices: (o) => [0, 1, 2, 3, 4, 5].map(n => ({ x: o.i * 100 + n * 7, y: o.j * 100 + (n % 3) * 9 }))
});
scene.drawings = [];
let nextId = 1;
scene.createEmbeddedDocuments = async (_t, docs) => docs.map(d => { const x = { id: `d${nextId++}`, ...d }; scene.drawings.push(x); return x; });
scene.updateEmbeddedDocuments = async (_t, ups) => ups.map(({ _id, ...u }) => Object.assign(scene.drawings.find(d => d.id === _id), u));
scene.deleteEmbeddedDocuments = async (_t, ids) => { scene.drawings = scene.drawings.filter(d => !ids.includes(d.id)); };
partyActor.setFlag = async (m, k, v) => { (partyActor.flags[m] ??= {})[k] = structuredClone(v); };
partyActor.update = async (u) => { for (const [k, v] of Object.entries(u)) foundry.utils.setProperty(partyActor, k, v); };
partyActor.system.currency = { gp: 200 };
export const setDay = (n) => { settings.set("dnd-tomb-annihilation.day", n); };
setDay(40);
for (const [k, v] of Object.entries({ journey: {}, season: "auto", scarsMap: "all", mapWeather: true, combatWeather: true, ambience: true, ambienceVolume: 0.3, publicCards: {}, meatgrinder: false, stats: { days: [] }, dsnTheme: false })) settings.set(`expedicion-chult.${k}`, v);


/** Da a un personaje de prueba lo que hace un documento de verdad: banderas, efectos y objetos que se crean, cambian y borran. */
export function liven(a) {
  const { setProperty } = foundry.utils, fx = a.effects = [], items = a.items = [];
  let n = 0;
  a.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(a, k, v); return a; };
  a.setFlag = async (m, k, v) => setProperty(a.flags, `${m}.${k}`, v);
  a.unsetFlag = async (m, k) => { const p = k.split("."), o = p.slice(0, -1).reduce((x, q) => x?.[q], a.flags[m] ?? {}); if (o) delete o[p.at(-1)]; };
  const live = (list, d) => {
    const x = { ...structuredClone(d), id: `${a.id}-${++n}`, parent: a, actor: a };
    x.getFlag = (m, k) => foundry.utils.getProperty(x.flags?.[m] ?? {}, k);
    x.setFlag = async (m, k, v) => { x.flags ??= {}; setProperty(x.flags, `${m}.${k}`, v); };
    x.update = async (u) => { for (const [k, v] of Object.entries(u)) setProperty(x, k, v); return x; };
    x.toObject = () => { const { parent: _p, actor: _a, id, ...o } = x; return JSON.parse(JSON.stringify({ _id: id, ...o })); };
    x.delete = async () => { list.splice(list.indexOf(x), 1); };
    list.push(x);
    return x;
  };
  const listOf = (t) => (t === "Item" ? items : fx);
  a.createEmbeddedDocuments = async (t, docs) => docs.map(d => live(listOf(t), d));
  a.updateEmbeddedDocuments = async (t, ups) => ups.map(u => { const x = listOf(t).find(e => e.id === u._id); for (const [k, v] of Object.entries(u)) if (k !== "_id") setProperty(x, k, v); return x; });
  a.deleteEmbeddedDocuments = async (t, ids) => { const l = listOf(t); for (const id of ids) l.splice(l.findIndex(e => e.id === id), 1); };
  items.get = (id) => items.find(i => i.id === id); items.contents = items;
  a.system.attributes.exhaustion = 0;
  return a;
}
/** Lo que responde el siguiente cuadro: `answer(opciones)`. */
export const dialogs = { answer: () => null };
for (const k of ["wait", "prompt", "confirm"]) foundry.applications.api.DialogV2[k] = async (o) => dialogs.answer(o);
