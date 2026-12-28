/**
 * Lo que pesan las provisiones del grupo (1.88.0). La reserva es una cuenta, pero alguien la lleva a la espalda: su peso se reparte y cada uno
 * tiene en la ficha un objeto, «Tu parte de las provisiones», que pesa lo suyo. dnd5e lo suma solo, y *Heridas Graves* le aplica su carga.
 *
 * Primero cargan los que no se quejan: el guía que traiga con qué, las carretas (a pie), las canoas (por el río) y los animales. Lo que quede va
 * a los personajes de forma que todos acaben igual de cargados para lo que aguanta cada uno, contando su propio equipo. Con `loadShare` alguien
 * lleva más, menos o nada, y con `loadLb`, las libras justas que diga: eso va antes que todo lo demás. Solo escribe el DJ activo, en fila y solo
 * si algo ha cambiado.
 */
import { MODULE_ID, loc } from "./constants.mjs";
import { CARGO, RESERVE_LB } from "./data/supplies.mjs";
import { findShelterGearDef } from "./data/shelter-gear.mjs";
import { guideName, guideNumber, currentGuide } from "./guides.mjs";
import { looseCount, stowed, vesselsLb } from "./inventory.mjs";
import { isAnimal } from "./needs.mjs";
import { getSetting, setSetting } from "./settings.mjs";
import { asGM, isAuthority, register } from "./socket.mjs";
import { getState } from "./state.mjs";
import { owns } from "./stay.mjs";
import { foodLb, getReserve } from "./supplies.mjs";
import { carriers, members, party } from "./toa.mjs";

export const BURDEN_MODES = Object.freeze(["auto", "on", "off"]);
/** Lo que se le puede pedir a cada uno: nada, menos, lo que le toque o más. */
export const SHARES = Object.freeze([0, 0.5, 1, 2]);
const r1 = (n) => Math.round(n * 10) / 10;
const read = (mod, key) => { try { return game.settings.get(mod, key); } catch { return undefined; } };
const hg = () => !!game.modules?.get?.("heridas-graves")?.active && read("heridas-graves", "autoEncumbrance") !== false;

/** ¿Pesan? En automático, si la mesa juega con carga: la de *Heridas Graves* o la de dnd5e. */
export function burdenOn() {
  const mode = getSetting("reserveWeight");
  if (mode === "on" || mode === "off") return mode === "on";
  return hg() || ["normal", "variant"].includes(read("dnd5e", "encumbrance"));
}
export async function setBurdenMode(mode) {
  if (!game.user.isGM) throw new Error(loc("Errors.gmOnly"));
  if (BURDEN_MODES.includes(mode)) await setSetting("reserveWeight", mode);
}
/** A partir de qué parte de lo que aguanta va cargado y muy cargado, según la regla de la mesa. */
export function loadSteps() {
  const variant = hg() ? read("heridas-graves", "encumbranceMode") === "variant5e" : read("dnd5e", "encumbrance") === "variant";
  return variant ? [1 / 3, 2 / 3] : hg() ? [0.5, 0.75] : [1, 1];
}
const tierOf = (pct, steps = loadSteps()) => (pct > steps[1] || (steps[1] < 1 && pct === steps[1]) ? 2 : pct >= steps[0] ? 1 : 0);

/* ---------- lo que pesa y lo que aguantan ---------- */

const itemsOf = (a) => [...(a?.items ?? [])];
export const isShare = (item) => !!item?.flags?.[MODULE_ID]?.burden;
const lbOf = (item) => (Number(item?.system?.weight?.value) || 0) * (Number(item?.system?.quantity ?? 1) || 0);

/** Los recolectores: los que salieron de una ficha pesan lo que pesaban allí; el resto, lo de siempre. */
function catchersLb(n) {
  const own = stowed("catchers"), q = own.reduce((t, x) => t + x.qty, 0), lb = own.reduce((t, x) => t + x.lb, 0);
  return q ? lb * Math.min(1, n / q) + Math.max(0, n - q) * RESERVE_LB.catchers : n * RESERVE_LB.catchers;
}
/** Libras de la reserva, con sus odres y barriles. Las canoas no cuentan: van por el agua. */
export function reserveLb() {
  const r = getReserve(), plain = Object.entries(RESERVE_LB).reduce((n, [k, lb]) => n + (k === "catchers" ? 0 : (Number(r[k]) || 0) * lb), 0);
  return r1(plain + foodLb() + vesselsLb() + catchersLb(looseCount("catchers", r)));
}
const SIZE = { tiny: 0.5, sm: 1, med: 1, lg: 2, huge: 4, grg: 8 };
/** `{ cur, max }` en libras, sin contar su parte de las provisiones. */
export function capacityOf(actor) {
  const enc = actor.system?.attributes?.encumbrance ?? {}, k = read("dnd5e", "metricWeightUnits") === true ? 15 / 6.8 : 1, mine = itemsOf(actor).filter(isShare).reduce((n, i) => n + lbOf(i), 0);
  const value = Number.isFinite(Number(enc.value)) && enc.value !== null ? Number(enc.value) * k : itemsOf(actor).reduce((n, i) => n + lbOf(i), 0);
  const max = Number(enc.max) > 0 ? Number(enc.max) * k : (Number(actor.system?.abilities?.str?.value) || 10) * 15 * (SIZE[actor.system?.traits?.size] ?? 1);
  return { cur: Math.max(0, r1(value - mine)), max };
}
export const shareOf = (actor) => { const n = Number(actor.getFlag?.(MODULE_ID, "loadShare") ?? 1); return SHARES.includes(n) ? n : 1; };
/** Las libras justas que lleva alguien, si las ha dicho; si no, `null`. */
export const fixedOf = (actor) => { const n = actor.getFlag?.(MODULE_ID, "loadLb"); return Number.isFinite(n) && n >= 0 ? n : null; };
export const FIXED_MAX = 9999;
/** ¿Hay alguien que no lleve «lo que le toque»? */
export const customShares = () => members().some(a => shareOf(a) !== 1 || fixedOf(a) !== null);

/** Quien lleva sin ser del grupo: `[{ key, name, cap }]`. */
function haulers() {
  const out = [], g = currentGuide(), byGuide = guideNumber("haul"), canoe = getState().plan?.means === "canoe";
  if (g && byGuide > 0) out.push({ key: "guide", name: guideName(g.key), cap: byGuide });
  if (canoe) { const n = getReserve().canoes; if (n > 0) out.push({ key: "canoes", name: loc("Reserve.canoes"), cap: n * CARGO.canoe }); }
  else {
    const n = carriers().flatMap(itemsOf).filter(i => findShelterGearDef(i)?.key === "warWagon").reduce((s, i) => s + (Number(i.system?.quantity ?? 1) || 0), 0);
    if (n > 0) out.push({ key: "wagon", name: loc("Burden.Wagon"), cap: n * CARGO.wagon });
  }
  return out;
}
/** El nivel que iguala a todos: cada uno carga hasta esa parte de lo que aguanta. */
function level(list, lb) {
  const at = (f) => list.reduce((n, x) => n + Math.max(0, f * x.max * x.w - x.cur), 0);
  let lo = 0, hi = 1;
  while (at(hi) < lb) hi *= 2;
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (at(mid) < lb) lo = mid; else hi = mid; }
  return hi;
}
/** Reparte `lb` entre esos, encima de lo que ya lleven, para que acaben igual de cargados. */
function spread(list, lb) {
  const who = list.map(x => ({ x, max: x.max, w: x.w > 0 ? x.w : 1, cur: x.cur + x.lb })), f = level(who, lb); let given = 0;
  for (const p of who) { const add = r1(Math.max(0, f * p.max * p.w - p.cur)); p.x.lb = r1(p.x.lb + add); given += add; }
  // Los picos del redondeo, para quien más aguanta de los que ya cargan.
  const strong = list.filter(x => x.lb > 0).sort((a, b) => b.max - a.max)[0];
  if (strong) strong.lb = r1(Math.max(0, strong.lb + lb - given));
}
/**
 * El reparto: `{ total, over, haul: [{ key, name, lb, cap }], people: [{ actor, animal, w, fixed, lb, cur, max, pct, tier }] }`. `extra`: libras de
 * más, para saber cómo quedarían después de comprar. `over`: lo que nadie quiso y se ha tenido que repartir igual.
 */
export function sharePlan(extra = 0) {
  const total = r1(reserveLb() + extra); let left = total, over = 0;
  const take = (cap) => { const lb = r1(Math.min(left, Math.max(0, cap))); left = r1(left - lb); return lb; };
  const all = members().map(actor => ({ actor, animal: isAnimal(actor), w: shareOf(actor), fixed: fixedOf(actor), lb: 0, ...capacityOf(actor) }));
  // Primero, lo que alguien dijo que llevaba. Si ya no queda tanto, cada uno lleva menos, en proporción.
  const said = all.filter(p => p.fixed !== null), asked = said.reduce((n, p) => n + p.fixed, 0), k = asked > left ? left / asked : 1;
  for (const x of said) x.lb = take(x.fixed * k);
  const haul = haulers().map(h => ({ ...h, lb: take(h.cap) }));
  for (const x of all.filter(p => p.animal && p.fixed === null && p.w > 0)) x.lb = take(x.max * Math.min(1, x.w) - x.cur);
  const folk = all.filter(p => !p.animal), willing = folk.filter(p => p.fixed === null && p.w > 0);
  if (left > 0 && willing.length) spread(willing, left);
  else if (left > 0 && folk.length) {
    // Si nadie lleva el resto, va a quienes ya llevan algo, y si no, a todos: las cosas no andan solas.
    over = left; const some = folk.filter(p => p.lb > 0); spread(some.length ? some : folk, left);
  }
  const steps = loadSteps();
  for (const x of all) { x.pct = x.max > 0 ? (x.cur + x.lb) / x.max : 0; x.tier = tierOf(x.pct, steps); }
  return { total, over, haul, people: all };
}
/** Quienes irían peor si además compran esas libras: `[nombre]`. */
export function worseWith(extra) {
  const now = new Map(sharePlan().people.map(x => [x.actor.id, x.tier]));
  return sharePlan(extra).people.filter(x => !x.animal && x.tier > now.get(x.actor.id)).map(x => x.actor.name);
}

/* ---------- el objeto de la ficha ---------- */

const itemData = (lb) => ({
  name: loc("Burden.Item.Name"), type: "loot", img: "icons/containers/bags/pack-leather-brown.webp", flags: { [MODULE_ID]: { burden: true } },
  system: { type: { value: "gear" }, quantity: 1, weight: { value: lb, units: "lb" }, price: { value: 0, denomination: "gp" }, rarity: "", identified: true, description: { value: `<p>${loc("Burden.Item.Text")}</p>` } }
});
async function put(actor, lb) {
  const [mine, ...more] = itemsOf(actor).filter(isShare), gone = [...(lb > 0 ? more : mine ? [mine, ...more] : [])];
  if (gone.length) await actor.deleteEmbeddedDocuments("Item", gone.map(i => i.id));
  if (lb <= 0) return gone.length > 0;
  if (!mine) { await actor.createEmbeddedDocuments("Item", [itemData(lb)]); return true; }
  if (Math.abs(lbOf(mine) - lb) < 0.05) return gone.length > 0;
  await actor.updateEmbeddedDocuments("Item", [{ _id: mine.id, "system.weight.value": lb, "system.weight.units": "lb", "system.quantity": 1 }]);
  return true;
}
let line = Promise.resolve();
/**
 * Pone al día lo que lleva cada uno. `everyone`: mira también a quien ya no va con el grupo. `loose`: si a nadie le cambia una libra, no toca nada
 * (gastar una flecha no puede escribir en cinco fichas). Devuelve a cuántos ha tocado.
 */
export function syncBurden({ everyone = false, loose = false } = {}) {
  if (!isAuthority() || !party()) return Promise.resolve(0);
  const run = async () => {
    const plan = burdenOn() ? sharePlan() : { people: [] }, lb = new Map(plan.people.map(x => [x.actor.id, x.lb])), list = new Map(carriers().map(a => [a.id, a]));
    if (everyone) for (const a of game.actors?.contents ?? []) if (itemsOf(a).some(isShare)) list.set(a.id, a);
    if (loose && [...list.values()].every(a => { const own = itemsOf(a).filter(isShare); return own.length < 2 && Math.abs(own.reduce((n, i) => n + lbOf(i), 0) - (lb.get(a.id) ?? 0)) < 1; })) return 0;
    let n = 0;
    for (const a of list.values()) try { if (await put(a, lb.get(a.id) ?? 0)) n++; } catch (err) { console.warn(`${MODULE_ID} | peso de las provisiones (${a.name})`, err); }
    if (n) Hooks.callAll(`${MODULE_ID}.journeyChanged`);
    return n;
  };
  return (line = line.catch(() => {}).then(run));
}

/** Cuánto lleva alguien: lo pide él o el DJ. Con `setLb`, las libras justas (`null` vuelve a lo que le toque). */
export const setShare = (actorId, n) => asGM("burdenShare", { actorId, n: Number(n) });
export const setLb = (actorId, lb) => asGM("burdenShare", { actorId, lb: lb === null || lb === "" ? null : Number(lb) });
/** Todos a partes iguales otra vez (solo el DJ). */
export const evenOut = () => asGM("burdenEven", {});
async function shareImpl({ actorId, n = 1, lb = null }, from) {
  const actor = members().find(a => a.id === actorId);
  if (!actor || !SHARES.includes(n) || (lb !== null && !(Number.isFinite(lb) && lb >= 0 && lb <= FIXED_MAX))) throw new Error(loc("City.Err.What"));
  if (from && !game.users?.get?.(from)?.isGM && !owns(actor, from)) throw new Error(loc("Errors.notOwner"));
  await mark(actor, n, lb);
  return syncBurden();
}
const mark = (actor, n, lb) => actor.update({ [`flags.${MODULE_ID}.loadShare`]: n, [`flags.${MODULE_ID}.loadLb`]: lb === null ? null : r1(lb) });
async function evenImpl(from) {
  if (from && !game.users?.get?.(from)?.isGM) throw new Error(loc("Errors.gmOnly"));
  for (const a of members()) if (shareOf(a) !== 1 || fixedOf(a) !== null) await mark(a, 1, null);
  return syncBurden();
}

export function initBurden() {
  register("burdenShare", (p, from) => shareImpl(p, from));
  register("burdenEven", (_p, from) => evenImpl(from));
  const soon = foundry.utils.debounce(() => syncBurden(), 400);
  Hooks.on("updateActor", (actor, diff) => { if (actor?.id === party()?.id && (diff?.flags?.[MODULE_ID] || diff?.system?.members)) soon(); });
  Hooks.on(`${MODULE_ID}.state`, soon);
  Hooks.on(`${MODULE_ID}.burden`, () => syncBurden({ everyone: true }));
  Hooks.on(`${MODULE_ID}.newDay`, () => syncBurden({ everyone: true }));
  // Si alguien suelta la armadura o recoge un cofre, el reparto cambia: lo que dice la ventana es lo que pesa en la ficha.
  const gear = foundry.utils.debounce(() => syncBurden({ loose: true }), 1500), ours = (a) => !!a && !a.isToken && members().some(m => m.id === a.id);
  for (const ev of ["createItem", "deleteItem"]) Hooks.on(ev, (item) => { if (ours(item?.parent)) gear(); });
  Hooks.on("updateItem", (item, diff) => { if (["quantity", "weight", "container"].some(k => k in (diff?.system ?? {})) && ours(item?.parent)) gear(); });
  Hooks.on("updateActor", (actor, diff) => { if ((diff?.system?.abilities?.str || diff?.system?.traits?.size) && ours(actor)) gear(); });
  void syncBurden({ everyone: true });
}
